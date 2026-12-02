# Einmaliges Korrekturskript: setzt die Befunde des Anfänger-Reviews um.
import os, sys
os.chdir('/home/user/magic-counter-tool')
sys.path.insert(0, 'scripts')
from stepedit import apply

def rep(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        if a not in s:
            raise SystemExit(f'NICHT GEFUNDEN in {path}: {a[:80]}')
        s = s.replace(a, b, 1)
    open(path, 'w').write(s)

# ---------- gemeinsamer Vorbereitungsblock ----------
rep('src/core/pattern.ts', [("  /** Name der Größe/Variante für Teilbeschriftung */", "  /** „Bevor du anfängst“: gilt für alle Schritte */\n  prep?: string[];\n  /** Name der Größe/Variante für Teilbeschriftung */")])
s = open('src/patterns/common.ts').read()
s += '''
/** Hinweise, die für jede Anleitung gelten (Vorwaschen, Garn, Probenaht, Bügeln, Nadeln). */
export const commonPrep = (extra: string[] = []): string[] => [
  'Vorwaschen: Baumwolle und Canvas vor dem Zuschnitt so waschen und trocknen wie später das fertige Teil – sie laufen 3–5 % ein. Gewachsten Canvas, Cordura und beschichtete Stoffe nicht waschen.',
  'Garn: Für alle Nähte Ober- und Unterfaden Allesnäher (Polyester). Nur zum sichtbaren Absteppen kommt Topstitch-Garn in den Oberfaden; der Unterfaden bleibt Allesnäher. Dann die Oberfadenspannung etwas erhöhen.',
  'Probenaht: Vor jedem neuen Stich (Absteppen, Zickzack, Knopfloch) erst auf einem Reststück mit gleicher Lagenzahl testen.',
  'Bügeln: Baumwolle/Canvas auf Baumwoll-Stufe; Synthetik (Cordura, Nylon) auf Synthetik-Stufe mit Tuch dazwischen. Gewachsten Canvas und beschichtete Stoffe nicht bügeln – Kanten mit Fingernagel oder Falzbein scharf falzen.',
  'Nach jeder Naht: zuerst flach bügeln, so wie sie genäht wurde, dann in die angegebene Richtung.',
  'Nadeln: Stecknadeln kurz vor dem Füßchen herausziehen, nie darübernähen. Bei Cordura, beschichteten oder gewachsten Stoffen Klammern statt Nadeln – Löcher bleiben sonst sichtbar.',
  'Dicke Stellen: Über mehr als 4 Lagen langsam mit dem Handrad nähen. Liegt das Füßchen schief, einen gefalteten Stoffrest hinter die Stufe legen.',
  ...extra,
];
'''
open('src/patterns/common.ts', 'w').write(s)
for f in ['toolroll', 'doppkit', 'overshirt', 'rolltop']:
    p = f'src/patterns/{f}.ts'
    s = open(p).read()
    s = s.replace("import { lookParams,", "import { commonPrep, lookParams,", 1)
    s = s.replace("    pieces, seams, steps", "    prep: commonPrep(), pieces, seams, steps", 1)
    open(p, 'w').write(s)

# ---------- Glossar ----------
rep('src/data/glossary.ts', [("  { term: 'Gurtband',", """  { term: 'Vorderkante', def: 'Die äußere Kante eines Vorderteils. Beim Overshirt liegt sie 2 cm vor der vorderen Mitte; an ihr wird der angeschnittene Beleg nach innen geklappt.' },
  { term: 'Mantel', def: 'Bei Taschen und Rucksäcken der Schlauch aus Vorder-, Seiten- und Rückenteil, in den der Boden eingesetzt wird.' },
  { term: 'Falzbein', def: 'Flaches, stumpfes Werkzeug (Knochen, Holz, Kunststoff), mit dem man Kanten scharf falzt – statt zu bügeln, z. B. bei gewachstem Canvas.' },
  { term: 'Allesnäher', def: 'Normales Polyester-Nähgarn (Stärke 100–120). Für fast alle Nähte, immer als Unterfaden.' },
  { term: 'Topstitch-Garn', aliases: ['Jeansgarn'], def: 'Dickes Garn (Stärke 30–40) für sichtbare Steppnähte. Nur als Oberfaden, mit Topstitch- oder Jeansnadel 100/16.' },
  { term: 'Gurtband',""")])

# ---------- Werkzeugrolle ----------
P = 'src/patterns/toolroll.ts'
rep(P, [
    ("sizeLabel: `${de(W / 10)} × ${de(H / 10)} cm, ${tools.length} Fächer`,", "sizeLabel: `B ${de(W / 10)} × H ${de(H / 10)} cm, ${tools.length} Fächer`,"),
    ("    labelAt: pt(W * 0.55, H * 0.55),\n  };", "    labelAt: pt(W * 0.55, H * 0.55),\n    note: F ? `Oben sind ${de(F / 10)} cm Schutzklappe enthalten – Klappenmarke an beiden Seitenkanten mit Kreide setzen.` : undefined,\n  };"),
    ("tools: ['Nähmaschine mit Geradstich', 'Stoffschere', 'Lineal (mind. 50 cm)',", "tools: ['Nähmaschine mit Geradstich', 'Stoffschere', 'Lineal (mind. 50 cm) und Geodreieck oder Anschlagwinkel', 'Feuerzeug (Gurtbandenden versiegeln)',"),
    ("  return steps;\n}\n\nfunction mockup", "  const order = ['cut', 'hem-press', 'hem-sew', 'pleats', 'baste', 'mark', 'channels', 'tie', 'sew-around', 'corners', 'turn', 'press', 'topstitch', 'finish'];\n  return steps.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));\n}\n\nfunction mockup"),
    # Kanallinien-Szene: auf dem Streifen
    ("    const inn = s.piece('inner', 'rs', W / 2, H / 2);\n    for (let i = 1; i < xb.length - 1; i++) s.mark([inn.pt(pt(xb[i], H - hp)), inn.pt(pt(xb[i], H))]);\n    s.mark([inn.pt(pt(0, H - hp)), inn.pt(pt(W, H - hp))]);\n    s.label(inn.pt(pt(W / 2, H - hp - 14)), 'Oberkante Taschen');",
     "    const inn = s.piece('inner', 'rs', W / 2, H / 2);\n    s.rect(0, H - hp, W, hp, 'contrast', 'rs', { key: 'strip' });\n    for (let i = 1; i < xb.length - 1; i++) s.mark([inn.pt(pt(xb[i], H - hp)), inn.pt(pt(xb[i], H))]);\n    s.label(inn.pt(pt(W / 2, H - hp - 14)), 'Linien auf den Streifen: Knips unten → Knips oben');"),
])
apply(P, [
    ('cut', 'goal', 'Drei Stoffteile liegen fertig vor dir, alle Knipse und Markierungen sind übertragen.'),
    ('cut', 'action', 'Lege jedes Schnittteil mit dem Fadenlauf-Pfeil parallel zur Webkante und schneide Außenteil, Innenteil und Taschenstreifen an der durchgezogenen Außenlinie zu (1 cm [[Nahtzugabe]] ist enthalten). Schneide jeden [[Knips]] 5 mm tief ein und übertrage mit Kreide die Linie „Oberkante Taschen“ auf die rechte Seite des Innenteils.'),
    ('cut', 'check', 'Kanten gerade, Ecken rechtwinklig, Knipse höchstens 5 mm tief. An beiden Seitenkanten von Außen- und Innenteil sitzt der Knips für die Schutzklappe.'),
    ('hem-press', 'action', 'Lege den Streifen mit der linken Seite nach oben. Falte die lange Oberkante 15 mm zu dir hin um, so dass sie auf der linken Seite liegt, und bügle. Falte noch einmal 15 mm in dieselbe Richtung und bügle.'),
    ('hem-sew', 'stitch', 'Geradstich 3,5 mm · Oberfaden Topstitch-Garn, Unterfaden Allesnäher'),
    ('pleats', 'action', 'Lege den Streifen mit der rechten (schönen) Seite nach oben auf die rechte Seite des Innenteils: Unterkanten genau aufeinander, Saum oben, Seitenkanten bündig. Jedes Fach hat unten einen Einfach- und einen Doppelknips: Fasse den Stoff am Einfachknips, lege ihn genau auf den Doppelknips und stecke die so entstandene [[Falte]] mit einer Nadel quer zur Unterkante fest. Alle Falten liegen in dieselbe Richtung.'),
    ('mark', 'title', 'Kanallinien auf den Taschenstreifen zeichnen'),
    ('mark', 'goal', 'Du siehst auf dem Streifen genau, wo jedes Fach abgenäht wird.'),
    ('mark', 'action', 'Ziehe auf dem festgehefteten Taschenstreifen von jedem Kanalknips an der Unterkante eine senkrechte Kreidelinie bis zum passenden Knips an der Saumkante. Halte den Streifen dabei an der Linie glatt – die Mehrweite zwischen zwei Linien wölbt sich nach oben, das ist richtig.'),
    ('channels', 'action', 'Nähe jede Kreidelinie auf dem Taschenstreifen ab. Beginne an der Saumkante und nähe dort dreimal vor und zurück ([[verriegeln]]), dann bis zur Unterkante; dort einfach verriegeln.'),
    ('channels', 'stitch', 'Geradstich 3,0 mm · Ober- und Unterfaden Allesnäher'),
    ('tie', 'action', "Versiegle zuerst die Bandenden (Gurtband: kurz mit dem Feuerzeug anschmelzen; Köperband: zweimal 5 mm einschlagen und absteppen). Lege das Außenteil mit der rechten Seite nach oben, Klappenseite oben. ${closure === 'band' ? 'Falte das Band in der Mitte und lege den Bruch quer zur linken Seitenkante, bündig mit der Schnittkante auf Höhe des Knipses. Beide Bandenden liegen flach Richtung Mitte.' : 'Fädle das Schnallen-Gegenstück auf die kurze Schlaufe und lege sie doppelt quer an den Knips der linken Kante, Schnalle zeigt zur Mitte.'} Nähe das Band 5 mm von der Kante fest.", '`'),
    ('sew-around', 'action', 'Lege Innenteil und Außenteil [[rechts auf rechts]] (Taschen nach innen) und stecke rundherum. Nähe einmal herum, 10 mm von der Kante. 10 mm vor jeder Ecke: Nadel im Stoff lassen, Füßchen heben, Stoff um 90° drehen, Füßchen senken, weiternähen. Lass an der Klappenseite (gegenüber den Taschen) in der Mitte ${de(gap / 10)} cm offen ([[Wendeöffnung]]) und verriegele an beiden Enden der Öffnung.', '`'),
    ('sew-around', 'stitch', 'Geradstich 3,0 mm · über die Falten an der Unterkante mit dem Handrad'),
    ('turn', 'action', 'Greife mit der Hand durch die [[Wendeöffnung]] bis in die gegenüberliegende Ecke, fasse sie und ziehe sie heraus. Wiederhole das mit allen Ecken, ziehe auch das Band heraus und forme jede Ecke von innen mit einem stumpfen Stab aus.'),
    ('topstitch', 'stitch', 'Geradstich 3,5 mm · Oberfaden Topstitch-Garn, Unterfaden Allesnäher · an der Unterkante mit dem Handrad'),
    ('finish', 'action', "${F ? 'Falte die Klappe an den Kreidemarken nach innen und bügle den Bruch – noch ohne Werkzeug. Stecke dann die Werkzeuge ein und klappe die Klappe darüber.' : 'Stecke die Werkzeuge ein.'} Rolle von links nach rechts (Taschenseite oben, Verschluss an der rechten Kante). ${closure === 'band' ? 'Führe das Band zweimal herum und binde eine Schleife.' : 'Lege den Gurt herum und klicke die Schnalle zu.'}", '`'),
])
# Fehlerfelder (mistake) separat, weil verschachtelt
rep(P, [
    ("mistake: { problem: 'Falte springt beim Nähen auf.', avoid: 'Nähe langsam über jede Falte und entferne die Nadel erst kurz vor dem Füßchen.' }", "mistake: { problem: 'Falte springt beim Nähen auf.', avoid: 'Ziehe jede Stecknadel heraus, kurz bevor sie unter das Nähfüßchen kommt, und nähe über die Falten mit dem Handrad.' }"),
    ("avoid: 'Die Oberkante trägt die meiste Last: dreimal vor und zurück nähen oder ein kleines Dreieck nähen.'", "avoid: 'Die Oberkante trägt die meiste Last: dreimal vor und zurück nähen. Noch stabiler ist ein Dreieck: 5 mm schräg nach rechts, 5 mm waagerecht zurück zur Linie, dann die Linie hinunter.'"),
    ("avoid: 'Lege das Lineal an der Unterkante an (Geodreieck oder Winkel), nicht nach Augenmaß.'", "avoid: 'Lege ein Geodreieck oder einen Winkel an der Unterkante an, nicht nach Augenmaß.'"),
    ("mistake: { problem: 'Innenteil „rollt“ nach außen und ist an der Kante sichtbar.', avoid: 'Rolle die Naht zwischen den Fingern genau auf die Kante, bevor das Bügeleisen draufkommt.' }", "mistake: { problem: 'Innenteil „rollt“ nach außen und ist an der Kante sichtbar.', avoid: 'Rolle die Naht zwischen den Fingern genau auf die Kante, bevor das Bügeleisen draufkommt. Gewachsten Canvas nicht bügeln, sondern mit Fingernagel oder Falzbein falzen.' }"),
    ("check: `Du hast ${xb.length - 2} senkrechte Linien. Jede steht im rechten Winkel zur Unterkante.`", "check: `Auf dem Streifen stehen ${xb.length - 2} senkrechte Linien, jede im rechten Winkel zur Unterkante.`"),
])

# ---------- Kulturbeutel ----------
P = 'src/patterns/doppkit.ts'
rep(P, [
    ("return { L, W, H, s, P, Hl, Hu, Z: P + 40 };", "return { L, W, H, s, P, Hl, Hu, Z: P + 2 * SA + 40 };"),
    ("{ id: 'zip', label: 'Reißverschluss = Oberkante + 2 × 2 cm Überstand', a: [{ piece: 'upper', edge: 'top' }], b: [{ piece: 'zip', edge: 'right' }], ease: 40 },", "{ id: 'zip', label: 'Reißverschluss = Oberkante + 2 × 1 cm Nahtzugabe + 2 × 2 cm Überstand', a: [{ piece: 'upper', edge: 'top' }], b: [{ piece: 'zip', edge: 'right' }], ease: 2 * SA + 40 },"),
    ("{ group: 'Stoff', name: 'Boden: Kontraststoff, robust (z. B. Cordura 500D oder Kunstleder)', qty: '', fabric: 'contrast' },", "{ group: 'Stoff', name: 'Boden: Kontraststoff, robust (z. B. Cordura 500D oder fester Canvas – kein Kunstleder, es verträgt keine Bügeleinlage)', qty: '', fabric: 'contrast' },"),
    ("{ group: 'Stoff', name: 'Futter: beschichtetes Nylon/Polyester (abwaschbar) oder Baumwolle', qty: '', fabric: 'lining' },", "{ group: 'Stoff', name: 'Futter: Baumwolle oder beschichtetes Nylon (abwaschbar; glänzende Seite = rechte Seite, nicht bügeln)', qty: '', fabric: 'lining' },"),
    ("{ group: 'Kurzwaren', name: 'Spiral-Reißverschluss (Nylon) Größe 5, Meterware oder fertig', qty: `${de(Z / 10)} cm + 1 Schieber` },", "{ group: 'Kurzwaren', name: 'Spiral-Reißverschluss (Nylon) Größe 5, fertig konfektioniert (für Anfänger einfacher als Meterware)', qty: `mind. ${de(Z / 10)} cm` },"),
])
apply(P, [
    ('cut', 'action', 'Lege die Schnittteile mit dem Fadenlauf-Pfeil parallel zur Webkante. Schneide 2× Oberteil, 1× Boden und 1× Futter zu; Boden und Futter liegen mit der Unterkante im [[Bruch]] (Stoff falten, Bruchkante des Schnitts an die Faltkante). Schneide die Einlage mit den Schnittteilen von Oberteil und Boden zu. Alle [[Knips|Knipse]] 5 mm einschneiden und die Bodenmitte (Faltlinie) an beiden Enden mit einem Knips markieren.'),
    ('cut', 'check', 'Boden und Futter sind aufgeklappt doppelt so hoch wie im Schnitt. In der Mitte der linken und der rechten Schmalkante – dort, wo die Faltlinie auf die Kante trifft – ist je ein rechteckiger Ausschnitt.'),
    ('interface', 'action', 'Lege die [[Einlage]] mit der Klebeseite auf die linke Seite von Oberteilen und Boden. Backpapier darüber, Bügeleisen auf Wolle-Stufe ohne Dampf, je Stelle 10 Sekunden fest drücken, nicht schieben.'),
    ('upper-base', 'action', 'Lege ein Oberteil [[rechts auf rechts]] an eine der beiden Längskanten des Bodens (die Kanten ohne Ausschnitt), Mittelknipse aufeinander. Nähen. Dann das zweite Oberteil genauso an die andere Längskante.'),
    ('zip1', 'action', 'Öffne den Reißverschluss zur Hälfte. Lege ein Oberteil mit der rechten Seite nach oben. Lege den Reißverschluss mit der Vorderseite (Seite mit dem Schiebergriff) nach unten darauf, äußere Bandkante bündig mit der Oberkante, an beiden Enden gleich weit überstehend. Lege eine Schmalkante des Futters mit der rechten Seite nach unten darauf, ebenfalls bündig. Mit Klammern fixieren und mit dem [[Reißverschlussfuß]] nähen.'),
    ('zip1-top', 'action', 'Klappe Außenstoff und Futter vom Reißverschluss weg, so dass sie links auf links liegen. Streiche die Kante flach (Baumwolle: mit wenig Hitze bügeln; beschichtetes Futter nicht bügeln) und steppe 3 mm neben der Kante durch alle Lagen ab.'),
    ('zip2', 'action', 'Lege die Außenhülle mit der rechten Seite nach oben. Klappe ihr freies Ende hoch, so dass die zweite Oberkante bündig an der freien Reißverschlusskante liegt: rechte Seite Außenstoff an der Vorderseite des Reißverschlusses. Führe die zweite Futterkante von der anderen Seite heran: rechte Seite Futter an der Rückseite des Reißverschlusses. Seite 1 liegt dabei im Inneren des entstehenden Schlauchs. Nähen, wegklappen, absteppen.'),
    ('sides', 'action', "Lege Außen auf Außen und Futter auf Futter, jeweils [[rechts auf rechts]]. Lege die Nahtzugaben der Reißverschlussnaht zum Futter hin; die Reißverschlusszähne liegen genau auf der Seitenkante.${loop ? ' Versiegle die Gurtband-Enden mit dem Feuerzeug, falte das Band zur Schlaufe und lege es an einer Seite 2 cm unter der Reißverschlussnaht zwischen die Außenlagen (Schlaufe zeigt nach innen, Enden bündig mit der Kante).' : ''} Nähe beide Seitennähte vom Ausschnitt außen bis zum Ausschnitt im Futter durch. Lass nur in EINER Futter-Seitennaht zwischen den beiden Knipsen ca. 10 cm offen ([[Wendeöffnung]]) und verriegele an beiden Enden.", '`'),
    ('boxing', 'action', 'Ziehe jeden Ecken-Ausschnitt auseinander, bis die Seitennaht genau auf der Bodenmitte (Knips) liegt. Die offenen Kanten bilden eine gerade Linie. Nähe quer, 10 mm von der Kante – die genähte Linie ist ${de(W / 10)} cm lang. Zwei Ecken außen, zwei im Futter.', '`'),
    ('boxing', 'check', 'Jede genähte Bodennaht ist ${de(W / 10)} cm lang, die Seitennaht trifft genau ihre Mitte.', '`'),
    ('turn', 'check', 'Außen siehst du den Oberstoff mit Kontrastboden, der Reißverschluss liegt oben. Das Futter hängt wie ein Sack aus dem Reißverschluss heraus – das ist richtig, es wird gleich eingeschoben.'),
])
rep(P, [("avoid: 'Vor dem Schieber anhalten, Nadel unten, Füßchen hoch, Schieber hinter das Füßchen ziehen, weiternähen.'", "avoid: 'Nähe bis kurz vor den Schieber, lass die Nadel unten, hebe das Füßchen, schiebe den Schieber an der Nadel vorbei nach hinten und nähe weiter.'")])

# ---------- Overshirt ----------
P = 'src/patterns/overshirt.ts'
rep(P, [
    ("    id: 'sleeve', name: 'Ärmel', material: 'outer', count: 2,", "    id: 'sleeve', name: 'Ärmel', material: 'outer', count: 2, mirror: true,"),
    ("    note: 'Knopflöcher nur auf dem linken Vorderteil (getragen), Knöpfe rechts.',", "    note: 'Der Beleg ist angeschnitten: Das Vorderteil ist an der vorderen Kante 9 cm breiter (2 cm Übertritt + 7 cm Beleg). Dieser Streifen wird an der Linie „Vorderkante“ nach innen geklappt. Knopflöcher nur links (getragen).',"),
    ("{ group: 'Kurzwaren', name: `Knöpfe 18–20 mm (Workwear: 4-Loch oder Jeansknopf)`,", "{ group: 'Kurzwaren', name: `4-Loch-Knöpfe 18–20 mm (zum Annähen)`,"),
    ("{ group: 'Garn & Nadel', name: 'Polyester-Allesnäher (Nähte), Topstitch-Garn (Absteppen), Jeansnadel 90/14–100/16', qty: 'je 1 Spule, Allesnäher 2' },", "{ group: 'Garn & Nadel', name: 'Polyester-Allesnäher (Nähte, immer Unterfaden), Topstitch-Garn (nur Oberfaden zum Absteppen), Jeans- oder Topstitch-Nadel 100/16', qty: 'Allesnäher 2 Spulen, Topstitch 1' },"),
    # Einlage für Oberpatte
    ("  pieces.push(ifCollar, ifCuff, ifFacing);", "  pieces.push(ifCollar, ifCuff, ifFacing);\n  if (pockets === 'flap') { const fl = pieces.find((x) => x.id === 'flap')!; pieces.push({ ...fl, id: 'if-flap', name: 'Einlage Oberpatte', material: 'interfacing', count: 2, notches: [], marks: [], note: 'In die beiden Oberpatten – dort sitzt das Knopfloch.' }); }"),
])
apply(P, [
    ('cut', 'goal', 'Alle Teile sind zugeschnitten und markiert. Das Vorderteil ist an der vorderen Kante breiter: Dieser Streifen ist der angeschnittene [[Beleg]] mit [[Untertritt|Übertritt]], er wird später nach innen geklappt.'),
    ('cut', 'action', 'Wasche den Stoff vorher so, wie du das Hemd später waschen wirst. Lege die Schnittteile mit dem Fadenlauf-Pfeil parallel zur Webkante und schneide nach Legeplan zu: Vorderteile und Ärmel je 2× [[gegengleich]] (Stoff doppelt legen), Rückenteil und Passe im [[Bruch]]. Schneide die [[Knips|Knipse]] ein und übertrage Taschenecken und Pattenansatz mit Kreide auf die rechte Stoffseite. Die Knopflochmarken überträgst du erst später.'),
    ('interface', 'action', 'Bügle die [[Einlage]] auf die linke Seite (Baumwoll-Stufe ohne Dampf, je Stelle 10 s pressen, nicht schieben): an beiden Vorderteilen auf Beleg und Übertritt bis zur vorderen Mitte, auf einen Kragen (wird der Oberkragen), auf je eine Hälfte der Manschetten bis zur Faltlinie (diese Hälfte liegt später außen) und – falls Patten – auf die beiden Oberpatten.'),
    ('pocket-sew', 'action', 'Lege jede Tasche mit den Ecken auf die Kreidepunkte und stecke sie fest. Steppe 2 mm von der Kante an der linken Seite, am Boden und an der rechten Seite entlang – oben bleibt offen. An jeder oberen Ecke ein Dreieck nähen: 1 cm waagerecht nach innen, dann schräg zurück zur Kante.'),
    ('flap', 'title', 'Patten nähen und wenden'),
    ('flap', 'goal', 'Jede Tasche bekommt eine saubere, abgesteppte Patte.'),
    ('flap', 'action', 'Lege je eine Oberpatte (mit Einlage) und eine Unterpatte [[rechts auf rechts]] und nähe Seiten und Spitze; die gerade Ansatzkante bleibt offen. Spitze zurückschneiden, wenden, ausformen, bügeln und 5 mm absteppen.'),
    ('flap', 'check', 'Beide Patten sind gleich, die Spitze ist spitz, die Unterpatte ist von oben nicht zu sehen.'),
    ('yoke', 'stitch', 'Geradstich 2,8 mm · Zickzack (Breite 4 mm, Länge 1,5 mm) · Absteppen 3,5 mm'),
    ('collar-baste', 'action', 'Lege den Kragen so auf die rechte Seite des Halsausschnitts, dass der Unterkragen den Stoff berührt und der Oberkragen (mit Einlage) zu dir zeigt. Hintere Mitte auf hintere Mitte, Kragenknipse auf die Schulternähte, Kragenenden genau auf die Knipse der Vorderkante. Beide Kragenlagen 8 mm von der Kante festheften.'),
    ('collar-baste', 'sa', '8 mm (innerhalb der Nahtzugabe)'),
    ('neck-seam', 'action', 'Klappe jeden [[Beleg]] an der Linie „[[Vorderkante]]“ so um, dass seine rechte Seite auf dem Kragenende liegt – der Kragen liegt jetzt zwischen Vorderteil und Beleg. Lege den [[Schrägband|Schrägstreifen]] (4 cm breit, ${de((2 * polyLen(d.neckB) + 80) / 10)} cm lang) mit der rechten Seite nach unten auf den Kragen, Schnittkante bündig mit dem Halsausschnitt, die Enden je 3 cm über die umgeklappten Belege. Nähe den Halsausschnitt 10 mm von der Kante von Vorderkante zu Vorderkante durch alle Lagen.', '`'),
    ('neck-seam', 'check', 'Die Naht liegt 2 mm neben der Heftnaht Richtung Körper. Die Kragenenden sind vollständig zwischen Beleg und Vorderteil gefasst.'),
    ('neck-finish', 'action', 'Schneide die Nahtzugaben auf 5 mm zurück und schneide die Rundung alle 1,5 cm bis 2 mm vor die Naht ein. Wende die Belege nach innen. Lege den Schrägstreifen über die Nahtzugabe nach unten, schlage seine lange Kante 5 mm ein, schiebe seine Enden unter die Belegkanten und nähe ihn knappkantig fest.'),
    ('neck-finish', 'check', 'Innen sieht man hinten nur das Band. Außen ist die Steppnaht knapp unter der Kragennaht sichtbar – das ist gewollt. Der Kragen klappt sauber um.'),
    ('sleeve-set', 'action', 'Lege die Ärmelkugel [[rechts auf rechts]] an das Armloch: Mittelknips auf die Schulternaht, Einfachknips auf vorn, Doppelknips auf hinten. Stecke die [[Mehrweite]] gleichmäßig dazwischen und nähe mit dem Ärmel nach unten (zum Transporteur), Rumpf oben. Zusammen versäubern, zum Körper bügeln und 6 mm absteppen – aber nur bis 2 cm vor das Unterarm-Ende.'),
    ('cuff', 'action', 'Nähe jede Manschette an den Schmalseiten [[rechts auf rechts]] zu einem Ring. Falte sie längs, links auf links; die Hälfte mit Einlage liegt außen. Schiebe den Ring über das Ende des rechts gewendeten Ärmels, Ringnaht auf Ärmelnaht, offene Kanten bündig – Ärmelende und Manschette sind gleich weit. Rundherum nähen, versäubern, zum Ärmel bügeln und 6 mm auf dem Ärmel absteppen.'),
    ('hem-corner', 'action', 'Klappe den Beleg an der Linie „[[Vorderkante]]“ so um, dass seine rechte Seite auf der rechten Seite des Vorderteils liegt. Ziehe 25 mm über der Unterkante eine waagerechte Kreidelinie vom Bruch bis zur Belegkante und nähe darauf. Ecke zurückschneiden, wenden, ausformen.'),
    ('hem-corner', 'sa', 'Nahtposition: 25 mm über der Unterkante'),
    ('buttonholes', 'action', 'Übertrage die Knopflochmarken vom Schnitt mit Kreide auf das linke Vorderteil (getragen) und nähe dort ${d.buttons.length} senkrechte [[Knopfloch|Knopflöcher]] auf der vorderen Mitte, 22 mm lang. Erst ein Probeknopfloch auf einem Reststück mit Einlage! Mit dem Pfeiltrenner öffnen.', '`'),
    ('buttons', 'action', "Lege das linke Vorderteil (mit Knopflöchern) über das rechte, vordere Mitten aufeinander. Stich eine Stecknadel durch die Mitte jedes Knopflochs ins rechte Vorderteil und markiere die Stelle mit Kreide. Nähe dort die Knöpfe mit doppeltem Allesnäher (oder Knopflochgarn) an, mit 2–3 mm Stiel.${pockets === 'flap' ? ' Pattenknöpfe: Patte herunterklappen und genauso durch das Knopfloch markieren.' : ''} Zum Schluss alles bügeln.", '`'),
])
rep(P, [
    ("avoid: 'Spitzen vorher mit Kreide anzeichnen und genau auf der Linie nähen; an der Spitze einen Querstich machen.'", "avoid: 'Spitzen vorher mit Kreide anzeichnen und genau auf der Linie nähen; an der Spitze 1–2 Stiche quer nähen statt spitz zu drehen.'"),
    ("avoid: 'Zuerst die Kreuzung unter dem Arm stecken (Nahtzugaben in verschiedene Richtungen), dann zu den Enden hin.'", "avoid: 'Zuerst die Kreuzung unter dem Arm stecken: Nahtzugaben der beiden Armlochnähte in verschiedene Richtungen legen und eine Stecknadel genau durch beide Nähte stechen. Dann zu den Enden hin.'"),
])
# neue Schritte: Belegkanten versäubern, Patten-Knopfloch, Patten annähen
rep(P, [
    ("  // Kragen\n  {", """  {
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
  {"""),
    ("      scene: sc.done(40), doctor: ['ecken-rund'],\n    });\n  }\n  {\n    const sc = S();\n    nat(sc, 'back', 'rs');", """      scene: sc.done(40), doctor: ['ecken-rund'],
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
    nat(sc, 'back', 'rs');"""),
])

# ---------- Rucksack ----------
P = 'src/patterns/rolltop.ts'
rep(P, [
    ("edges: rectEdges(STRAP_W - 18, STRAP_L - 110, sa4(0)), notches: [], marks: [], grain: [pt(20, 20), pt(20, 80)], notion: { width: STRAP_W - 18, length: STRAP_L - 110, label: `Schaumstoff 6–8 mm, ${de((STRAP_W - 18) / 10)} × ${de((STRAP_L - 110) / 10)} cm` } };",
     "edges: rectEdges(STRAP_W - 18, FOAM_L, sa4(0)), notches: [], marks: [], grain: [pt(20, 20), pt(20, 80)], notion: { width: STRAP_W - 18, length: FOAM_L, label: `Schaumstoff 6–8 mm, ${de((STRAP_W - 18) / 10)} × ${de(FOAM_L / 10)} cm` } };"),
    ("qty: `2 × ${de((STRAP_W - 18) / 10)} × ${de((STRAP_L - 110) / 10)} cm` },", "qty: `2 × ${de((STRAP_W - 18) / 10)} × ${de(FOAM_L / 10)} cm` },"),
    ("const SA = 10, TOPHEM = 40, R_CORNER = 35, STRAP_W = 65, STRAP_L = 430;", "const SA = 10, TOPHEM = 40, R_CORNER = 35, STRAP_W = 65, STRAP_L = 430, FOAM_L = 260; // Schaum: oben 5 cm, unten ca. 12 cm frei"),
    ("    sc.rect(9, 20, STRAP_W - 18, STRAP_L - 110, 'foam', 'rs', { key: 'foam' });", "    sc.rect(9, 50, STRAP_W - 18, FOAM_L, 'foam', 'rs', { key: 'foam' });\n    sc.stitch([pt(0, 48), pt(STRAP_W, 48)], true);"),
    ("{ kind: 'line', pts: [pt(B / 2 - 25, yStrap - 15), pt(B / 2 + 25, yStrap - 15)], label: 'Griff' },", "{ kind: 'line', pts: [pt(B / 2 - 62, yStrap + 10), pt(B / 2 + 62, yStrap + 10)], label: 'Griffenden unter die Träger' },"),
    ("...(lap.w ? [{ group: 'Stoff' as const, name: 'Laptopfach: gepolsterter Stoff oder Cordura + 5 mm Schaum', qty: '', fabric: 'lining' as const }] : []),", "...(lap.w ? [{ group: 'Stoff' as const, name: 'Laptopfach: Cordura oder fester Canvas, einlagig (im Schnitt als „Futter“ geführt)', qty: '', fabric: 'lining' as const }] : []),"),
    ("rectEdges(bs, 160, { top: 30, right: SA, bottom: SA, left: SA })", "rectEdges(bs, 160, { top: 30, right: SA, bottom: SA, left: SA })"),
    ("    sc.webbing([pt(s1, -40), pt(s1, 120)], 25, 'rollM'); sc.hw(pt(s1, 130), 'buckle-m', 90, 25);\n    sc.webbing([pt(M - s1, -40), pt(M - s1, 60)], 25, 'rollF'); sc.hw(pt(M - s1, 70), 'buckle-f', 90, 25);\n    sc.label(pt(M / 2, -70), 'Verschlussgurte an die Seitenmitten, Schnallen zeigen nach unten');",
     "    sc.webbing([pt(s1, 30), pt(s1, -60)], 25, 'rollM'); sc.hw(pt(s1, -70), 'buckle-m', -90, 25);\n    sc.webbing([pt(M - s1, 30), pt(M - s1, -40)], 25, 'rollF'); sc.hw(pt(M - s1, -50), 'buckle-f', -90, 25);\n    for (const x of [s1, M - s1]) sc.stitch([pt(x - 12, 2), pt(x + 12, 2), pt(x + 12, 28), pt(x - 12, 28), pt(x - 12, 2), pt(x + 12, 28), pt(x - 12, 28), pt(x + 12, 2)], true);\n    sc.label(pt(M / 2, -100), 'Gurte innen auf den Saum, Schnallen über der Kante, Box-X');"),
    ("    sc.stitch([pt(0, 17), pt(M, 17)], true);\n    sc.curveArrow(pt(M * 0.4, -55), pt(M * 0.4, 12), -0.5, true);\n    sc.label(pt(M / 2, -70), 'Oberkante 2 × 20 mm einschlagen, Gurte mitfassen, absteppen');",
     "    sc.stitch([pt(0, 17), pt(M, 17)], true);\n    sc.curveArrow(pt(M * 0.4, -55), pt(M * 0.4, 12), -0.5, true);\n    sc.label(pt(M / 2, -70), 'Oberkante 2 × 20 mm zur linken Seite einschlagen, absteppen');"),
    ("  return out;\n}\n\nfunction mockup", "  const order = ['cut', 'strap-sew', 'strap-fill', 'straps-attach', 'laptop', 'bottle', 'tabs', 'sides', 'bind-sides', 'top-hem', 'roll-straps', 'base-prep', 'base-sew', 'bind-base', 'finish'];\n  return out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));\n}\n\nfunction mockup"),
])
apply(P, [
    ('cut', 'action', 'Schneide alle Stoffteile nach Legeplan zu (Fadenlauf parallel zur Webkante) und setze die Knipse. Übertrage mit Kreide auf die rechte Seite: Trägerrechtecke und Griffmarke (Rückenteil), Flaschentaschen-Position und Seitenmitten (Vorderteil); schreibe „hinten“ in die Nahtzugabe des Bodens. Schneide die Gurtbänder laut Teileliste ab und schmilz jede Schnittkante kurz mit dem Feuerzeug an.'),
    ('cut', 'check', 'Gurtbandenden sind hart und glatt, nicht verkohlt. Bei Cordura liegt die beschichtete (glänzende oder gummierte) Seite links – die Kreidemarken sind auf der anderen, rechten Seite.'),
    ('strap-sew', 'action', 'Lege je ein linkes und ein rechtes Polster [[rechts auf rechts]]. Nähe Oberkante und beide Längskanten; das schmale Gurtende bleibt offen. Schneide die oberen Ecken schräg bis 2 mm vor die Naht zurück.'),
    ('strap-fill', 'action', 'Wende die Hüllen. Schiebe den Schaum hinein, so dass oben 5 cm frei bleiben, und steppe oben quer direkt über dem Schaum ab, damit er nicht rutscht. Schlage unten die Stoffkanten 10 mm nach innen, schiebe 5 cm Trägergurt hinein und nähe unterhalb des Schaums eine [[Box-X-Naht]] durch Stoff und Gurt. Zum Schluss die Längskanten 5 mm absteppen.'),
    ('straps-attach', 'action', 'Hefte die Verstärkung mit Klammern innen (linke Seite) hinter die Trägermarkierung. Lege die Griffschlaufe so, dass ihre beiden Enden 3 cm unter den Trägeroberkanten liegen. Lege die Trägeroberkanten (das schaumfreie Stück) außen auf die markierten Rechtecke, die Träger zeigen nach unten-außen. Nähe jeden Träger samt Griffende mit einer [[Box-X-Naht]] (Rechteck 6,5 × 4,5 cm plus beide Diagonalen) durch alle Lagen und [[verriegeln|verriegele]] Anfang und Ende.'),
    ('bottle', 'action', 'Bügle die Oberkante 10 mm und dann 20 mm zur linken Seite um und steppe 18 mm unter der Kante ab (Tunnel). Ziehe das Gummi mit einer Sicherheitsnadel ein und nähe es an beiden Enden fest. Lege unten die [[Falte]] (Einfachknips auf Doppelknips), bügle Seiten und Boden 10 mm um und steppe die Tasche auf die Seitenmitte des Vorderteils (Markierung; bei einer Tasche die rechte Seite, vom Rücken aus gesehen).'),
    ('tabs', 'title', 'Bodenschlaufen mit Leiterschnallen annähen'),
    ('tabs', 'action', 'Fädle je eine Bodenschlaufe durch eine [[Leiterschnalle]] und lege sie doppelt. Lege beide Schlaufen unten an den Ecken des Rückenteils auf die rechte Seite, 25 mm von der Seitenkante, offene Enden bündig mit der Unterkante, Schnalle zeigt nach oben. Nähe jede Schlaufe mit zwei Reihen (3 mm und 7 mm von der Kante) fest.'),
    ('tabs', 'stitch', 'Geradstich 3 mm, zwei Reihen, jeweils hin und zurück'),
    ('tabs', 'check', 'Die Schlaufen halten schon jetzt kräftigem Zug stand; später fasst die Bodennaht sie ein drittes Mal.'),
    ('top-hem', 'action', 'Bügle die Oberkante rundum 20 mm und noch einmal 20 mm zur linken Seite um (Synthetik-Stufe, Tuch dazwischen) und steppe 17 mm unter der Kante ab.'),
    ('top-hem', 'check', 'Der Saum ist rundum gleich breit, die Seitennähte liegen flach darin.'),
    ('roll-straps', 'title', 'Rollverschluss-Gurte annähen'),
    ('roll-straps', 'action', 'Fädle Stecker und Buchse auf ihre Gurte. Lege jeden Gurt mit 3 cm Länge innen auf den Saum an den Seitenmitten (Knipse); die Schnalle steht oben über die Kante hinaus. Nähe jeden Gurt mit einer [[Box-X-Naht]] durch Saum und Gurt fest.'),
    ('roll-straps', 'stitch', 'Geradstich 3 mm, Box-X'),
    ('roll-straps', 'sa', '–'),
    ('roll-straps', 'check', 'Beide Gurte stehen senkrecht über den Seitenmitten, die Schnallen zeigen nach oben.'),
    ('base-prep', 'action', 'Der [[Mantel]] ist der Schlauch aus Vorder- und Rückenteil. Prüfe die Knipse am Boden: zwei für die Seitennähte (in den hinteren Rundungen), je einer für Seitenmitte links und rechts, vordere und hintere Mitte. Setze an der Unterkante des Mantels dieselben Knipse, falls sie fehlen.'),
    ('base-sew', 'action', 'Rolle Träger und Gurte zur Mitte und klammere sie fest – nichts darf an der Unterkante liegen. Schneide die Nahtzugabe des Mantels an den Rundungen alle 1 cm bis 2 mm vor die Nählinie ein. Wende den Mantel auf links und stecke den Boden [[rechts auf rechts]] ein: zuerst die Knipse, dann dazwischen. Nähe so, dass der Mantel oben und der Boden unten auf der Maschine liegt; über den Bodenschlaufen dreimal hin und zurück.'),
    ('finish', 'action', 'Wende den Rucksack auf rechts und forme den Boden aus. Führe jeden Trägergurt von unten durch den ersten Schlitz der Leiterschnalle, über den Mittelsteg und zurück durch den zweiten Schlitz. Schlage das Gurtende 2 cm um und steppe es fest (Stopper). Rolle die Oberkante mindestens dreimal ein und schließe die Steckschnalle über dem Rucksack.'),
])
rep(P, [
    ("avoid: 'Box-X immer mit Verstärkung dahinter und mindestens zweimal über die Ränder des Rechtecks nähen.'", "avoid: 'Box-X immer mit Verstärkung dahinter und mindestens zweimal über die Ränder des Rechtecks nähen. Vorher ein Probestück mit allen Lagen nähen; geht die Nadel nicht durch, mit dem Handrad nähen oder diese Naht in einer Polsterei nähen lassen.'"),
    ("avoid: 'Polster vor dem Nähen nebeneinanderlegen: Die Schrägen am Gurtende zeigen zueinander.'", "avoid: 'Polster vor dem Nähen paarweise nebeneinanderlegen. Beim Annähen zeigen die Schrägen beider Träger später nach außen.'"),
])
print('ok')
