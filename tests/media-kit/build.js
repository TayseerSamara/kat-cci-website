// Builds the public /media-kit.pdf from tests/media-kit/media-kit.html with headless Chrome.
//   node tests/media-kit/build.js
// The PDF has no rates. Rebuild it whenever the /media figures change (tests/media.test.js checks they match).
const { chromium } = require('playwright-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SRC = path.join(__dirname, 'media-kit.html');
const OUT = path.resolve(__dirname, '..', '..', 'media-kit.pdf');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.goto('file://' + SRC, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.$$eval('.page', pages => pages.map((p, i) => p.scrollHeight > p.clientHeight + 1 ? i + 1 : 0).filter(Boolean));
  if (overflow.length) { console.error('Content overflows page(s): ' + overflow.join(', ')); process.exit(1); }
  await page.pdf({ path: OUT, format: 'Letter', printBackground: true, preferCSSPageSize: true, tagged: true });
  await browser.close();
  console.log('wrote ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
