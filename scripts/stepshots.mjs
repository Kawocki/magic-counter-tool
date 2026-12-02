// Screenshots einzelner Schritt-Abbildungen: node scripts/stepshots.mjs <muster-id> <ordner> <index...>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const [, , id, out, ...idx] = process.argv;
const b = await pw.chromium.launch();
const pg = await b.newPage({ viewport: { width: 1200, height: 900 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto('http://localhost:4173/#/muster/' + id + '/anleitung');
await pg.waitForTimeout(300);
await pg.click('[data-all]');
await pg.waitForTimeout(300);
const figs = await pg.$$('.step-fig');
for (const i of idx) await figs[+i].screenshot({ path: `${out}/${id}-step${i}.png` });
console.log('Abbildungen:', figs.length, errs.length ? errs : 'keine Fehler');
await b.close();
