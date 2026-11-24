// /media — Media & Brand Partnerships page: metadata, copy, contact (nora@katcci.com only), no invented
// statistics / partners / media, hidden sections, navigation, mobile layout, accessibility, and no contact
// with Stripe / Firestore writes / EmailJS / Formspree. Google and EmailJS are stubbed (google-stub.js).
// Sample metrics / media / partners are rendered only inside the test browser (window.KAT_MEDIA).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { stubGoogle } = require('./google-stub');

const SITE = process.env.SITE || 'http://localhost:5058';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LOGO = fs.readFileSync(path.resolve(__dirname, '..', 'kat-cci-logo.png'));
const MAILTO = 'mailto:nora@katcci.com?subject=KAT%20CCI%20Media%20%26%20Partnership%20Inquiry';
const IG = 'https://www.instagram.com/katcci_';
let fails = 0;
const ok = (c, l) => { console.log((c ? '  ✔ ' : '  ✘ ') + l); if (!c) fails++; };
const norm = s => (s || '').replace(/\s+/g, ' ').trim();

async function newPage(browser, viewport) {
  const ctx = await browser.newContext(viewport ? { viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700 } : {});
  await stubGoogle(ctx);
  const st = { errors: [], forbidden: [], assets: [] };
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)*(stripe\.com|emailjs\.com|formspree\.io)\/|Firestore\/Write/, r => { st.forbidden.push(r.request().url()); r.abort(); });
  await ctx.route(/\/media-assets\//, r => {
    st.assets.push(r.request().url());
    if (/\.(jpg|png)$/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    return r.fulfill({ status: 404, body: '' });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => st.errors.push(e.message));
  return { ctx, page, st };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  console.log('Metadata, structure & copy (' + SITE + '/media)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 1366, height: 900 });
    const res = await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    ok(res.status() === 200, '/media serves the page (200)');
    ok(await page.title() === 'KAT CCI Media & Brand Partnerships | Firearms Training & Education', 'title: KAT CCI Media & Brand Partnerships | Firearms Training & Education');
    ok(await page.getAttribute('meta[name="description"]', 'content') === 'Partner with KAT CCI for firearms education, training content, product demonstrations, events and brand collaborations.', 'meta description matches');
    ok(await page.getAttribute('link[rel="canonical"]', 'href') === 'https://www.katcci.com/media' && await page.getAttribute('meta[property="og:image"]', 'content') === 'https://www.katcci.com/kat-cci-logo.png', 'canonical + share preview (logo only)');
    ok(norm(await page.textContent('.hero .label')) === 'KAT CCI — Media & Brand Partnerships', 'brand presentation: KAT CCI — Media & Brand Partnerships');
    ok(norm(await page.textContent('h1')).replace(/\u00a0/g, ' ') === 'Partner With KAT CCI', 'hero heading: Partner With KAT CCI');
    ok(norm(await page.textContent('.pillars')) === 'Firearms Education. Training. Safety. Community.', 'pillars: Firearms Education. Training. Safety. Community.');
    ok(norm(await page.textContent('.lede')) === 'KAT CCI works with brands and organizations that value responsible firearm education, quality products, professional training and authentic community engagement.', 'hero supporting copy matches');
    ok(norm(await page.textContent('#heroInquiry')) === 'Partnership Inquiries' && await page.getAttribute('#heroInquiry', 'href') === MAILTO, 'PARTNERSHIP INQUIRIES → email nora@katcci.com (subject “KAT CCI Media & Partnership Inquiry”)');
    ok(norm(await page.textContent('#heroView')) === 'View KAT CCI' && await page.getAttribute('#heroView', 'href') === '#about', 'VIEW KAT CCI → About KAT');

    const h2 = await page.$$eval('main h2', els => els.filter(e => e.offsetParent).map(e => e.textContent.trim()));
    ok(JSON.stringify(h2) === JSON.stringify(['About KAT', 'Audience & Reach', 'Why Partner With KAT CCI', 'Partnership Opportunities', 'Content & Media Capabilities', 'Brands We Want to Work With', 'Featured Media', 'Media Kit', 'Let’s Work Together']),
       'visible sections: ' + h2.join(' · '));
    ok(await page.$$eval('#why .card h3', e => e.map(x => x.textContent).join('|')) === 'Authentic Instructor Credibility|Direct Community Connection|Education-First Content|Beginner & New-Shooter Reach|Real-World Training Environment', 'Why Partner: 5 themes');
    ok(await page.$$eval('#opportunities .card h3', e => e.length) === 8 && /not standing offers/.test(await page.textContent('#opportunities .fine')), 'Partnership Opportunities: 8 cards + “possibilities, not standing offers” note');
    ok(await page.$$eval('#capabilities li', e => e.length) === 11 && await page.$$eval('#brands .chips li', e => e.length) === 12, 'Capabilities: 11 content types; Brand fit: 12 categories');

    // nothing invented
    ok(await page.isHidden('#partners') && await page.$$eval('#partnersList li', e => e.length) === 0, 'Partnerships & Features hidden (no partners listed)');
    ok(await page.isHidden('#metrics') && await page.$$eval('#metrics .metric', e => e.length) === 0, 'no audience statistics shown (none verified yet)');
    const bodyText = norm(await page.textContent('main'));
    ok(!/\d[\d,.]*\s*(k|m)\b|\d+\s*\+|%|followers?\s*\d|\d+\s*(followers|views|students trained|graduates|years)/i.test(bodyText), 'no invented numbers (followers, %, “K”, students trained, years)');
    ok(norm(await page.textContent('#featuredNote')) === 'Selected media, training content and partnership examples will be added here.' && await page.$$eval('#mediaGrid > *', e => e.length) === 0, 'Featured Media: one tasteful note, no placeholder gallery');
    ok(await page.$$eval('img', els => els.every(i => /kat-cci-logo\.png$/.test(i.src))), 'only the KAT CCI logo is used (no stock or third-party images/logos)');
    ok(await page.$$eval('main video, main iframe, video[autoplay]', e => e.length) === 0, 'no videos / embeds / autoplay');

    // contact
    const mails = await page.$$eval('a[href^="mailto:"]', els => els.map(a => a.getAttribute('href')));
    ok(mails.length >= 5 && mails.every(m => m === MAILTO), `all ${mails.length} email links go to nora@katcci.com with the inquiry subject`);
    const emails = [...new Set((await page.content()).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [])];
    ok(JSON.stringify(emails) === JSON.stringify(['nora@katcci.com']), 'no other email address anywhere on the page');
    ok(norm(await page.textContent('#kitBtn')) === 'Request Media Kit' && await page.getAttribute('#kitBtn', 'href') === MAILTO, 'REQUEST MEDIA KIT → email (no PDF)');
    ok(norm(await page.textContent('#contactEmail')) === 'Email KAT CCI' && norm(await page.textContent('#contactIg')) === 'Visit Instagram (opens in a new tab)' && await page.getAttribute('#contactIg', 'href') === IG, 'Let’s Work Together: EMAIL KAT CCI + VISIT INSTAGRAM');
    ok(norm(await page.textContent('.contact-card .cl')) === 'Media & Partnerships' && norm(await page.textContent('.contact-card .ce')) === 'nora@katcci.com', 'contact card shows Media & Partnerships — nora@katcci.com');
    ok(!/reserve your spot/i.test(bodyText) && await page.$$eval('main a[href*="#upcoming"]', e => e.length) === 1, 'booking is not the primary action (one small “See upcoming classes” link only)');

    const ext = await page.$$eval('a[href^="http"]', els => [...new Set(els.map(a => a.href))].sort());
    ok(JSON.stringify(ext) === JSON.stringify(['https://maps.google.com/?q=4604+W+137th+Street+Unit+D+Crestwood+IL+60445', IG, 'https://www.snapchat.com/add/katcci_1']), 'external links: only the approved Instagram, Snapchat and map links');
    ok(await page.$$eval('a[target="_blank"]', els => els.every(a => /noopener/.test(a.rel))), 'every new-tab link has rel="noopener"');
    const src = (await page.content()).replace(/<!--[\s\S]*?-->/g, '');
    ok(!/stripe|firestore|firebase|emailjs|formspree|booking\.js|registration\.js|promos\.js|session_id|conversion/i.test(src), 'no Stripe / Firestore / EmailJS / booking / conversion code');

    // accessibility basics
    ok(await page.$$eval('h1', e => e.length) === 1, 'one h1');
    ok(await page.$$eval('img', els => els.every(i => i.alt.trim())), 'every image has alt text');
    ok(await page.$$eval('a, button', els => els.every(e => e.textContent.trim() || e.getAttribute('aria-label'))), 'every link / button has an accessible name');

    // navigation on this page
    const nav = await page.$$eval('header nav a', els => els.map(a => [a.innerText.trim(), a.getAttribute('href'), a.getAttribute('aria-current')]));
    ok(JSON.stringify(nav.map(n => n[0])) === JSON.stringify(['Home', 'Courses', 'About', 'Media & Partnerships', 'FAQ', 'Contact', '📅 Upcoming Classes']) && nav[3][2] === 'page', 'nav: … About, Media & Partnerships (current), FAQ …');
    ok(norm(await page.$eval('#mobileMenu a[aria-current="page"]', a => a.textContent)) === 'Media & Partnerships', 'mobile menu: Media & Partnerships');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no Stripe / EmailJS / Formspree / Firestore-write requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Home page navigation');
  for (const [w, label] of [[1366, 'Media & Partnerships'], [820, 'Media']]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: 900 });
    await page.goto(SITE + '/', { waitUntil: 'load' });
    const navText = await page.$$eval('header nav a', els => els.map(a => a.innerText.trim()));
    ok(navText[navText.indexOf('About') + 1] === label, `${w}px home nav: About, ${label}, FAQ`);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}px home: header fits (no horizontal scroll)`);
    if (w > 1000) {
      ok(norm(await page.$eval('#mobileMenu a[href="/media"]', a => a.textContent)) === 'Media & Partnerships' && norm(await page.$eval('footer a[href="/media"]', a => a.textContent)) === 'Media & Partnerships', 'home mobile menu + footer: Media & Partnerships');
      await page.click('header nav a[href="/media"]');
      await page.waitForURL(/\/media$/);
      ok(/Partner With KAT\sCCI/.test(await page.textContent('h1')), 'clicking it opens the Media & Partnerships page');
    }
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Mobile-first layout');
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [414, 896], [701, 900], [768, 1024], [1024, 768], [1440, 900]]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: h });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('#opportunities .cards')).gridTemplateColumns.split(' ').length);
    const expect = w <= 700 ? 1 : w <= 1000 ? 2 : 4;
    ok(overflow <= 0, `${w}px: no horizontal scrolling`);
    ok(cols === expect, `${w}px: opportunity cards in ${cols} column(s)`);
    if (w < 700) {
      const small = await page.$$eval('.btn, #menuBtn, .contact-card .ce', els => els.filter(e => e.offsetParent).filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()));
      ok(small.length === 0, `${w}px: every button at least 44px high ${small.join(', ')}`);
      const h1 = await page.$eval('h1', e => parseFloat(getComputedStyle(e).fontSize));
      const p = await page.$eval('.about-copy p:not(.first)', e => parseFloat(getComputedStyle(e).fontSize));
      ok(h1 >= 36 && p >= 16, `${w}px: large heading (${h1}px) and readable body text (${p}px)`);
      ok(!(await page.evaluate(() => document.getElementById('quick').classList.contains('show'))), `${w}px: quick-contact bar hidden on the hero`);
      await page.evaluate(() => document.getElementById('why').scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(500);
      const q = await page.$eval('#quick a', a => ({ show: a.parentElement.classList.contains('show'), href: a.getAttribute('href'), h: a.getBoundingClientRect().height, text: a.textContent.trim() }));
      ok(q.show && q.href === MAILTO && q.h >= 44 && q.text === 'Partnership Inquiries', `${w}px: after the hero, a “Partnership Inquiries” bar gives quick access to the contact`);
      await page.evaluate(() => document.getElementById('contact').scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(500);
      ok(!(await page.evaluate(() => document.getElementById('quick').classList.contains('show'))), `${w}px: bar steps aside at the contact section`);
      await page.click('#menuBtn');
      ok(await page.isVisible('#mobileMenu a[href="/media"]') && await page.getAttribute('#menuBtn', 'aria-expanded') === 'true', `${w}px: hamburger opens the menu`);
    }
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Adding verified content later (sample data, test browser only)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.evaluate(() => window.KAT_MEDIA.renderMetrics([
      { value: '1,234', label: 'Test metric', source: 'Test source', asOf: 'Test date' },
      { value: '50K', label: 'Unsourced metric' }
    ]));
    const m = await page.$$eval('#metrics .metric', e => e.map(x => x.innerText.replace(/\s+/g, ' ')));
    ok(await page.isVisible('#metrics') && m.length === 1 && /Test source · Test date/.test(m[0]), 'metrics: only complete entries (value, label, source, date) are shown, with source and date');
    await page.evaluate(() => window.KAT_MEDIA.renderPartners([{ name: 'Test Partner', type: 'Test type', url: 'javascript:alert(1)' }]));
    ok(await page.isVisible('#partners') && await page.$$eval('#partnersList a', e => e.length) === 0, 'partners: section appears only once an entry exists; unsafe links dropped');
    await page.evaluate(() => window.KAT_MEDIA.renderPartners([]));
    ok(await page.isHidden('#partners'), 'partners: hidden again when the list is empty');
    await page.evaluate(() => window.KAT_MEDIA.renderMedia([
      { type: 'link', href: 'https://www.instagram.com/reel/TESTONLY/', thumb: 'media-assets/t1.jpg', alt: 'Test reel thumbnail', title: 'Test reel' },
      { type: 'photo', thumb: 'media-assets/t2-800.jpg', src: 'media-assets/t2-1600.jpg', alt: 'Test photo' },
      { type: 'photo', thumb: 'media-assets/t3.jpg', src: 'media-assets/t3.jpg' },
      { type: 'video', src: 'media-assets/t4.mp4', poster: 'media-assets/t4.jpg', title: 'Test video' }
    ]));
    await page.waitForTimeout(300);
    ok(await page.$$eval('#mediaGrid > *', e => e.length) === 3, 'media: reel, photo and video shown; photo without alt text refused');
    ok(await page.$$eval('#mediaGrid img', els => els.every(i => i.loading === 'lazy' && i.alt.trim())) && st.assets.every(u => !/1600|\.mp4/.test(u)), 'thumbnails lazy-load with alt text; full-size files load only when opened');
    const photo = page.locator('#mediaGrid button.tile').first();
    await photo.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.getElementById('viewer').open && document.activeElement.id === 'viewerClose'), 'photo opens with the keyboard; focus moves to Close');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    ok(await photo.evaluate(e => e === document.activeElement), 'Escape closes; focus returns');
    await page.click('#mediaGrid button.tile >> nth=1'); await page.waitForTimeout(200);
    ok(await page.$eval('#viewerMedia video', v => v.controls && !v.autoplay), 'video plays only after a tap, with controls');
    await page.click('#viewerClose');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no forbidden requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL MEDIA PAGE CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
