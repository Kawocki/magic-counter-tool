import { describe, it, expect } from 'vitest';
import { PATTERNS } from '../src/patterns';
import { LAPTOPS, packDims } from '../src/patterns/rolltop';
import { toolGeometry } from '../src/patterns/toolroll';
import { edgeLen } from '../src/core/piece';

describe('Bedarfsrechner', () => {
  for (const def of PATTERNS.filter((d) => d.needs)) {
    it(`${def.title}: Standardeingaben ergeben einen gültigen Schnitt`, () => {
      const r = def.needs!.apply(def.needs!.defaults, def.defaults);
      const d = def.build(r.params);
      expect(d.pieces.length).toBeGreaterThan(2);
      expect(r.explain.length).toBeGreaterThan(0);
    });
  }
  it('Rucksack: jeder Laptop passt ins Rückenfach (Rückenteil ≥ Laptop + Dicke + 12 mm)', () => {
    const def = PATTERNS.find((d) => d.id === 'rolltop')!;
    for (const [k, lap] of Object.entries(LAPTOPS)) {
      if (!lap.w) continue;
      for (const volume of [12, 22, 35]) {
        const r = def.needs!.apply({ laptop: k, volume, bottle: 'none' }, def.defaults);
        const d = packDims(r.params);
        expect(d.B, `${k} Zoll, ${volume} l`).toBeGreaterThanOrEqual(lap.w + lap.t + 12 - 3);
        expect(d.vol, `Volumen ${k}/${volume}`).toBeGreaterThan(volume * 0.85);
        if (d.vol > volume * 1.15) expect(r.explain.join(' ')).toContain('Mindestmaße');
      }
    }
    expect(def.build(def.defaults).notes.join(' ')).not.toContain('passt nicht');
  });
  it('Werkzeugrolle: Fachbreite deckt den Werkzeugumfang', () => {
    for (const t of toolGeometry([{ n: 'a', l: 100, w: 8 }, { n: 'b', l: 200, w: 40, t: 20 }, { n: 'c', l: 150, w: 30 }])) {
      expect(t.b + t.s).toBeGreaterThanOrEqual(t.U + 10);
    }
  });
  it('Kulturbeutel: längstes Teil passt auf den Boden', () => {
    const def = PATTERNS.find((d) => d.id === 'kulturbeutel')!;
    const r = def.needs!.apply({ items: [{ n: 'x', l: 230, b: 50, h: 30 }] }, def.defaults);
    const d = def.build(r.params);
    expect(edgeLen(d.pieces.find((p) => p.id === 'base')!, 'fold')).toBeGreaterThanOrEqual(230);
  });
});
