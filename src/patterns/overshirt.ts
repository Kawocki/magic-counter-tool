// Muster 03 – Overshirt / Hemdjacke im Workwear-Stil (Bekleidung)
// Kastige Form mit überschnittener Schulter, Rückenpasse, einteiligem Kragen,
// angeschnittenem Beleg, Bündchen-Manschette ohne Schlitz, aufgesetzten Brusttaschen.
//
// Koordinaten: x = Abstand von der vorderen/hinteren Mitte, y = Abstand unter der Höhe des
// Halspunkts (HPS). Vorderteil, Passe und Rückenteil liegen im selben System –
// Schulter- und Passennähte decken sich dadurch exakt.
import { P, pt, cubic, polyLen, rotate, sub, norm, add, mul, dedupe } from '../core/geom';
import { Piece, rectEdges, sa4, reflect } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { num, str } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, weaveDefs, shade, hwColor, f1, de } from './common';
import { SIZES, bodyFor, SIZE_SOURCE } from './sizes';

const SA = 10, HEM = 25, CUFF_H = 60, EXT = 20, FACING = 70, CAP_EASE = 8;
const FITS: Record<string, { ease: number; drop: number; label: string }> = {
  slim: { ease: 140, drop: 30, label: 'körpernah' },
  regular: { ease: 200, drop: 45, label: 'regulär' },
  loose: { ease: 260, drop: 60, label: 'weit' },
};

function findY(pts: P[], y: number): { i: number; p: P } {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) { const t = (y - a.y) / (b.y - a.y); return { i, p: pt(a.x + (b.x - a.x) * t, y) }; }
  }
  return { i: pts.length - 1, p: pts[pts.length - 1] };
}

export function draftShirt(p: Params) {
  const C = num(p, 'chest'), N = num(p, 'neck'), SW = num(p, 'shoulder'), AL = num(p, 'arm'), WR = num(p, 'wrist'), HT = num(p, 'height');
  const fit = FITS[str(p, 'fit')] ?? FITS.regular;
  const Cw = (C + fit.ease) / 4;
  const nw = N / 6 + 10, bnd = 20, fnd = N / 6 + 25;
  const ang = (13 * Math.PI) / 180;
  const SPx = SW / 2 + fit.drop;
  const SP = pt(SPx, (SPx - nw) * Math.tan(ang));
  const HPS = pt(nw, 0);
  const AD = C / 8 + 120 + fit.ease / 8;
  const UA = pt(Cw, AD);
  const GL = Math.round(0.425 * HT + num(p, 'lenAdd'));
  // Armloch: senkrecht zur Schulter am Schulterpunkt, waagerecht an der Seitennaht
  const u = norm(sub(SP, HPS));
  const down = pt(-u.y, u.x);
  const arm = cubic(SP, add(SP, mul(down, (AD - SP.y) * 0.5)), pt(UA.x - (UA.x - SP.x) * 0.9 - 25, UA.y), UA, 48);
  const Ah = polyLen(arm);
  // Halsausschnitte
  const neckB = cubic(pt(0, bnd), pt(nw * 0.55, bnd), pt(nw * 0.92, bnd * 0.6), HPS, 20); // HM → HPS
  const neckF = cubic(pt(0, fnd), pt(nw * 0.6, fnd), pt(nw, fnd * 0.45), HPS, 24); // VM → HPS
  // Passe
  const Yy = Math.round(0.36 * AD);
  const cut = findY(arm, Yy);
  const armYoke = [...arm.slice(0, cut.i), cut.p];
  const armBack = [cut.p, ...arm.slice(cut.i)];
  // Ärmel
  const capH = Math.round(AD * 0.36);
  const capOf = (bw: number) => cubic(pt(0, 0), pt(bw * 0.42, 0), pt(bw * 0.7, capH), pt(bw, capH), 40);
  let lo = 80, hi = 400;
  for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (polyLen(capOf(m)) < Ah + CAP_EASE / 2) lo = m; else hi = m; }
  const bw = (lo + hi) / 2;
  const capF = capOf(bw); // Mitte → vorn (x > 0)
  const cuffLen = Math.round(Math.max(WR + 90, 265));
  const SLb = Math.round(AL - fit.drop + 20 + num(p, 'sleeveAdd') - CUFF_H);
  const hw = cuffLen / 2;
  // Kragen: Ansatzlänge = halber Halsausschnitt (hinten + vorn + Übertritt)
  const neckHalf = polyLen(neckB) + polyLen(neckF) + EXT;
  const colH = 80, colRise = 10;
  const colNeck = (x: number) => cubic(pt(x, colH - colRise), pt(x * 0.6, colH - colRise * 0.3), pt(x * 0.3, colH), pt(0, colH), 24);
  let a = neckHalf * 0.9, b = neckHalf * 1.1;
  for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (polyLen(colNeck(m)) < neckHalf) a = m; else b = m; }
  const colX = (a + b) / 2;
  // Taschen
  const pw = Math.round(Math.min(150, Math.max(115, C * 0.13)));
  const ph = Math.round(pw * 1.15);
  const pTop = Math.round(AD - 55), pX = Math.round(Math.max(45, nw * 0.35));
  // Knöpfe
  const b0 = fnd + 15, bEnd = GL - 110;
  const nB = Math.max(5, Math.round((bEnd - b0) / 95) + 1);
  const buttons = Array.from({ length: nB }, (_, i) => b0 + ((bEnd - b0) * i) / (nB - 1));
  return { C, N, SW, AL, WR, HT, fit, Cw, nw, bnd, fnd, SP, HPS, AD, UA, GL, arm, Ah, neckB, neckF, Yy, armYoke, armBack, capH, bw, capF, cuffLen, SLb, hw, neckHalf, colX, colH, colRise, colNeck, pw, ph, pTop, pX, buttons };
}

function build(p: Params): Draft {
  const d = draftShirt(p);
  const { Cw, nw, fnd, SP, HPS, AD, UA, GL, arm, neckB, neckF, Yy, armYoke, armBack, capH, bw, capF, SLb, hw, colX, colH, colRise, pw, ph, pTop, pX, buttons } = d;
  const pockets = str(p, 'pockets');
  const fold = (x: number) => -EXT - (x + EXT); // Spiegelung an der Vorderkante x = −EXT
  // --- Vorderteil ---
  const neckFpts = neckF; // VM → HPS
  const xMir = FACING - EXT; // Teil des Vorderteils, das gespiegelt den Beleg bildet: x ∈ [−EXT, xMir]
  const nfPart = neckFpts.filter((q) => q.x <= xMir);
  const endP = findXOn(neckFpts, xMir);
  const facingNeck = [...[endP, ...nfPart.slice().reverse()].map((q) => pt(fold(q.x), q.y)), pt(fold(0), fnd), pt(-EXT, fnd)];
  const facingNeckClean = dedupe(facingNeck.sort((a1, a2) => a1.x - a2.x));
  const front: Piece = {
    id: 'front', name: 'Vorderteil', material: 'outer', count: 2, mirror: true,
    edges: [
      { id: 'facingNeck', pts: facingNeckClean, sa: SA, name: 'Beleg Halsausschnitt' },
      { id: 'neck', pts: [pt(-EXT, fnd), ...neckFpts], sa: SA, name: 'Halsausschnitt' },
      { id: 'shoulder', pts: [HPS, SP], sa: SA, name: 'Schulternaht' },
      { id: 'armhole', pts: arm, sa: SA, name: 'Armloch' },
      { id: 'side', pts: [UA, pt(Cw, GL)], sa: SA, name: 'Seitennaht' },
      { id: 'hem', pts: [pt(Cw, GL), pt(-EXT, GL)], sa: HEM, name: 'Saum' },
      { id: 'facingHem', pts: [pt(-EXT, GL), pt(fold(xMir), GL)], sa: HEM, name: 'Beleg Saum' },
      { id: 'facingEdge', pts: [pt(fold(xMir), GL), facingNeckClean[0]], sa: SA, name: 'Belegkante' },
    ],
    notches: [
      { edge: 'armhole', at: Ah(arm) * 0.6 }, // Vorderer Ärmelknips: 40 % vom Unterarm
      { edge: 'neck', at: EXT },
    ],
    grain: [pt(Cw * 0.55, AD + 40), pt(Cw * 0.55, GL - 80)],
    marks: [
      { kind: 'fold', pts: [pt(-EXT, fnd), pt(-EXT, GL)], label: 'Vorderkante – Beleg nach innen' },
      { kind: 'line', pts: [pt(0, fnd + 6), pt(0, GL - 6)], label: 'vordere Mitte' },
      ...buttons.map((y) => ({ kind: 'buttonhole' as const, pts: [pt(0, y - 11), pt(0, y + 11)] })),
      ...(pockets !== 'none' ? [
        { kind: 'line' as const, pts: [pt(pX, pTop), pt(pX + pw, pTop)], label: 'Taschenoberkante' },
        { kind: 'point' as const, pts: [pt(pX, pTop)] }, { kind: 'point' as const, pts: [pt(pX + pw, pTop)] },
        { kind: 'point' as const, pts: [pt(pX, pTop + ph)] }, { kind: 'point' as const, pts: [pt(pX + pw, pTop + ph)] },
        ...(pockets === 'flap' ? [{ kind: 'line' as const, pts: [pt(pX - 2, pTop - 15), pt(pX + pw + 2, pTop - 15)], label: 'Pattenansatz' }] : []),
      ] : []),
    ],
    labelAt: pt(Cw * 0.55, (AD + GL) / 2 + 20),
    note: 'Der Beleg ist angeschnitten: Das Vorderteil ist an der vorderen Kante 9 cm breiter (2 cm Übertritt + 7 cm Beleg). Dieser Streifen wird an der Linie „Vorderkante“ nach innen geklappt. Knopflöcher nur links (getragen).',
  };
  // --- Passe ---
  const yoke: Piece = {
    id: 'yoke', name: 'Rückenpasse', material: 'outer', count: 1,
    edges: [
      { id: 'neck', pts: neckB, sa: SA, name: 'Halsausschnitt hinten' },
      { id: 'shoulder', pts: [HPS, SP], sa: SA, name: 'Schulternaht' },
      { id: 'armhole', pts: armYoke, sa: SA, name: 'Armloch (Passe)' },
      { id: 'seam', pts: [armYoke[armYoke.length - 1], pt(0, Yy)], sa: SA, name: 'Passennaht' },
      { id: 'cb', pts: [pt(0, Yy), pt(0, d.bnd)], sa: 0, fold: true, name: 'Hintere Mitte (Bruch)' },
    ],
    notches: [{ edge: 'seam', at: 0, fromEnd: true }],
    grain: [pt(nw * 0.6, Yy * 0.55), pt(nw * 0.6 + 60, Yy * 0.55)],
    marks: [], labelAt: pt(Cw * 0.5, Yy * 0.62),
  };
  // Fadenlauf der Passe quer (Workwear-typisch wäre längs; hier längs zur hinteren Mitte)
  yoke.grain = [pt(Cw * 0.35, d.bnd + 15), pt(Cw * 0.35, Yy - 12)];
  // --- Rückenteil ---
  const back: Piece = {
    id: 'back', name: 'Rückenteil', material: 'outer', count: 1,
    edges: [
      { id: 'seam', pts: [pt(0, Yy), armBack[0]], sa: SA, name: 'Passennaht' },
      { id: 'armhole', pts: armBack, sa: SA, name: 'Armloch (Rücken)' },
      { id: 'side', pts: [UA, pt(Cw, GL)], sa: SA, name: 'Seitennaht' },
      { id: 'hem', pts: [pt(Cw, GL), pt(0, GL)], sa: HEM, name: 'Saum' },
      { id: 'cb', pts: [pt(0, GL), pt(0, Yy)], sa: 0, fold: true, name: 'Hintere Mitte (Bruch)' },
    ],
    notches: [{ edge: 'armhole', at: Ah(arm) * 0.6 - polyLen(armYoke), double: true }],
    grain: [pt(Cw * 0.5, AD), pt(Cw * 0.5, GL - 100)],
    marks: [], labelAt: pt(Cw * 0.5, (Yy + GL) / 2),
  };
  // --- Ärmel (symmetrisch; vorne einfacher, hinten doppelter Knips) ---
  const capB = capF.map((q) => pt(-q.x, q.y)).reverse(); // hinten unten → Mitte
  const LcapF = polyLen(capF);
  const sleeve: Piece = {
    id: 'sleeve', name: 'Ärmel', material: 'outer', count: 2, mirror: true,
    edges: [
      { id: 'capB', pts: capB, sa: SA, name: 'Ärmelkugel hinten' },
      { id: 'capF', pts: capF, sa: SA, name: 'Ärmelkugel vorn' },
      { id: 'seamF', pts: [pt(bw, capH), pt(hw, capH + SLb)], sa: SA, name: 'Unterarmnaht' },
      { id: 'hem', pts: [pt(hw, capH + SLb), pt(-hw, capH + SLb)], sa: SA, name: 'Ärmelsaum (an Manschette)' },
      { id: 'seamB', pts: [pt(-hw, capH + SLb), pt(-bw, capH)], sa: SA, name: 'Unterarmnaht' },
    ],
    notches: [
      { edge: 'capF', at: 0 },
      { edge: 'capF', at: LcapF * 0.6 },
      { edge: 'capB', at: LcapF * 0.6, fromEnd: true, double: true },
    ],
    grain: [pt(0, capH + 30), pt(0, capH + SLb - 60)],
    marks: [{ kind: 'text', pts: [pt(bw * 0.55, capH + 30)], label: 'vorn', size: 4 }, { kind: 'text', pts: [pt(-bw * 0.55, capH + 30)], label: 'hinten', size: 4 }],
    labelAt: pt(0, capH + SLb * 0.45),
  };
  // --- Manschette ---
  const cuff: Piece = {
    id: 'cuff', name: 'Manschette', material: 'outer', count: 2,
    edges: rectEdges(d.cuffLen, 2 * CUFF_H, sa4(SA)).map((e) => ({ ...e, name: { top: 'Ansatz an Ärmel', right: 'Schmalseite', bottom: 'Innenkante', left: 'Schmalseite' }[e.id] })),
    notches: [{ edge: 'top', at: d.cuffLen / 2 }],
    grain: [pt(25, 25), pt(25, 2 * CUFF_H - 25)],
    marks: [{ kind: 'fold', pts: [pt(0, CUFF_H), pt(d.cuffLen, CUFF_H)], label: 'Faltlinie' }],
    labelAt: pt(d.cuffLen * 0.55, CUFF_H * 0.6),
  };
  // --- Kragen (Ober- und Unterkragen, im Bruch) ---
  const colNeckPts = d.colNeck(colX); // vorn → HM
  const tipX = colX + 22, tipY = -4;
  const collar: Piece = {
    id: 'collar', name: 'Kragen', material: 'outer', count: 2,
    edges: [
      { id: 'outer', pts: [pt(0, 0), pt(tipX * 0.6, 0), pt(tipX, tipY)], sa: SA, name: 'Kragenkante' },
      { id: 'end', pts: [pt(tipX, tipY), pt(colX, colH - colRise)], sa: SA, name: 'Kragenspitze' },
      { id: 'neck', pts: colNeckPts, sa: SA, name: 'Kragenansatz' },
      { id: 'cb', pts: [pt(0, colH), pt(0, 0)], sa: 0, fold: true, name: 'Hintere Mitte (Bruch)' },
    ],
    notches: [{ edge: 'neck', at: polyLen(neckB), fromEnd: true }, { edge: 'neck', at: EXT }],
    grain: [pt(18, 14), pt(18, colH - 14)],
    marks: [], labelAt: pt(colX * 0.55, colH * 0.42),
    note: 'Einmal als Oberkragen (mit Einlage), einmal als Unterkragen.',
  };
  // --- Schrägstreifen für den hinteren Halsausschnitt (45° gedreht → Fadenlauf bleibt senkrecht) ---
  const biasL = Math.round(2 * polyLen(neckB) + 2 * 30 + 20), biasW = 40;
  const r45 = (q: P) => rotate(q, -Math.PI / 4);
  const bias: Piece = {
    id: 'bias', name: 'Schrägstreifen', material: 'outer', count: 1,
    edges: rectEdges(biasL, biasW, sa4(5)).map((e) => ({ ...e, pts: e.pts.map(r45), name: { top: 'Längskante', bottom: 'Längskante', left: 'Ende', right: 'Ende' }[e.id] })),
    notches: [{ edge: 'top', at: biasL / 2 }],
    grain: [r45(pt(biasL * 0.35, biasW / 2)).x < 0 ? pt(0, 0) : pt(biasL * 0.2, -biasL * 0.2), pt(biasL * 0.2, -biasL * 0.2 + 90)],
    marks: [], labelAt: r45(pt(biasL / 2, -26)),
    note: 'Schräg zum Fadenlauf (45°) – dadurch legt er sich um die Rundung.',
  };
  bias.grain = [r45(pt(biasL * 0.3, -18)), add(r45(pt(biasL * 0.3, -18)), pt(0, 80))];
  // --- Einlagen ---
  const ifCollar: Piece = { ...collar, id: 'if-collar', name: 'Einlage Oberkragen', material: 'interfacing', count: 1, notches: [], note: undefined };
  const ifCuff: Piece = { id: 'if-cuff', name: 'Einlage Manschette', material: 'interfacing', count: 2, edges: rectEdges(d.cuffLen, CUFF_H, { top: SA, right: SA, bottom: 2, left: SA }), notches: [], marks: [], grain: [pt(25, 15), pt(25, CUFF_H - 15)], note: 'Nur auf die äußere Hälfte bis zur Faltlinie.' };
  const ifFacing: Piece = {
    id: 'if-facing', name: 'Einlage Beleg', material: 'interfacing', count: 2, mirror: true,
    edges: [
      { id: 'top', pts: [...facingNeckClean, pt(0, fnd)].filter((q, i, arr) => i === 0 || q.x > arr[i - 1].x), sa: SA },
      { id: 'right', pts: [pt(0, fnd), pt(0, GL)], sa: 2 },
      { id: 'bottom', pts: [pt(0, GL), pt(fold(xMir), GL)], sa: HEM },
      { id: 'left', pts: [pt(fold(xMir), GL), facingNeckClean[0]], sa: SA },
    ],
    notches: [], marks: [{ kind: 'fold', pts: [pt(-EXT, fnd), pt(-EXT, GL)] }], grain: [pt(-45, fnd + 60), pt(-45, fnd + 200)],
    labelAt: pt(-45, (fnd + GL) / 2), note: 'Auf Beleg und Übertritt (bis vordere Mitte).',
  };
  const pieces: Piece[] = [front, yoke, back, sleeve, cuff, collar, bias];
  if (pockets !== 'none') {
    const ch = 14;
    pieces.push({
      id: 'pocket', name: 'Brusttasche', material: 'outer', count: 2,
      edges: [
        { id: 'top', pts: [pt(0, 0), pt(pw, 0)], sa: 30, name: 'Taschenbeutel oben (Saum)' },
        { id: 'right', pts: [pt(pw, 0), pt(pw, ph - ch)], sa: SA, name: 'Seite' },
        { id: 'cornerR', pts: [pt(pw, ph - ch), pt(pw - ch, ph)], sa: SA, name: 'Ecke' },
        { id: 'bottom', pts: [pt(pw - ch, ph), pt(ch, ph)], sa: SA, name: 'Boden' },
        { id: 'cornerL', pts: [pt(ch, ph), pt(0, ph - ch)], sa: SA, name: 'Ecke' },
        { id: 'left', pts: [pt(0, ph - ch), pt(0, 0)], sa: SA, name: 'Seite' },
      ],
      notches: [], grain: [pt(pw * 0.5, ph * 0.25), pt(pw * 0.5, ph * 0.8)],
      marks: [{ kind: 'fold', pts: [pt(0, -15), pt(pw, -15)], label: '2. Bruch' }, { kind: 'fold', pts: [pt(0, 0), pt(pw, 0)] }],
      labelAt: pt(pw / 2, ph * 0.5),
    });
    if (pockets === 'flap') {
      const fw = pw + 4, fh = 55;
      pieces.push({
        id: 'flap', name: 'Patte', material: 'outer', count: 4,
        edges: [
          { id: 'top', pts: [pt(0, 0), pt(fw, 0)], sa: SA, name: 'Ansatz' },
          { id: 'right', pts: [pt(fw, 0), pt(fw, fh - 15)], sa: SA, name: 'Seite' },
          { id: 'tipR', pts: [pt(fw, fh - 15), pt(fw / 2, fh)], sa: SA, name: 'Spitze' },
          { id: 'tipL', pts: [pt(fw / 2, fh), pt(0, fh - 15)], sa: SA, name: 'Spitze' },
          { id: 'left', pts: [pt(0, fh - 15), pt(0, 0)], sa: SA, name: 'Seite' },
        ],
        notches: [{ edge: 'top', at: fw / 2 }], grain: [pt(16, 10), pt(16, fh - 22)],
        marks: [{ kind: 'buttonhole', pts: [pt(fw / 2, fh - 34), pt(fw / 2, fh - 13)] }],
        labelAt: pt(fw / 2, fh * 0.35), note: 'Je Tasche 2 Teile: Ober- und Unterpatte.',
      });
    }
  }
  pieces.push(ifCollar, ifCuff, ifFacing);
  if (pockets === 'flap') { const fl = pieces.find((x) => x.id === 'flap')!; pieces.push({ ...fl, id: 'if-flap', name: 'Einlage Oberpatte', material: 'interfacing', count: 2, notches: [], marks: [], note: 'In die beiden Oberpatten – dort sitzt das Knopfloch.' }); }

  const backArm = (polyLen(armYoke) + polyLen(armBack));
  const seams = [
    { id: 'shoulder', label: 'Schulternaht Vorderteil = Passe', a: [{ piece: 'front', edge: 'shoulder' }], b: [{ piece: 'yoke', edge: 'shoulder' }], ease: 0 },
    { id: 'yoke', label: 'Passennaht Passe = Rückenteil', a: [{ piece: 'yoke', edge: 'seam' }], b: [{ piece: 'back', edge: 'seam' }], ease: 0 },
    { id: 'side', label: 'Seitennaht vorn = hinten', a: [{ piece: 'front', edge: 'side' }], b: [{ piece: 'back', edge: 'side' }], ease: 0 },
    { id: 'armF', label: `Ärmelkugel vorn = Armloch vorn + ${de(CAP_EASE / 20)} cm Mehrweite`, a: [{ piece: 'front', edge: 'armhole' }], b: [{ piece: 'sleeve', edge: 'capF' }], ease: CAP_EASE / 2, tol: 1 },
    { id: 'armB', label: `Ärmelkugel hinten = Armloch Passe + Rücken + ${de(CAP_EASE / 20)} cm Mehrweite`, a: [{ piece: 'yoke', edge: 'armhole' }, { piece: 'back', edge: 'armhole' }], b: [{ piece: 'sleeve', edge: 'capB' }], ease: CAP_EASE / 2, tol: 1 },
    { id: 'underarm', label: 'Unterarmnaht vorn = hinten', a: [{ piece: 'sleeve', edge: 'seamF' }], b: [{ piece: 'sleeve', edge: 'seamB' }], ease: 0 },
    { id: 'cuff', label: 'Ärmelsaum = Manschette', a: [{ piece: 'sleeve', edge: 'hem' }], b: [{ piece: 'cuff', edge: 'top' }], ease: 0 },
    { id: 'collar', label: 'Kragenansatz = Halsausschnitt (Passe + Vorderteil)', a: [{ piece: 'yoke', edge: 'neck' }, { piece: 'front', edge: 'neck' }], b: [{ piece: 'collar', edge: 'neck' }], ease: 0, tol: 1 },
    { id: 'bias', label: 'Schrägstreifen = hinterer Halsausschnitt + 2 × 3 cm Überlappung + 2 cm', a: [{ piece: 'yoke', edge: 'neck' }, { piece: 'yoke', edge: 'neck' }], b: [{ piece: 'bias', edge: 'top' }], ease: 80, tol: 1 },
    ...(pockets === 'flap' ? [{ id: 'flap', label: 'Patte = Taschenbreite + 4 mm', a: [{ piece: 'pocket', edge: 'top' }], b: [{ piece: 'flap', edge: 'top' }], ease: 4 }] : []),
  ];
  void backArm;
  const sz = str(p, 'size');
  const measured = SIZES.map(String).includes(sz) && JSON.stringify(bodyFor(+sz)) === JSON.stringify({ size: +sz, chest: d.C, height: d.HT, neck: d.N, shoulder: d.SW, arm: d.AL, wrist: d.WR });
  return {
    prep: commonPrep(), pieces, seams, steps: steps(pieces, d, pockets),
    sizeLabel: measured ? `Gr. ${sz}, ${d.fit.label}` : `Maß (Brust ${de(d.C / 10)}), ${d.fit.label}`,
    summary: [
      { label: 'Brustweite fertig', value: `${de((4 * Cw) / 10)} cm` },
      { label: 'Länge (ab Halspunkt)', value: `${de((GL + CUFF_H * 0) / 10)} cm` },
      { label: 'Ärmellänge inkl. Manschette', value: `${de((SLb + CUFF_H + capH * 0) / 10)} cm` },
      { label: 'Mehrweite Brust', value: `${de(d.fit.ease / 10)} cm` },
      { label: 'Knöpfe', value: `${nB(d) + (pockets === 'flap' ? 2 : 0)} Stück` },
    ],
    notes: [
      'Bekleidung: Nähe zuerst ein Probeteil aus günstigem Stoff (z. B. altes Bettlaken) und prüfe Weite, Länge und Ärmellänge.',
      ...(measured ? [] : ['Individuelle Maße aktiv – die Größe steht nur als Ausgangspunkt.']),
    ],
    materials: [
      { group: 'Stoff', name: 'Oberstoff: Baumwoll-Canvas, Twill, Cord oder leichter Denim (250–400 g/m²)', qty: '', fabric: 'outer', note: 'Vorher waschen – Baumwolle läuft ein.' },
      { group: 'Einlage', name: 'Leichte gewebte Bügeleinlage', qty: '', fabric: 'interfacing' },
      { group: 'Kurzwaren', name: `4-Loch-Knöpfe 18–20 mm (zum Annähen)`, qty: `${nB(d) + (pockets === 'flap' ? 2 : 0)} + 1 Ersatz` },
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher (Nähte, immer Unterfaden), Topstitch-Garn (nur Oberfaden zum Absteppen), Jeans- oder Topstitch-Nadel 100/16', qty: 'Allesnäher 2 Spulen, Topstitch 1' },
    ],
    tools: ['Nähmaschine mit Zickzack und Knopflochprogramm', 'Bügeleisen, Bügelbrett, Ärmelbrett hilfreich', 'Maßband, Lineal, Kreide', 'Pfeiltrenner (Knopflöcher öffnen)', 'Stecknadeln', 'Stoffschere'],
  };
}
const nB = (d: ReturnType<typeof draftShirt>) => d.buttons.length;
const Ah = (pts: P[]) => polyLen(pts);
function findXOn(pts: P[], x: number): P {
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) { const t = (x - a.x) / (b.x - a.x); return pt(x, a.y + (b.y - a.y) * t); } }
  return pts[pts.length - 1];
}

function steps(pieces: Piece[], d: ReturnType<typeof draftShirt>, pockets: string): Step[] {
  const S = () => new SceneBuilder(pieces);
  const out: Step[] = [];
  const box = (id: string) => { const pc = pieces.find((x) => x.id === id)!; const xs = pc.edges.flatMap((e) => e.pts.map((q) => q.x)), ys = pc.edges.flatMap((e) => e.pts.map((q) => q.y)); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  /** Teil an seiner Konstruktionsposition platzieren (verschoben um dx, dy). */
  const nat = (sc: SceneBuilder, id: string, side: 'rs' | 'ws', dx = 0, dy = 0, o: { alpha?: number; key?: string; sa?: boolean } = {}) => { const b = box(id); return sc.piece(id, side, b.cx + dx, b.cy + dy, o); };
  const { Cw, GL, SP, HPS, Yy, pw, ph, pTop, pX, SLb, cuffLen, fnd } = d;

  {
    const sc = S();
    let x = 0;
    for (const id of ['front', 'back', 'sleeve']) { const b = box(id); sc.piece(id, 'rs', x + b.w / 2, b.h / 2); sc.label(pt(x + b.w / 2, -30), pieces.find((q) => q.id === id)!.name); x += b.w + 60; }
    const yb = box('yoke'); sc.piece('yoke', 'rs', x + yb.w / 2, yb.h / 2); sc.label(pt(x + yb.w / 2, -30), 'Passe');
    const cb = box('collar'); sc.piece('collar', 'rs', x + cb.w / 2, yb.h + 80 + cb.h / 2);
    const mb = box('cuff'); sc.piece('cuff', 'rs', x + mb.w / 2, yb.h + cb.h + 160 + mb.h / 2);
    out.push({
      id: 'cut', title: 'Zuschneiden und markieren', tech: ['zuschnitt', 'knipsen', 'anzeichnen'],
      goal: 'Alle Teile sind zugeschnitten und markiert. Das Vorderteil ist an der vorderen Kante breiter: Dieser Streifen ist der angeschnittene [[Beleg]] mit [[Untertritt|Übertritt]], er wird später nach innen geklappt.',
      action: 'Wasche den Stoff vorher so, wie du das Hemd später waschen wirst. Lege die Schnittteile mit dem Fadenlauf-Pfeil parallel zur Webkante und schneide nach Legeplan zu: Vorderteile und Ärmel je 2× [[gegengleich]] (Stoff doppelt legen), Rückenteil und Passe im [[Bruch]]. Schneide die [[Knips|Knipse]] ein und übertrage Taschenecken und Pattenansatz mit Kreide auf die rechte Stoffseite. Die Knopflochmarken überträgst du erst später.',
      check: 'Ärmel: vorn ein Knips, hinten zwei. Vorderteile: ein linkes und ein rechtes.',
      mistake: { problem: 'Zwei gleiche Vorderteile geschnitten.', avoid: 'Stoff doppelt legen (rechts auf rechts) – dann entstehen automatisch zwei spiegelbildliche Teile.' },
      scene: sc.done(50), doctor: ['schief-zugeschnitten'],
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'ws');
    nat(sc, 'if-facing', 'rs', 0, 0, { alpha: 0.9 });
    const cb = box('collar'); sc.piece('if-collar', 'rs', Cw + 160 + cb.w / 2, cb.h / 2 + 40);
    const mb = box('if-cuff'); sc.piece('if-cuff', 'rs', Cw + 160 + mb.w / 2, cb.h + 140 + mb.h / 2);
    sc.label(pt(-45, fnd - 60), 'Beleg'); sc.label(pt(Cw + 160 + cb.w / 2, 0), 'Oberkragen'); sc.label(pt(Cw + 160 + mb.w / 2, cb.h + 100), 'Manschette (halbe Höhe)');
    out.push({
      id: 'interface', title: 'Einlage aufbügeln', tech: ['einlage'],
      goal: 'Knopfleiste, Oberkragen und Manschetten bekommen Stand.',
      action: 'Bügle die [[Einlage]] auf die linke Seite (Baumwoll-Stufe ohne Dampf, je Stelle 10 s pressen, nicht schieben): an beiden Vorderteilen auf Beleg und Übertritt bis zur vorderen Mitte, auf einen Kragen (wird der Oberkragen), auf je eine Hälfte der Manschetten bis zur Faltlinie (diese Hälfte liegt später außen) und – falls Patten – auf die beiden Oberpatten.',
      check: 'Einlage haftet überall, keine Blasen. Nur EIN Kragenteil hat Einlage.',
      mistake: { problem: 'Einlage auf der rechten Seite aufgebügelt.', avoid: 'Rechte Seite = schöne Seite. Einlage immer auf die linke, später unsichtbare Seite.' },
      scene: sc.done(50), doctor: ['einlage-blasen'],
    });
  }
  if (pockets !== 'none') {
    const sc = S();
    const pb = box('pocket');
    sc.piece('pocket', 'ws', pb.cx, pb.cy, { flip: true });
    sc.fold(pt(0, 0), pt(pw, 0));
    sc.curveArrow(pt(pw * 0.3, -40), pt(pw * 0.3, 8), -0.5, true);
    sc.edgeLine([pt(-10, 10), pt(-10, ph - 14)]); sc.edgeLine([pt(pw + 10, 10), pt(pw + 10, ph - 14)]);
    sc.label(pt(pw / 2, ph + 34), 'Oben 2× 1,5 cm umbügeln, Seiten und Boden 1 cm');
    out.push({
      id: 'pocket-press', title: 'Brusttaschen vorbügeln', tech: ['buegeln', 'saum'],
      goal: 'Die Taschen haben scharfe Kanten und sind exakt so groß wie die Markierung.',
      action: 'Bügle die Oberkante 15 mm und noch einmal 15 mm nach links um und steppe sie 13 mm unter der Kante ab. Dann Seiten, Ecken und Boden 10 mm nach links umbügeln.',
      stitch: 'Absteppen: Geradstich 3,5 mm', sa: 'oben 2 × 15 mm, sonst 10 mm',
      check: `Fertige Tasche: ${de(pw / 10)} × ${de(ph / 10)} cm, alle Kanten liegen flach.`,
      mistake: { problem: 'Kanten springen beim Aufnähen wieder auf.', avoid: 'Eine Schablone aus Karton in Fertiggröße schneiden und die Kanten darum bügeln.' },
      scene: sc.done(46),
    });
  }
  if (pockets !== 'none') {
    const sc = S();
    const f = nat(sc, 'front', 'rs', 0, 0, { sa: false });
    sc.shape([pt(pX, pTop), pt(pX + pw, pTop), pt(pX + pw, pTop + ph - 14), pt(pX + pw - 14, pTop + ph), pt(pX + 14, pTop + ph), pt(pX, pTop + ph - 14)], 'outer', 'rs', { key: 'pocket' });
    sc.stitch([pt(pX + 6, pTop - 0), pt(pX + 2, pTop + 2), pt(pX + 2, pTop + ph - 15), pt(pX + 15, pTop + ph - 2), pt(pX + pw - 15, pTop + ph - 2), pt(pX + pw - 2, pTop + ph - 15), pt(pX + pw - 2, pTop + 2), pt(pX + pw - 6, pTop)], true);
    sc.label(pt(pX + pw / 2, pTop - 18), 'oben: kleines Dreieck als Riegel', 'middle', 'red');
    void f;
    out.push({
      id: 'pocket-sew', title: 'Brusttaschen aufsteppen', tech: ['aufgesetzte-tasche', 'absteppen', 'verriegeln'],
      goal: 'Die Taschen sitzen gerade an der Markierung und halten auch schwere Sachen.',
      action: 'Lege jede Tasche mit den Ecken auf die Kreidepunkte und stecke sie fest. Steppe 2 mm von der Kante an der linken Seite, am Boden und an der rechten Seite entlang – oben bleibt offen. An jeder oberen Ecke ein Dreieck nähen: 1 cm waagerecht nach innen, dann schräg zurück zur Kante.',
      stitch: 'Geradstich 3,5 mm, Topstitch-Garn', sa: '2 mm (knappkantig)',
      check: 'Beide Taschen auf gleicher Höhe (Vorderteile aufeinanderlegen und vergleichen).',
      mistake: { problem: 'Tasche verrutscht beim Nähen und sitzt schief.', avoid: 'Mit 4–6 Nadeln quer stecken, ein Streifen Klebeband entlang der Oberkante hilft beim Ausrichten.' },
      scene: sc.done(40), doctor: ['naht-schief', 'naht-reisst'],
    });
  }
  if (pockets === 'flap') {
    const sc = S();
    const fb = box('flap');
    sc.piece('flap', 'ws', fb.cx, fb.cy, { flip: true, key: 'flap1' });
    sc.stitch([pt(0, 0), pt(0, fb.h - 15), pt(fb.w / 2, fb.h), pt(fb.w, fb.h - 15), pt(fb.w, 0)]);
    sc.label(pt(fb.w / 2, -24), 'Zwei Patten rechts auf rechts, oben offen');
    out.push({
      id: 'flap', title: 'Patten nähen und wenden', tech: ['rechts-auf-rechts', 'wenden', 'absteppen', 'knopfloch'],
      goal: 'Jede Tasche bekommt eine saubere, abgesteppte Patte.',
      action: 'Lege je eine Oberpatte (mit Einlage) und eine Unterpatte [[rechts auf rechts]] und nähe Seiten und Spitze; die gerade Ansatzkante bleibt offen. Spitze zurückschneiden, wenden, ausformen, bügeln und 5 mm absteppen.',
      stitch: 'Geradstich 2,8 mm; Absteppen 3,5 mm', sa: '10 mm',
      check: 'Beide Patten sind gleich, die Spitze ist spitz, die Unterpatte ist von oben nicht zu sehen.',
      mistake: { problem: 'Patte nach dem Herunterklappen zu hoch – Taschenöffnung sichtbar.', avoid: 'Vor dem Annähen Patte probehalber herunterklappen und die Lage prüfen.' },
      scene: sc.done(40), doctor: ['ecken-rund'],
    });
    const sc2 = S();
    sc2.piece('flap', 'rs', fb.cx, fb.cy, { key: 'flap1', sa: false });
    sc2.edgeLine([pt(fb.w / 2, fb.h - 34), pt(fb.w / 2, fb.h - 13)]);
    sc2.label(pt(fb.w / 2, -20), 'Senkrechtes Knopfloch mittig über der Spitze');
    out.push({
      id: 'flap-hole', title: 'Knopfloch in die Patten nähen', tech: ['knopfloch'],
      goal: 'Jede Patte kann geschlossen werden.',
      action: 'Nähe in jede Patte an der Markierung ein senkrechtes [[Knopfloch]] (Oberpatte oben) und öffne es mit dem Pfeiltrenner.',
      stitch: 'Knopflochprogramm, vorher auf Reststück mit Einlage testen', sa: '–',
      check: 'Das Knopfloch sitzt mittig, der Knopf geht mit leichtem Druck hindurch.',
      mistake: { problem: 'Knopfloch reißt aus.', avoid: 'Nur in die Patte mit Einlage nähen und eine Stecknadel quer ans Ende stecken, bevor du aufschneidest.' },
      scene: sc2.done(40),
    });
    const sc3 = S();
    nat(sc3, 'front', 'rs', 0, 0, { sa: false });
    sc3.shape([pt(pX - 2, pTop - 15), pt(pX + pw + 2, pTop - 15), pt(pX + pw + 2, pTop - 55), pt(pX + pw / 2, pTop - 70), pt(pX - 2, pTop - 55)], 'outer', 'ws', { key: 'flapUp' });
    sc3.stitch([pt(pX - 2, pTop - 25), pt(pX + pw + 2, pTop - 25)]);
    sc3.curveArrow(pt(pX + pw + 30, pTop - 60), pt(pX + pw + 30, pTop + 10), -0.5, true);
    sc3.label(pt(pX + pw / 2, pTop - 90), 'Spitze nach oben annähen, dann nach unten klappen');
    out.push({
      id: 'flap-attach', title: 'Patten annähen', tech: ['rechts-auf-rechts', 'absteppen'],
      goal: 'Die Patte sitzt über der Taschenöffnung und deckt sie ab.',
      action: 'Lege die Patte mit der Spitze nach oben und der offenen Kante nach unten auf die Linie „Pattenansatz“, Unterpatte liegt auf dem Vorderteil. Nähe 10 mm von der Kante, schneide die Nahtzugabe auf 4 mm zurück, klappe die Patte nach unten und steppe 6 mm unter dem Bruch ab – so ist die Schnittkante eingeschlossen.',
      stitch: 'Geradstich 2,8 mm · Absteppen 3,5 mm', sa: '10 mm, dann auf 4 mm zurückschneiden',
      check: 'Die heruntergeklappte Patte deckt die Taschenöffnung, das Knopfloch liegt mittig über der Tasche.',
      mistake: { problem: 'Patte zu hoch – Taschenöffnung sichtbar.', avoid: 'Vor dem Nähen Patte probehalber herunterklappen und die Lage prüfen.' },
      scene: sc3.done(40),
    });
  }
  {
    const sc = S();
    nat(sc, 'back', 'rs');
    nat(sc, 'yoke', 'ws', 0, 0, { alpha: 0.95 });
    sc.stitch([pt(0, Yy), pt(d.armYoke[d.armYoke.length - 1].x, Yy)]);
    sc.label(pt(Cw / 2, Yy + 30), 'Passe rechts auf rechts auf das Rückenteil');
    out.push({
      id: 'yoke', title: 'Passe an das Rückenteil nähen', tech: ['passe', 'rechts-auf-rechts', 'versaeubern'],
      goal: 'Rückenteil und Passe sind verbunden – die typische Workwear-Linie über den Schultern.',
      action: 'Lege die Passe [[rechts auf rechts]] auf die Oberkante des Rückenteils, hintere Mitten aufeinander. Nähen, Nahtzugaben zusammen [[Versäubern|versäubern]], nach oben zur Passe bügeln und von rechts 6 mm auf der Passe absteppen.',
      stitch: 'Geradstich 2,8 mm · Zickzack (Breite 4 mm, Länge 1,5 mm) · Absteppen 3,5 mm', sa: '10 mm',
      check: 'Die Passennaht verläuft waagerecht, die Steppnaht liegt auf der Passe.',
      mistake: { problem: 'Passe falsch herum angesetzt (Halsausschnitt unten).', avoid: 'Die Rundung des Halsausschnitts zeigt nach oben, weg vom Rückenteil.' },
      scene: sc.done(40), doctor: ['naht-wellt'],
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'rs');
    nat(sc, 'yoke', 'ws', 0, 0, { alpha: 0.92 });
    sc.stitch([HPS, SP]);
    sc.label(pt((HPS.x + SP.x) / 2, -34), 'Schultern bündig: Passe auf Vorderteil');
    out.push({
      id: 'shoulder', title: 'Schulternähte schließen', tech: ['kappnaht', 'versaeubern', 'absteppen'],
      goal: 'Vorder- und Rückenteile hängen an den Schultern zusammen.',
      action: 'Lege die Schulter jedes Vorderteils [[rechts auf rechts]] an die Schulter der Passe. Nähen, zusammen versäubern, zur Passe bügeln und 6 mm auf der Passe absteppen ([[Kappnaht|falsche Kappnaht]]).',
      stitch: 'Geradstich 2,8 mm · Zickzack · Absteppen 3,5 mm', sa: '10 mm',
      check: 'Halsausschnitt und Armloch gehen an der Schulternaht ohne Stufe ineinander über.',
      mistake: { problem: 'Stufe am Halspunkt.', avoid: 'Zuerst am Halsausschnitt bündig stecken, dann zum Armloch hin.' },
      scene: sc.done(40), doctor: ['naht-wellt', 'stoff-schiebt'],
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'ws', 0, 0, { sa: true });
    sc.stitch([pt(-EXT - FACING + 3, fnd + 20), pt(-EXT - FACING + 3, GL + 20)]);
    sc.label(pt(-EXT - FACING - 20, fnd + 140), 'Belegkante', 'end');
    out.push({
      id: 'facing-edge', title: 'Belegkanten versäubern', tech: ['versaeubern'],
      goal: 'Die lange Innenkante des Belegs franst später innen nicht aus.',
      action: 'Versäubere an beiden Vorderteilen die lange Innenkante des Belegs mit Zickzack – oder schlage sie 5 mm nach links um und steppe sie ab.',
      stitch: 'Zickzack: Breite 4 mm, Länge 1,5 mm, rechte Nadelposition knapp über die Kante', sa: '–',
      check: 'Die Kante ist auf ganzer Länge eingefasst, der Stoff wellt sich nicht.',
      mistake: { problem: 'Zickzack zieht die Kante zusammen.', avoid: 'Stichlänge auf 2 mm erhöhen und den Stoff nicht ziehen.' },
      scene: sc.done(40), doctor: ['naht-wellt'],
    });
  }
  // Kragen
  {
    const sc = S();
    const cb = box('collar');
    sc.piece('collar', 'rs', cb.cx, cb.cy + 6, { key: 'colU', alpha: 0.5 });
    sc.piece('collar', 'ws', cb.cx, cb.cy, { key: 'colO' });
    const pcol = pieces.find((x) => x.id === 'collar')!;
    const o = pcol.edges[0].pts, e = pcol.edges[1].pts;
    sc.stitch([...o, ...e.slice(1)]);
    sc.stitch(o.map((q) => pt(-q.x, q.y)).reverse().concat(e.map((q) => pt(-q.x, q.y)).slice(1)).reverse());
    sc.label(pt(0, -26), 'Kanten und Spitzen nähen, Ansatzkante offen');
    out.push({
      id: 'collar-sew', title: 'Kragen nähen', tech: ['kragen', 'rechts-auf-rechts'],
      goal: 'Ober- und Unterkragen sind an Außenkante und Spitzen verbunden.',
      action: 'Lege Oberkragen (mit Einlage) und Unterkragen [[rechts auf rechts]]. Nähe von der einen Ansatzkante über die Spitze, die ganze Außenkante entlang, über die zweite Spitze bis zur anderen Ansatzkante. Die Ansatzkante bleibt offen.',
      stitch: 'Geradstich 2,5 mm (an den Spitzen 1,5 mm)', sa: '10 mm',
      check: 'Beide Spitzen sind gleich – lege den Kragen in der Mitte gefaltet aufeinander und vergleiche.',
      mistake: { problem: 'Spitzen ungleich lang.', avoid: 'Spitzen vorher mit Kreide anzeichnen und genau auf der Linie nähen; an der Spitze 1–2 Stiche quer nähen statt spitz zu drehen.' },
      scene: sc.done(40), doctor: ['kragen-spitzen'],
    });
  }
  {
    const sc = S();
    const cb = box('collar');
    sc.piece('collar', 'rs', cb.cx, cb.cy, { key: 'colO', sa: false });
    sc.piece('collar', 'rs', -cb.cx, cb.cy, { key: 'colO2', sa: false, flip: true });
    const pcol = pieces.find((x) => x.id === 'collar')!;
    const o = pcol.edges[0].pts, e = pcol.edges[1].pts;
    const ring = [...e.slice().reverse().map((q) => pt(q.x - 6 * Math.sign(q.x), q.y + 5)), ...o.slice().reverse().map((q) => pt(q.x - 6, q.y + 6))];
    sc.stitch([...ring.slice(0, 2), ...ring.slice(2).filter((q) => q.x > 0), ...ring.filter((q) => q.x > 0).slice(0).reverse().map((q) => pt(-q.x, q.y))].slice(0, 1).concat([]), true);
    sc.items.pop();
    sc.stitch([...o.map((q) => pt(q.x, q.y + 6)).reverse().map((q) => pt(-q.x, q.y)), ...o.map((q) => pt(q.x, q.y + 6))], true);
    sc.label(pt(0, cb.h + 30), 'Ecken zurückschneiden, wenden, ausformen, bügeln, 6 mm absteppen');
    out.push({
      id: 'collar-turn', title: 'Kragen wenden und absteppen', tech: ['ecken', 'wenden', 'absteppen'],
      goal: 'Ein flacher Kragen mit scharfen Spitzen.',
      action: 'Schneide die Nahtzugabe an den Spitzen schräg zurück, wende den Kragen und forme die Spitzen mit einem stumpfen Stab aus. Bügle so, dass die Naht 1 mm zum Unterkragen rollt. Steppe die Außenkante und Spitzen 6 mm ab.',
      stitch: 'Absteppen 3,5 mm', sa: '–',
      check: 'Von oben ist die Naht nicht zu sehen. Die Spitzen sind spitz.',
      mistake: { problem: 'Unterkragen ist von oben sichtbar.', avoid: 'Beim Bügeln die Naht bewusst einen Hauch auf die Unterseite rollen.' },
      scene: sc.done(40), doctor: ['ecken-rund', 'kragen-spitzen'],
    });
  }
  {
    // Kragen aufgeklappt (echte Form) über dem gestreckt gezeichneten Halsausschnitt gleicher Länge
    const sc = S();
    const cb = box('collar');
    sc.piece('collar', 'rs', cb.cx, cb.cy, { key: 'colR', sa: false });
    sc.piece('collar', 'rs', -cb.cx, cb.cy, { key: 'colL', sa: false, flip: true });
    const nh = d.neckHalf, yN = d.colH + 26;
    sc.rect(-nh, yN, 2 * nh, 30, 'outer', 'rs', { key: 'neckline' });
    const bl = polyLen(d.neckB);
    for (const [x, t] of [[0, 'HM'], [bl, 'Schulter'], [-bl, 'Schulter'], [nh - EXT, 'VM'], [-(nh - EXT), 'VM']] as [number, string][]) {
      sc.edgeLine([pt(x, yN), pt(x, yN + 10)]); sc.label(pt(x, yN + 52), t, 'middle', 'muted');
    }
    sc.stitch([pt(-nh, yN + 6), pt(nh, yN + 6)]);
    sc.label(pt(0, yN + 82), `Halsausschnitt gestreckt: ${de((2 * nh) / 10)} cm = Kragenansatz`);
    sc.label(pt(0, -26), 'Unterkragen auf die rechte Seite, Knipse treffen');
    out.push({
      id: 'collar-baste', title: 'Kragen an den Halsausschnitt heften', tech: ['kragen', 'heften'],
      goal: 'Der Kragen sitzt an der richtigen Stelle, bevor die endgültige Naht kommt.',
      action: 'Lege den Kragen so auf die rechte Seite des Halsausschnitts, dass der Unterkragen den Stoff berührt und der Oberkragen (mit Einlage) zu dir zeigt. Hintere Mitte auf hintere Mitte, Kragenknipse auf die Schulternähte, Kragenenden genau auf die Knipse der Vorderkante. Beide Kragenlagen 8 mm von der Kante festheften.',
      stitch: 'Heftstich 4–5 mm', sa: '8 mm (innerhalb der Nahtzugabe)',
      check: 'Die Kragenenden enden genau an der Knipsmarke der Vorderkante, nicht davor und nicht danach.',
      mistake: { problem: 'Kragen zu kurz oder zu lang für den Halsausschnitt.', avoid: 'Erst die drei Knipspunkte (Mitte, Schultern) stecken, dann die Enden, dann dazwischen leicht dehnen bzw. einhalten.' },
      scene: sc.done(46),
    });
  }
  {
    const sc = S();
    const f = nat(sc, 'front', 'rs', 0, 0, { sa: false, alpha: 0.6 });
    sc.shape([...pieces.find((x) => x.id === 'front')!.edges[0].pts.map((q) => pt(-2 * EXT - q.x, q.y)), pt(-EXT + FACING, GL * 0.35), pt(-EXT, GL * 0.35)].map((q) => pt(q.x, q.y)), 'outer', 'ws', { key: 'facing' });
    sc.items.pop();
    const fp = pieces.find((x) => x.id === 'front')!.edges[0].pts; // Belegkante (gespiegelt) – zurückgeklappt liegt sie wieder rechts der Vorderkante
    const back = fp.map((q) => pt(-2 * EXT - q.x, q.y));
    sc.shape([...back.slice().reverse(), pt(-EXT + FACING, fnd + 260), pt(-EXT, fnd + 260)], 'outer', 'ws', { key: 'facing', alpha: 0.95 });
    sc.webbing(d.neckF.map((q) => pt(q.x, q.y - 3)), 4);
    sc.items.pop();
    sc.rect(-EXT, fnd - 8, 120, 10, 'outer', 'rs', { key: 'collarEnd' });
    sc.stitch([pt(-EXT, fnd), ...d.neckF]);
    sc.curveArrow(pt(-EXT - FACING - 20, fnd + 150), pt(-EXT + 20, fnd + 150), -0.45, true);
    sc.label(pt(FACING / 2, fnd + 300), 'Beleg über den Kragen klappen · Schrägstreifen hinten · in einem Zug nähen');
    void f;
    out.push({
      id: 'neck-seam', title: 'Halsausschnitt nähen (Beleg und Schrägstreifen)', tech: ['kragen', 'rechts-auf-rechts'],
      goal: 'Kragen, Belege und Schrägstreifen sind in einer Naht mit dem Halsausschnitt verbunden.',
      action: `Klappe jeden [[Beleg]] an der Linie „[[Vorderkante]]“ so um, dass seine rechte Seite auf dem Kragenende liegt – der Kragen liegt jetzt zwischen Vorderteil und Beleg. Lege den [[Schrägband|Schrägstreifen]] (4 cm breit, ${de((2 * polyLen(d.neckB) + 80) / 10)} cm lang) mit der rechten Seite nach unten auf den Kragen, Schnittkante bündig mit dem Halsausschnitt, die Enden je 3 cm über die umgeklappten Belege. Nähe den Halsausschnitt 10 mm von der Kante von Vorderkante zu Vorderkante durch alle Lagen.`,
      stitch: 'Geradstich 2,5 mm', sa: '10 mm',
      check: 'Die Naht liegt 2 mm neben der Heftnaht Richtung Körper. Die Kragenenden sind vollständig zwischen Beleg und Vorderteil gefasst.',
      mistake: { problem: 'Beleg an der falschen Linie umgeschlagen.', avoid: 'Die Vorderkante ist die Linie mit der Markierung „Vorderkante“ – 2 cm vor der vorderen Mitte.' },
      scene: sc.done(50),
    });
  }
  {
    const sc = S();
    nat(sc, 'yoke', 'ws', 0, 0, { key: 'yokeR' });
    sc.piece('yoke', 'ws', -box('yoke').cx, box('yoke').cy, { flip: true, key: 'yokeL' });
    const nb = d.neckB;
    const band = [...nb.map((q) => pt(q.x, q.y + 2)), ...nb.slice().reverse().map((q) => pt(q.x, q.y + 18))];
    sc.shape(band, 'outer', 'rs', { key: 'biasR' }); sc.shape(band.map((q) => pt(-q.x, q.y)), 'outer', 'rs', { key: 'biasL' });
    sc.stitch(nb.map((q) => pt(q.x, q.y + 16)), true); sc.stitch(nb.map((q) => pt(-q.x, q.y + 16)), true);
    sc.label(pt(0, d.bnd + 60), 'Schrägstreifen nach unten, Kante einschlagen, knappkantig steppen');
    out.push({
      id: 'neck-finish', title: 'Belege wenden, Schrägstreifen festnähen', tech: ['ecken', 'wenden', 'absteppen'],
      goal: 'Der Halsausschnitt ist innen sauber: vorn Belege, hinten ein schmales Band.',
      action: 'Schneide die Nahtzugaben auf 5 mm zurück und schneide die Rundung alle 1,5 cm bis 2 mm vor die Naht ein. Wende die Belege nach innen. Lege den Schrägstreifen über die Nahtzugabe nach unten, schlage seine lange Kante 5 mm ein, schiebe seine Enden unter die Belegkanten und nähe ihn knappkantig fest.',
      stitch: 'Geradstich 3 mm', sa: '–',
      check: 'Innen sieht man hinten nur das Band. Außen ist die Steppnaht knapp unter der Kragennaht sichtbar – das ist gewollt. Der Kragen klappt sauber um.',
      mistake: { problem: 'Halsausschnitt wirft Falten.', avoid: 'Rundung ausreichend einknipsen – sonst kann sich die Nahtzugabe nicht flach legen.' },
      scene: sc.done(40), doctor: ['naht-wellt'],
    });
  }
  {
    // Ärmel flach einsetzen: Körper so gedreht, dass die Schulterlinie senkrecht auf die Ärmelmitte zeigt
    const sc = S();
    const u = norm(sub(SP, HPS));
    const th = Math.PI / 2 - Math.atan2(u.y, u.x);
    const T = (q: P) => rotate(sub(q, SP), th);
    const outline = (id: string) => pieces.find((x) => x.id === id)!.edges.flatMap((e) => e.pts);
    const yokeL = outline('yoke'), backL = outline('back');
    sc.shape(backL.map(T), 'outer', 'rs', { key: 'back' });
    sc.shape(yokeL.map(T), 'outer', 'rs', { key: 'yoke' });
    sc.shape(outline('front').map((q) => T(reflect(q, HPS, SP))), 'outer', 'rs', { key: 'frontFlat' });
    const sb = box('sleeve');
    sc.piece('sleeve', 'ws', sb.cx, sb.cy + 4, { key: 'sleeve', alpha: 0.9 });
    sc.stitch([...d.arm.map(T).reverse(), ...d.arm.map((q) => T(reflect(q, HPS, SP))).slice(1)]);
    sc.label(pt(0, -40), 'Schulternaht', 'middle', 'muted');
    sc.label(pt(d.bw * 0.6, d.capH + 60), 'vorn', 'middle', 'muted'); sc.label(pt(-d.bw * 0.6, d.capH + 60), 'hinten', 'middle', 'muted');
    out.push({
      id: 'sleeve-set', title: 'Ärmel einsetzen (flach)', tech: ['aermel', 'versaeubern', 'absteppen'],
      goal: 'Die Ärmel sitzen im Armloch, solange das Teil noch flach liegt – viel einfacher als im geschlossenen Teil.',
      action: 'Lege die Ärmelkugel [[rechts auf rechts]] an das Armloch: Mittelknips auf die Schulternaht, Einfachknips auf vorn, Doppelknips auf hinten. Stecke die [[Mehrweite]] gleichmäßig dazwischen und nähe mit dem Ärmel nach unten (zum Transporteur), Rumpf oben. Zusammen versäubern, zum Körper bügeln und 6 mm absteppen – aber nur bis 2 cm vor das Unterarm-Ende.',
      stitch: 'Geradstich 2,8 mm · Zickzack · Absteppen 3,5 mm', sa: '10 mm',
      check: 'Keine Falten in der Kugel. Linker und rechter Ärmel sind gleich lang.',
      mistake: { problem: 'Ärmel vertauscht – Knipse passen nicht.', avoid: 'Einfachknips = vorn, Doppelknips = hinten. Vor dem Nähen an beiden Seiten prüfen.' },
      scene: sc.done(40), doctor: ['kugel-falten'],
    });
  }
  {
    const sc = S();
    nat(sc, 'back', 'ws', 0, 0, { sa: false });
    const u = norm(sub(SP, HPS));
    const rot = (Math.atan2(u.y, u.x) * 180) / Math.PI - 90;
    const sb = box('sleeve');
    // geschlossene Seitennaht: Ärmel nach unten gefaltet (schematisch)
    const sl = sc.piece('sleeve', 'ws', SP.x + 0, SP.y + 0, { rot, sa: false, alpha: 0 });
    void sl; void sb; sc.items.pop();
    const uaX = Cw;
    sc.shape([pt(uaX - 10, d.AD - 40), pt(uaX + SLb * 0.9, d.AD - 160), pt(uaX + SLb * 0.95, d.AD - 160 + d.hw * 2 * 0.95), pt(uaX, d.AD)], 'outer', 'ws', { key: 'sleeveFold' });
    sc.stitch([pt(uaX + SLb * 0.95, d.AD - 160 + d.hw * 1.9), pt(uaX, d.AD), pt(uaX, GL)]);
    sc.label(pt(uaX + 20, GL - 40), 'In einem Zug: Manschettenkante bis Saum', 'start');
    out.push({
      id: 'side', title: 'Seiten- und Ärmelnaht schließen', tech: ['rechts-auf-rechts', 'versaeubern'],
      goal: 'Das Teil ist ein Hemd: Ärmel und Körper sind auf beiden Seiten geschlossen.',
      action: 'Lege Vorder- und Rückenteil [[rechts auf rechts]], Ärmel ebenso gefaltet. Die Armlochnähte unter dem Arm treffen genau aufeinander. Nähe in einem Zug vom Ärmelende bis zum Saum. Zusammen versäubern.',
      stitch: 'Geradstich 2,8 mm · Zickzack', sa: '10 mm',
      check: 'Unter dem Arm treffen sich die Armlochnähte als Kreuz, ohne Versatz.',
      mistake: { problem: 'Versatz am Unterarm.', avoid: 'Zuerst die Kreuzung unter dem Arm stecken: Nahtzugaben der beiden Armlochnähte in verschiedene Richtungen legen und eine Stecknadel genau durch beide Nähte stechen. Dann zu den Enden hin.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    const mb = box('cuff');
    sc.piece('cuff', 'ws', mb.cx, mb.cy, { flip: true });
    sc.stitch([pt(cuffLen - 0, 0), pt(cuffLen, 2 * CUFF_H)]);
    sc.fold(pt(0, CUFF_H), pt(cuffLen, CUFF_H));
    sc.label(pt(cuffLen / 2, -24), 'Schmalseiten zum Ring nähen, dann längs falten');
    sc.shape([pt(0, 2 * CUFF_H + 60), pt(cuffLen / 2, 2 * CUFF_H + 60), pt(cuffLen / 2, 2 * CUFF_H + 60 + CUFF_H), pt(0, 2 * CUFF_H + 60 + CUFF_H)], 'outer', 'rs', { key: 'cuffRing' });
    sc.stitch([pt(0, 2 * CUFF_H + 64), pt(cuffLen / 2, 2 * CUFF_H + 64)]);
    sc.label(pt(cuffLen / 4, 2 * CUFF_H + 60 + CUFF_H + 26), 'Ring über den Ärmel (rechts auf rechts), offene Kanten oben');
    out.push({
      id: 'cuff', title: 'Manschetten nähen und ansetzen', tech: ['manschette', 'versaeubern', 'absteppen'],
      goal: 'Die Ärmel haben einen festen Abschluss, durch den die Hand passt – ohne Schlitz und Knopf.',
      action: 'Nähe jede Manschette an den Schmalseiten [[rechts auf rechts]] zu einem Ring. Falte sie längs, links auf links; die Hälfte mit Einlage liegt außen. Schiebe den Ring über das Ende des rechts gewendeten Ärmels, Ringnaht auf Ärmelnaht, offene Kanten bündig – Ärmelende und Manschette sind gleich weit. Rundherum nähen, versäubern, zum Ärmel bügeln und 6 mm auf dem Ärmel absteppen.',
      stitch: 'Geradstich 2,8 mm · Zickzack · Absteppen 3,5 mm', sa: '10 mm',
      check: `Manschette ${de(cuffLen / 10)} cm Umfang – deine Hand passt durch. Naht liegt glatt.`,
      mistake: { problem: 'Manschette verdreht angenäht (Ringnaht nicht auf Ärmelnaht).', avoid: 'Erst die beiden Nähte aufeinanderstecken, dann gegenüber die Knipse.' },
      scene: sc.done(46),
    });
  }
  {
    const sc = S();
    const f = nat(sc, 'front', 'rs', 0, 0, { sa: true });
    sc.stitch([pt(-EXT - FACING, GL), pt(-EXT, GL)]);
    sc.curveArrow(pt(-EXT - FACING - 30, GL - 120), pt(-EXT - 10, GL - 120), -0.4, true);
    sc.fold(pt(-EXT, GL - 200), pt(-EXT, GL + 30));
    sc.label(pt(-EXT - FACING / 2, GL + 60), 'Beleg rechts auf rechts, quer auf Saumhöhe nähen');
    void f;
    out.push({
      id: 'hem-corner', title: 'Saumecke am Beleg nähen', tech: ['ecken', 'wenden'],
      goal: 'Die untere Ecke der Knopfleiste wird spitz und sauber.',
      action: 'Klappe den Beleg an der Linie „[[Vorderkante]]“ so um, dass seine rechte Seite auf der rechten Seite des Vorderteils liegt. Ziehe 25 mm über der Unterkante eine waagerechte Kreidelinie vom Bruch bis zur Belegkante und nähe darauf. Ecke zurückschneiden, wenden, ausformen.',
      stitch: 'Geradstich 2,5 mm', sa: 'Nahtposition: 25 mm über der Unterkante',
      check: 'Nach dem Wenden liegt die Saumzugabe am Beleg sauber nach innen, die Ecke ist rechtwinklig.',
      mistake: { problem: 'Ecke beult aus.', avoid: 'Nahtzugabe in der Ecke schräg bis 2 mm an die Naht zurückschneiden.' },
      scene: sc.done(50), doctor: ['ecken-rund'],
    });
  }
  {
    const sc = S();
    nat(sc, 'back', 'ws', 0, 0, { sa: true });
    sc.fold(pt(0, GL), pt(Cw, GL));
    sc.stitch([pt(0, GL - 13), pt(Cw, GL - 13)], true);
    sc.label(pt(Cw / 2, GL + 50), 'Saum: 1 cm, dann 1,5 cm umbügeln, 13 mm absteppen');
    out.push({
      id: 'hem', title: 'Saum nähen', tech: ['saum', 'absteppen'],
      goal: 'Die Unterkante ist rundum sauber abgeschlossen.',
      action: 'Bügle die Saumzugabe erst 10 mm, dann 15 mm nach links um und stecke sie fest. Steppe von Beleg zu Beleg 13 mm über der Unterkante ab.',
      stitch: 'Geradstich 3,5 mm', sa: '25 mm (10 + 15)',
      check: 'Der Saum ist überall gleich breit, die Seitennähte liegen flach im Saum.',
      mistake: { problem: 'Saum verdreht sich an den Seitennähten.', avoid: 'Versäuberte Nahtzugaben im Saum nach hinten legen und mit einer Nadel fixieren.' },
      scene: sc.done(40), doctor: ['naht-wellt'],
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'rs', 0, 0, { sa: false });
    sc.stitch([pt(-EXT + 6, fnd), pt(-EXT + 6, GL - 2)], true);
    sc.stitch([pt(-EXT + FACING - 4, fnd + 20), pt(-EXT + FACING - 4, GL - 2)], true);
    sc.label(pt(FACING + 30, fnd + 120), 'Vorderkante 6 mm + Belegkante absteppen', 'start');
    out.push({
      id: 'front-edge', title: 'Vorderkante und Beleg absteppen', tech: ['absteppen'],
      goal: 'Der Beleg ist fixiert und kann nicht herausrutschen – typisch Workwear: zwei sichtbare Steppnähte.',
      action: 'Bügle die Vorderkante scharf. Steppe von rechts 6 mm neben der Vorderkante vom Kragen bis zum Saum. Steppe eine zweite Naht so, dass sie innen die Belegkante fasst (ca. 6,5 cm von der Kante).',
      stitch: 'Geradstich 3,5 mm, Topstitch-Garn', sa: '–',
      check: 'Beide Vorderkanten sehen gleich aus, die innere Naht hat den Beleg überall erfasst.',
      mistake: { problem: 'Innere Naht verfehlt den Beleg.', avoid: 'Belegkante innen mit Nadeln von rechts markieren und an den Nadeln entlang steppen.' },
      scene: sc.done(40), doctor: ['naht-schief'],
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'rs', 0, 0, { sa: false });
    for (const y of d.buttons) sc.edgeLine([pt(0, y - 11), pt(0, y + 11)]);
    sc.label(pt(30, d.buttons[0] - 20), `${d.buttons.length} Knopflöcher senkrecht auf der vorderen Mitte`, 'start');
    out.push({
      id: 'buttonholes', title: 'Knopflöcher nähen', tech: ['knopfloch'],
      goal: 'Die linke Vorderseite (getragen) hat Knopflöcher an den markierten Stellen.',
      action: `Übertrage die Knopflochmarken vom Schnitt mit Kreide auf das linke Vorderteil (getragen) und nähe dort ${d.buttons.length} senkrechte [[Knopfloch|Knopflöcher]] auf der vorderen Mitte, 22 mm lang. Erst ein Probeknopfloch auf einem Reststück mit Einlage! Mit dem Pfeiltrenner öffnen.`,
      stitch: 'Knopflochprogramm der Maschine', sa: '–',
      check: 'Der Knopf geht mit leichtem Druck durch das Knopfloch.',
      mistake: { problem: 'Beim Aufschneiden über das Ende hinaus geschnitten.', avoid: 'Eine Stecknadel quer ans Ende des Knopflochs stecken, dann vom anderen Ende her aufschneiden.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    nat(sc, 'front', 'rs', 0, 0, { sa: false });
    for (const y of d.buttons) sc.hw(pt(0, y), 'button', 0, 20);
    if (pockets === 'flap') sc.hw(pt(pX + pw / 2, pTop + 22), 'button', 0, 18);
    sc.label(pt(30, d.buttons[0] - 20), 'Knöpfe auf das rechte Vorderteil', 'start');
    out.push({
      id: 'buttons', title: 'Knöpfe annähen und fertig bügeln', tech: ['knopfloch', 'buegeln'],
      goal: 'Die Jacke ist fertig.',
      action: `Lege das linke Vorderteil (mit Knopflöchern) über das rechte, vordere Mitten aufeinander. Stich eine Stecknadel durch die Mitte jedes Knopflochs ins rechte Vorderteil und markiere die Stelle mit Kreide. Nähe dort die Knöpfe mit doppeltem Allesnäher (oder Knopflochgarn) an, mit 2–3 mm Stiel.${pockets === 'flap' ? ' Pattenknöpfe: Patte herunterklappen und genauso durch das Knopfloch markieren.' : ''} Zum Schluss alles bügeln.` + (pockets === 'flap' ? ' Patten-Knöpfe auf die Taschen.' : '') + ' Alles noch einmal bügeln.',
      stitch: 'Von Hand, doppelter Faden', sa: '–',
      check: 'Geschlossen liegen die Vorderkanten bündig übereinander, nichts zieht schräg.',
      mistake: { problem: 'Knopf zu fest angenäht – Leiste wellt sich.', avoid: 'Einen Zahnstocher zwischen Knopf und Stoff legen, darüber nähen, danach den Faden unter dem Knopf umwickeln (Stiel).' },
      scene: sc.done(40),
    });
  }
  return out;
}

function mockup(p: Params): string {
  const d = draftShirt(p);
  const col = str(p, 'color'), thr = threadOf(p, col), hw = hwColor(str(p, 'hardware'));
  const pockets = str(p, 'pockets');
  const { Cw, GL, SP, HPS, arm, neckF, capH, bw, hw: hh, SLb, fnd, pX, pTop, pw, ph } = d;
  const id = 'os' + Math.random().toString(36).slice(2, 6);
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  const R = (a: P[]) => a; const L = (a: P[]) => a.map((q) => pt(-q.x, q.y));
  const body = [pt(-EXT, fnd), ...neckF, SP, ...arm, pt(Cw, GL), pt(-EXT, GL)];
  // Ärmel: Kugelmitte am Schulterpunkt, hängt schräg nach unten
  const u = norm(sub(SP, HPS));
  const a0 = Math.atan2(u.y, u.x) + 0.95; // geneigter als die Schulter
  const sl = [pt(-bw, capH), ...d.capF.map((q) => pt(-q.x, q.y)).reverse(), ...d.capF, pt(hh, capH + SLb), pt(-hh, capH + SLb)];
  const place = (q: P) => { const r = rotate(q, a0 - Math.PI / 2); return add(SP, r); };
  const slR = sl.map(place);
  const cuffR = [pt(hh, capH + SLb), pt(hh, capH + SLb + CUFF_H), pt(-hh, capH + SLb + CUFF_H), pt(-hh, capH + SLb)].map(place);
  const minX = -Math.max(...slR.map((q) => q.x)) - 30, maxX = Math.max(...slR.map((q) => q.x), ...cuffR.map((q) => q.x)) + 30;
  const maxY = Math.max(GL, ...cuffR.map((q) => q.y)) + 50;
  const minY = -90;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(minX)} ${minY} ${f1(maxX - minX)} ${f1(maxY - minY)}" class="mockup" role="img" aria-label="Overshirt, Vorderansicht"><defs>${weaveDefs(id, col)}</defs>`;
  const st = `stroke="${shade(col, -0.6)}" stroke-width="2.2" stroke-linejoin="round"`;
  // Rückseite im Halsausschnitt
  s += `<path d="M${f1(-d.nw)} 0 Q0 ${f1(d.bnd + 8)} ${f1(d.nw)} 0 L${f1(d.nw * 0.6)} ${f1(fnd)} L${f1(-d.nw * 0.6)} ${f1(fnd)}Z" fill="${shade(col, -0.45)}"/>`;
  for (const side of [R, L]) {
    s += `<polygon points="${pp(side(slR))}" fill="url(#${id})" ${st}/>`;
    s += `<polygon points="${pp(side(cuffR))}" fill="url(#${id})" ${st}/>`;
    const sl1 = side([place(pt(hh - 6, capH + SLb - 6)), place(pt(-hh + 6, capH + SLb - 6))]);
    s += `<polyline points="${pp(sl1)}" fill="none" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  }
  // Körper: linke Seite (getragen) liegt oben → erst rechte Hälfte (Bildschirm links)
  s += `<polygon points="${pp(L(body))}" fill="url(#${id})" ${st}/>`;
  s += `<polygon points="${pp(R(body))}" fill="url(#${id})" ${st}/>`;
  // Steppnähte
  for (const side of [L, R]) {
    s += `<polyline points="${pp(side(d.arm.map((q) => pt(q.x - 6, q.y))))}" fill="none" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
    s += `<line x1="${f1(side([pt(0, GL - 13)])[0].x)}" y1="${f1(GL - 13)}" x2="${f1(side([pt(Cw, GL - 13)])[0].x)}" y2="${f1(GL - 13)}" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
    s += `<polyline points="${pp(side([HPS, SP].map((q) => pt(q.x, q.y + 6))))}" fill="none" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  }
  s += `<line x1="${f1(-EXT + 6)}" y1="${f1(fnd)}" x2="${f1(-EXT + 6)}" y2="${f1(GL)}" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  s += `<line x1="${f1(-EXT + FACING - 4)}" y1="${f1(fnd + 20)}" x2="${f1(-EXT + FACING - 4)}" y2="${f1(GL - 14)}" stroke="${thr}" stroke-width="1.6" stroke-dasharray="6 4" opacity=".8"/>`;
  // Taschen
  if (pockets !== 'none') for (const side of [R, L]) {
    const pk = side([pt(pX, pTop), pt(pX + pw, pTop), pt(pX + pw, pTop + ph - 14), pt(pX + pw - 14, pTop + ph), pt(pX + 14, pTop + ph), pt(pX, pTop + ph - 14)]);
    s += `<polygon points="${pp(pk)}" fill="url(#${id})" ${st}/><polyline points="${pp(side([pt(pX + 3, pTop), pt(pX + 3, pTop + ph - 15), pt(pX + 15, pTop + ph - 3), pt(pX + pw - 15, pTop + ph - 3), pt(pX + pw - 3, pTop + ph - 15), pt(pX + pw - 3, pTop)]))}" fill="none" stroke="${thr}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    if (pockets === 'flap') {
      const fl = side([pt(pX - 2, pTop - 15), pt(pX + pw + 2, pTop - 15), pt(pX + pw + 2, pTop + 25), pt(pX + pw / 2, pTop + 40), pt(pX - 2, pTop + 25)]);
      s += `<polygon points="${pp(fl)}" fill="url(#${id})" ${st}/><polygon points="${pp(fl)}" fill="#000" opacity=".06"/>`;
      const bc = side([pt(pX + pw / 2, pTop + 22)])[0];
      s += `<circle cx="${f1(bc.x)}" cy="${f1(bc.y)}" r="8" fill="${hw.base}" stroke="#000"/>`;
    }
  }
  // Kragen
  for (const side of [R, L]) {
    const cl = side([HPS, pt(d.nw * 0.2, fnd * 0.55), pt(-EXT + 2, fnd), pt(d.nw * 0.75, fnd + 55), pt(SP.x * 0.62, d.SP.y * 0.6 + 16)]);
    s += `<polygon points="${pp(cl)}" fill="url(#${id})" ${st}/><polygon points="${pp(cl)}" fill="#fff" opacity=".07"/>`;
  }
  // Knöpfe
  for (const y of d.buttons) s += `<circle cx="0" cy="${f1(y)}" r="9" fill="${hw.base}" stroke="#000" stroke-width="1"/><circle cx="-2.5" cy="${f1(y - 2.5)}" r="1.4" fill="${hw.hi}"/><circle cx="2.5" cy="${f1(y + 2.5)}" r="1.4" fill="${hw.hi}"/>`;
  s += `<text x="${f1((minX + maxX) / 2)}" y="${f1(maxY - 14)}" text-anchor="middle" font-size="26" font-family="Archivo Narrow, sans-serif" fill="#555">Flachzeichnung aus deinem Schnitt · ${de((4 * Cw) / 10)} cm Brustweite</text>`;
  return s + '</svg>';
}

export const overshirt: PatternDef = {
  id: 'overshirt', nr: '03', title: 'Overshirt', subtitle: 'Hemdjacke im Workwear-Stil: Passe, Kragen, Brusttaschen, überschnittene Schulter.',
  category: 'Bekleidung', level: 2, levelLabel: 'Mittel bis fortgeschritten', hours: '8–12 h',
  intro: 'Dein erstes Kleidungsstück. Die überschnittene Schulter und die Manschette ohne Schlitz machen es einfacher als ein Hemd – trotzdem lernst du Kragen, Passe, Ärmel und Knopflöcher. Der Schnitt wird aus deiner Größe oder deinen Körpermaßen konstruiert.',
  techniques: ['zuschnitt', 'einlage', 'aufgesetzte-tasche', 'passe', 'kappnaht', 'versaeubern', 'kragen', 'aermel', 'manschette', 'saum', 'knopfloch', 'absteppen'],
  sizeSource: SIZE_SOURCE,
  params: [
    { key: 'size', label: 'Konfektionsgröße', group: 'size', type: 'select', options: [...SIZES.map((s) => ({ value: String(s), label: `${s} (Brust ca. ${de(bodyFor(s).chest / 10)} cm)` })), { value: 'custom', label: 'Eigene Maße' }], help: 'Füllt die Körpermaße unten vor. Danach kannst du jedes Maß anpassen.' },
    { key: 'chest', label: 'Brustumfang', group: 'body', type: 'number', min: 780, max: 1400, unit: 'cm', shared: true, help: 'Waagerecht über die stärkste Stelle, Arme hängen.' },
    { key: 'neck', label: 'Halsumfang', group: 'body', type: 'number', min: 320, max: 520, unit: 'cm', shared: true, help: 'Am Halsansatz, ein Finger Luft.' },
    { key: 'shoulder', label: 'Schulterbreite', group: 'body', type: 'number', min: 380, max: 600, unit: 'cm', shared: true, help: 'Über den Rücken von Schulterknochen zu Schulterknochen.' },
    { key: 'arm', label: 'Armlänge', group: 'body', type: 'number', min: 520, max: 760, unit: 'cm', shared: true, help: 'Schulterknochen bis Handgelenk, Arm leicht gebeugt.' },
    { key: 'wrist', label: 'Handgelenk', group: 'body', type: 'number', min: 140, max: 240, unit: 'cm', shared: true },
    { key: 'height', label: 'Körperhöhe', group: 'body', type: 'number', min: 1500, max: 2100, unit: 'cm', shared: true, help: 'Bestimmt die Grundlänge.' },
    { key: 'fit', label: 'Passform', group: 'variant', type: 'select', options: Object.entries(FITS).map(([k, v]) => ({ value: k, label: `${v.label} (+${v.ease / 10} cm Brust)` })) },
    { key: 'pockets', label: 'Brusttaschen', group: 'variant', type: 'select', options: [{ value: 'none', label: 'keine' }, { value: 'patch', label: 'aufgesetzt' }, { value: 'flap', label: 'aufgesetzt mit Patte' }] },
    { key: 'lenAdd', label: 'Länge ±', group: 'dims', type: 'number', min: -100, max: 150, unit: 'cm', step: 0.5 },
    { key: 'sleeveAdd', label: 'Ärmellänge ±', group: 'dims', type: 'number', min: -60, max: 80, unit: 'cm', step: 0.5 },
    ...lookParams({ hardware: true }),
  ],
  defaults: { size: '50', ...(() => { const b = bodyFor(50); return { chest: b.chest, neck: b.neck, shoulder: b.shoulder, arm: b.arm, wrist: b.wrist, height: b.height }; })(), fit: 'regular', pockets: 'flap', lenAdd: 0, sleeveAdd: 0, color: '#4B5534', thread: '#D9A441', hardware: 'brass' },
  onParam(key, p) {
    if (key === 'size' && p.size !== 'custom') { const b = bodyFor(Number(p.size)); return { ...p, chest: b.chest, neck: b.neck, shoulder: b.shoulder, arm: b.arm, wrist: b.wrist, height: b.height }; }
    if (['chest', 'neck', 'shoulder', 'arm', 'wrist', 'height'].includes(key)) return { ...p, size: 'custom' };
    return p;
  },
  build, mockup,
};
