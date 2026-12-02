// Rendert Szenen als SVG. Einheitliche Bildsprache für alle Anleitungen.
import { P, bbox, Box, sub, norm, perp, add, mul, atLength, polyLen } from './geom';
import { Piece, Material, cutOutline, netOutline, notchGeom, foldLine } from './piece';
import { Scene, SceneItem, placeFn, Side } from './scene';

export const FACE: Record<string, { fill: string; hatch?: string; stroke: string; label: string }> = {
  // Zeichnungsnorm: rechte Seite = Ton, linke Seite = Papier mit Schraffur, Kontur in Tinte.
  'outer-rs': { fill: '#D6B98A', stroke: '#2A2418', label: 'Oberstoff, rechte Seite' },
  'outer-ws': { fill: '#F7F2E8', hatch: '#B9A27A', stroke: '#2A2418', label: 'Oberstoff, linke Seite' },
  'contrast-rs': { fill: '#8C9A7A', stroke: '#1E2418', label: 'Kontraststoff, rechte Seite' },
  'contrast-ws': { fill: '#EEF1E8', hatch: '#8C9A7A', stroke: '#1E2418', label: 'Kontraststoff, linke Seite' },
  'lining-rs': { fill: '#9DB3C8', stroke: '#18283A', label: 'Futter, rechte Seite' },
  'lining-ws': { fill: '#EEF3F8', hatch: '#9DB3C8', stroke: '#18283A', label: 'Futter, linke Seite' },
  'interfacing-rs': { fill: '#FFFFFF', hatch: 'dots', stroke: '#444', label: 'Einlage (Punkte = Klebeseite)' },
  'interfacing-ws': { fill: '#FFFFFF', hatch: 'dots', stroke: '#444', label: 'Einlage (Punkte = Klebeseite)' },
  'mesh-rs': { fill: '#B9C0C4', hatch: 'grid', stroke: '#2E3438', label: 'Netzstoff' },
  'mesh-ws': { fill: '#B9C0C4', hatch: 'grid', stroke: '#2E3438', label: 'Netzstoff' },
  'foam-rs': { fill: '#DCD6C8', hatch: 'dots', stroke: '#444', label: 'Schaumstoff' },
  'foam-ws': { fill: '#DCD6C8', hatch: 'dots', stroke: '#444', label: 'Schaumstoff' },
  'webbing-rs': { fill: '#2A2C2E', stroke: '#000', label: 'Gurtband' },
  'webbing-ws': { fill: '#2A2C2E', stroke: '#000', label: 'Gurtband' },
};

let uid = 0;
const f = (n: number) => (Math.round(n * 100) / 100).toString();
export const pathD = (pts: P[], closed = true) => pts.map((p, i) => (i ? 'L' : 'M') + f(p.x) + ' ' + f(p.y)).join('') + (closed ? 'Z' : '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function defs(id: string, u: number): string {
  const s = 6 * u;
  let out = '';
  for (const [k, v] of Object.entries(FACE)) {
    if (!v.hatch) continue;
    if (v.hatch === 'dots') {
      out += `<pattern id="${id}-${k}" width="${f(s)}" height="${f(s)}" patternUnits="userSpaceOnUse"><rect width="${f(s)}" height="${f(s)}" fill="${v.fill}"/><circle cx="${f(s / 2)}" cy="${f(s / 2)}" r="${f(u * 0.9)}" fill="#8A8A8A"/></pattern>`;
    } else if (v.hatch === 'grid') {
      out += `<pattern id="${id}-${k}" width="${f(s)}" height="${f(s)}" patternUnits="userSpaceOnUse"><rect width="${f(s)}" height="${f(s)}" fill="${v.fill}"/><path d="M0 0H${f(s)}M0 0V${f(s)}" stroke="#5C676D" stroke-width="${f(u * 0.6)}"/></pattern>`;
    } else {
      out += `<pattern id="${id}-${k}" width="${f(s)}" height="${f(s)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${f(s)}" height="${f(s)}" fill="${v.fill}"/><path d="M0 0V${f(s)}" stroke="${v.hatch}" stroke-width="${f(u * 1.1)}"/></pattern>`;
    }
  }
  out += `<marker id="${id}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker>`;
  return `<defs>${out}</defs>`;
}

export function faceKey(m: Material, side: Side) { return `${m}-${side}`; }
function fillOf(id: string, key: string) { const v = FACE[key]; return v.hatch ? `url(#${id}-${key})` : v.fill; }

function itemBounds(it: SceneItem, pieces: Map<string, Piece>): P[] {
  switch (it.kind) {
    case 'piece': { const pc = pieces.get(it.piece)!; const fn = placeFn(pc, it.tf); return (it.showSa ? cutOutline(pc) : netOutline(pc)).map(fn); }
    case 'shape': case 'stitch': case 'line': case 'arrow': return it.pts;
    case 'zipper': case 'webbing': { const w = it.kind === 'zipper' ? (it.width ?? 30) : it.width; const b = bbox(it.pts); return [{ x: b.x - w / 2, y: b.y - w / 2 }, { x: b.x + b.w + w / 2, y: b.y + b.h + w / 2 }]; }
    case 'label': return [it.at];
    case 'dim': return [it.a, it.b];
    case 'pin': case 'clip': return [it.at];
    case 'hw': { const s = it.size ?? 25; return [{ x: it.at.x - s, y: it.at.y - s }, { x: it.at.x + s, y: it.at.y + s }]; }
  }
}

export function sceneBox(sc: Scene, pieces: Piece[]): Box {
  const map = new Map(pieces.map((p) => [p.id, p]));
  const all: P[] = [];
  for (const it of sc.items) all.push(...itemBounds(it, map));
  const b = bbox(all);
  const pad = sc.pad ?? 30;
  return { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
}

export interface RenderOpts { box?: Box; id?: string; thread?: string; className?: string; title?: string }

/** Ein Szenenelement als SVG-Fragment (für Animation einzeln adressierbar). */
export function renderItem(it: SceneItem, pieces: Map<string, Piece>, id: string, u: number): string {
  switch (it.kind) {
    case 'piece': {
      const pc = pieces.get(it.piece)!;
      const fn = placeFn(pc, it.tf);
      const key = faceKey(pc.material, it.side);
      const face = FACE[key];
      const cut = cutOutline(pc).map(fn);
      const net = netOutline(pc).map(fn);
      let s = `<g data-key="${esc(it.key)}"${it.alpha != null ? ` opacity="${it.alpha}"` : ''}>`;
      s += `<path d="${pathD(it.showSa ? cut : net)}" fill="${fillOf(id, key)}" stroke="${face.stroke}" stroke-width="${f(1.4 * u)}" stroke-linejoin="round"/>`;
      if (it.showSa) s += `<path d="${pathD(net)}" fill="none" stroke="${face.stroke}" stroke-opacity=".45" stroke-width="${f(0.7 * u)}" stroke-dasharray="${f(3 * u)} ${f(2 * u)}"/>`;
      const fl = foldLine(pc);
      if (fl) s += `<path d="${pathD(fl.map(fn), false)}" stroke="${face.stroke}" stroke-width="${f(1.2 * u)}" stroke-dasharray="${f(8 * u)} ${f(2 * u)} ${f(2 * u)} ${f(2 * u)}"/>`;
      if (it.notches !== false && it.showSa) {
        for (const nt of pc.notches) {
          const g = notchGeom(pc, nt);
          const a = fn(g.p), b = fn(add(g.p, mul(g.inward, 6)));
          s += `<path d="${pathD([a, b], false)}" stroke="${face.stroke}" stroke-width="${f(1.2 * u)}"/>`;
        }
      }
      return s + '</g>';
    }
    case 'shape': {
      const key = faceKey(it.material, it.side);
      const face = FACE[key];
      return `<path${it.key ? ` data-key="${esc(it.key)}"` : ''} d="${pathD(it.pts, it.closed !== false)}" fill="${it.closed === false ? 'none' : fillOf(id, key)}" stroke="${face.stroke}" stroke-width="${f(1.4 * u)}" stroke-linejoin="round"${it.alpha != null ? ` opacity="${it.alpha}"` : ''}/>`;
    }
    case 'stitch':
      return it.top
        ? `<path d="${pathD(it.pts, false)}" fill="none" stroke="#111" stroke-width="${f(1.6 * u)}" stroke-dasharray="${f(4 * u)} ${f(2.5 * u)}"/>`
        : `<path d="${pathD(it.pts, false)}" fill="none" stroke="#fff" stroke-width="${f(4 * u)}" stroke-opacity=".7"/><path d="${pathD(it.pts, false)}" fill="none" stroke="#C8370C" stroke-width="${f(2.2 * u)}" stroke-dasharray="${f(6 * u)} ${f(3 * u)}"/>`;
    case 'line': {
      const st = it.style === 'fold' ? `stroke="#111" stroke-width="${f(1.3 * u)}" stroke-dasharray="${f(10 * u)} ${f(3 * u)} ${f(2 * u)} ${f(3 * u)}"`
        : it.style === 'cut' ? `stroke="#111" stroke-width="${f(1.4 * u)}" stroke-dasharray="${f(2 * u)} ${f(2 * u)}"`
          : it.style === 'edge' ? `stroke="#111" stroke-width="${f(1.4 * u)}"`
            : `stroke="#1C5FD4" stroke-width="${f(1.5 * u)}"`;
      return `<path d="${pathD(it.pts, false)}" fill="none" ${st}/>`;
    }
    case 'arrow':
      return `<path d="${pathD(it.pts, false)}" fill="none" stroke="#111" stroke-width="${f((it.big ? 2.6 : 1.8) * u)}" marker-end="url(#${id}-ah)" stroke-linecap="round"/>`;
    case 'label': {
      const col = it.tone === 'red' ? '#B3140C' : it.tone === 'muted' ? '#555' : '#111';
      return `<text x="${f(it.at.x)}" y="${f(it.at.y)}" font-size="${f(17 * u)}" font-family="Archivo Narrow, Arial Narrow, sans-serif" font-weight="600" fill="${col}" text-anchor="${it.anchor ?? 'middle'}" paint-order="stroke" stroke="#fff" stroke-width="${f(3 * u)}" stroke-linejoin="round">${esc(it.text)}</text>`;
    }
    case 'dim': {
      const d = norm(sub(it.b, it.a)), n = perp(d), o = it.off ?? 0;
      const a = add(it.a, mul(n, o)), b = add(it.b, mul(n, o));
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const t = 4 * u;
      const tick = (p: P) => pathD([add(p, mul(n, t)), add(p, mul(n, -t))], false);
      return `<g stroke="#1C5FD4" stroke-width="${f(1.1 * u)}"><path d="${pathD([a, b], false)}"/><path d="${tick(a)}"/><path d="${tick(b)}"/></g><text x="${f(m.x + n.x * 9 * u)}" y="${f(m.y + n.y * 9 * u + 4 * u)}" font-size="${f(15 * u)}" font-family="JetBrains Mono, monospace" fill="#1C5FD4" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="${f(3 * u)}">${esc(it.text)}</text>`;
    }
    case 'zipper': {
      const w = it.width ?? 30;
      const L = polyLen(it.pts);
      let s = `<g${it.key ? ` data-key="${esc(it.key)}"` : ''}><path d="${pathD(it.pts, false)}" fill="none" stroke="#3F4448" stroke-width="${f(w)}" stroke-linecap="butt"/>`;
      s += `<path d="${pathD(it.pts, false)}" fill="none" stroke="#C9CDD0" stroke-width="${f(w * 0.22)}" stroke-dasharray="${f(2.5)} ${f(1.5)}"/>`;
      if (it.pull != null) {
        const { p, t } = atLength(it.pts, Math.max(0, Math.min(L, it.pull)));
        const n = perp(t);
        s += `<path d="${pathD([add(p, mul(n, -w * 0.3)), add(p, mul(n, w * 0.9))], false)}" stroke="#111" stroke-width="${f(w * 0.35)}" stroke-linecap="round"/>`;
      }
      return s + '</g>';
    }
    case 'webbing':
      return `<g${it.key ? ` data-key="${esc(it.key)}"` : ''}><path d="${pathD(it.pts, false)}" fill="none" stroke="#2A2C2E" stroke-width="${f(it.width)}"/><path d="${pathD(it.pts, false)}" fill="none" stroke="#4A4E52" stroke-width="${f(it.width * 0.7)}" stroke-dasharray="${f(1.2)} ${f(1.8)}"/></g>`;
    case 'pin': {
      const a = it.ang * Math.PI / 180, d = { x: Math.cos(a), y: Math.sin(a) };
      const p0 = add(it.at, mul(d, -14)), p1 = add(it.at, mul(d, 14));
      return `<path d="${pathD([p0, p1], false)}" stroke="#666" stroke-width="${f(1.4 * u)}"/><circle cx="${f(p0.x)}" cy="${f(p0.y)}" r="${f(3.2 * u)}" fill="#C8370C"/>`;
    }
    case 'clip': {
      return `<g transform="translate(${f(it.at.x)} ${f(it.at.y)}) rotate(${it.ang})"><rect x="-6" y="-9" width="12" height="18" rx="3" fill="#E0B52C" stroke="#111" stroke-width="${f(u)}"/></g>`;
    }
    case 'hw': {
      const s = it.size ?? 25;
      const g = (inner: string) => `<g${it.key ? ` data-key="${esc(it.key)}"` : ''} transform="translate(${f(it.at.x)} ${f(it.at.y)}) rotate(${it.rot ?? 0})">${inner}</g>`;
      const st = `fill="#1A1A1A" stroke="#000" stroke-width="${f(u)}"`;
      switch (it.type) {
        case 'button': return g(`<circle r="${f(s / 2)}" fill="#3A3A3A" stroke="#000" stroke-width="${f(u)}"/><circle cx="${f(-s * .12)}" r="${f(s * .06)}" fill="#ddd"/><circle cx="${f(s * .12)}" r="${f(s * .06)}" fill="#ddd"/>`);
        case 'buckle-m': return g(`<path d="M${f(-s / 2)} ${f(-s * .45)}H${f(s * .1)}L${f(s * .7)} 0L${f(s * .1)} ${f(s * .45)}H${f(-s / 2)}Z" ${st}/>`);
        case 'buckle-f': return g(`<rect x="${f(-s * .6)}" y="${f(-s * .5)}" width="${f(s * 1.2)}" height="${f(s)}" rx="${f(s * .12)}" ${st}/>`);
        case 'ladder': return g(`<rect x="${f(-s * .6)}" y="${f(-s * .3)}" width="${f(s * 1.2)}" height="${f(s * .6)}" fill="none" stroke="#1A1A1A" stroke-width="${f(3 * u)}"/><path d="M${f(-s * .6)} 0H${f(s * .6)}" stroke="#1A1A1A" stroke-width="${f(2 * u)}"/>`);
        case 'dring': return g(`<path d="M${f(-s / 2)} ${f(-s / 2)}V${f(s / 2)}M${f(-s / 2)} ${f(-s / 2)}A${f(s / 2)} ${f(s / 2)} 0 0 1 ${f(-s / 2)} ${f(s / 2)}" fill="none" stroke="#777" stroke-width="${f(3 * u)}"/>`);
        case 'pull': return g(`<rect x="${f(-s * .15)}" y="${f(-s * .5)}" width="${f(s * .3)}" height="${f(s)}" rx="${f(s * .1)}" ${st}/>`);
      }
    }
  }
  return '';
}

export function usedFaces(sc: Scene, pieces: Piece[]): string[] {
  const map = new Map(pieces.map((p) => [p.id, p]));
  const set = new Set<string>();
  for (const it of sc.items) {
    if (it.kind === 'piece') set.add(faceKey(map.get(it.piece)!.material, it.side));
    if (it.kind === 'shape') set.add(faceKey(it.material, it.side));
    if (it.kind === 'webbing') set.add('webbing-rs');
  }
  const order = Object.keys(FACE);
  return [...set].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

export function renderScene(sc: Scene, pieces: Piece[], o: RenderOpts = {}): string {
  const box = o.box ?? sc.view ?? sceneBox(sc, pieces);
  const id = o.id ?? `s${++uid}`;
  const u = Math.max(box.w, box.h * 1.3) / 480;
  const map = new Map(pieces.map((p) => [p.id, p]));
  const body = sc.items.map((it) => renderItem(it, map, id, u)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(box.x)} ${f(box.y)} ${f(box.w)} ${f(box.h)}" class="${o.className ?? 'scene'}" role="img"${o.title ? ` aria-label="${esc(o.title)}"` : ''}>${defs(id, u)}${body}</svg>`;
}

export function legendHtml(keys: string[], extra: { stitch?: boolean; top?: boolean; fold?: boolean } = {}): string {
  const sw = (k: string) => {
    const v = FACE[k];
    const style = v.hatch === 'dots' ? `background:${v.fill} radial-gradient(#8a8a8a 1.2px, transparent 1.3px) 0 0/6px 6px`
      : v.hatch === 'grid' ? `background:${v.fill}`
        : v.hatch ? `background:repeating-linear-gradient(45deg, ${v.fill} 0 3px, ${v.hatch} 3px 4.5px)` : `background:${v.fill}`;
    return `<li><span class="sw" style="${style};border-color:${v.stroke}"></span>${v.label}</li>`;
  };
  let s = keys.map(sw).join('');
  if (extra.stitch !== false) s += `<li><span class="sw-line stitch"></span>Hier nähen</li>`;
  if (extra.top) s += `<li><span class="sw-line top"></span>Absteppen (sichtbar)</li>`;
  if (extra.fold) s += `<li><span class="sw-line fold"></span>Faltlinie / Bruch</li>`;
  return `<ul class="legend">${s}</ul>`;
}
