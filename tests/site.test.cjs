const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const assets = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/styles.css': ['styles.css', 'text/css'],
  '/site.js': ['site.js', 'text/javascript'],
  '/favicon.svg': ['favicon.svg', 'image/svg+xml'],
  '/profile.jpg': ['profile.jpg', 'image/jpeg'],
};
let server, browser, origin;

before(async () => {
  server = http.createServer(async (request, response) => {
    const asset = assets[new URL(request.url, 'http://localhost').pathname];
    if (!asset) return response.writeHead(404).end();
    try {
      const data = await fs.readFile(path.join(root, asset[0]));
      response.writeHead(200, { 'Content-Type': asset[1] });
      response.end(data);
    } catch {
      response.writeHead(500).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  });
});

after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function withPage(options, run) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(origin);
    await run(page);
    assert.deepEqual(errors, [], 'No JavaScript runtime errors');
  } finally {
    await context.close();
  }
}

test('mobile menu supports Escape and returns focus', async () => {
  await withPage({ viewport: { width: 375, height: 812 } }, async page => {
    const menu = page.locator('.menu');
    assert.equal(await menu.textContent(), 'Menu');
    assert.equal(await page.locator('#navlinks').isVisible(), false);
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    assert.equal(await menu.textContent(), 'Close');
    await page.locator('#navlinks a').first().focus();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#navlinks').isVisible(), false);
    assert.equal(await menu.evaluate(el => el === document.activeElement), true);
  });
});

test('mobile navigation moves focus to the requested section', async () => {
  await withPage({ viewport: { width: 375, height: 812 } }, async page => {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.locator('#navlinks a[href="#projects"]').click();
    assert.equal(await page.locator('#navlinks').isVisible(), false);
    assert.equal(await page.locator('#projects').evaluate(el => el === document.activeElement), true);
    assert.equal(new URL(page.url()).hash, '#projects');
  });
});

test('resizing to mobile never leaves focus in hidden navigation', async () => {
  await withPage({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#navlinks a').first().focus();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForFunction(() => document.querySelector('#navlinks').hidden);
    assert.equal(await page.locator('.menu').evaluate(el => el === document.activeElement), true);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForFunction(() => !document.querySelector('#navlinks').hidden);
    assert.equal(await page.locator('.menu').isVisible(), false);
    assert.equal(await page.locator('#navlinks a').first().evaluate(el => el === document.activeElement), true);
  });
});

test('outside click closes mobile menu without trapping focus', async () => {
  await withPage({ viewport: { width: 375, height: 812 } }, async page => {
    await page.locator('.menu').click();
    await page.locator('#navlinks a').first().focus();
    await page.locator('#hero-title').click();
    assert.equal(await page.locator('#navlinks').isVisible(), false);
    assert.equal(await page.evaluate(() => document.querySelector('#navlinks').contains(document.activeElement)), false);
  });
});

test('small mobile, tablet and desktop layouts fit with project details open', async () => {
  for (const width of [320, 375, 768, 1280]) {
    await withPage({ viewport: { width, height: 900 } }, async page => {
      await page.locator('.case').evaluateAll(items => items.forEach(item => { item.open = true; }));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `No horizontal overflow at ${width}px`);
    });
  }
});

test('navigation and case studies remain usable without JavaScript', async () => {
  await withPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } }, async page => {
    assert.equal(await page.locator('#navlinks').isVisible(), true);
    assert.equal(await page.locator('.menu').isVisible(), false);
    await page.locator('.case').nth(1).locator('summary').click();
    assert.equal(await page.locator('.case').nth(1).locator('.case-body').isVisible(), true);
  });
});

test('metadata, local links and assets are valid', async () => {
  await withPage({}, async page => {
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://kranthipurimitla.github.io/');
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), 'https://kranthipurimitla.github.io/');
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    const problems = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
      return [
        ...ids.filter((id, index) => ids.indexOf(id) !== index).map(id => `Duplicate id: ${id}`),
        ...[...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a => `Missing target: ${a.hash}`),
        ...[...document.images].filter(img => !img.hasAttribute('alt')).map(img => `Missing alt: ${img.src}`),
      ];
    });
    assert.deepEqual(problems, []);
    for (const asset of Object.keys(assets)) {
      assert.equal((await page.request.get(origin + asset)).status(), 200, asset);
    }
    assert.equal(await page.locator('.source-link a').count(), 3);
  });
});

test('failed portrait loads expose the initials fallback', async () => {
  const context = await browser.newContext();
  try {
    await context.route('**/profile.jpg', route => route.abort());
    const page = await context.newPage();
    await page.goto(origin);
    assert.equal(await page.locator('.portrait img').isVisible(), false);
    assert.equal(await page.locator('.portrait').getAttribute('aria-label'), 'Kranthi Purimitla, initials KP');
  } finally { await context.close(); }
});

test('credential expiry uses the visitor calendar and includes the final day', async () => {
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles' });
  try {
    const page = await context.newPage();
    // Still September 3 locally although UTC has rolled into September 4.
    await page.clock.setFixedTime(new Date('2027-09-04T01:00:00Z'));
    await page.goto(origin);
    const status = page.locator('[data-expiry="2027-09-03"]');
    assert.equal(await status.textContent(), 'Expires');
    await page.clock.setFixedTime(new Date('2027-09-04T08:00:00Z'));
    await page.reload();
    assert.equal(await status.textContent(), 'Expired');
  } finally { await context.close(); }
});
