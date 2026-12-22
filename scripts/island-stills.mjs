// Renders the stills of the page without WebGL: node scripts/island-stills.mjs [baseUrl] [id...]
// Run it against `npm run preview` after changing an island or a planet. Each island is
// focused in the 3D scene, the UI is hidden and a 16:10 frame centred on its landmark is
// saved to public/islands/stills/<id>.jpg. The id `orbit` renders the solar system of the
// project demos to public/projects/orbit.jpg. Without ids it renders everything.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const only = process.argv.slice(3);
const wanted = (id) => !only.length || only.includes(id);
const out = 'public/islands/stills';
const W = 1440;
const H = 900;
const CW = 960;
const CH = 600;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const HIDE_UI =
  'body *:not(canvas) { visibility: hidden !important } canvas, canvas * { visibility: visible !important }';
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${base}/?debug&3d`);
await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
await page.waitForTimeout(1500);

const ids = await page.evaluate(() =>
  JSON.parse(document.getElementById('island-ids')?.textContent ?? 'null'),
);
const islandIds =
  ids ??
  (await page.evaluate(() =>
    [...document.querySelectorAll('#seo-content article')].map((a) => a.id.replace('content-', '')),
  ));

for (const id of islandIds.filter(wanted)) {
  await page.evaluate((i) => window.__app.state().focus(i), id);
  await page.waitForTimeout(2600);
  // Hide every DOM layer above the canvas for the shot
  await page.addStyleTag({ content: HIDE_UI });
  const p = await page.evaluate((i) => window.__app.project(i), id);
  const x = Math.round(Math.min(Math.max(p.x - CW / 2, 0), W - CW));
  const y = Math.round(Math.min(Math.max(p.y - CH * 0.5, 0), H - CH));
  await page.screenshot({
    path: `${out}/${id}.jpg`,
    type: 'jpeg',
    quality: 80,
    clip: { x, y, width: CW, height: CH },
  });
  await page.evaluate(() =>
    document
      .querySelectorAll('style')
      .forEach((s) => s.textContent.includes('visibility: hidden !important') && s.remove()),
  );
  await page.evaluate(() => window.__app.state().toOverview());
  await page.waitForTimeout(1200);
  console.log(`${out}/${id}.jpg`);
}

if (wanted('orbit')) {
  // On the way there: the whole system from afar. Twice the pixels for the crop.
  const wide = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await wide.goto(`${base}/?debug&3d`);
  await wide.waitForFunction(() => window.__app?.state().sceneReady, null, { timeout: 60000 });
  await wide.evaluate(() => window.__app.scrollToStory(2.95));
  await wide.waitForTimeout(3000);
  await wide.addStyleTag({ content: HIDE_UI });
  await wide.screenshot({
    path: 'public/projects/orbit.jpg',
    type: 'jpeg',
    quality: 82,
    clip: { x: W / 2 - 330, y: 185, width: 660, height: 330 },
  });
  console.log('public/projects/orbit.jpg');
}
await browser.close();
