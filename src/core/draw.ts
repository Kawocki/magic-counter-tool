// Zeichen-Primitive eines Schnittteils. Gemeinsame Quelle für Bildschirm (SVG), PDF und Projektor.
import { P, add, mul, sub, norm, perp, bbox, polyLen, atLength, dist } from './geom';
import { Piece, cutOutline, netOutline, notchGeom, foldLine, cutLabel, fullCutOutline, reflect } from './piece';
export { reflect };

export type Prim =
  | { t: 'path'; pts: P[]; closed: boolean; w: number; dash?: number[]; color?: 'ink' | 'red' | 'blue' | 'grey'; role?: string }
  | { t: 'text'; at: P; size: number; text: string; bold?: boolean; rot?: number; align?: 'left' | 'center' | 'right'; color?: 'ink' | 'red' | 'blue' | 'grey' };

export interface DrawOpts { sa?: boolean; pattern: string; size: string; full?: boolean; mirror?: boolean }

function arrowHead(tip: P, dir: P, s = 6): P[] {
  const d = norm(dir), n = perp(d);
  return [add(tip, add(mul(d, -s), mul(n, s * 0.45))), tip, add(tip, add(mul(d, -s), mul(n, -s * 0.45)))];
}

/** Hauptfunktion: alle Linien und Texte eines Teils im Teil-Koordinatensystem. */
export function piecePrims(pc: Piece, o: DrawOpts): Prim[] {
  const out: Prim[] = [];
  const showSa = o.sa !== false;
  const fl = foldLine(pc);
  const full = !!o.full && !!fl;
  const cut = full ? fullCutOutline(pc) : cutOutline(pc);
  let net = netOutline(pc);
  if (full && fl) { const m = net.slice().reverse().map((p) => reflect(p, fl[0], fl[1])); net = [...net, ...m]; }
  if (showSa) out.push({ t: 'path', pts: cut, closed: true, w: 0.5, role: 'cut' });
  out.push({ t: 'path', pts: net, closed: true, w: showSa ? 0.25 : 0.5, dash: showSa ? [3, 1.5] : undefined, role: 'net' });

  // Stoffbruch
  if (fl) {
    const [a, b] = fl;
    out.push({ t: 'path', pts: [a, b], closed: false, w: 0.6, dash: [8, 2, 1.5, 2], role: 'fold' });
    if (!full) {
      const d = norm(sub(b, a)), n = mul(perp(d), -1);
      const L = dist(a, b);
      const p1 = add(a, mul(d, L * 0.2)), p2 = add(a, mul(d, L * 0.8));
      const i1 = add(p1, mul(n, 14)), i2 = add(p2, mul(n, 14));
      out.push({ t: 'path', pts: [i1, add(i1, mul(n, -12))], closed: false, w: 0.35 });
      out.push({ t: 'path', pts: arrowHead(add(i1, mul(n, -12)), mul(n, -1), 4), closed: false, w: 0.35 });
      out.push({ t: 'path', pts: [i2, add(i2, mul(n, -12))], closed: false, w: 0.35 });
      out.push({ t: 'path', pts: arrowHead(add(i2, mul(n, -12)), mul(n, -1), 4), closed: false, w: 0.35 });
      out.push({ t: 'path', pts: [i1, i2], closed: false, w: 0.35 });
      const mid = add(add(a, mul(d, L / 2)), mul(n, 18));
      const ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
      out.push({ t: 'text', at: mid, size: 3.2, text: 'STOFFBRUCH', bold: true, rot: -ang, align: 'center' });
    }
  }

  // Knipse
  for (const nt of pc.notches) {
    const g = notchGeom(pc, nt);
    const depth = showSa ? Math.max(6, 6) : 6;
    const base = showSa ? g.p : g.netP;
    if (nt.double) {
      const t = perp(g.inward);
      for (const k of [-1.6, 1.6]) {
        const b = add(base, mul(t, k));
        out.push({ t: 'path', pts: [b, add(b, mul(g.inward, depth))], closed: false, w: 0.4, role: 'notch' });
      }
    } else out.push({ t: 'path', pts: [base, add(base, mul(g.inward, depth))], closed: false, w: 0.4, role: 'notch' });
  }

  // Markierungen
  for (const m of pc.marks) {
    if (m.kind === 'line' || m.kind === 'stitch') out.push({ t: 'path', pts: m.pts, closed: false, w: 0.3, dash: m.kind === 'stitch' ? [2, 1.2] : undefined, color: 'blue' });
    if (m.kind === 'fold') out.push({ t: 'path', pts: m.pts, closed: false, w: 0.35, dash: [6, 1.5, 1.5, 1.5], color: 'blue' });
    if (m.kind === 'point') {
      const p = m.pts[0], s = m.size ?? 4;
      out.push({ t: 'path', pts: [add(p, { x: -s, y: 0 }), add(p, { x: s, y: 0 })], closed: false, w: 0.35, color: 'blue' });
      out.push({ t: 'path', pts: [add(p, { x: 0, y: -s }), add(p, { x: 0, y: s })], closed: false, w: 0.35, color: 'blue' });
    }
    if (m.kind === 'button') {
      const p = m.pts[0], r = (m.size ?? 15) / 2;
      const c: P[] = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; c.push({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) }); }
      out.push({ t: 'path', pts: c, closed: true, w: 0.3, color: 'blue' });
      out.push({ t: 'path', pts: [add(p, { x: -2, y: 0 }), add(p, { x: 2, y: 0 })], closed: false, w: 0.3, color: 'blue' });
      out.push({ t: 'path', pts: [add(p, { x: 0, y: -2 }), add(p, { x: 0, y: 2 })], closed: false, w: 0.3, color: 'blue' });
    }
    if (m.kind === 'buttonhole') {
      const [a, b] = m.pts; const d = norm(sub(b, a)), n = perp(d);
      out.push({ t: 'path', pts: [a, b], closed: false, w: 0.45, color: 'blue' });
      for (const p of [a, b]) out.push({ t: 'path', pts: [add(p, mul(n, -2)), add(p, mul(n, 2))], closed: false, w: 0.45, color: 'blue' });
    }
    if (m.label && m.kind !== 'text') {
      const p = m.pts.length > 1 ? atLength(m.pts, polyLen(m.pts) / 2).p : m.pts[0];
      const d = m.pts.length > 1 ? norm(sub(m.pts[m.pts.length - 1], m.pts[0])) : { x: 1, y: 0 };
      let ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const off = mul(perp({ x: Math.cos((ang * Math.PI) / 180), y: Math.sin((ang * Math.PI) / 180) }), 2.5);
      out.push({ t: 'text', at: add(p, off), size: 2.6, text: m.label, rot: -ang, align: 'center', color: 'blue' });
    }
    if (m.kind === 'text') out.push({ t: 'text', at: m.pts[0], size: m.size ?? 3, text: m.label ?? '', align: 'center', color: 'blue' });
  }

  // Fadenlauf
  {
    const [a, b] = pc.grain;
    out.push({ t: 'path', pts: [a, b], closed: false, w: 0.4, role: 'grain' });
    out.push({ t: 'path', pts: arrowHead(b, sub(b, a), 5), closed: false, w: 0.4 });
    out.push({ t: 'path', pts: arrowHead(a, sub(a, b), 5), closed: false, w: 0.4 });
    const d = norm(sub(b, a));
    let ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
    if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    const mid = mul(add(a, b), 0.5);
    out.push({ t: 'text', at: add(mid, mul(perp(norm({ x: Math.cos(ang * Math.PI / 180), y: Math.sin(ang * Math.PI / 180) })), 2.2)), size: 2.6, text: 'FADENLAUF', rot: -ang, align: 'center' });
  }

  // Beschriftung
  const nb = bbox(net);
  const vertical = nb.h > nb.w * 2.2 && nb.w < 90;
  const fs = Math.max(3, Math.min(11, Math.min(nb.w, nb.h) / 11));
  const lines: [string, number, boolean][] = [
    [pc.name.toUpperCase(), fs, true],
    [cutLabel(pc) + (o.mirror ? ' · gespiegelt dargestellt' : ''), fs * 0.62, false],
    [`${o.pattern} · ${o.size}`, fs * 0.5, false],
    [saText(pc), fs * 0.5, false],
  ];
  const c = pc.labelAt ?? { x: nb.x + nb.w / 2, y: nb.y + nb.h / 2 };
  let y = -lines.reduce((s, l) => s + l[1] * 1.35, 0) / 2;
  for (const [t, s, b] of lines) {
    y += s * 1.35;
    const at = vertical ? { x: c.x - y + s * 0.4, y: c.y } : { x: c.x, y: c.y + y - s * 0.3 };
    out.push({ t: 'text', at, size: s, text: t, bold: b, rot: vertical ? 90 : 0, align: 'center' });
  }
  return out;
}

export function saText(pc: Piece): string {
  const vals = new Map<number, string[]>();
  for (const e of pc.edges) { if (e.fold) continue; const k = e.sa; vals.set(k, [...(vals.get(k) ?? []), e.name ?? e.id]); }
  if (vals.size === 0) return 'ohne Nahtzugabe';
  const sorted = [...vals.entries()].sort((a, b) => b[1].length - a[1].length);
  const [main] = sorted[0];
  let s = main === 0 ? 'Kanten ohne NZ' : `NZ ${fmt(main)} inkl.`;
  for (const [v, names] of sorted.slice(1)) s += ` · ${names.join('/')} ${v === 0 ? 'ohne NZ' : fmt(v)}`;
  return s;
}
const fmt = (mm: number) => (mm / 10).toString().replace('.', ',') + ' cm';

/** Spiegelung (gegengleich) */
export function mirrorPrims(prims: Prim[], axisX: number): Prim[] {
  return prims.map((p) => p.t === 'path'
    ? { ...p, pts: p.pts.map((q) => ({ x: 2 * axisX - q.x, y: q.y })) }
    : { ...p, at: { x: 2 * axisX - p.at.x, y: p.at.y }, rot: p.rot ? -p.rot : 0 });
}

export function primsBox(prims: Prim[]) {
  const pts: P[] = [];
  for (const p of prims) if (p.t === 'path') pts.push(...p.pts);
  return bbox(pts);
}

/** Für Projektor: Markierungen eines Bruchteils auf die zweite Hälfte spiegeln. */
export function unfoldPrims(pc: Piece, prims: Prim[]): Prim[] {
  const fl = foldLine(pc);
  if (!fl) return prims;
  const [a, b] = fl;
  const extra: Prim[] = [];
  for (const p of prims) {
    if (p.t !== 'path' || p.role === 'cut' || p.role === 'net' || p.role === 'fold' || p.role === 'grain') continue;
    extra.push({ ...p, pts: p.pts.map((q) => reflect(q, a, b)) });
  }
  return [...prims, ...extra];
}
