// Screenshots für den visuellen Test: node scripts/shots.mjs [baseUrl] [outDir] [routes...]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { chromium } = pw;
const base = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'screenshots';
const routes = process.argv.slice(4).length ? process.argv.slice(4) : ['', 'muster/werkzeugrolle'];
const browser = await chromium.launch();
for (const [name, vp] of [['mobil', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const r of routes) {
    await page.goto(base + '#/' + r);
    await page.waitForTimeout(500);
    const file = `${out}/${name}-${(r || 'home').replace(/\//g, '_')}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log('ok', file);
  }
  if (errors.length) console.log('FEHLER', name, errors);
  await page.close();
}
await browser.close();
