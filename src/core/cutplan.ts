// Zuschnitt-Legeplan: einlagig, Fadenlauf parallel zur Webkante (Teil-y-Achse = Stofflänge).
import { P, bbox, area } from './geom';
import { Piece, Material, fullCutOutline, MATERIAL_LABEL } from './piece';
import { pack } from './layout';
import type { Draft } from './pattern';

export interface CutShape { piece: Piece; copy: number; mirrored: boolean; pts: P[] }
export interface CutLayout { material: Material; label: string; width: number; usable: number; length: number; buy: number; shapes: CutShape[]; usage: number }

export const SELVEDGE = 15; // mm Webkante je Seite, nicht nutzen
export const RESERVE = 100; // mm Reserve zum Begradigen / Einlaufen

export function cutLayouts(d: Draft, fabricWidth: number, interfacingWidth = 900): CutLayout[] {
  const groups = new Map<Material, Piece[]>();
  for (const pc of d.pieces) {
    if (pc.notion || pc.material === 'webbing' || pc.material === 'foam') continue;
    groups.set(pc.material, [...(groups.get(pc.material) ?? []), pc]);
  }
  const out: CutLayout[] = [];
  for (const [mat, pcs] of groups) {
    const width = mat === 'interfacing' ? interfacingWidth : fabricWidth;
    const usable = width - 2 * SELVEDGE;
    const shapes: { id: string; piece: Piece; copy: number; mirrored: boolean; pts: P[] }[] = [];
    for (const pc of pcs) {
      const base = fullCutOutline(pc);
      for (let k = 0; k < pc.count; k++) {
        const mirrored = !!pc.mirror && k % 2 === 1;
        const b0 = bbox(base);
        const pts = mirrored ? base.map((p) => ({ x: b0.x + b0.w - (p.x - b0.x), y: p.y })) : base;
        shapes.push({ id: `${pc.id}#${k}`, piece: pc, copy: k, mirrored, pts });
      }
    }
    const items = shapes.map((s) => { const b = bbox(s.pts); return { id: s.id, w: b.w, h: b.h }; });
    // y = Stofflänge, x = Stoffbreite: Teile so wie konstruiert (Fadenlauf vertikal)
    const res = pack(items, usable, 8);
    const placedShapes: CutShape[] = res.placed.map((pl) => {
      const s = shapes.find((x) => x.id === pl.id)!;
      const b = bbox(s.pts);
      return { piece: s.piece, copy: s.copy, mirrored: s.mirrored, pts: s.pts.map((p) => ({ x: p.x - b.x + pl.x + SELVEDGE, y: p.y - b.y + pl.y })) };
    });
    const length = res.height;
    const buy = Math.ceil((length + RESERVE) / 50) * 50; // auf 5 cm aufrunden
    const used = placedShapes.reduce((s, x) => s + Math.abs(area(x.pts)), 0);
    out.push({ material: mat, label: MATERIAL_LABEL[mat], width, usable, length, buy, shapes: placedShapes, usage: used / (usable * Math.max(length, 1)) });
  }
  const order: Material[] = ['outer', 'contrast', 'lining', 'mesh', 'interfacing'];
  return out.sort((a, b) => order.indexOf(a.material) - order.indexOf(b.material));
}
