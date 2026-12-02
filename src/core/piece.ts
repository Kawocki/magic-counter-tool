// Datenmodell eines Schnittteils und daraus abgeleitete Geometrie.
import {
  P, add, sub, mul, norm, perp, dist, lineX, dedupe, offsetOpen, polyLen, slice, atLength, area,
  bbox, Box, eq,
} from './geom';

export type Material = 'outer' | 'contrast' | 'lining' | 'interfacing' | 'mesh' | 'webbing' | 'foam';

export const MATERIAL_LABEL: Record<Material, string> = {
  outer: 'Oberstoff', contrast: 'Kontraststoff', lining: 'Futter', interfacing: 'Einlage',
  mesh: 'Netzstoff', webbing: 'Gurtband', foam: 'Schaumstoff',
};

/** Eine Kante der Nählinie (Netto-Kontur). Teile werden im Uhrzeigersinn (Bildschirm) definiert. */
export interface Edge {
  id: string;
  pts: P[];
  /** Nahtzugabe in mm (0 = Schnittkante = Nählinie, z. B. Bruch). */
  sa: number;
  /** Kante liegt im Stoffbruch. */
  fold?: boolean;
  /** Bezeichnung für Anleitung/Nahtpartner, z. B. "Seitennaht". */
  name?: string;
}

export interface Notch {
  edge: string;
  /** Abstand in mm vom Kantenanfang (oder vom Ende, wenn fromEnd). */
  at: number;
  fromEnd?: boolean;
  double?: boolean;
}

export type MarkKind = 'line' | 'fold' | 'point' | 'button' | 'buttonhole' | 'text' | 'stitch';
export interface Mark { kind: MarkKind; pts: P[]; label?: string; size?: number }

export interface Piece {
  id: string;
  name: string;
  material: Material;
  /** Anzahl Zuschnitte. */
  count: number;
  /** Bei count 2: gegengleich (gespiegelt) zuschneiden. */
  mirror?: boolean;
  edges: Edge[];
  notches: Notch[];
  /** Fadenlauf: zwei Punkte. Konvention: Fadenlauf = y-Achse des Teils. */
  grain: [P, P];
  marks: Mark[];
  note?: string;
  /** Position der Beschriftung (Standard: Mitte) */
  labelAt?: P;
  /** Gurtband/Kurzware: nicht im Stoff-Legeplan, sondern als Länge in der Materialliste. */
  notion?: { width: number; length: number; label: string };
}

export function netOutline(pc: Piece): P[] {
  const out: P[] = [];
  for (const e of pc.edges) for (const p of e.pts) if (!out.length || !eq(out[out.length - 1], p, 1e-6)) out.push(p);
  if (out.length > 1 && eq(out[0], out[out.length - 1], 1e-6)) out.pop();
  return out;
}

export function getEdge(pc: Piece, id: string): Edge {
  const e = pc.edges.find((x) => x.id === id);
  if (!e) throw new Error(`Kante ${id} fehlt in ${pc.id}`);
  return e;
}

export function edgeLen(pc: Piece, id: string, from = 0, to?: number): number {
  const e = getEdge(pc, id);
  const L = polyLen(e.pts);
  return Math.min(to ?? L, L) - from;
}

export function edgePts(pc: Piece, id: string, from = 0, to?: number): P[] {
  const e = getEdge(pc, id);
  return slice(e.pts, from, to ?? polyLen(e.pts));
}

/** Prüft, ob das Teil im Uhrzeigersinn (Bildschirm) definiert ist. */
export function isClockwise(pc: Piece): boolean {
  return area(netOutline(pc)) > 0;
}

export interface CutChunk { edge: string; pts: P[] }

/**
 * Schnittkontur inkl. Nahtzugabe. Jede Kante wird um ihre eigene Nahtzugabe versetzt,
 * Nachbarkanten werden auf Gehrung verbunden (Ecken begrenzt).
 */
export function cutChunks(pc: Piece): CutChunk[] {
  const E = pc.edges;
  const offs = E.map((e) => offsetOpen(e.pts, e.sa, 1));
  const n = E.length;
  const chunks: CutChunk[] = offs.map((o, i) => ({ edge: E[i].id, pts: o.slice() }));
  for (let i = 0; i < n; i++) {
    const a = chunks[i], b = chunks[(i + 1) % n];
    const ea = E[i], eb = E[(i + 1) % n];
    const corner = ea.pts[ea.pts.length - 1];
    const a1 = a.pts[a.pts.length - 2], a2 = a.pts[a.pts.length - 1];
    const b1 = b.pts[0], b2 = b.pts[1];
    if (eq(a2, b1, 1e-6)) continue;
    const x = lineX(a1, a2, b1, b2);
    const lim = Math.max(ea.sa, eb.sa) * 3 + 1;
    if (x && dist(x, corner) <= lim) {
      a.pts[a.pts.length - 1] = x;
      b.pts[0] = x;
    } else {
      // stumpfe Ecke (Fase): Punkte bleiben, werden direkt verbunden
    }
  }
  return chunks;
}

export function cutOutline(pc: Piece): P[] {
  const out: P[] = [];
  for (const c of cutChunks(pc)) for (const p of c.pts) if (!out.length || !eq(out[out.length - 1], p, 1e-6)) out.push(p);
  if (out.length > 1 && eq(out[0], out[out.length - 1], 1e-6)) out.pop();
  return dedupe(out);
}

/** Knipsposition auf der Schnittkante: Punkt und Richtung nach innen. */
export function notchGeom(pc: Piece, nt: Notch): { p: P; inward: P; netP: P } {
  const e = getEdge(pc, nt.edge);
  const L = polyLen(e.pts);
  const s = nt.fromEnd ? L - nt.at : nt.at;
  const { p, t } = atLength(e.pts, s);
  const out = perp(t);
  return { p: add(p, mul(out, e.sa)), inward: mul(out, -1), netP: p };
}

/** Fadenlauf-, Text- und Bruchmarken etc. bleiben im Teil-Koordinatensystem. */
export function pieceBox(pc: Piece): Box { return bbox(cutOutline(pc)); }

/** Spiegelt einen Punkt an der Geraden a-b. */
export function reflect(p: P, a: P, b: P): P {
  const d = norm(sub(b, a));
  const v = sub(p, a);
  const proj = add(a, mul(d, v.x * d.x + v.y * d.y));
  return sub(mul(proj, 2), p);
}

/**
 * Vollständige Schnittkontur eines Bruchteils (aufgeklappt), z. B. für den einlagigen Legeplan
 * und den Projektor. Ohne Bruch: normale Schnittkontur.
 */
export function fullCutOutline(pc: Piece): P[] {
  const fi = pc.edges.findIndex((e) => e.fold);
  if (fi < 0) return cutOutline(pc);
  const chunks = cutChunks(pc);
  const fe = pc.edges[fi];
  const a = fe.pts[0], b = fe.pts[fe.pts.length - 1];
  // Kette ohne Bruchkante, beginnend nach der Bruchkante
  const chain: P[] = [];
  for (let k = 1; k < chunks.length; k++) {
    for (const p of chunks[(fi + k) % chunks.length].pts) if (!chain.length || !eq(chain[chain.length - 1], p)) chain.push(p);
  }
  const mirrored = chain.slice().reverse().map((p) => reflect(p, a, b));
  return dedupe([...chain, ...mirrored]);
}

export function foldLine(pc: Piece): [P, P] | null {
  const fe = pc.edges.find((e) => e.fold);
  return fe ? [fe.pts[0], fe.pts[fe.pts.length - 1]] : null;
}

export function cutLabel(pc: Piece): string {
  const mat = MATERIAL_LABEL[pc.material];
  const parts = [`${pc.count}× ${mat}`];
  if (pc.count > 1 && pc.mirror) parts.push('gegengleich');
  if (pc.edges.some((e) => e.fold)) parts.push('im Stoffbruch');
  return parts.join(', ');
}

/** Hilfsfunktion: Rechteck-Teil (Uhrzeigersinn: oben, rechts, unten, links). */
export function rectEdges(w: number, h: number, sa: { top: number; right: number; bottom: number; left: number },
  ids = { top: 'top', right: 'right', bottom: 'bottom', left: 'left' }, folds: Partial<Record<'top' | 'right' | 'bottom' | 'left', boolean>> = {}): Edge[] {
  return [
    { id: ids.top, pts: [{ x: 0, y: 0 }, { x: w, y: 0 }], sa: sa.top, fold: folds.top },
    { id: ids.right, pts: [{ x: w, y: 0 }, { x: w, y: h }], sa: sa.right, fold: folds.right },
    { id: ids.bottom, pts: [{ x: w, y: h }, { x: 0, y: h }], sa: sa.bottom, fold: folds.bottom },
    { id: ids.left, pts: [{ x: 0, y: h }, { x: 0, y: 0 }], sa: sa.left, fold: folds.left },
  ];
}

export const sa4 = (v: number) => ({ top: v, right: v, bottom: v, left: v });

export function totalEdgeLen(pc: Piece): number { return polyLen([...netOutline(pc), netOutline(pc)[0]]); }

export { polyLen };
