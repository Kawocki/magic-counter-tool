// Druckplan, gekachelter PDF-Export (A4) und Großformat (A0), plus Bildschirm-SVG.
import { P, bbox } from './geom';
import { Piece, cutLabel, MATERIAL_LABEL } from './piece';
import { Prim, piecePrims, primsBox } from './draw';
import { pack } from './layout';
import { Pdf } from './pdf';
import type { Draft, PatternDef } from './pattern';

export const RESERVED = { w: 186, h: 118 }; // Kontrollquadrat + Schriftfeld oben links im Plan
export const SQUARE = 100; // mm

export interface PlanEntry { piece: Piece; prims: Prim[]; dx: number; dy: number }
export interface Plan { entries: PlanEntry[]; w: number; h: number }

const GAP = 12;

export function printablePieces(d: Draft): Piece[] { return d.pieces.filter((p) => !p.notion); }

/** Ordnet alle Teile (je einmal) für den Druck an. */
/** Optionen für den Export: mit/ohne Nahtzugabe, Teileauswahl, Übersichtsseite. */
export interface ExportOpts { sa?: boolean; pieces?: string[]; overview?: boolean }

export function makePlan(def: PatternDef, d: Draft, width: number, reserve = true, o: ExportOpts = {}): Plan {
  const sel = printablePieces(d).filter((pc) => !o.pieces || o.pieces.includes(pc.id));
  const prims = sel.map((pc) => ({ pc, prims: piecePrims(pc, { pattern: `${def.nr} ${def.title}`, size: d.sizeLabel, sa: o.sa !== false }) }));
  const items = prims.map(({ pc, prims }) => { const b = primsBox(prims); return { id: pc.id, w: b.w, h: b.h, b }; });
  const fixed = reserve ? [{ id: '_res', x: 0, y: 0, w: RESERVED.w + GAP, h: RESERVED.h + GAP }] : [];
  const W = Math.max(width, ...items.map((i) => i.w));
  const res = pack(items, W, GAP, fixed);
  const entries: PlanEntry[] = res.placed.map((pl) => {
    const it = items.find((i) => i.id === pl.id)!;
    const pr = prims.find((p) => p.pc.id === pl.id)!;
    return { piece: pr.pc, prims: pr.prims, dx: pl.x - it.b.x, dy: pl.y - it.b.y };
  });
  return { entries, w: Math.max(res.width, reserve ? RESERVED.w : 0), h: Math.max(res.height, reserve ? RESERVED.h : 0) };
}

const COL: Record<string, [number, number, number]> = { ink: [0, 0, 0], red: [0.8, 0.1, 0.05], blue: [0.1, 0.37, 0.83], grey: [0.55, 0.55, 0.55] };

function emitPrims(pdf: Pdf, prims: Prim[], ox: number, oy: number) {
  for (const p of prims) {
    if (p.t === 'path') {
      pdf.stroke(COL[p.color ?? 'ink'], p.w, p.dash ?? []);
      pdf.path(p.pts.map((q) => ({ x: q.x + ox, y: q.y + oy })), p.closed);
    } else {
      pdf.text(p.at.x + ox, p.at.y + oy, p.size * 2.835, p.text, { bold: p.bold, rot: p.rot ?? 0, align: p.align, rgb: COL[p.color ?? 'ink'] });
    }
  }
}

function emitReserved(pdf: Pdf, def: PatternDef, d: Draft, ox: number, oy: number, o: ExportOpts = {}) {
  const sx = ox + 5, sy = oy + 8;
  pdf.stroke([0, 0, 0], 0.4);
  pdf.rect(sx, sy, SQUARE, SQUARE);
  pdf.stroke([0, 0, 0], 0.2);
  for (let i = 1; i < 10; i++) { pdf.line(sx + i * 10, sy, sx + i * 10, sy + 4); pdf.line(sx, sy + i * 10, sx + 4, sy + i * 10); }
  pdf.text(sx + 50, sy + 47, 16, '10 cm', { bold: true, align: 'center' });
  pdf.text(sx + 50, sy + 55, 8, 'Nachmessen: genau 10 × 10 cm?', { align: 'center' });
  pdf.text(sx + 50, sy + 60, 8, 'Sonst mit „Tatsächliche Größe“', { align: 'center' });
  pdf.text(sx + 50, sy + 64, 8, 'bzw. 100 % neu drucken.', { align: 'center' });
  const x = ox + 112;
  const L = (y: number, s: string, size = 7.5, bold = false) => pdf.text(x, oy + y, size, s, { bold });
  L(12, `NAHTWERK ${def.nr}`, 13, true);
  L(19, def.title, 11, true);
  L(25, d.sizeLabel, 7.5);
  L(31, 'Maßstab 1:1');
  if (o.sa === false) { L(36, 'OHNE Nahtzugabe!'); L(41, 'Linie = Nählinie. Zugabe beim'); L(45, 'Zuschneiden selbst zugeben.'); }
  else { L(36, 'Nahtzugabe ist enthalten.'); L(41, 'Durchgezogen = Schnittkante'); L(45, 'Gestrichelt = Nählinie'); }
  L(50, 'Kurze Striche = Knipse,');
  L(54, '5 mm tief einschneiden.');
  L(59, 'Gegengleich: einmal normal,');
  L(63, 'einmal gewendet auflegen.');
  let y = 70;
  L(y, 'Teile:', 7.5, true); y += 4.5;
  for (const pc of printablePieces(d)) { if (y > RESERVED.h - 2) break; L(y, `• ${pc.name} (${pc.count}×)`); y += 4; }
}

export interface Fmt { id: string; w: number; h: number; m: number; o: number; name: string; label: string; big?: boolean; roll?: boolean; overview?: boolean }
export const A4: Fmt = { id: 'a4', w: 210, h: 297, m: 9, o: 10, name: 'A4', label: 'A4 – Heimdrucker, Seiten kleben', overview: true };
export const A3: Fmt = { id: 'a3', w: 297, h: 420, m: 9, o: 10, name: 'A3', label: 'A3 – weniger Seiten, weniger Kleben', overview: true };
export const LETTER: Fmt = { id: 'letter', w: 215.9, h: 279.4, m: 9, o: 10, name: 'US-Letter', label: 'US Letter – Drucker in USA/Kanada', overview: true };
export const A0: Fmt = { id: 'a0', w: 841, h: 1189, m: 10, o: 20, name: 'A0', label: 'A0 – Copyshop, große Bögen', big: true };
export const ROLL914: Fmt = { id: 'roll914', w: 914, h: 0, m: 10, o: 0, name: 'Rolle 91,4 cm', label: 'Plotterrolle 91,4 cm (36″) – ein Stück, Copyshop', big: true, roll: true };
export const ROLL610: Fmt = { id: 'roll610', w: 610, h: 0, m: 10, o: 0, name: 'Rolle 61 cm', label: 'Plotterrolle 61 cm (24″) – ein Stück', big: true, roll: true };
export const FORMATS: Fmt[] = [A4, A3, LETTER, A0, ROLL914, ROLL610];

/** Rollenformat: Seitenhöhe ergibt sich aus dem Plan. */
function rollFmt(def: PatternDef, d: Draft, f: Fmt, o: ExportOpts): { f: Fmt; plan: Plan } {
  const plan = makePlan(def, d, f.w - 2 * f.m, true, o);
  return { f: { ...f, h: plan.h + 2 * f.m + 6 }, plan };
}

export function formatPages(def: PatternDef, d: Draft, f: Fmt, o: ExportOpts = {}): number {
  if (f.roll) return 1;
  const t = tileInfo(bestPlan(def, d, f, o), f);
  return t.cols * t.rows + (f.overview && o.overview !== false ? 1 : 0);
}

export function tileInfo(plan: Plan, f: Fmt) {
  const cw = f.w - 2 * f.m, ch = f.h - 2 * f.m;
  const sx = cw - f.o, sy = ch - f.o;
  const cols = Math.max(1, Math.ceil((plan.w - f.o) / sx - 1e-9));
  const rows = Math.max(1, Math.ceil((plan.h - f.o) / sy - 1e-9));
  return { cw, ch, sx, sy, cols, rows };
}

/** Wählt die Planbreite mit den wenigsten Seiten. */
export function bestPlan(def: PatternDef, d: Draft, f: Fmt, o: ExportOpts = {}): Plan {
  let best: Plan | null = null, bestN = Infinity;
  const cw = f.w - 2 * f.m, sx = cw - f.o;
  for (let c = 1; c <= 8; c++) {
    const plan = makePlan(def, d, c * sx + f.o, true, o);
    const t = tileInfo(plan, f);
    const n = t.cols * t.rows;
    if (n < bestN) { bestN = n; best = plan; }
  }
  return best!;
}

const rowName = (r: number) => String.fromCharCode(65 + r);

export function buildPdf(def: PatternDef, d: Draft, f0: Fmt, o: ExportOpts = {}): { bytes: Uint8Array; pages: number; cols: number; rows: number; plan: Plan } {
  const rf = f0.roll ? rollFmt(def, d, f0, o) : null;
  const f = rf ? rf.f : f0;
  const plan = rf ? rf.plan : bestPlan(def, d, f, o);
  const t = tileInfo(plan, f);
  const pdf = new Pdf();
  pdf.title = `Nahtwerk ${def.nr} ${def.title} – ${d.sizeLabel} – ${f.name}`;

  if (f.overview && o.overview !== false) overviewPage(pdf, def, d, plan, t, f);

  for (let r = 0; r < t.rows; r++) for (let c = 0; c < t.cols; c++) {
    pdf.addPage(f.w, f.h);
    const ox = f.m - c * t.sx, oy = f.m - r * t.sy;
    // Klebeflächen (unter dem Schnitt)
    pdf.fill([0.88, 0.88, 0.88]);
    if (c < t.cols - 1) pdf.rect(f.m + t.cw - f.o, f.m, f.o, t.ch, 'f');
    if (r < t.rows - 1) pdf.rect(f.m, f.m + t.ch - f.o, t.cw, f.o, 'f');
    pdf.save();
    pdf.clipRect(f.m, f.m, t.cw, t.ch);
    if (r === 0 && c === 0) emitReserved(pdf, def, d, ox, oy, o);
    else if (f.name === 'A0' || true) { /* Schriftfeld liegt nur auf der ersten Kachel */ }
    for (const e of plan.entries) emitPrims(pdf, e.prims, ox + e.dx, oy + e.dy);
    // Passkreuze in allen Überlappungszonen (erscheinen auf beiden Nachbarseiten)
    pdf.stroke([0, 0, 0], 0.3);
    for (let cc = 0; cc < t.cols - 1; cc++) {
      const px = cc * t.sx + t.cw - f.o / 2;
      for (let rr = 0; rr < t.rows; rr++) for (const k of [0.25, 0.75]) cross(pdf, px + ox, rr * t.sy + t.ch * k + oy);
    }
    for (let rr = 0; rr < t.rows - 1; rr++) {
      const py = rr * t.sy + t.ch - f.o / 2;
      for (let cc = 0; cc < t.cols; cc++) for (const k of [0.25, 0.75]) cross(pdf, cc * t.sx + t.cw * k + ox, py + oy);
    }
    pdf.restore();
    // Rahmen und Seitenbeschriftung
    pdf.stroke([0.3, 0.3, 0.3], 0.25);
    pdf.rect(f.m, f.m, t.cw, t.ch);
    const id = `${rowName(r)}${c + 1}`;
    const fs = f.big ? 14 : 8;
    pdf.text(f.m, f.m - 2.5, fs, `Seite ${id}  ·  ${def.nr} ${def.title}  ·  ${d.sizeLabel}  ·  ${r * t.cols + c + 1}/${t.cols * t.rows}`, { bold: true });
    if (c > 0) pdf.text(f.m - 2, f.m + t.ch / 2, fs, `hier abschneiden · auf ${rowName(r)}${c} legen`, { rot: 90, align: 'center' });
    if (r > 0) pdf.text(f.m + t.cw / 2, f.h - f.m + (f.big ? 6 : 4), fs, `oberen Rand abschneiden · auf ${rowName(r - 1)}${c + 1} legen`, { align: 'center' });
    if (c < t.cols - 1) pdf.text(f.m + t.cw - f.o / 2, f.m + t.ch / 2, fs * 0.9, `Klebefläche für ${rowName(r)}${c + 2}`, { rot: 90, align: 'center', rgb: [0.35, 0.35, 0.35] });
    if (r < t.rows - 1) pdf.text(f.m + t.cw / 2, f.m + t.ch - f.o / 2 + 1.2, fs * 0.9, `Klebefläche für ${rowName(r + 1)}${c + 1}`, { align: 'center', rgb: [0.35, 0.35, 0.35] });
  }
  return { bytes: pdf.bytes(), pages: pdf.pages.length, cols: t.cols, rows: t.rows, plan };
}

function cross(pdf: Pdf, x: number, y: number) {
  pdf.line(x - 4, y, x + 4, y); pdf.line(x, y - 4, x, y + 4);
  const c: P[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2; c.push({ x: x + 2.5 * Math.cos(a), y: y + 2.5 * Math.sin(a) }); }
  pdf.path(c, true);
}

function overviewPage(pdf: Pdf, def: PatternDef, d: Draft, plan: Plan, t: ReturnType<typeof tileInfo>, f: Fmt) {
  pdf.addPage(f.w, f.h);
  pdf.text(15, 22, 22, `NAHTWERK ${def.nr}`, { bold: true });
  pdf.text(15, 32, 16, `${def.title} – Schnittmuster ${f.name}`, { bold: true });
  pdf.text(15, 39, 10, `Größe/Maße: ${d.sizeLabel}  ·  ${t.cols * t.rows} Kachelseiten (${t.rows} Reihen × ${t.cols} Spalten)`);
  const lines = [
    '1. Drucke mit „Tatsächliche Größe“ bzw. 100 % – niemals „An Seite anpassen“.',
    '2. Miss auf Seite A1 das Kontrollquadrat: Es muss genau 10 × 10 cm messen.',
    '3. Lege die Seiten nach der Übersicht unten aus (A1 oben links).',
    '4. Schneide bei jeder Seite den Rand links bzw. oben bis zum Rahmen ab (nicht bei Spalte 1 / Reihe A).',
    '5. Lege die Seite auf die graue Klebefläche des Nachbarn, bis sich die Passkreuze decken. Kleben.',
    '6. Schneide die Teile an der durchgezogenen Außenlinie aus. Die Nahtzugabe ist enthalten.',
  ];
  let y = 50;
  for (const l of lines) { pdf.text(15, y, 9.5, l); y += 6; }
  // Übersicht
  const bw = f.w - 30, bh = f.h * 0.5;
  const fullW = t.cols * t.sx + (f.w - 2 * f.m - t.sx), fullH = t.rows * t.sy + (f.h - 2 * f.m - t.sy);
  const k = Math.min(bw / fullW, bh / fullH);
  const ox = 15, oy = y + 6;
  for (const e of plan.entries) {
    for (const p of e.prims) if (p.t === 'path' && (p.role === 'cut')) {
      pdf.stroke([0, 0, 0], 0.25); pdf.path(p.pts.map((q) => ({ x: ox + (q.x + e.dx) * k, y: oy + (q.y + e.dy) * k })), true);
    }
    const b = bbox(e.prims.flatMap((p) => (p.t === 'path' ? p.pts : [])));
    pdf.text(ox + (b.x + b.w / 2 + e.dx) * k, oy + (b.y + b.h / 2 + e.dy) * k, 6.5, e.piece.name, { align: 'center', bold: true });
  }
  pdf.stroke([0.1, 0.37, 0.83], 0.3);
  for (let r = 0; r < t.rows; r++) for (let c = 0; c < t.cols; c++) {
    pdf.rect(ox + c * t.sx * k, oy + r * t.sy * k, t.cw * k, t.ch * k);
    pdf.text(ox + (c * t.sx + 8) * k + 1, oy + (r * t.sy + 20) * k + 2, 9, `${rowName(r)}${c + 1}`, { bold: true, rgb: [0.1, 0.37, 0.83] });
  }
  y = oy + fullH * k + 10;
  pdf.text(15, y, 10, 'Teileliste', { bold: true }); y += 5.5;
  for (const pc of d.pieces) {
    if (y > f.h - 12) break;
    const txt = pc.notion ? `${pc.name}: ${pc.notion.label} – nicht gedruckt, nach Maß abschneiden` : `${pc.name}: ${cutLabel(pc)}`;
    pdf.text(15, y, 8.5, '• ' + txt); y += 4.5;
  }
}

/** Bildschirm-SVG aller Teile (mm-Koordinaten). */
export function planSvg(plan: Plan, opts: { highlight?: string; sa?: boolean } = {}): string {
  const f = (n: number) => (Math.round(n * 10) / 10).toString();
  const col: Record<string, string> = { ink: 'currentColor', blue: '#1C5FD4', red: '#B3140C', grey: '#888' };
  let s = '';
  for (const e of plan.entries) {
    s += `<g class="pc${opts.highlight === e.piece.id ? ' hl' : ''}" data-piece="${e.piece.id}" transform="translate(${f(e.dx)} ${f(e.dy)})">`;
    for (const p of e.prims) {
      if (p.t === 'path') {
        if (opts.sa === false && p.role === 'cut') continue;
        const fill = p.role === 'cut' ? ' class="cutline"' : '';
        s += `<path${fill} d="${p.pts.map((q, i) => (i ? 'L' : 'M') + f(q.x) + ' ' + f(q.y)).join('')}${p.closed ? 'Z' : ''}" fill="none" stroke="${col[p.color ?? 'ink']}" stroke-width="${p.w}"${p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : ''}/>`;
      } else {
        s += `<text x="${f(p.at.x)}" y="${f(p.at.y)}" font-size="${f(p.size)}" ${p.bold ? 'font-weight="700"' : ''} text-anchor="${p.align === 'center' ? 'middle' : p.align === 'right' ? 'end' : 'start'}" fill="${col[p.color ?? 'ink']}"${p.rot ? ` transform="rotate(${-p.rot} ${f(p.at.x)} ${f(p.at.y)})"` : ''}>${p.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
      }
    }
    s += '</g>';
  }
  return s;
}

export function materialName(m: keyof typeof MATERIAL_LABEL) { return MATERIAL_LABEL[m]; }

/** SVG 1:1 in Millimetern (für Inkscape, Plotter, Lasercutter). */
export function planSvgFile(def: PatternDef, d: Draft, o: ExportOpts = {}): string {
  const plan = makePlan(def, d, 1100, false, o);
  const W = plan.w + 20, H = plan.h + 20;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="-10 -10 ${W} ${H}" font-family="Arial, sans-serif"><title>Nahtwerk ${def.nr} ${def.title} – ${d.sizeLabel}</title><g color="#000">${planSvg(plan, { sa: o.sa !== false })}</g></svg>`;
}
