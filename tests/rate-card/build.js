// Builds /partnership-rates.pdf (the downloadable 2027 rate card) from partnership-rates.html with headless Chrome.
//   NODE_PATH=tests/node_modules node tests/rate-card/build.js
// Uses the page's own print styles (dark background, no download button). Relative links are rewritten to
// absolute https://www.katcci.com URLs so they work from a downloaded file. Rebuild whenever the page changes.
const { chromium } = require('playwright-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'partnership-rates.html');
const OUT = path.join(ROOT, 'partnership-rates.pdf');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.route(/^https?:\/\//, r => r.abort());          // no analytics or other network requests while printing
  await page.goto('file://' + SRC, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (h.startsWith('/')) a.setAttribute('href', 'https://www.katcci.com' + (h === '/' ? '/' : h));
  }));
  await page.pdf({ path: OUT, format: 'Letter', printBackground: true, preferCSSPageSize: true, tagged: true });
  await browser.close();
  console.log('wrote ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
