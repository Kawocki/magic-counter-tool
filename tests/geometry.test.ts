import { describe, it, expect } from 'vitest';
import { PATTERNS } from '../src/patterns';
import { cutOutline, netOutline, isClockwise, edgeLen, fullCutOutline } from '../src/core/piece';
import { selfIntersects, area } from '../src/core/geom';
import type { Params, PatternDef } from '../src/core/pattern';
import { VARIANTS } from './variants';

function cases(def: PatternDef): [string, Params][] {
  return [['Standard', def.defaults], ...(VARIANTS[def.id] ?? []).map(([n, v]) => [n, { ...def.defaults, ...v }] as [string, Params])];
}

for (const def of PATTERNS) {
  describe(`${def.nr} ${def.title}`, () => {
    for (const [name, p] of cases(def)) {
      const d = def.build(p);
      describe(name, () => {
        it('alle Teile im Uhrzeigersinn, ohne Selbstüberschneidung', () => {
          for (const pc of d.pieces) {
            if (pc.notion) continue;
            expect(isClockwise(pc), pc.id).toBe(true);
            expect(selfIntersects(netOutline(pc)), `${pc.id} Nählinie`).toBe(false);
            expect(selfIntersects(cutOutline(pc)), `${pc.id} Schnittkante`).toBe(false);
            expect(selfIntersects(fullCutOutline(pc)), `${pc.id} aufgeklappt`).toBe(false);
          }
        });
        it('Nahtzugabe überall vorhanden (außer Bruch)', () => {
          for (const pc of d.pieces) {
            if (pc.notion) continue;
            for (const e of pc.edges) if (!e.fold) expect(e.sa, `${pc.id}.${e.id}`).toBeGreaterThan(0);
            expect(Math.abs(area(cutOutline(pc))), pc.id).toBeGreaterThan(Math.abs(area(netOutline(pc))));
          }
        });
        it('Kanten haben positive Länge', () => {
          for (const pc of d.pieces) for (const e of pc.edges) expect(edgeLen(pc, e.id), `${pc.id}.${e.id}`).toBeGreaterThan(0);
        });
        it('Nahtlängen passen zusammen', () => {
          expect(d.seams.length).toBeGreaterThan(0);
          for (const s of d.seams) {
            const L = (refs: typeof s.a) => refs.reduce((sum, r) => sum + edgeLen(d.pieces.find((x) => x.id === r.piece)!, r.edge, r.from ?? 0, r.to), 0);
            const diff = L(s.b) - L(s.a) - (s.ease ?? 0);
            expect(Math.abs(diff), `${s.label}: Differenz ${diff.toFixed(2)} mm`).toBeLessThanOrEqual(s.tol ?? 1);
          }
        });
        it('jeder Schritt hat Ziel, Handlung, Kontrolle, Fehler und Illustration', () => {
          expect(d.steps.length).toBeGreaterThan(5);
          for (const st of d.steps) {
            expect(st.goal.length, st.id).toBeGreaterThan(10);
            expect(st.action.length, st.id).toBeGreaterThan(10);
            expect(st.check.length, st.id).toBeGreaterThan(10);
            expect(st.mistake.problem.length, st.id).toBeGreaterThan(5);
            expect(st.scene.items.length, st.id).toBeGreaterThan(0);
          }
          const ids = d.steps.map((s) => s.id);
          expect(new Set(ids).size).toBe(ids.length);
        });
        it('Mockup rendert', () => {
          const svg = def.mockup(p, d);
          expect(svg.startsWith('<svg')).toBe(true);
          expect(svg).not.toContain('NaN');
        });
      });
    }
  });
}

describe('Plausibilität von Gurtbändern und Kurzwaren', () => {
  for (const def of PATTERNS) {
    it(`${def.title}: Gurtband-/Kurzwarenlängen zwischen 5 cm und 2,5 m`, () => {
      const d = def.build(def.defaults);
      for (const pc of d.pieces) if (pc.notion) {
        expect(pc.notion.length, `${pc.name}`).toBeGreaterThanOrEqual(50);
        expect(pc.notion.length, `${pc.name}`).toBeLessThanOrEqual(2500);
      }
    });
  }
});
