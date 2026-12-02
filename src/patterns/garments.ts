// Muster 11 Weite Hose (Tunnelbund) und 12 Werkstattschürze.
// Hose: eigene, einfache Hosenkonstruktion. Formeln (Annahmen, im Probeteil prüfen):
//   Viertelweite Q = (Hüfte + Mehrweite)/4, Vorderhose Q − 1 cm, Hinterhose Q + 1 cm
//   Schritttiefe = Hüfte/10 + 17,5 cm; Schrittverlängerung vorn = (Hüfte+MW)/16, hinten = (Hüfte+MW)/8 − 1,5 cm
//   Innen- und Außennaht von Vorder- und Hinterhose werden rechnerisch gleich lang gemacht.
import { P, pt, cubic, polyLen, dist } from '../core/geom';
import { Piece } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { num, str, bool } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, shade, hwColor, f1, de, weaveDefs } from './common';
import { rect, web, SA } from './gear';
import { SIZES, bodyFor } from './sizes';

const CASING = 50, HEM = 30; // Tunnel 10 + 40 mm (Gummi 30 mm + Kordel)
const FITS: Record<string, { ease: number; leg: number; label: string }> = {
  relaxed: { ease: 160, leg: 0.42, label: 'locker' },
  wide: { ease: 260, leg: 0.58, label: 'weit (Sakhu/Fischer-Stil)' },
};

export function lowerBody(size: number) {
  const b = bodyFor(size);
  const r = (v: number) => Math.round(v / 5) * 5;
  // BAUR Normalgröße 44: Taille 74–77 cm (belegt). Weitere Größen: +2 cm je Größennummer (Annahme).
  return { waist: r(755 + (size - 44) * 20), hip: r(b.chest + 10), height: b.height };
}

export function draftPants(p: Params) {
  const hip = num(p, 'hip'), HT = num(p, 'height');
  const fit = FITS[str(p, 'fit')] ?? FITS.wide;
  const E = fit.ease, Q = (hip + E) / 4;
  const Wf = Q - 10, Wb = Q + 10;
  const CD = hip / 10 + 175;
  const extF = (hip + E) / 16, extB = (hip + E) / 8 - 15;
  const L = Math.round(0.6 * HT + num(p, 'lenAdd'));
  const yh = CD * 0.55;
  const hh = Q * fit.leg;
  const cxF = (Wf - extF) / 2;
  const xiF = cxF - hh, xoF = cxF + hh;
  const crotchF = cubic(pt(-extF, CD), pt(-extF * 0.35, CD), pt(0, CD * 0.85), pt(0, CD * 0.62), 20);
  const front: P[] = [pt(0, 0), pt(Wf, 0)];
  const Lf = dist(pt(-extF, CD), pt(xiF, L));
  const dropB = 8, rb = 35;
  const xiB = -extB + Math.sqrt(Math.max(1, Lf * Lf - (L - CD - dropB) ** 2));
  const xoB = Wb + (xoF - Wf);
  const crotchB = cubic(pt(-extB, CD + dropB), pt(-extB * 0.3, CD + dropB), pt(0, CD * 0.8), pt(0, CD * 0.5), 20);
  void front;
  return { hip, HT, fit, E, Q, Wf, Wb, CD, extF, extB, L, yh, hh, xiF, xoF, xiB, xoB, crotchF, crotchB, rb, dropB };
}

function buildPants(p: Params): Draft {
  const d = draftPants(p);
  const { Wf, Wb, CD, extF, extB, L, yh, xiF, xoF, xiB, xoB, crotchF, crotchB, rb, dropB } = d;
  const cord = bool(p, 'cord');
  const frontP: Piece = {
    id: 'front', name: 'Vorderhose', material: 'outer', count: 2, mirror: true,
    edges: [
      { id: 'waist', pts: [pt(0, 0), pt(Wf, 0)], sa: CASING, name: 'Bund (Tunnel)' },
      { id: 'out', pts: [pt(Wf, 0), pt(Wf, yh), pt(xoF, L)], sa: SA, name: 'Seitennaht' },
      { id: 'hem', pts: [pt(xoF, L), pt(xiF, L)], sa: HEM, name: 'Saum' },
      { id: 'in', pts: [pt(xiF, L), pt(-extF, CD)], sa: SA, name: 'Innenbeinnaht' },
      { id: 'crotch', pts: [...crotchF, pt(0, 0)], sa: SA, name: 'Vordere Mittelnaht' },
    ],
    notches: [{ edge: 'out', at: yh }, { edge: 'in', at: (L - CD) * 0.5 }],
    grain: [pt((Wf - extF) / 2, CD), pt((Wf - extF) / 2, L - 120)],
    marks: cord ? [{ kind: 'buttonhole', pts: [pt(25, -40), pt(25, -22)], label: 'Kordelloch' }] : [],
    labelAt: pt((Wf - extF) / 2, (CD + L) / 2),
  };
  const backP: Piece = {
    id: 'back', name: 'Hinterhose', material: 'outer', count: 2, mirror: true,
    edges: [
      { id: 'waist', pts: [pt(0, -rb), pt(Wb, 0)], sa: CASING, name: 'Bund (Tunnel)' },
      { id: 'out', pts: [pt(Wb, 0), pt(Wb, yh), pt(xoB, L)], sa: SA, name: 'Seitennaht' },
      { id: 'hem', pts: [pt(xoB, L), pt(xiB, L)], sa: HEM, name: 'Saum' },
      { id: 'in', pts: [pt(xiB, L), pt(-extB, CD + dropB)], sa: SA, name: 'Innenbeinnaht' },
      { id: 'crotch', pts: [...crotchB, pt(0, -rb)], sa: SA, name: 'Hintere Mittelnaht' },
    ],
    notches: [{ edge: 'out', at: yh }, { edge: 'in', at: (L - CD) * 0.5, double: true }],
    grain: [pt((Wb - extB) / 2, CD), pt((Wb - extB) / 2, L - 120)],
    marks: [], labelAt: pt((Wb - extB) / 2, (CD + L) / 2),
  };
  // Knips an der Innennaht: vorn einfach, hinten doppelt → hinten muss gleich weit vom Saum stehen
  frontP.notches[1] = { edge: 'in', at: 200 };
  backP.notches[1] = { edge: 'in', at: 200, double: true };
  const waist = num(p, 'waist');
  const elastic = Math.round((waist - 40) / 10) * 10;
  const pieces: Piece[] = [frontP, backP, web('elastic', 'Gummiband', elastic, 1, 'Gummiband 30 mm', 30), ...(cord ? [web('cord', 'Kordel', waist + 600, 1, 'Flachkordel 10–15 mm', 12)] : [])];
  if (bool(p, 'pocket')) pieces.push(rect('pocket', 'Gesäßtasche', 'outer', 2, 150, 165, { top: 30, right: SA, bottom: SA, left: SA }, { top: 'Saum oben' }));
  const waistTotal = 2 * (Wf + polyLen(backP.edges[0].pts));
  const steps = pantsSteps(pieces, d, cord, bool(p, 'pocket'), elastic);
  return {
    prep: commonPrep(['Probeteil: Eine Hose verzeiht wenig. Nähe zuerst nur die Nähte mit großer Stichlänge aus Reststoff und prüfe Schritttiefe und Länge.']),
    pieces,
    seams: [
      { id: 'in', label: 'Innenbeinnaht vorn = hinten', a: [{ piece: 'front', edge: 'in' }], b: [{ piece: 'back', edge: 'in' }], ease: 0, tol: 1 },
      { id: 'out', label: 'Seitennaht vorn = hinten', a: [{ piece: 'front', edge: 'out' }], b: [{ piece: 'back', edge: 'out' }], ease: 0, tol: 1 },
      { id: 'crotch', label: 'Mittelnähte: vorn links = vorn rechts (gegengleich)', a: [{ piece: 'front', edge: 'crotch' }], b: [{ piece: 'front', edge: 'crotch' }], ease: 0 },
    ],
    steps,
    sizeLabel: `${SIZES.map(String).includes(str(p, 'size')) ? 'Gr. ' + str(p, 'size') : 'Maß'}, ${d.fit.label}`,
    summary: [
      { label: 'Bundweite (ungerafft)', value: `${de(waistTotal / 10)} cm` },
      { label: 'Gummiband', value: `${de(elastic / 10)} cm` },
      { label: 'Seitenlänge', value: `${de(L / 10)} cm` },
      { label: 'Saumweite je Bein', value: `${de((xoF - xiF + xoB - xiB) / 10)} cm` },
      { label: 'Schritttiefe', value: `${de(CD / 10)} cm` },
    ],
    notes: waistTotal < d.hip + 40 ? ['Bund zu eng zum Überziehen – Mehrweite erhöhen.'] : [],
    materials: [
      { group: 'Stoff', name: 'Leinen, Baumwoll-Twill, leichter Canvas oder Ripstop (fließend für Sakhu-Stil: Viskose-Leinen)', qty: '', fabric: 'outer', note: 'Vorher waschen.' },
      { group: 'Kurzwaren', name: 'Gummiband 30 mm (weich, für Bund)', qty: `${de(elastic / 10)} cm` },
      ...(cord ? [{ group: 'Kurzwaren' as const, name: 'Flachkordel 10–15 mm', qty: `${de((waist + 600) / 10)} cm` }] : []),
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher, Universalnadel 80/12–90/14', qty: '1 Spule' },
    ],
    tools: ['Nähmaschine mit Zickzack', 'Sicherheitsnadel (Gummi einziehen)', 'Bügeleisen', 'Maßband, Kreide', 'Stecknadeln'],
  };
}

function pantsSteps(pieces: Piece[], d: ReturnType<typeof draftPants>, cord: boolean, pocket: boolean, elastic: number): Step[] {
  const S = () => new SceneBuilder(pieces);
  const { Wf, Wb, CD, extF, extB, L } = d;
  const fb = { cx: (Wf - extF) / 2, cy: L / 2 }, bb = { cx: (Wb - extB) / 2, cy: (L - d.rb) / 2 };
  const out: Step[] = [];
  {
    const sc = S();
    sc.piece('front', 'rs', fb.cx, fb.cy); sc.piece('back', 'rs', Wf + 80 + extB + bb.cx, bb.cy);
    sc.label(pt(fb.cx, -80), 'Vorderhose 2× gegengleich'); sc.label(pt(Wf + 80 + extB + bb.cx, -80), 'Hinterhose 2× gegengleich');
    out.push({
      id: 'cut', title: 'Zuschneiden und markieren', tech: ['zuschnitt', 'knipsen'],
      goal: 'Zwei Vorder- und zwei Hinterhosen liegen bereit, jeweils ein linkes und ein rechtes Teil.',
      action: 'Wasche den Stoff vorher. Lege ihn doppelt (rechts auf rechts) und schneide Vorder- und Hinterhose je einmal durch beide Lagen – so entstehen automatisch [[gegengleich|gegengleiche]] Paare. Fadenlauf parallel zur Webkante. Knipse 5 mm einschneiden.',
      check: 'Die Hinterhose ist breiter und hat die längere Schrittrundung. Am Innenbein: vorn ein Knips, hinten zwei.',
      mistake: { problem: 'Vorder- und Hinterhose verwechselt.', avoid: 'Hinterhose = höhere Mitte und längere Rundung. Schreibe mit Kreide „V“ und „H“ auf die linke Seite.' },
      scene: sc.done(60), doctor: ['schief-zugeschnitten'],
    });
  }
  {
    const sc = S();
    sc.piece('front', 'ws', fb.cx, fb.cy, { flip: true });
    sc.label(pt(fb.cx, -60), 'Alle Kanten außer Bund und Saum mit Zickzack versäubern');
    out.push({
      id: 'overlock', title: 'Kanten versäubern', tech: ['versaeubern'],
      goal: 'Die Kanten fransen beim Nähen und Waschen nicht aus.',
      action: 'Versäubere an allen vier Teilen Seitennaht, Innenbeinnaht und Mittelnaht mit Zickzack. Bund- und Saumkante bleiben offen.',
      stitch: 'Zickzack: Breite 4 mm, Länge 1,5 mm, rechte Nadel knapp über die Kante', sa: '–',
      check: 'Kein loser Faden an den Kanten, der Stoff wellt sich nicht.',
      mistake: { problem: 'Kante zieht sich zusammen.', avoid: 'Stoff nicht ziehen, Stichlänge auf 2 mm erhöhen.' },
      scene: sc.done(50), doctor: ['naht-wellt'],
    });
  }
  if (pocket) {
    const sc = S();
    sc.piece('back', 'rs', bb.cx, bb.cy, { sa: false });
    sc.rect(Wb * 0.25, CD * 0.35, 150, 165, 'outer', 'rs', { key: 'pk' });
    sc.stitch([pt(Wb * 0.25 + 3, CD * 0.35), pt(Wb * 0.25 + 3, CD * 0.35 + 162), pt(Wb * 0.25 + 147, CD * 0.35 + 162), pt(Wb * 0.25 + 147, CD * 0.35)], true);
    out.push({
      id: 'pocket', title: 'Gesäßtaschen aufsteppen', tech: ['aufgesetzte-tasche', 'absteppen'],
      goal: 'Zwei aufgesetzte Taschen hinten.',
      action: 'Säume die Taschenoberkante (10 + 20 mm umbügeln, absteppen), bügle die übrigen Kanten 10 mm um. Lege jede Tasche 7 cm unter der Bundkante und 5 cm neben der Mittelnaht auf die Hinterhose und steppe sie 3 mm von der Kante an Seiten und Boden auf; oben dreifach verriegeln.',
      stitch: 'Geradstich 3 mm', sa: '10 mm', check: 'Beide Taschen auf gleicher Höhe und gleich weit von der Mitte.',
      mistake: { problem: 'Taschen unterschiedlich hoch.', avoid: 'Hinterhosen aufeinanderlegen und die Position mit einer Nadel durchstechen.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    const a = sc.piece('front', 'ws', fb.cx, fb.cy, { alpha: 0.95 });
    sc.stitch(a.edge('crotch'));
    sc.label(pt(fb.cx, -60), 'Zwei Vorderhosen rechts auf rechts: Mittelnaht');
    out.push({
      id: 'cf', title: 'Vordere Mittelnaht nähen', tech: ['rechts-auf-rechts'],
      goal: 'Die beiden Vorderhosen hängen in der Mitte zusammen.',
      action: 'Lege die zwei Vorderhosen [[rechts auf rechts]], Mittelkanten bündig. Nähe die vordere Mittelnaht vom Bund bis zum Schritt und steppe die Rundung ein zweites Mal. Nicht einschneiden: Schneide im unteren Bogen beide Nahtzugaben auf 6 mm zurück und versäubere sie dort zusammen mit Zickzack. Oben die Nahtzugabe auseinanderbügeln, im Bogen zur linken Hosenseite legen.',
      stitch: 'Geradstich 2,5 mm (in der Rundung doppelt nähen)', sa: '10 mm',
      check: 'Die Rundung liegt nach dem Bügeln glatt.', mistake: { problem: 'Naht reißt beim Hinsetzen.', avoid: 'Die Schrittrundung zweimal übereinander nähen.' },
      scene: sc.done(50), doctor: ['naht-reisst'],
    });
  }
  {
    const sc = S();
    const a = sc.piece('back', 'ws', bb.cx, bb.cy, { alpha: 0.95 });
    sc.stitch(a.edge('crotch'));
    sc.label(pt(bb.cx, -80), 'Zwei Hinterhosen rechts auf rechts: Mittelnaht');
    out.push({
      id: 'cb', title: 'Hintere Mittelnaht nähen', tech: ['rechts-auf-rechts'],
      goal: 'Die beiden Hinterhosen hängen in der Mitte zusammen.',
      action: 'Lege die zwei Hinterhosen [[rechts auf rechts]] und nähe die hintere Mittelnaht vom Bund bis zum Schritt, Rundung doppelt steppen, im Bogen auf 6 mm zurückschneiden und zusammen versäubern. Im Bogen die Nahtzugabe zur rechten Hosenseite legen – so liegen vorn und hinten später in verschiedene Richtungen.',
      stitch: 'Geradstich 2,5 mm', sa: '10 mm',
      check: 'Die hintere Mitte ist höher als die vordere – das ist Absicht (Sitzzugabe).', mistake: { problem: 'Vorder- statt Hinterhosen zusammengenäht.', avoid: 'Kreidebuchstaben „V“/„H“ prüfen.' },
      scene: sc.done(50),
    });
  }
  {
    const sc = S();
    sc.piece('back', 'rs', bb.cx, bb.cy, { alpha: 0.5 });
    const f = sc.piece('front', 'ws', bb.cx + (Wb - Wf) / 2, fb.cy + 4, { flip: true, alpha: 0.9 });
    sc.stitch(f.edge('out'));
    sc.label(pt(bb.cx, -80), 'Seitennähte: vorn rechts auf rechts auf hinten');
    out.push({
      id: 'side', title: 'Seitennähte schließen', tech: ['rechts-auf-rechts'],
      goal: 'Vorder- und Hinterteil sind an beiden Seiten verbunden.',
      action: 'Lege Vorder- und Hinterhose [[rechts auf rechts]], Seitenkanten bündig, Knipse auf Hüfthöhe aufeinander. Nähe beide Seitennähte vom Bund bis zum Saum und bügle sie auseinander.',
      stitch: 'Geradstich 2,8 mm', sa: '10 mm', check: 'Bundkante und Saumkante enden bei vorn und hinten auf gleicher Höhe.',
      mistake: { problem: 'Unten steht ein Teil über.', avoid: 'Zuerst Bund und Hüftknips stecken, dann zum Saum hin; die Nahtlängen sind gleich.' },
      scene: sc.done(50), doctor: ['stoff-schiebt'],
    });
  }
  {
    const sc = S();
    sc.shape([pt(-extB, CD), pt(0, CD - 60), pt(extB, CD), pt(extB * 0.6, L), pt(-extB * 0.6, L)], 'outer', 'ws', { key: 'legs' });
    sc.stitch([pt(-extB * 0.6 + 6, L), pt(-6, CD + 4), pt(extB * 0.6 - 6, L)]);
    sc.label(pt(0, CD - 90), 'In einem Zug: Saum – Schritt – Saum');
    out.push({
      id: 'inseam', title: 'Innenbeinnaht in einem Zug', tech: ['rechts-auf-rechts'],
      goal: 'Die Hose ist geschlossen.',
      action: 'Lege die Innenbeinkanten [[rechts auf rechts]] aufeinander: Einfach- auf Doppelknips, die Mittelnähte im Schritt genau aufeinander (Nahtzugaben in verschiedene Richtungen). Nähe vom einen Saum über den Schritt bis zum anderen Saum.',
      stitch: 'Geradstich 2,5 mm, im Schritt doppelt', sa: '10 mm',
      check: 'Im Schritt treffen sich die Mittelnähte als Kreuz.', mistake: { problem: 'Versatz im Schritt.', avoid: 'Kreuzung zuerst mit einer Nadel exakt durch beide Nähte stecken.' },
      scene: sc.done(50),
    });
  }
  {
    const sc = S();
    sc.rect(0, 0, 400, 140, 'outer', 'ws', { key: 'casing' });
    sc.fold(pt(0, 10), pt(400, 10)); sc.fold(pt(0, 50), pt(400, 50));
    sc.stitch([pt(0, 42), pt(170, 42)], true); sc.stitch([pt(230, 42), pt(400, 42)], true);
    sc.label(pt(200, 70), '4 cm Öffnung an der hinteren Mitte', 'middle', 'red');
    sc.label(pt(200, -16), '1 cm + 4 cm umbügeln, knappkantig steppen');
    out.push({
      id: 'casing', title: cord ? 'Kordellöcher und Tunnelbund' : 'Tunnelbund nähen', tech: ['saum', ...(cord ? ['knopfloch'] : [])],
      goal: 'Oben entsteht ein Tunnel für das Gummiband.',
      action: `${cord ? 'Bügle vorher links unter jede Kordelloch-Markierung ein Stück Einlage (3 × 4 cm) und nähe dort je ein senkrechtes [[Knopfloch]] (18 mm) – es liegt nach dem Umbügeln in der äußeren Tunnellage, mindestens 8 mm unter der oberen Bruchkante. ' : ''}Bügle die Bundkante 10 mm und dann 40 mm nach links um. Steppe knapp an der unteren Bruchkante rundherum ab und lass an der hinteren Mitte 4 cm offen.`,
      stitch: 'Geradstich 3 mm', sa: '10 + 40 mm', check: 'Der Tunnel ist überall 4 cm breit, Gummi und Kordel passen zusammen hinein.',
      mistake: { problem: 'Tunnel zu schmal – Gummi passt nicht.', avoid: 'Mit einem Stück Gummiband die Breite vor dem Steppen prüfen.' },
      scene: sc.done(40),
    });
  }
  {
    const sc = S();
    sc.rect(0, 0, 400, 40, 'outer', 'rs', { key: 'casing' });
    sc.webbing([pt(10, 20), pt(390, 20)], 24, 'elastic');
    sc.curveArrow(pt(160, 70), pt(240, 70), 0.3, true);
    sc.label(pt(200, -16), `Gummi ${de(elastic / 10)} cm einziehen, Enden überlappen, zickzack`);
    out.push({
      id: 'elastic', title: 'Gummi einziehen und schließen', tech: [],
      goal: 'Der Bund sitzt fest und bequem.',
      action: `Stecke eine Sicherheitsnadel in ein Ende des Gummis (${de(elastic / 10)} cm) und schiebe es durch den Tunnel. Das zweite Ende mit einer Nadel außen sichern. Probiere die Hose an, lege die Enden 2 cm überlappend und nähe sie mit Zickzack fest. Danach die Öffnung zusteppen.${cord ? ' Die Kordel genauso einziehen; ihre Enden kommen durch die Kordellöcher.' : ''}`,
      stitch: 'Zickzack, mehrmals hin und zurück', sa: '–', check: 'Der Bund liegt gleichmäßig gerafft, das Gummi ist nicht verdreht.',
      mistake: { problem: 'Gummi im Tunnel verdreht.', avoid: 'Vor dem Zusammennähen das Gummi einmal ganz durch den Tunnel glatt ziehen.' },
      scene: sc.done(50),
    });
  }
  {
    const sc = S();
    sc.piece('front', 'ws', fb.cx, fb.cy, { sa: true });
    sc.fold(pt(d.xiF, L), pt(d.xoF, L)); sc.stitch([pt(d.xiF, L - 18), pt(d.xoF, L - 18)], true);
    sc.label(pt(fb.cx, L + 50), 'Saum 1 + 2 cm, absteppen');
    out.push({
      id: 'hem', title: 'Säume nähen', tech: ['saum'],
      goal: 'Die Hosenbeine sind sauber abgeschlossen.',
      action: 'Probiere die Länge. Bügle den Saum 10 mm und dann 20 mm nach links um und steppe ihn 18 mm über der Kante ab.',
      stitch: 'Geradstich 3 mm', sa: '10 + 20 mm', check: 'Beide Beine gleich lang, Saum flach.',
      mistake: { problem: 'Saum dreht sich an den Nähten.', avoid: 'Nahtzugaben im Saum auseinanderlegen und feststecken.' },
      scene: sc.done(50),
    });
  }
  return out;
}

function pantsMock(p: Params): string {
  const d = draftPants(p);
  const col = str(p, 'color'), thr = threadOf(p, col);
  const id = 'pa' + Math.random().toString(36).slice(2, 6);
  const { Wf, CD, extF, L, xiF, xoF, yh, crotchF } = d;
  // Vorderansicht: rechte und linke Vorderhose, Schritt in der Mitte
  const half: P[] = [pt(0, 0), pt(Wf, 0), pt(Wf, yh), pt(xoF, L), pt(xiF, L), pt(-extF, CD), ...crotchF.slice(1)];
  const R = half.map((q) => pt(q.x + extF, q.y)), Lh = half.map((q) => pt(-q.x - extF, q.y));
  const minX = Math.min(...Lh.map((q) => q.x)) - 40, maxX = Math.max(...R.map((q) => q.x)) + 40;
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(minX)} -80 ${f1(maxX - minX)} ${f1(L + 150)}" class="mockup" role="img" aria-label="Hose Vorderansicht"><defs>${weaveDefs(id, col)}</defs>`;
  s += `<rect x="${f1(-extF - 2)}" y="0" width="${f1(2 * extF + 4)}" height="${f1(CD * 0.93)}" fill="url(#${id})"/>`;
  for (const side of [R, Lh]) s += `<polygon points="${pp(side)}" fill="url(#${id})" stroke="${shade(col, -0.6)}" stroke-width="2.5"/>`;
  s += `<path d="M0 0V${f1(CD * 0.93)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
  s += `<rect x="${f1(-Wf - extF)}" y="-42" width="${f1(2 * (Wf + extF))}" height="42" fill="${shade(col, -0.1)}" stroke="${shade(col, -0.6)}" stroke-width="2.5"/>`;
  for (let x = -Wf - extF + 14; x < Wf + extF; x += 16) s += `<line x1="${f1(x)}" y1="-40" x2="${f1(x + 4)}" y2="-2" stroke="${shade(col, -0.3)}" stroke-width="1.5"/>`;
  if (bool(p, 'cord')) s += `<path d="M-12 -20c-8 40 -20 70 -10 100M12 -20c8 40 20 70 10 100" fill="none" stroke="#E9E1CF" stroke-width="6" stroke-linecap="round"/>`;
  for (const side of [R, Lh]) s += `<line x1="${f1(side[3].x)}" y1="${f1(L - 18)}" x2="${f1(side[4].x)}" y2="${f1(L - 18)}" stroke="${thr}" stroke-width="2" stroke-dasharray="7 4"/>`;
  s += `<text x="${f1((minX + maxX) / 2)}" y="${f1(L + 55)}" text-anchor="middle" font-size="34" font-family="Archivo Narrow, sans-serif" fill="#555">Flachzeichnung aus deinem Schnitt · ${d.fit.label}</text>`;
  return s + '</svg>';
}

export const pants: PatternDef = {
  id: 'weite-hose', nr: '11', title: 'Weite Hose', subtitle: 'Lässige Hose mit Gummizug, weit geschnitten im Sakhu-/Fischer-Stil oder locker – nach deinen Maßen.',
  category: 'Bekleidung', level: 2, levelLabel: 'Einsteiger+', hours: '3–4 h',
  intro: 'Deine erste Hose: keine Knöpfe, kein Reißverschluss, nur gute Nähte. Der Schnitt wird aus Hüfte, Taille und Körperhöhe konstruiert – weit und luftig für Sommer, Werkstatt oder Yoga.',
  techniques: ['zuschnitt', 'versaeubern', 'rechts-auf-rechts', 'saum'],
  sizeSource: 'Taille Gr. 44 aus Normalgrößen-Tabellen (BAUR: 74–77 cm), Brust/Höhe wie beim Overshirt. Taille ab Gr. 46 (+2 cm je Größe) und Hüfte (= Brust + 1 cm) sind Annahmen – miss am besten selbst.',
  params: [
    { key: 'size', label: 'Konfektionsgröße', group: 'size', type: 'select', options: [...SIZES.map((s) => ({ value: String(s), label: String(s) })), { value: 'custom', label: 'Eigene Maße' }] },
    { key: 'hip', label: 'Hüftumfang', group: 'body', type: 'number', min: 800, max: 1450, unit: 'cm', shared: true, help: 'Stärkste Stelle über dem Gesäß.' },
    { key: 'waist', label: 'Taillenumfang', group: 'body', type: 'number', min: 650, max: 1400, unit: 'cm', shared: true, help: 'Dort, wo der Bund sitzen soll.' },
    { key: 'height', label: 'Körperhöhe', group: 'body', type: 'number', min: 1500, max: 2100, unit: 'cm', shared: true },
    { key: 'fit', label: 'Weite', group: 'variant', type: 'select', options: Object.entries(FITS).map(([k, v]) => ({ value: k, label: v.label })) },
    { key: 'cord', label: 'Zusätzliche Kordel', group: 'variant', type: 'bool' },
    { key: 'pocket', label: 'Gesäßtaschen', group: 'variant', type: 'bool' },
    { key: 'lenAdd', label: 'Länge ±', group: 'dims', type: 'number', min: -200, max: 100, unit: 'cm', help: 'Minus für 7/8- oder Culotte-Länge.' },
    ...lookParams({}),
  ],
  defaults: { size: '50', ...lowerBody(50), fit: 'wide', cord: true, pocket: false, lenAdd: 0, color: '#2F3A4A', thread: 'tone' },
  onParam(key, p) {
    if (key === 'size' && p.size !== 'custom') return { ...p, ...lowerBody(Number(p.size)) };
    if (['hip', 'waist', 'height'].includes(key)) return { ...p, size: 'custom' };
    return p;
  },
  build: buildPants, mockup: pantsMock,
};

// ---------- 12 Werkstattschürze ----------
export function apronDims(p: Params) {
  const HT = num(p, 'height');
  const W = num(p, 'W');
  const L = Math.round(HT * 0.5);
  const bib = 240, Hb = Math.round(HT * 0.16);
  return { HT, W, L, bib, Hb };
}

function buildApron(p: Params): Draft {
  const { W, L, bib, Hb } = apronDims(p);
  const xb = (W - bib) / 2;
  const arm = cubic(pt(xb + bib, 0), pt(xb + bib, Hb * 0.55), pt(W - 20, Hb * 0.7), pt(W, Hb), 24);
  const armL = arm.map((q) => pt(W - q.x, q.y)).reverse();
  const apron: Piece = {
    id: 'apron', name: 'Schürze', material: 'outer', count: 1,
    edges: [
      { id: 'top', pts: [pt(xb, 0), pt(xb + bib, 0)], sa: 30, name: 'Oberkante Latz (Saum)' },
      { id: 'armR', pts: arm, sa: 20, name: 'Armausschnitt rechts (Saum)' },
      { id: 'sideR', pts: [pt(W, Hb), pt(W, L)], sa: 30, name: 'Seite rechts (Saum)' },
      { id: 'bottom', pts: [pt(W, L), pt(0, L)], sa: 40, name: 'Unterkante (Saum)' },
      { id: 'sideL', pts: [pt(0, L), pt(0, Hb)], sa: 30, name: 'Seite links (Saum)' },
      { id: 'armL', pts: armL, sa: 20, name: 'Armausschnitt links (Saum)' },
    ],
    notches: [{ edge: 'top', at: bib / 2 }, { edge: 'bottom', at: W / 2 }],
    grain: [pt(W / 2, Hb + 40), pt(W / 2, L - 160)],
    marks: [
      { kind: 'line', pts: [pt(40, L - 260), pt(W - 40, L - 260)], label: 'Oberkante Werkzeugtaschen' },
      { kind: 'line', pts: [pt(xb + 30, 70), pt(xb + bib - 30, 70)], label: 'Oberkante Brusttasche' },
    ],
    labelAt: pt(W / 2, (Hb + L) / 2 - 60),
  };
  const pw = W - 80, ph = 220;
  const divs = str(p, 'divs').split(',').map((x) => Number(x.trim()) * 10).filter((x) => x > 0);
  const pocket = rect('pocket', 'Werkzeugtaschen', str(p, 'contrastOn') === 'yes' ? 'contrast' : 'outer', 1, pw, ph, { top: 30, right: SA, bottom: SA, left: SA }, { top: 'Saum oben' }, { marks: [] });
  let x = 0; for (const dv of divs) { x += dv; if (x < pw - 20) pocket.marks.push({ kind: 'stitch', pts: [pt(x, 0), pt(x, ph)] }); }
  const chest = rect('chest', 'Brusttasche', str(p, 'contrastOn') === 'yes' ? 'contrast' : 'outer', 1, bib - 60, 150, { top: 30, right: SA, bottom: SA, left: SA }, { top: 'Saum oben' }, { marks: [{ kind: 'stitch', pts: [pt(30, 0), pt(30, 150)], label: 'Stift' }, { kind: 'stitch', pts: [pt(55, 0), pt(55, 150)] }] });
  const strapL = Math.round(num(p, 'height') * 0.62 / 10) * 10;
  const pieces: Piece[] = [apron, pocket, chest, web('strap', 'Kreuzträger', strapL, 2, 'Gurtband 38 mm (Baumwolle oder PP)', 38), web('tab', 'Hüftlasche', 160, 2, 'Gurtband 38 mm', 38)];
  const S = () => new SceneBuilder(pieces);
  const steps: Step[] = [];
  {
    const sc = S(); sc.piece('apron', 'rs', W / 2, L / 2); sc.piece('pocket', 'rs', W + 60 + pw / 2, ph / 2); sc.piece('chest', 'rs', W + 60 + (bib - 60) / 2, ph + 80 + 75);
    steps.push({ id: 'cut', title: 'Zuschneiden und markieren', tech: ['zuschnitt', 'knipsen', 'anzeichnen'], goal: 'Schürze und Taschen liegen bereit, Taschenlinien sind übertragen.',
      action: 'Schneide Schürze, Werkzeugtaschen und Brusttasche zu (Fadenlauf parallel zur Webkante). Übertrage mit Kreide auf die rechte Seite: die Taschenoberkanten, die Fachtrennlinien, die Stiftfachlinien und an beiden Seiten die Taillenhöhe für die Hüftlaschen. PP-Gurtband mit dem Feuerzeug anschmelzen, Baumwollgurt mit Zickzack versäubern.',
      check: 'Alle Linien sind gut sichtbar, die Schürze ist symmetrisch.', mistake: { problem: 'Armausschnitte ungleich.', avoid: 'Schürze vorher in der Mitte falten und beide Seiten vergleichen.' }, scene: sc.done(60), doctor: ['schief-zugeschnitten'] });
  }
  {
    const sc = S(); const a = sc.piece('apron', 'ws', W / 2, L / 2, { flip: true }); sc.stitch(a.edge('armR', 0, undefined, 8), true); sc.stitch(a.edge('armL', 0, undefined, 8), true);
    sc.label(pt(W / 2, -30), 'Armausschnitte: 2 × 1 cm umschlagen, absteppen');
    steps.push({ id: 'arm', title: 'Armausschnitte säumen', tech: ['saum', 'absteppen'], goal: 'Die Rundungen sind sauber gesäumt.',
      action: 'Steppe an beiden Armausschnitten 10 mm von der Kante eine Hilfsnaht. Schneide die Rundung alle 1,5 cm bis 2 mm vor diese Naht ein, schlage an der Hilfsnaht um, dann noch einmal 10 mm, und fixiere mit Klammern (bei gewachstem Canvas keine Nadeln). Steppe 8 mm von der Kante ab.',
      stitch: 'Geradstich 3 mm, Topstitch-Garn', sa: '2 × 10 mm', check: 'Die Rundung liegt flach ohne Falten.', mistake: { problem: 'Falten in der Rundung.', avoid: 'Schmal umschlagen (10 mm) – breite Säume legen sich in Kurven nicht.' }, scene: sc.done(50), doctor: ['naht-wellt'] });
  }
  {
    const sc = S(); const a = sc.piece('apron', 'ws', W / 2, L / 2, { flip: true });
    for (const e of ['top', 'sideR', 'sideL']) sc.stitch(a.edge(e, 0, undefined, 13), true);
    sc.stitch(a.edge('bottom', 0, undefined, 18), true);
    sc.label(pt(W / 2, -30), 'Oben und Seiten 1 + 2 cm, unten 1 + 3 cm');
    steps.push({ id: 'hems', title: 'Latz, Seiten und Unterkante säumen', tech: ['saum'], goal: 'Alle Außenkanten sind doppelt gesäumt.',
      action: 'Säume nacheinander die Oberkante des Latzes, die beiden Seiten (je 10 + 20 mm) und zuletzt die Unterkante (10 + 30 mm). Jeweils zur linken Seite umschlagen und knapp an der inneren Bruchkante absteppen.',
      stitch: 'Geradstich 3,5 mm', sa: '10 + 20 mm / unten 10 + 30 mm', check: 'An den Ecken liegen die Säume sauber übereinander.', mistake: { problem: 'Ecken zu dick.', avoid: 'Erst die Seiten säumen, dann die Unterkante – und in den Ecken die innere Lage etwas zurückschneiden.' }, scene: sc.done(50) });
  }
  {
    const sc = S(); sc.piece('apron', 'rs', W / 2, L / 2, { sa: false }); sc.rect(40, L - 260, pw, ph, str(p, 'contrastOn') === 'yes' ? 'contrast' : 'outer', 'rs', { key: 'pk' });
    let xx = 40; for (const dv of divs) { xx += dv; if (xx < 40 + pw - 20) sc.stitch([pt(xx, L - 260), pt(xx, L - 260 + ph)], true); }
    sc.label(pt(W / 2, L - 290), 'Taschenstreifen auf die Linie, Fächer abnähen');
    steps.push({ id: 'pocket', title: 'Werkzeugtaschen aufsteppen', tech: ['aufgesetzte-tasche', 'absteppen', 'verriegeln'], goal: 'Unten sitzt eine Reihe Fächer für Werkzeug.',
      action: 'Säume die Oberkante des Taschenstreifens (10 + 20 mm) und bügle die übrigen Kanten 10 mm um. Lege den Streifen mit der Oberkante auf die Kreidelinie und steppe ihn an Seiten und Unterkante 3 mm von der Kante fest. Nähe die Fachlinien (gemessen von der linken Streifenkante) von oben nach unten ab, oben jeweils dreifach [[verriegeln]]. Für dicke Werkzeuge im Fach vor dem Abnähen 1–2 cm Weite zugeben (Streifen leicht wellen lassen).',
      stitch: 'Geradstich 3 mm, Topstitch-Garn', sa: '10 mm', check: `Fächer: ${divs.map((v) => de(v / 10)).join(' / ')} cm – passend zu deinem Werkzeug.`, mistake: { problem: 'Fächer reißen oben ein.', avoid: 'Oben dreifach verriegeln oder ein kleines Dreieck nähen.' }, scene: sc.done(40), doctor: ['naht-reisst'] });
  }
  {
    const sc = S(); sc.piece('apron', 'rs', W / 2, L / 2, { sa: false }); sc.rect(xb + 30, 70, bib - 60, 150, str(p, 'contrastOn') === 'yes' ? 'contrast' : 'outer', 'rs', { key: 'chest' });
    sc.stitch([pt(xb + 60, 70), pt(xb + 60, 220)], true); sc.stitch([pt(xb + 85, 70), pt(xb + 85, 220)], true);
    steps.push({ id: 'chest', title: 'Brusttasche mit Stiftfächern', tech: ['aufgesetzte-tasche'], goal: 'Bleistift, Zollstock und Handy haben ihren Platz.',
      action: 'Säume die Oberkante der Brusttasche (10 mm und 20 mm zur linken Seite, 18 mm absteppen), bügle die anderen Kanten 10 mm um, steppe sie auf die Linie am Latz und nähe die zwei Stiftfächer ab.',
      stitch: 'Geradstich 3 mm', sa: '10 mm', check: 'Ein Bleistift steckt fest im schmalen Fach.', mistake: { problem: 'Stiftfach zu eng.', avoid: 'Vor dem Abnähen den Stift einlegen und die Linie danebenziehen.' }, scene: sc.done(40) });
  }
  {
    const sc = S(); sc.piece('apron', 'ws', W / 2, L / 2, { flip: true, sa: false });
    for (const [x0, y0] of [[xb + 10, 10], [xb + bib - 48, 10]]) { sc.webbing([pt(x0 + 19, y0), pt(x0 + 19, y0 + 60)], 38, 's' + x0); sc.stitch([pt(x0, y0 + 10), pt(x0 + 38, y0 + 10), pt(x0 + 38, y0 + 50), pt(x0, y0 + 50), pt(x0, y0 + 10), pt(x0 + 38, y0 + 50), pt(x0, y0 + 50), pt(x0 + 38, y0 + 10)], true); }
    for (const x0 of [10, W - 48]) { sc.webbing([pt(x0 + 19, Hb + 30), pt(x0 + 19, Hb + 110)], 38, 't' + x0); }
    sc.label(pt(W / 2, -30), 'Träger an die Latzecken (innen), Laschen an die Seiten, Box-X');
    steps.push({ id: 'straps', title: 'Kreuzträger und Hüftlaschen annähen', tech: ['box-x', 'gurtband', 'schnallen'], goal: 'Die Schürze trägt sich über Kreuz – kein Zug im Nacken.',
      action: 'Lege je einen Träger 5 cm tief auf die linke Seite der oberen Latzecken und nähe ihn mit [[Box-X-Naht|Box-X]] fest (Baumwollgurt vorher 1 cm umschlagen). Lege jede Hüftlasche doppelt, die offenen Enden 4 cm auf die linke Seite an der Taillenmarke, die Schlaufe ragt 3 cm über die Seitenkante hinaus; Box-X. Die Träger laufen über die Schultern, kreuzen am Rücken, gehen durch die gegenüberliegende Schlaufe und werden verknotet oder vernäht.',
      stitch: 'Geradstich 3 mm, Box-X', sa: '–', check: 'Angelegt sitzt der Latz auf Brusthöhe, die Träger liegen flach.', mistake: { problem: 'Latz hängt zu tief.', avoid: 'Länge vor dem endgültigen Vernähen anprobieren und mit einer Sicherheitsnadel fixieren.' }, scene: sc.done(50), doctor: ['naht-reisst', 'zu-dick'] });
  }
  return {
    prep: commonPrep(), pieces,
    seams: [{ id: 'arm', label: 'Armausschnitte links = rechts', a: [{ piece: 'apron', edge: 'armL' }], b: [{ piece: 'apron', edge: 'armR' }], ease: 0 },
      { id: 'side', label: 'Seiten links = rechts', a: [{ piece: 'apron', edge: 'sideL' }], b: [{ piece: 'apron', edge: 'sideR' }], ease: 0 }],
    steps,
    sizeLabel: `${de(W / 10)} × ${de(L / 10)} cm`,
    summary: [{ label: 'Breite', value: `${de(W / 10)} cm` }, { label: 'Länge', value: `${de(L / 10)} cm` }, { label: 'Fächer unten', value: `${divs.length + 1}` }, { label: 'Träger', value: `2 × ${de(strapL / 10)} cm` }],
    notes: divs.reduce((a, b) => a + b, 0) > pw ? ['Die Fächer sind zusammen breiter als der Taschenstreifen – die letzten entfallen.'] : [],
    materials: [{ group: 'Stoff', name: 'Gewachster Canvas, Denim 14 oz oder Segeltuch', qty: '', fabric: 'outer' }, ...(str(p, 'contrastOn') === 'yes' ? [{ group: 'Stoff' as const, name: 'Taschen in Kontrast (Leder-Optik, Cordura)', qty: '', fabric: 'contrast' as const }] : []),
      { group: 'Kurzwaren', name: 'Gurtband 38 mm', qty: `${de((2 * strapL + 320) / 10)} cm` }, { group: 'Garn & Nadel', name: 'Allesnäher + Topstitch-Garn, Jeansnadel 100/16', qty: 'je 1' }],
    tools: ['Nähmaschine', 'Bügeleisen', 'Lineal, Kreide', 'Stecknadeln', 'Feuerzeug (PP-Gurtband)'],
  };
}

function apronMock(p: Params): string {
  const { W, L, bib, Hb } = apronDims(p);
  const col = str(p, 'color'), con = str(p, 'contrastOn') === 'yes' ? str(p, 'contrast') : col, thr = threadOf(p, col), hw = hwColor('brass');
  const xb = (W - bib) / 2;
  const arm = cubic(pt(xb + bib, 0), pt(xb + bib, Hb * 0.55), pt(W - 20, Hb * 0.7), pt(W, Hb), 24);
  const outl = [pt(xb, 0), ...arm, pt(W, L), pt(0, L), ...arm.map((q) => pt(W - q.x, q.y)).reverse()];
  const id = 'ap' + Math.random().toString(36).slice(2, 6);
  const pp = (a: P[]) => a.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -260 ${W + 300} ${L + 320}" class="mockup" role="img" aria-label="Werkstattschürze"><defs>${weaveDefs(id, col)}${weaveDefs(id + 'c', con)}</defs>`;
  s += `<path d="M${xb + 20} 0C${xb - 20} -200 ${xb + bib + 40} -220 ${W + 60} ${Hb + 40}M${xb + bib - 20} 0C${xb + bib + 20} -200 ${xb - 40} -220 -60 ${Hb + 40}" fill="none" stroke="#2A2C2E" stroke-width="34"/>`;
  s += `<polygon points="${pp(outl)}" fill="url(#${id})" stroke="${shade(col, -0.6)}" stroke-width="3"/>`;
  s += `<polygon points="${pp(outl.map((q) => q))}" fill="none" stroke="${thr}" stroke-width="2" stroke-dasharray="8 5" transform="translate(${W * 0.02} ${L * 0.015}) scale(.96 .97)"/>`;
  s += `<rect x="40" y="${L - 260}" width="${W - 80}" height="220" fill="url(#${id}c)" stroke="${shade(con, -0.6)}" stroke-width="2.5"/>`;
  const divs = str(p, 'divs').split(',').map((x) => Number(x.trim()) * 10).filter((x) => x > 0);
  let x = 40; for (const dv of divs) { x += dv; if (x < W - 60) s += `<line x1="${x}" y1="${L - 260}" x2="${x}" y2="${L - 40}" stroke="${thr}" stroke-width="2" stroke-dasharray="8 5"/>`; }
  s += `<line x1="40" y1="${L - 248}" x2="${W - 40}" y2="${L - 248}" stroke="${thr}" stroke-width="2" stroke-dasharray="8 5"/>`;
  s += `<rect x="${xb + 30}" y="70" width="${bib - 60}" height="150" fill="url(#${id}c)" stroke="${shade(con, -0.6)}" stroke-width="2.5"/>`;
  s += `<rect x="${xb + 38}" y="20" width="10" height="90" rx="4" fill="#C9A15A"/><rect x="${xb + 64}" y="30" width="12" height="80" rx="3" fill="#D23B1E"/>`;
  for (const cx of [xb + 20, xb + bib - 20]) s += `<circle cx="${cx}" cy="20" r="7" fill="${hw.base}" stroke="#000"/>`;
  return s + '</svg>';
}

export const apron: PatternDef = {
  id: 'schuerze', nr: '12', title: 'Werkstattschürze', subtitle: 'Schwere Schürze mit Kreuzträgern, Werkzeugfächern und Stifttasche.',
  category: 'Bekleidung', level: 1, levelLabel: 'Einsteiger', hours: '3–4 h',
  intro: 'Für Werkstatt, Grill und Nähtisch: Kreuzträger statt Nackenband, Fächer genau für dein Werkzeug. Du übst Säume in Rundungen, aufgesetzte Taschen und Box-X.',
  techniques: ['zuschnitt', 'saum', 'absteppen', 'aufgesetzte-tasche', 'verriegeln', 'box-x', 'gurtband'],
  params: [
    { key: 'height', label: 'Körperhöhe', group: 'body', type: 'number', min: 1500, max: 2100, unit: 'cm', shared: true },
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 520, max: 760, unit: 'cm' },
    { key: 'divs', label: 'Fachbreiten unten (cm, Komma-getrennt)', group: 'variant', type: 'select', options: [{ value: '6, 4, 4, 12, 12, 8', label: 'Werkstatt: 6/4/4/12/12/8' }, { value: '10, 10, 10, 10, 10', label: 'Gleichmäßig 10 cm' }, { value: '18, 4, 4, 18, 12', label: 'Grill: 18/4/4/18/12' }, { value: '14, 14, 14, 14', label: 'Groß 14 cm' }] },
    { key: 'contrastOn', label: 'Taschen in Kontrastfarbe', group: 'variant', type: 'select', options: [{ value: 'yes', label: 'ja' }, { value: 'no', label: 'nein' }] },
    ...lookParams({ contrast: 'Taschen (Kontrast)' }),
  ],
  defaults: { height: 1765, W: 640, divs: '6, 4, 4, 12, 12, 8', contrastOn: 'yes', color: '#5B6670', contrast: '#7A4A2A', thread: '#D9A441' },
  build: buildApron, mockup: apronMock,
};
