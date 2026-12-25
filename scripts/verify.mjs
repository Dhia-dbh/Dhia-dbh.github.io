// End-to-end visual and behavioral checks. Run against `npm run preview`:
//   node scripts/verify.mjs [baseUrl] [section...]
// Sections: map, story, demos, reduced, phone, lite, seo. Without any, all of them run. They
// do not depend on each other, so they can also run side by side in separate processes.
// Writes screenshots to screenshots/, and a summary to screenshots/report.json on full runs.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const only = process.argv.slice(3);
const wants = (section) => !only.length || only.includes(section);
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

/** Desktop page with error and network recording, and the helpers its sections share. */
async function desktop() {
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
  /** Screens into the story, or one of its stops: 'demos', 'portrait'. */
  const scrollToStory = (at) => page.evaluate((q) => window.__app.scrollToStory(q), at);
  const near = (a, b, eps = 0.6) => a.every((v, i) => Math.abs(v - b[i]) < eps);

  const noErrors = () =>
    check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  const load = async () => {
    await page.goto(`${base}/?debug`);
    await page.waitForFunction(() => window.__app?.state().sceneReady, null, { timeout: 60000 });
    await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
    await wait(page, 1500);
  };
  return {
    ctx,
    page,
    requests,
    transferred: () => transfer,
    state,
    camera,
    tl,
    scrollToStory,
    near,
    load,
    noErrors,
  };
}

// ---------------------------------------------------------------- desktop map
if (wants('map')) {
  const { ctx, page, transferred, state, camera, scrollToStory, near, noErrors } = await desktop();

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
  metrics.firstLoadTransferKB = Math.round(transferred() / 1024);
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
  await scrollToStory(0.93);
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Products', exact: true }).click();
  await wait(page, 3500);
  s = await state();
  check(
    'navbar click mid-scroll returns to the map and opens the island',
    s.mode === 'focused' && s.focusedId === 'products',
  );
  await page.screenshot({ path: `${out}/07b-focus-products.png` });
  noErrors();
  await ctx.close();
}

// ---------------------------------------------------------------- desktop story
if (wants('story')) {
  const { ctx, page, requests, state, camera, tl, scrollToStory, near, load, noErrors } =
    await desktop();
  await load();
  const overviewCam = await camera();
  let s;

  // act 2
  await scrollToStory(0.93);
  await wait(page, 2500);
  const tDusk = await tl();
  check(
    'mid-dusk night value',
    tDusk.night > 0.3 && tDusk.night < 0.7,
    `night=${tDusk.night.toFixed(2)}`,
  );
  await page.screenshot({ path: `${out}/08-dusk.png` });

  await scrollToStory(1.5);
  await wait(page, 2500);
  await page.screenshot({ path: `${out}/09-night-islands.png` });

  await scrollToStory(2.3);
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
  // the flight itself: one way up, without a jump in speed
  const flight = await page.evaluate(async () => {
    const poses = [];
    window.__app.scrollToStory(0.05);
    await new Promise((r) => setTimeout(r, 1500));
    for (let at = 0.05; at <= 5.9; at += 0.05) {
      window.__app.scrollToStory(at);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      poses.push(window.__app.camera());
    }
    return poses;
  });
  const steps = flight.slice(1).map((p, i) => Math.hypot(p[1] - flight[i][1], p[2] - flight[i][2]));
  check(
    'the camera only goes up',
    flight.every((p, i) => i === 0 || p[1] >= flight[i - 1][1] - 0.05),
  );
  const jump = Math.max(...steps.slice(1).map((v, i) => Math.abs(v - steps[i])));
  check(
    'its speed never jumps',
    jump < 4 && Math.max(...steps) < 14,
    `at most ${Math.max(...steps).toFixed(1)} units per 0.05 screens, changing by ${jump.toFixed(1)}`,
  );

  await scrollToStory('portrait');
  await wait(page, 2800);
  const tEnd = await tl();
  check('portrait composed at the end of the track', tEnd.portrait > 0.99 && tEnd.rise > 0.99);
  // the hold: scrolling on keeps the finished portrait pinned in place
  const camEnd = await camera();
  const holdY = await page.evaluate(() => [window.scrollY, window.innerHeight]);
  await page.evaluate(([y, h]) => window.__app.scrollTo(y + h * 0.5), holdY);
  await wait(page, 1200);
  const held = await page.evaluate(
    () => document.querySelector('canvas').getBoundingClientRect().top,
  );
  check(
    'the portrait stays pinned through the hold',
    held === 0 && (await tl()).portrait > 0.99 && near(await camera(), camEnd, 0.05),
  );
  await scrollToStory('portrait');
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
  await scrollToStory(0.93);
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

  // three shooting stars circle the portrait, all the same way round
  await scrollToStory('portrait');
  await wait(page, 1500);
  const starsAt = () => page.evaluate(() => window.__app.shootingStars());
  const before = await starsAt();
  await wait(page, 1000);
  const after = await starsAt();
  const moved = after.map(([x, y], i) => Math.hypot(x - before[i][0], y - before[i][1]));
  check(
    'three shooting stars circle the portrait and stay on the screen',
    after.length === 3 &&
      moved.every((d) => d > 0.05) &&
      [...before, ...after].every(([x, y]) => Math.abs(x) < 0.98 && Math.abs(y) < 0.98),
    moved.map((d) => d.toFixed(2)).join(' '),
  );

  // nearest and biggest in front of the portrait, far and small behind it
  const halves = [];
  for (let i = 0; i < 8; i++) {
    halves.push(...(await starsAt()));
    await wait(page, 400);
  }
  check(
    'the stars pass in front of the portrait when near and behind it when far',
    halves.every(([, , distance, front]) => distance < 110 === (front === 1)) &&
      new Set(halves.map((h) => h[3])).size === 2,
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
  noErrors();
  await ctx.close();
}

// ---------------------------------------------------------------- desktop project demos
if (wants('demos')) {
  const { ctx, page, requests, state, tl, scrollToStory, load, noErrors } = await desktop();
  await load();
  const PROJECTS = 4;
  const front = () => page.locator('.orbit__info h3').textContent();
  const media = (r) => /\/projects\/.+\.(mp4|jpg)/.test(r);
  const videos = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.orbit video')].map((v) => ({
        playing: !v.paused && v.currentTime > 0,
        front: v.closest('.orbit__window').dataset.front === 'true',
        muted: v.muted,
        seconds: v.duration,
      })),
    );

  check('the map does not download any demo', !requests.some(media));
  await scrollToStory(2.6);
  await wait(page, 1800);
  check(
    'above the clouds: the demos are closed and out of the tab order, no portrait yet',
    (await page.locator('.orbit[data-open="false"][inert]').count()) === 1 &&
      (await tl()).portrait < 0.01 &&
      !(await page.locator('.corner--left').isVisible()),
  );

  await scrollToStory(2.9);
  await wait(page, 1500);
  await page.screenshot({ path: `${out}/12b-climb.png` });
  await scrollToStory('demos');
  await wait(page, 2600);
  await page.screenshot({ path: `${out}/12c-demos.png` });
  check(
    'scrolling on climbs to the project demos',
    (await page.locator('.orbit[data-open="true"]').count()) === 1 && (await tl()).orbit > 0.99,
  );
  check(
    'one window per project',
    (await page.locator('.orbit__window').count()) === PROJECTS,
    `${await page.locator('.orbit__window').count()}`,
  );
  let v = await videos();
  check(
    'only the window in front plays, without sound',
    v.filter((x) => x.playing).length === 1 && v.find((x) => x.front).playing && v[0].muted,
  );

  // Each project once around, with its picture, its text and its two buttons
  const seen = [];
  for (let i = 0; i < PROJECTS; i++) {
    const name = await front();
    const box = await page.locator('.orbit__window[data-front="true"]').boundingBox();
    const hrefs = await page
      .locator('.orbit__info a')
      .evaluateAll((links) => links.map((a) => a.href));
    const length = await page
      .locator('.orbit__window[data-front="true"] video')
      .evaluateAll((els) => els.map((el) => el.duration));
    seen.push({
      name,
      centred: Math.abs(box.x + box.width / 2 - 720) < 4,
      buttons: hrefs.length === 2 && /^https:\/\/github\.com\//.test(hrefs[1]),
      short: length.every((d) => d > 4 && d <= 10),
      detail: `${name} ${length.map((d) => d.toFixed(1)).join()}s`,
    });
    await page.getByRole('button', { name: 'Next project' }).click();
    await wait(page, 2200);
  }
  const all = (key) => seen.every((x) => x[key]);
  check(
    'Next shows every project and comes back to the first',
    new Set(seen.map((x) => x.name)).size === PROJECTS && (await front()) === seen[0].name,
    seen.map((x) => x.name).join(', '),
  );
  check('the front window is centred', all('centred'));
  check('every project has a live and a GitHub button', all('buttons'));
  check('every clip lasts 10 s at most', all('short'), seen.map((x) => x.detail).join(', '));

  await page.getByRole('button', { name: 'Previous project' }).click();
  await wait(page, 1500);
  check('Previous goes back', (await front()) === seen[PROJECTS - 1].name, await front());
  await page.keyboard.press('ArrowRight');
  await wait(page, 1500);
  check('the arrow keys turn the orbit', (await front()) === seen[0].name, await front());
  await page.locator('.orbit__nav button').nth(1).click();
  await wait(page, 1500);
  check('the picker opens a project directly', (await front()) === seen[1].name, await front());
  const side = await page.locator('.orbit__window').nth(0).boundingBox();
  await page.mouse.click(Math.max(side.x + side.width / 3, 40), side.y + side.height / 2);
  await wait(page, 1500);
  check('a click on a side window brings it forward', (await front()) === seen[0].name);
  await page.mouse.move(800, 420);
  await page.mouse.down();
  await page.mouse.move(560, 430, { steps: 12 });
  await page.mouse.up();
  await wait(page, 1500);
  check('dragging turns the orbit', (await front()) === seen[1].name, await front());

  await scrollToStory('portrait');
  await wait(page, 2000);
  v = await videos();
  check(
    'scrolling on closes the demos, stops the clip and brings the portrait and name',
    v.every((x) => !x.playing) &&
      (await page.locator('.orbit[data-open="false"][inert]').count()) === 1 &&
      (await tl()).portrait > 0.99 &&
      (await page.locator('.corner--left').isVisible()),
  );
  await scrollToStory('demos');
  await wait(page, 1500);
  v = await videos();
  check('and plays again on the way back', v.filter((x) => x.playing).length === 1);

  await page.getByRole('button', { name: 'Pause the demo' }).click();
  await wait(page, 300);
  v = await videos();
  check(
    'the demo can be paused',
    v.every((x) => !x.playing),
  );
  metrics.fpsDemos = await page.evaluate(() => window.__perf);

  // from the map: the Products card leads here
  await page.evaluate(() => window.__app.scrollTo(0));
  await wait(page, 2500);
  await page.getByRole('button', { name: 'Products', exact: true }).click();
  await wait(page, 2000);
  await page.getByRole('button', { name: 'Watch the demos' }).click();
  await wait(page, 6500);
  check(
    'the Products card flies to the demos',
    (await state()).mode === 'scroll' &&
      (await page.locator('.orbit[data-open="true"]').count()) === 1,
  );
  noErrors();
  await ctx.close();
}

// ---------------------------------------------------------------- reduced motion
if (wants('reduced')) {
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
  await page.evaluate(() => window.__app.scrollToStory('demos'));
  await wait(page, 1500);
  await page.screenshot({ path: `${out}/14b-reduced-motion-demos.png` });
  check(
    'reduced motion: scroll jumps straight to the demos, which wait for a press on play',
    (await page.evaluate(() => window.__app.tl.orbit)) === 1 &&
      (await page.locator('.orbit video').evaluateAll((els) => els.every((el) => el.paused))) &&
      (await page.getByRole('button', { name: 'Play the demo' }).count()) === 1,
  );
  await page.evaluate(() => window.__app.scrollToStory('portrait'));
  await wait(page, 1200);
  for (let i = 0; i <= 30; i++) await page.mouse.move(560 + i * 12, 380 + (i % 5) * 10);
  await wait(page, 100);
  await page.screenshot({ path: `${out}/14-reduced-motion-portrait.png` });
  const t = await page.evaluate(() => ({ ...window.__app.tl }));
  check('reduced motion: then to the composed portrait', t.portrait > 0.99 && t.rise === 1);
  await ctx.close();
}

// ---------------------------------------------------------------- phone map
if (wants('phone')) {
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
  check('the phone map does not download any demo', !urls.some((u) => /\.mp4/.test(u)));

  // the demos: fly up, swipe through them, and back down to the map
  await page.locator('.navbar--phone button', { hasText: 'Demos' }).tap();
  await wait(page, 3800);
  await page.screenshot({ path: `${out}/17b-phone-demos.png` });
  const front = () => page.locator('.orbit__info h3').textContent();
  const first = await front();
  s = await page.evaluate(() => window.__app.state());
  check('phone navbar flies to the demos', s.mode === 'demos' && s.orbitOpen, first);
  const links = await page.locator('.orbit__info a').last().boundingBox();
  const bar = await page.locator('.navbar--phone').boundingBox();
  check('phone demos fit above the navbar', links.y + links.height <= bar.y);
  const touch = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: 380 }],
    });
  await touch('touchStart', 300);
  for (let x = 290; x >= 120; x -= 10) {
    await touch('touchMove', x);
    await wait(page, 12);
  }
  await touch('touchEnd');
  await wait(page, 1500);
  check('a swipe shows the next demo', (await front()) !== first, await front());
  await page.locator('.navbar--phone button', { hasText: 'Map' }).tap();
  await wait(page, 3200);
  const back = await page.evaluate(() => ({
    mode: window.__app.state().mode,
    night: window.__app.tl.night,
    open: window.__app.state().orbitOpen,
  }));
  check('back on the map it is day again', back.mode === 'overview' && !back.night && !back.open);
  metrics.phoneFps = await page.evaluate(() => window.__perf?.fps);
  await ctx.close();
}

// ---------------------------------------------------------------- lite page
if (wants('lite')) {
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
  // everything but the entry script belongs to the 3D experiences
  const threeChunk = urls.filter((u) => /\.js$/.test(u) && !/\/index-/.test(u));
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
  // compared with the screen: a page that is too wide also widens the phone's own viewport
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  check('voyage page has no sideways scroll', pageWidth <= 390, `${pageWidth} px`);

  await page.evaluate(() =>
    document.querySelector('#stop-demos').scrollIntoView({ behavior: 'instant' }),
  );
  await wait(page, 1500);
  await page.screenshot({ path: `${out}/19-lite-demos.png` });
  const playing = () =>
    page.locator('.demos video').evaluateAll((els) => els.map((el) => !el.paused));
  const p0 = await playing();
  await page.locator('.demos').getByRole('button', { name: 'Next project' }).tap();
  await wait(page, 1500);
  const p1 = await playing();
  check(
    'the demos row plays the card in view, one at a time',
    p0.join() === 'true,false,false,false' && p1.join() === 'false,true,false,false',
    `${p0.join()} then ${p1.join()}`,
  );
  await ctx.close();
}

// ---------------------------------------------------------------- SEO (no JS)
if (wants('seo')) {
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
  const text = await page.locator('#seo-content').textContent();
  const llms = await (await page.request.get(`${base}/llms.txt`)).text();
  check(
    'the project demos are in the static text and in llms.txt',
    ['Pomdora', 'TwinKO', 'AI Session Tracking System', 'Casement'].every(
      (n) =>
        text.split('Project demos')[1]?.includes(n) &&
        llms.split('## Project demos')[1]?.includes(n),
    ),
  );
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
if (!only.length) {
  writeFileSync(`${out}/report.json`, JSON.stringify({ results, metrics }, null, 2));
}
console.log(
  '\nmetrics:',
  JSON.stringify(metrics, (k, v) => (k.endsWith('Requests') ? undefined : v), 2),
);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
