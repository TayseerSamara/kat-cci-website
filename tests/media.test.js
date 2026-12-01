// /media — KAT CCI Media & Brand Partnerships (social-media performance dashboard): exact supplied figures only,
// scroll-triggered count-up / bar / ring animation that runs once, prefers-reduced-motion, contact
// (nora@katcci.com only), navigation, mobile layout, accessibility, and no contact with Stripe /
// Firestore writes / EmailJS / Formspree. Google is stubbed (google-stub.js).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { stubGoogle } = require('./google-stub');

const SITE = process.env.SITE || 'http://localhost:5058';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MAILTO = 'mailto:nora@katcci.com?subject=KAT%20CCI%20Media%20%26%20Partnership%20Inquiry';
const IG = 'https://www.instagram.com/katcci_';
let fails = 0;
const ok = (c, l) => { console.log((c ? '  ✔ ' : '  ✘ ') + l); if (!c) fails++; };
const norm = s => (s || '').replace(/\s+/g, ' ').trim();

async function newPage(browser, viewport, extra) {
  const ctx = await browser.newContext(Object.assign(viewport ? { viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700 } : {}, extra || {}));
  await stubGoogle(ctx);
  const st = { errors: [], forbidden: [], assets: [] };
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)*(stripe\.com|emailjs\.com|formspree\.io)\/|Firestore\/Write/, r => { st.forbidden.push(r.request().url()); r.abort(); });
  await ctx.route(/\/media-assets\//, r => { st.assets.push(r.request().url()); return r.continue(); });
  const page = await ctx.newPage();
  page.on('pageerror', e => st.errors.push(e.message));
  return { ctx, page, st };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  // ── the figures exactly as supplied (Instagram Professional Dashboard, Oct 31–Nov 29, 2026, + Reel view counts) ──
  const KPIS = [['28,201', 'Instagram Followers'], ['467,666', 'Views in the Last 30 Days'], ['203,506', 'Monthly Viewers'], ['35,600+', 'Monthly Content Interactions']];
  const SECONDARY = [['428,000', 'Monthly Reel Views'], ['39,000', 'Monthly Story Views'], ['13,000', 'Monthly Profile Visits'], ['517', 'Monthly Bio Link Taps'], ['1,717', 'Net New Monthly Followers'], ['6.5%', 'Monthly Follower Growth']];
  const REELS = [341, 215, 176, 166, 145, 142, 110, 100];   // all eight, for the 1.39M+ total and the PDF
  const FEATURED = [['341K', 'https://www.instagram.com/reel/Dakz872u4Xf/'], ['215K', 'https://www.instagram.com/reel/DdrdW3PJkgC/'], ['176K', 'https://www.instagram.com/reel/DcbqE5UJdch/']];
  const AGE = [['18–24', '3.6%'], ['25–34', '17.7%'], ['35–44', '33.6%'], ['45–54', '29.1%'], ['55–64', '12.5%'], ['65+', '3.5%']];
  const MARKETS = [['United States', '52.3%'], ['Brazil', '14.1%'], ['Argentina', '2.3%'], ['France', '2.1%'], ['Mexico', '2.1%']];
  const LANGS = [['English', '57%'], ['Spanish', '15.4%'], ['Portuguese', '14.6%'], ['French', '2.8%'], ['Arabic', '1.9%']];
  const OPPS = ['Sponsored Lifestyle Content', 'Instagram Reel & Story Campaigns', 'Brand Ambassadorships', 'Apparel & Lifestyle Collaborations', 'User-Generated Content (UGC)', 'Event Appearances & Coverage', 'Long-Term Creative Partnerships', 'Custom Brand Campaigns'];
  const ATTRIB = 'Analytics sourced from Instagram Professional Dashboard and individual Reel view counts. Updated November 2026. Monthly reporting period: October 31–November 29, 2026.';
  const J = x => JSON.stringify(x);
  const finals = (page, sel) => page.$$eval(sel, els => els.map(e => e.querySelector('.sr-only').textContent));
  const shown = (page, sel) => page.$$eval(sel, els => els.map(e => e.textContent));
  const scrollTo = (page, sel) => page.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: 'instant', block: 'center' }), sel);

  console.log('Content: exact supplied figures (' + SITE + '/media)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 1366, height: 900 }, { reducedMotion: 'reduce' });
    const res = await page.goto(SITE + '/media', { waitUntil: 'load' });
    ok(res.status() === 200, '/media serves the page (200)');
    ok(await page.title() === 'KAT CCI | Media & Brand Partnerships', 'title: KAT CCI | Media & Brand Partnerships');
    ok(await page.getAttribute('meta[name="description"]', 'content') === 'KAT CCI media kit: Instagram reach, audience demographics, top-performing content and brand partnership opportunities for lifestyle, apparel, outdoor and safety-education brands.', 'meta description describes the media kit');
    ok(!(await page.$('meta[name="robots"]')) && !(await page.$('meta[name="googlebot"]')), '/media is indexable (no robots noindex)');
    ok(await page.getAttribute('link[rel="canonical"]', 'href') === 'https://www.katcci.com/media' && await page.getAttribute('meta[property="og:image"]', 'content') === 'https://www.katcci.com/kat-cci-logo.png', 'canonical + share preview (logo only)');
    ok(norm(await page.textContent('h1')).replace(/ /g, ' ') === 'KAT CCI | Media & Brand Partnerships', 'hero: KAT CCI | Media & Brand Partnerships');
    ok(norm(await page.textContent('.hero .sub')) === 'Digital Reach & Audience Growth', 'hero subheading: Digital Reach & Audience Growth');
    ok(norm(await page.textContent('.hero .lede')) === 'KAT CCI combines professional instruction, safety education, authentic personality and lifestyle content with a growing domestic and international digital audience.', 'hero supporting copy matches');
    const h2 = await page.$$eval('main h2', els => els.filter(e => e.offsetParent).map(e => e.textContent.trim()));
    ok(J(h2) === J(['Meet the Founder', 'Headline Metrics', 'Featured Content', 'Audience Demographics', 'Global Audience', 'Audience Languages', 'Digital Presence', 'Partnership Opportunities', 'Let’s Work Together']), 'sections in order: ' + h2.join(' · '));

    ok(norm(await page.textContent('#founderName')) === 'Nora' && norm(await page.textContent('#founderTitle2')) === 'Founder & CEO | KAT CCI' && norm(await page.textContent('#founder .role')) === 'Certified Firearm Instructor & Lifestyle Content Creator' &&
       J(await page.$$eval('#founder .founder-copy p:not(.role):not(.values):not(.founder-name):not(.founder-title)', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))) === J([
         'KAT CCI combines professional firearms education with authentic lifestyle content, confidence, personality and community engagement.',
         'Through hands-on instruction and a growing digital platform, KAT CCI has developed a distinctive voice that connects professional education with lifestyle storytelling and brand partnership opportunities.']) &&
       norm(await page.textContent('#founder .values')) === 'Education. Confidence. Authenticity. Empowerment.', 'Meet the Founder: Nora · Founder & CEO | KAT CCI · Certified Firearm Instructor & Lifestyle Content Creator, then the existing copy');
    const order = await page.$$eval('main > section', els => els.map(e => e.id || e.className.split(' ')[0]));
    ok(order.indexOf('founder') === 1 && order.indexOf('metrics') === 2, 'Meet the Founder sits right after the hero, before the headline metrics');
    const photos = await page.$$eval('main img:not(.rc-logo):not([src*="/reel-"]):not([src^="media-assets/reel-"])', els => els.map(i => ({ src: i.getAttribute('src'), sec: i.closest('section').id, alt: i.alt, lazy: i.loading, srcset: i.getAttribute('srcset') || '' })));
    ok(J(photos.map(p => [p.sec, p.src])) === J([['founder', 'media-assets/founder-classroom-1080.webp'], ['presence', 'media-assets/range-target-1080.webp'], ['opportunities', 'media-assets/lifestyle-wall-1080.webp']]), 'photos: classroom → Meet the Founder, range/target → Digital Presence, lifestyle wall → Partnership Opportunities');
    ok(photos.every(p => p.alt.length > 20 && /640w/.test(p.srcset) && /1080w/.test(p.srcset)) && photos[0].lazy !== 'lazy' && photos.slice(1).every(p => p.lazy === 'lazy'), 'photos have descriptive alt text and responsive sizes; founder photo loads first, the others lazily');
    ok(await page.$eval('#founder img', i => i.complete && i.naturalWidth > 0 && /founder-classroom-(640|1080)\.webp$/.test(i.currentSrc)), 'founder photo loads with the page (responsive size)');
    ok(await page.$$eval('#heroKit, #contactKit', els => els.map(a => a.getAttribute('href') + '|' + a.getAttribute('download')).join(',')) === '/media-kit.pdf|KAT-CCI-Media-Kit.pdf,/media-kit.pdf|KAT-CCI-Media-Kit.pdf', 'Download Media Kit (PDF) in the hero and the CTA');
    const pdf = await page.request.get(SITE + '/media-kit.pdf');
    const pdfBody = await pdf.body();
    ok(pdf.status() === 200 && /application\/pdf/.test(pdf.headers()['content-type'] || '') && pdfBody.slice(0, 5).toString() === '%PDF-' && pdfBody.length < 2.5e6, `/media-kit.pdf is served as a PDF (${Math.round(pdfBody.length / 1024)} KB)`);

    ok(J(await page.$$eval('.kpi', els => els.map(e => [e.querySelector('.kpi-v .sr-only').textContent, e.querySelector('.kpi-l').textContent]))) === J(KPIS), 'four headline KPIs: 28,201 · 467,666 · 203,506 · 35,600+ with their labels');
    ok(J(await page.$$eval('.stat', els => els.map(e => [e.querySelector('.stat-v .sr-only').textContent, e.querySelector('.stat-l').textContent]))) === J(SECONDARY), 'six secondary metrics: 428,000 · 39,000 · 13,000 · 517 · 1,717 · 6.5%');
    ok(J(await page.$$eval('.stat', els => els.map(e => !!e.querySelector('.trend')))) === J([false, false, false, false, false, true]), 'upward trend indicator only beside follower growth');

    ok(norm(await page.textContent('#featured .intro')) === 'Explore some of KAT CCI’s highest-performing content.', 'Featured Content: “Explore some of KAT CCI’s highest-performing content.”');
    const cards = await page.$$eval('#featured .rc', els => els.map(li => { const a = li.querySelector('a.reel-card'); return { href: a.getAttribute('href'), target: a.target, rel: a.rel, views: a.querySelector('.rc-views .sr-only').textContent, name: a.innerText.replace(/\s+/g, ' ').trim(), play: !!a.querySelector('.rc-play svg'), cover: (a.querySelector('.rc-cover img') || {}).getAttribute ? a.querySelector('.rc-cover img').getAttribute('src') : null, pending: li.classList.contains('rc-pending') }; }));
    ok(cards.length === 3 && J(cards.map(c => [c.views, c.href])) === J(FEATURED), 'exactly 3 Reel cards: 341K, 215K, 176K, each linked to its exact Reel');
    ok(cards.every(c => c.target === '_blank' && /noopener/.test(c.rel) && (c.pending ? c.play : !c.play)), 'each card opens Instagram in a new tab; real covers keep their own play symbol (no second icon drawn)');
    ok(cards.every((c, i) => !c.pending && c.cover === `media-assets/reel-${FEATURED[i][1].split('/')[4]}.webp`), 'covers: Tony’s official covers on all three cards (341K → first, 215K → second, 176K → third screenshot)');
    ok(await page.$$eval('#featured .rc-cover img', els => els.every(i => +i.getAttribute('width') === 464 && +i.getAttribute('height') === 825)), 'covers are cropped to 9:16 (464 × 825, not upscaled)');
    ok(await page.$$eval('#featured a.reel-card', els => els.every(a => a.querySelector('.rc-views').innerText.includes('views') && /Watch on Instagram/.test(a.textContent))) && await page.$$eval('.reel, .reels, .hb-t', e => e.filter(x => x.closest('#featured')).length) === 0, 'cards show the view count; no performance bars left in this section');
    const raw = await (await page.request.get(SITE + '/media')).text();
    ok(J([...new Set(raw.match(/\b\d{3}K\b/g) || [])].sort()) === J(['176K', '215K', '341K']) && !/Top-Performing Content|>Reel [1-8]<|class="reels?[ "]|REEL_URLS|linkReels/.test(raw) && (raw.match(/\beight\b/gi) || []).length === 1, 'raw served HTML lists only the three featured Reels (no leftover eight-Reel markup; “eight” only in the 1.39M+ line)');
    ok(norm(await page.textContent('#igMore')) === 'View More on Instagram → @katcci_ (opens in a new tab)' && await page.getAttribute('#igMore', 'href') === IG, 'View More on Instagram → @katcci_ links to the profile');
    ok(norm(await page.textContent('#topLine')) === '1.39M+ combined lifetime views across eight top-performing Reels.' && REELS.reduce((a, b) => a + b) === 1395, 'keeps the verified “1.39M+ combined lifetime views across eight top-performing Reels.” (sum = 1,395K)');

    const bars = sel => page.$$eval(sel + ' .hbars li', els => els.map(li => [li.querySelector('.hb-l').textContent, li.querySelector('.hb-v .sr-only').textContent, li.querySelector('.hb-t i').style.getPropertyValue('--w'), li.classList.contains('focus')]));
    const check = (rows, exp) => J(rows.map(r => [r[0], r[1]])) === J(exp) && rows.every(r => r[2] === r[1]);
    const age = await bars('#age'), markets = await bars('#markets'), langs = await bars('#languages');
    ok(J(await page.$$eval('#gender .legend li', els => els.map(li => li.querySelector('.lg-l').textContent + ' ' + li.querySelector('.lg-v .sr-only').textContent))) === J(['Male 96.4%', 'Female 3.6%']) && await page.$eval('.donut-c', e => e.querySelector('b').textContent + ' ' + e.querySelector('span').textContent) === '96.4% Male', 'Gender ring with Male 96.4% / Female 3.6% shown beside it');
    const dash = await page.$$eval('.donut .seg', els => els.map(e => parseFloat(getComputedStyle(e).strokeDasharray)));
    ok(Math.abs((dash[0] + 2) / 314.16 - 0.964) < 0.002 && Math.abs((dash[1] + 2) / 314.16 - 0.036) < 0.002, 'ring segments drawn at 96.4% and 3.6%');
    ok(check(age, AGE) && J(age.filter(r => r[3]).map(r => r[0])) === J(['35–44', '45–54']), 'Age Distribution: six bands, bars at true percentages, 35–54 highlighted');
    ok(norm(await page.textContent('#age .callout')) === '62.7% of the audience is between the ages of 35 and 54.', 'callout: 62.7% of the audience is between the ages of 35 and 54.');
    ok(check(markets, MARKETS) && J(markets.filter(r => r[3]).map(r => r[0])) === J(['United States']), 'Global Audience: five markets; United States dominant');
    ok(check(langs, LANGS) && J(langs.filter(r => r[3]).map(r => r[0])) === J(['English']), 'Audience Languages: five languages, same visual language');
    ok(await page.$$eval('main svg path, main svg circle', e => e.length) > 0 && await page.$$eval('svg[class*="map"], .map', e => e.length) === 0, 'percentage bars, no decorative world map');

    ok(norm(await page.textContent('#presence .editorial')) === 'KAT CCI combines professional instruction, safety education, authentic personality and lifestyle content. With a growing international audience and consistent short-form content performance, KAT CCI offers a distinctive voice across education, outdoor lifestyle and personal empowerment.', 'Digital Presence copy matches');
    ok(J(await page.$$eval('.opp .opp-t', e => e.map(x => x.textContent))) === J(OPPS), 'Partnership Opportunities: the 8 supplied offerings, in order');
    ok(norm(await page.textContent('#attribution')) === ATTRIB, 'analytics attribution at the bottom');

    // every number on the page is one of the supplied figures (no invented statistics or time series)
    const nums = await page.evaluate(() => {
      const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.count') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      const parts = []; while (w.nextNode()) parts.push(w.currentNode.nodeValue);
      return [...new Set((parts.join(' ').match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]$/, '')))].sort();
    });
    const allowed = ['28,201', '467,666', '203,506', '35,600', '30', '428,000', '39,000', '13,000', '517', '1,717', '6.5', '1.39', '341', '215', '176',
      '96.4', '3.6', '18', '24', '17.7', '25', '34', '33.6', '35', '44', '29.1', '45', '54', '12.5', '55', '64', '3.5', '65', '62.7', '52.3', '14.1', '2.3', '2.1', '57', '15.4', '14.6', '2.8', '1.9', '2026', '31', '29', '01', '02', '03', '04', '05', '06', '07', '08'];
    const extra = nums.filter(n => !allowed.includes(n));
    ok(extra.length === 0, 'every number shown is one of the supplied figures ' + extra.join(', '));
    ok(await page.$$eval('main canvas, main video, main iframe', e => e.length) === 0 && J(await page.$$eval('script[src]', e => e.map(x => new URL(x.src).hostname))) === J(['www.googletagmanager.com']), 'no charting library, canvas, video or embeds (plain HTML/CSS/SVG + a small script)');
    ok(await page.$$eval('img', els => els.every(i => /kat-cci-logo\.png$|\/media-assets\/(founder-classroom|range-target|lifestyle-wall)-1080\.webp$|\/media-assets\/reel-[\w-]+\.webp$/.test(i.src))), 'only the KAT CCI logo, the three approved KAT photos and real Reel covers are used (no stock images or third-party logos)');

    // CTA + contact
    ok(norm(await page.textContent('#contact')).includes('KAT CCI is open to paid collaborations, strategic partnerships and long-term brand relationships. Customized collaboration packages and professional rates are available upon request.'), 'Let’s Work Together copy matches');
    ok(norm(await page.textContent('#contactDiscuss')) === 'Discuss a Partnership' && await page.getAttribute('#contactDiscuss', 'href') === MAILTO && await page.$$eval('#contact .btn', e => e.length) === 1, 'CTA button: DISCUSS A PARTNERSHIP → nora@katcci.com');
    ok(J(await page.$$eval('#contactNora > *', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()))) === J(['Nora', 'Founder & CEO | KAT CCI', 'Media & Partnership Inquiries', 'nora@katcci.com']) && await page.getAttribute('#contactNora a.ce', 'href') === MAILTO, 'contact: Nora · Founder & CEO | KAT CCI · Media & Partnership Inquiries · nora@katcci.com (clickable)');
    ok(J(await page.$$eval('.contact-list > div', e => e.map(x => x.querySelector('dt').textContent + ': ' + x.querySelector('dd').textContent.replace(/\s+/g, ' ').trim()))) === J(['Website: www.katcci.com', 'Instagram: @katcci_ (opens in a new tab)']) && await page.getAttribute('.contact-list a[href="/"]', 'href') === '/', 'Website www.katcci.com and Instagram @katcci_ kept below');
    ok(!/partnership-rates|rate card|\$\s?\d/i.test(await page.content()), 'the private rate card is not linked or exposed (no /partnership-rates link, no prices)');
    const mails = await page.$$eval('a[href^="mailto:"]', els => els.map(a => a.getAttribute('href')));
    ok(mails.length >= 4 && mails.every(m => m === MAILTO), `all ${mails.length} email links go to nora@katcci.com with subject “KAT CCI Media & Partnership Inquiry”`);
    const emails = [...new Set((await page.content()).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [])];
    ok(J(emails) === J(['nora@katcci.com']), 'no other email address anywhere on the page');
    ok(!/reserve your spot|book now/i.test(await page.textContent('main')), 'booking is not a call-to-action on this page');
    const ext = await page.$$eval('a[href^="http"]', els => [...new Set(els.map(a => a.href))].sort());
    ok(J(ext) === J(['https://maps.google.com/?q=4604+W+137th+Street+Unit+D+Crestwood+IL+60445', IG, ...FEATURED.map(f => f[1]), 'https://www.snapchat.com/add/katcci_1'].sort()), 'external links: only Instagram (profile + the 3 Reels), Snapchat and the map');
    ok(await page.$$eval('a[target="_blank"]', els => els.every(a => /noopener/.test(a.rel))), 'every new-tab link has rel="noopener"');
    const src = (await page.content()).replace(/<!--[\s\S]*?-->/g, '');
    ok(!/stripe|firestore|firebase|emailjs|formspree|booking\.js|registration\.js|promos\.js|session_id|conversion/i.test(src), 'no Stripe / Firestore / EmailJS / booking / conversion code');

    // accessibility
    ok(await page.$$eval('h1', e => e.length) === 1, 'one h1');
    ok(await page.$$eval('.count', els => els.every(n => n.getAttribute('aria-hidden') === 'true' && n.nextElementSibling && n.nextElementSibling.classList.contains('sr-only') && n.nextElementSibling.textContent === n.textContent)), 'every animated number is hidden from screen readers, which read the final value instead');
    ok(await page.$$eval('.donut', e => e.every(x => x.getAttribute('aria-hidden') === 'true')), 'chart graphics are decorative; every value is also written out as text');
    ok(await page.$$eval('img', els => els.every(i => i.alt.trim() || (i.getAttribute('alt') === '' && i.closest('.rc-cover')))) && await page.$$eval('a, button', els => els.every(e => e.textContent.trim() || e.getAttribute('aria-label'))), 'images have alt text (Reel covers are decorative: the card link names the Reel); links and buttons have names');
    const nav = await page.$$eval('header nav a', els => els.map(a => [a.innerText.trim(), a.getAttribute('aria-current')]));
    ok(J(nav.map(n => n[0])) === J(['Home', 'Courses', 'About', 'Brand Partnerships', 'FAQ', 'Contact', '📅 Upcoming Classes']) && nav[3][1] === 'page', 'nav: … About, Brand Partnerships (current), FAQ …');
    ok(norm(await page.$eval('#mobileMenu a[aria-current="page"]', a => a.textContent)) === 'Brand Partnerships', 'mobile menu: Brand Partnerships');
    ok(norm(await page.$eval('footer a[href="/media"]', a => a.textContent)) === 'Media Kit', 'footer: Media Kit');
    ok(st.forbidden.length === 0 && st.errors.length === 0, 'no Stripe / EmailJS / Formspree / Firestore-write requests; no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Scroll animation (motion allowed)');
  {
    const { ctx, page, st } = await newPage(browser, { width: 1366, height: 900 });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.documentElement.classList.contains('anim')), 'animation enabled (html.anim)');
    ok(/<\/style>\s*<script>[\s\S]*?classList\.add\('anim'\)[\s\S]*?<\/script>\s*<\/head>/.test(await (await page.request.get(SITE + '/media')).text()), 'animation mode is switched on in <head>, before the first paint (no flash of final values)');
    ok(J(await shown(page, '.rc .count')) === J(FEATURED.map(() => '0K')) && await page.$eval('.rc', e => getComputedStyle(e).opacity) === '0' && !(await page.$eval('#featured [data-anim]', e => e.classList.contains('in'))), 'below the fold: Reel cards wait hidden with counters at 0');
    ok(J(await shown(page, '.kpi .count')) === J(KPIS.map(() => '0')) || J(await shown(page, '.kpi .count')) === J(KPIS.map((k, i) => i === 3 ? '0+' : '0')), 'headline KPIs wait at 0 below Meet the Founder');
    await scrollTo(page, '.kpis');
    await page.waitForTimeout(450);
    const kmid = (await shown(page, '.kpi .count'))[1];
    const smid = await shown(page, '.stat .count');
    const smidN = parseFloat(smid[0].replace(/,/g, ''));
    ok(/^\d{1,3}(,\d{3})*$/.test(smid[0]) && smidN > 0 && smidN < 428000 && /^\d\.\d%$/.test(smid[5]) && smid[5] !== '6.5%', `secondary metrics count up in the same scroll: comma-formatted (${smid[0]}), growth with one decimal (${smid[5]})`);
    ok(/^\d{1,3}(,\d{3})*$/.test(kmid) && +kmid.replace(/,/g, '') > 0 && +kmid.replace(/,/g, '') < 467666, `headline KPIs count up from 0 once scrolled into view (467,666 at ${kmid} after 0.45 s, comma-formatted)`);
    await page.waitForTimeout(1500);
    ok(J(await shown(page, '.kpi .count')) === J(KPIS.map(k => k[0])), 'headline KPIs land on 28,201 · 467,666 · 203,506 · 35,600+');

    ok(J(await shown(page, '.stat .count')) === J(SECONDARY.map(s => s[0])), 'secondary metrics finish exactly on 428,000 · 39,000 · 13,000 · 517 · 1,717 · 6.5%');

    await scrollTo(page, '.reel-cards');
    await page.waitForTimeout(450);
    const rmid = await shown(page, '.rc .count');
    ok(/^\d+K$/.test(rmid[0]) && +rmid[0].slice(0, -1) > 0 && +rmid[0].slice(0, -1) < 341, `Reel view counts count up from 0 (341K at ${rmid[0]} after 0.45 s)`);
    await page.waitForTimeout(1800);
    ok(J(await shown(page, '.rc .count')) === J(FEATURED.map(f => f[0])) && await page.$$eval('.rc', els => els.every(e => getComputedStyle(e).opacity === '1')), 'Reel cards fade in and land on 341K · 215K · 176K');

    await scrollTo(page, '#gender');
    await page.waitForTimeout(2200);
    ok(await page.$eval('.seg-m', e => parseFloat(getComputedStyle(e).strokeDasharray)) > 300 && await page.$eval('.seg-f', e => getComputedStyle(e).opacity) === '1', 'gender ring draws in once visible');
    for (const sel of ['#age', '#markets', '#languages']) { await scrollTo(page, sel); await page.waitForTimeout(150); }
    await page.waitForTimeout(1900);
    ok(J(await shown(page, '#markets .count')) === J(MARKETS.map(m => m[1])) && J(await shown(page, '#languages .count')) === J(LANGS.map(m => m[1])) && J(await shown(page, '#age .count')) === J(AGE.map(m => m[1])), 'percentage counters land on the exact values');

    // once only: leave and come back — nothing resets or replays
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
    await scrollTo(page, '.reel-cards'); await page.waitForTimeout(120);
    ok(J(await shown(page, '.rc .count')) === J(FEATURED.map(f => f[0])) && J(await shown(page, '.kpi .count')) === J(KPIS.map(k => k[0])), 'animations run once: scrolling back shows the final values (no replay)');
    ok(await page.$$eval('[data-anim]', els => els.every(e => e.classList.contains('in'))), 'every animated block has finished');
    ok(st.errors.length === 0, 'no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('prefers-reduced-motion');
  {
    const { ctx, page, st } = await newPage(browser, { width: 390, height: 844 }, { reducedMotion: 'reduce' });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    ok(!(await page.evaluate(() => document.documentElement.classList.contains('anim'))), 'no animation class when reduced motion is requested');
    ok(J(await shown(page, '.rc .count')) === J(FEATURED.map(f => f[0])) && J(await shown(page, '.stat .count')) === J(SECONDARY.map(s => s[0])), 'final values shown immediately, without scrolling');
    ok(await page.$eval('#markets .hb-t i', i => Math.abs(i.getBoundingClientRect().width / i.parentElement.getBoundingClientRect().width - 0.523) < 0.01) && await page.$eval('.rc', e => getComputedStyle(e).opacity) === '1' && await page.$eval('.seg-f', e => getComputedStyle(e).opacity) === '1', 'cards, bars and ring are shown in full immediately');
    ok(st.errors.length === 0, 'no JavaScript errors ' + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Public Media Kit PDF (no rates)');
  {
    const file = path.resolve(__dirname, '..', 'media-kit.pdf');
    let text = null, pages = 0;
    try {
      const out = require('child_process').execFileSync('osascript', ['-l', 'JavaScript', '-e',
        `ObjC.import("PDFKit"); const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(${JSON.stringify(file)})); d.pageCount + "\\n" + d.string.js`], { encoding: 'utf8' });
      pages = parseInt(out, 10); text = out.slice(out.indexOf('\n') + 1);
    } catch (e) { text = null; }
    if (text === null) console.log('  SKIPPED — PDF text extraction needs macOS PDFKit');
    else {
      const flat = text.replace(/\s+/g, '');
      ok(pages === 3, `media-kit.pdf has 3 pages (${pages})`);
      const must = ['KATCCI|Media&BrandPartnerships', 'DigitalReach&AudienceGrowth', 'MeettheFounder', 'Nora', 'Founder&CEO|KATCCI', 'CertifiedFirearmInstructor&LifestyleContentCreator', 'Media&PartnershipInquiries', 'Education.Confidence.Authenticity.Empowerment.',
        ...KPIS.flat(), ...SECONDARY.flat(), '1.39M+', ...FEATURED.map(f => f[0] + 'views'), 'FeaturedContent', '1.39M+combinedlifetimeviewsacrosseighttop-performingReels.', 'Male96.4%', 'Female3.6%', ...AGE.flat(), '62.7%oftheaudienceisbetweentheagesof35and54.',
        ...MARKETS.flat(), ...LANGS.flat(), ...OPPS, 'Let’sWorkTogether', 'Customizedcollaborationpackagesandprofessionalratesareavailableuponrequest.', 'www.katcci.com', '@katcci_', 'nora@katcci.com', ATTRIB];
      const missing = must.map(m => m.replace(/\s+/g, '')).filter(m => !flat.toLowerCase().includes(m.toLowerCase()));   // some labels are set in capitals
      ok(missing.length === 0, 'PDF carries the same figures and copy as /media ' + missing.join(' · '));
      ok(!/\$|ratecard|partnership-rates|perday|\/day|deposit|Essential|Signature|Premium/i.test(flat), 'PDF contains no rates, prices, packages or link to the private rate card');
      ok(!/166K|145K|142K|110K|100K|Reel[1-8]|Top-PerformingContent/.test(flat), 'PDF shows only the three featured Reels (old eight-Reel chart removed)');
      ok(J([...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [])]) === J(['nora@katcci.com']), 'PDF lists nora@katcci.com as the only email');
      // every clickable link in the PDF (read back with Apple PDFKit: page, URL, visible text under the link)
      const links = JSON.parse(require('child_process').execFileSync('osascript', ['-l', 'JavaScript', path.resolve(__dirname, 'media-kit', 'pdf-links.js'), file], { encoding: 'utf8' }));
      const L = links.map(l => [l.page, l.url, l.text]);
      FEATURED.forEach(([views, url]) => {
        const hits = links.filter(l => l.url === url);
        ok(hits.length === 1 && hits[0].page === 2 && hits[0].text.startsWith(views + ' views') && hits[0].w >= 90 && hits[0].h >= 160, `PDF: the ${views} cover card (image + view count) opens ${url}`);
      });
      ok(new Set(links.filter(l => /instagram\.com\/reel\//.test(l.url)).map(l => l.url)).size === 3 && links.filter(l => /instagram\.com\/reel\//.test(l.url)).length === 3, 'PDF: three Reel links, no URL reused');
      ok(J(L.filter(l => l[1].startsWith('mailto:'))) === J([[3, 'mailto:nora@katcci.com', 'nora@katcci.com']]), 'PDF: nora@katcci.com is a mailto:nora@katcci.com link (visible text unchanged)');
      ok(links.some(l => l.url === 'https://www.katcci.com/media' && /^View the interactive Media Kit https:\/\/www\.katcci\.com\/media/.test(l.text)), 'PDF: “View the interactive Media Kit” links to https://www.katcci.com/media');
      ok(links.some(l => l.url === 'https://www.katcci.com/' && l.text === 'www.katcci.com') && links.some(l => l.url === IG && l.text === '@katcci_'), 'PDF: website and Instagram references are still there (and clickable)');
      ok(links.length === 7 && links.every(l => /^(https:\/\/(www\.)?(katcci\.com|instagram\.com)\/|mailto:nora@katcci\.com$)/.test(l.url)), 'PDF: 7 links in total, all to katcci.com, Instagram or Nora');
    }
    const src = fs.readFileSync(path.resolve(__dirname, 'media-kit', 'media-kit.html'), 'utf8');
    ok(!/partnership-rates|\$\d/.test(src), 'PDF source has no prices and no rate-card link');
    ok(J((src.match(/<a class="rc[^"]*" href="([^"]+)"/g) || []).map(m => m.match(/href="([^"]+)"/)[1])) === J(FEATURED.map(f => f[1])), 'PDF Reel cards link to the same three Reels');
    ok(J((src.match(/src="img\/reel-([\w-]+)\.jpg"/g) || []).map(m => m.match(/reel-([\w-]+)\.jpg/)[1])) === J(FEATURED.map(f => f[1].split('/')[4])) && !/class="rp"/.test(src.replace(/\.rp[^}]*}/g, '')), 'PDF uses the same three covers, in order, with no second play icon');
  }

  console.log('Home page: navigation, Brand Partnerships section, footer');
  for (const [w, h] of [[1440, 900], [1024, 768], [820, 1000], [701, 900], [390, 844], [320, 640]]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: h });
    await page.goto(SITE + '/', { waitUntil: 'load' });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}px home: no horizontal scrolling`);
    if (w > 700) {
      const navText = await page.$$eval('header nav a', els => els.map(a => a.innerText.trim()));
      const fit = await page.evaluate(() => { const nav = document.querySelector('header nav'), a = nav.querySelector('a[href="/media"]'); return a.getBoundingClientRect().height < 48 && nav.getBoundingClientRect().right <= document.querySelector('.nav-wrap').getBoundingClientRect().right; });
      ok(navText[navText.indexOf('About') + 1] === 'Brand Partnerships' && navText[navText.indexOf('About') + 2] === 'FAQ' && fit, `${w}px home nav: About, Brand Partnerships, FAQ (one line, fits)`);
    } else {
      await page.click('.hamburger');
      ok(await page.isVisible('#mobileMenu a[href="/media"]') && norm(await page.$eval('#mobileMenu a[href="/media"]', a => a.textContent)) === 'Brand Partnerships', `${w}px home mobile menu: Brand Partnerships`);
      const rows = await page.$$eval('#mobileMenu a', els => els.map(a => [a.textContent.trim(), a.getAttribute('href'), Math.round(a.getBoundingClientRect().height), a.scrollWidth <= a.clientWidth + 1]));
      ok(rows.length === 9 && rows.every(r => r[2] >= 44 && r[3]), `${w}px home mobile menu: all ${rows.length} links are at least 44px tall and fit (${[...new Set(rows.map(r => r[2]))].join('/')}px)`);
      ok(J(rows.map(r => r[1])) === J(['#', '#features', '#how', '/media', '#faq', '#contact', 'tel:3127999965', 'sms:3127999965', '#upcoming']), `${w}px home mobile menu: links unchanged (Home, Courses, About, Brand Partnerships, FAQ, Contact, Call, Text, Upcoming Classes)`);
      await page.click('#mobileMenu a[href="#faq"]');
      await page.waitForTimeout(900);
      ok(await page.evaluate(() => { const r = document.getElementById('faq').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), `${w}px home mobile menu: tapping FAQ scrolls to the FAQ`);
      await page.evaluate(() => window.scrollTo(0, 0));
      if (!(await page.isVisible('#mobileMenu a[href="/media"]'))) await page.click('.hamburger');
      await page.click('#mobileMenu a[href="/media"]');
      await page.waitForURL(/\/media$/);
      ok(/Media & Brand Partnerships/.test(await page.textContent('h1')), `${w}px home mobile menu: tapping Brand Partnerships opens /media`);
      await page.goto(SITE + '/', { waitUntil: 'load' });
    }
    // Brand Partnerships section: after FAQ, before the contact section and footer
    const order = await page.$$eval('body > section, body > footer', els => els.map(e => e.id || e.tagName.toLowerCase()));
    ok(order.indexOf('partnerships') === order.indexOf('faq') + 1 && order.indexOf('contact') === order.indexOf('partnerships') + 1, `${w}px: Let’s Work Together sits after FAQ, before Contact and the footer`);
    const sec = await page.evaluate(() => { const s = document.getElementById('partnerships'); return { h2: s.querySelector('h2').textContent.trim(), ps: [...s.querySelectorAll('p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()), btn: s.querySelector('#viewMediaKit').textContent.replace(/\s+/g, ' ').trim(), href: s.querySelector('#viewMediaKit').getAttribute('href'), mail: s.querySelector('.partners-mail a').getAttribute('href'), bh: s.querySelector('#viewMediaKit').getBoundingClientRect().height, bw: s.querySelector('#viewMediaKit').getBoundingClientRect().width / s.querySelector('.partners-inner').getBoundingClientRect().width, mh: s.querySelector('.partners-mail a').getBoundingClientRect().height }; });
    if (w === 1440) {
      ok(sec.h2 === 'Let’s Work Together' && J(sec.ps) === J(['KAT CCI is open to paid collaborations, strategic partnerships and long-term brand relationships.', 'Explore audience insights, social media performance, featured content and partnership opportunities in the KAT CCI Media & Brand Partnerships Kit.', 'For media and partnership inquiries: nora@katcci.com']), 'home section: approved headline, copy and inquiry line');
      ok(sec.btn === 'View Media Kit →' && sec.href === '/media' && sec.mail === MAILTO, 'home section: VIEW MEDIA KIT → /media; nora@katcci.com is a clickable mailto');
      ok(norm(await page.$eval('footer a[href="/media"]', a => a.textContent)) === 'Media Kit' && J(await page.$$eval('a[href="/media"]', els => els.map(a => a.closest('nav') ? 'nav' : a.closest('#mobileMenu') ? 'menu' : a.closest('#partnerships') ? 'section' : a.closest('footer') ? 'footer' : 'other'))) === J(['nav', 'menu', 'section', 'footer']), 'home links to /media from the nav, mobile menu, the new section and the footer (Media Kit)');
      await page.click('#viewMediaKit');
      await page.waitForURL(/\/media$/);
      ok(/Media & Brand Partnerships/.test(await page.textContent('h1')), 'VIEW MEDIA KIT opens the Media & Brand Partnerships page');
    }
    if (w < 700) ok(sec.bh >= 48 && sec.bw > 0.95 && sec.mh >= 44 && await page.$eval('footer a[href="/media"]', a => a.getBoundingClientRect().height >= 44), `${w}px: View Media Kit is full-width (${Math.round(sec.bh)}px tall); email and footer Media Kit links are at least 44px tall`);
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  console.log('Responsive layout');
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [414, 896], [701, 900], [768, 1024], [1024, 768], [1440, 900]]) {
    const { ctx, page, st } = await newPage(browser, { width: w, height: h }, { reducedMotion: 'reduce' });
    await page.goto(SITE + '/media', { waitUntil: 'load' });
    await page.waitForTimeout(200);
    const cols = sel => page.evaluate(s => getComputedStyle(document.querySelector(s)).gridTemplateColumns.split(' ').length, sel);
    ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, `${w}px: no horizontal scrolling`);
    const k = await cols('.kpis'), s = await cols('.stats'), o = await cols('.opps');
    ok(k === (w < 360 ? 1 : w <= 1000 ? 2 : 4) && s === (w <= 700 ? 2 : w <= 1000 ? 3 : 6) && o === (w <= 1000 ? 1 : 2), `${w}px: KPIs in ${k}, metrics in ${s}, opportunities in ${o} column(s)`);
    const clipped = await page.$$eval('.kpi-v, .stat-v, .hbars li, .rc-meta, .legend li', els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 20)));
    ok(clipped.length === 0, `${w}px: no number or label is cut off ${clipped.join(', ')}`);
    const ratios = await page.$$eval('.photo', els => els.map(f => { const r = f.getBoundingClientRect(), i = f.querySelector('img'); return [f.className.split(' ')[1], +(r.width / r.height).toFixed(3), getComputedStyle(i).objectPosition, r.right <= innerWidth + 0.5]; }));
    ok(J(ratios) === J([['photo-founder', 0.8, '50% 38%', true], ['photo-range', 0.8, '60% 30%', true], ['photo-wall', 0.563, '50% 50%', true]]), `${w}px: photos keep the same framing (founder 4:5, range 4:5, lifestyle wall uncropped 9:16)`);
    const wrap = await page.evaluate(() => {
      const lines = e => { const r = e.getClientRects(); return new Set([...r].map(x => Math.round(x.top))).size; };
      const one = sel => [...document.querySelectorAll(sel)].every(e => e.getBoundingClientRect().height < parseFloat(getComputedStyle(e).fontSize) * 2);
      return { title: one('#founderTitle2') && one('#contactNora .cn-title') && one('#founderName'), groups: [...document.querySelectorAll('#founder .nw, #contactNora .nw')].every(n => lines(n) === 1), fits: [...document.querySelectorAll('#founder .nw')].every(n => n.getBoundingClientRect().right <= innerWidth) };
    });
    ok(wrap.title && wrap.groups && wrap.fits, `${w}px: “Nora” and “Founder & CEO | KAT CCI” stay on one line; the credential line only breaks after “&”`);
    const fl = await page.evaluate(() => { const ul = document.querySelector('.reel-cards'), c = [...ul.querySelectorAll('.reel-card')].map(a => a.getBoundingClientRect()); return { disp: getComputedStyle(ul).display, scrolls: ul.scrollWidth > ul.clientWidth + 1, w0: c[0].width / ul.clientWidth, sameRow: c.every(r => Math.abs(r.top - c[0].top) < 1), ratio: +(c[0].width / c[0].height).toFixed(3) }; });
    ok(w <= 700 ? (fl.disp === 'flex' && fl.scrolls && fl.w0 > 0.6 && fl.w0 < 0.9 && fl.ratio === 0.563) : (fl.disp === 'grid' && !fl.scrolls && fl.sameRow && fl.ratio === 0.563), `${w}px: ${w <= 700 ? 'Reel cards in a swipeable row (next card peeks in)' : '3 Reel cards across'}, 9:16 covers`);
    if (w < 700) {
      const small = await page.$$eval('.btn, #menuBtn, .contact-list a, #contactNora a, #igMore', els => els.filter(e => e.offsetParent).filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()));
      ok(small.length === 0, `${w}px: every button and contact link at least 44px high ${small.join(', ')}`);
      const h1 = await page.$eval('h1', e => parseFloat(getComputedStyle(e).fontSize));
      const p = await page.$eval('.hero .lede', e => parseFloat(getComputedStyle(e).fontSize));
      ok(h1 >= 36 && p >= 16, `${w}px: large heading (${h1}px) and readable body text (${p}px)`);
      ok(!(await page.evaluate(() => document.getElementById('quick').classList.contains('show'))), `${w}px: quick-contact bar hidden on the hero`);
      await scrollTo(page, '#demographics'); await page.waitForTimeout(400);
      const q = await page.$eval('#quick a', a => ({ show: a.parentElement.classList.contains('show'), href: a.getAttribute('href'), h: a.getBoundingClientRect().height, text: a.textContent.trim() }));
      ok(q.show && q.href === MAILTO && q.h >= 44 && q.text === 'Discuss a Partnership', `${w}px: after the hero, a “Discuss a Partnership” bar gives quick access to Nora`);
      await scrollTo(page, '#contact'); await page.waitForTimeout(400);
      ok(!(await page.evaluate(() => document.getElementById('quick').classList.contains('show'))), `${w}px: bar steps aside at the contact section`);
      await page.click('#menuBtn');
      ok(await page.isVisible('#mobileMenu a[href="/media"]') && await page.getAttribute('#menuBtn', 'aria-expanded') === 'true', `${w}px: hamburger opens the menu`);
    }
    ok(st.errors.length === 0, `${w}px: no JavaScript errors ` + st.errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL MEDIA PAGE CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
