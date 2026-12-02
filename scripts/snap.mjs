// Quick visual check: node scripts/snap.mjs [baseUrl] [outDir] [progress...]
// Captures the overview and the given scroll progress values at 1440x900.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? 'screenshots/snap';
const stops = process.argv.slice(4).map(Number);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${base}/?debug`);
await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/overview.png` });
const maxScroll = await page.evaluate(
  () => document.querySelector('.track').offsetHeight - window.innerHeight,
);
for (const p of stops) {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(p * maxScroll));
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/p${String(p).replace('.', '_')}.png` });
}
console.log(await page.evaluate(() => JSON.stringify(window.__perf)));
await browser.close();
