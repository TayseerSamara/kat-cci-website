// /media page: content, navigation, social links, booking CTA, mobile layout, accessibility,
// no autoplay, and no contact with Stripe / Firestore writes / EmailJS / Formspree.
// Google and EmailJS are stubbed (google-stub.js). Sample media is rendered only inside the test
// browser (window.KAT_MEDIA.render) and its files are answered locally.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { stubGoogle } = require('./google-stub');

const SITE = process.env.SITE || 'http://localhost:5058';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LOGO = fs.readFileSync(path.resolve(__dirname, '..', 'kat-cci-logo.png'));
let fails = 0;
const ok = (c, l) => { console.log((c ? '  ✔ ' : '  ✘ ') + l); if (!c) fails++; };

const SAMPLE = {
  featured: [
    { type: 'video', src: 'media-assets/test-clip.mp4', poster: 'media-assets/test-poster.jpg', title: 'Test video', caption: 'Test caption', captions: 'media-assets/test.vtt' },
    { type: 'link', href: 'https://www.instagram.com/reel/TESTONLY/', thumb: 'media-assets/test-reel.jpg', alt: 'Reel thumbnail', title: 'Test reel' },
    { type: 'link', href: 'javascript:alert(1)', thumb: 'media-assets/x.jpg', title: 'unsafe link' },
    { type: 'quote', text: 'quotes belong to students only' }
  ],
  classroom: [
    { type: 'photo', thumb: 'media-assets/test-1-800.jpg', src: 'media-assets/test-1-1600.jpg', alt: 'Test classroom photo', title: 'Classroom' },
    { type: 'photo', thumb: 'media-assets/test-2-800.jpg', src: 'media-assets/test-2-1600.jpg', alt: 'Second test photo' },
    { type: 'photo', thumb: '../secret.jpg', src: 'media-assets/../x.jpg', alt: 'unsafe path' }
  ],
  range: [],
  students: [
    { type: 'photo', thumb: 'media-assets/test-3-800.jpg', src: 'media-assets/test-3-1600.jpg', alt: 'Test group photo' },
    { type: 'quote', text: 'Test testimonial', by: 'T.' }
  ]
};

async function newPage(browser, viewport) {
  const ctx = await browser.newContext(viewport ? { viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700 } : {});
  await stubGoogle(ctx);
  const st = { errors: [], forbidden: [], assets: [] };
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)*(stripe\.com|emailjs\.com|formspree\.io)\/|Firestore\/Write/, r => { st.forbidden.push(r.request().url()); r.abort(); });
  await ctx.route(/\/media-assets\//, r => {
    st.assets.push(r.request().url());
    const u = r.request().url();
    if (/\.jpg$/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/\.vtt$/.test(u)) return r.fulfill({ status: 200, contentType: 'text/vtt', body: 'WEBVTT\n' });
    return r.fulfill({ status: 404, body: '' });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => st.errors.push(e.message));
  return { ctx, page, st };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  console.log('Content & structure (' + SITE + '/media)');
  {
    const { ctx, page, st } = await newPage(browser);
    const res = await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    ok(res.status() === 200, '/media serves the page (200)');
    ok((await page.textContent('h1')).replace(/\s+/g, ' ').trim() === 'KAT CCI MEDIA', 'hero heading: KAT CCI MEDIA');
    ok((await page.textContent('.tagline')).trim() === 'Training. Confidence. Community.', 'subheading: Training. Confidence. Community.');
    ok((await page.textContent('.lead')).trim() === 'See KAT CCI classes, range training, student experiences and behind-the-scenes moments.', 'supporting copy matches');
    const h2 = await page.$$eval('main h2', els => els.map(e => e.textContent.trim()));
    ok(JSON.stringify(h2) === JSON.stringify(['Featured Videos', 'Classroom Training', 'Range Training', 'Student Experiences', 'Follow KAT CCI', 'Ready to Train with KAT?']), 'sections in order: ' + h2.join(' · '));
    ok(await page.$$eval('main h1, main h2', els => els.length) === 7 && await page.$$eval('h1', e => e.length) === 1, 'one h1, headings properly nested');

    // empty state: no unapproved or placeholder imagery — each media section shows a coming-soon card
    const empty = await page.$$eval('[data-empty]', els => els.map(e => e.getAttribute('data-empty')));
    ok(JSON.stringify(empty) === JSON.stringify(['featured', 'classroom', 'range', 'students']), 'no media yet → a coming-soon card in each of the 4 media sections');
    ok(await page.$$eval('[data-empty] a', els => els.every(a => a.href === 'https://www.instagram.com/katcci_' && a.target === '_blank' && /noopener/.test(a.rel))), 'coming-soon cards link to Instagram @katcci_ (new tab, noopener)');
    ok(await page.$$eval('main img, main video, main iframe', e => e.length) === 0, 'no photos, videos or embeds published without approval');

    // navigation
    const nav = await page.$$eval('header nav a', els => els.map(a => [a.textContent.trim(), a.getAttribute('href'), a.getAttribute('aria-current')]));
    ok(JSON.stringify(nav.map(n => n[0])) === JSON.stringify(['Home', 'Courses', 'About', 'Media', 'FAQ', 'Contact', '📅 Upcoming Classes']), 'desktop nav: ' + nav.map(n => n[0]).join(' / '));
    ok(nav.find(n => n[0] === 'Media')[2] === 'page' && nav.every(n => /^\/(#\w+|media)?$/.test(n[1])), 'Media marked as current page; other links go back to the home page sections');
    ok(await page.$$eval('#mobileMenu a[href="/media"][aria-current="page"]', e => e.length) === 1, 'mobile menu includes Media');

    // social
    const ext = await page.$$eval('a[href^="http"]', els => [...new Set(els.map(a => a.href))].sort());
    ok(JSON.stringify(ext) === JSON.stringify(['https://maps.google.com/?q=4604+W+137th+Street+Unit+D+Crestwood+IL+60445', 'https://www.instagram.com/katcci_', 'https://www.snapchat.com/add/katcci_1']),
       'external links are only the approved Instagram, Snapchat and map links');
    ok(await page.$$eval('a[target="_blank"]', els => els.every(a => /noopener/.test(a.rel))), 'every new-tab link has rel="noopener"');
    ok(await page.$$eval('#follow a.social-card', els => els.map(a => a.href).join()) === 'https://www.instagram.com/katcci_,https://www.snapchat.com/add/katcci_1', 'Follow KAT CCI: Instagram @katcci_ and Snapchat katcci_1 cards');

    // CTA
    const cta = await page.$$eval('.cta a', els => els.map(a => [a.textContent.trim(), a.getAttribute('href')]));
    ok(JSON.stringify(cta) === JSON.stringify([['📅 View Upcoming Classes', '/#upcoming'], ['Reserve Your Spot', '/#upcoming']]), 'CTA buttons point to the existing live schedule (/#upcoming)');
    const src = await page.content();
    ok(!/stripe|firestore|firebase|emailjs|formspree|booking\.js|registration\.js|promos\.js|session_id|conversion/i.test(src.replace(/<!--[\s\S]*?-->/g, '')), 'page has no Stripe / Firestore / EmailJS / booking / conversion code');

    // accessibility basics
    ok(await page.$$eval('img', els => els.every(i => i.hasAttribute('alt') && i.alt.trim())), 'every image has alt text');
    ok(await page.$$eval('video[autoplay], audio', e => e.length) === 0, 'no autoplaying video or audio');
    ok(await page.$$eval('a, button', els => els.every(e => (e.textContent.trim() || e.getAttribute('aria-label')))), 'every link / button has an accessible name');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no Stripe / EmailJS / Formspree / Firestore-write requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Home page navigation');
  {
    const { ctx, page, st } = await newPage(browser);
    await page.goto(SITE + '/', { waitUntil: 'load' });
    ok(await page.$$eval('header nav a[href="/media"]', e => e.length) === 1 && await page.$$eval('#mobileMenu a[href="/media"]', e => e.length) === 1 && await page.$$eval('footer a[href="/media"]', e => e.length) === 1,
       'home page: Media in desktop nav, mobile menu and footer');
    const navText = await page.$$eval('header nav a', els => els.map(a => a.textContent.trim()));
    ok(navText.indexOf('Media') === navText.indexOf('About') + 1, 'home nav order: … About, Media, FAQ …');
    await page.click('header nav a[href="/media"]');
    await page.waitForURL(/\/media$/);
    ok(/\/media$/.test(page.url()), 'clicking Media on the home page opens /media');
    await page.click('#ctaUpcoming');
    await page.waitForURL(/\/#upcoming$/);
    await page.waitForTimeout(1500);
    const vis = await page.evaluate(() => { const r = document.getElementById('upcoming').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    ok(vis, 'View Upcoming Classes → home page, Upcoming Classes section in view');
    await page.waitForSelector('#upcomingGrid .uc-card', { timeout: 15000 }).catch(() => {});
    ok(await page.$$eval('#upcomingGrid .uc-card', e => e.length) > 0, 'existing schedule (and its Reserve buttons) loads there');
    await page.goto(SITE + '/media');
    await page.click('#ctaReserve');
    await page.waitForURL(/\/#upcoming$/);
    ok(true, 'Reserve Your Spot → /#upcoming (existing booking flow, no new one)');
    ok(st.errors.length === 0, 'no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Mobile-first layout');
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [414, 896], [768, 1024], [1024, 768], [1440, 900]]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: h });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const o1 = await overflow();
    await page.evaluate(s => window.KAT_MEDIA.render(s), SAMPLE);
    await page.waitForTimeout(300);
    const o2 = await overflow();
    const cols = await page.evaluate(() => ({
      v: getComputedStyle(document.querySelector('.grid-videos')).gridTemplateColumns.split(' ').length,
      p: getComputedStyle(document.querySelector('[data-media="classroom"]')).gridTemplateColumns.split(' ').length
    }));
    const expect = w < 360 ? { v: 1, p: 1 } : w < 640 ? { v: 1, p: 2 } : w < 1000 ? { v: 2, p: 3 } : { v: 3, p: 4 };
    let small = [];
    if (w < 700) {
      small = await page.$$eval('.tile, .btn, .social-card, .jump a, #menuBtn, #mobileMenu a', els => els.filter(e => e.offsetParent).map(e => e.getBoundingClientRect()).filter(r => r.height < 44 || r.width < 44).length);
      await page.click('#menuBtn');
      ok(await page.isVisible('#mobileMenu a[href="/media"]') && await page.getAttribute('#menuBtn', 'aria-expanded') === 'true', `${w}px: hamburger opens the menu (Media listed)`);
      ok(!(await page.isVisible('header nav')), `${w}px: desktop nav hidden`);
    }
    ok(o1 <= 0 && o2 <= 0, `${w}px: no horizontal scrolling (empty and with media)`);
    ok(cols.v === expect.v && cols.p === expect.p, `${w}px: videos ${cols.v} col, photos ${cols.p} col`);
    if (w < 700) ok(small === 0, `${w}px: all media cards / buttons are at least 44px tap targets`);
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Rendering approved media (sample, test browser only)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.evaluate(s => window.KAT_MEDIA.render(s), SAMPLE);
    await page.waitForTimeout(300);
    ok(await page.$$eval('[data-empty]', e => e.map(x => x.getAttribute('data-empty')).join()) === 'range', 'sections with media show it; empty Range still shows its coming-soon card');
    ok(await page.$$eval('[data-media="featured"] > *', e => e.length) === 2, 'featured: video + reel shown; javascript: link and misplaced quote dropped');
    ok(await page.$$eval('[data-media="classroom"] > *', e => e.length) === 2, 'classroom: unsafe ../ paths dropped');
    ok(await page.$$eval('[data-media="students"] figure.quote blockquote', e => e.length) === 1, 'students: testimonial card rendered');
    ok(await page.$$eval('main img', els => els.length > 0 && els.every(i => i.loading === 'lazy' && i.alt.trim())), 'thumbnails lazy-load and have alt text');
    ok(await page.$$eval('main video', e => e.length) === 0, 'no video element exists until a visitor taps play');
    ok(st.assets.every(u => !/1600|\.mp4/.test(u)), 'only thumbnails load with the page (no full-size photos or video files)');
    const reel = await page.$eval('[data-media="featured"] a.tile', a => [a.href, a.target, a.rel, a.getAttribute('aria-label')]);
    ok(reel[0] === 'https://www.instagram.com/reel/TESTONLY/' && reel[1] === '_blank' && /noopener/.test(reel[2]) && /Instagram/.test(reel[3]), 'reel card opens the original post in a new tab');

    // keyboard: open a photo with Enter, close with Escape, focus returns
    const photo = page.locator('[data-media="classroom"] button.tile').first();
    await photo.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.getElementById('viewer').open) && await page.evaluate(() => document.activeElement.id) === 'viewerClose', 'photo opens with Enter; focus moves to Close');
    ok(await page.$eval('#viewerMedia img', i => i.getAttribute('src') === 'media-assets/test-1-1600.jpg' && i.alt === 'Test classroom photo'), 'viewer shows the full-size photo with its alt text');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    ok(!(await page.evaluate(() => document.getElementById('viewer').open)) && await photo.evaluate(e => e === document.activeElement), 'Escape closes the viewer; focus returns to the photo');

    // video: plays only after the tap, with controls and captions
    await page.click('[data-media="featured"] button.tile');
    await page.waitForTimeout(300);
    const v = await page.$eval('#viewerMedia video', v => ({ controls: v.controls, autoplay: v.autoplay, src: v.getAttribute('src'), track: !!v.querySelector('track[kind="captions"]'), label: v.getAttribute('aria-label') }));
    ok(v.controls && !v.autoplay && v.src === 'media-assets/test-clip.mp4' && v.track && v.label === 'Test video', 'tapping a video opens it with controls, captions track and title (no autoplay attribute)');
    ok(await page.textContent('#viewerCap') === 'Test videoTest caption', 'video title and caption shown');
    await page.click('#viewerClose');
    await page.waitForTimeout(200);
    ok(await page.$$eval('#viewerMedia video', e => e.length) === 0, 'closing stops and removes the video');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no forbidden requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL MEDIA PAGE CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
