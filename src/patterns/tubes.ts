// Muster 05 Packsack (Outdoor, Einsteiger) und 06 Lenkerrolle (Fahrrad, Einsteiger+)
// Beide aus einem Schlauch (Mantel) mit Rollverschluss. Mantelbreite = Umfang π·Ø.
import { pt, arc } from '../core/geom';
import { Piece } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { num, str, bool } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, shade, hwColor, de, weaveDefs } from './common';
import { rect, web, SA } from './gear';

const HEM = 40; // 2 × 20 mm
const ROLL = 180;

function circle(id: string, name: string, material: Piece['material'], count: number, d: number): Piece {
  const r = d / 2;
  const pts = arc(pt(r, r), r, -Math.PI / 2, (3 * Math.PI) / 2, 96);
  const U = Math.PI * d;
  return {
    id, name, material, count,
    edges: [{ id: 'rim', pts, sa: SA, name: 'Rundum (an den Mantel)' }],
    notches: [0, 0.25, 0.5, 0.75].map((k) => ({ edge: 'rim', at: U * k + 0.01 })),
    grain: [pt(r, r * 0.45), pt(r, r * 1.55)], marks: [], labelAt: pt(r, r),
  };
}

function tubeSteps(pieces: Piece[], o: { U: number; Lm: number; bothEnds: boolean; base: boolean; D: number; straps: boolean }): Step[] {
  const { U, Lm } = o;
  const S = () => new SceneBuilder(pieces);
  const out: Step[] = [];
  {
    const sc = S();
    sc.piece('body', 'rs', U / 2, Lm / 2);
    if (o.base) sc.piece('base', 'rs', U + 60 + o.D / 2, o.D / 2);
    sc.label(pt(U / 2, -40), 'Mantel');
    if (o.base) sc.label(pt(U + 60 + o.D / 2, -40), 'Boden');
    out.push({
      id: 'cut', title: 'Zuschneiden und Gurtband versiegeln', tech: ['zuschnitt', 'knipsen', 'gurtband'],
      goal: 'Alle Teile liegen bereit, die Knipse sind gesetzt, nichts franst.',
      action: `Schneide den Mantel${o.base ? ' und den runden Boden' : ''} zu, Fadenlauf parallel zur Webkante. Setze die [[Knips|Knipse]] (5 mm)${o.base ? ': unten drei im Abstand eines Viertel-Umfangs – die spätere Längsnaht wird der vierte' : ''}. Schneide die Gurtbänder laut Teileliste ab und schmilz jede Schnittkante kurz mit dem Feuerzeug an.`,
      check: 'Der Mantel ist ein Rechteck mit Knipsen oben und unten. Gurtbandenden sind glatt und hart.',
      mistake: { problem: o.base ? 'Mantel zu schmal geschnitten – der Boden passt nicht.' : 'Mantel zu schmal – die Rolle wird zu dünn, die Säume treffen sich nicht.', avoid: 'Kontrollquadrat im Ausdruck nachmessen und an der durchgezogenen Linie schneiden.' },
      scene: sc.done(50), doctor: ['schief-zugeschnitten', 'gurt-franst'],
    });
  }
  {
    const sc = S();
    sc.piece('body', 'rs', U / 2, Lm / 2);
    const ends = o.bothEnds ? [0, Lm] : [0];
    for (const y of ends) for (const x of [U / 4, (3 * U) / 4]) { const up = y === 0; sc.webbing([pt(x, up ? 30 : y - 30), pt(x, up ? -70 : y + 70)], 25, `tab${x}${y}`); sc.hw(pt(x, up ? -80 : y + 80), x < U / 2 ? 'buckle-m' : 'buckle-f', up ? -90 : 90, 25); }
    sc.label(pt(U / 2, -110), 'Gurt mit Schnalle an die Knipse, Schnalle zeigt nach außen');
    out.push({
      id: 'tabs', title: 'Verschlussgurte auf den Saum nähen', tech: ['schnallen', 'box-x'],
      goal: 'An der Rollkante sitzen Stecker und Buchse genau gegenüber und halten Zug aus.',
      action: `Fädle Stecker und Buchse auf ihre Gurtstücke und lege jedes Stück doppelt. Lege es senkrecht auf die rechte Seite des fertigen Saums, mittig über einen Knips: die offenen Enden 3 cm tief auf dem Saum, die Schnalle steht über die Kante hinaus. Nähe die 3 cm mit einer [[Box-X-Naht]] durch alle Saumlagen fest${o.bothEnds ? ' – an beiden Rollkanten' : ''}.`,
      stitch: 'Geradstich 3 mm, Box-X 2 × 2,5 cm', sa: '–',
      check: 'Stecker links, Buchse rechts – im Abstand eines halben Umfangs.',
      mistake: { problem: 'Box-X reißt aus.', avoid: 'Immer durch alle Saumlagen nähen und Anfang und Ende verriegeln.' },
      scene: sc.done(60),
    });
  }
  {
    const sc = S();
    sc.piece('body', 'ws', U / 2, Lm / 2, { flip: true });
    sc.fold(pt(0, 0), pt(U, 0));
    sc.stitch([pt(0, 17), pt(U, 17)], true);
    if (o.bothEnds) { sc.fold(pt(0, Lm), pt(U, Lm)); sc.stitch([pt(0, Lm - 17), pt(U, Lm - 17)], true); }
    sc.label(pt(U / 2, -40), '2 × 20 mm nach links umschlagen, 17 mm absteppen');
    out.push({
      id: 'hem', title: o.bothEnds ? 'Beide Rollkanten säumen' : 'Rollkante säumen', tech: ['saum', 'absteppen'],
      goal: 'Feste Kanten, um die sich der Stoff sauber rollen lässt.',
      action: `Schlage die Oberkante${o.bothEnds ? ' und die Unterkante' : ''} 20 mm und noch einmal 20 mm zur linken Seite um und steppe 17 mm von der Kante ab.`,
      stitch: 'Geradstich 3,5 mm', sa: '2 × 20 mm',
      check: 'Der Saum ist gleichmäßig breit und liegt flach.',
      mistake: { problem: 'Saum wellt sich.', avoid: 'Mit Klammern alle 6 cm fixieren, bei Synthetik nur mit dem Fingernagel falzen statt heiß zu bügeln.' },
      scene: sc.done(50), doctor: ['naht-wellt'],
    });
  }
  if (o.straps) {
    const sc = S();
    sc.piece('body', 'rs', U / 2, Lm / 2);
    for (const y of [Lm / 2 - (Lm - 2 * ROLL) * 0.35, Lm / 2, Lm / 2 + (Lm - 2 * ROLL) * 0.35]) {
      sc.webbing([pt(U / 2 - 60, y), pt(U / 2 + 60, y)], 25, 'st' + y);
      sc.stitch([pt(U / 2 - 8, y - 12), pt(U / 2 + 8, y - 12), pt(U / 2 + 8, y + 12), pt(U / 2 - 8, y + 12), pt(U / 2 - 8, y - 12), pt(U / 2 + 8, y + 12), pt(U / 2 - 8, y + 12), pt(U / 2 + 8, y - 12)], true);
    }
    sc.label(pt(U / 2, -40), 'Klettgurte quer in die Mantelmitte, mittig Box-X');
    out.push({
      id: 'straps', title: 'Lenkergurte aufnähen', tech: ['box-x', 'gurtband'],
      goal: 'Die Rolle lässt sich mit drei Klettgurten an Lenker und Steuerrohr befestigen.',
      action: 'Lege die drei Klettgurte parallel zu den Rollkanten (sie laufen später um den Lenker) auf die rechte Seite des Mantels, mittig über die Markierungen – das ist die Seite gegenüber der späteren Längsnaht. Lege unter jede Stelle auf die linke Seite einen Verstärkungsflicken (Reststoff, 4 × 4 cm). Nähe jeden Gurt in seiner Mitte mit einer [[Box-X-Naht]] (2,5 × 2,5 cm) durch Gurt, Mantel und Flicken. Die Gurtenden bleiben frei.',
      stitch: 'Geradstich 3 mm, Box-X', sa: '–',
      check: 'Die äußeren Gurte liegen im Abstand deines Lenkers, der mittlere passt ums Steuerrohr.',
      mistake: { problem: 'Gurt im Rollbereich – er stört beim Rollen.', avoid: 'Gurte nur zwischen den Rollbereichen (Markierung) aufnähen.' },
      scene: sc.done(50), doctor: ['naht-reisst'],
    });
  }
  {
    const sc = S();
    sc.piece('body', 'ws', U / 2, Lm / 2, { alpha: 0.95 });
    sc.stitch([pt(U - 10, 0), pt(U - 10, Lm)]);
    sc.curveArrow(pt(-30, Lm * 0.4), pt(U - 30, Lm * 0.4), -0.25, true);
    sc.label(pt(U / 2, Lm + 40), 'Längskanten rechts auf rechts, zum Schlauch nähen');
    out.push({
      id: 'seam', title: 'Mantel zum Schlauch schließen', tech: ['rechts-auf-rechts', 'kappnaht'],
      goal: 'Aus dem Rechteck wird ein Schlauch.',
      action: `${o.straps ? 'Rolle die freien Enden der Klettgurte eng zur Gurtmitte und klammere sie fest – nichts darf in die Nahtzugabe reichen. ' : ''}Falte den Mantel [[rechts auf rechts]], so dass die beiden Längskanten bündig aufeinanderliegen (Säume genau übereinander). Nähe die Längsnaht. Lege beide Nahtzugaben zur Seite und steppe sie 6 mm neben der Naht von rechts fest ([[Kappnaht|falsche Kappnaht]]).`,
      stitch: 'Geradstich 3 mm · Absteppen 3,5 mm', sa: '10 mm',
      check: 'Die Säume treffen sich an der Naht ohne Stufe.',
      mistake: { problem: 'Säume versetzt – die Rollkante wird schief.', avoid: 'Zuerst die Säume genau aufeinanderstecken, dann zur anderen Seite.' },
      scene: sc.done(50), doctor: ['stoff-schiebt'],
    });
  }
  if (o.base) {
    const sc = S();
    sc.piece('base', 'rs', o.D / 2, o.D / 2);
    sc.stitch(arc(pt(o.D / 2, o.D / 2), o.D / 2, 0, Math.PI * 2, 64));
    sc.label(pt(o.D / 2, o.D + 34), 'Knipse treffen: Mantel ¼ ½ ¾ auf Boden ¼ ½ ¾');
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 - Math.PI / 2; sc.cut([pt(o.D / 2 + (o.D / 2 + 2) * Math.cos(a), o.D / 2 + (o.D / 2 + 2) * Math.sin(a)), pt(o.D / 2 + (o.D / 2 + 14) * Math.cos(a), o.D / 2 + (o.D / 2 + 14) * Math.sin(a))]); }
    out.push({
      id: 'base', title: 'Boden einsetzen', tech: ['boden-einsetzen', 'knipsen'],
      goal: 'Der Sack hat einen runden, flachen Boden.',
      action: 'Schneide die Nahtzugabe des Mantels unten alle 1,5 cm bis 3 mm vor die Nählinie ein. Lass den Schlauch auf links und stecke den Boden [[rechts auf rechts]] hinein: die vier Bodenknipse auf die vier Mantelknipse (Längsnaht = ein Knips), dann dazwischen. Nähe mit dem Mantel oben rundherum.',
      stitch: 'Geradstich 2,8 mm, langsam, alle 2 cm nachrichten', sa: '10 mm',
      check: 'Keine Falten im Boden, der Kreis ist gleichmäßig rund.',
      mistake: { problem: 'Am Ende bleibt Mantel übrig.', avoid: 'Viertel für Viertel stecken – dann verteilt sich die Länge von selbst.' },
      scene: sc.done(50), doctor: ['boden-schief', 'stoff-schiebt'],
    });
  }
  {
    const sc = S();
    const w = o.bothEnds ? Lm - 2 * ROLL : U / 2;
    sc.rect(0, 0, w, o.D, 'outer', 'rs', { key: 'final' });
    sc.rect(-40, -10, 40, o.D + 20, 'outer', 'rs', { key: 'r1' });
    if (o.bothEnds) sc.rect(w, -10, 40, o.D + 20, 'outer', 'rs', { key: 'r2' });
    sc.label(pt(w / 2, o.D + 40), 'Wenden, mindestens dreimal einrollen, Schnalle schließen');
    out.push({
      id: 'finish', title: 'Wenden und testen', tech: ['wenden', 'schnallen'],
      goal: 'Dein Teil ist fertig und dicht verschließbar.',
      action: `${o.base ? 'Wasserdicht: Streiche jetzt, solange der Sack noch auf links ist, Längs- und Bodennaht innen mit Nahtdichtmittel und lass es laut Packung trocknen. ' : ''}Wende den Schlauch auf rechts. ${o.bothEnds ? 'Stopfe Schlafsack oder Jacke durch ein offenes Ende hinein. ' : 'Pack ihn. '}Lege die Rollkante flach, so dass die beiden Gurte an den Seiten liegen, rolle mindestens dreimal ein und schließe die Schnalle${o.bothEnds ? ' – an beiden Enden' : ''}.`,
      check: 'Gefüllt und geschlossen hält der Verschluss auch kopfüber.',
      mistake: { problem: 'Verschluss geht unter Last auf.', avoid: 'Eng und mindestens dreimal rollen; die Schnalle nicht über eine halbe Rolle schließen.' },
      scene: sc.done(50),
    });
  }
  const ord = ['cut', 'hem', 'tabs', 'straps', 'seam', 'base', 'finish'];
  return out.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id));
}

function cylMock(p: Params, D: number, L: number, horizontal: boolean, caption: string): string {
  const col = str(p, 'color'), thr = threadOf(p, col), hw = hwColor(str(p, 'hardware'));
  const id = 'cy' + Math.random().toString(36).slice(2, 6);
  const W = horizontal ? L + 260 : D + 200, H = horizontal ? D + 220 : L + 260;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="mockup" role="img" aria-label="${caption}"><defs>${weaveDefs(id, col)}</defs>`;
  if (horizontal) {
    const x0 = 130, y0 = 90;
    s += `<rect x="${x0}" y="${y0}" width="${L}" height="${D}" rx="${D * 0.25}" fill="url(#${id})" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
    for (const x of [x0 - 70, x0 + L]) s += `<rect x="${x}" y="${y0 + D * 0.15}" width="70" height="${D * 0.7}" rx="12" fill="${shade(col, -0.2)}" stroke="${shade(col, -0.6)}" stroke-width="2"/><line x1="${x + 23}" x2="${x + 23}" y1="${y0 + D * 0.15}" y2="${y0 + D * 0.85}" stroke="${shade(col, -0.5)}" stroke-width="2"/><line x1="${x + 46}" x2="${x + 46}" y1="${y0 + D * 0.15}" y2="${y0 + D * 0.85}" stroke="${shade(col, -0.5)}" stroke-width="2"/>`;
    for (const x of [x0 - 35, x0 + L + 35]) s += `<rect x="${x - 13}" y="${y0 - 12}" width="26" height="28" rx="3" fill="${hw.base}" stroke="#000"/>`;
    for (const k of [0.2, 0.5, 0.8]) s += `<rect x="${x0 + L * k - 12}" y="${y0 - 34}" width="24" height="${D + 68}" fill="#1F2022"/>`;
    s += `<line x1="${x0 + 10}" x2="${x0 + L - 10}" y1="${y0 + D - 10}" y2="${y0 + D - 10}" stroke="${thr}" stroke-dasharray="5 3" stroke-width="1.6"/>`;
  } else {
    const x0 = 100, y0 = 150;
    s += `<rect x="${x0}" y="${y0}" width="${D}" height="${L}" rx="${D * 0.12}" fill="url(#${id})" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
    s += `<ellipse cx="${x0 + D / 2}" cy="${y0 + L}" rx="${D / 2}" ry="${D * 0.12}" fill="${shade(col, -0.35)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
    s += `<rect x="${x0 - 8}" y="${y0 - 90}" width="${D + 16}" height="90" rx="10" fill="${shade(col, -0.15)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
    for (const k of [30, 60]) s += `<line x1="${x0 - 8}" x2="${x0 + D + 8}" y1="${y0 - k}" y2="${y0 - k}" stroke="${shade(col, -0.5)}" stroke-width="2"/>`;
    s += `<path d="M${x0 - 8} ${y0 - 45}c-30 -10 -30 -70 ${D / 2 + 8} -80c${D / 2 + 30} 10 ${D / 2 + 30} 70 ${D / 2 + 8} 80" fill="none" stroke="#1F2022" stroke-width="14"/><rect x="${x0 + D / 2 - 14}" y="${y0 - 140}" width="28" height="26" rx="3" fill="${hw.base}" stroke="#000"/>`;
    s += `<line x1="${x0 + D * 0.82}" x2="${x0 + D * 0.82}" y1="${y0 + 4}" y2="${y0 + L - 4}" stroke="${thr}" stroke-dasharray="5 3" stroke-width="1.6"/>`;
  }
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="20" font-family="Archivo Narrow, sans-serif" fill="#555">${caption}</text>`;
  return s + '</svg>';
}

// ---------- 05 Packsack ----------
function buildSack(p: Params): Draft {
  const D = num(p, 'D'), H = num(p, 'H');
  const U = Math.PI * D, Lm = H + ROLL;
  const body = rect('body', 'Mantel', 'outer', 1, U, Lm, { top: HEM, right: SA, bottom: SA, left: SA }, { top: 'Rollkante (Saum)', right: 'Längsnaht', bottom: 'Bodennaht', left: 'Längsnaht' },
    { notches: [{ edge: 'bottom', at: U / 4 }, { edge: 'bottom', at: U / 2 }, { edge: 'bottom', at: (3 * U) / 4 }, { edge: 'top', at: U / 4 }, { edge: 'top', at: (3 * U) / 4 }], marks: [{ kind: 'line', pts: [pt(0, ROLL), pt(U, ROLL)], label: 'Rollbereich' }] });
  const base: Piece = { ...circle('base', 'Boden', bool(p, 'contrastBase') ? 'contrast' : 'outer', 1, D) };
  const vol = (Math.PI * D * D / 4) * H / 1e6;
  const pieces = [body, base, web('tabM', 'Gurt Stecker', 130, 1, 'Gurtband 20–25 mm'), web('tabF', 'Gurt Buchse', 130, 1, 'Gurtband 20–25 mm')];
  return {
    prep: commonPrep(['Wasserdicht: Beschichtete Stoffe (z. B. PU-Nylon) mit der beschichteten Seite nach innen verarbeiten und die Nähte bei Bedarf innen mit Nahtdichtmittel streichen.']),
    pieces,
    seams: [
      { id: 'base', label: 'Boden-Umfang = Mantel unten', a: [{ piece: 'body', edge: 'bottom' }], b: [{ piece: 'base', edge: 'rim' }], ease: 0, tol: 1 },
      { id: 'side', label: 'Längsnaht links = rechts', a: [{ piece: 'body', edge: 'left' }], b: [{ piece: 'body', edge: 'right' }], ease: 0 },
    ],
    steps: tubeSteps(pieces, { U, Lm, bothEnds: false, base: true, D, straps: false }),
    sizeLabel: `Ø ${de(D / 10)} × ${de(H / 10)} cm, ${de(vol, 0)} l`,
    summary: [{ label: 'Volumen (gerollt)', value: `ca. ${de(vol, 0)} l` }, { label: 'Durchmesser', value: `${de(D / 10)} cm` }, { label: 'Höhe', value: `${de(H / 10)} cm + Rolle` }],
    notes: D < 100 ? ['Unter 10 cm Durchmesser lässt sich der Boden nur schwer einnähen.'] : [],
    materials: [
      { group: 'Stoff', name: 'Mantel: PU-beschichtetes Nylon (70–210D), Ripstop oder Cordura', qty: '', fabric: 'outer' },
      ...(bool(p, 'contrastBase') ? [{ group: 'Stoff' as const, name: 'Boden: robusterer Kontraststoff (Cordura 500D)', qty: '', fabric: 'contrast' as const }] : []),
      { group: 'Kurzwaren', name: 'Gurtband 20 oder 25 mm', qty: '26 cm' },
      { group: 'Hardware', name: 'Steckschnalle passend zum Gurtband', qty: '1' },
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher, Microtex- oder Jeansnadel 80/12–90/14', qty: '1 Spule' },
    ],
    tools: ['Nähmaschine', 'Stoffklammern (keine Nadeln in beschichteten Stoff)', 'Lineal, Kreide', 'Feuerzeug', 'Optional: Nahtdichtmittel'],
  };
}

export const packsack: PatternDef = {
  id: 'packsack', nr: '05', title: 'Packsack', subtitle: 'Wasserdichter Rolltop-Packsack mit rundem Boden – Größe aus dem Wunschvolumen.',
  category: 'Ausrüstung', level: 1, levelLabel: 'Einsteiger', hours: '1,5–2 h',
  intro: 'Der schnellste Weg zur eigenen Outdoor-Ausrüstung: ein Schlauch, ein Kreis, ein Rollverschluss. Du übst runde Böden einsetzen und Gurtband verarbeiten – das brauchst du später für jeden Rucksack.',
  techniques: ['zuschnitt', 'gurtband', 'schnallen', 'saum', 'kappnaht', 'boden-einsetzen', 'wenden'],
  params: [
    { key: 'D', label: 'Durchmesser', group: 'dims', type: 'number', min: 100, max: 350, unit: 'cm' },
    { key: 'H', label: 'Höhe (ohne Rolle)', group: 'dims', type: 'number', min: 150, max: 700, unit: 'cm' },
    { key: 'contrastBase', label: 'Boden in Kontrastfarbe', group: 'variant', type: 'bool' },
    ...lookParams({ hardware: true }),
  ],
  defaults: { D: 180, H: 400, contrastBase: true, color: '#8C3A23', thread: 'tone', hardware: 'black' },
  build: buildSack,
  mockup: (p) => cylMock(p, num(p, 'D'), num(p, 'H'), false, `Packsack Ø ${de(num(p, 'D') / 10)} cm · ca. ${de((Math.PI * num(p, 'D') ** 2 / 4) * num(p, 'H') / 1e6, 0)} l`),
  needs: {
    intro: 'Wie viel soll rein? Nahtwerk wählt einen Durchmesser, der gut in Rucksack und Packtasche passt, und berechnet die Höhe.',
    fields: [{ key: 'volume', label: 'Volumen', type: 'number', unit: 'l', help: 'Kulturzeug 3 l, Kleidung 8–15 l, Schlafsack 15–25 l.' }, { key: 'dia', label: 'Durchmesser (leer = automatisch)', type: 'number', unit: 'cm' }],
    defaults: { volume: 10, dia: '' },
    apply(input, p) {
      const V = Math.max(1, Math.min(40, Number(input.volume) || 10)) * 1e6;
      let D = Number(input.dia) ? Number(input.dia) * 10 : Math.cbrt((4 * V) / (Math.PI * 2.2));
      D = Math.max(100, Math.min(350, Math.round(D / 5) * 5));
      const H = Math.max(150, Math.min(700, Math.round(V / (Math.PI * D * D / 4) / 5) * 5));
      return { params: { ...p, D, H }, explain: [`${de(V / 1e6, 0)} l bei Ø ${de(D / 10)} cm → Höhe ${de(H / 10)} cm (plus ${de(ROLL / 10)} cm zum Rollen).`, 'Faustregel: Höhe ≈ 2,2 × Durchmesser lässt sich gut packen und rollen.'] };
    },
  },
};

// ---------- 06 Lenkerrolle ----------
function buildBar(p: Params): Draft {
  const D = num(p, 'D'), L = num(p, 'L');
  const U = Math.PI * D, Lm = L + 2 * ROLL;
  const body = rect('body', 'Mantel', 'outer', 1, U, Lm, { top: HEM, right: SA, bottom: HEM, left: SA }, { top: 'Rollkante 1 (Saum)', right: 'Längsnaht', bottom: 'Rollkante 2 (Saum)', left: 'Längsnaht' },
    { notches: [{ edge: 'top', at: U / 4 }, { edge: 'top', at: (3 * U) / 4 }, { edge: 'bottom', at: U / 4 }, { edge: 'bottom', at: (3 * U) / 4 }],
      marks: [{ kind: 'line', pts: [pt(0, ROLL), pt(U, ROLL)], label: 'Rollbereich' }, { kind: 'line', pts: [pt(0, Lm - ROLL), pt(U, Lm - ROLL)], label: 'Rollbereich' },
        ...[Lm / 2 - L * 0.35, Lm / 2, Lm / 2 + L * 0.35].map((y) => ({ kind: 'line' as const, pts: [pt(U / 2 - 60, y), pt(U / 2 + 60, y)], label: 'Klettgurt' }))] });
  const pieces = [body, web('tabM', 'Gurt Stecker', 130, 2, 'Gurtband 20 mm'), web('tabF', 'Gurt Buchse', 130, 2, 'Gurtband 20 mm'), web('velcro', 'Klettgurt', 400, 3, 'Klettband-Gurt 20–25 mm (Haken + Flausch, z. B. „One-Wrap“)')];
  const vol = (Math.PI * D * D / 4) * L / 1e6;
  return {
    prep: commonPrep(['Lenker vorher messen: freie Breite zwischen Bremshebeln und Schaltern (minus 2 cm) = maximale Rollenlänge.']),
    pieces,
    seams: [{ id: 'side', label: 'Längsnaht links = rechts', a: [{ piece: 'body', edge: 'left' }], b: [{ piece: 'body', edge: 'right' }], ease: 0 },
      { id: 'ends', label: 'Rollkanten gleich lang', a: [{ piece: 'body', edge: 'top' }], b: [{ piece: 'body', edge: 'bottom' }], ease: 0 }],
    steps: tubeSteps(pieces, { U, Lm, bothEnds: true, base: false, D, straps: true }),
    sizeLabel: `Ø ${de(D / 10)} × ${de(L / 10)} cm, ${de(vol, 0)} l`,
    summary: [{ label: 'Packlänge', value: `${de(L / 10)} cm` }, { label: 'Durchmesser', value: `${de(D / 10)} cm` }, { label: 'Volumen', value: `ca. ${de(vol, 0)} l` }],
    notes: L > 420 ? ['Über 42 cm stößt die Rolle bei vielen Lenkern an die Bremshebel.'] : [],
    materials: [
      { group: 'Stoff', name: 'Mantel: X-Pac, PU-Nylon 210D oder Cordura 500D', qty: '', fabric: 'outer' },
      { group: 'Kurzwaren', name: 'Gurtband 20 mm', qty: '52 cm' },
      { group: 'Kurzwaren', name: 'Klettband-Gurte 20–25 mm × 40 cm', qty: '3' },
      { group: 'Hardware', name: 'Steckschnallen 20 mm', qty: '2' },
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher, Jeansnadel 90/14', qty: '1 Spule' },
    ],
    tools: ['Nähmaschine', 'Stoffklammern', 'Lineal, Kreide', 'Feuerzeug', 'Maßband (Lenker messen)'],
  };
}

export const barroll: PatternDef = {
  id: 'lenkerrolle', nr: '06', title: 'Lenkerrolle', subtitle: 'Bikepacking-Rolle für den Lenker, an beiden Enden rollbar – Länge passend zu deinem Cockpit.',
  category: 'Ausrüstung', level: 1, levelLabel: 'Einsteiger+', hours: '2–3 h',
  intro: 'Fahrrad-Projekt Nummer eins: Schlafsack oder Jacke an den Lenker, wasserdicht, ohne Gestell. Die Länge kommt aus der freien Breite deines Lenkers.',
  techniques: ['zuschnitt', 'gurtband', 'schnallen', 'saum', 'box-x', 'kappnaht', 'wenden'],
  params: [
    { key: 'L', label: 'Packlänge', group: 'dims', type: 'number', min: 250, max: 480, unit: 'cm' },
    { key: 'D', label: 'Durchmesser', group: 'dims', type: 'number', min: 120, max: 250, unit: 'cm' },
    ...lookParams({ hardware: true }),
  ],
  defaults: { L: 360, D: 170, color: '#4B5534', thread: '#D9A441', hardware: 'black' },
  build: buildBar,
  mockup: (p) => cylMock(p, num(p, 'D'), num(p, 'L'), true, `Lenkerrolle ${de(num(p, 'L') / 10)} cm · Ø ${de(num(p, 'D') / 10)} cm`),
  needs: {
    intro: 'Miss die freie Breite deines Lenkers zwischen den Bremshebeln und gib an, was rein soll.',
    fields: [{ key: 'bar', label: 'Freie Lenkerbreite', type: 'number', unit: 'cm' }, { key: 'volume', label: 'Volumen', type: 'number', unit: 'l', help: 'Schlafsack komprimiert 6–10 l, Regenjacke 2–3 l.' }],
    defaults: { bar: 40, volume: 8 },
    apply(input, p) {
      const L = Math.max(250, Math.min(480, Math.round(((Number(input.bar) || 40) * 10 - 20) / 5) * 5));
      const V = Math.max(1, Number(input.volume) || 8) * 1e6;
      const D = Math.max(120, Math.min(250, Math.round(Math.sqrt((4 * V) / (Math.PI * L)) / 5) * 5));
      return { params: { ...p, L, D }, explain: [`Lenker ${de(Number(input.bar))} cm − 2 cm Luft → Packlänge ${de(L / 10)} cm.`, `${de(V / 1e6, 0)} l auf ${de(L / 10)} cm Länge → Durchmesser ${de(D / 10)} cm.`, ...(D >= 250 ? ['Volumen zu groß für die Lenkerbreite – Durchmesser auf 25 cm begrenzt.'] : [])] };
    },
  },
};

