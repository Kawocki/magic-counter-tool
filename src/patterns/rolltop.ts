// Muster 04 – Rolltop-Rucksack (Ausrüstung, fortgeschritten)
// Konstruktion:
//   Boden = abgerundetes Rechteck W × D, Eckradius r. Umfang U = 2(W−2r) + 2(D−2r) + 2πr.
//   Mantel = Vorderteil (Front + beide Seiten) + Rückenteil. Die Seitennähte liegen in der Mitte
//   der hinteren Bodenrundungen → Rückenteilbreite B = W − 2r + πr/2, Vorderteil = U − B.
//   Höhe Mantel = Körperhöhe H + Rollhöhe R. Oben 2 × 20 mm Saum.
import { P, pt, arc, polyLen } from '../core/geom';
import { Piece, rectEdges, sa4 } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { num, str } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, weaveDefs, shade, hwColor, f1, de } from './common';

const SA = 10, TOPHEM = 40, R_CORNER = 35, STRAP_W = 65, STRAP_L = 430, FOAM_L = 260; // Schaum: oben 5 cm, unten ca. 12 cm frei

export const LAPTOPS: Record<string, { w: number; h: number; t: number; label: string }> = {
  none: { w: 0, h: 0, t: 0, label: 'kein Laptopfach' },
  '13': { w: 305, h: 215, t: 16, label: '13 Zoll (ca. 30,5 × 21,5 cm)' },
  '14': { w: 315, h: 225, t: 18, label: '14 Zoll (ca. 31,5 × 22,5 cm)' },
  '15': { w: 345, h: 240, t: 20, label: '15–15,6 Zoll (ca. 34,5 × 24 cm)' },
  '16': { w: 360, h: 250, t: 20, label: '16 Zoll (ca. 36 × 25 cm)' },
};

export function packDims(p: Params) {
  const W = num(p, 'W'), D = num(p, 'D'), H = num(p, 'H'), R = num(p, 'roll');
  const r = R_CORNER;
  const U = 2 * (W - 2 * r) + 2 * (D - 2 * r) + 2 * Math.PI * r;
  const B = W - 2 * r + (Math.PI * r) / 2;
  const M = U - B;
  const Hb = H + R;
  const s1 = (Math.PI * r) / 4 + (D - 2 * r) / 2; // vom Seitennahtanfang bis Seitenmitte
  const lap = LAPTOPS[str(p, 'laptop')] ?? LAPTOPS.none;
  const vol = (W * D * H - (4 - Math.PI) * r * r * H) / 1e6;
  return { W, D, H, R, r, U, B, M, Hb, s1, lap, vol };
}

/** Bodenumriss im Uhrzeigersinn, Start: Mitte der hinteren linken Rundung. */
function baseEdges(W: number, D: number, r: number) {
  const A = (cx: number, cy: number, a0: number, a1: number) => arc(pt(cx, cy), r, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180, 12);
  const back: P[] = [...A(r, r, 225, 270), pt(W - r, 0), ...A(W - r, r, 270, 315).slice(1)];
  const front: P[] = [...A(W - r, r, 315, 360), pt(W, D - r), ...A(W - r, D - r, 0, 90).slice(1), pt(r, D), ...A(r, D - r, 90, 180).slice(1), pt(0, r), ...A(r, r, 180, 225).slice(1)];
  return { back, front };
}

function build(p: Params): Draft {
  const d = packDims(p);
  const { W, D, H, R, r, B, M, Hb, s1, lap } = d;
  const bottle = str(p, 'bottle');
  const be = baseEdges(W, D, r);
  const base: Piece = {
    id: 'base', name: 'Boden', material: 'contrast', count: 1,
    edges: [{ id: 'back', pts: be.back, sa: SA, name: 'Bodennaht Rückenteil' }, { id: 'front', pts: be.front, sa: SA, name: 'Bodennaht Vorderteil' }],
    notches: [{ edge: 'back', at: polyLen(be.back) / 2 }, { edge: 'front', at: s1 }, { edge: 'front', at: polyLen(be.front) / 2 }, { edge: 'front', at: s1, fromEnd: true }, { edge: 'back', at: 0 }, { edge: 'front', at: 0 }],
    grain: [pt(W * 0.5, D * 0.2), pt(W * 0.5, D * 0.8)], marks: [{ kind: 'text', pts: [pt(W * 0.5, 16)], label: 'hinten (Rücken)', size: 4 }], labelAt: pt(W * 0.5, D * 0.55),
  };
  const front: Piece = {
    id: 'front', name: 'Vorderteil (mit Seiten)', material: 'outer', count: 1,
    edges: rectEdges(M, Hb, { top: TOPHEM, right: SA, bottom: SA, left: SA }).map((e) => ({ ...e, name: { top: 'Rollkante (Saum)', right: 'Seitennaht', bottom: 'Bodennaht', left: 'Seitennaht' }[e.id] })),
    notches: [{ edge: 'bottom', at: s1 }, { edge: 'bottom', at: M / 2 }, { edge: 'bottom', at: s1, fromEnd: true }, { edge: 'top', at: s1 }, { edge: 'top', at: M - s1 }],
    grain: [pt(M / 2 + 40, Hb * 0.3), pt(M / 2 + 40, Hb * 0.7)],
    marks: [
      { kind: 'line', pts: [pt(0, R), pt(M, R)], label: 'Rollbereich bis hier' },
      { kind: 'fold', pts: [pt(s1, R + 20), pt(s1, Hb)], label: 'Seitenmitte' },
      { kind: 'fold', pts: [pt(M - s1, R + 20), pt(M - s1, Hb)], label: 'Seitenmitte' },
      ...(bottle !== 'none' ? [{ kind: 'line' as const, pts: [pt(M - s1 - 40, Hb - 175), pt(M - s1 + 40, Hb - 175)], label: 'Flaschentasche' }] : []),
      ...(bottle === 'two' ? [{ kind: 'line' as const, pts: [pt(s1 - 40, Hb - 175), pt(s1 + 40, Hb - 175)], label: 'Flaschentasche' }] : []),
    ],
    labelAt: pt(M / 2, Hb * 0.5),
  };
  const yStrap = R + 25;
  const back: Piece = {
    id: 'back', name: 'Rückenteil', material: 'outer', count: 1,
    edges: rectEdges(B, Hb, { top: TOPHEM, right: SA, bottom: SA, left: SA }).map((e) => ({ ...e, name: { top: 'Rollkante (Saum)', right: 'Seitennaht', bottom: 'Bodennaht', left: 'Seitennaht' }[e.id] })),
    notches: [{ edge: 'bottom', at: B / 2 }],
    grain: [pt(B * 0.5, Hb * 0.55), pt(B * 0.5, Hb * 0.85)],
    marks: [
      { kind: 'line', pts: [pt(0, R), pt(B, R)], label: 'Rollbereich bis hier' },
      { kind: 'line', pts: [pt(B / 2 - 95, yStrap), pt(B / 2 - 30, yStrap), pt(B / 2 - 30, yStrap + 45), pt(B / 2 - 95, yStrap + 45), pt(B / 2 - 95, yStrap)], label: 'Träger L' },
      { kind: 'line', pts: [pt(B / 2 + 30, yStrap), pt(B / 2 + 95, yStrap), pt(B / 2 + 95, yStrap + 45), pt(B / 2 + 30, yStrap + 45), pt(B / 2 + 30, yStrap)], label: 'Träger R' },
      { kind: 'line', pts: [pt(B / 2 - 62, yStrap + 10), pt(B / 2 + 62, yStrap + 10)], label: 'Griffenden unter die Träger' },
      ...(lap.w ? [{ kind: 'line' as const, pts: [pt(0, Hb - Math.round(lap.h * 0.7)), pt(B, Hb - Math.round(lap.h * 0.7))], label: 'Oberkante Laptopfach (innen)' }] : []),
    ],
    labelAt: pt(B / 2, Hb * 0.62),
  };
  const reinf: Piece = {
    id: 'reinf', name: 'Verstärkung Träger', material: 'contrast', count: 1,
    edges: rectEdges(220, 80, sa4(SA)), notches: [{ edge: 'top', at: 110 }], grain: [pt(20, 15), pt(20, 65)], marks: [], labelAt: pt(115, 40), note: 'Innen hinter die Trägerbefestigung.',
  };
  const strapEdges = [
    { id: 'top', pts: [pt(0, 0), pt(STRAP_W, 0)], sa: SA, name: 'Oberkante' },
    { id: 'right', pts: [pt(STRAP_W, 0), pt(STRAP_W, STRAP_L - 90), pt(STRAP_W / 2 + 20, STRAP_L)], sa: SA, name: 'Längskante' },
    { id: 'bottom', pts: [pt(STRAP_W / 2 + 20, STRAP_L), pt(STRAP_W / 2 - 20, STRAP_L)], sa: SA, name: 'Gurtende' },
    { id: 'left', pts: [pt(STRAP_W / 2 - 20, STRAP_L), pt(0, STRAP_L - 90), pt(0, 0)], sa: SA, name: 'Längskante' },
  ];
  const strap: Piece = {
    id: 'strap', name: 'Trägerpolster', material: 'contrast', count: 4, mirror: true,
    edges: strapEdges, notches: [{ edge: 'right', at: STRAP_L - 90 }, { edge: 'left', at: STRAP_L - 90, fromEnd: true }],
    grain: [pt(STRAP_W / 2, 40), pt(STRAP_W / 2, STRAP_L - 120)], marks: [], labelAt: pt(STRAP_W / 2, STRAP_L * 0.45),
    note: 'Je Träger 2 Lagen (oben und unten).',
  };
  const foam: Piece = { id: 'foam', name: 'Schaumstoff Träger', material: 'foam', count: 2, edges: rectEdges(STRAP_W - 18, FOAM_L, sa4(0)), notches: [], marks: [], grain: [pt(20, 20), pt(20, 80)], notion: { width: STRAP_W - 18, length: FOAM_L, label: `Schaumstoff 6–8 mm, ${de((STRAP_W - 18) / 10)} × ${de(FOAM_L / 10)} cm` } };
  const w25 = (id: string, name: string, len: number, count: number, label: string): Piece => ({ id, name, material: 'webbing', count, edges: rectEdges(25, len, sa4(0)), notches: [], marks: [], grain: [pt(12, 10), pt(12, 50)], notion: { width: 25, length: len, label: `Gurtband 25 mm, ${de(len / 10)} cm – ${label}` } });
  const pieces: Piece[] = [front, back, base, strap, reinf, foam,
    w25('webStrap', 'Trägergurt unten', 900, 2, 'durch Leiterschnalle, Länge verstellbar'),
    w25('webTab', 'Bodenschlaufe', 140, 2, 'hält die Leiterschnalle unten'),
    w25('webHandle', 'Griffschlaufe', 200, 1, 'oben am Rücken'),
    w25('webRollM', 'Rollverschluss Stecker', 320, 1, 'mit verstellbarem Stecker'),
    w25('webRollF', 'Rollverschluss Buchse', 120, 1, 'hält die Buchse'),
  ];
  if (lap.w) {
    const hs = Math.round(lap.h * 0.7);
    pieces.push({
      id: 'laptop', name: 'Laptopfach', material: 'lining', count: 1,
      edges: rectEdges(B, hs, { top: TOPHEM / 2 + 10, right: SA, bottom: SA, left: SA }).map((e) => ({ ...e, name: { top: 'Oberkante (Saum)', right: 'Seite (in Seitennaht)', bottom: 'Unterkante (in Bodennaht)', left: 'Seite (in Seitennaht)' }[e.id] })),
      notches: [{ edge: 'bottom', at: B / 2 }], grain: [pt(B / 2, hs * 0.3), pt(B / 2, hs * 0.8)], marks: [{ kind: 'fold', pts: [pt(0, -15), pt(B, -15)], label: '2. Bruch' }], labelAt: pt(B / 2, hs * 0.55),
      note: 'Fach liegt innen am Rücken; Seiten und Unterkante werden in den Nähten mitgefasst.',
    });
  }
  const bd = Math.min(D - 30, 75);
  const bs = Math.round((Math.PI * 75) / 2 + bd * 0.5 + 20);
  if (bottle !== 'none') {
    pieces.push({
      id: 'bottle', name: 'Flaschentasche', material: 'outer', count: bottle === 'two' ? 2 : 1,
      edges: rectEdges(bs, 160, { top: 30, right: SA, bottom: SA, left: SA }).map((e) => ({ ...e, name: { top: 'Tunnel für Gummi', right: 'Seite', bottom: 'Boden', left: 'Seite' }[e.id] })),
      notches: [{ edge: 'bottom', at: bs / 2 - (bs - bd) / 2 }, { edge: 'bottom', at: bs / 2 + (bs - bd) / 2, double: true }],
      grain: [pt(bs / 2, 40), pt(bs / 2, 130)], marks: [{ kind: 'fold', pts: [pt(0, -15), pt(bs, -15)], label: 'Tunnel' }], labelAt: pt(bs / 2, 80),
      note: `Unten eine Falte legen (Knips auf Doppelknips) → ${de(bd / 10)} cm breit aufnähen.`,
    });
  }
  const U_body = M + B;
  const seams = [
    { id: 'base-back', label: 'Boden hinten = Rückenteil unten', a: [{ piece: 'back', edge: 'bottom' }], b: [{ piece: 'base', edge: 'back' }], ease: 0, tol: 0.5 },
    { id: 'base-front', label: 'Boden vorn/seitlich = Vorderteil unten', a: [{ piece: 'front', edge: 'bottom' }], b: [{ piece: 'base', edge: 'front' }], ease: 0, tol: 0.5 },
    { id: 'sideL', label: 'Seitennaht links: Vorderteil = Rückenteil', a: [{ piece: 'front', edge: 'left' }], b: [{ piece: 'back', edge: 'right' }], ease: 0 },
    { id: 'sideR', label: 'Seitennaht rechts: Vorderteil = Rückenteil', a: [{ piece: 'front', edge: 'right' }], b: [{ piece: 'back', edge: 'left' }], ease: 0 },
    { id: 'strap', label: 'Trägerpolster: Ober- = Unterlage', a: [{ piece: 'strap', edge: 'left' }], b: [{ piece: 'strap', edge: 'right' }], ease: 0 },
    ...(lap.w ? [{ id: 'laptop', label: 'Laptopfach unten = Rückenteil unten', a: [{ piece: 'back', edge: 'bottom' }], b: [{ piece: 'laptop', edge: 'bottom' }], ease: 0 }] : []),
  ];
  void U_body;
  return {
    prep: commonPrep(), pieces, seams, steps: steps(pieces, d, bottle, bs, bd),
    sizeLabel: `${de(W / 10)} × ${de(D / 10)} × ${de(H / 10)} cm, ${de(d.vol, 0)} l`,
    summary: [
      { label: 'Volumen (gerollt)', value: `ca. ${de(d.vol, 0)} l` },
      { label: 'Breite × Tiefe', value: `${de(W / 10)} × ${de(D / 10)} cm` },
      { label: 'Höhe bis Rollbereich', value: `${de(H / 10)} cm` },
      { label: 'Rollhöhe', value: `${de(R / 10)} cm` },
      { label: 'Laptopfach', value: lap.w ? lap.label.split(' (')[0] : '–' },
    ],
    notes: [
      ...(lap.w && B < lap.w + lap.t + 12 ? [`Laptop passt nicht: Rückenteil ${de(B / 10)} cm, nötig ${de((lap.w + lap.t + 12) / 10)} cm (Laptop + Dicke + 1,2 cm). Breite erhöhen.`] : []),
      ...(H < lap.h + 10 && lap.w ? ['Höhe kleiner als der Laptop – er ragt in den Rollbereich.'] : []),
      'Gurtband vor dem Zuschnitt versiegeln. Polyester/Nylon: kurz mit dem Feuerzeug anschmelzen.',
    ],
    materials: [
      { group: 'Stoff', name: 'Oberstoff: Cordura 500D/1000D, gewachster Canvas oder X-Pac', qty: '', fabric: 'outer' },
      { group: 'Stoff', name: 'Boden und Träger: Kontraststoff, sehr robust (Cordura 1000D)', qty: '', fabric: 'contrast' },
      ...(lap.w ? [{ group: 'Stoff' as const, name: 'Laptopfach: Cordura oder fester Canvas, einlagig (im Schnitt als „Futter“ geführt)', qty: '', fabric: 'lining' as const }] : []),
      { group: 'Kurzwaren', name: 'Gurtband 25 mm (Polyester oder Nylon)', qty: `${de((2 * 900 + 2 * 140 + 200 + 320 + 120) / 10)} cm` },
      { group: 'Kurzwaren', name: 'Einfassband/Ripsband 20–25 mm (Nähte innen)', qty: `${de((2 * Hb + d.U + 200) / 10)} cm` },
      { group: 'Kurzwaren', name: 'Schaumstoff (Isomatte/PE-Schaum) 6–8 mm', qty: `2 × ${de((STRAP_W - 18) / 10)} × ${de(FOAM_L / 10)} cm` },
      ...(bottle !== 'none' ? [{ group: 'Kurzwaren' as const, name: 'Gummiband 15 mm', qty: `${bottle === 'two' ? 2 : 1} × ${de((bd + 20) / 10)} cm` }] : []),
      { group: 'Hardware', name: 'Leiterschnalle 25 mm', qty: '2' },
      { group: 'Hardware', name: 'Steckschnalle 25 mm (Rollverschluss)', qty: '1' },
      { group: 'Garn & Nadel', name: 'Starkes Polyestergarn (z. B. Stärke 40) + Jeansnadel 100/16 bis 110/18', qty: '1–2 Spulen' },
    ],
    tools: ['Nähmaschine, die 4 Lagen Cordura + Gurtband schafft (langsam, Handrad)', 'Jeansnadeln 100/16 und 110/18', 'Stoffklammern', 'Feuerzeug oder Heißschneider (Gurtband)', 'Lineal, Kreide', 'Sicherheitsnadel (Gummi einziehen)', 'Bügeleisen (niedrige Stufe bei Synthetik)'],
  };
}

function steps(pieces: Piece[], d: ReturnType<typeof packDims>, bottle: string, bs: number, bd: number): Step[] {
  const { W, D, B, M, Hb, R, r, s1, lap } = d;
  const S = () => new SceneBuilder(pieces);
  const out: Step[] = [];
  const yStrap = R + 25;
  {
    const sc = S();
    sc.piece('front', 'rs', M / 2, Hb / 2); sc.piece('back', 'rs', M + 60 + B / 2, Hb / 2);
    sc.piece('base', 'rs', M + 60 + B + 60 + W / 2, D / 2 + 20);
    sc.piece('strap', 'rs', M + 60 + B + 60 + STRAP_W / 2 + 10, D + 120 + STRAP_L / 2);
    sc.label(pt(M / 2, -50), 'Vorderteil'); sc.label(pt(M + 60 + B / 2, -50), 'Rückenteil'); sc.label(pt(M + 120 + B + W / 2, -10), 'Boden');
    out.push({
      id: 'cut', title: 'Zuschneiden, Gurtband ablängen und versiegeln', tech: ['zuschnitt', 'knipsen', 'gurtband'],
      goal: 'Alle Stoffteile und Gurtbandstücke liegen bereit, nichts franst.',
      action: 'Schneide alle Stoffteile nach Legeplan zu (Fadenlauf parallel zur Webkante) und setze die Knipse. Übertrage mit Kreide auf die rechte Seite: Trägerrechtecke und Griffmarke (Rückenteil), Flaschentaschen-Position und Seitenmitten (Vorderteil); schreibe „hinten“ in die Nahtzugabe des Bodens. Schneide die Gurtbänder laut Teileliste ab und schmilz jede Schnittkante kurz mit dem Feuerzeug an.',
      check: 'Gurtbandenden sind hart und glatt, nicht verkohlt. Bei Cordura liegt die beschichtete (glänzende oder gummierte) Seite links – die Kreidemarken sind auf der anderen, rechten Seite.',
      mistake: { problem: 'Gurtbandende verbrannt und schwarz.', avoid: 'Flamme nur kurz von der Seite an die Kante halten – das Ende soll glänzen, nicht brennen.' },
      scene: sc.done(50), doctor: ['gurt-franst'],
    });
  }
  {
    const sc = S();
    const b = sc.piece('strap', 'ws', STRAP_W / 2, STRAP_L / 2, { flip: true, key: 'strapA' });
    sc.piece('strap', 'rs', STRAP_W / 2 + 8, STRAP_L / 2 + 8, { key: 'strapB', alpha: 0.5 });
    sc.stitch([...b.edge('right').reverse(), ...b.edge('top').reverse(), ...b.edge('left').reverse()].reverse());
    sc.label(pt(STRAP_W / 2, STRAP_L + 40), 'Gurtende unten offen lassen');
    out.push({
      id: 'strap-sew', title: 'Trägerpolster nähen', tech: ['rechts-auf-rechts', 'polster'],
      goal: 'Zwei Stoffhüllen für die Träger.',
      action: 'Lege je ein linkes und ein rechtes Polster [[rechts auf rechts]]. Nähe Oberkante und beide Längskanten; das schmale Gurtende bleibt offen. Schneide die oberen Ecken schräg bis 2 mm vor die Naht zurück.',
      stitch: 'Geradstich 3 mm', sa: '10 mm',
      check: 'Zwei Hüllen, unten offen. Ecken oben zurückgeschnitten.',
      mistake: { problem: 'Beide Träger sind gleich statt gespiegelt.', avoid: 'Polster vor dem Nähen paarweise nebeneinanderlegen. Beim Annähen zeigen die Schrägen beider Träger später nach außen.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.piece('strap', 'rs', STRAP_W / 2, STRAP_L / 2, { sa: false });
    sc.rect(9, 50, STRAP_W - 18, FOAM_L, 'foam', 'rs', { key: 'foam' });
    sc.stitch([pt(0, 48), pt(STRAP_W, 48)], true);
    sc.webbing([pt(STRAP_W / 2, STRAP_L - 60), pt(STRAP_W / 2, STRAP_L + 160)], 25, 'web');
    sc.stitch([pt(STRAP_W / 2 - 18, STRAP_L - 50), pt(STRAP_W / 2 + 18, STRAP_L - 50), pt(STRAP_W / 2 + 18, STRAP_L - 15), pt(STRAP_W / 2 - 18, STRAP_L - 15), pt(STRAP_W / 2 - 18, STRAP_L - 50), pt(STRAP_W / 2 + 18, STRAP_L - 15), pt(STRAP_W / 2 - 18, STRAP_L - 15), pt(STRAP_W / 2 + 18, STRAP_L - 50)], true);
    sc.label(pt(STRAP_W + 20, STRAP_L - 30), 'Box-X durch alle Lagen', 'start');
    out.push({
      id: 'strap-fill', title: 'Wenden, Schaum einschieben, Gurt einsetzen', tech: ['wenden', 'polster', 'box-x', 'gurtband'],
      goal: 'Gepolsterte Träger, unten mit Gurtband fest verbunden.',
      action: 'Wende die Hüllen. Schiebe den Schaum hinein, so dass oben 5 cm frei bleiben, und steppe oben quer direkt über dem Schaum ab, damit er nicht rutscht. Schlage unten die Stoffkanten 10 mm nach innen, schiebe 5 cm Trägergurt hinein und nähe unterhalb des Schaums eine [[Box-X-Naht]] durch Stoff und Gurt. Zum Schluss die Längskanten 5 mm absteppen.',
      stitch: 'Geradstich 3 mm, Box-X; Absteppen 3,5 mm', sa: 'Einschlag 10 mm',
      check: 'Der Gurt sitzt bombenfest – kräftig ziehen hält.',
      mistake: { problem: 'Maschine bleibt am dicken Ende stecken.', avoid: 'Handrad benutzen, 110er Nadel, einen Stoffrest als Höhenausgleich hinter das Füßchen legen.' },
      scene: sc.done(46), doctor: ['zu-dick', 'naht-reisst'],
    });
  }
  {
    const sc = S();
    sc.piece('back', 'rs', B / 2, Hb / 2);
    const bx = (x0: number) => [pt(x0, yStrap), pt(x0 + 65, yStrap), pt(x0 + 65, yStrap + 45), pt(x0, yStrap + 45), pt(x0, yStrap), pt(x0 + 65, yStrap + 45), pt(x0, yStrap + 45), pt(x0 + 65, yStrap)];
    sc.shape([pt(B / 2 - 95, yStrap - 4), pt(B / 2 - 30, yStrap - 4), pt(B / 2 - 60, yStrap + STRAP_L * 0.7), pt(B / 2 - 160, yStrap + STRAP_L * 0.65)], 'contrast', 'rs', { key: 'strapL' });
    sc.shape([pt(B / 2 + 30, yStrap - 4), pt(B / 2 + 95, yStrap - 4), pt(B / 2 + 160, yStrap + STRAP_L * 0.65), pt(B / 2 + 60, yStrap + STRAP_L * 0.7)], 'contrast', 'rs', { key: 'strapR' });
    sc.stitch(bx(B / 2 - 95), true); sc.stitch(bx(B / 2 + 30), true);
    sc.webbing([pt(B / 2 - 25, yStrap - 15), pt(B / 2 + 25, yStrap - 15)], 25, 'handle');
    sc.label(pt(B / 2, yStrap - 40), 'Griff + Träger · innen Verstärkung');
    out.push({
      id: 'straps-attach', title: 'Träger und Griff auf das Rückenteil nähen', tech: ['box-x', 'gurtband'],
      goal: 'Die Träger sitzen an der stärksten Stelle des Rucksacks, unterstützt von einer Verstärkung.',
      action: 'Hefte die Verstärkung mit Klammern innen (linke Seite) hinter die Trägermarkierung. Lege die Griffschlaufe so, dass ihre beiden Enden 3 cm unter den Trägeroberkanten liegen. Lege die Trägeroberkanten (das schaumfreie Stück) außen auf die markierten Rechtecke, die Träger zeigen nach unten-außen. Nähe jeden Träger samt Griffende mit einer [[Box-X-Naht]] (Rechteck 6,5 × 4,5 cm plus beide Diagonalen) durch alle Lagen und [[verriegeln|verriegele]] Anfang und Ende.',
      stitch: 'Geradstich 3 mm, Box-X, Anfang und Ende vernähen', sa: '–',
      check: 'Beide Träger gleich hoch und gleich weit von der Mitte. Innen ist die Verstärkung überall mitgefasst.',
      mistake: { problem: 'Träger reißen später aus.', avoid: 'Box-X immer mit Verstärkung dahinter und mindestens zweimal über die Ränder des Rechtecks nähen. Vorher ein Probestück mit allen Lagen nähen; geht die Nadel nicht durch, mit dem Handrad nähen oder diese Naht in einer Polsterei nähen lassen.' },
      scene: sc.done(46), doctor: ['naht-reisst', 'zu-dick'],
    });
  }
  if (lap.w) {
    const hs = Math.round(lap.h * 0.7);
    const sc = S();
    sc.piece('back', 'ws', B / 2, Hb / 2, { flip: true });
    sc.piece('laptop', 'rs', B / 2, Hb - hs / 2, { alpha: 0.95 });
    sc.stitch([pt(-5, Hb - hs), pt(-5, Hb + 5), pt(B + 5, Hb + 5), pt(B + 5, Hb - hs)]);
    sc.label(pt(B / 2, Hb - hs - 30), 'Oben säumen, dann rundum 5 mm heften');
    out.push({
      id: 'laptop', title: 'Laptopfach einsetzen', tech: ['heften', 'saum'],
      goal: 'Ein Fach innen am Rücken, das den Laptop flach am Körper hält.',
      action: 'Säume die Oberkante des Laptopfachs (2 × 15 mm umbügeln, absteppen). Lege das Fach rechts nach oben auf die linke Seite des Rückenteils, Unterkanten und Seiten bündig. 5 mm von der Kante festheften.',
      stitch: 'Heften 4 mm; Saum 3,5 mm', sa: '5 mm (in der NZ)',
      check: `Dein Laptop (${lap.label.split(' (')[0]}) passt hinein, Oberkante liegt waagerecht.`,
      mistake: { problem: 'Fach auf der Außenseite angeheftet.', avoid: 'Das Fach gehört auf die linke Seite des Rückenteils – also auf die Seite, auf der innen die Verstärkung liegt.' },
      scene: sc.done(40),
    });
  }
  if (bottle !== 'none') {
    const sc = S();
    const pb = { w: bs, h: 160 };
    sc.piece('bottle', 'rs', pb.w / 2, pb.h / 2);
    sc.stitch([pt(0, 12), pt(pb.w, 12)], true);
    sc.edgeLine([pt(pb.w / 2 - (pb.w - bd) / 2, pb.h - 30), pt(pb.w / 2 - (pb.w - bd) / 2, pb.h)]);
    sc.curveArrow(pt(pb.w / 2 - (pb.w - bd) / 2 - 10, pb.h + 24), pt(pb.w / 2 + (pb.w - bd) / 2, pb.h + 6), 0.4);
    sc.label(pt(pb.w / 2, -30), `Tunnel nähen, Gummi ${de((bd + 20) / 10)} cm einziehen`);
    out.push({
      id: 'bottle', title: bottle === 'two' ? 'Flaschentaschen aufnähen' : 'Flaschentasche aufnähen', tech: ['falten', 'aufgesetzte-tasche'],
      goal: 'Eine Außentasche, die Flaschen bis ca. 7,5 cm Durchmesser sicher hält.',
      action: 'Bügle die Oberkante 10 mm und dann 20 mm zur linken Seite um und steppe 18 mm unter der Kante ab (Tunnel). Ziehe das Gummi mit einer Sicherheitsnadel ein und nähe es an beiden Enden fest. Lege unten die [[Falte]] (Einfachknips auf Doppelknips), bügle Seiten und Boden 10 mm um und steppe die Tasche auf die Seitenmitte des Vorderteils (Markierung; bei einer Tasche die rechte Seite, vom Rücken aus gesehen).',
      stitch: 'Tunnel 3,5 mm · Aufsteppen 3 mm, oben dreifach verriegeln', sa: '10 mm',
      check: 'Die Tasche steht oben bauchig ab, unten liegt sie flach mit Falte.',
      mistake: { problem: 'Gummi beim Aufnähen mitgefangen und verdreht.', avoid: 'Gummi-Enden zuerst innerhalb der Nahtzugabe fixieren, dann erst die Tasche aufnähen.' },
      scene: sc.done(46), doctor: ['naht-reisst'],
    });
  }
  {
    const sc = S();
    sc.piece('back', 'rs', B / 2, Hb / 2);
    for (const x of [25, B - 25]) { sc.webbing([pt(x, Hb + 5), pt(x, Hb - 80)], 25, 'tab' + x); sc.hw(pt(x, Hb - 80), 'ladder', 0, 25); }
    sc.label(pt(B / 2, Hb + 40), 'Bodenschlaufen mit Leiterschnalle – Schnalle zeigt nach oben');
    out.push({
      id: 'tabs', title: 'Bodenschlaufen mit Leiterschnallen annähen', tech: ['schnallen', 'heften'],
      goal: 'Unten am Rücken sitzen die Schnallen für die Trägergurte.',
      action: 'Fädle je eine Bodenschlaufe durch eine [[Leiterschnalle]] und lege sie doppelt. Lege beide Schlaufen unten an den Ecken des Rückenteils auf die rechte Seite, 25 mm von der Seitenkante, offene Enden bündig mit der Unterkante, Schnalle zeigt nach oben. Nähe jede Schlaufe mit zwei Reihen (3 mm und 7 mm von der Kante) fest.',
      stitch: 'Geradstich 3 mm, zwei Reihen, jeweils hin und zurück', sa: '5 mm',
      check: 'Die Schlaufen halten schon jetzt kräftigem Zug stand; später fasst die Bodennaht sie ein drittes Mal.',
      mistake: { problem: 'Schlaufe zeigt nach unten und hängt am Ende im Boden.', avoid: 'Merksatz: Teile, die außen sein sollen, zeigen vor dem Zusammennähen nach innen (vom Rand weg).' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.piece('back', 'rs', B / 2, Hb / 2, { key: 'back' });
    sc.piece('front', 'ws', B / 2, Hb / 2 + 8, { key: 'front', alpha: 0.85, sx: B / M });
    sc.stitch([pt(-2, 0), pt(-2, Hb)]); sc.stitch([pt(B + 2, 0), pt(B + 2, Hb)]);
    sc.label(pt(B / 2, -50), 'Vorderteil rechts auf rechts: beide Seitennähte');
    out.push({
      id: 'sides', title: 'Seitennähte schließen', tech: ['rechts-auf-rechts'],
      goal: 'Aus Vorder- und Rückenteil wird ein Schlauch.',
      action: 'Lege die Seitenkanten von Vorderteil und Rückenteil [[rechts auf rechts]] aufeinander (Träger und Fach liegen innen dazwischen) und nähe beide Seitennähte von oben nach unten.',
      stitch: 'Geradstich 3 mm', sa: '10 mm',
      check: 'Oben und unten enden die Kanten bündig. Der Schlauch ist nicht verdreht.',
      mistake: { problem: 'Träger in der Seitennaht mitgefasst.', avoid: 'Träger zur Mitte rollen und mit Klammern fixieren, bevor du die Seiten nähst.' },
      scene: sc.done(46), doctor: ['stoff-schiebt'],
    });
  }
  {
    const sc = S();
    sc.rect(0, 0, 40, Hb * 0.6, 'outer', 'ws', { key: 'seam' });
    sc.shape([pt(14, 0), pt(30, 0), pt(30, Hb * 0.6), pt(14, Hb * 0.6)], 'webbing', 'rs', { key: 'bind' });
    sc.stitch([pt(26, 0), pt(26, Hb * 0.6)], true);
    sc.label(pt(60, Hb * 0.3), 'Band um die Nahtzugabe legen, knappkantig steppen', 'start');
    out.push({
      id: 'bind-sides', title: 'Seitennähte innen einfassen', tech: ['einfassen'],
      goal: 'Innen keine offene Schnittkante – nichts franst, nichts verhakt sich.',
      action: '[[Einfassen|Fasse]] beide Nahtzugaben jeder Seitennaht zusammen mit Einfassband ein: Band längs mittig falten, um die Kante legen, knappkantig durch alle Lagen steppen.',
      stitch: 'Geradstich 3 mm', sa: '–',
      check: 'Das Band umschließt die Kante auf beiden Seiten. Keine Fäden schauen heraus.',
      mistake: { problem: 'Unterseite des Bandes verfehlt.', avoid: 'Band vorher um die Kante bügeln oder mit Klammern alle 5 cm sichern.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.piece('front', 'rs', M / 2, Hb / 2, { key: 'front' });
    sc.webbing([pt(s1, 30), pt(s1, -60)], 25, 'rollM'); sc.hw(pt(s1, -70), 'buckle-m', -90, 25);
    sc.webbing([pt(M - s1, 30), pt(M - s1, -40)], 25, 'rollF'); sc.hw(pt(M - s1, -50), 'buckle-f', -90, 25);
    for (const x of [s1, M - s1]) sc.stitch([pt(x - 12, 2), pt(x + 12, 2), pt(x + 12, 28), pt(x - 12, 28), pt(x - 12, 2), pt(x + 12, 28), pt(x - 12, 28), pt(x + 12, 2)], true);
    sc.label(pt(M / 2, -100), 'Gurte innen auf den Saum, Schnallen über der Kante, Box-X');
    out.push({
      id: 'roll-straps', title: 'Rollverschluss-Gurte annähen', tech: ['schnallen', 'heften'],
      goal: 'Oben an beiden Seiten hängt je eine Schnallenhälfte.',
      action: 'Fädle Stecker und Buchse auf ihre Gurte. Lege jeden Gurt mit 3 cm Länge innen auf den Saum an den Seitenmitten (Knipse); die Schnalle steht oben über die Kante hinaus. Nähe jeden Gurt mit einer [[Box-X-Naht]] durch Saum und Gurt fest.',
      stitch: 'Geradstich 3 mm, Box-X', sa: '–',
      check: 'Beide Gurte stehen senkrecht über den Seitenmitten, die Schnallen zeigen nach oben.',
      mistake: { problem: 'Gurt sitzt außermittig – Rolle wird schief.', avoid: 'Seitenmitte am Rucksack nachmessen, nicht schätzen.' },
      scene: sc.done(50),
    });
  }
  {
    const sc = S();
    sc.piece('front', 'ws', M / 2, Hb / 2, { flip: true, key: 'front' });
    sc.fold(pt(0, 0), pt(M, 0));
    sc.stitch([pt(0, 17), pt(M, 17)], true);
    sc.curveArrow(pt(M * 0.4, -55), pt(M * 0.4, 12), -0.5, true);
    sc.label(pt(M / 2, -70), 'Oberkante 2 × 20 mm zur linken Seite einschlagen, absteppen');
    out.push({
      id: 'top-hem', title: 'Rollkante säumen', tech: ['saum', 'absteppen', 'gurtband'],
      goal: 'Eine feste Kante, um die sich der Rucksack sauber einrollen lässt.',
      action: 'Bügle die Oberkante rundum 20 mm und noch einmal 20 mm zur linken Seite um (Synthetik-Stufe, Tuch dazwischen) und steppe 17 mm unter der Kante ab.',
      stitch: 'Geradstich 3,5 mm', sa: '2 × 20 mm',
      check: 'Der Saum ist rundum gleich breit, die Seitennähte liegen flach darin.',
      mistake: { problem: 'Saum wellt sich an den Seitennähten.', avoid: 'Eingefasste Seitennähte im Saum nach hinten legen und dort besonders langsam nähen.' },
      scene: sc.done(50), doctor: ['naht-wellt'],
    });
  }
  {
    const sc = S();
    sc.piece('base', 'rs', W / 2, D / 2);
    sc.label(pt(W / 2, -30), 'Knipse: Seitennähte, Seitenmitten, Mitte vorn/hinten');
    out.push({
      id: 'base-prep', title: 'Boden vorbereiten', tech: ['knipsen', 'boden-einsetzen'],
      goal: 'Du siehst genau, welcher Punkt des Bodens auf welche Stelle des Mantels gehört.',
      action: 'Der [[Mantel]] ist der Schlauch aus Vorder- und Rückenteil. Prüfe die Knipse am Boden: zwei für die Seitennähte (in den hinteren Rundungen), je einer für Seitenmitte links und rechts, vordere und hintere Mitte. Setze an der Unterkante des Mantels dieselben Knipse, falls sie fehlen.',
      check: 'Am Mantel liegen die Seitennähte genau gegenüber den Rundungs-Knipsen des Bodens.',
      mistake: { problem: 'Boden um 180° verdreht eingesetzt.', avoid: 'Die Seite mit „hinten“ gehört an das Rückenteil mit den Trägern.' },
      scene: sc.done(40), doctor: ['boden-schief'],
    });
  }
  {
    const sc = S();
    sc.piece('base', 'rs', W / 2, D / 2, { key: 'base' });
    const outline = [...baseEdges(W, D, r).back, ...baseEdges(W, D, r).front];
    sc.stitch(outline.map((q) => q).concat([outline[0]]));
    sc.label(pt(W / 2, D + 40), 'Mantel links außen, Boden rechts auf rechts, rundum nähen');
    for (const c of [pt(0, 0), pt(W, 0), pt(W, D), pt(0, D)]) sc.cut([pt(c.x + (c.x ? -8 : 8), c.y + (c.y ? -8 : 8)), pt(c.x + (c.x ? -16 : 16), c.y + (c.y ? -16 : 16))]);
    out.push({
      id: 'base-sew', title: 'Boden einsetzen', tech: ['boden-einsetzen', 'knipsen'],
      goal: 'Der Rucksack hat einen stabilen, flachen Boden.',
      action: 'Rolle Träger und Gurte zur Mitte und klammere sie fest – nichts darf an der Unterkante liegen. Schneide die Nahtzugabe des Mantels an den Rundungen alle 1 cm bis 2 mm vor die Nählinie ein. Wende den Mantel auf links und stecke den Boden [[rechts auf rechts]] ein: zuerst die Knipse, dann dazwischen. Nähe so, dass der Mantel oben und der Boden unten auf der Maschine liegt; über den Bodenschlaufen dreimal hin und zurück.',
      stitch: 'Geradstich 3 mm, an den Rundungen langsam', sa: '10 mm',
      check: 'Keine Falten an den Rundungen, die Bodenschlaufen sind in der Naht gefasst.',
      mistake: { problem: 'Falten in den Rundungen.', avoid: 'Mantel ausreichend einknipsen und in der Kurve alle 2–3 Stiche Nadel unten, Füßchen hoch, nachrichten.' },
      scene: sc.done(46), doctor: ['stoff-schiebt', 'zu-dick'],
    });
  }
  {
    const sc = S();
    sc.piece('base', 'ws', W / 2, D / 2, { flip: true, sa: true, key: 'base' });
    const o = [...baseEdges(W, D, r).back, ...baseEdges(W, D, r).front];
    sc.stitch(o.concat([o[0]]), true);
    sc.label(pt(W / 2, D + 40), 'Bodennaht rundum einfassen');
    out.push({
      id: 'bind-base', title: 'Bodennaht einfassen', tech: ['einfassen'],
      goal: 'Auch die Bodennaht ist innen sauber verarbeitet.',
      action: 'Fasse die Nahtzugaben der Bodennaht rundum mit Einfassband ein. Beginne an einer Seitennaht, schlage am Ende das Band 1 cm ein und überlappe den Anfang.',
      stitch: 'Geradstich 3 mm', sa: '–',
      check: 'Das Band liegt rundum glatt, auch in den Rundungen.',
      mistake: { problem: 'Band wirft in den Rundungen Falten.', avoid: 'In der Kurve das Band leicht dehnen und langsam nähen.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.rect(0, 0, W, d.H, 'outer', 'rs', { key: 'final' });
    sc.rect(0, -60, W, 60, 'outer', 'rs', { key: 'roll' });
    sc.hw(pt(W / 2, -70), 'buckle-m', 0, 25); sc.hw(pt(W / 2 + 30, -70), 'buckle-f', 0, 25);
    sc.label(pt(W / 2, d.H + 40), 'Wenden, 3× einrollen, Schnalle schließen, Träger einfädeln');
    out.push({
      id: 'finish', title: 'Wenden, Gurte einfädeln, testen', tech: ['wenden', 'schnallen'],
      goal: 'Der Rucksack ist fertig und einsatzbereit.',
      action: 'Wende den Rucksack auf rechts und forme den Boden aus. Führe jeden Trägergurt von unten durch den ersten Schlitz der Leiterschnalle, über den Mittelsteg und zurück durch den zweiten Schlitz. Schlage das Gurtende 2 cm um und steppe es fest (Stopper). Rolle die Oberkante mindestens dreimal ein und schließe die Steckschnalle über dem Rucksack.',
      check: 'Mit 5 kg Inhalt kräftig am Griff und an den Trägern ziehen: nichts gibt nach.',
      mistake: { problem: 'Trägergurt rutscht durch die Leiterschnalle.', avoid: 'Gurt so einfädeln, dass er über den Mittelsteg zurückläuft; das Gurtende 2 cm umschlagen und vernähen (Stopper).' },
      scene: sc.done(50),
    });
  }
  const order = ['cut', 'strap-sew', 'strap-fill', 'straps-attach', 'laptop', 'bottle', 'tabs', 'sides', 'bind-sides', 'top-hem', 'roll-straps', 'base-prep', 'base-sew', 'bind-base', 'finish'];
  return out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

function mockup(p: Params): string {
  const d = packDims(p);
  const { W, D, H } = d;
  const col = str(p, 'color'), con = str(p, 'contrast'), thr = threadOf(p, col), hw = hwColor(str(p, 'hardware'));
  const id = 'rt' + Math.random().toString(36).slice(2, 6);
  const dx = D * 0.55, dy = -D * 0.38;
  const ox = 60, oy = 140;
  const rollH = 70;
  const F = (x: number, y: number) => pt(ox + x, oy + y);
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  const front = [F(0, 0), F(W, 0), F(W, H), F(0, H)];
  const side = [F(W, 0), F(W + dx, dy), F(W + dx, H + dy), F(W, H)];
  const vw = W + dx + 2 * ox + 380, vh = oy + H + 80;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(vw)} ${f1(vh)}" class="mockup" role="img" aria-label="Rolltop-Rucksack, vorn und Rücken"><defs>${weaveDefs(id + 'a', col)}${weaveDefs(id + 'c', con)}<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></linearGradient></defs>`;
  s += `<polygon points="${pp(side)}" fill="${shade(col, -0.28)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  s += `<polygon points="${pp(front)}" fill="url(#${id}a)" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  // Bodenkante (Kontrast)
  s += `<polygon points="${pp([F(0, H - 8), F(W, H - 8), F(W, H), F(0, H)])}" fill="${con}"/><polygon points="${pp([F(W, H - 8), F(W + dx, H - 8 + dy), F(W + dx, H + dy), F(W, H)])}" fill="${shade(con, -0.3)}"/>`;
  // Rolle
  const rt = [F(-6, 0), F(W + 6, 0), F(W + 6, -rollH), F(-6, -rollH)];
  s += `<polygon points="${pp([F(W + 6, -rollH), F(W + dx + 6, -rollH + dy), F(W + dx + 6, dy), F(W + 6, 0)])}" fill="${shade(col, -0.35)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  s += `<polygon points="${pp(rt)}" fill="url(#${id}a)" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  for (let k = 1; k < 3; k++) s += `<line x1="${f1(ox - 6)}" y1="${f1(oy - (rollH * k) / 3)}" x2="${f1(ox + W + 6)}" y2="${f1(oy - (rollH * k) / 3)}" stroke="${shade(col, -0.45)}" stroke-width="2"/>`;
  s += `<polygon points="${pp([F(-6, -rollH), F(W + 6, -rollH), F(W + dx + 6, -rollH + dy), F(dx - 6, -rollH + dy)])}" fill="${shade(col, 0.15)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  // Verschlussgurt über die Rolle
  const cx = ox + W + dx / 2 + 3;
  s += `<path d="M${f1(cx)} ${f1(oy + dy / 2 + 40)}V${f1(oy - rollH + dy / 2)}" stroke="#1F2022" stroke-width="16"/>`;
  s += `<rect x="${f1(cx - 14)}" y="${f1(oy - rollH + dy / 2 - 30)}" width="28" height="34" rx="4" fill="${hw.base}" stroke="#000"/><rect x="${f1(cx - 8)}" y="${f1(oy - rollH + dy / 2 - 22)}" width="16" height="8" fill="${hw.hi}" opacity=".6"/>`;
  s += `<path d="M${f1(ox - 6)} ${f1(oy - rollH / 2)}c-22 0 -24 -60 6 -78" fill="none" stroke="#1F2022" stroke-width="14"/>`;
  // Steppnähte
  s += `<polyline points="${pp([F(4, 4), F(4, H - 12), F(W - 4, H - 12), F(W - 4, 4)])}" fill="none" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  if (str(p, 'bottle') !== 'none') {
    const bx = W + dx * 0.25;
    s += `<polygon points="${pp([F(bx, H * 0.55 + dy * 0.3), F(bx + dx * 0.5, H * 0.55 + dy * 0.7), F(bx + dx * 0.5, H - 10 + dy * 0.7), F(bx, H - 10 + dy * 0.3)])}" fill="${shade(col, -0.15)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  }
  // Rückenansicht
  const bx0 = ox + W + dx + 90, bw = 260, bh = H * (260 / W);
  s += `<g transform="translate(${f1(bx0)} ${f1(oy)})"><rect width="${bw}" height="${f1(bh)}" fill="url(#${id}a)" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  s += `<rect y="${-rollH * 0.8}" width="${bw}" height="${rollH * 0.8}" fill="${shade(col, -0.1)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  s += `<path d="M${bw / 2 - 40} 18 C${bw / 2 - 70} ${f1(bh * 0.4)} ${bw / 2 - 100} ${f1(bh * 0.6)} ${bw / 2 - 95} ${f1(bh * 0.8)}" stroke="${con}" stroke-width="40" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${bw / 2 + 40} 18 C${bw / 2 + 70} ${f1(bh * 0.4)} ${bw / 2 + 100} ${f1(bh * 0.6)} ${bw / 2 + 95} ${f1(bh * 0.8)}" stroke="${con}" stroke-width="40" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${bw / 2 - 95} ${f1(bh * 0.8)}L18 ${f1(bh - 6)}M${bw / 2 + 95} ${f1(bh * 0.8)}L${bw - 18} ${f1(bh - 6)}" stroke="#1F2022" stroke-width="10"/>`;
  s += `<rect x="${bw / 2 - 22}" y="4" width="44" height="12" fill="#1F2022"/>`;
  for (const x of [8, bw - 28]) s += `<rect x="${x}" y="${f1(bh - 16)}" width="20" height="10" fill="none" stroke="${hw.base}" stroke-width="3"/>`;
  s += `</g>`;
  s += `<text x="${f1(vw / 2)}" y="${f1(vh - 18)}" text-anchor="middle" font-size="22" font-family="Archivo Narrow, sans-serif" fill="#555">ca. ${de(d.vol, 0)} Liter · ${de(W / 10)} × ${de(D / 10)} × ${de(H / 10)} cm (+ Rolle)</text>`;
  return s + '</svg>';
}

export const rolltop: PatternDef = {
  id: 'rolltop', nr: '04', title: 'Rolltop-Rucksack', subtitle: 'Robuster Tagesrucksack mit Rollverschluss, gepolsterten Trägern, optional Laptopfach und Flaschentaschen.',
  category: 'Ausrüstung', level: 3, levelLabel: 'Fortgeschritten', hours: '10–14 h',
  intro: 'Das Gesellenstück: Lastnähte mit Box-X, Gurtband und Schnallen, ein runder Boden, eingefasste Innennähte. Größe und Fächer ergeben sich aus Laptop, Flasche und Wunschvolumen.',
  techniques: ['zuschnitt', 'gurtband', 'polster', 'box-x', 'schnallen', 'heften', 'falten', 'einfassen', 'saum', 'boden-einsetzen', 'knipsen', 'wenden'],
  params: [
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 240, max: 400, unit: 'cm', step: 0.5 },
    { key: 'D', label: 'Tiefe', group: 'dims', type: 'number', min: 100, max: 220, unit: 'cm', step: 0.5 },
    { key: 'H', label: 'Höhe (ohne Rolle)', group: 'dims', type: 'number', min: 300, max: 560, unit: 'cm', step: 0.5 },
    { key: 'roll', label: 'Rollhöhe', group: 'dims', type: 'number', min: 150, max: 300, unit: 'cm', step: 0.5, help: 'Wird mindestens dreimal eingerollt.' },
    { key: 'laptop', label: 'Laptopfach', group: 'variant', type: 'select', options: Object.entries(LAPTOPS).map(([k, v]) => ({ value: k, label: v.label })) },
    { key: 'bottle', label: 'Flaschentaschen', group: 'variant', type: 'select', options: [{ value: 'none', label: 'keine' }, { value: 'one', label: 'eine (rechts)' }, { value: 'two', label: 'zwei' }] },
    ...lookParams({ contrast: 'Boden & Träger', hardware: true }),
  ],
  defaults: { W: 300, D: 140, H: 440, roll: 220, laptop: '14', bottle: 'one', color: '#1F2022', contrast: '#8C3A23', thread: 'tone', hardware: 'black' },
  build, mockup,
  needs: {
    intro: 'Wähle Laptop und Wunschvolumen. Nahtwerk setzt die Breite so, dass der Laptop flach ins Rückenfach passt, und rechnet Tiefe und Höhe für das Volumen.',
    fields: [
      { key: 'laptop', label: 'Laptop', type: 'select', options: Object.entries(LAPTOPS).map(([k, v]) => ({ value: k, label: v.label })) },
      { key: 'volume', label: 'Wunschvolumen (gerollt)', type: 'number', unit: 'l', help: 'Typisch: 15–20 l Stadt, 22–28 l Tagestour.' },
      { key: 'bottle', label: 'Flaschentaschen', type: 'select', options: [{ value: 'none', label: 'keine' }, { value: 'one', label: 'eine' }, { value: 'two', label: 'zwei' }] },
    ],
    defaults: { laptop: '14', volume: 22, bottle: 'one' },
    apply(input, p) {
      const lap = LAPTOPS[String(input.laptop)] ?? LAPTOPS.none;
      const V = Math.max(10, Math.min(40, Number(input.volume) || 20)) * 1e6;
      const r = R_CORNER, r5 = (v: number) => Math.round(v / 5) * 5;
      // Rückenteilbreite B = W − 2r + πr/2 ≥ Laptop + Dicke + 25 mm
      const Wmin = lap.w ? lap.w + lap.t + 12 + 2 * r - (Math.PI * r) / 2 : 260;
      let W = Math.max(Wmin, 270);
      let D = Math.max(120, Math.min(200, W * 0.45));
      let H = V / (W * D - (4 - Math.PI) * r * r);
      if (H > 520) { D = Math.min(220, V / (520 * W)); H = V / (W * D - (4 - Math.PI) * r * r); }
      if (H < 300) H = 300;
      W = Math.ceil(W / 5) * 5; D = r5(D); H = r5(H);
      const params = { ...p, W, D, H, laptop: String(input.laptop), bottle: String(input.bottle) };
      const dd = packDims(params);
      return {
        params,
        explain: [
          lap.w ? `Laptop ${lap.label.split(' (')[0]}: ${de(lap.w / 10)} cm + Dicke + 1,2 cm Luft → Rückenteil ${de(dd.B / 10)} cm → Breite ${de(W / 10)} cm.` : `Kein Laptop → Breite ${de(W / 10)} cm.`,
          `Tiefe ≈ 45 % der Breite: ${de(D / 10)} cm.`,
          `Höhe für ${de(V / 1e6, 0)} l: ${de(H / 10)} cm (Ergebnis ${de(dd.vol, 1)} l, gerundet auf 5 mm).`,
          ...(dd.vol > (V / 1e6) * 1.15 ? [`Hinweis: Mindestmaße (Laptop, Höhe mind. 30 cm) ergeben mehr Volumen als gewünscht.`] : []),
        ],
      };
    },
  },
};

// Standardmaße = Ergebnis des Bedarfsrechners mit seinen Standardeingaben (eine Quelle)
rolltop.defaults = { ...rolltop.defaults, ...rolltop.needs!.apply(rolltop.needs!.defaults, rolltop.defaults).params };
