// Renders public/og-image.jpg (1200x630) from the live overview. Run against a preview server:
//   node scripts/og-image.mjs [baseUrl]
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({
  headless: true,
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await page.goto(`${base}/?3d`);
await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 });
await page.addStyleTag({ content: '.shortcut, .navbar, .map-hint { display: none !important; }' });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'public/og-image.jpg', type: 'jpeg', quality: 86 });
await browser.close();
console.log('wrote public/og-image.jpg');
