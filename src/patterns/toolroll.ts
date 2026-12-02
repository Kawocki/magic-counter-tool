// Muster 01 – Werkzeugrolle (Ausrüstung, Einsteiger)
// Konstruktion: Fächer werden aus dem Querschnitt der Werkzeuge berechnet.
//   Umfang U = π·Ø (rund) bzw. 2·(Breite + Dicke) (flach)
//   Kanal auf dem Innenteil b = max(16, Breite + 8)   [mm]
//   Taschenstreifen je Fach s = U + 14 − b   (14 mm Spiel)
//   Mehrweite je Fach e = s − b wird unten als Falte gelegt → Streifen unten = Innenteil-Breite.
import { pt } from '../core/geom';
import { Piece, rectEdges, sa4 } from '../core/piece';
import type { PatternDef, Params, Draft, Step } from '../core/pattern';
import { str, bool } from '../core/pattern';
import { SceneBuilder } from '../core/scene';
import { commonPrep, lookParams, threadOf, weaveDefs, shade, hwColor, f1, de } from './common';

export interface Tool { n: string; l: number; w: number; t?: number }

const SA = 10;
const MARGIN = 30; // Rand links/rechts neben den Fächern
const HEM = 15; // Taschenstreifen oben: 2× 15 mm umschlagen

export function parseTools(s: string): Tool[] {
  try { const a = JSON.parse(s); if (Array.isArray(a)) return a.filter((t) => t && t.l > 0 && t.w > 0); } catch { /* */ }
  return [];
}

export function toolGeometry(tools: Tool[]) {
  return tools.map((t) => {
    const round = !t.t || t.t <= 0;
    const U = round ? Math.PI * t.w : 2 * (t.w + (t.t as number));
    const b = Math.max(16, Math.round(t.w + 8));
    const s = Math.max(b, Math.round(U + 14 - b));
    return { ...t, U, b, s, e: s - b };
  });
}

export function rollDims(p: Params) {
  const tools = toolGeometry(parseTools(str(p, 'tools')));
  const Lt = Math.max(80, ...tools.map((t) => t.l));
  const flap = bool(p, 'flap');
  const W = tools.reduce((s, t) => s + t.b, 0) + 2 * MARGIN;
  const S = tools.reduce((s, t) => s + t.s, 0) + 2 * MARGIN;
  const hp = Math.round(Math.min(180, Math.max(60, Lt * 0.55)));
  const F = flap ? Math.round(Math.min(90, Math.max(50, Lt * 0.35))) : 0;
  const H = Math.round(Lt + 15 + F);
  // Rolldurchmesser grob: Querschnittsfläche der Werkzeuge ×1,4 + Stofflagen
  const A = tools.reduce((s, t) => s + (t.t ? t.w * t.t : (Math.PI * t.w * t.w) / 4), 0) * 1.4;
  const D = Math.sqrt((4 * A) / Math.PI) + 12;
  const tie = Math.round((2 * Math.PI * D + 450) / 10) * 10;
  return { tools, Lt, W, S, hp, F, H, flap, D, tie };
}

function build(p: Params): Draft {
  const d = rollDims(p);
  const { tools, W, S, hp, F, H } = d;
  const closure = str(p, 'closure');

  // Kanalpositionen
  const xb: number[] = [MARGIN]; for (const t of tools) xb.push(xb[xb.length - 1] + t.b);
  const xs: number[] = [MARGIN]; for (const t of tools) xs.push(xs[xs.length - 1] + t.s);

  const outer: Piece = {
    id: 'outer', name: 'Außenteil', material: 'outer', count: 1,
    edges: rectEdges(W, H, sa4(SA)).map((e) => ({ ...e, name: { top: 'Oberkante', right: 'rechte Kante', bottom: 'Unterkante', left: 'linke Kante' }[e.id] })),
    // Bindeband an der LINKEN Kante des Außenteils: Von innen betrachtet ist das die rechte Kante,
    // also das Ende, das nach dem Rollen (von links nach rechts) außen liegt.
    notches: [{ edge: 'left', at: F + (H - F) / 2, fromEnd: true }, ...(F ? [{ edge: 'right', at: F }, { edge: 'left', at: F, fromEnd: true }] : [])],
    grain: [pt(W * 0.15, H * 0.25), pt(W * 0.15, H * 0.75)],
    marks: F ? [{ kind: 'fold', pts: [pt(0, F), pt(W, F)], label: 'Klappe umlegen' }] : [],
    labelAt: pt(W * 0.55, H * 0.55),
    note: F ? `Oben sind ${de(F / 10)} cm Schutzklappe enthalten – Klappenmarke an beiden Seitenkanten mit Kreide setzen.` : undefined,
  };
  const inner: Piece = {
    id: 'inner', name: 'Innenteil', material: 'lining', count: 1,
    edges: rectEdges(W, H, sa4(SA)).map((e) => ({ ...e, name: { top: 'Oberkante', right: 'rechte Kante', bottom: 'Unterkante', left: 'linke Kante' }[e.id] })),
    notches: [
      ...xb.slice(1, -1).map((x) => ({ edge: 'bottom', at: x, fromEnd: true })),
      ...(F ? [{ edge: 'right', at: F }, { edge: 'left', at: F, fromEnd: true }] : []),
      { edge: 'left', at: hp, fromEnd: false },
    ],
    grain: [pt(MARGIN / 2, H * 0.1), pt(MARGIN / 2, H * 0.1 + Math.min(120, H * 0.4))],
    marks: [
      ...xb.slice(1, -1).map((x) => ({ kind: 'stitch' as const, pts: [pt(x, H - hp), pt(x, H)] })),
      { kind: 'line', pts: [pt(0, H - hp), pt(W, H - hp)], label: 'Oberkante Taschen' },
      ...(F ? [{ kind: 'fold' as const, pts: [pt(0, F), pt(W, F)], label: 'Klappe umlegen' }] : []),
    ],
    labelAt: pt(W / 2, (H - hp) / 2 + 4),
  };
  const stripEdges = rectEdges(S, hp, { top: 2 * HEM, right: SA, bottom: SA, left: SA }).map((e) => ({ ...e, name: { top: 'Oberkante (Saum)', right: 'rechte Kante', bottom: 'Unterkante', left: 'linke Kante' }[e.id] }));
  const pleatNotches: { edge: string; at: number; fromEnd?: boolean; double?: boolean }[] = [];
  const pleatMarks: Piece['marks'] = [];
  tools.forEach((t, i) => {
    const c = xs[i] + t.s / 2;
    if (t.e >= 4) {
      pleatNotches.push({ edge: 'bottom', at: c - t.e / 2, fromEnd: true }, { edge: 'bottom', at: c + t.e / 2, fromEnd: true, double: true });
      pleatMarks.push({ kind: 'line', pts: [pt(c - t.e / 2, hp - 25), pt(c - t.e / 2, hp)] }, { kind: 'line', pts: [pt(c + t.e / 2, hp - 25), pt(c + t.e / 2, hp)] });
    }
  });
  const strip: Piece = {
    id: 'strip', name: 'Taschenstreifen', material: 'contrast', count: 1,
    edges: stripEdges,
    notches: [
      ...xs.slice(1, -1).map((x) => ({ edge: 'bottom', at: x, fromEnd: true })),
      ...xs.slice(1, -1).map((x) => ({ edge: 'top', at: x })),
      ...pleatNotches,
    ],
    grain: [pt(12, hp * 0.2), pt(12, hp * 0.8)],
    marks: [
      ...xs.slice(1, -1).map((x) => ({ kind: 'stitch' as const, pts: [pt(x, 0), pt(x, hp)] })),
      ...pleatMarks,
      { kind: 'fold', pts: [pt(0, -HEM), pt(S, -HEM)], label: '2. Bruch' },
      { kind: 'fold', pts: [pt(0, 0), pt(S, 0)] },
    ],
    labelAt: pt(S / 2, hp * 0.42),
    note: 'Oberkante: erst 15 mm, dann nochmal 15 mm nach links umbügeln.',
  };

  const pieces: Piece[] = [outer, inner, strip];
  if (closure === 'band') {
    pieces.push({
      id: 'tie', name: 'Bindeband', material: 'webbing', count: 1, edges: rectEdges(20, d.tie, sa4(0)), notches: [], marks: [],
      grain: [pt(10, 20), pt(10, d.tie - 20)], notion: { width: 20, length: d.tie, label: `Köperband/Gurtband 20 mm, ${de(d.tie / 10)} cm` },
    });
  } else {
    pieces.push({
      id: 'strapA', name: 'Gurt mit Steckschnalle', material: 'webbing', count: 1, edges: rectEdges(25, Math.round(Math.PI * d.D + 250), sa4(0)), notches: [], marks: [],
      grain: [pt(12, 20), pt(12, 60)], notion: { width: 25, length: Math.round(Math.PI * d.D + 250), label: `Gurtband 25 mm, ${de(Math.round(Math.PI * d.D + 250) / 10)} cm (Schnalle, verstellbar)` },
    }, {
      id: 'strapB', name: 'Schlaufe Gegenstück', material: 'webbing', count: 1, edges: rectEdges(25, 140, sa4(0)), notches: [], marks: [],
      grain: [pt(12, 20), pt(12, 60)], notion: { width: 25, length: 140, label: 'Gurtband 25 mm, 14 cm (hält das Gegenstück der Schnalle)' },
    });
  }

  const ease = tools.reduce((s, t) => s + (t.e >= 4 ? t.e : 0), 0);
  const easeSmall = tools.reduce((s, t) => s + (t.e < 4 ? t.e : 0), 0);

  const seams = [
    { id: 'strip-bottom', label: 'Taschenstreifen unten (nach Falten) = Innenteil unten', a: [{ piece: 'inner', edge: 'bottom' }], b: [{ piece: 'strip', edge: 'bottom' }], ease: ease + easeSmall, tol: 0.5 },
    { id: 'strip-left', label: 'Taschenstreifen Seitenkante = Innenteil bis Knips', a: [{ piece: 'inner', edge: 'left', from: 0, to: hp }], b: [{ piece: 'strip', edge: 'left' }], ease: 0 },
    { id: 'outer-inner', label: 'Außenteil = Innenteil (rundherum)', a: ['top', 'right', 'bottom', 'left'].map((e) => ({ piece: 'outer', edge: e })), b: ['top', 'right', 'bottom', 'left'].map((e) => ({ piece: 'inner', edge: e })), ease: 0 },
    ...tools.map((t, i) => ({ id: `fach-${i}`, label: `Fach ${i + 1} (${t.n}): Streifen − Kanal = Faltentiefe`, a: [{ piece: 'inner', edge: 'bottom', from: W - xb[i + 1], to: W - xb[i] }], b: [{ piece: 'strip', edge: 'bottom', from: S - xs[i + 1], to: S - xs[i] }], ease: t.e, tol: 0.5 })),
  ];

  const steps = buildSteps(pieces, d, xb, xs, closure);

  return {
    prep: commonPrep(), pieces, seams, steps,
    sizeLabel: `B ${de(W / 10)} × H ${de(H / 10)} cm, ${tools.length} Fächer`,
    summary: [
      { label: 'Fertig offen (B × H)', value: `${de(W / 10)} × ${de(H / 10)} cm` },
      { label: 'Fächer', value: `${tools.length}` },
      { label: 'Taschenhöhe', value: `${de(hp / 10)} cm` },
      { label: 'Schutzklappe', value: d.flap ? `${de(F / 10)} cm` : 'ohne' },
      { label: 'Gerollt (ca.)', value: `Ø ${de(d.D / 10)} cm` },
    ],
    notes: [
      ...tools.filter((t) => t.l > d.Lt - 1 && t.l > 260).map((t) => `${t.n} ist mit ${de(t.l / 10)} cm recht lang – die Rolle wird entsprechend hoch.`),
      ...(tools.length > 14 ? ['Mehr als 14 Fächer: Die Rolle wird sehr breit. Überlege, zwei Rollen zu nähen.'] : []),
    ],
    materials: [
      { group: 'Stoff', name: 'Oberstoff außen: Canvas oder gewachster Canvas, 300–400 g/m²', qty: '', fabric: 'outer' },
      { group: 'Stoff', name: 'Innenteil: Baumwoll-Canvas oder Segeltuch, 250–350 g/m²', qty: '', fabric: 'lining' },
      { group: 'Stoff', name: 'Taschenstreifen: Canvas in Kontrastfarbe (oder Rest vom Oberstoff)', qty: '', fabric: 'contrast' },
      { group: 'Garn & Nadel', name: 'Polyester-Allesnäher (Nähte) + Jeans-/Topstitch-Garn (Absteppen)', qty: 'je 1 Spule' },
      { group: 'Garn & Nadel', name: 'Jeansnadel 100/16', qty: '1–2' },
      ...(closure === 'band'
        ? [{ group: 'Kurzwaren' as const, name: 'Köperband oder weiches Gurtband 20 mm', qty: `${de(d.tie / 10)} cm` }]
        : [{ group: 'Kurzwaren' as const, name: 'Gurtband 25 mm', qty: `${de((Math.round(Math.PI * d.D + 250) + 140) / 10)} cm` }, { group: 'Hardware' as const, name: 'Steckschnalle 25 mm', qty: '1' }]),
    ],
    tools: ['Nähmaschine mit Geradstich', 'Stoffschere', 'Lineal (mind. 50 cm) und Geodreieck oder Anschlagwinkel', 'Feuerzeug (Gurtbandenden versiegeln)', 'Schneiderkreide oder Trickmarker', 'Stecknadeln oder Stoffklammern', 'Bügeleisen', 'Stumpfer Stab zum Ecken-Ausformen (z. B. Essstäbchen)'],
  };
}

function buildSteps(pieces: Piece[], d: ReturnType<typeof rollDims>, xb: number[], xs: number[], closure: string): Step[] {
  const { W, S, H, hp, F } = d;
  const steps: Step[] = [];
  const S0 = () => new SceneBuilder(pieces);

  // 1 Zuschnitt
  {
    const s = S0();
    s.piece('outer', 'rs', W / 2, H / 2);
    s.piece('inner', 'rs', W * 1.5 + 60, H / 2);
    s.piece('strip', 'rs', W + 30, H + 60 + hp / 2);
    s.label(pt(W / 2, -20), 'Außenteil'); s.label(pt(W * 1.5 + 60, -20), 'Innenteil'); s.label(pt(W + 30, H + 60 + hp + 34), 'Taschenstreifen');
    steps.push({
      id: 'cut', title: 'Teile zuschneiden und markieren', tech: ['zuschnitt', 'knipsen'],
      goal: 'Drei Stoffteile liegen fertig vor dir, alle Knipse und Markierungen sind übertragen.',
      action: 'Lege jedes Schnittteil mit dem Fadenlauf-Pfeil parallel zur Webkante und schneide Außenteil, Innenteil und Taschenstreifen an der durchgezogenen Außenlinie zu (1 cm [[Nahtzugabe]] ist enthalten). Schneide jeden [[Knips]] 5 mm tief ein und übertrage mit Kreide die Linie „Oberkante Taschen“ auf die rechte Seite des Innenteils.',
      check: 'Kanten gerade, Ecken rechtwinklig, Knipse höchstens 5 mm tief. An beiden Seitenkanten von Außen- und Innenteil sitzt der Knips für die Schutzklappe.',
      mistake: { problem: 'Knipse zu tief eingeschnitten – sie reichen über die Nählinie.', avoid: 'Schneide nur mit der Scherenspitze und höchstens halb so tief wie die [[Nahtzugabe]].' },
      scene: s.done(40), doctor: ['schief-zugeschnitten'],
    });
  }
  // 2 Saum Taschenstreifen umbügeln
  {
    const s = S0();
    const st = s.piece('strip', 'ws', S / 2, hp / 2, { flip: true });
    const top = st.edge('top');
    s.fold(top[0], top[1]);
    s.curveArrow(pt(S * 0.3, -HEM * 1.6), pt(S * 0.3, HEM * 0.9), -0.6, true);
    s.label(pt(S * 0.5, -48), '15 mm umbügeln, dann nochmal 15 mm');
    steps.push({
      id: 'hem-press', title: 'Oberkante Taschenstreifen umbügeln', tech: ['buegeln', 'saum'],
      goal: 'Die obere Kante bekommt einen sauberen [[doppelt umgeschlagener Saum|doppelten Saum]], der nicht ausfranst.',
      action: 'Lege den Streifen mit der linken Seite nach oben. Falte die lange Oberkante 15 mm zu dir hin um, so dass sie auf der linken Seite liegt, und bügle. Falte noch einmal 15 mm in dieselbe Richtung und bügle.',
      sa: '2 × 15 mm', check: 'Die offene Schnittkante ist im Saum verschwunden. Der Saum ist überall gleich breit (15 mm).',
      mistake: { problem: 'Saum wird ungleich breit.', avoid: 'Schneide dir einen Pappstreifen mit 15-mm-Markierung als [[Bügelschablone]].' },
      scene: s.done(50),
    });
  }
  // 3 Saum absteppen
  {
    const s = S0();
    const st = s.piece('strip', 'rs', S / 2, hp / 2);
    const line = st.edge('top', 0, undefined, 12);
    s.stitch(line, true);
    s.arrow([pt(S * 0.1, -25), pt(S * 0.35, -25)]);
    s.label(pt(S * 0.5, -40), 'Absteppen 12 mm unter der Oberkante');
    steps.push({
      id: 'hem-sew', title: 'Saum absteppen', tech: ['absteppen', 'saum'],
      goal: 'Der Saum ist fest und sieht von außen sauber aus.',
      action: 'Steppe den umgebügelten Saum von der rechten Seite aus 12 mm unter der Oberkante ab. Am Anfang und Ende [[verriegeln]].',
      stitch: 'Geradstich 3,5 mm · Oberfaden Topstitch-Garn, Unterfaden Allesnäher', sa: '–',
      check: 'Die Naht läuft parallel zur Kante und hat auf der Rückseite den inneren Saumbruch erfasst.',
      mistake: { problem: 'Naht verfehlt hinten den Saumbruch.', avoid: 'Stecke den Saum vorher alle 8 cm fest und kontrolliere hinten nach den ersten 5 cm.' },
      scene: s.done(50), doctor: ['naht-schief'],
    });
  }
  // 4 Kanäle anzeichnen
  {
    const s = S0();
    const inn = s.piece('inner', 'rs', W / 2, H / 2);
    s.rect(0, H - hp, W, hp, 'contrast', 'rs', { key: 'strip' });
    for (let i = 1; i < xb.length - 1; i++) s.mark([inn.pt(pt(xb[i], H - hp)), inn.pt(pt(xb[i], H))]);
    s.label(inn.pt(pt(W / 2, H - hp - 14)), 'Linien auf den Streifen: Knips unten → Knips oben');
    if (xb.length > 2) s.dim(inn.pt(pt(xb[0], H + 25)), inn.pt(pt(xb[1], H + 25)), `${de((xb[1] - xb[0]) / 10)} cm`);
    steps.push({
      id: 'mark', title: 'Kanallinien auf den Taschenstreifen zeichnen', tech: ['anzeichnen'],
      goal: 'Du siehst auf dem Streifen genau, wo jedes Fach abgenäht wird.',
      action: 'Ziehe auf dem festgehefteten Taschenstreifen von jedem Kanalknips an der Unterkante eine senkrechte Kreidelinie bis zum passenden Knips an der Saumkante. Halte den Streifen dabei an der Linie glatt – die Mehrweite zwischen zwei Linien wölbt sich nach oben, das ist richtig.',
      check: `Auf dem Streifen stehen ${xb.length - 2} senkrechte Linien, jede im rechten Winkel zur Unterkante.`,
      mistake: { problem: 'Linien laufen schräg – die Fächer werden oben enger oder weiter.', avoid: 'Lege ein Geodreieck oder einen Winkel an der Unterkante an, nicht nach Augenmaß.' },
      scene: s.done(40),
    });
  }
  // 5 Taschenstreifen auflegen, Falten legen
  {
    const s = S0();
    s.piece('inner', 'rs', W / 2, H / 2);
    // Streifen nach dem Falten: Breite W, als Form gezeichnet
    const y0 = H - hp;
    s.rect(0, y0, W, hp, 'contrast', 'rs', { key: 'strip' });
    for (let i = 0; i < d.tools.length; i++) {
      const t = d.tools[i];
      if (t.e < 4) continue;
      const c = (xb[i] + xb[i + 1]) / 2;
      s.edgeLine([pt(c, H - 30), pt(c, H)]);
      s.curveArrow(pt(c - t.e / 2 - 6, H + 22), pt(c + 2, H + 6), 0.4);
    }
    s.label(pt(W / 2, H + 52), 'Unten in jedem Fach eine Falte: Knips auf Doppelknips legen');
    steps.push({
      id: 'pleats', title: 'Taschenstreifen auflegen und Falten legen', tech: ['falten', 'stecken'],
      goal: 'Der Streifen ist unten genauso breit wie das Innenteil. Die Mehrweite bildet später den Bauch jedes Fachs.',
      action: 'Lege den Streifen mit der rechten (schönen) Seite nach oben auf die rechte Seite des Innenteils: Unterkanten genau aufeinander, Saum oben, Seitenkanten bündig. Jedes Fach hat unten einen Einfach- und einen Doppelknips: Fasse den Stoff am Einfachknips, lege ihn genau auf den Doppelknips und stecke die so entstandene [[Falte]] mit einer Nadel quer zur Unterkante fest. Alle Falten liegen in dieselbe Richtung.',
      check: 'Die Kanalknipse von Streifen und Innenteil liegen genau übereinander. Die Seitenkanten sind bündig.',
      mistake: { problem: 'Am Ende bleibt Streifen übrig oder fehlt.', avoid: 'Arbeite von links nach rechts und kontrolliere nach jeder Falte, ob der nächste Kanalknips passt.' },
      scene: s.done(40),
    });
  }
  // 6 Heften
  {
    const s = S0();
    s.piece('inner', 'rs', W / 2, H / 2);
    s.rect(0, H - hp, W, hp, 'contrast', 'rs', { key: 'strip' });
    s.stitch([pt(-5, H - hp), pt(-5, H + 5), pt(W + 5, H + 5), pt(W + 5, H - hp)]);
    s.arrow([pt(W * 0.2, H + 30), pt(W * 0.5, H + 30)]);
    steps.push({
      id: 'baste', title: 'Unterkante und Seiten festheften', tech: ['heften'],
      goal: 'Falten und Streifen können beim Kanalnähen nicht mehr verrutschen.',
      action: 'Nähe den Streifen an der Unterkante und den beiden Seiten 5 mm von der Kante fest ([[Heften]] mit der Maschine).',
      stitch: 'Geradstich, Stichlänge 4 mm', sa: '5 mm (liegt in der Nahtzugabe)',
      check: 'Die Naht liegt vollständig innerhalb der 10-mm-Nahtzugabe. Alle Falten sind erfasst.',
      mistake: { problem: 'Falte springt beim Nähen auf.', avoid: 'Ziehe jede Stecknadel heraus, kurz bevor sie unter das Nähfüßchen kommt, und nähe über die Falten mit dem Handrad.' },
      scene: s.done(40),
    });
  }
  // 7 Kanäle nähen
  {
    const s = S0();
    s.piece('inner', 'rs', W / 2, H / 2, { sa: true });
    s.rect(0, H - hp, W, hp, 'contrast', 'rs', { key: 'strip' });
    for (let i = 1; i < xb.length - 1; i++) s.stitch([pt(xb[i], H - hp), pt(xb[i], H)], true);
    if (xb.length > 2) { s.arrow([pt(xb[1] + 14, H - hp + 6), pt(xb[1] + 14, H - 8)]); s.label(pt(xb[1] + 20, H - hp - 12), 'oben verriegeln', 'start', 'red'); }
    steps.push({
      id: 'channels', title: 'Fächer abnähen', tech: ['absteppen', 'verriegeln'],
      goal: 'Jedes Werkzeug bekommt sein eigenes Fach.',
      action: 'Nähe jede Kreidelinie auf dem Taschenstreifen ab. Beginne an der Saumkante und nähe dort dreimal vor und zurück ([[verriegeln]]), dann bis zur Unterkante; dort einfach verriegeln.',
      stitch: 'Geradstich 3,0 mm · Ober- und Unterfaden Allesnäher', sa: '–',
      check: 'Jede Naht beginnt genau an der Saumkante und ist oben dreifach vor- und zurückgenäht.',
      mistake: { problem: 'Oben reißen die Fächer nach einiger Zeit auf.', avoid: 'Die Oberkante trägt die meiste Last: dreimal vor und zurück nähen. Noch stabiler ist ein Dreieck: 5 mm schräg nach rechts, 5 mm waagerecht zurück zur Linie, dann die Linie hinunter.' },
      scene: s.done(40), doctor: ['naht-reisst', 'naht-schief'],
    });
  }
  // 8 Verschluss auf Außenteil
  {
    const s = S0();
    const o = s.piece('outer', 'rs', W / 2, H / 2);
    const yb = F + (H - F) / 2;
    if (closure === 'band') {
      s.webbing([pt(0, yb - 6), pt(W * 0.55, yb - 6)], 20, 'tie');
      s.webbing([pt(0, yb + 6), pt(W * 0.5, yb + 18)], 20, 'tie2');
      s.label(pt(W * 0.5, yb - 30), 'Band in der Mitte falten, Bruch an die Kante');
    } else {
      s.webbing([pt(0, yb), pt(W * 0.45, yb)], 25, 'tie');
      s.hw(pt(W * 0.48, yb), 'buckle-f', 0, 25);
      s.label(pt(W * 0.5, yb - 30), 'Schlaufe mit Schnallen-Gegenstück');
    }
    s.stitch([o.pt(pt(5, yb - 22)), o.pt(pt(5, yb + 22))]);
    steps.push({
      id: 'tie', title: closure === 'band' ? 'Bindeband auf das Außenteil heften' : 'Gurtschlaufe auf das Außenteil heften', tech: ['heften'],
      goal: 'Der Verschluss wird später in der Naht mitgefasst und sitzt bombenfest.',
      action: `Versiegle zuerst die Bandenden (Gurtband: kurz mit dem Feuerzeug anschmelzen; Köperband: zweimal 5 mm einschlagen und absteppen). Lege das Außenteil mit der rechten Seite nach oben, Klappenseite oben. ${closure === 'band' ? 'Falte das Band in der Mitte und lege den Bruch quer zur linken Seitenkante, bündig mit der Schnittkante auf Höhe des Knipses. Beide Bandenden liegen flach Richtung Mitte.' : 'Fädle das Schnallen-Gegenstück auf die kurze Schlaufe und lege sie doppelt quer an den Knips der linken Kante, Schnalle zeigt zur Mitte.'} Nähe das Band 5 mm von der Kante fest.`,
      stitch: 'Geradstich, Stichlänge 3 mm, zweimal hin und zurück', sa: '5 mm',
      check: 'Das Band zeigt zur Mitte des Außenteils. Nichts ragt über die Außenkante hinaus.',
      mistake: { problem: 'Band zeigt nach außen – nach dem Wenden hängt es innen.', avoid: 'Merksatz: Alles, was später außen sein soll, zeigt vor dem Wenden nach innen.' },
      scene: s.done(40),
    });
  }
  // 9 Rechts auf rechts, rundherum nähen
  {
    const s = S0();
    s.piece('outer', 'rs', W / 2, H / 2, { alpha: 0.35 });
    const inn = s.piece('inner', 'ws', W / 2 + 14, H / 2 + 14, { flip: true, key: 'inner' });
    const gap = Math.min(140, W * 0.4);
    const box = inn.box();
    s.stitch([pt(box.x + box.w / 2 - gap / 2, box.y), pt(box.x, box.y), pt(box.x, box.y + box.h), pt(box.x + box.w, box.y + box.h), pt(box.x + box.w, box.y), pt(box.x + box.w / 2 + gap / 2, box.y)]);
    s.label(pt(box.x + box.w / 2, box.y - 22), `Wendeöffnung ${de(gap / 10)} cm offen lassen`, 'middle', 'red');
    s.pin(pt(box.x + 20, box.y + box.h / 2), 0); s.pin(pt(box.x + box.w - 20, box.y + box.h / 2), 180);
    steps.push({
      id: 'sew-around', title: 'Außen- und Innenteil rundherum zusammennähen', tech: ['rechts-auf-rechts', 'wendeoeffnung'],
      goal: 'Beide Lagen sind verbunden. Durch eine Öffnung wird später gewendet.',
      action: `Lege Innenteil und Außenteil [[rechts auf rechts]] (Taschen nach innen) und stecke rundherum. Nähe einmal herum, 10 mm von der Kante. 10 mm vor jeder Ecke: Nadel im Stoff lassen, Füßchen heben, Stoff um 90° drehen, Füßchen senken, weiternähen. Lass an der Klappenseite (gegenüber den Taschen) in der Mitte ${de(gap / 10)} cm offen ([[Wendeöffnung]]) und verriegele an beiden Enden der Öffnung.`,
      stitch: 'Geradstich 3,0 mm · über die Falten an der Unterkante mit dem Handrad', sa: '10 mm',
      check: 'Die Naht liegt 10 mm von der Kante. Die Bandenden sind nicht mitgefasst (nur die Mitte in der Naht).',
      mistake: { problem: 'Bandenden versehentlich in der Seitennaht mitgenäht.', avoid: 'Rolle die Bandenden zur Mitte zusammen und stecke sie mit einer Nadel fest, bevor du nähst.' },
      scene: s.done(50), doctor: ['stoff-schiebt'],
    });
  }
  // 10 Ecken zurückschneiden
  {
    const s = S0();
    const inn = s.piece('inner', 'ws', W / 2, H / 2, { flip: true });
    const b = inn.box();
    for (const c of [pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x, b.y + b.h), pt(b.x + b.w, b.y + b.h)]) {
      const sx = c.x < W / 2 ? -1 : 1, sy = c.y < H / 2 ? -1 : 1;
      s.cut([pt(c.x + sx * 10 - sx * 4, c.y + sy * 10 + sy * 6), pt(c.x + sx * 10 + sx * 6, c.y + sy * 10 - sy * 4)]);
    }
    s.stitch([pt(b.x, b.y), pt(b.x, b.y + b.h), pt(b.x + b.w, b.y + b.h), pt(b.x + b.w, b.y)]);
    s.label(pt(b.x + b.w / 2, b.y + b.h + 34), 'Ecken schräg abschneiden – 2 mm vor der Naht stoppen');
    steps.push({
      id: 'corners', title: 'Ecken zurückschneiden', tech: ['ecken'],
      goal: 'Nach dem Wenden werden die Ecken spitz statt rund und dick.',
      action: 'Schneide an allen vier Ecken die [[Nahtzugabe]] schräg ab. Halte 2 mm Abstand zur Naht.',
      check: 'An jeder Ecke ist ein Dreieck Stoff weg, die Naht ist unverletzt.',
      mistake: { problem: 'In die Naht geschnitten – nach dem Wenden ein Loch.', avoid: 'Schneide in zwei Zügen und schau vor dem letzten Schnitt genau hin.' },
      scene: s.done(50), doctor: ['ecken-rund'],
    });
  }
  // 11 Wenden
  {
    const s = S0();
    s.piece('outer', 'rs', W / 2, H / 2);
    s.curveArrow(pt(W * 0.25, H * 0.75), pt(W * 0.45, -10), 0.35, true);
    s.curveArrow(pt(W * 0.75, H * 0.75), pt(W * 0.55, -10), -0.35, true);
    s.label(pt(W / 2, -30), 'Durch die Öffnung wenden, Ecken ausformen');
    steps.push({
      id: 'turn', title: 'Wenden und Ecken ausformen', tech: ['wenden'],
      goal: 'Alle rechten Seiten sind außen, die Taschen liegen innen sichtbar.',
      action: 'Greife mit der Hand durch die [[Wendeöffnung]] bis in die gegenüberliegende Ecke, fasse sie und ziehe sie heraus. Wiederhole das mit allen Ecken, ziehe auch das Band heraus und forme jede Ecke von innen mit einem stumpfen Stab aus.',
      check: 'Vier spitze Ecken, keine Falten in den Nähten. Von der Taschenseite aus gesehen hängt das Band jetzt an der rechten Kante.',
      mistake: { problem: 'Mit der Scherenspitze ausgeformt – Loch in der Ecke.', avoid: 'Nur stumpfe Werkzeuge verwenden: Essstäbchen, Bleistift mit abgebrochener Spitze, Ausformer.' },
      scene: s.done(50), doctor: ['ecken-rund'],
    });
  }
  // 12 Bügeln
  {
    const s = S0();
    s.piece('outer', 'rs', W / 2, H / 2);
    s.edgeLine([pt(W / 2 - 60, 0), pt(W / 2 + 60, 0)]);
    s.arrow([pt(W / 2, -28), pt(W / 2, -4)]);
    s.label(pt(W / 2, -36), 'Öffnung 10 mm nach innen einschlagen');
    steps.push({
      id: 'press', title: 'Kanten flach bügeln', tech: ['buegeln'],
      goal: 'Die Kanten liegen scharf, die Öffnung ist sauber eingeschlagen.',
      action: 'Bügle rundherum die Kante flach. Die Naht soll genau auf der Kante liegen. Schlage an der Öffnung beide Nahtzugaben 10 mm nach innen und bügle sie mit.',
      check: 'Von außen ist kein Innenstoff zu sehen. Die Öffnung ist eine gerade, geschlossene Kante.',
      mistake: { problem: 'Innenteil „rollt“ nach außen und ist an der Kante sichtbar.', avoid: 'Rolle die Naht zwischen den Fingern genau auf die Kante, bevor das Bügeleisen draufkommt. Gewachsten Canvas nicht bügeln, sondern mit Fingernagel oder Falzbein falzen.' },
      scene: s.done(50),
    });
  }
  // 13 Rundherum absteppen
  {
    const s = S0();
    const o = s.piece('outer', 'rs', W / 2, H / 2, { sa: false });
    const b = o.box();
    s.stitch([pt(b.x + 4, b.y + 4), pt(b.x + b.w - 4, b.y + 4), pt(b.x + b.w - 4, b.y + b.h - 4), pt(b.x + 4, b.y + b.h - 4), pt(b.x + 4, b.y + 4)], true);
    s.arrow([pt(b.x + 30, b.y - 18), pt(b.x + 110, b.y - 18)]);
    steps.push({
      id: 'topstitch', title: 'Rundherum absteppen', tech: ['absteppen'],
      goal: 'Die Wendeöffnung ist geschlossen, die Kante sieht nach Werkstatt aus.',
      action: 'Steppe einmal rundherum 4 mm von der Kante ab. An den Ecken Nadel unten lassen, Füßchen heben, drehen.',
      stitch: 'Geradstich 3,5 mm · Oberfaden Topstitch-Garn, Unterfaden Allesnäher · an der Unterkante mit dem Handrad', sa: '–',
      check: 'Die Wendeöffnung ist zugenäht. Der Abstand zur Kante ist überall gleich.',
      mistake: { problem: 'Abstand schwankt.', avoid: 'Orientiere dich an einer Markierung auf der Stichplatte oder nimm ein [[Kantenlineal]].' },
      scene: s.done(50), doctor: ['naht-schief', 'stiche-ungleich'],
    });
  }
  // 14 Klappe bügeln & fertig
  {
    const s = S0();
    const o = s.piece('outer', 'rs', W / 2, H / 2, { sa: false });
    if (F) { s.fold(o.pt(pt(0, F)), o.pt(pt(W, F))); s.curveArrow(pt(W * 0.85, F * 0.3), pt(W * 0.85, F * 1.7), -0.5, true); }
    s.label(pt(W / 2, H + 30), F ? 'Klappe entlang der Linie nach innen umlegen, Werkzeug einsortieren, rollen.' : 'Werkzeug einsortieren, von links nach rechts rollen.');
    steps.push({
      id: 'finish', title: F ? 'Schutzklappe umlegen und einrollen' : 'Einsortieren und einrollen', tech: ['buegeln'],
      goal: 'Die Rolle ist fertig und hält dein Werkzeug sicher.',
      action: `${F ? 'Falte die Klappe an den Kreidemarken nach innen und bügle den Bruch – noch ohne Werkzeug. Stecke dann die Werkzeuge ein und klappe die Klappe darüber.' : 'Stecke die Werkzeuge ein.'} Rolle von links nach rechts (Taschenseite oben, Verschluss an der rechten Kante). ${closure === 'band' ? 'Führe das Band zweimal herum und binde eine Schleife.' : 'Lege den Gurt herum und klicke die Schnalle zu.'}`,
      check: 'Kein Werkzeug rutscht heraus, wenn du die gerollte Rolle senkrecht hältst.',
      mistake: { problem: 'Rolle geht immer wieder auf.', avoid: 'Fest rollen und das Band zweimal herumführen, dann schleifen.' },
      scene: s.done(40),
    });
  }
  const order = ['cut', 'hem-press', 'hem-sew', 'pleats', 'baste', 'mark', 'channels', 'tie', 'sew-around', 'corners', 'turn', 'press', 'topstitch', 'finish'];
  return steps.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

function mockup(p: Params, dr: Draft): string {
  const d = rollDims(p);
  const { W, H, hp, F, tools } = d;
  const col = str(p, 'color'), con = str(p, 'contrast'), thr = threadOf(p, col);
  const hw = hwColor(str(p, 'hardware'));
  const k = 1;
  const xb: number[] = [MARGIN]; for (const t of tools) xb.push(xb[xb.length - 1] + t.b);
  const id = 'tr' + Math.random().toString(36).slice(2, 7);
  const pad = 40;
  const vw = W + pad * 2 + 260, vh = H + pad * 2 + 40;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(vw)} ${f1(vh)}" class="mockup" role="img" aria-label="Werkzeugrolle, offen und gerollt"><defs>${weaveDefs(id + 'a', col)}${weaveDefs(id + 'b', shade(col, 0.55))}${weaveDefs(id + 'c', con)}<filter id="${id}sh"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".25"/></filter></defs>`;
  s += `<g transform="translate(${pad} ${pad})">`;
  // Innenseite (offen)
  s += `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" rx="3" fill="url(#${id}b)" stroke="${shade(col, -0.5)}" stroke-width="1.5" filter="url(#${id}sh)"/>`;
  if (F) s += `<rect x="0" y="0" width="${f1(W)}" height="${f1(F)}" fill="${shade(col, 0.4)}" opacity=".6"/><line x1="0" y1="${f1(F)}" x2="${f1(W)}" y2="${f1(F)}" stroke="${shade(col, -0.3)}" stroke-dasharray="6 3"/>`;
  // Werkzeuge
  tools.forEach((t, i) => {
    const cx = (xb[i] + xb[i + 1]) / 2, tw = Math.min(t.w, t.b - 4);
    const top = H - 8 - t.l;
    s += `<rect x="${f1(cx - tw / 2)}" y="${f1(top)}" width="${f1(tw)}" height="${f1(t.l)}" rx="${f1(Math.min(tw / 2, 6))}" fill="#3A3D40" stroke="#151617"/><rect x="${f1(cx - tw / 2 + 2)}" y="${f1(top + 3)}" width="${f1(Math.max(1, tw * 0.25))}" height="${f1(t.l * 0.5)}" fill="#7C8186" opacity=".6"/>`;
  });
  // Taschenstreifen mit Wölbung
  s += `<rect x="0" y="${f1(H - hp)}" width="${f1(W)}" height="${f1(hp)}" fill="url(#${id}c)" stroke="${shade(con, -0.45)}" stroke-width="1.2"/>`;
  tools.forEach((t, i) => {
    const x0 = xb[i], x1 = xb[i + 1];
    s += `<path d="M${f1(x0 + 2)} ${f1(H - hp + 2)}Q${f1((x0 + x1) / 2)} ${f1(H - hp + hp * 0.5)} ${f1(x1 - 2)} ${f1(H - hp + 2)}" fill="none" stroke="${shade(con, 0.25)}" stroke-width="1.2" opacity=".7"/>`;
    s += `<path d="M${f1((x0 + x1) / 2)} ${f1(H - hp + 6)}V${f1(H - 3)}" stroke="${shade(con, -0.25)}" stroke-width="${f1(Math.min(4, t.e / 3))}" opacity=".4"/>`;
  });
  s += `<line x1="0" y1="${f1(H - hp + 12)}" x2="${f1(W)}" y2="${f1(H - hp + 12)}" stroke="${thr}" stroke-width="1.2" stroke-dasharray="4 2.5"/>`;
  for (let i = 1; i < xb.length - 1; i++) s += `<line x1="${f1(xb[i])}" y1="${f1(H - hp)}" x2="${f1(xb[i])}" y2="${f1(H)}" stroke="${thr}" stroke-width="1.2" stroke-dasharray="4 2.5"/>`;
  s += `<rect x="4" y="4" width="${f1(W - 8)}" height="${f1(H - 8)}" fill="none" stroke="${thr}" stroke-width="1.2" stroke-dasharray="4 2.5"/>`;
  // Verschluss
  const yb = F + (H - F) / 2;
  if (str(p, 'closure') === 'band') s += `<path d="M${f1(W)} ${f1(yb - 5)}h90c20 0 30 -40 50 -40M${f1(W)} ${f1(yb + 5)}h80c25 0 30 50 60 55" fill="none" stroke="${shade(col, -0.55)}" stroke-width="12" stroke-linecap="round"/>`;
  else s += `<path d="M${f1(W)} ${f1(yb)}h40" stroke="#222" stroke-width="16"/><rect x="${f1(W + 38)}" y="${f1(yb - 12)}" width="26" height="24" rx="3" fill="${hw.base}" stroke="#000"/>`;
  s += `</g>`;
  // Gerollte Ansicht
  const rx = W + pad + 120, ry = pad + H * 0.45, R = Math.max(24, d.D / 2) * k, Lr = H * 0.75;
  s += `<g transform="translate(${f1(rx)} ${f1(ry)}) rotate(-12)" filter="url(#${id}sh)"><rect x="${f1(-R)}" y="${f1(-Lr / 2)}" width="${f1(2 * R)}" height="${f1(Lr)}" rx="${f1(R * 0.35)}" fill="url(#${id}a)" stroke="${shade(col, -0.5)}" stroke-width="1.5"/><ellipse cx="0" cy="${f1(-Lr / 2 + 2)}" rx="${f1(R)}" ry="${f1(R * 0.32)}" fill="${shade(col, -0.2)}" stroke="${shade(col, -0.5)}"/>`;
  s += `<path d="M${f1(-R * 0.75)} ${f1(-Lr / 2 + 2)}a${f1(R * 0.75)} ${f1(R * 0.24)} 0 1 0 ${f1(R * 1.5)} 0" fill="none" stroke="${shade(col, 0.3)}" stroke-width="1.5"/>`;
  s += `<rect x="${f1(-R - 2)}" y="-8" width="${f1(2 * R + 4)}" height="16" fill="${str(p, 'closure') === 'band' ? shade(col, -0.55) : '#222'}"/>`;
  if (str(p, 'closure') !== 'band') s += `<rect x="-14" y="-12" width="28" height="24" rx="3" fill="${hw.base}" stroke="#000"/>`;
  s += `<line x1="${f1(-R + 4)}" y1="${f1(-Lr / 2 + 10)}" x2="${f1(-R + 4)}" y2="${f1(Lr / 2 - 4)}" stroke="${thr}" stroke-dasharray="4 2.5" stroke-width="1.2"/></g>`;
  s += `<text x="${f1(rx)}" y="${f1(vh - 12)}" text-anchor="middle" font-size="16" font-family="Archivo Narrow, sans-serif" fill="#555">gerollt, Ø ca. ${de(d.D / 10)} cm</text>`;
  void dr;
  return s + '</svg>';
}

const DEFAULT_TOOLS: Tool[] = [
  { n: 'Schraubendreher Schlitz', l: 200, w: 26 },
  { n: 'Schraubendreher Kreuz', l: 200, w: 26 },
  { n: 'Kombizange', l: 180, w: 50, t: 16 },
  { n: 'Seitenschneider', l: 160, w: 45, t: 14 },
  { n: 'Cuttermesser', l: 165, w: 25, t: 18 },
  { n: 'Zollstock', l: 230, w: 17, t: 16 },
  { n: 'Bleistift', l: 175, w: 8 },
];

export const toolroll: PatternDef = {
  id: 'werkzeugrolle', nr: '01', title: 'Werkzeugrolle', subtitle: 'Rolle für Werkzeug, Stifte oder Messer – Fächer exakt nach deinem Werkzeug.',
  category: 'Ausrüstung', level: 1, levelLabel: 'Einsteiger', hours: '2–3 h',
  intro: 'Dein erstes Projekt: nur gerade Nähte, keine Rundungen. Du lernst Zuschnitt, Bügeln, Säumen, Absteppen und das Wenden – die Grundlage für alles Weitere. Die Fächer berechnet die Plattform aus Länge und Querschnitt deines Werkzeugs.',
  techniques: ['zuschnitt', 'knipsen', 'buegeln', 'saum', 'absteppen', 'anzeichnen', 'falten', 'stecken', 'heften', 'verriegeln', 'rechts-auf-rechts', 'wendeoeffnung', 'ecken', 'wenden'],
  params: [
    { key: 'flap', label: 'Schutzklappe oben', group: 'variant', type: 'bool', help: 'Klappe über den Werkzeugenden – nichts fällt heraus.' },
    { key: 'closure', label: 'Verschluss', group: 'variant', type: 'select', options: [{ value: 'band', label: 'Bindeband' }, { value: 'gurt', label: 'Gurt + Steckschnalle' }] },
    ...lookParams({ contrast: 'Taschenstreifen', hardware: true }),
  ],
  defaults: { tools: JSON.stringify(DEFAULT_TOOLS), flap: true, closure: 'band', color: '#4B5534', contrast: '#B8935A', thread: '#E9E1CF', hardware: 'black' },
  build, mockup,
  needs: {
    intro: 'Trag ein, was in die Rolle soll. Für runde Teile reicht der Durchmesser, für flache Teile gib Breite und Dicke an. Jedes Werkzeug bekommt ein eigenes Fach.',
    fields: [{ key: 'tools', label: 'Werkzeug', type: 'list', columns: [{ key: 'n', label: 'Bezeichnung', type: 'text' }, { key: 'l', label: 'Länge', unit: 'mm', type: 'number' }, { key: 'w', label: 'Breite/Ø', unit: 'mm', type: 'number' }, { key: 't', label: 'Dicke (leer = rund)', unit: 'mm', type: 'number' }] }],
    defaults: { tools: DEFAULT_TOOLS },
    apply(input, p) {
      const tools = (input.tools as Tool[]).filter((t) => t.l > 0 && t.w > 0).slice(0, 20);
      const g = toolGeometry(tools);
      const params = { ...p, tools: JSON.stringify(tools) };
      const dd = rollDims(params);
      return {
        params,
        explain: [
          `Längstes Werkzeug ${de(dd.Lt / 10)} cm → Rollenhöhe ${de(dd.H / 10)} cm (inkl. ${dd.flap ? 'Klappe und ' : ''}1,5 cm Luft).`,
          ...g.map((t) => `${t.n}: Umfang ${de(t.U / 10)} cm → Kanal ${de(t.b / 10)} cm, Streifen ${de(t.s / 10)} cm, Falte ${de(t.e / 10)} cm.`),
          `Gesamtbreite ${de(dd.W / 10)} cm (inkl. je 3 cm Rand).`,
        ],
      };
    },
  },
};
