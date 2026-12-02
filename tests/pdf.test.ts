import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PATTERNS } from '../src/patterns';
import { buildPdf, A4, A0, tileInfo } from '../src/core/export';

const hasPoppler = (() => { try { execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } })();

/** Rendert eine Seite mit 254 dpi (= 10 Pixel pro mm) als Graustufen-PGM. */
function render(pdf: string, page: number) {
  const out = join(tmpdir(), `nw-${process.pid}-${page}-${Math.random().toString(36).slice(2)}`);
  execFileSync('pdftoppm', ['-r', '254', '-gray', '-f', String(page), '-l', String(page), '-singlefile', pdf, out]);
  const buf = readFileSync(out + '.pgm');
  const head = buf.toString('latin1', 0, 64).split(/\s+/);
  const w = +head[1], h = +head[2];
  const off = buf.length - w * h;
  return { w, h, px: (x: number, y: number) => buf[off + y * w + x] };
}

function darkRuns(row: number[], thr = 100) {
  const centers: number[] = []; let s = -1;
  row.forEach((v, i) => { if (v < thr && s < 0) s = i; if (v >= thr && s >= 0) { centers.push((s + i - 1) / 2); s = -1; } });
  return centers;
}

for (const def of PATTERNS) {
  describe(`PDF ${def.nr} ${def.title}`, () => {
    const d = def.build(def.defaults);
    const a4 = buildPdf(def, d, A4);
    const dir = mkdtempSync(join(tmpdir(), 'nwpdf'));
    const file = join(dir, 'a4.pdf');
    writeFileSync(file, a4.bytes);

    it('Kontrollquadrat ist im PDF exakt 100 × 100 mm (283,465 pt)', () => {
      const txt = Buffer.from(a4.bytes).toString('latin1');
      expect(txt).toMatch(/283\.465 283\.465 re S/);
      expect(a4.pages).toBe(1 + a4.cols * a4.rows);
    });

    it('A4-Seiten haben das Format 210 × 297 mm', () => {
      const txt = Buffer.from(a4.bytes).toString('latin1');
      expect(txt).toContain('/MediaBox [0 0 595.276 841.89]');
    });

    it.runIf(hasPoppler)('gerendert: Quadrat misst 10 cm (±0,3 mm)', () => {
      const pg = render(file, 2);
      // Quadrat: links 9 mm Rand, oben 9 + 8 mm → Zeile bei 67 mm
      const y = 720; // zwischen den Teilstrichen
      const row = Array.from({ length: 1300 }, (_, x) => pg.px(x, y));
      const runs = darkRuns(row).filter((c) => c > 100 && c < 1250);
      const left = runs[0], right = runs[runs.length - 1];
      expect(Math.abs(right - left - 1000)).toBeLessThanOrEqual(3);
      const col = Array.from({ length: 1300 }, (_, yy) => pg.px(Math.round(left + 333), yy));
      const vr = darkRuns(col).filter((c) => c > 150 && c < 1250);
      expect(Math.abs(vr[vr.length - 1] - vr[0] - 1000)).toBeLessThanOrEqual(3);
    });

    it.runIf(hasPoppler && a4.cols > 1)('gerendert: Überlappung A1/A2 ist deckungsgleich', () => {
      const t = tileInfo(a4.plan, A4);
      const p1 = render(file, 2), p2 = render(file, 3);
      const m = A4.m * 10, o = A4.o * 10, cw = t.cw * 10;
      // Jeder dunkle Pixel der einen Seite muss auf der anderen Seite innerhalb ±2 px (0,2 mm) einen Partner haben.
      const dark = (pg: typeof p1, x: number, y: number) => pg.px(x, y) < 60;
      const near = (pg: typeof p1, x: number, y: number) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dark(pg, x + dx, y + dy)) return true; return false; };
      let total = 0, matched = 0;
      for (let y = m + 20; y < m + t.ch * 10 - o - 20; y += 2) for (let x = 15; x < o - 15; x++) {
        if (dark(p1, m + cw - o + x, y)) { total++; if (near(p2, m + x, y)) matched++; }
        if (dark(p2, m + x, y)) { total++; if (near(p1, m + cw - o + x, y)) matched++; }
      }
      expect(total).toBeGreaterThan(0);
      expect(matched / total).toBeGreaterThan(0.99);
    });

    it('A0-Version wird erzeugt', () => {
      const a0 = buildPdf(def, d, A0);
      expect(Buffer.from(a0.bytes).toString('latin1')).toContain('/MediaBox [0 0 2383.937 3370.394]');
      expect(existsSync(file)).toBe(true);
    });
  });
}

import { FORMATS, planSvgFile, printablePieces } from '../src/core/export';
import { MM } from '../src/core/pdf';
describe('Alle Exportformate', () => {
  const def = PATTERNS[2]; // Overshirt: größte Teile
  const d = def.build(def.defaults);
  for (const f of FORMATS) {
    it(`${f.name}: gültiges PDF in richtiger Breite, Kontrollquadrat 10 cm`, () => {
      const r = buildPdf(def, d, f);
      const txt = Buffer.from(r.bytes).toString('latin1');
      expect(txt.startsWith('%PDF-1.4')).toBe(true);
      expect(txt).toContain(`/MediaBox [0 0 ${(Math.round(f.w * MM * 1000) / 1000)}`);
      expect(txt).toMatch(/283\.465 283\.465 re S/);
      if (f.roll) expect(r.pages).toBe(1);
    });
  }
  it('ohne Nahtzugabe und mit Teileauswahl', () => {
    const one = [printablePieces(d)[0].id];
    const r = buildPdf(def, d, FORMATS[0], { sa: false, pieces: one, overview: false });
    expect(r.plan.entries.length).toBe(1);
    expect(r.plan.entries[0].prims.some((p) => p.t === 'path' && p.role === 'cut')).toBe(false);
    expect(Buffer.from(r.bytes).toString('latin1')).toContain('OHNE Nahtzugabe');
  });
  it('SVG ist in Millimetern bemaßt', () => {
    const svg = planSvgFile(def, d);
    expect(svg).toMatch(/width="[\d.]+mm" height="[\d.]+mm"/);
  });
});
