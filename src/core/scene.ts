// Szenen für Schritt-Illustrationen. Teile werden aus der echten Schnittgeometrie platziert.
import { P, Box, bbox, rotate, offsetOpen, add, sub, mul, norm, perp, polyLen, atLength } from './geom';
import { Piece, Material, netOutline, edgePts, notchGeom } from './piece';

export type Side = 'rs' | 'ws';

export interface Placement { x: number; y: number; rot: number; flip: boolean; sx?: number; sy?: number }

export type SceneItem =
  | { kind: 'piece'; key: string; piece: string; side: Side; tf: Placement; showSa: boolean; alpha?: number; notches?: boolean }
  | { kind: 'shape'; key?: string; pts: P[]; material: Material; side: Side; closed?: boolean; alpha?: number }
  | { kind: 'stitch'; pts: P[]; top?: boolean; key?: string }
  | { kind: 'line'; pts: P[]; style: 'fold' | 'mark' | 'cut' | 'edge' }
  | { kind: 'arrow'; pts: P[]; big?: boolean }
  | { kind: 'label'; at: P; text: string; anchor?: 'start' | 'middle' | 'end'; tone?: 'ink' | 'red' | 'muted' }
  | { kind: 'dim'; a: P; b: P; text: string; off?: number }
  | { kind: 'zipper'; pts: P[]; width?: number; key?: string; pull?: number }
  | { kind: 'webbing'; pts: P[]; width: number; key?: string }
  | { kind: 'pin'; at: P; ang: number }
  | { kind: 'hw'; at: P; type: 'buckle-m' | 'buckle-f' | 'ladder' | 'button' | 'dring' | 'pull'; rot?: number; size?: number; key?: string }
  | { kind: 'clip'; at: P; ang: number };

export interface Scene { items: SceneItem[]; pad?: number; view?: Box }

export function placeFn(pc: Piece, tf: Placement): (p: P) => P {
  const b = bbox(netOutline(pc));
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const ang = (tf.rot * Math.PI) / 180;
  const sx = (tf.sx ?? 1) * (tf.flip ? -1 : 1), sy = tf.sy ?? 1;
  return (p: P) => {
    const q = { x: (p.x - c.x) * sx, y: (p.y - c.y) * sy };
    const r = rotate(q, ang);
    return { x: r.x + tf.x, y: r.y + tf.y };
  };
}

export class Placed {
  readonly f: (p: P) => P;
  constructor(readonly pc: Piece, readonly tf: Placement) { this.f = placeFn(pc, tf); }
  pt(p: P): P { return this.f(p); }
  /** Nählinie einer Kante (optional Teilstück), optional um inset mm nach innen versetzt. */
  edge(id: string, from = 0, to?: number, inset = 0): P[] {
    let pts = edgePts(this.pc, id, from, to);
    if (inset) pts = offsetOpen(pts, inset, -1);
    return pts.map(this.f);
  }
  /** Punkt auf Kante bei Länge s, optional nach innen versetzt. */
  on(id: string, s: number, inset = 0): P {
    const e = this.pc.edges.find((x) => x.id === id)!;
    const L = polyLen(e.pts);
    const { p, t } = atLength(e.pts, s < 0 ? L + s : s);
    return this.f(add(p, mul(perp(t), -inset)));
  }
  len(id: string): number { const e = this.pc.edges.find((x) => x.id === id)!; return polyLen(e.pts); }
  notch(i: number): P { return this.f(notchGeom(this.pc, this.pc.notches[i]).netP); }
  box(): Box { return bbox(netOutline(this.pc).map(this.f)); }
  center(): P { const b = this.box(); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
}

/** Baut Szenen bequem auf. */
export class SceneBuilder {
  items: SceneItem[] = [];
  private byId: Map<string, Piece>;
  constructor(pieces: Piece[]) { this.byId = new Map(pieces.map((p) => [p.id, p])); }
  get(id: string): Piece { const p = this.byId.get(id); if (!p) throw new Error('Teil fehlt: ' + id); return p; }
  piece(id: string, side: Side, x: number, y: number, o: { rot?: number; flip?: boolean; key?: string; sa?: boolean; alpha?: number; sx?: number; sy?: number; notches?: boolean } = {}): Placed {
    const pc = this.get(id);
    const tf: Placement = { x, y, rot: o.rot ?? 0, flip: !!o.flip, sx: o.sx, sy: o.sy };
    this.items.push({ kind: 'piece', key: o.key ?? id, piece: id, side, tf, showSa: o.sa ?? true, alpha: o.alpha, notches: o.notches });
    return new Placed(pc, tf);
  }
  shape(pts: P[], material: Material, side: Side, o: { key?: string; alpha?: number; open?: boolean } = {}) {
    this.items.push({ kind: 'shape', pts, material, side, key: o.key, alpha: o.alpha, closed: !o.open });
    return this;
  }
  rect(x: number, y: number, w: number, h: number, material: Material, side: Side, o: { key?: string; alpha?: number } = {}) {
    return this.shape([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], material, side, o);
  }
  stitch(pts: P[], top = false) { this.items.push({ kind: 'stitch', pts, top }); return this; }
  fold(a: P, b: P) { this.items.push({ kind: 'line', pts: [a, b], style: 'fold' }); return this; }
  mark(pts: P[]) { this.items.push({ kind: 'line', pts, style: 'mark' }); return this; }
  cut(pts: P[]) { this.items.push({ kind: 'line', pts, style: 'cut' }); return this; }
  edgeLine(pts: P[]) { this.items.push({ kind: 'line', pts, style: 'edge' }); return this; }
  arrow(pts: P[], big = false) { this.items.push({ kind: 'arrow', pts, big }); return this; }
  /** Bogenpfeil von a nach b mit Ausbuchtung k (relativ zur Länge, + = links) */
  curveArrow(a: P, b: P, k = 0.3, big = false) {
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const n = perp(norm(sub(b, a)));
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const c = add(m, mul(n, L * k));
    const pts: P[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, u = 1 - t;
      pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
    }
    return this.arrow(pts, big);
  }
  label(at: P, text: string, anchor: 'start' | 'middle' | 'end' = 'middle', tone: 'ink' | 'red' | 'muted' = 'ink') {
    this.items.push({ kind: 'label', at, text, anchor, tone }); return this;
  }
  dim(a: P, b: P, text: string, off = 0) { this.items.push({ kind: 'dim', a, b, text, off }); return this; }
  zipper(pts: P[], width = 30, key?: string, pull?: number) { this.items.push({ kind: 'zipper', pts, width, key, pull }); return this; }
  webbing(pts: P[], width: number, key?: string) { this.items.push({ kind: 'webbing', pts, width, key }); return this; }
  pin(at: P, ang = 0) { this.items.push({ kind: 'pin', at, ang }); return this; }
  clip(at: P, ang = 0) { this.items.push({ kind: 'clip', at, ang }); return this; }
  hw(at: P, type: 'buckle-m' | 'buckle-f' | 'ladder' | 'button' | 'dring' | 'pull', rot = 0, size = 25, key?: string) {
    this.items.push({ kind: 'hw', at, type, rot, size, key }); return this;
  }
  done(pad = 30): Scene { return { items: this.items, pad }; }
}

/** Rechteck als Punktliste */
export const rectPts = (x: number, y: number, w: number, h: number): P[] => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
