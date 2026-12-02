// Muster 02 – Kulturbeutel (Dopp Kit), Ausrüstung mittel
// Konstruktion (Fertigmaße L × W × H, Bodenlänge × Tiefe × Höhe):
//   Teilbreite P = L + W (die Boxecken nehmen unten je W/2 weg)
//   Boxecken-Ausschnitt s = W/2 breit, über dem Bruch 2·s hoch → Bodennaht quer = 2·s = W
//   Außen: Oberteil (Höhe Hu) + Kontrastboden (Höhe Hl bis Ausschnitt) = H
import { pt, P } from '../core/geom';
import { Piece, Edge, rectEdges, sa4 } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { num, str, bool } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, weaveDefs, shade, hwColor, f1, de } from './common';

const SA = 10;

export function kitDims(p: Params) {
  const L = num(p, 'L'), W = num(p, 'W'), H = num(p, 'H');
  const s = W / 2, P = L + W;
  const Hl = Math.round(Math.max(25, H * 0.35));
  const Hu = H - Hl;
  return { L, W, H, s, P, Hl, Hu, Z: P + 2 * SA + 40 };
}

/** Teil mit Bruch unten und Boxecken-Ausschnitt (halbe Form). */
function boxedHalf(P: number, Hside: number, s: number): Edge[] {
  return [
    { id: 'top', pts: [pt(0, 0), pt(P, 0)], sa: SA, name: 'Oberkante' },
    { id: 'sideR', pts: [pt(P, 0), pt(P, Hside)], sa: SA, name: 'Seitennaht rechts' },
    { id: 'boxR', pts: [pt(P, Hside), pt(P - s, Hside)], sa: SA, name: 'Boxecke rechts (quer)' },
    { id: 'cutR', pts: [pt(P - s, Hside), pt(P - s, Hside + s)], sa: SA, name: 'Boxecke rechts (längs)' },
    { id: 'fold', pts: [pt(P - s, Hside + s), pt(s, Hside + s)], sa: 0, fold: true, name: 'Bodenmitte (Bruch)' },
    { id: 'cutL', pts: [pt(s, Hside + s), pt(s, Hside)], sa: SA, name: 'Boxecke links (längs)' },
    { id: 'boxL', pts: [pt(s, Hside), pt(0, Hside)], sa: SA, name: 'Boxecke links (quer)' },
    { id: 'sideL', pts: [pt(0, Hside), pt(0, 0)], sa: SA, name: 'Seitennaht links' },
  ];
}

function build(p: Params): Draft {
  const d = kitDims(p);
  const { L, W, H, s, P, Hl, Hu, Z } = d;
  const loop = bool(p, 'loop');
  const named = (e: Edge[], n: Record<string, string>) => e.map((x) => ({ ...x, name: n[x.id] ?? x.name }));

  const upper: Piece = {
    id: 'upper', name: 'Oberteil', material: 'outer', count: 2,
    edges: named(rectEdges(P, Hu, sa4(SA)), { top: 'Oberkante (Reißverschluss)', right: 'Seitennaht', bottom: 'Naht zum Boden', left: 'Seitennaht' }),
    notches: [{ edge: 'top', at: P / 2 }, { edge: 'bottom', at: P / 2 }],
    grain: [pt(P * 0.2, Hu * 0.2), pt(P * 0.2, Hu * 0.8)], marks: [], labelAt: pt(P * 0.55, Hu / 2),
  };
  const base: Piece = {
    id: 'base', name: 'Boden', material: 'contrast', count: 1,
    edges: boxedHalf(P, Hl, s).map((e) => (e.id === 'top' ? { ...e, name: 'Naht zum Oberteil' } : e)),
    notches: [{ edge: 'top', at: P / 2 }],
    grain: [pt(P * 0.5 - 40, (Hl + s) * 0.25), pt(P * 0.5 - 40, (Hl + s) * 0.25 + Math.min(80, (Hl + s) * 0.5))],
    marks: [], labelAt: pt(P / 2 + 20, (Hl + s) * 0.55),
  };
  const lining: Piece = {
    id: 'lining', name: 'Futter', material: 'lining', count: 1,
    edges: boxedHalf(P, H, s).map((e) => (e.id === 'top' ? { ...e, name: 'Oberkante (Reißverschluss)' } : e)),
    notches: [{ edge: 'top', at: P / 2 }, { edge: 'sideL', at: H * 0.25, fromEnd: true }, { edge: 'sideL', at: H * 0.25 + Math.min(110, H * 0.7), fromEnd: true }],
    grain: [pt(P * 0.2, H * 0.2), pt(P * 0.2, H * 0.2 + Math.min(120, H * 0.6))],
    marks: [{ kind: 'line', pts: [pt(12, H * 0.25), pt(12, H * 0.25 + Math.min(110, H * 0.7))], label: 'Wendeöffnung' }],
    labelAt: pt(P / 2 + 20, (H + s) * 0.5),
  };
  const ifUpper: Piece = { ...upper, id: 'if-upper', name: 'Einlage Oberteil', material: 'interfacing', notches: [], grain: upper.grain, note: 'Wie Oberteil zuschneiden.' };
  const ifBase: Piece = { ...base, id: 'if-base', name: 'Einlage Boden', material: 'interfacing', notches: [], note: 'Wie Boden zuschneiden (im Bruch).' };
  const zip: Piece = { id: 'zip', name: 'Reißverschluss', material: 'webbing', count: 1, edges: rectEdges(30, Z, sa4(0)), notches: [], marks: [], grain: [pt(15, 10), pt(15, 50)], notion: { width: 30, length: Z, label: `Spiral-Reißverschluss Größe 5, mind. ${de(Z / 10)} cm` } };
  const pieces = [upper, base, lining, ifUpper, ifBase, zip];
  if (loop) pieces.push({ id: 'loop', name: 'Griffschlaufe', material: 'webbing', count: 1, edges: rectEdges(25, 130, sa4(0)), notches: [], marks: [], grain: [pt(12, 10), pt(12, 50)], notion: { width: 25, length: 130, label: 'Gurtband 25 mm, 13 cm' } });

  const seams = [
    { id: 'upper-base', label: 'Oberteil unten = Boden oben', a: [{ piece: 'upper', edge: 'bottom' }], b: [{ piece: 'base', edge: 'top' }], ease: 0 },
    { id: 'side', label: 'Seitennaht außen (Oberteil + Boden) = Futter', a: [{ piece: 'upper', edge: 'right' }, { piece: 'base', edge: 'sideR' }], b: [{ piece: 'lining', edge: 'sideR' }], ease: 0 },
    { id: 'top', label: 'Oberkante außen = Futter', a: [{ piece: 'upper', edge: 'top' }], b: [{ piece: 'lining', edge: 'top' }], ease: 0 },
    { id: 'box-out', label: 'Boxecke außen: quer = längs (Bodentiefe)', a: [{ piece: 'base', edge: 'boxR' }, { piece: 'base', edge: 'boxR' }], b: [{ piece: 'base', edge: 'cutR' }, { piece: 'base', edge: 'cutR' }], ease: 0 },
    { id: 'box-in', label: 'Boxecke Futter = Boxecke außen', a: [{ piece: 'base', edge: 'boxR' }, { piece: 'base', edge: 'cutR' }], b: [{ piece: 'lining', edge: 'boxR' }, { piece: 'lining', edge: 'cutR' }], ease: 0 },
    { id: 'bottom', label: 'Bodenlänge außen = Futter', a: [{ piece: 'base', edge: 'fold' }], b: [{ piece: 'lining', edge: 'fold' }], ease: 0 },
    { id: 'zip', label: 'Reißverschluss = Oberkante + 2 × 1 cm Nahtzugabe + 2 × 2 cm Überstand', a: [{ piece: 'upper', edge: 'top' }], b: [{ piece: 'zip', edge: 'right' }], ease: 2 * SA + 40 },
  ];

  return {
    prep: commonPrep(), pieces, seams, steps: steps(pieces, d, loop),
    sizeLabel: `${de(L / 10)} × ${de(W / 10)} × ${de(H / 10)} cm`,
    summary: [
      { label: 'Bodenlänge', value: `${de(L / 10)} cm` },
      { label: 'Bodentiefe', value: `${de(W / 10)} cm` },
      { label: 'Höhe', value: `${de(H / 10)} cm` },
      { label: 'Öffnung oben', value: `${de(P / 10)} cm` },
      { label: 'Volumen ca.', value: `${de((L * W * H) / 1e6, 1)} l` },
    ],
    notes: [
      ...(W > H ? ['Die Tiefe ist größer als die Höhe – der Beutel wird sehr flach und breit. Prüfe die Maße.'] : []),
      ...(W < 60 ? ['Unter 6 cm Tiefe lassen sich die Boxecken schwer nähen.'] : []),
    ],
    materials: [
      { group: 'Stoff', name: 'Oberstoff: Canvas, Cordura oder gewachster Canvas', qty: '', fabric: 'outer' },
      { group: 'Stoff', name: 'Boden: Kontraststoff, robust (z. B. Cordura 500D oder fester Canvas – kein Kunstleder, es verträgt keine Bügeleinlage)', qty: '', fabric: 'contrast' },
      { group: 'Stoff', name: 'Futter: Baumwolle oder beschichtetes Nylon (abwaschbar; glänzende Seite = rechte Seite, nicht bügeln)', qty: '', fabric: 'lining' },
      { group: 'Einlage', name: 'Mittelschwere Bügeleinlage (z. B. gewebte Einlage)', qty: '', fabric: 'interfacing' },
      { group: 'Kurzwaren', name: 'Spiral-Reißverschluss (Nylon) Größe 5, fertig konfektioniert (für Anfänger einfacher als Meterware)', qty: `mind. ${de(Z / 10)} cm` },
      ...(loop ? [{ group: 'Kurzwaren' as const, name: 'Gurtband 25 mm (Griffschlaufe)', qty: '13 cm' }] : []),
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher; Jeansnadel 90/14 oder 100/16', qty: '1 Spule' },
    ],
    tools: ['Nähmaschine', 'Reißverschlussfuß', 'Stoffklammern (besser als Nadeln bei beschichtetem Futter)', 'Bügeleisen + Backpapier', 'Lineal, Kreide', 'Stoffschere', 'Feuerzeug (Gurtband versiegeln)'],
  };
}

function steps(pieces: Piece[], d: ReturnType<typeof kitDims>, loop: boolean): Step[] {
  const { P, H, Hl, Hu, s, W, L } = d;
  const S = () => new SceneBuilder(pieces);
  const out: Step[] = [];
  const gap = 40;

  // Flache Außenhülle (aufgeklappt) als Formen: Oberteil A, Boden, Oberteil B
  const flatOuter = (sc: SceneBuilder, x: number, y: number, side: 'rs' | 'ws', key = 'outer') => {
    const hb = 2 * Hl + 2 * s; // Bodenhöhe aufgeklappt
    sc.shape([pt(x, y), pt(x + P, y), pt(x + P, y + Hu), pt(x, y + Hu)], 'outer', side, { key: key + 'A' });
    const yb = y + Hu;
    sc.shape([pt(x, yb), pt(x + P, yb), pt(x + P, yb + Hl), pt(x + P - s, yb + Hl), pt(x + P - s, yb + Hl + 2 * s), pt(x + P, yb + Hl + 2 * s), pt(x + P, yb + hb), pt(x, yb + hb), pt(x, yb + Hl + 2 * s), pt(x + s, yb + Hl + 2 * s), pt(x + s, yb + Hl), pt(x, yb + Hl)], 'contrast', side, { key: key + 'B' });
    sc.shape([pt(x, yb + hb), pt(x + P, yb + hb), pt(x + P, yb + hb + Hu), pt(x, yb + hb + Hu)], 'outer', side, { key: key + 'C' });
    return { top: y, bottom: yb + hb + Hu, seam1: yb, seam2: yb + hb, mid: yb + Hl + s };
  };
  {
    const sc = S();
    sc.piece('upper', 'rs', P / 2, Hu / 2);
    sc.piece('upper', 'rs', P / 2, Hu * 1.5 + gap, { key: 'upper2' });
    sc.piece('base', 'rs', P / 2, 2 * Hu + 2 * gap + (Hl + s) / 2);
    sc.piece('lining', 'rs', P * 1.5 + gap, (H + s) / 2);
    sc.label(pt(P / 2, -22), '2× Oberteil · 1× Boden (Bruch)'); sc.label(pt(P * 1.5 + gap, -22), '1× Futter (Bruch)');
    out.push({
      id: 'cut', title: 'Zuschneiden', tech: ['zuschnitt', 'knipsen'],
      goal: 'Alle Teile liegen vor dir, Knipse sind gesetzt, die Ausschnitte für die Boxecken sind sauber.',
      action: 'Lege die Schnittteile mit dem Fadenlauf-Pfeil parallel zur Webkante. Schneide 2× Oberteil, 1× Boden und 1× Futter zu; Boden und Futter liegen mit der Unterkante im [[Bruch]] (Stoff falten, Bruchkante des Schnitts an die Faltkante). Schneide die Einlage mit den Schnittteilen von Oberteil und Boden zu. Alle [[Knips|Knipse]] 5 mm einschneiden und die Bodenmitte (Faltlinie) an beiden Enden mit einem Knips markieren.',
      check: 'Boden und Futter sind aufgeklappt doppelt so hoch wie im Schnitt. In der Mitte der linken und der rechten Schmalkante – dort, wo die Faltlinie auf die Kante trifft – ist je ein rechteckiger Ausschnitt.',
      mistake: { problem: 'Boden oder Futter nicht im Bruch geschnitten – zwei Hälften statt einem Teil.', avoid: 'Stoff falten, Bruchkante des Schnitts exakt an die Faltkante legen, erst dann schneiden.' },
      scene: sc.done(40), doctor: ['schief-zugeschnitten'],
    });
  }
  {
    const sc = S();
    sc.piece('upper', 'ws', P / 2, Hu / 2, { flip: true });
    sc.piece('if-upper', 'rs', P / 2 + 30, Hu / 2 - 30, { flip: true, alpha: 0.9 });
    sc.curveArrow(pt(P + 30, -30), pt(P - 10, Hu * 0.3), -0.4, true);
    sc.label(pt(P / 2, Hu + 34), 'Klebeseite (Punkte) auf die linke Stoffseite');
    out.push({
      id: 'interface', title: 'Einlage aufbügeln', tech: ['einlage', 'buegeln'],
      goal: 'Oberteile und Boden bekommen Stand – der Beutel fällt später nicht in sich zusammen.',
      action: 'Lege die [[Einlage]] mit der Klebeseite auf die linke Seite von Oberteilen und Boden. Backpapier darüber, Bügeleisen auf Wolle-Stufe ohne Dampf, je Stelle 10 Sekunden fest drücken, nicht schieben.',
      stitch: '–', sa: '–',
      check: 'Die Einlage haftet überall, keine Blasen, Kanten deckungsgleich.',
      mistake: { problem: 'Einlage klebt am Bügeleisen fest.', avoid: 'Klebeseite nach unten zum Stoff, Backpapier zwischen Bügeleisen und Einlage.' },
      scene: sc.done(40), doctor: ['einlage-blasen'],
    });
  }
  {
    const sc = S();
    sc.piece('base', 'rs', P / 2, Hu + 6 + (Hl + s) / 2);
    sc.piece('upper', 'ws', P / 2, Hu + 6 + Hu / 2, { flip: true, alpha: 0.92, sy: -1 });
    sc.stitch([pt(-4, Hu + 6), pt(P + 4, Hu + 6)]);
    sc.label(pt(P / 2, Hu - 18), 'Oberteil rechts auf rechts, Kanten oben bündig – hier nähen');
    sc.curveArrow(pt(P * 0.9, Hu * 0.2), pt(P * 0.9, Hu + 40), -0.4, true);
    out.push({
      id: 'upper-base', title: 'Oberteile an den Boden nähen', tech: ['rechts-auf-rechts', 'stecken'],
      goal: 'Aus drei Teilen wird eine lange Außenhülle: Oberteil – Boden – Oberteil.',
      action: 'Lege ein Oberteil [[rechts auf rechts]] an eine der beiden Längskanten des Bodens (die Kanten ohne Ausschnitt), Mittelknipse aufeinander. Nähen. Dann das zweite Oberteil genauso an die andere Längskante.',
      stitch: 'Geradstich, 2,8 mm, verriegeln', sa: '10 mm',
      check: 'Beide Oberteile hängen am Boden. Die Ausschnitte im Boden liegen genau an den Seitenkanten.',
      mistake: { problem: 'Oberteil steht seitlich über – die Seitennaht wird später stufig.', avoid: 'Mittelknipse zuerst stecken, dann beide Enden, dann dazwischen.' },
      scene: sc.done(40), doctor: ['stoff-schiebt'],
    });
  }
  {
    const sc = S();
    const r = flatOuter(sc, 0, 0, 'rs');
    sc.stitch([pt(0, r.seam1 + 4), pt(P, r.seam1 + 4)], true);
    sc.stitch([pt(0, r.seam2 - 4), pt(P, r.seam2 - 4)], true);
    sc.label(pt(P + 12, r.seam1 + 4), '4 mm absteppen', 'start'); sc.label(pt(P + 12, r.seam2 - 4), '4 mm absteppen', 'start');
    out.push({
      id: 'topstitch-base', title: 'Bodennähte absteppen', tech: ['absteppen', 'buegeln'],
      goal: 'Die Nahtzugaben liegen flach zum Boden, die Kante sieht sauber aus.',
      action: 'Bügle beide Nahtzugaben zum Boden hin. Steppe von rechts 4 mm neben der Naht auf dem Boden ab.',
      stitch: 'Geradstich, 3,2 mm', sa: '–',
      check: 'Zwei parallele Steppnähte auf dem Boden, die Nahtzugabe ist von hinten mitgefasst.',
      mistake: { problem: 'Steppnaht läuft auf das Oberteil statt auf den Boden.', avoid: 'Erst bügeln, dann absteppen – die Nahtzugabe zeigt dir, auf welcher Seite du nähst.' },
      scene: sc.done(40), doctor: ['naht-schief'],
    });
  }
  // Reißverschluss Seite 1
  {
    const sc = S();
    sc.piece('upper', 'rs', P / 2, Hu / 2, { key: 'outerA', notches: false });
    sc.zipper([pt(-20, 6), pt(P + 20, 6)], 26, 'zip', P * 0.85);
    sc.shape([pt(0, -4), pt(P, -4), pt(P, Hu * 0.85), pt(0, Hu * 0.85)], 'lining', 'ws', { key: 'linA', alpha: 0.88 });
    sc.stitch([pt(-20, 8), pt(P + 20, 8)]);
    sc.label(pt(P / 2, -30), 'Außen (rechts oben) · Reißverschluss (Zähne nach unten) · Futter (links oben)');
    out.push({
      id: 'zip1', title: 'Reißverschluss einnähen – Seite 1', tech: ['reissverschluss'],
      goal: 'Die erste Seite des Reißverschlusses sitzt zwischen Außenhülle und Futter.',
      action: 'Öffne den Reißverschluss zur Hälfte. Lege ein Oberteil mit der rechten Seite nach oben. Lege den Reißverschluss mit der Vorderseite (Seite mit dem Schiebergriff) nach unten darauf, äußere Bandkante bündig mit der Oberkante, an beiden Enden gleich weit überstehend. Lege eine Schmalkante des Futters mit der rechten Seite nach unten darauf, ebenfalls bündig. Mit Klammern fixieren und mit dem [[Reißverschlussfuß]] nähen.',
      stitch: 'Geradstich, 3 mm', sa: 'ca. 8 mm (3 mm neben der Zahnreihe)',
      check: 'Drei Lagen, eine Naht. Der Reißverschluss steht an beiden Enden gleich weit über (je ca. 2 cm).',
      mistake: { problem: 'Am Schieber wird die Naht krumm.', avoid: 'Nähe bis kurz vor den Schieber, lass die Nadel unten, hebe das Füßchen, schiebe den Schieber an der Nadel vorbei nach hinten und nähe weiter.' },
      scene: sc.done(46), doctor: ['rv-wellt'],
    });
  }
  {
    const sc = S();
    sc.piece('upper', 'rs', P / 2, Hu / 2 + 30, { key: 'outerA', notches: false });
    sc.zipper([pt(-20, 12), pt(P + 20, 12)], 26, 'zip', P * 0.85);
    sc.stitch([pt(0, 34), pt(P, 34)], true);
    sc.label(pt(P / 2, -16), 'Stoff vom Reißverschluss wegklappen, bügeln, 3 mm absteppen');
    out.push({
      id: 'zip1-top', title: 'Seite 1 umklappen und absteppen', tech: ['absteppen', 'reissverschluss'],
      goal: 'Der Stoff liegt flach neben der Zahnreihe, das Futter kann sich nicht im Schieber verfangen.',
      action: 'Klappe Außenstoff und Futter vom Reißverschluss weg, so dass sie links auf links liegen. Streiche die Kante flach (Baumwolle: mit wenig Hitze bügeln; beschichtetes Futter nicht bügeln) und steppe 3 mm neben der Kante durch alle Lagen ab.',
      stitch: 'Geradstich, 3,2 mm', sa: '–',
      check: 'Zwischen Stoffkante und Zähnen bleiben ca. 3 mm Abstand. Futter liegt glatt hinter dem Außenstoff.',
      mistake: { problem: 'Kunststoff-Zähne beim Bügeln geschmolzen.', avoid: 'Bügeleisen auf Synthetik-Stufe, Tuch darüberlegen, nicht direkt auf die Zahnreihe.' },
      scene: sc.done(46),
    });
  }
  {
    const sc = S();
    const r = flatOuter(sc, 0, 0, 'rs');
    sc.zipper([pt(-20, r.bottom - 4), pt(P + 20, r.bottom - 4)], 26, 'zip2', P * 0.5);
    sc.curveArrow(pt(P + 40, 20), pt(P + 40, r.bottom - 20), -0.25, true);
    sc.label(pt(P / 2, r.bottom + 34), 'Andere Kante an die andere Reißverschlussseite – genauso wie Seite 1');
    out.push({
      id: 'zip2', title: 'Reißverschluss einnähen – Seite 2', tech: ['reissverschluss'],
      goal: 'Außenhülle und Futter bilden jetzt je einen geschlossenen Ring um den Reißverschluss.',
      action: 'Lege die Außenhülle mit der rechten Seite nach oben. Klappe ihr freies Ende hoch, so dass die zweite Oberkante bündig an der freien Reißverschlusskante liegt: rechte Seite Außenstoff an der Vorderseite des Reißverschlusses. Führe die zweite Futterkante von der anderen Seite heran: rechte Seite Futter an der Rückseite des Reißverschlusses. Seite 1 liegt dabei im Inneren des entstehenden Schlauchs. Nähen, wegklappen, absteppen.',
      stitch: 'Geradstich, 3 mm; Absteppen 3,2 mm', sa: 'ca. 8 mm',
      check: 'Schließe den Reißverschluss probehalber: Beide Oberteile treffen sich exakt, die Mittelknipse liegen gegenüber.',
      mistake: { problem: 'Beide Seiten gegeneinander verschoben.', avoid: 'Vor dem Nähen Reißverschluss schließen und die Lage der Mittelknipse auf dem Band mit Kreide markieren.' },
      scene: sc.done(46), doctor: ['rv-schief'],
    });
  }
  {
    const sc = S();
    sc.zipper([pt(0, 0), pt(P + 40, 0)], 30, 'zip', P / 2 + 20);
    sc.arrow([pt(P + 10, -30), pt(P / 2 + 40, -30)], true);
    sc.label(pt(P / 2 + 20, 46), 'Schieber in die Mitte – sonst kannst du nicht wenden!', 'middle', 'red');
    out.push({
      id: 'open', title: 'Reißverschluss halb öffnen', tech: ['reissverschluss'],
      goal: 'Durch die Öffnung kannst du den Beutel später wenden.',
      action: 'Ziehe den Schieber bis in die Mitte des Reißverschlusses. Erst jetzt weiternähen.',
      check: 'Der Reißverschluss ist mindestens zur Hälfte offen.',
      mistake: { problem: 'Reißverschluss geschlossen gelassen – nach dem Zunähen der Seiten kommst du nicht mehr hinein.', avoid: 'Diesen Schritt nie überspringen. Klebezettel an die Maschine: „Schieber Mitte?“' },
      scene: sc.done(40),
    });
  }
  // Seitennähte
  {
    const sc = S();
    // Außen (rechts auf rechts gefaltet) oben, Futter unten – als flaches Paket
    const hO = H + s; // gefaltete Höhe außen
    sc.shape([pt(0, 0), pt(P, 0), pt(P, H), pt(P - s, H), pt(P - s, hO), pt(s, hO), pt(s, H), pt(0, H)], 'outer', 'ws', { key: 'outerFold' });
    sc.zipper([pt(-24, hO + 6), pt(P + 24, hO + 6)], 18, 'zip');
    sc.shape([pt(0, hO + 12), pt(P, hO + 12), pt(P, hO + 12 + H), pt(P - s, hO + 12 + H), pt(P - s, hO + 12 + H + s), pt(s, hO + 12 + H + s), pt(s, hO + 12 + H), pt(0, hO + 12 + H)], 'lining', 'ws', { key: 'linFold' });
    sc.stitch([pt(P - 10, H), pt(P - 10, -10), ...[]]);
    sc.stitch([pt(P - 10, hO + 12 + H), pt(P - 10, hO + 12)]);
    sc.stitch([pt(10, H), pt(10, 0)]);
    sc.stitch([pt(10, hO + 12 + H), pt(10, hO + 12 + H * 0.75)]);
    sc.stitch([pt(10, hO + 12 + H * 0.75 - Math.min(110, H * 0.7)), pt(10, hO + 12)]);
    sc.label(pt(-14, hO + 12 + H * 0.75 - Math.min(110, H * 0.7) / 2), 'offen', 'end', 'red');
    sc.label(pt(P / 2, -24), 'Außen rechts auf rechts · Reißverschluss zum Futter · Futter rechts auf rechts');
    if (loop) { sc.webbing([pt(P + 4, H * 0.3), pt(P - 60, H * 0.3)], 22, 'loop'); sc.label(pt(P - 70, H * 0.3 - 18), 'Schlaufe innen', 'end'); }
    out.push({
      id: 'sides', title: loop ? 'Seitennähte nähen, Schlaufe mitfassen' : 'Seitennähte nähen', tech: ['rechts-auf-rechts', 'wendeoeffnung', 'stecken'],
      goal: 'Außen und Futter sind an beiden Seiten geschlossen – bis auf die Ecken-Ausschnitte und die Wendeöffnung.',
      action: `Lege Außen auf Außen und Futter auf Futter, jeweils [[rechts auf rechts]]. Lege die Nahtzugaben der Reißverschlussnaht zum Futter hin; die Reißverschlusszähne liegen genau auf der Seitenkante.${loop ? ' Versiegle die Gurtband-Enden mit dem Feuerzeug, falte das Band zur Schlaufe und lege es an einer Seite 2 cm unter der Reißverschlussnaht zwischen die Außenlagen (Schlaufe zeigt nach innen, Enden bündig mit der Kante).' : ''} Nähe beide Seitennähte vom Ausschnitt außen bis zum Ausschnitt im Futter durch. Lass nur in EINER Futter-Seitennaht zwischen den beiden Knipsen ca. 10 cm offen ([[Wendeöffnung]]) und verriegele an beiden Enden.`,
      stitch: 'Geradstich, 2,8 mm, an der Öffnung verriegeln', sa: '10 mm',
      check: 'Die Naht kreuzt den Reißverschluss nahe dessen Ende. Die Ausschnitte an den unteren Ecken bleiben offen.',
      mistake: { problem: 'Nadel bricht beim Überqueren des Reißverschlusses.', avoid: 'Nur Spiral-Reißverschluss verwenden und die letzten Stiche über die Zähne mit dem Handrad nähen.' },
      scene: sc.done(46), doctor: ['rv-nadel', 'zu-dick'],
    });
  }
  // Boxecken
  {
    const sc = S();
    // Schema einer geöffneten Ecke: Seitennaht auf Bodenmitte, Naht quer = W
    const cx = 0, cy = 0;
    sc.shape([pt(cx - W * 0.8, cy - W * 0.7), pt(cx + W * 0.8, cy - W * 0.7), pt(cx + s, cy), pt(cx - s, cy)], 'contrast', 'ws', { key: 'corner' });
    sc.edgeLine([pt(cx, cy - W * 0.7), pt(cx, cy)]);
    sc.stitch([pt(cx - s, cy - 10), pt(cx + s, cy - 10)]);
    sc.dim(pt(cx - s, cy + 14), pt(cx + s, cy + 14), `${de(W / 10)} cm`);
    sc.label(pt(cx + 8, cy - W * 0.45), 'Seitennaht', 'start');
    sc.label(pt(cx, cy - W * 0.85), 'Ecke aufziehen: Seitennaht liegt auf der Bodenmitte');
    out.push({
      id: 'boxing', title: 'Boxecken nähen (4×)', tech: ['boxecke'],
      goal: 'Der Beutel bekommt einen flachen Boden mit genau der gewünschten Tiefe.',
      action: `Ziehe jeden Ecken-Ausschnitt auseinander, bis die Seitennaht genau auf der Bodenmitte (Knips) liegt. Die offenen Kanten bilden eine gerade Linie. Nähe quer, 10 mm von der Kante – die genähte Linie ist ${de(W / 10)} cm lang. Zwei Ecken außen, zwei im Futter.`,
      stitch: 'Geradstich, 2,8 mm, doppelt verriegeln', sa: '10 mm',
      check: `Jede genähte Bodennaht ist ${de(W / 10)} cm lang, die Seitennaht trifft genau ihre Mitte.`,
      mistake: { problem: 'Die Seitennaht liegt nicht auf der Bodenmitte – der Beutel steht schief.', avoid: 'Nahtzugaben der Seitennaht zu verschiedenen Seiten legen und mit einer Nadel exakt durch die Bodenmitte stechen.' },
      scene: sc.done(40), doctor: ['boden-schief'],
    });
  }
  {
    const sc = S();
    sc.shape([pt(0, 0), pt(P * 0.7, 0), pt(P * 0.7, H * 0.8), pt(0, H * 0.8)], 'lining', 'ws', { key: 'linFold' });
    sc.curveArrow(pt(P * 0.35, H * 0.7), pt(P * 0.35, -40), 0.5, true);
    sc.label(pt(P * 0.35, -54), 'Durch die Wendeöffnung im Futter alles herausziehen');
    out.push({
      id: 'turn', title: 'Wenden', tech: ['wenden'],
      goal: 'Außenstoff und Futter liegen richtig herum.',
      action: 'Greife durch die Wendeöffnung im Futter und den offenen Reißverschluss. Ziehe den Beutel vollständig auf die rechte Seite. Ecken von innen ausformen.',
      check: 'Außen siehst du den Oberstoff mit Kontrastboden, der Reißverschluss liegt oben. Das Futter hängt wie ein Sack aus dem Reißverschluss heraus – das ist richtig, es wird gleich eingeschoben.',
      mistake: { problem: 'Beim Wenden reißt die Naht an der Öffnung.', avoid: 'Ganz langsam ziehen und an der Öffnung gut verriegelt haben (Schritt Seitennähte).' },
      scene: sc.done(50), doctor: ['ecken-rund'],
    });
  }
  {
    const sc = S();
    sc.shape([pt(0, 0), pt(P * 0.6, 0), pt(P * 0.6, 60), pt(0, 60)], 'lining', 'rs', { key: 'gap' });
    sc.edgeLine([pt(P * 0.1, 30), pt(P * 0.5, 30)]);
    sc.stitch([pt(P * 0.08, 32), pt(P * 0.52, 32)], true);
    sc.label(pt(P * 0.3, 14), 'Kanten einschlagen, knappkantig zusammennähen');
    out.push({
      id: 'close', title: 'Wendeöffnung schließen', tech: ['wendeoeffnung'],
      goal: 'Das Futter ist rundherum geschlossen.',
      action: 'Schlage die Nahtzugaben an der Öffnung 10 mm nach innen, lege die Kanten aufeinander und nähe sie 2 mm von der Kante zusammen.',
      stitch: 'Geradstich, 2,5 mm', sa: '2 mm (knappkantig)',
      check: 'Die Öffnung ist geschlossen, die Naht verschwindet später innen im Beutel.',
      mistake: { problem: 'Die Naht fasst nur eine Lage.', avoid: 'Mit Klammern fixieren und von der Seite schauen, ob beide Kanten unter der Nadel liegen.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.shape([pt(0, 0), pt(L, 0), pt(L, H), pt(0, H)], 'outer', 'rs', { key: 'final' });
    sc.shape([pt(0, H - Hl), pt(L, H - Hl), pt(L, H), pt(0, H)], 'contrast', 'rs', { key: 'finalB' });
    sc.zipper([pt(-W / 2, 6), pt(L + W / 2, 6)], 16, 'zip', L * 0.7);
    sc.label(pt(L / 2, H + 30), 'Futter hineinschieben, Ecken ausformen, fertig.');
    out.push({
      id: 'finish', title: 'Futter einschieben und in Form bringen', tech: ['futter', 'buegeln'],
      goal: 'Der Beutel steht auf seinem Boden, das Futter liegt glatt innen.',
      action: 'Schiebe das Futter in den Beutel, drücke die Futterecken in die Außenecken und forme die Kanten mit den Händen. Bei Bedarf vorsichtig von außen bügeln.',
      check: 'Beutel steht ohne Hilfe, Reißverschluss läuft leicht über die ganze Länge.',
      mistake: { problem: 'Futter wirft innen Falten.', avoid: 'Die Boxecken von Futter und Außenstoff ineinanderstecken – dann sitzt alles an seinem Platz.' },
      scene: sc.done(40), doctor: ['futter-sichtbar'],
    });
  }
  return out;
}

function mockup(p: Params): string {
  const { L, W, H, Hl } = kitDims(p);
  const col = str(p, 'color'), con = str(p, 'contrast'), thr = threadOf(p, col);
  const hw = hwColor(str(p, 'hardware'));
  const k = 1.0;
  const dx = W * 0.62, dy = -W * 0.42; // Schrägbild-Tiefe
  const ox = 60, oy = 60 + Math.abs(dy) + 20;
  const F0 = pt(ox, oy + H), F1 = pt(ox + L, oy + H);
  const B1 = pt(F1.x + dx, F1.y + dy);
  const flare = W * 0.32;
  const Zl = pt(ox - flare + dx / 2, oy + dy / 2), Zr = pt(ox + L + flare + dx / 2, oy + dy / 2);
  const lp = (a: P, b: P, t: number) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const tB = 1 - Hl / H;
  const Lb = lp(Zl, F0, tB), Rb = lp(Zr, F1, tB);
  const id = 'dk' + Math.random().toString(36).slice(2, 6);
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  const vw = L + 2 * ox + dx + flare, vh = oy + H + 70;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(vw)} ${f1(vh)}" class="mockup" role="img" aria-label="Kulturbeutel"><defs>${weaveDefs(id + 'a', col)}${weaveDefs(id + 'c', con)}<linearGradient id="${id}g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
  // rechte Stirnseite
  s += `<polygon points="${pp([F1, B1, Zr])}" fill="${shade(col, -0.25)}" stroke="${shade(col, -0.6)}" stroke-width="1.5"/>`;
  const Rb2 = lp(Zr, B1, tB);
  s += `<polygon points="${pp([Rb, F1, B1, Rb2])}" fill="${shade(con, -0.25)}" stroke="${shade(con, -0.6)}" stroke-width="1.5"/>`;
  // Front
  s += `<polygon points="${pp([Zl, Zr, F1, F0])}" fill="url(#${id}a)" stroke="${shade(col, -0.6)}" stroke-width="1.5"/>`;
  s += `<polygon points="${pp([Lb, Rb, F1, F0])}" fill="url(#${id}c)" stroke="${shade(con, -0.6)}" stroke-width="1.5"/>`;
  s += ``;
  const Lb2 = lp(Lb, F0, 0.04), Rb3 = lp(Rb, F1, 0.04);
  s += `<line x1="${f1(Lb2.x + 4)}" y1="${f1(Lb2.y)}" x2="${f1(Rb3.x - 4)}" y2="${f1(Rb3.y)}" stroke="${thr}" stroke-width="1.4" stroke-dasharray="5 3"/>`;
  // Reißverschluss
  s += `<line x1="${f1(Zl.x)}" y1="${f1(Zl.y)}" x2="${f1(Zr.x)}" y2="${f1(Zr.y)}" stroke="#2C2F31" stroke-width="10" stroke-linecap="round"/><line x1="${f1(Zl.x)}" y1="${f1(Zl.y)}" x2="${f1(Zr.x)}" y2="${f1(Zr.y)}" stroke="#8B9094" stroke-width="3" stroke-dasharray="2 2"/>`;
  const zl = lp(Zl, Zr, 0.04), zr = lp(Zl, Zr, 0.96);
  s += `<line x1="${f1(zl.x)}" y1="${f1(zl.y + 9)}" x2="${f1(zr.x)}" y2="${f1(zr.y + 9)}" stroke="${thr}" stroke-width="1.4" stroke-dasharray="5 3"/>`;
  const zp = lp(Zl, Zr, 0.72);
  s += `<rect x="${f1(zp.x - 9)}" y="${f1(zp.y - 6)}" width="18" height="12" rx="2" fill="${hw.base}" stroke="#000"/><rect x="${f1(zp.x - 4)}" y="${f1(zp.y + 4)}" width="8" height="30" rx="3" fill="${hw.base}" stroke="#000"/><rect x="${f1(zp.x - 2)}" y="${f1(zp.y + 8)}" width="2" height="18" fill="${hw.hi}"/>`;
  if (bool(p, 'loop')) {
    // flache Gurtbandschlaufe, aus der Seitennaht herausstehend
    const a = lp(Zr, F1, 0.3), b = lp(Zr, F1, 0.48);
    s += `<polygon points="${pp([a, b, pt(b.x + 26, b.y - 4), pt(a.x + 26, a.y - 4)])}" fill="#1F2022" stroke="#000"/>`;
  }
  s += `<text x="${f1(vw / 2)}" y="${f1(vh - 12)}" text-anchor="middle" font-size="18" font-family="Archivo Narrow, sans-serif" fill="#555">${de(L / 10)} × ${de(W / 10)} × ${de(H / 10)} cm</text>`;
  void k;
  return s + '</svg>';
}

interface Item { n: string; l: number; b: number; h?: number }
const DEFAULT_ITEMS: Item[] = [
  { n: 'Rasierer', l: 165, b: 45, h: 35 },
  { n: 'Zahnbürste', l: 190, b: 22, h: 25 },
  { n: 'Zahnpasta', l: 185, b: 48, h: 30 },
  { n: 'Deo (Spray)', l: 150, b: 50 },
  { n: 'Duschgel 250 ml', l: 180, b: 70, h: 40 },
  { n: 'Kamm', l: 180, b: 40, h: 6 },
];

export const doppkit: PatternDef = {
  id: 'kulturbeutel', nr: '02', title: 'Kulturbeutel', subtitle: 'Dopp Kit mit Reißverschluss, gefüttert, mit stehendem Kontrastboden.',
  category: 'Ausrüstung', level: 2, levelLabel: 'Mittel', hours: '3–4 h',
  intro: 'Hier kommen drei neue Techniken dazu: Reißverschluss einnähen, Futter einsetzen und Boxecken. Die Maße berechnet die Plattform aus dem, was du mitnehmen willst – oder du gibst sie direkt ein.',
  techniques: ['zuschnitt', 'einlage', 'rechts-auf-rechts', 'absteppen', 'reissverschluss', 'wendeoeffnung', 'boxecke', 'wenden', 'futter', 'gurtband'],
  params: [
    { key: 'L', label: 'Bodenlänge', group: 'dims', type: 'number', min: 150, max: 350, unit: 'cm', step: 0.5 },
    { key: 'W', label: 'Tiefe (Boden)', group: 'dims', type: 'number', min: 60, max: 160, unit: 'cm', step: 0.5 },
    { key: 'H', label: 'Höhe', group: 'dims', type: 'number', min: 80, max: 200, unit: 'cm', step: 0.5 },
    { key: 'loop', label: 'Griffschlaufe an der Seite', group: 'variant', type: 'bool' },
    ...lookParams({ contrast: 'Boden (Kontrast)', hardware: true }),
  ],
  defaults: { L: 240, W: 110, H: 130, loop: true, color: '#2F3A4A', contrast: '#7A4A2A', thread: '#E9E1CF', hardware: 'silver' },
  build, mockup,
  needs: {
    intro: 'Trag ein, was hinein soll: Länge, Breite und Höhe (Dicke). Für runde Flaschen reicht der Durchmesser als Breite. Nahtwerk legt die Teile liegend in den Beutel und rechnet den Querschnitt mit 35 % Luft.',
    fields: [{ key: 'items', label: 'Inhalt', type: 'list', columns: [{ key: 'n', label: 'Teil', type: 'text' }, { key: 'l', label: 'Länge', unit: 'mm', type: 'number' }, { key: 'b', label: 'Breite/Ø', unit: 'mm', type: 'number' }, { key: 'h', label: 'Dicke (leer = rund)', unit: 'mm', type: 'number' }] }],
    defaults: { items: DEFAULT_ITEMS },
    apply(input, p) {
      const items = ((input.items as Item[]) ?? []).filter((i) => i.l > 0 && i.b > 0);
      if (!items.length) return { params: p, explain: ['Keine gültigen Einträge.'] };
      const r5 = (v: number) => Math.round(v / 5) * 5;
      const longest = Math.max(...items.map((i) => i.l));
      const area = items.reduce((a, i) => a + (i.h ? i.b * i.h : (Math.PI * i.b * i.b) / 4), 0) * 1.35;
      const maxB = Math.max(...items.map((i) => (i.h ? Math.min(i.b, i.h) : i.b)));
      let H = Math.sqrt(area / 0.8);
      let W = H * 0.8;
      H = Math.max(H, maxB + 20, 90); W = Math.max(W, maxB + 15, 70);
      const L = Math.max(160, longest + 30);
      const params = { ...p, L: Math.min(350, r5(L)), W: Math.min(160, r5(W)), H: Math.min(200, r5(H)) };
      return {
        params,
        explain: [
          `Längstes Teil ${de(longest / 10)} cm + 3 cm Luft → Bodenlänge ${de(+params.L / 10)} cm.`,
          `Querschnitt aller Teile ${de(area / 1.35 / 100, 0)} cm², mit 35 % Luft ${de(area / 100, 0)} cm² → Tiefe ${de(+params.W / 10)} cm × Höhe ${de(+params.H / 10)} cm.`,
          `Dickstes Teil ${de(maxB / 10)} cm passt in die Tiefe (mind. +1,5 cm).`,
        ],
      };
    },
  },
};
