// /partnership-rates — unlisted 2027 private rate card: approved rates / packages / terms exactly as supplied,
// noindex + nofollow, not linked from any other page, sitemap or robots file, never described as
// password-protected or secure, responsive layout. Google is stubbed (google-stub.js).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { stubGoogle } = require('./google-stub');

const SITE = process.env.SITE || 'http://localhost:5058';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = path.resolve(__dirname, '..');
const IG = 'https://www.instagram.com/katcci_';
let fails = 0;
const ok = (c, l) => { console.log((c ? '  ✔ ' : '  ✘ ') + l); if (!c) fails++; };
const norm = s => (s || '').replace(/\s+/g, ' ').trim();
const J = x => JSON.stringify(x);

const SERVICES = [
  'Instagram Story — 1 frame: $100',
  'Instagram Stories — 3 frames: $250',
  'Instagram Reel: $650',
  'Instagram Photo Post: $300',
  'UGC Video: $450',
  'Event Appearance: $750/day',
  'Monthly Ambassadorship: $1,500+'
];
const PACKAGES = [
  'Essential — $350: 3 Story frames | 1 photo post',
  'Signature — $850: 1 Reel | 3 Story frames | Performance report',
  'Premium — $1,500: 2 Reels | 5 Story frames | 1 photo post | Performance report'
];
const TERMS = [
  '50% deposit before production; balance due before publication.',
  'One revision included.',
  'Paid advertising rights, exclusivity, travel and accommodation quoted separately.',
  'All campaigns subject to applicable laws, disclosure rules and platform policies.'
];

async function newPage(browser, viewport) {
  const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700 });
  await stubGoogle(ctx);
  const st = { errors: [], forbidden: [] };
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)*(stripe\.com|emailjs\.com|formspree\.io)\/|Firestore\/Write/, r => { st.forbidden.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage();
  page.on('pageerror', e => st.errors.push(e.message));
  return { ctx, page, st };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  console.log('Approved 2027 rate card (' + SITE + '/partnership-rates)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 1366, height: 900 });
    const res = await page.goto(SITE + '/partnership-rates', { waitUntil: 'load' });
    ok(res.status() === 200, '/partnership-rates serves the page (200)');
    ok(norm(await page.textContent('#cardLabel')) === '2027 / Private Rate Card' && await page.$eval('#cardLabel', e => getComputedStyle(e).textTransform) === 'uppercase', 'header: 2027 / PRIVATE RATE CARD');
    ok(norm(await page.textContent('h1')) === 'Brand Partnerships' && await page.$$eval('h1', e => e.length) === 1, 'title: Brand Partnerships');
    ok(norm(await page.textContent('#cats')) === 'Lifestyle / Apparel / Outdoor / Safety Education', 'Lifestyle / Apparel / Outdoor / Safety Education');
    const services = await page.$$eval('#services li', els => els.map(li => li.querySelector('.svc').textContent.replace(/\s+/g, ' ').trim() + ': ' + li.querySelector('.price').textContent.trim()));
    ok(J(services) === J(SERVICES), 'Individual Services: all 7 approved rates, exactly\n      ' + services.join('\n      '));
    const pkgs = await page.$$eval('#packages .pkg', els => els.map(p => p.querySelector('h3').textContent + ' — ' + p.querySelector('.amt').textContent + ': ' + [...p.querySelectorAll('li')].map(li => li.textContent).join(' | ')));
    ok(J(pkgs) === J(PACKAGES), 'Collaboration Packages: Essential $350 · Signature $850 · Premium $1,500 with the approved contents');
    ok(J(await page.$$eval('#terms li', e => e.map(x => x.textContent.trim()))) === J(TERMS), 'Partnership Terms: the 4 approved terms');
    ok(J(await page.$$eval('h2', e => e.map(x => x.textContent))) === J(['Individual Services', 'Collaboration Packages', 'Partnership Terms', 'Partnership Contact']), 'sections: Individual Services · Collaboration Packages · Partnership Terms · Partnership Contact');
    const MAIL = 'mailto:nora@katcci.com?subject=KAT%20CCI%20Partnership%20Inquiry';
    ok(norm(await page.textContent('#contactName')) === 'Nora' && norm(await page.textContent('#contactTitle2')) === 'Founder & CEO | KAT CCI' && norm(await page.textContent('#contactMail')) === 'nora@katcci.com' && await page.getAttribute('#contactMail', 'href') === MAIL, 'contact: Nora — Founder & CEO | KAT CCI — nora@katcci.com (clickable)');
    ok(norm(await page.textContent('#inquire')) === 'Inquire About a Partnership' && await page.getAttribute('#inquire', 'href') === MAIL, 'INQUIRE ABOUT A PARTNERSHIP → email Nora');
    ok(norm(await page.textContent('#downloadPdf')) === 'Download Rate Card PDF' && await page.getAttribute('#downloadPdf', 'href') === '/partnership-rates.pdf' && await page.getAttribute('#downloadPdf', 'download') === 'KAT-CCI-2027-Rate-Card.pdf', 'DOWNLOAD RATE CARD PDF → /partnership-rates.pdf');
    ok(norm(await page.textContent('#viewMediaKit')) === 'View Media Kit →' && await page.getAttribute('#viewMediaKit', 'href') === '/media', 'View Media Kit → /media');
    const pdfRes = await page.request.get(SITE + '/partnership-rates.pdf');
    const pdfBuf = await pdfRes.body();
    ok(pdfRes.status() === 200 && /application\/pdf/.test(pdfRes.headers()['content-type'] || '') && pdfBuf.slice(0, 5).toString() === '%PDF-', `/partnership-rates.pdf is served as a PDF (${Math.round(pdfBuf.length / 1024)} KB)`);
    ok(fs.readFileSync(path.join(ROOT, 'partnership-rates.pdf')).equals(pdfBuf), 'served PDF is the built partnership-rates.pdf');
    ok(J(await page.$$eval('footer .links a', e => e.map(a => [a.textContent.replace(/\s+/g, ' ').trim(), a.getAttribute('href')]))) === J([['KATCCI.COM', '/'], ['INSTAGRAM @katcci_', IG]]), 'footer: KATCCI.COM · INSTAGRAM @katcci_');
    ok(norm(await page.textContent('#footNote')) === 'Custom campaigns available | Rates in USD', 'footer: Custom campaigns available | Rates in USD');
    const prices = (norm(await page.textContent('main')).match(/\$[\d,]+/g) || []);
    ok(J([...new Set(prices)].sort()) === J(['$1,500', '$100', '$250', '$300', '$350', '$450', '$650', '$750', '$850']), 'no prices other than the approved ones');

    // unlisted treatment
    ok(await page.getAttribute('meta[name="robots"]', 'content') === 'noindex, nofollow' && await page.getAttribute('meta[name="googlebot"]', 'content') === 'noindex, nofollow', 'meta robots + googlebot: noindex, nofollow');
    ok(!(await page.$('link[rel="canonical"]')) && !(await page.$('meta[property^="og:"]')), 'no canonical or share-preview tags that would advertise the page');
    ok(!/password|protected|secure|confidential|login|sign in/i.test(await page.textContent('body')), 'not described as password-protected, secure or confidential (it is an unlisted URL only)');
    ok(await page.$$eval('nav, .mobile-menu, #menuBtn', e => e.length) === 0, 'no site navigation on the rate card');
    ok(await page.$$eval('img', els => els.length === 1 && /kat-cci-logo\.png$/.test(els[0].src) && els[0].alt.trim()), 'uses the real KAT CCI logo (only image, with alt text)');
    ok(await page.$$eval('a[target="_blank"]', els => els.every(a => /noopener/.test(a.rel))), 'new-tab links use rel="noopener"');
    const ext = await page.$$eval('a[href^="http"]', els => [...new Set(els.map(a => a.href))]);
    ok(J(ext) === J([IG]), 'external links: Instagram only');
    const src = (await page.content()).replace(/<!--[\s\S]*?-->/g, '');
    ok(!/stripe|firestore|firebase|emailjs|formspree|booking\.js|registration\.js|promos\.js/i.test(src), 'no Stripe / Firestore / EmailJS / booking code');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no forbidden requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Downloadable rate card PDF');
  {
    const file = path.join(ROOT, 'partnership-rates.pdf');
    let text = null, pages = 0, links = [];
    try {
      const out = require('child_process').execFileSync('osascript', ['-l', 'JavaScript', '-e',
        `ObjC.import("PDFKit"); const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(${JSON.stringify(file)})); d.pageCount + "\\n" + d.string.js`], { encoding: 'utf8' });
      pages = parseInt(out, 10); text = out.slice(out.indexOf('\n') + 1);
      links = JSON.parse(require('child_process').execFileSync('osascript', ['-l', 'JavaScript', path.join(__dirname, 'media-kit', 'pdf-links.js'), file], { encoding: 'utf8' }));
    } catch (e) { text = null; }
    if (text === null) console.log('  SKIPPED — PDF checks need macOS PDFKit');
    else {
      const flat = text.replace(/\s+/g, '').toLowerCase();
      ok(pages === 2, `rate card PDF: 2 pages (${pages})`);
      const must = [...SERVICES.map(x => x.replace(/:.*/, '')), '$100', '$250', '$650', '$300', '$450', '$750/day', '$1,500+', ...PACKAGES.map(x => x.replace(/:.*/, '').replace(' — ', '')), ...TERMS, 'Nora', 'Founder & CEO | KAT CCI', 'nora@katcci.com', 'Custom campaigns available | Rates in USD', '2027 / Private Rate Card'];
      const missing = must.filter(m => !flat.includes(m.replace(/\s+/g, '').toLowerCase()));
      ok(missing.length === 0, 'rate card PDF: all approved rates, packages, terms and Nora’s contact ' + missing.join(' · '));
      ok(!/downloadratecardpdf/.test(flat) && !/password|protected|secure|confidential/.test(flat), 'rate card PDF: no download button inside the PDF; not described as secure/protected');
      const L = links.map(l => l.url);
      ok(L.filter(u => u === 'mailto:nora@katcci.com?subject=KAT%20CCI%20Partnership%20Inquiry').length === 2 && links.some(l => l.url.startsWith('mailto:') && l.text === 'nora@katcci.com') && links.some(l => l.url.startsWith('mailto:') && /INQUIRE ABOUT A PARTNERSHIP/i.test(l.text)), 'rate card PDF: Inquire button and nora@katcci.com are mailto links');
      ok(links.some(l => l.url === 'https://www.katcci.com/media' && /View Media Kit/.test(l.text)) && L.every(u => /^(https:\/\/www\.(katcci|instagram)\.com\/|mailto:nora@katcci\.com)/.test(u)), 'rate card PDF: View Media Kit opens https://www.katcci.com/media; every link is absolute (works from a download)');
    }
  }

  console.log('Not discoverable from the rest of the site');
  {
    const files = fs.readdirSync(ROOT).filter(f => /\.(html|js|xml|txt|json)$/.test(f) && f !== 'partnership-rates.html');
    const linking = files.filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('partnership-rates'));
    const mk = fs.readFileSync(path.join(ROOT, 'media-kit.pdf')).toString('latin1');
    ok(!/partnership-rates/.test(mk), 'the public media-kit.pdf does not link to the rate card or its PDF');
    ok(linking.length === 0, 'no other site file mentions /partnership-rates ' + linking.join(', '));
    for (const f of ['sitemap.xml', 'robots.txt']) {
      const p = path.join(ROOT, f);
      ok(!fs.existsSync(p) || !fs.readFileSync(p, 'utf8').includes('partnership-rates'), `${f}: does not list the rate card`);
    }
    const { ctx, page, st } = await newPage(browser, { width: 1366, height: 900 });
    for (const route of ['/', '/media']) {
      await page.goto(SITE + route, { waitUntil: 'load' });
      ok(await page.$$eval('a[href*="partnership-rates"], a[href*="rate"]', e => e.length) === 0, `${route}: no link to the rate card (nav, footer or calls-to-action)`);
    }
    ok(st.errors.length === 0, 'no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Responsive layout');
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [414, 896], [768, 1024], [1024, 768], [1440, 900]]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: h });
    await page.goto(SITE + '/partnership-rates', { waitUntil: 'load' });
    ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, `${w}px: no horizontal scrolling`);
    const cols = await page.evaluate(() => getComputedStyle(document.getElementById('packages')).gridTemplateColumns.split(' ').length);
    ok(cols === (w <= 860 ? 1 : 3), `${w}px: packages in ${cols} column(s)`);
    const cut = await page.$$eval('.price, .amt, .svc, #terms li', els => els.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map(e => e.textContent.trim()));
    ok(cut.length === 0, `${w}px: every rate and label fully visible ${cut.join(', ')}`);
    const same = await page.$$eval('#services li', els => els.every(li => { const s = li.querySelector('.svc').getBoundingClientRect(), p = li.querySelector('.price').getBoundingClientRect(); return p.left >= s.left && p.right <= li.getBoundingClientRect().right; }));
    ok(same, `${w}px: each price sits with its service`);
    if (w < 700) {
      const small = await page.$$eval('a', els => els.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()));
      ok(small.length === 0, `${w}px: links at least 44px high ${small.join(', ')}`);
      const body = await page.$eval('#terms li', e => parseFloat(getComputedStyle(e).fontSize));
      ok(body >= 15, `${w}px: readable text (${body}px)`);
    }
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL RATE CARD CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
