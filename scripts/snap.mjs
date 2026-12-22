// Quick visual check: node scripts/snap.mjs [baseUrl] [outDir] [step...]
// Captures the overview, then runs the steps in order:
//   1.4        scroll that many screens into the story and capture
//   demos      scroll to that stop and capture (map, demos, portrait)
//   next prev  turn the project demos
//   tap:Demos  press the navbar item with that label
//   wait:300   wait that many ms
//   shot:name  capture as <name>.png
// SIZE=390x844 sets the screen (a phone below 700 px wide), REDUCED=1 asks for less motion.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? 'screenshots/snap';
const steps = process.argv.slice(4);
const [width, height] = (process.env.SIZE ?? '1440x900').split('x').map(Number);
const phone = width < 700;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width, height },
  ...(phone && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
  ...(process.env.REDUCED && { reducedMotion: 'reduce' }),
});
page.setDefaultTimeout(8000);
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${base}/?debug`);
await page.waitForFunction(() => window.__app?.state().sceneReady, null, { timeout: 40000 });
await page.waitForSelector('.loader', { state: 'detached' });
await page.addStyleTag({ content: '#debug { display: none }' });
await page.waitForTimeout(800);
const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
await shot('overview');
for (const s of steps) {
  const [verb, arg] = s.split(':');
  if (/^([\d.]+|map|demos|portrait)$/.test(s)) {
    await page.evaluate((q) => window.__app.scrollToStory(q), Number(s) || s);
    await page.waitForTimeout(1600);
    await shot(`p${s.replace('.', '_')}`);
  } else if (verb === 'next' || verb === 'prev') {
    await page.locator(`.orbit__arrow--${verb}`).click();
  } else if (verb === 'tap') {
    await page.locator('.navbar button', { hasText: arg }).first().click();
  } else if (verb === 'wait') {
    await page.waitForTimeout(Number(arg));
  } else if (verb === 'shot') {
    await shot(arg);
  } else {
    console.log('unknown step:', s);
  }
}
console.log(await page.evaluate(() => JSON.stringify(window.__perf)));
await browser.close();
