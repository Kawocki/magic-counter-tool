// Baukasten für Ausrüstungsmuster: Rechteckteile, Gurtband, abgerundete Formen,
// „Seitenteil + umlaufende Wand (Steg) + Reißverschlussblende“ und ein einfaches Schrägbild-Mockup.
import { P, pt, arc, polyLen, dist, sub, norm, add, mul, lineX } from '../core/geom';
import { Piece, Edge, Material, rectEdges } from '../core/piece';
import type { SeamCheck } from '../core/pattern';
import { shade, f1, weaveDefs } from './common';

export const SA = 10;
type Sides = { top: number; right: number; bottom: number; left: number };

export function rect(id: string, name: string, material: Material, count: number, w: number, h: number, sa: number | Sides,
  names: Partial<Record<'top' | 'right' | 'bottom' | 'left', string>> = {}, extra: Partial<Piece> = {}): Piece {
  const s = typeof sa === 'number' ? { top: sa, right: sa, bottom: sa, left: sa } : sa;
  return {
    id, name, material, count,
    edges: rectEdges(w, h, s).map((e) => ({ ...e, name: names[e.id as 'top'] ?? e.name })),
    notches: [], marks: [],
    grain: [pt(Math.min(20, w / 3), h * 0.2), pt(Math.min(20, w / 3), h * 0.8)],
    labelAt: pt(w / 2, h / 2), ...extra,
  };
}

export function web(id: string, name: string, len: number, count: number, label: string, width = 25): Piece {
  return { id, name, material: 'webbing', count, edges: rectEdges(width, len, { top: 0, right: 0, bottom: 0, left: 0 }), notches: [], marks: [], grain: [pt(width / 2, 10), pt(width / 2, 50)], notion: { width, length: len, label: `${label}, ${(len / 10).toString().replace('.', ',')} cm` } };
}

/** Abgerundetes Polygon (Ecken mit Radius r), im Uhrzeigersinn. Liefert Punkte und für jede gerade Seite Start/Ende. */
export function roundPoly(corners: P[], rr: number | number[], seg = 10): { pts: P[]; sides: { a: P; b: P }[] } {
  const n = corners.length;
  const pts: P[] = [];
  const tang: { a: P; b: P }[] = [];
  for (let i = 0; i < n; i++) {
    const r = Array.isArray(rr) ? rr[i] : rr;
    const c = corners[i], pv = corners[(i - 1 + n) % n], nx = corners[(i + 1) % n];
    const d1 = norm(sub(pv, c)), d2 = norm(sub(nx, c));
    const ang = Math.acos(Math.max(-1, Math.min(1, d1.x * d2.x + d1.y * d2.y)));
    const t = r / Math.tan(ang / 2);
    const a = add(c, mul(d1, t)), b = add(c, mul(d2, t));
    // Mittelpunkt des Bogens
    const bis = norm(add(d1, d2));
    const cc = add(c, mul(bis, r / Math.sin(ang / 2)));
    let a0 = Math.atan2(a.y - cc.y, a.x - cc.x), a1 = Math.atan2(b.y - cc.y, b.x - cc.x);
    // kurzer Weg (im Uhrzeigersinn auf dem Bildschirm = steigender Winkel)
    while (a1 < a0) a1 += Math.PI * 2;
    if (a1 - a0 > Math.PI) { a1 -= Math.PI * 2; }
    pts.push(...arc(cc, r, a0, a1, seg));
    tang.push({ a, b });
  }
  const sides = tang.map((t, i) => ({ a: t.b, b: tang[(i + 1) % n].a }));
  return { pts, sides };
}

/**
 * Seitenteil mit umlaufendem Steg (Wand). Die Kontur wird an einer geraden Seite geteilt:
 * „top“ = gerade Oberseite (dort sitzt die Reißverschlussblende oder die Öffnung), „rest“ = alles andere.
 */
export function gussetBag(o: {
  corners: P[]; r: number | number[]; depth: number; zip: boolean; zipSide?: number; prefix?: string;
  panelMaterial?: Material; gussetMaterial?: Material; panelName?: string; mirror?: boolean; openTopSa?: number;
}) {
  const { pts, sides } = roundPoly(o.corners, o.r);
  const k = o.zipSide ?? 0;
  const top = sides[k];
  // Kontur ab Ende der Oberseite einmal herum bis zu ihrem Anfang
  const startIdx = pts.findIndex((q) => dist(q, top.b) < 1e-6);
  const ring = [...pts.slice(startIdx), ...pts.slice(0, startIdx)];
  const endIdx = ring.findIndex((q) => dist(q, top.a) < 1e-6);
  const rest = ring.slice(0, endIdx + 1);
  const pre = o.prefix ?? '';
  const topLen = dist(top.a, top.b), restLen = polyLen(rest);
  const edges: Edge[] = [
    { id: 'top', pts: [top.a, top.b], sa: o.zip ? SA : (o.openTopSa ?? SA), name: o.zip ? 'Kante zur Reißverschlussblende' : 'Öffnung' },
    { id: 'rest', pts: rest, sa: SA, name: 'Kante zum Steg' },
  ];
  const xs = o.corners.map((c) => c.x), ys = o.corners.map((c) => c.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const panel: Piece = {
    id: pre + 'panel', name: o.panelName ?? 'Seitenteil', material: o.panelMaterial ?? 'outer', count: 2, mirror: o.mirror,
    edges, notches: [{ edge: 'top', at: topLen / 2 }, { edge: 'rest', at: restLen / 2 }],
    grain: [pt(cx, cy - 30), pt(cx, cy + 30)], marks: [], labelAt: pt(cx, cy),
  };
  const pieces: Piece[] = [panel];
  const seams: SeamCheck[] = [];
  const D = o.depth;
  if (o.zip) {
    const zw = (D - 10) / 2; // je Blendenhälfte, 10 mm Zahnreihe
    pieces.push(rect(pre + 'zipstrip', 'Reißverschlussblende', o.gussetMaterial ?? 'outer', 2, topLen, zw, { top: SA, right: SA, bottom: SA, left: SA },
      { top: 'Reißverschlusskante', bottom: 'Kante zum Seitenteil', left: 'Ende', right: 'Ende' }, { notches: [{ edge: 'bottom', at: topLen / 2 }] }));
    pieces.push(rect(pre + 'gusset', 'Steg', o.gussetMaterial ?? 'outer', 1, restLen, D, SA,
      { top: 'Kante Seitenteil A', bottom: 'Kante Seitenteil B', left: 'Ende', right: 'Ende' }, { notches: [{ edge: 'top', at: restLen / 2 }, { edge: 'bottom', at: restLen / 2 }] }));
    seams.push(
      { id: pre + 'zip-top', label: 'Reißverschlussblende = Oberseite Seitenteil', a: [{ piece: pre + 'panel', edge: 'top' }], b: [{ piece: pre + 'zipstrip', edge: 'bottom' }], ease: 0 },
      { id: pre + 'gusset', label: 'Steg = Rest der Kontur', a: [{ piece: pre + 'panel', edge: 'rest' }], b: [{ piece: pre + 'gusset', edge: 'top' }], ease: 0, tol: 0.5 },
      { id: pre + 'width', label: 'Blende (2 Hälften + Zahnreihe) = Stegbreite', a: [{ piece: pre + 'gusset', edge: 'left' }], b: [{ piece: pre + 'zipstrip', edge: 'left' }, { piece: pre + 'zipstrip', edge: 'left' }], ease: -10 },
    );
  } else {
    pieces.push(rect(pre + 'gusset', 'Steg', o.gussetMaterial ?? 'outer', 1, restLen, D, { top: SA, right: o.openTopSa ?? SA, bottom: SA, left: o.openTopSa ?? SA },
      { top: 'Kante Seitenteil A', bottom: 'Kante Seitenteil B', left: 'Ende (Öffnung)', right: 'Ende (Öffnung)' }, { notches: [{ edge: 'top', at: restLen / 2 }, { edge: 'bottom', at: restLen / 2 }] }));
    seams.push({ id: pre + 'gusset', label: 'Steg = Kontur ohne Öffnung', a: [{ piece: pre + 'panel', edge: 'rest' }], b: [{ piece: pre + 'gusset', edge: 'top' }], ease: 0, tol: 0.5 });
  }
  return { pieces, seams, outline: pts, top, topLen, restLen, rest };
}

/** Reißverschlusslänge: Blende + 2 × Nahtzugabe + 2 × 2 cm Überstand. */
export const zipLen = (topLen: number) => Math.ceil((topLen + 2 * SA + 40) / 10) * 10;

/** Schrägbild-Mockup eines flachen Körpers (Kontur × Tiefe). */
export function extrude(o: { outline: P[]; depth: number; color: string; contrast?: string; thread: string; extra?: (map: (p: P, back?: boolean) => P) => string; caption: string; label: string; panel?: P[] }): string {
  const xs = o.outline.map((p) => p.x), ys = o.outline.map((p) => p.y);
  const minX = Math.min(...xs), minY = Math.min(...ys), maxX = Math.max(...xs), maxY = Math.max(...ys);
  const dx = o.depth * 0.6, dy = -o.depth * 0.45, pad = 50;
  const map = (p: P, back = false) => pt(p.x - minX + pad + (back ? dx : 0), p.y - minY + pad + Math.abs(dy) + (back ? dy : 0));
  const W = maxX - minX + 2 * pad + dx, H = maxY - minY + 2 * pad + Math.abs(dy) + 30;
  const id = 'ex' + Math.random().toString(36).slice(2, 6);
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  const front = o.outline.map((p) => map(p)), back = o.outline.map((p) => map(p, true));
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(W)} ${f1(H)}" class="mockup" role="img" aria-label="${o.label}"><defs>${weaveDefs(id, o.color)}${o.contrast ? weaveDefs(id + 'c', o.contrast) : ''}</defs>`;
  s += `<polygon points="${pp(back)}" fill="${shade(o.color, -0.45)}" stroke="${shade(o.color, -0.65)}" stroke-width="2"/>`;
  // Wand: Vierecke zwischen Vorder- und Rückkontur
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    const nrm = { x: front[j].y - front[i].y, y: -(front[j].x - front[i].x) };
    if (nrm.x * dx + nrm.y * dy < 0) s += `<polygon points="${pp([front[i], front[j], back[j], back[i]])}" fill="${shade(o.color, -0.28)}" stroke="${shade(o.color, -0.28)}" stroke-width=".6"/>`;
  }
  s += `<polygon points="${pp(front)}" fill="url(#${id})" stroke="${shade(o.color, -0.6)}" stroke-width="2"/>`;
  const inset = o.outline.map((p) => p);
  void inset;
  if (o.panel) s += `<polygon points="${pp(o.panel.map((p) => map(p)))}" fill="url(#${id}c)" stroke="${o.thread}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  if (o.extra) s += o.extra(map);
  s += `<text x="${f1(W / 2)}" y="${f1(H - 10)}" text-anchor="middle" font-size="18" font-family="Archivo Narrow, sans-serif" fill="#555">${o.caption}</text>`;
  return s + '</svg>';
}

export { lineX };
