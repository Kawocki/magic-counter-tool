// WCAG-Check mit axe-core (lokal) und einfacher Tastaturtest. node scripts/a11y.mjs [baseUrl]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const base = process.argv[2] || 'http://localhost:4173/';
const routes = ['', 'muster/werkzeugrolle', 'muster/werkzeugrolle/schnitt', 'muster/kulturbeutel/zuschnitt', 'muster/overshirt/anleitung', 'muster/rolltop/montage', 'lernpfad', 'doktor/rv-wellt', 'glossar', 'werkstatt/werkzeugrolle', 'datenschutz'];
const b = await pw.chromium.launch();
let total = 0;
for (const vp of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
  const pg = await b.newPage({ viewport: vp });
  for (const r of routes) {
    await pg.goto(base + '#/' + r); await pg.waitForTimeout(350);
    await pg.addScriptTag({ content: axe });
    const res = await pg.evaluate(async () => await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }));
    for (const v of res.violations) { total++; console.log(`[${vp.width}] #/${r}: ${v.id} (${v.impact}) – ${v.help} – ${v.nodes.length}× z. B. ${v.nodes[0].target.join(' ')}`); }
  }
  await pg.close();
}
// Tastaturtest: Startseite → Tab bis zur ersten Musterkarte → Enter
const pg = await b.newPage();
await pg.goto(base + '#/');
let found = false;
for (let i = 0; i < 25; i++) { await pg.keyboard.press('Tab'); const h = await pg.evaluate(() => document.activeElement?.getAttribute('href')); if (h === '#/muster/werkzeugrolle') { found = true; break; } }
await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
console.log('Tastatur: Karte erreichbar', found, '→', await pg.evaluate(() => location.hash));
await pg.goto(base + '#/werkstatt/werkzeugrolle'); await pg.waitForTimeout(300);
await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(100);
console.log('Werkstatt Pfeiltaste:', await pg.textContent('#ws-pos'));
console.log('axe-Verstöße gesamt:', total);
await b.close();
