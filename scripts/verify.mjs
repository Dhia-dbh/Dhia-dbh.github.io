// End-to-end visual and behavioral checks. Run against `npm run preview`:
//   node scripts/verify.mjs [baseUrl]
// Writes screenshots to screenshots/ and a summary to screenshots/report.json.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = 'screenshots';
mkdirSync(out, { recursive: true });

const GPU_ARGS = ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'];
const results = [];
const metrics = {};
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const wait = (page, ms) => page.waitForTimeout(ms);

const browser = await chromium.launch({ headless: true, args: GPU_ARGS });

// ---------------------------------------------------------------- desktop
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  let transfer = 0;
  const requests = [];
  cdp.on('Network.loadingFinished', (e) => (transfer += e.encodedDataLength));
  cdp.on('Network.requestWillBeSent', (e) => requests.push(e.request.url));

  const state = () =>
    page.evaluate(() => {
      const s = window.__app.state();
      return {
        mode: s.mode,
        focusedId: s.focusedId,
        hoveredId: s.hoveredId,
        inClouds: s.inClouds,
        paused: s.canvasPaused,
      };
    });
  const camera = () => page.evaluate(() => window.__app.camera());
  const tl = () => page.evaluate(() => ({ ...window.__app.tl }));
  const maxScroll = () =>
    page.evaluate(() => document.querySelector('.track').offsetHeight - window.innerHeight);
  const scrollToProgress = (p) => page.evaluate((q) => window.__app.scrollToProgress(q), p);
  const near = (a, b, eps = 0.6) => a.every((v, i) => Math.abs(v - b[i]) < eps);

  const t0 = Date.now();
  await page.goto(`${base}/?debug`);
  await wait(page, 350);
  const loaderText = await page
    .locator('.loader__phrase')
    .textContent()
    .catch(() => null);
  await page.screenshot({ path: `${out}/01-loader.png` });
  check('loader visible with phrase', !!loaderText, loaderText ?? '');

  await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
  metrics.loaderMs = Date.now() - t0;
  check('loader stayed at least 1.5 s', metrics.loaderMs >= 1500, `${metrics.loaderMs} ms`);
  await wait(page, 1500);
  metrics.firstLoadTransferKB = Math.round(transfer / 1024);
  await page.screenshot({ path: `${out}/02-overview.png` });
  const overviewCam = await camera();

  // recruiter shortcut: CV download plus icon links that announce they open a new tab
  const shortcut = await page.evaluate(() =>
    [...document.querySelectorAll('.shortcut a')].map((a) => ({
      name: a.getAttribute('aria-label') ?? a.textContent.trim(),
      download: a.hasAttribute('download'),
      external: a.target === '_blank',
      arrow: !!a.querySelector('.icon-ext'),
    })),
  );
  check(
    'shortcut: CV download, LinkedIn and GitHub icons with external arrows',
    shortcut.length === 3 &&
      shortcut[0].download &&
      shortcut.slice(1).every((l) => l.external && l.arrow),
    shortcut.map((l) => l.name).join(', '),
  );
  const unmarked = await page.evaluate(
    () =>
      [...document.querySelectorAll('#root a[target="_blank"]')].filter(
        (a) => !a.querySelector('.icon-ext'),
      ).length,
  );
  check('every external link shows the external arrow', unmarked === 0, `${unmarked} without`);

  // FPS at overview
  await wait(page, 2500);
  metrics.fpsOverview = await page.evaluate(() => window.__perf);

  // wheel scrolls the page, never zooms
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 300);
  await wait(page, 1200);
  const yAfterWheel = await page.evaluate(() => window.scrollY);
  check('wheel scrolls the page', yAfterWheel > 0, `scrollY=${yAfterWheel}`);
  await page.evaluate(() => window.__app.scrollTo(0));
  await wait(page, 2200);
  const camBack = await camera();
  check(
    'camera back at exact overview after scrolling up (no zoom drift)',
    near(camBack, overviewCam),
    JSON.stringify(camBack.map((v) => +v.toFixed(2))),
  );
  check('mode overview at top', (await state()).mode === 'overview');

  // hover label
  const edu = await page.evaluate(() => window.__app.project('education'));
  await page.mouse.move(edu.x, edu.y);
  await wait(page, 500);
  const hoverState = await state();
  const labelVisible = await page.locator('.island-label[data-visible="true"]').count();
  check(
    'hover highlights island and shows label',
    hoverState.hoveredId === 'education' && labelVisible === 1,
  );
  await page.screenshot({ path: `${out}/03-hover.png` });

  // click island
  await page.mouse.click(edu.x, edu.y);
  await wait(page, 2000);
  let s = await state();
  check('click island focuses it', s.mode === 'focused' && s.focusedId === 'education');
  check('info card open', await page.locator('#island-card').isVisible());
  await page.screenshot({ path: `${out}/04-focus-education.png` });

  // Esc
  await page.keyboard.press('Escape');
  await wait(page, 3000);
  s = await state();
  check(
    'Esc returns to overview',
    s.mode === 'overview' && (await page.locator('#island-card').count()) === 0,
  );
  check('camera returned to overview pose', near(await camera(), overviewCam));

  // navbar jump, then jump again while focused
  await page.getByRole('button', { name: 'NeurIPS', exact: true }).click();
  await wait(page, 2000);
  s = await state();
  check('navbar opens island', s.focusedId === 'eeg');
  await page.screenshot({ path: `${out}/05-focus-eeg.png` });
  await page.getByRole('button', { name: 'Germany', exact: true }).click();
  await wait(page, 2000);
  s = await state();
  check('navbar jumps straight to another island while focused', s.focusedId === 'research');
  await page.screenshot({ path: `${out}/06-focus-research.png` });

  // Back to map
  await page.getByRole('button', { name: /Back to map/ }).click();
  await wait(page, 2000);
  check('"Back to map" returns to overview', (await state()).mode === 'overview');

  // click empty ocean
  await page.getByRole('button', { name: 'Skills', exact: true }).click();
  await wait(page, 1800);
  await page.mouse.click(160, 640);
  await wait(page, 1800);
  check('click on empty ocean returns to overview', (await state()).mode === 'overview');

  // keyboard
  await page.getByRole('button', { name: 'Hackathons', exact: true }).focus();
  await page.keyboard.press('Enter');
  await wait(page, 2000);
  s = await state();
  check('keyboard Enter on navbar item focuses island', s.focusedId === 'hackathons');
  await page.screenshot({ path: `${out}/07-keyboard-hackathons.png` });

  // scrolling while focused returns to overview first, then the path continues
  await page.mouse.move(400, 450);
  await page.mouse.wheel(0, 500);
  await wait(page, 600);
  s = await state();
  check(
    'scrolling while focused closes the card and enters scroll mode',
    s.mode === 'scroll' && (await page.locator('#island-card').count()) === 0,
  );
  await page.evaluate(() => window.__app.scrollTo(0));
  await wait(page, 2200);

  // navbar click mid-scroll: scroll back to the top, then open the island
  await scrollToProgress(0.3);
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Products', exact: true }).click();
  await wait(page, 3500);
  s = await state();
  check(
    'navbar click mid-scroll returns to the map and opens the island',
    s.mode === 'focused' && s.focusedId === 'products',
  );
  await page.screenshot({ path: `${out}/07b-focus-products.png` });
  await page.keyboard.press('Escape');
  await wait(page, 2500);

  // act 2
  await scrollToProgress(0.3);
  await wait(page, 2500);
  const tDusk = await tl();
  check(
    'mid-dusk night value',
    tDusk.night > 0.3 && tDusk.night < 0.7,
    `night=${tDusk.night.toFixed(2)}`,
  );
  await page.screenshot({ path: `${out}/08-dusk.png` });

  await scrollToProgress(0.45);
  await wait(page, 2500);
  await page.screenshot({ path: `${out}/09-night-islands.png` });

  await scrollToProgress(0.66);
  await wait(page, 2500);
  s = await state();
  check(
    'navbar hidden inside the clouds',
    s.inClouds && (await page.locator('.navbar[data-hidden="true"]').count()) === 1,
  );
  await page.screenshot({ path: `${out}/10-clouds.png` });
  await wait(page, 2000);
  metrics.fpsClouds = await page.evaluate(() => window.__perf);

  // act 3, liquid trail
  await scrollToProgress(1);
  await wait(page, 2800);
  const tEnd = await tl();
  check('portrait composed at the end of the track', tEnd.portrait > 0.99);
  // the hold: scrolling on keeps the finished portrait pinned in place
  const camEnd = await camera();
  await page.evaluate((y) => window.__app.scrollTo(y - 4), await maxScroll());
  await wait(page, 1200);
  const held = await page.evaluate(
    () => document.querySelector('canvas').getBoundingClientRect().top,
  );
  check(
    'the portrait stays pinned through the hold',
    held === 0 && (await tl()).portrait > 0.99 && near(await camera(), camEnd, 0.05),
  );
  await scrollToProgress(1);
  await wait(page, 1200);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    await page.mouse.move(560 + t * 360, 360 + Math.sin(t * Math.PI * 2) * 140);
    await wait(page, 14);
  }
  await page.screenshot({ path: `${out}/11-portrait-trail.png` });
  await wait(page, 2600);
  await page.screenshot({ path: `${out}/12-portrait-faded.png` });
  metrics.fpsPortrait = await page.evaluate(() => window.__perf);
  // scrolling through the hold while moving the mouse keeps drawing (touchpad users)
  const strokes = () => page.evaluate(() => window.__perf.strokes);
  const sBefore = await strokes();
  for (let i = 0; i < 40; i++) {
    await page.mouse.wheel(0, 6);
    await page.mouse.move(520 + i * 9, 380 + Math.sin(i / 6) * 120);
    await wait(page, 16);
  }
  await wait(page, 700);
  check(
    'the trail keeps drawing while scrolling through the hold',
    (await strokes()) - sBefore > 30,
  );

  // reverse
  await scrollToProgress(0.3);
  await wait(page, 2500);
  const tRev = await tl();
  s = await state();
  check(
    'scrolling up hides the portrait and shows the navbar again',
    tRev.portrait < 0.01 && !s.inClouds,
  );
  await page.evaluate(() => window.__app.scrollTo(0));
  await wait(page, 2500);
  const tTop = await tl();
  s = await state();
  check(
    'back at the top: day again, overview mode',
    tTop.night < 0.01 && s.mode === 'overview' && near(await camera(), overviewCam),
  );

  // act 4
  const trackEnd = await page.evaluate(() => document.querySelector('.track').offsetHeight);
  await page.evaluate((y) => window.__app.scrollTo(y), trackEnd);
  await wait(page, 2000);
  await page.screenshot({ path: `${out}/13-footer.png` });
  await page.evaluate(() => window.__app.scrollTo(document.body.scrollHeight));
  await wait(page, 1500);
  await page.screenshot({ path: `${out}/13b-footer-end.png` });
  check('canvas paused once scrolled past', (await state()).paused);

  metrics.desktopRequests = requests
    .filter((u) => u.startsWith(base))
    .map((u) => u.replace(base, ''));
  check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------------------------------------------------------------- reduced motion
{
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  await page.goto(`${base}/?debug`);
  await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
  await wait(page, 800);
  await page.getByRole('button', { name: 'Education', exact: true }).click();
  await wait(page, 450);
  const cam = await page.evaluate(() => window.__app.camera());
  await wait(page, 600);
  const cam2 = await page.evaluate(() => window.__app.camera());
  check(
    'reduced motion: camera cuts instead of flying',
    cam.every((v, i) => Math.abs(v - cam2[i]) < 0.01),
  );
  await page.keyboard.press('Escape');
  await wait(page, 400);
  const m = await page.evaluate(
    () => document.querySelector('.track').offsetHeight - window.innerHeight,
  );
  await page.evaluate((y) => window.__app.scrollTo(y), m);
  await wait(page, 1200);
  for (let i = 0; i <= 30; i++) await page.mouse.move(560 + i * 12, 380 + (i % 5) * 10);
  await wait(page, 100);
  await page.screenshot({ path: `${out}/14-reduced-motion-portrait.png` });
  const t = await page.evaluate(() => ({ ...window.__app.tl }));
  check('reduced motion: scroll jumps straight to the composed portrait', t.portrait > 0.99);
  await ctx.close();
}

// ---------------------------------------------------------------- phone map
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const urls = [];
  let bytes = 0;
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  page.on('request', (r) => urls.push(r.url()));
  await page.goto(`${base}/?debug`);
  await page.waitForSelector('.loader', { state: 'detached', timeout: 90000 });
  await wait(page, 1200);
  await page.screenshot({ path: `${out}/15-phone-map.png` });
  const kind = await page.evaluate(() => document.documentElement.dataset.experience);
  check('phone gets the 3D map', kind === 'phone', kind);
  check('phone never requests the desktop story chunk', !urls.some((u) => /\/Experience-/.test(u)));
  const nav = await page.locator('.navbar--phone').boundingBox();
  check(
    'phone navbar sits at the bottom',
    nav && nav.y + nav.height >= 844 - 1,
    JSON.stringify(nav),
  );
  await page.locator('.navbar--phone button', { hasText: 'Products' }).tap();
  await wait(page, 2600);
  let s = await page.evaluate(() => window.__app.state());
  check('phone navbar flies to an island and opens its sheet', s.focusedId === 'products');
  await page.screenshot({ path: `${out}/16-phone-island.png` });
  await page.locator('.navbar--phone button', { hasText: 'Map' }).tap();
  await wait(page, 2200);
  const pt = await page.evaluate(() => window.__app.project('eeg'));
  await page.touchscreen.tap(pt.x, pt.y);
  await wait(page, 2600);
  s = await page.evaluate(() => window.__app.state());
  check('tapping an island on the phone map opens it', s.focusedId === 'eeg');
  await page.locator('.navbar--phone button', { hasText: 'Contact' }).tap();
  await wait(page, 1200);
  check('phone contact sheet opens', (await page.locator('.card--contact').count()) === 1);
  await page.screenshot({ path: `${out}/17-phone-contact.png` });
  metrics.phoneTransferKB = Math.round(bytes / 1024);
  metrics.phoneFps = await page.evaluate(() => window.__perf?.fps);
  await ctx.close();
}

// ---------------------------------------------------------------- lite page
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const urls = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto(`${base}/?lite`, { waitUntil: 'networkidle' });
  await wait(page, 500);
  await page.screenshot({ path: `${out}/18-lite.png` });
  const threeChunk = urls.filter((u) => /Experience|three|fiber|drei/i.test(u));
  check('?lite shows the voyage page', (await page.locator('.lite .voyage').count()) === 1);
  check(
    'the voyage page never requests a 3D chunk',
    threeChunk.length === 0,
    threeChunk.join(', '),
  );
  const nav = await page.locator('.voyage__nav').boundingBox();
  check(
    'voyage chips sit at the bottom',
    nav && nav.y + nav.height >= 844 - 1,
    JSON.stringify(nav),
  );
  check(
    'voyage page has no sideways scroll',
    (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0,
  );
  await ctx.close();
}

// ---------------------------------------------------------------- SEO (no JS)
{
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base);
  const title = await page.title();
  const desc = await page.locator('meta[name="description"]').getAttribute('content');
  const og = await page.locator('meta[property="og:title"]').getAttribute('content');
  const articles = await page.locator('#seo-content article').count();
  check(
    'title, meta description and Open Graph present without JS',
    !!title && !!desc && !!og,
    title,
  );
  check('all island content present as static DOM text', articles === 7, `${articles} articles`);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync(`${out}/report.json`, JSON.stringify({ results, metrics }, null, 2));
console.log(
  '\nmetrics:',
  JSON.stringify(metrics, (k, v) => (k.endsWith('Requests') ? undefined : v), 2),
);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
