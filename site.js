const menu = document.querySelector('.menu');
const nav = document.querySelector('#navlinks');
const compact = window.matchMedia('(max-width: 52rem)');

function setMenu(open) {
  const hidesFocusedLink = compact.matches && !open && nav.contains(document.activeElement);
  const hidesFocusedMenu = !compact.matches && document.activeElement === menu;
  nav.hidden = compact.matches && !open;
  menu.hidden = !compact.matches;
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  if (hidesFocusedLink) menu.focus();
  if (hidesFocusedMenu) nav.querySelector('a')?.focus();
}

setMenu(false);
compact.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(nav.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
nav.addEventListener('click', event => {
  if (!compact.matches) return;
  const link = event.target.closest('a');
  if (!link) return;
  setMenu(false);
  if (link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return;
  const section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  if (!section) return;
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (compact.matches && !nav.hidden && !event.target.closest('.nav')) setMenu(false);
});

const portrait = document.querySelector('.portrait');
const photo = portrait.querySelector('img');
function showInitials() {
  photo.hidden = true;
  portrait.setAttribute('aria-label', 'Kranthi Purimitla, initials KP');
}
photo.addEventListener('error', showInitials);
if (photo.complete && !photo.naturalWidth) showInitials();

// Issuer dates have no time zone; keep the last valid day in the visitor's local calendar.
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
document.querySelectorAll('[data-expiry]').forEach(status => {
  const expired = status.dataset.expiry < today;
  status.textContent = expired ? 'Expired' : 'Expires';
  status.closest('.validity').classList.toggle('expired', expired);
});
document.querySelector('#year').textContent = now.getFullYear();
