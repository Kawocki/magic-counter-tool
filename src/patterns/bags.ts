// Muster 07 Rahmentasche, 08 Oberrohrtasche (Fahrrad), 09 Hüfttasche, 10 Messenger (Ethno-Stil)
// Alle aus dem Baukasten „Seitenteil + Steg + Reißverschlussblende“ (gear.ts).
import { P, pt, polyLen, dist, add, mul, norm, sub, lineX } from '../core/geom';
import { Piece } from '../core/piece';
import type { PatternDef, Params, Draft, Step, MaterialItem, SeamCheck } from '../core/pattern';
import { num, str, bool } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, shade, hwColor, f1, de } from './common';
import { rect, web, SA, gussetBag, zipLen, extrude, roundPoly } from './gear';


/** Gemeinsame Schritte für Taschen mit Seitenteilen und umlaufendem Steg. */
function gussetSteps(pieces: Piece[], g: ReturnType<typeof gussetBag>, o: { zip: boolean; depth: number; pre?: Step[]; mid?: Step[]; post?: Step[]; attachText?: string; bind: boolean; names?: { a: string; b: string; cut: string }; open?: boolean }): Step[] {
  const S = () => new SceneBuilder(pieces);
  const out: Step[] = [];
  const panel = pieces.find((p) => p.id === 'panel')!;
  const xs = panel.edges.flatMap((e) => e.pts.map((q) => q.x)), ys = panel.edges.flatMap((e) => e.pts.map((q) => q.y));
  const bx = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2;
  {
    const sc = S();
    sc.piece('panel', 'rs', cx, cy);
    sc.piece('panel', 'rs', cx + bx.w + 50, cy, { key: 'panel2', flip: true });
    const gp = pieces.find((p) => p.id === 'gusset')!;
    const gw = Math.max(...gp.edges.flatMap((e) => e.pts.map((q) => q.x)));
    sc.piece('gusset', 'rs', gw / 2, bx.y + bx.h + 90 + o.depth / 2, { key: 'gusset' });
    sc.label(pt(cx, bx.y - 30), '2× Seitenteil (gegengleich)'); sc.label(pt(gw / 2, bx.y + bx.h + 60), 'Steg');
    out.push({
      id: 'cut', title: 'Zuschneiden und markieren', tech: ['zuschnitt', 'knipsen', 'gurtband'],
      goal: 'Alle Teile liegen bereit, Knipse gesetzt, Gurtbänder versiegelt.',
      action: `Schneide alle Teile nach Legeplan zu, Fadenlauf parallel zur Webkante. ${o.names?.cut ?? 'Die zwei Seitenteile [[gegengleich]] (Stoff doppelt legen).'} Setze die [[Knips|Knipse]] 5 mm tief und übertrage alle Markierungen mit Kreide auf die rechte Stoffseite. Schneide Gurtbänder laut Teileliste ab und schmilz die Enden mit dem Feuerzeug an.`,
      check: 'Seitenteile: ein linkes, ein rechtes. Steg und Blenden haben Mittelknipse.',
      mistake: { problem: 'Zwei gleiche Seitenteile.', avoid: 'Stoff rechts auf rechts doppelt legen und beide Seitenteile in einem Schnitt zuschneiden.' },
      scene: sc.done(50), doctor: ['schief-zugeschnitten', 'gurt-franst'],
    });
  }
  out.push(...(o.pre ?? []));
  if (o.zip) {
    const sc = S();
    const zs = pieces.find((p) => p.id === 'zipstrip')!;
    const zw = Math.max(...zs.edges.flatMap((e) => e.pts.map((q) => q.x)));
    const zh = Math.max(...zs.edges.flatMap((e) => e.pts.map((q) => q.y)));
    sc.piece('zipstrip', 'rs', zw / 2, zh / 2, { key: 'zA' });
    sc.zipper([pt(-20, zh + 9), pt(zw + 20, zh + 9)], 18, 'zip', zw * 0.8);
    sc.piece('zipstrip', 'rs', zw / 2, zh * 1.5 + 18, { key: 'zB', sy: -1 });
    sc.stitch([pt(0, zh - 3), pt(zw, zh - 3)], true); sc.stitch([pt(0, zh + 21), pt(zw, zh + 21)], true);
    sc.label(pt(zw / 2, -26), 'Blende – Reißverschluss – Blende, je 3 mm abgesteppt');
    out.push({
      id: 'zip', title: 'Reißverschlussblende nähen', tech: ['reissverschluss', 'absteppen'],
      goal: 'Zwei Blendenstreifen und der Reißverschluss bilden ein Band so breit wie der Steg.',
      action: 'Ist der Reißverschluss länger als Blende + 4 cm, kürze ihn: Metall-Endstopper mit der Zange entfernen, auf Länge schneiden und 8–10 Handstiche über die Zähne als neuen Stopper nähen. Lege dann eine Blende mit der rechten Seite nach oben, den Reißverschluss mit der Vorderseite (Schiebergriff) nach unten darauf, Bandkante bündig mit der Längskante „Reißverschlusskante“. Nähe mit dem [[Reißverschlussfuß]], klappe die Blende weg und steppe 3 mm neben der Zahnreihe ab. Die zweite Blende genauso an die andere Reißverschlussseite.',
      stitch: 'Geradstich 3 mm · Absteppen 3,5 mm', sa: '10 mm',
      check: `Das Band ist so breit wie der Steg (${de(o.depth / 10)} cm ohne Nahtzugabe). Der Schieber läuft frei.`,
      mistake: { problem: 'Naht verläuft am Schieber schief.', avoid: 'Vor dem Schieber anhalten, Nadel unten, Füßchen hoch, Schieber an der Nadel vorbei schieben, weiternähen.' },
      scene: sc.done(46), doctor: ['rv-wellt', 'rv-schief'],
    });
    const sc2 = S();
    sc2.rect(0, 0, g.restLen * 0.45, o.depth, 'outer', 'rs', { key: 'gusset' });
    sc2.rect(g.restLen * 0.45 + 4, 0, g.topLen * 0.45, o.depth, 'outer', 'rs', { key: 'zipband' });
    sc2.zipper([pt(g.restLen * 0.45 + 4, o.depth / 2), pt(g.restLen * 0.45 + 4 + g.topLen * 0.45, o.depth / 2)], 10, 'zip2', g.topLen * 0.2);
    sc2.stitch([pt(g.restLen * 0.45 + 2, -6), pt(g.restLen * 0.45 + 2, o.depth + 6)]);
    sc2.label(pt(g.restLen * 0.45, -24), 'Steg + Blende = Ring (zwei kurze Nähte)');
    out.push({
      id: 'ring', title: 'Steg und Blende zum Ring schließen', tech: ['rechts-auf-rechts'],
      goal: 'Steg und Reißverschlussblende bilden einen geschlossenen Ring – die Wand der Tasche.',
      action: 'Öffne den Reißverschluss zur Hälfte. Klammere an den Enden die beiden Bandhälften bündig aneinander. Lege ein Stegende [[rechts auf rechts]] auf ein Blendenende, Kanten bündig, und nähe quer über den Reißverschluss. Das zweite Ende genauso. Nahtzugaben zum Steg legen und 6 mm absteppen.',
      stitch: 'Geradstich 3 mm, über die Zähne mit dem Handrad', sa: '10 mm',
      check: 'Ein geschlossener, nicht verdrehter Ring. Der Schieber liegt zwischen den beiden Quernähten, nicht in einer Naht.',
      mistake: { problem: 'Ring verdreht (Möbiusband).', avoid: 'Vor dem zweiten Ende prüfen: rechte Seiten von Steg und Blende zeigen beide nach außen.' },
      scene: sc2.done(40), doctor: ['rv-nadel'],
    });
  }
  out.push(...(o.mid ?? []));
  {
    const sc = S();
    const pA = sc.piece('panel', 'rs', cx, cy);
    sc.stitch(pA.edge('rest'));
    if (o.zip) sc.stitch(pA.edge('top'));
    sc.label(pt(cx, bx.y - 30), o.zip ? 'Ring rechts auf rechts rundum an Seitenteil A' : 'Steg rechts auf rechts an Seitenteil A');
    out.push({
      id: 'sideA', title: 'Wand an Seitenteil A nähen', tech: ['rechts-auf-rechts', 'knipsen', 'boden-einsetzen'],
      goal: 'Die erste Seite der Tasche ist geschlossen.',
      action: `${o.attachText ? o.attachText + ' ' : ''}Lege ${o.zip ? 'den Ring' : 'den Steg'} [[rechts auf rechts]] an ${o.names?.a ?? 'Seitenteil A'}: Mittelknipse aufeinander${o.zip ? ', Reißverschluss an die gerade Oberseite' : ''}. Schneide die Nahtzugabe des Stegs in den Rundungen alle 1 cm bis 2 mm vor die Nählinie ein. Nähe mit dem Steg oben ${o.open ? 'von Öffnung zu Öffnung und verriegele an beiden Enden' : 'einmal herum'}.`,
      stitch: 'Geradstich 3 mm, in Rundungen langsam', sa: '10 mm',
      check: 'Keine Falten in den Rundungen. Die Kanten von Steg und Seitenteil enden genau gemeinsam.',
      mistake: { problem: 'Am Ende ist der Steg zu lang oder zu kurz.', avoid: 'Erst die Knipse stecken, dann von der Mitte nach außen; Steg in Kurven ausreichend einschneiden.' },
      scene: sc.done(50), doctor: ['stoff-schiebt'],
    });
  }
  {
    const sc = S();
    const pB = sc.piece('panel', 'ws', cx, cy, { flip: true, key: 'panel2' });
    sc.stitch(pB.edge('rest'));
    if (o.zip) sc.stitch(pB.edge('top'));
    sc.label(pt(cx, bx.y - 30), o.zip ? 'Reißverschluss offen lassen!' : 'Seitenteil B genauso', 'middle', o.zip ? 'red' : 'ink');
    out.push({
      id: 'sideB', title: 'Seitenteil B annähen', tech: ['rechts-auf-rechts'],
      goal: 'Die Tasche ist rundum geschlossen.',
      action: `${o.zip ? 'Prüfe, dass der Reißverschluss halb offen ist. ' : ''}Rolle lange Gurte auf und klammere sie in der Taschenmitte fest, damit sie nicht in die Naht geraten. Nähe die andere Kante der Wand genauso [[rechts auf rechts]] an ${o.names?.b ?? 'Seitenteil B'}: Knipse aufeinander, Rundungen einschneiden, mit dem Steg oben nähen.`,
      stitch: 'Geradstich 3 mm', sa: '10 mm',
      check: 'Beide Seitenteile sitzen spiegelgleich, die Wand ist überall gleich breit.',
      mistake: { problem: o.zip ? 'Reißverschluss geschlossen – du kannst nicht wenden.' : 'Seitenteile versetzt.', avoid: o.zip ? 'Schieber vor dem Nähen in die Mitte ziehen.' : 'Mittelknips des Stegs zuerst stecken.' },
      scene: sc.done(50),
    });
  }
  if (o.bind) {
    const sc = S();
    sc.rect(0, 0, 40, 200, 'outer', 'ws', { key: 'seam' });
    sc.shape([pt(14, 0), pt(30, 0), pt(30, 200), pt(14, 200)], 'webbing', 'rs', { key: 'bind' });
    sc.stitch([pt(26, 0), pt(26, 200)], true);
    sc.label(pt(60, 100), 'Einfassband um die Nahtzugabe, knappkantig', 'start');
    out.push({
      id: 'bind', title: 'Innennähte einfassen', tech: ['einfassen'],
      goal: 'Innen keine offenen Kanten – nichts franst, nichts verhakt sich im Reißverschluss.',
      action: 'Schneide die Nahtzugaben gleichmäßig auf 8 mm – dort, wo Gurtband in der Naht steckt, nicht ins Gurtband schneiden. [[Einfassen|Fasse]] die Nähte mit Einfassband ein: Band längs mittig falten, um die Kante legen, knappkantig durch alle Lagen steppen. Am Ende 1 cm einschlagen und überlappen.',
      stitch: 'Geradstich 3 mm', sa: '–',
      check: 'Das Band umschließt die Kante überall, auch in den Rundungen.',
      mistake: { problem: 'Band rutscht unten weg.', avoid: 'Band vorher um die Kante bügeln (Synthetik-Stufe) oder alle 4 cm klammern.' },
      scene: sc.done(40),
    });
  }
  out.push(...(o.post ?? []));
  return out;
}

const velcro = (where: string): Step => ({
  id: 'velcro', title: 'Klettlaschen aufnähen', tech: ['box-x', 'gurtband'],
  goal: 'Die Tasche bekommt Laschen, die sich um die Rohre wickeln lassen.',
  action: `Lege jede Klettlasche einfach (nicht gefaltet) auf die Außenseite: ${where}. Ein Ende 3 cm tief aufs Material, Hakenseite nach oben, das freie Ende zeigt quer über die Tasche. Nähe das Ende mit einer [[Box-X-Naht]] (2 × 2 cm) fest.`,
  stitch: 'Geradstich 3 mm, Box-X', sa: '–',
  check: 'Jede Lasche lässt sich frei um ein Rohr legen und auf sich selbst kletten.',
  mistake: { problem: 'Lasche als geschlossener Ring angenäht – sie geht nicht ums Rohr.', avoid: 'Nur EIN Ende festnähen; das andere bleibt frei.' },
  scene: { items: [{ kind: 'webbing', pts: [{ x: 0, y: 0 }, { x: 0, y: 200 }], width: 20 }, { kind: 'stitch', top: true, pts: [{ x: -10, y: 5 }, { x: 10, y: 5 }, { x: 10, y: 25 }, { x: -10, y: 25 }, { x: -10, y: 5 }, { x: 10, y: 25 }, { x: -10, y: 25 }, { x: 10, y: 5 }] }, { kind: 'label', at: { x: 30, y: 15 }, text: 'Box-X nur an einem Ende', anchor: 'start' }], pad: 40 },
});

const matsZip = (zl: number, per: number): MaterialItem[] => [
  { group: 'Kurzwaren', name: 'Spiral-Reißverschluss Größe 5 (wasserabweisend optional), fertig konfektioniert', qty: `mind. ${de(zl / 10)} cm` },
  { group: 'Kurzwaren', name: 'Einfassband/Ripsband 20 mm (Innennähte)', qty: `${de((2 * per + 100) / 10)} cm` },
];

// ---------- 07 Rahmentasche ----------
function frameCorners(a: number, b: number, c: number): P[] {
  // H = Steuerrohr oben (0,0), S = Sitzrohr oben (a,0), B = Tretlagernähe unten
  const x = (c * c - b * b + a * a) / (2 * a);
  const y = Math.sqrt(Math.max(1, c * c - x * x));
  const T = [pt(0, 0), pt(a, 0), pt(x, y)];
  // 12 mm nach innen versetzen (Rohre, Schweißnähte)
  const inset = 12;
  const lines = T.map((p, i) => { const q = T[(i + 1) % 3]; const n = norm({ x: -(q.y - p.y), y: q.x - p.x }); return [add(p, mul(n, -inset * -1)), add(q, mul(n, inset))] as [P, P]; });
  void lines;
  const L2 = T.map((p, i) => { const q = T[(i + 1) % 3]; const d = norm(sub(q, p)); const n = pt(-d.y, d.x); return [add(p, mul(n, inset)), add(q, mul(n, inset))] as [P, P]; });
  return T.map((_, i) => lineX(L2[(i + 2) % 3][0], L2[(i + 2) % 3][1], L2[i][0], L2[i][1])!);
}

function buildFrame(p: Params): Draft {
  const a = num(p, 'a'), b = num(p, 'b'), c = num(p, 'c'), D = num(p, 'W');
  const corners = frameCorners(a, b, c);
  const g = gussetBag({ corners, r: 35, depth: D, zip: true, panelName: 'Seitenteil', mirror: true });
  const zl = zipLen(g.topLen);
  const pieces: Piece[] = [...g.pieces, web('vtop', 'Klettlasche Oberrohr', 220, 3, 'Klettband-Gurt 20 mm'), web('vdown', 'Klettlasche Unterrohr', 220, 2, 'Klettband-Gurt 20 mm'), web('vseat', 'Klettlasche Sitzrohr', 220, 1, 'Klettband-Gurt 20 mm')];
  const area = Math.abs(g.outline.reduce((s, q, i) => { const r = g.outline[(i + 1) % g.outline.length]; return s + q.x * r.y - r.x * q.y; }, 0) / 2);
  const vol = (area * D) / 1e6;
  const steps = gussetSteps(pieces, g, {
    zip: true, depth: D, bind: true,
    pre: [velcro('3 Oberrohr-Laschen gleichmäßig verteilt auf eine Blendenhälfte neben dem Reißverschluss, 2 Unterrohr-Laschen und 1 Sitzrohr-Lasche mittig auf den Steg (die Stegabschnitte erkennst du an den Rundungs-Knipsen)')],
    post: [{
      id: 'finish', title: 'Wenden und montieren', tech: ['wenden'],
      goal: 'Die Tasche sitzt satt im Rahmendreieck.',
      action: 'Wende die Tasche durch den Reißverschluss und forme die Ecken aus. Setze sie ins Rahmendreieck, der Reißverschluss liegt oben. Ziehe die Oberrohr-Laschen so, dass die Tasche 5 mm unter dem Rohr hängt und der Schieber frei läuft, dann die übrigen Laschen um die Rohre.',
      check: 'Die Tasche berührt Kurbeln und Knie nicht und wackelt beim Wiegetritt nicht.',
      mistake: { problem: 'Schieber klemmt am Oberrohr.', avoid: 'Oberrohr-Laschen nicht ganz straff ziehen, 5 mm Luft lassen; einen Zipper-Anhänger aus Kordel anknoten.' },
      scene: new SceneBuilder(pieces).shape(g.outline, 'outer', 'rs', { key: 'final' }).done(60),
    }],
  });
  return {
    prep: commonPrep(['Rahmen messen: Innenmaße zwischen den Rohren, nicht Rohrmitte zu Rohrmitte. Nahtwerk zieht ringsum 1,2 cm für Rohre und Schweißnähte ab.', 'Breite vor dem Zuschnitt wählen: 5–7 cm; bei schmalem Q-Faktor oder breiten Knien eher 5 cm.']),
    pieces, seams: g.seams, steps,
    sizeLabel: `Dreieck ${de(a / 10)}/${de(b / 10)}/${de(c / 10)} cm, ${de(D / 10)} cm breit`,
    summary: [{ label: 'Oberrohr (innen)', value: `${de(a / 10)} cm` }, { label: 'Breite', value: `${de(D / 10)} cm` }, { label: 'Volumen', value: `ca. ${de(vol, 1)} l` }, { label: 'Reißverschluss', value: `${de(zl / 10)} cm` }],
    notes: D > 70 ? ['Über 7 cm Breite stoßen viele Fahrer mit den Knien an.'] : [],
    materials: [{ group: 'Stoff', name: 'X-Pac, Cordura 500D oder beschichtetes Nylon 210D', qty: '', fabric: 'outer' }, ...matsZip(zl, g.topLen + g.restLen),
      { group: 'Kurzwaren', name: 'Klettband-Gurte 20 mm × 22 cm', qty: '6' }, { group: 'Garn & Nadel', name: 'Polyester-Allesnäher, Jeansnadel 90/14', qty: '1 Spule' }],
    tools: ['Nähmaschine', 'Reißverschlussfuß', 'Stoffklammern', 'Maßband (Rahmen messen)', 'Feuerzeug'],
  };
}

export const framebag: PatternDef = {
  id: 'rahmentasche', nr: '07', title: 'Rahmentasche', subtitle: 'Bikepacking-Tasche, die exakt in dein Rahmendreieck passt – aus drei Maßen konstruiert.',
  category: 'Ausrüstung', level: 2, levelLabel: 'Mittel', hours: '4–5 h',
  intro: 'Kein Fahrrad gleicht dem anderen – deshalb gibt es Rahmentaschen meist nur als Maßanfertigung. Hier misst du drei Rohre, und Nahtwerk konstruiert Dreieck, Rundungen, Steg und Reißverschluss.',
  techniques: ['zuschnitt', 'reissverschluss', 'gurtband', 'boden-einsetzen', 'einfassen', 'wenden'],
  params: [
    { key: 'a', label: 'Oberrohr innen', group: 'dims', type: 'number', min: 300, max: 650, unit: 'cm', help: 'Vom Steuerrohr bis zum Sitzrohr, innen gemessen.' },
    { key: 'b', label: 'Sitzrohr nutzbar', group: 'dims', type: 'number', min: 200, max: 550, unit: 'cm', help: 'Vom Oberrohr abwärts, so weit die Tasche gehen soll.' },
    { key: 'c', label: 'Unterrohr nutzbar', group: 'dims', type: 'number', min: 250, max: 700, unit: 'cm', help: 'Vom Steuerrohr abwärts.' },
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 40, max: 90, unit: 'cm' },
    ...lookParams({ hardware: false }),
  ],
  defaults: { a: 520, b: 380, c: 560, W: 60, color: '#1F2022', thread: '#D23B1E' },
  build: buildFrame,
  mockup(p) {
    const corners = frameCorners(num(p, 'a'), num(p, 'b'), num(p, 'c'));
    const { pts } = roundPoly(corners, 35);
    const col = str(p, 'color');
    return extrude({ outline: pts, depth: num(p, 'W'), color: col, thread: threadOf(p, col), label: 'Rahmentasche', caption: `Rahmentasche · Oberrohr ${de(num(p, 'a') / 10)} cm`,
      extra: (m) => { const z1 = m(add(corners[0], pt(40, 22))), z2 = m(add(corners[1], pt(-40, 22))); return `<line x1="${f1(z1.x)}" y1="${f1(z1.y)}" x2="${f1(z2.x)}" y2="${f1(z2.y)}" stroke="#111" stroke-width="7"/><rect x="${f1(z2.x - 30)}" y="${f1(z2.y - 5)}" width="10" height="24" fill="#888" stroke="#000"/>`; } });
  },
};

// ---------- 08 Oberrohrtasche ----------
function buildTopTube(p: Params): Draft {
  const L = num(p, 'L'), H = num(p, 'H'), D = num(p, 'W');
  const corners = [pt(0, 0), pt(L, 0), pt(L - 15, H), pt(0, H)];
  const g = gussetBag({ corners, r: [22, 30, 30, 18], depth: D, zip: true, panelName: 'Seitenteil', mirror: true });
  const zl = zipLen(g.topLen);
  const pieces = [...g.pieces, web('vtt', 'Klettlasche Oberrohr', 220, 2, 'Klettband-Gurt 20 mm'), web('vst', 'Klettlasche Steuerrohr', 260, 1, 'Klettband-Gurt 20 mm')];
  const steps = gussetSteps(pieces, g, {
    zip: true, depth: D, bind: true,
    pre: [velcro('2 Oberrohr-Laschen mittig auf den Steg an der Unterseite (je 4 cm von den Enden der geraden Unterseite) und die lange Steuerrohr-Lasche waagerecht ans vordere Stegende, 2 cm unter der Oberkante')],
    post: [{
      id: 'finish', title: 'Wenden und montieren', tech: ['wenden'],
      goal: 'Snacks und Handy griffbereit auf dem Oberrohr.',
      action: 'Wende die Tasche durch den Reißverschluss, forme sie aus und befestige sie mit den Klettlaschen am Oberrohr und am Steuerrohr.',
      check: 'Die Tasche bleibt auch im Wiegetritt mittig und berührt die Knie nicht.',
      mistake: { problem: 'Tasche kippt zur Seite.', avoid: 'Die Steuerrohr-Lasche straff ziehen; Gewicht nach vorn packen.' },
      scene: new SceneBuilder(pieces).shape(g.outline, 'outer', 'rs', { key: 'final' }).done(40),
    }],
  });
  return {
    prep: commonPrep(), pieces, seams: g.seams, steps,
    sizeLabel: `${de(L / 10)} × ${de(H / 10)} × ${de(D / 10)} cm`,
    summary: [{ label: 'Länge', value: `${de(L / 10)} cm` }, { label: 'Höhe', value: `${de(H / 10)} cm` }, { label: 'Breite', value: `${de(D / 10)} cm` }],
    notes: [], materials: [{ group: 'Stoff', name: 'X-Pac oder Cordura 500D', qty: '', fabric: 'outer' }, ...matsZip(zl, g.topLen + g.restLen), { group: 'Kurzwaren', name: 'Klettband-Gurte 20 mm', qty: '3' }, { group: 'Garn & Nadel', name: 'Polyester-Allesnäher, Jeansnadel 90/14', qty: '1 Spule' }],
    tools: ['Nähmaschine', 'Reißverschlussfuß', 'Stoffklammern', 'Feuerzeug'],
  };
}
export const toptube: PatternDef = {
  id: 'oberrohrtasche', nr: '08', title: 'Oberrohrtasche', subtitle: 'Kleine Fahrradtasche fürs Oberrohr – Riegel, Handy, Werkzeug griffbereit.',
  category: 'Ausrüstung', level: 2, levelLabel: 'Einsteiger+', hours: '2–3 h',
  intro: 'Der ideale Einstieg in Reißverschluss und Steg: klein, schnell fertig, sofort im Einsatz. Danach traust du dich an die Rahmentasche.',
  techniques: ['zuschnitt', 'reissverschluss', 'gurtband', 'boden-einsetzen', 'einfassen', 'wenden'],
  params: [
    { key: 'L', label: 'Länge', group: 'dims', type: 'number', min: 150, max: 280, unit: 'cm' },
    { key: 'H', label: 'Höhe', group: 'dims', type: 'number', min: 60, max: 130, unit: 'cm' },
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 45, max: 90, unit: 'cm' },
    ...lookParams({ hardware: false }),
  ],
  defaults: { L: 210, H: 90, W: 60, color: '#B8935A', thread: '#1F2022' },
  build: buildTopTube,
  mockup(p) {
    const L = num(p, 'L'), H = num(p, 'H');
    const { pts } = roundPoly([pt(0, 0), pt(L, 0), pt(L - 15, H), pt(0, H)], [22, 30, 30, 18]);
    const col = str(p, 'color');
    return extrude({ outline: pts, depth: num(p, 'W'), color: col, thread: threadOf(p, col), label: 'Oberrohrtasche', caption: `Oberrohrtasche ${de(L / 10)} × ${de(H / 10)} cm`,
      extra: (m) => { const a = m(pt(20, 0), false), b = m(pt(L - 20, 0), true); return `<line x1="${f1(a.x)}" y1="${f1(a.y + num(p, 'W') * -0.22)}" x2="${f1(b.x)}" y2="${f1(b.y - num(p, 'W') * -0.22)}" stroke="#111" stroke-width="6"/>`; } });
  },
};

// ---------- 09 Hüfttasche (Ethno-Stil) ----------
function buildHip(p: Params): Draft {
  const W = num(p, 'W'), H = num(p, 'H'), D = num(p, 'D');
  const corners = [pt(0, 0), pt(W, 0), pt(W - 18, H), pt(18, H)];
  const g = gussetBag({ corners, r: [28, 28, 40, 40], depth: D, zip: true, panelName: 'Vorder-/Rückteil', mirror: false });
  const zl = zipLen(g.topLen);
  const pw = Math.round(W * 0.58), ph = Math.round(H * 0.5);
  const feature: Piece = rect('feature', 'Webstoff-Feld', 'contrast', 1, pw, ph, 12, {}, { note: 'Ein Stück gewebter Stoff (z. B. Ikat, Kilim, Webband-Patchwork) – das Herz der Tasche. Kanten 12 mm einschlagen.', marks: [{ kind: 'fold', pts: [pt(0, 0), pt(pw, 0)] }] });
  const panelP = g.pieces[0];
  panelP.marks.push({ kind: 'line', pts: [pt(W / 2 - pw / 2, H * 0.3), pt(W / 2 + pw / 2, H * 0.3), pt(W / 2 + pw / 2, H * 0.3 + ph), pt(W / 2 - pw / 2, H * 0.3 + ph), pt(W / 2 - pw / 2, H * 0.3)], label: 'Webstoff-Feld (nur Vorderteil)' });
  const belt = Math.round((num(p, 'waist') - W + 250) / 10) * 10; // Umfang − Taschenbreite + 25 cm zum Verstellen
  const pieces = [...g.pieces, feature, web('tabL', 'Gurtlasche Buchse (rechts)', 150, 1, 'Gurtband 25 mm'), web('belt', 'Hüftgurt (links)', belt, 1, 'Gurtband 25 mm')];
  const S = () => new SceneBuilder(pieces);
  const featStep: Step = (() => {
    const sc = S();
    const pv = sc.piece('panel', 'rs', W / 2, H / 2, { key: 'front' });
    void pv;
    sc.rect(W / 2 - pw / 2, H * 0.3, pw, ph, 'contrast', 'rs', { key: 'feature' });
    sc.stitch([pt(W / 2 - pw / 2 + 3, H * 0.3 + 3), pt(W / 2 + pw / 2 - 3, H * 0.3 + 3), pt(W / 2 + pw / 2 - 3, H * 0.3 + ph - 3), pt(W / 2 - pw / 2 + 3, H * 0.3 + ph - 3), pt(W / 2 - pw / 2 + 3, H * 0.3 + 3)], true);
    sc.label(pt(W / 2, -24), 'Webstoff-Feld knappkantig aufsteppen');
    return {
      id: 'feature', title: 'Webstoff-Feld aufsteppen', tech: ['aufgesetzte-tasche', 'absteppen'],
      goal: 'Das Vorderteil bekommt sein Gesicht: ein Feld aus gewebtem Stoff.',
      action: 'Versäubere zuerst alle Kanten des Webstoff-Felds mit Zickzack, dann bügle sie rundum 12 mm nach links um. Lege es mit der rechten Seite nach oben genau auf die Kreidemarkierung des Vorderteils und steppe es 3 mm von der Kante rundherum auf.',
      stitch: 'Geradstich 3 mm, Topstitch-Garn', sa: '12 mm Einschlag',
      check: 'Das Feld sitzt mittig und gerade, die Ecken sind spitz eingeschlagen.',
      mistake: { problem: 'Grober Webstoff franst unter dem Einschlag aus.', avoid: 'Kanten vorher mit Zickzack versäubern oder Bügeleinlage auf die Rückseite bügeln.' },
      scene: sc.done(40),
    };
  })();
  const steps = gussetSteps(pieces, g, {
    zip: true, depth: D, bind: true, pre: [featStep],
    attachText: 'Fädle die Buchse auf die Gurtlasche und lege sie doppelt. Schiebe sie an der rechten Schmalseite, das Hüftgurtband mit einem Ende an der linken Schmalseite – jeweils auf halber Höhe, 2,5 cm über die Kante hinaus zwischen die Lagen, Gurte zeigen nach innen.', names: { a: 'das Vorderteil (mit Webstoff-Feld)', b: 'das Rückteil', cut: 'Schneide Vorder- und Rückteil zu und übertrage die Webfeld-Markierung auf die rechte Seite des Vorderteils.' },
    post: [{
      id: 'finish', title: 'Wenden, Gurt einfädeln', tech: ['wenden', 'schnallen'],
      goal: 'Die Hüfttasche ist fertig und passt um Hüfte oder Brust.',
      action: 'Wende die Tasche durch den Reißverschluss. Nähe an beiden Gurtansätzen zusätzlich eine [[Box-X-Naht|Box-X]] durch Steg und Gurt. Fädle das freie Ende des Hüftgurts durch den Stecker der Steckschnalle (verstellbar), schlage das Ende 2 cm um und steppe es fest (Stopper).',
      check: 'Die Tasche trägt sich als Hüfttasche und quer über die Brust (Sling).',
      mistake: { problem: 'Gurt rutscht durch die Schnalle.', avoid: 'Gurt korrekt über den Mittelsteg der Schnalle zurückführen und das Ende mit einem Stopper sichern.' },
      scene: S().shape(g.outline, 'outer', 'rs', { key: 'final' }).rect(W / 2 - pw / 2, H * 0.3, pw, ph, 'contrast', 'rs', { key: 'feature' }).done(40),
    }],
  });
  return {
    prep: commonPrep(['Webstoff: Kaufe einen Rest gewebten Stoff (Ikat, Kilim, Jacquard, Webband) oder nimm ein Stück, das dir etwas bedeutet. Die Tasche lebt von diesem Feld.', 'Gurte, die in einer Naht stecken, ragen immer 2,5 cm über die Kante hinaus – so reißen sie nicht aus.']),
    pieces, seams: g.seams, steps,
    sizeLabel: `${de(W / 10)} × ${de(H / 10)} × ${de(D / 10)} cm`,
    summary: [{ label: 'Breite', value: `${de(W / 10)} cm` }, { label: 'Höhe', value: `${de(H / 10)} cm` }, { label: 'Tiefe', value: `${de(D / 10)} cm` }, { label: 'Gurt', value: `${de(belt / 10)} cm` }],
    notes: [], materials: [{ group: 'Stoff', name: 'Cordura 500D oder gewachster Canvas', qty: '', fabric: 'outer' }, { group: 'Stoff', name: 'Webstoff-Feld: gewebter Stoff deiner Wahl', qty: '', fabric: 'contrast' }, ...matsZip(zl, g.topLen + g.restLen),
      { group: 'Kurzwaren', name: 'Gurtband 25 mm', qty: `${de((belt + 150) / 10)} cm` }, { group: 'Hardware', name: 'Steckschnalle 25 mm', qty: '1' }, { group: 'Garn & Nadel', name: 'Allesnäher + Topstitch-Garn, Jeansnadel 100/16', qty: 'je 1' }],
    tools: ['Nähmaschine', 'Reißverschlussfuß', 'Stoffklammern', 'Bügeleisen', 'Feuerzeug'],
  };
}
export const hipbag: PatternDef = {
  id: 'hueftasche', nr: '09', title: 'Hüfttasche', subtitle: 'Sling und Hüfttasche mit Feld aus gewebtem Stoff – jedes Stück ein Unikat.',
  category: 'Ausrüstung', level: 2, levelLabel: 'Mittel', hours: '3–4 h',
  intro: 'Robuste Tasche, ehrliches Handwerk: Ein Feld aus gewebtem Stoff macht jede Tasche einzigartig – eine Idee, die viele Taschenmacher mit traditionellen Webern teilen. Du lernst Steg, Reißverschluss und Gurtschnallen.',
  techniques: ['zuschnitt', 'aufgesetzte-tasche', 'reissverschluss', 'schnallen', 'boden-einsetzen', 'einfassen', 'wenden'],
  params: [
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 200, max: 340, unit: 'cm' },
    { key: 'H', label: 'Höhe', group: 'dims', type: 'number', min: 110, max: 200, unit: 'cm' },
    { key: 'D', label: 'Tiefe', group: 'dims', type: 'number', min: 50, max: 110, unit: 'cm' },
    { key: 'waist', label: 'Hüft-/Brustumfang', group: 'dims', type: 'number', min: 700, max: 1400, unit: 'cm', help: 'Bestimmt die Gurtlänge (verstellbar).' },
    ...lookParams({ contrast: 'Webstoff-Feld (Farbton)', hardware: true }),
  ],
  defaults: { W: 260, H: 150, D: 70, waist: 1000, color: '#2F3A4A', contrast: '#8C3A23', thread: '#D9A441', hardware: 'black' },
  build: buildHip,
  mockup(p) {
    const W = num(p, 'W'), H = num(p, 'H');
    const { pts } = roundPoly([pt(0, 0), pt(W, 0), pt(W - 18, H), pt(18, H)], [28, 28, 40, 40]);
    const col = str(p, 'color'), con = str(p, 'contrast'), pw = W * 0.58, ph = H * 0.5;
    const hw = hwColor(str(p, 'hardware'));
    return extrude({ outline: pts, depth: num(p, 'D'), color: col, contrast: con, thread: threadOf(p, col), label: 'Hüfttasche', caption: `Hüfttasche ${de(W / 10)} × ${de(H / 10)} cm`,
      panel: [pt(W / 2 - pw / 2, H * 0.3), pt(W / 2 + pw / 2, H * 0.3), pt(W / 2 + pw / 2, H * 0.3 + ph), pt(W / 2 - pw / 2, H * 0.3 + ph)],
      extra: (m) => { const a = m(pt(0, H / 2)), b = m(pt(W, H / 2)), z1 = m(pt(25, 8)), z2 = m(pt(W - 25, 8)); return `<path d="M${f1(a.x)} ${f1(a.y)}h-60M${f1(b.x)} ${f1(b.y)}h70" stroke="#1F2022" stroke-width="18"/><rect x="${f1(b.x + 40)}" y="${f1(b.y - 14)}" width="30" height="28" rx="4" fill="${hw.base}" stroke="#000"/><line x1="${f1(z1.x)}" y1="${f1(z1.y)}" x2="${f1(z2.x)}" y2="${f1(z2.y)}" stroke="#111" stroke-width="6"/>`
        + Array.from({ length: 6 }, (_, i) => { const y = H * 0.3 + (ph * (i + 0.5)) / 6; const l = m(pt(W / 2 - pw / 2 + 4, y)), r = m(pt(W / 2 + pw / 2 - 4, y)); return `<line x1="${f1(l.x)}" y1="${f1(l.y)}" x2="${f1(r.x)}" y2="${f1(r.y)}" stroke="${shade(con, i % 2 ? 0.35 : -0.3)}" stroke-width="${f1(ph / 14)}" stroke-dasharray="${i % 2 ? '10 6' : '4 4 12 4'}"/>`; }).join(''); } });
  },
};

// ---------- 10 Messenger (Ethno-Stil) ----------
function buildMessenger(p: Params): Draft {
  const W = num(p, 'W'), H = num(p, 'H'), D = num(p, 'D');
  const HEM = 30;
  const corners = [pt(0, 0), pt(W, 0), pt(W, H), pt(0, H)];
  const g = gussetBag({ corners, r: [4, 4, 45, 45], depth: D, zip: false, panelName: 'Vorder-/Rückteil', openTopSa: HEM });
  // Öffnungskante bekommt Saum
  g.pieces[0].edges[0].sa = HEM;
  const fh = Math.round(H * 0.8);
  const flap = rect('flap', 'Klappe', 'outer', 1, W + 6, fh, SA, { top: 'Ansatz am Rückteil' }, {});
  const flapL = rect('flapl', 'Klappenfutter', 'contrast', 1, W + 6, fh, SA, { top: 'Ansatz am Rückteil' }, { note: 'Kontraststoff oder Webstoff – sichtbar, wenn die Klappe offen ist.' });
  const fw = Math.round(W * 0.62), fhh = Math.round(fh * 0.45);
  const feature = rect('feature', 'Webstoff-Feld', 'contrast', 1, fw, fhh, 12, {}, { note: 'Gewebter Stoff, Kanten 12 mm einschlagen, auf die Klappe steppen.' });
  flap.marks.push({ kind: 'line', pts: [pt((W + 6) / 2 - fw / 2, fh * 0.35), pt((W + 6) / 2 + fw / 2, fh * 0.35), pt((W + 6) / 2 + fw / 2, fh * 0.35 + fhh), pt((W + 6) / 2 - fw / 2, fh * 0.35 + fhh), pt((W + 6) / 2 - fw / 2, fh * 0.35)], label: 'Webstoff-Feld' });
  const strap = Math.round((num(p, 'body') * 0.75) / 10) * 10; // ca. 75 % der Körpergröße
  const pieces: Piece[] = [...g.pieces, flap, flapL, feature, web('strap', 'Schultergurt', strap, 1, 'Gurtband 38 mm', 38), web('strapTab', 'Gurtlasche', 160, 2, 'Gurtband 38 mm', 38), web('clipM', 'Klappengurt Stecker', 200, 2, 'Gurtband 20 mm', 20), web('clipF', 'Klappengurt Buchse', 90, 2, 'Gurtband 20 mm', 20)];
  const S = () => new SceneBuilder(pieces);
  const flapSteps: Step[] = [];
  {
    const sc = S();
    sc.piece('flap', 'rs', (W + 6) / 2, fh / 2);
    sc.rect((W + 6) / 2 - fw / 2, fh * 0.35, fw, fhh, 'contrast', 'rs', { key: 'feature' });
    for (const x of [(W + 6) * 0.25, (W + 6) * 0.75]) { sc.webbing([pt(x, fh + 6), pt(x, fh - 120)], 20, 'c' + x); sc.hw(pt(x, fh + 14), 'buckle-m', 90, 20); }
    sc.label(pt((W + 6) / 2, -24), 'Webstoff-Feld aufsteppen, Klappengurte an die Unterkante heften');
    flapSteps.push({
      id: 'flap-front', title: 'Klappe gestalten', tech: ['aufgesetzte-tasche', 'gurtband'],
      goal: 'Die Klappe trägt das Webstoff-Feld und die beiden Verschlussgurte.',
      action: 'Versäubere die Kanten des Webstoff-Felds mit Zickzack, bügle sie 12 mm nach links und steppe das Feld 3 mm von der Kante auf die Markierung der Klappe. Lege dann jeden Klappengurt (noch ohne Stecker) einfach auf die rechte Seite der Klappe: ein Ende bündig mit der Unterkante bei ¼ bzw. ¾ der Breite, der Gurt zeigt zur Klappenmitte. 5 mm von der Kante festheften.',
      stitch: 'Geradstich 3 mm', sa: '12 mm Einschlag / 5 mm Heften',
      check: 'Die Gurte sitzen bei ¼ und ¾ der Breite, das Feld ist mittig.',
      mistake: { problem: 'Gurtende ragt über die Kante und wird beim Nähen verdreht.', avoid: 'Vor dem Zusammennähen liegt der Gurt ganz auf der Klappe nach innen, nichts ragt über die Kante.' },
      scene: sc.done(40),
    });
    const sc2 = S();
    const f = sc2.piece('flap', 'ws', (W + 6) / 2, fh / 2, { flip: true });
    sc2.stitch([...f.edge('left').reverse(), ...f.edge('bottom').reverse(), ...f.edge('right').reverse()].reverse());
    sc2.label(pt((W + 6) / 2, -24), 'Klappe + Futter rechts auf rechts, oben offen');
    flapSteps.push({
      id: 'flap-sew', title: 'Klappe nähen und wenden', tech: ['rechts-auf-rechts', 'ecken', 'wenden', 'absteppen'],
      goal: 'Eine feste, saubere Klappe.',
      action: 'Lege Klappe und Klappenfutter [[rechts auf rechts]] (die Gurte liegen dazwischen). Nähe beide Seiten und die Unterkante, die Oberkante bleibt offen. Ecken zurückschneiden, wenden, ausformen, flach drücken und 5 mm rundherum absteppen.',
      stitch: 'Geradstich 3 mm · Absteppen 3,5 mm', sa: '10 mm',
      check: 'Nach dem Wenden ragen die Gurte unten aus der Klappe. Fädle jetzt die Stecker auf (verstellbar), schlage die Enden 2 cm um und steppe sie fest.',
      mistake: { problem: 'Gurt in der Seitennaht mitgefasst.', avoid: 'Gurte vor dem Nähen zur Mitte legen und klammern.' },
      scene: sc2.done(40), doctor: ['ecken-rund'],
    });
  }
  const hemStep: Step = (() => {
    const sc = S();
    sc.piece('panel', 'ws', W / 2, H / 2, { flip: true });
    sc.fold(pt(0, 0), pt(W, 0)); sc.stitch([pt(0, 12), pt(W, 12)], true);
    sc.label(pt(W / 2, -26), 'Vorderteil: Oberkante 1 + 2 cm umschlagen, absteppen');
    return {
      id: 'hem', title: 'Öffnungskante des Vorderteils säumen', tech: ['saum'],
      goal: 'Die Öffnung vorn ist sauber verarbeitet.',
      action: 'Schlage die Oberkante des Vorderteils und beide Schmalenden des Stegs je 10 mm und dann 20 mm zur linken Seite um und steppe 18 mm unter der Kante ab. Das Rückteil bleibt offen – dort kommt die Klappe an.',
      stitch: 'Geradstich 3,5 mm', sa: '10 + 20 mm',
      check: 'Saum gleichmäßig breit, flach.', mistake: { problem: 'Beide Seitenteile gesäumt.', avoid: 'Nur das Vorderteil (ohne Klappe) säumen.' },
      scene: sc.done(40),
    };
  })();
  const flapAttach: Step = (() => {
    const sc = S();
    sc.piece('panel', 'rs', W / 2, H / 2);
    sc.piece('flap', 'rs', W / 2, -fh / 2 + 10, { alpha: 0.9, sy: -1, key: 'flapOn' });
    sc.stitch([pt(0, 12), pt(W, 12)]);
    sc.label(pt(W / 2, H + 30), 'Klappe rechts auf rechts an die Oberkante des Rückteils');
    return {
      id: 'flap-attach', title: 'Klappe ans Rückteil nähen', tech: ['rechts-auf-rechts', 'einfassen'],
      goal: 'Die Klappe hängt fest am Rückteil.',
      action: 'Lege die Klappe mit der Außenseite (Webstoff-Feld) auf die rechte Seite des Rückteils, offene Kanten bündig mit dessen Oberkante, Klappe zeigt nach unten. Nähe 10 mm von der Kante und fasse die Nahtzugabe mit Einfassband ein.',
      stitch: 'Geradstich 3 mm', sa: '10 mm',
      check: 'Nach dem Nähen zeigt das Webfeld nach hinten. Über die Öffnung nach vorn gelegt, liegt das Webfeld außen.',
      mistake: { problem: 'Klappe zeigt nach dem Hochklappen das Futter nach außen.', avoid: 'Außenseite der Klappe liegt beim Nähen auf der rechten Seite des Rückteils.' },
      scene: sc.done(50),
    };
  })();
  const steps = gussetSteps(pieces, g, {
    zip: false, depth: D, bind: true, pre: [...flapSteps, hemStep], mid: [flapAttach],
    attachText: 'Fädle vorher jede Buchse auf ein 9-cm-Gurtstück und lege es doppelt. Nähe die offenen Enden (1 cm untergeschlagen) mit Box-X auf die rechte Seite des Vorderteils bei ¼ und ¾ der Breite, 5 cm über der Bodenrundung, Buchse zeigt nach oben – prüfe vorher, dass der Klappenstecker bis dorthin reicht.', names: { a: 'das Vorderteil', b: 'das Rückteil (mit Klappe)', cut: 'Schneide Vorder- und Rückteil zu.' }, open: true,
    post: [{
      id: 'strap', title: 'Gurtlaschen und Schultergurt', tech: ['box-x', 'schnallen', 'wenden'],
      goal: 'Der breite Schultergurt ist verstellbar befestigt.',
      action: 'Wende die Tasche. Fädle die Leiterschnalle auf eine Gurtlasche und lege sie doppelt (8 cm). Lege die offenen Enden 4 cm tief auf die Außenseite eines Stegendes, Schnalle zeigt nach oben, und nähe sie mit [[Box-X-Naht|Box-X]] durch Steg und Saum. Die zweite Lasche ohne Schnalle als Schlaufe ans andere Stegende. Schultergurt: ein Ende durch die Schlaufe, 4 cm zurücklegen, Box-X; das andere Ende durch die Leiterschnalle, 2 cm umschlagen und feststeppen (Stopper).',
      check: 'Mit 5 kg Inhalt halten Laschen und Gurt ohne Nachgeben.',
      mistake: { problem: 'Lasche reißt aus dem Steg.', avoid: 'Box-X durch Steg UND Saum nähen, nie nur durch eine Lage.' },
      scene: S().shape(g.outline, 'outer', 'rs', { key: 'final' }).done(40), doctor: ['naht-reisst', 'zu-dick'],
    }],
  });
  const seams: SeamCheck[] = [...g.seams, { id: 'flap', label: 'Klappe = Klappenfutter', a: [{ piece: 'flap', edge: 'bottom' }], b: [{ piece: 'flapl', edge: 'bottom' }], ease: 0 }];
  return {
    prep: commonPrep(['Webstoff: Ein Stück gewebter Stoff (Ikat, Kilim, Webband) macht die Klappe zum Unikat.']),
    pieces, seams, steps,
    sizeLabel: `${de(W / 10)} × ${de(H / 10)} × ${de(D / 10)} cm`,
    summary: [{ label: 'Breite', value: `${de(W / 10)} cm` }, { label: 'Höhe', value: `${de(H / 10)} cm` }, { label: 'Tiefe', value: `${de(D / 10)} cm` }, { label: 'Volumen', value: `ca. ${de((W * H * D) / 1e6, 0)} l` }],
    notes: [],
    materials: [{ group: 'Stoff', name: 'Gewachster Canvas oder Cordura 1000D', qty: '', fabric: 'outer' }, { group: 'Stoff', name: 'Klappenfutter + Webstoff-Feld', qty: '', fabric: 'contrast' },
      { group: 'Kurzwaren', name: 'Gurtband 38 mm', qty: `${de((strap + 320) / 10)} cm` }, { group: 'Kurzwaren', name: 'Gurtband 20 mm', qty: '58 cm' }, { group: 'Kurzwaren', name: 'Einfassband 20 mm', qty: '' },
      { group: 'Hardware', name: 'Leiterschnalle 38 mm', qty: '1' }, { group: 'Hardware', name: 'Steckschnallen 20 mm', qty: '2' }, { group: 'Garn & Nadel', name: 'Starkes Polyestergarn, Jeansnadel 100/16–110/18', qty: '1 Spule' }],
    tools: ['Nähmaschine (schafft 4–6 Lagen)', 'Stoffklammern', 'Bügeleisen', 'Feuerzeug', 'Lineal, Kreide'],
  };
}
export const messenger: PatternDef = {
  id: 'messenger', nr: '10', title: 'Messenger', subtitle: 'Umhängetasche mit großer Klappe, Webstoff-Feld und Steckschnallen – Laptop passt.',
  category: 'Ausrüstung', level: 3, levelLabel: 'Fortgeschritten', hours: '6–8 h',
  intro: 'Die Tasche für jeden Tag: Klappe mit Webstoff-Feld, breiter Gurt, Steckschnallen. Bringt Steg, Klappe, Einfassen und Box-X zusammen.',
  techniques: ['zuschnitt', 'aufgesetzte-tasche', 'gurtband', 'saum', 'rechts-auf-rechts', 'boden-einsetzen', 'einfassen', 'box-x', 'schnallen', 'wenden'],
  params: [
    { key: 'W', label: 'Breite', group: 'dims', type: 'number', min: 280, max: 460, unit: 'cm' },
    { key: 'H', label: 'Höhe', group: 'dims', type: 'number', min: 220, max: 380, unit: 'cm' },
    { key: 'D', label: 'Tiefe', group: 'dims', type: 'number', min: 80, max: 160, unit: 'cm' },
    { key: 'body', label: 'Körpergröße', group: 'dims', type: 'number', min: 1500, max: 2100, unit: 'cm', help: 'Bestimmt die Gurtlänge.' },
    ...lookParams({ contrast: 'Klappenfutter / Webstoff', hardware: true }),
  ],
  defaults: { W: 380, H: 290, D: 110, body: 1800, color: '#4B5534', contrast: '#8C3A23', thread: '#E9E1CF', hardware: 'brass' },
  build: buildMessenger,
  mockup(p) {
    const W = num(p, 'W'), H = num(p, 'H'), fh = H * 0.8;
    const { pts } = roundPoly([pt(0, 0), pt(W, 0), pt(W, H), pt(0, H)], [4, 4, 45, 45]);
    const col = str(p, 'color'), con = str(p, 'contrast'), hw = hwColor(str(p, 'hardware'));
    const fw = W * 0.62, fhh = fh * 0.45;
    return extrude({ outline: pts, depth: num(p, 'D'), color: col, contrast: con, thread: threadOf(p, col), label: 'Messenger', caption: `Messenger ${de(W / 10)} × ${de(H / 10)} cm`,
      extra: (m) => {
        const fl = [pt(-3, -4), pt(W + 3, -4), pt(W + 3, fh), pt(-3, fh)].map((q) => m(q));
        let s = `<polygon points="${fl.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ')}" fill="${shade(col, 0.08)}" stroke="${shade(col, -0.6)}" stroke-width="2"/>`;
        const fe = [pt(W / 2 - fw / 2, fh * 0.35), pt(W / 2 + fw / 2, fh * 0.35), pt(W / 2 + fw / 2, fh * 0.35 + fhh), pt(W / 2 - fw / 2, fh * 0.35 + fhh)].map((q) => m(q));
        s += `<polygon points="${fe.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' ')}" fill="${con}" stroke="${threadOf(p, col)}" stroke-dasharray="5 3" stroke-width="1.6"/>`;
        for (let i = 0; i < 7; i++) { const y = fh * 0.35 + (fhh * (i + 0.5)) / 7; const l = m(pt(W / 2 - fw / 2 + 4, y)), r = m(pt(W / 2 + fw / 2 - 4, y)); s += `<line x1="${f1(l.x)}" y1="${f1(l.y)}" x2="${f1(r.x)}" y2="${f1(r.y)}" stroke="${shade(con, i % 2 ? 0.4 : -0.3)}" stroke-width="${f1(fhh / 16)}" stroke-dasharray="${i % 2 ? '14 6' : '5 5'}"/>`; }
        for (const x of [W * 0.25, W * 0.75]) { const a = m(pt(x, fh - 90)), b = m(pt(x, fh + 40)); s += `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="#1F2022" stroke-width="14"/><rect x="${f1(b.x - 12)}" y="${f1(b.y - 8)}" width="24" height="26" rx="3" fill="${hw.base}" stroke="#000"/>`; }
        const sa = m(pt(0, 10), true), sb = m(pt(W, 10), true);
        s += `<path d="M${f1(sa.x)} ${f1(sa.y)}C${f1(sa.x - 40)} ${f1(sa.y - 260)} ${f1(sb.x + 40)} ${f1(sb.y - 260)} ${f1(sb.x)} ${f1(sb.y)}" fill="none" stroke="#1F2022" stroke-width="22"/>`;
        return s;
      } });
  },
};
void dist; void polyLen; void bool;
