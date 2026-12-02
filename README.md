# Kranthi Purimitla | Observability Engineer

Personal portfolio featuring Dynatrace Extension 2.0 case studies, experience, certifications and recognition.

## Publishing

GitHub Pages serves the root of the `main` branch at [kranthipurimitla.github.io](https://kranthipurimitla.github.io/). The site uses plain HTML, CSS and JavaScript and requires no build step. Propose changes on a branch and open a pull request; publishing follows an approved merge to `main` through the existing Pages configuration.

## Preview and validate

Serve the repository locally with `python3 -m http.server 8000`, then open `http://localhost:8000`. No API keys or other credentials are needed.

For automated checks, install Node.js 24 and run:

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run check
npm test
```

The browser tests start their own local server. They cover mobile navigation and keyboard focus, responsive widths from 320 to 1280 pixels, the page without JavaScript, local links and assets, image fallback, metadata, and certification expiry dates. GitHub Actions runs the same checks on pull requests and pushes to `main`, with read-only repository permissions. These checks do not deploy the site or validate the truth or current status of external credential records.

## Change the profile photo

Export a 4:5 portrait as JPEG with the face centered, ideally around 608 × 760 px. Replace `profile.jpg` in the repository root on a branch and include it in a pull request. After approval, merge and let Pages publish the update. A “KP” monogram appears when the image is unavailable.

## Maintain credentials and projects

Edit `index.html` to update case studies or issuer links. For a renewed credential, verify the issuer record, then update its issue date, visible status and expiry date, including the `datetime` and `data-expiry` values. Update the displayed record-check date only after checking the issuer records. JavaScript updates expiry labels after the last valid day in the visitor’s local calendar; it does not verify renewal. The displayed dates remain readable without JavaScript.

Link project source only when it is public and relevant to the case study. Keep client names, internal endpoints, credentials, logs and production configurations out of screenshots and examples. The current source links point to the public Genesys Cloud, Pure Storage and VeloCloud extension folders.

## LinkedIn

From your LinkedIn profile, open **Contact info → Edit → Add website**, paste the public HTTPS URL, choose the website type and save.
