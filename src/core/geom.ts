// Geometrie-Grundlagen. Alle Maße in Millimetern, Koordinaten y nach unten (wie SVG).

export interface P { x: number; y: number }

export const pt = (x: number, y: number): P => ({ x, y });
export const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: P, k: number): P => ({ x: a.x * k, y: a.y * k });
export const dot = (a: P, b: P) => a.x * b.x + a.y * b.y;
export const cross = (a: P, b: P) => a.x * b.y - a.y * b.x;
export const len = (a: P) => Math.hypot(a.x, a.y);
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const norm = (a: P): P => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };
/** Normale links der Laufrichtung (in y-unten-Koordinaten "links" = gegen den Uhrzeigersinn gedreht). */
export const perp = (a: P): P => ({ x: a.y, y: -a.x });
export const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const rotate = (a: P, ang: number, c: P = { x: 0, y: 0 }): P => {
  const s = Math.sin(ang), co = Math.cos(ang), dx = a.x - c.x, dy = a.y - c.y;
  return { x: c.x + dx * co - dy * s, y: c.y + dx * s + dy * co };
};
export const eq = (a: P, b: P, tol = 1e-6) => dist(a, b) <= tol;

/** Kubische Bézierkurve als Polylinie (n Segmente). */
export function cubic(p0: P, c1: P, c2: P, p3: P, n = 32): P[] {
  const out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y,
    });
  }
  return out;
}

/** Kreisbogen um c von Winkel a0 nach a1 (Radiant), n Segmente. */
export function arc(c: P, r: number, a0: number, a1: number, n = 16): P[] {
  const out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    out.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  }
  return out;
}

export function polyLen(pts: P[]): number {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
  return s;
}

/** Punkt und Tangente bei Bogenlänge s entlang der Polylinie. */
export function atLength(pts: P[], s: number): { p: P; t: P } {
  if (s <= 0) return { p: pts[0], t: norm(sub(pts[1], pts[0])) };
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (acc + d >= s && d > 0) {
      const t = (s - acc) / d;
      return { p: lerp(pts[i - 1], pts[i], t), t: norm(sub(pts[i], pts[i - 1])) };
    }
    acc += d;
  }
  const n = pts.length;
  return { p: pts[n - 1], t: norm(sub(pts[n - 1], pts[n - 2])) };
}

/** Teilstück der Polylinie zwischen Bogenlängen a und b. */
export function slice(pts: P[], a: number, b: number): P[] {
  const L = polyLen(pts);
  a = Math.max(0, a); b = Math.min(L, b);
  const out: P[] = [atLength(pts, a).p];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += dist(pts[i - 1], pts[i]);
    if (acc > a + 1e-9 && acc < b - 1e-9) out.push(pts[i]);
  }
  out.push(atLength(pts, b).p);
  return out;
}

export const reverse = (pts: P[]) => pts.slice().reverse();

/** Schnittpunkt zweier unendlicher Geraden (p1→p2, p3→p4). */
export function lineX(p1: P, p2: P, p3: P, p4: P): P | null {
  const d1 = sub(p2, p1), d2 = sub(p4, p3);
  const den = cross(d1, d2);
  if (Math.abs(den) < 1e-9) return null;
  const t = cross(sub(p3, p1), d2) / den;
  return add(p1, mul(d1, t));
}

/** Schnitt zweier Strecken (ohne Endpunkte-Berührung). */
export function segX(a: P, b: P, c: P, d: P, eps = 1e-7): boolean {
  const d1 = sub(b, a), d2 = sub(d, c);
  const den = cross(d1, d2);
  if (Math.abs(den) < 1e-12) return false;
  const t = cross(sub(c, a), d2) / den;
  const u = cross(sub(c, a), d1) / den;
  return t > eps && t < 1 - eps && u > eps && u < 1 - eps;
}

/** Vorzeichenbehaftete Fläche (Shoelace). In y-unten-Koordinaten: > 0 = im Uhrzeigersinn auf dem Bildschirm. */
export function area(poly: P[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Prüft ein geschlossenes Polygon auf Selbstüberschneidung. */
export function selfIntersects(poly: P[]): boolean {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    if (eq(a, b, 1e-9)) continue;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = poly[j], d = poly[(j + 1) % n];
      if (segX(a, b, c, d)) return true;
    }
  }
  return false;
}

export interface Box { x: number; y: number; w: number; h: number }
export function bbox(pts: P[]): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Entfernt doppelte aufeinanderfolgende Punkte. */
export function dedupe(pts: P[], tol = 1e-6): P[] {
  const out: P[] = [];
  for (const p of pts) if (!out.length || !eq(out[out.length - 1], p, tol)) out.push(p);
  return out;
}

/**
 * Versetzt eine offene Polylinie um d nach "außen".
 * side = +1: Versatz nach links der Laufrichtung (perp), -1: nach rechts.
 * Ecken werden mit Gehrung verbunden (begrenzt).
 */
export function offsetOpen(pts: P[], d: number, side: 1 | -1): P[] {
  pts = dedupe(pts);
  if (d === 0) return pts.slice();
  const segs: [P, P][] = [];
  for (let i = 1; i < pts.length; i++) {
    const n = mul(perp(norm(sub(pts[i], pts[i - 1]))), d * side);
    segs.push([add(pts[i - 1], n), add(pts[i], n)]);
  }
  const out: P[] = [segs[0][0]];
  for (let i = 1; i < segs.length; i++) {
    const x = lineX(segs[i - 1][0], segs[i - 1][1], segs[i][0], segs[i][1]);
    if (x && dist(x, pts[i]) < Math.abs(d) * 4) out.push(x);
    else { out.push(segs[i - 1][1]); out.push(segs[i][0]); }
  }
  out.push(segs[segs.length - 1][1]);
  return out;
}

export function fmtCm(mm: number, digits = 1): string {
  const v = mm / 10;
  return v.toFixed(digits).replace(/\.0+$/, '').replace('.', ',') + ' cm';
}
export function fmtMm(mm: number): string {
  return Math.round(mm) + ' mm';
}
