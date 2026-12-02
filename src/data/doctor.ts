// Fehler-Doktor: Problem → Ursachen → Abhilfe. Eigene Formulierungen, gängiges Werkstattwissen.
export interface Diagnosis {
  id: string;
  area: 'Naht' | 'Maschine' | 'Stoff & Zuschnitt' | 'Reißverschluss' | 'Ecken & Kanten' | 'Passform' | 'Gurtband & Hardware';
  problem: string;
  look: string;
  causes: { cause: string; fix: string }[];
  prevent: string;
}

export const DOCTOR: Diagnosis[] = [
  { id: 'naht-wellt', area: 'Naht', problem: 'Die Naht wellt sich', look: 'Nach dem Nähen liegt die Naht nicht flach, sondern wirft Wellen.',
    causes: [
      { cause: 'Der Stoff wurde beim Nähen gedehnt oder gezogen.', fix: 'Stoff nur führen, nicht ziehen. Die Maschine transportiert selbst.' },
      { cause: 'Oberfadenspannung zu hoch.', fix: 'Spannung um 1 Stufe senken, Probenaht auf Reststoff.' },
      { cause: 'Naht liegt schräg zum Fadenlauf (dehnt sich).', fix: 'Vorher mit Nahtband oder einem schmalen Einlagestreifen stabilisieren.' },
      { cause: 'Naht nicht gebügelt.', fix: 'Naht zuerst flach so bügeln, wie genäht wurde („einbügeln“), dann auseinander oder zur Seite.' },
    ], prevent: 'Immer zuerst eine Probenaht auf einem Rest desselben Stoffs nähen.' },
  { id: 'naht-schief', area: 'Naht', problem: 'Naht läuft schief / Abstand schwankt', look: 'Der Abstand zur Kante wird mal größer, mal kleiner.',
    causes: [
      { cause: 'Du schaust auf die Nadel statt auf die Kante.', fix: 'Blick auf die Markierung der Stichplatte und die Stoffkante richten, nicht auf die Nadel.' },
      { cause: 'Zu schnell genäht.', fix: 'Geschwindigkeit halbieren. Viele Maschinen haben einen Geschwindigkeitsregler.' },
      { cause: 'Keine Führung.', fix: 'Kantenlineal oder einen Streifen Malerkrepp als Anschlag auf die Stichplatte kleben.' },
    ], prevent: 'Bei langen Nähten alle 20 cm kurz stoppen, Nadel unten lassen, Stoff neu ausrichten.' },
  { id: 'naht-reisst', area: 'Naht', problem: 'Naht reißt auf oder löst sich', look: 'Die Naht öffnet sich an Anfang/Ende oder unter Last.',
    causes: [
      { cause: 'Nicht verriegelt.', fix: 'Am Anfang und Ende 3–4 Stiche vor und zurück nähen.' },
      { cause: 'Stiche zu lang für die Belastung.', fix: 'Bei Lastnähten 2,5–3 mm, nicht länger.' },
      { cause: 'Garn zu dünn oder Baumwollgarn.', fix: 'Für Ausrüstung Polyester-Allesnäher oder stärkeres Garn verwenden.' },
      { cause: 'Belastungspunkt nicht verstärkt.', fix: 'Riegel, Dreieck oder Box-X-Naht nähen.' },
    ], prevent: 'Stellen, an denen Zug entsteht (Fachoberkanten, Träger, Henkel), immer mehrfach sichern.' },
  { id: 'stiche-ungleich', area: 'Maschine', problem: 'Stiche ungleichmäßig oder ausgelassen', look: 'Einzelne Stiche fehlen, Stichlänge springt.',
    causes: [
      { cause: 'Nadel stumpf oder falsche Stärke.', fix: 'Neue Nadel einsetzen. Für Canvas/Cordura: Jeansnadel 100/16 oder 110/18.' },
      { cause: 'Zu viele Lagen, Füßchen hebt sich.', fix: 'Langsam nähen, Handrad nutzen. Über dicke Stellen eine Stoffstufe unter das Füßchen legen.' },
      { cause: 'Nadel falsch herum eingesetzt.', fix: 'Flache Seite des Nadelkolbens zeigt bei den meisten Haushaltsmaschinen nach hinten.' },
    ], prevent: 'Pro Projekt eine frische Nadel. Bei Canvas nach ca. 8 Stunden Nähzeit wechseln.' },
  { id: 'schlaufen-unten', area: 'Maschine', problem: 'Fadensalat / Schlaufen auf der Unterseite', look: 'Unten bildet sich ein Knäuel oder lose Schlaufen.',
    causes: [
      { cause: 'Oberfaden falsch eingefädelt (meist Fadenhebel verpasst).', fix: 'Füßchen HOCH stellen und komplett neu einfädeln – nur so öffnen sich die Spannungsscheiben.' },
      { cause: 'Fäden zu Beginn nicht festgehalten.', fix: 'Beide Fadenenden beim ersten Stich nach hinten halten.' },
    ], prevent: 'Merke: Schlaufen unten = Problem oben (Oberfaden).' },
  { id: 'faden-reisst', area: 'Maschine', problem: 'Oberfaden reißt ständig', look: 'Der Faden reißt nach wenigen Zentimetern.',
    causes: [
      { cause: 'Spannung zu hoch.', fix: 'Spannung senken und neu einfädeln.' },
      { cause: 'Nadelöhr zu klein für das Garn.', fix: 'Für Topstitch-Garn eine Topstitch-Nadel (großes Öhr) 100/16 verwenden.' },
      { cause: 'Garn verhakt sich an der Spule.', fix: 'Spulenkappe passend wählen, Garnrolle mit Kerbe nach außen.' },
    ], prevent: 'Bei dickem Garn: oben Topstitch-Garn, unten normaler Allesnäher.' },
  { id: 'stoff-schiebt', area: 'Stoff & Zuschnitt', problem: 'Lagen verschieben sich beim Nähen', look: 'Am Ende ist eine Lage länger als die andere.',
    causes: [
      { cause: 'Der Transporteur zieht die untere Lage schneller.', fix: 'Mehr stecken (alle 5–8 cm) oder Obertransportfuß verwenden.' },
      { cause: 'Rutschige oder beschichtete Stoffe.', fix: 'Stoffklammern statt Nadeln; vorher heften.' },
    ], prevent: 'Passzeichen (Knipse) zuerst aufeinander stecken, dann dazwischen.' },
  { id: 'schief-zugeschnitten', area: 'Stoff & Zuschnitt', problem: 'Teile passen nicht zusammen', look: 'Kanten, die gleich lang sein sollten, sind es nicht.',
    causes: [
      { cause: 'Ausdruck nicht in 100 %.', fix: 'Kontrollquadrat nachmessen; ggf. neu drucken mit „Tatsächliche Größe“.' },
      { cause: 'Stoff beim Zuschneiden verzogen.', fix: 'Stoff glatt und ohne Spannung auflegen, mit Gewichten statt Nadeln fixieren.' },
      { cause: 'Falsche Linie geschnitten.', fix: 'Immer an der durchgezogenen Außenlinie schneiden – die gestrichelte ist die Nählinie.' },
    ], prevent: 'Vor dem Nähen Teile aufeinanderlegen und Knipse vergleichen.' },
  { id: 'ecken-rund', area: 'Ecken & Kanten', problem: 'Ecken werden nach dem Wenden rund und dick', look: 'Statt einer spitzen Ecke entsteht ein Klumpen.',
    causes: [
      { cause: 'Nahtzugabe in der Ecke nicht zurückgeschnitten.', fix: 'Ecke schräg bis 2 mm vor die Naht abschneiden.' },
      { cause: 'Nicht richtig ausgeformt.', fix: 'Mit einem stumpfen Stab von innen herausschieben, außen mit einer Nadel vorsichtig „herauskitzeln“.' },
      { cause: 'Beim Nähen nicht exakt in der Ecke gedreht.', fix: 'Nadel unten lassen, Füßchen hoch, Stoff drehen – genau am Eckpunkt.' },
    ], prevent: 'Eckpunkt vorher mit Kreide markieren.' },
  { id: 'futter-sichtbar', area: 'Ecken & Kanten', problem: 'Futter oder Innenteil schaut an der Kante heraus', look: 'An der Außenkante blitzt die Innenseite durch.',
    causes: [
      { cause: 'Kante nach dem Wenden nicht ausgerollt.', fix: 'Naht zwischen Daumen und Zeigefinger genau auf die Kante rollen, dann bügeln.' },
      { cause: 'Nicht abgesteppt.', fix: 'Kante 3–5 mm absteppen, das fixiert die Lage.' },
    ], prevent: 'Erst bügeln, dann absteppen – nie andersherum.' },
  { id: 'rv-wellt', area: 'Reißverschluss', problem: 'Reißverschluss wellt sich', look: 'Der eingenähte Reißverschluss liegt nicht flach.',
    causes: [
      { cause: 'Stoff oder Band beim Nähen gedehnt.', fix: 'Reißverschluss vorher mit Klammern oder Heftband fixieren, nicht ziehen.' },
      { cause: 'Zu kurzer Stoff für den Reißverschluss.', fix: 'Längen vor dem Nähen vergleichen; Knipse an den Enden setzen.' },
    ], prevent: 'Schieber beim Nähen aus dem Weg schieben: Nadel unten, Füßchen hoch, Schieber hinter das Füßchen ziehen.' },
  { id: 'rv-schief', area: 'Reißverschluss', problem: 'Reißverschluss sitzt schief / Enden passen nicht', look: 'Die beiden Seiten sind gegeneinander verschoben.',
    causes: [
      { cause: 'Seiten unabhängig voneinander genäht.', fix: 'Nach der ersten Seite den Reißverschluss schließen und die Position für die zweite Seite mit Kreide auf beiden Teilen markieren.' },
    ], prevent: 'Oberkanten beider Teile immer an derselben Stelle (Knips) am Reißverschluss ausrichten.' },
  { id: 'rv-nadel', area: 'Reißverschluss', problem: 'Nadel bricht am Reißverschluss', look: 'Die Nadel trifft auf Zähne und bricht.',
    causes: [
      { cause: 'Metallreißverschluss überquert.', fix: 'Für diese Projekte Kunststoff-Spirale (Nylon) verwenden; bei Metall die Zähne im Nahtbereich mit der Zange entfernen.' },
      { cause: 'Zu schnell über die Stopper genäht.', fix: 'Die letzten Stiche mit dem Handrad.' },
    ], prevent: 'Spiralreißverschlüsse lassen sich überqueren und kürzen – ideal für Anfänger.' },
  { id: 'boden-schief', area: 'Passform', problem: 'Tasche steht schief / Boden verzogen', look: 'Die Tasche kippt oder der Boden ist an einer Seite tiefer.',
    causes: [
      { cause: 'Boxecken unterschiedlich tief abgenäht.', fix: 'Beide Ecken mit Lineal markieren: Naht exakt so lang wie die Bodenbreite.' },
      { cause: 'Seitennaht liegt nicht genau auf der Bodenmitte.', fix: 'Naht auf die Bodenmitte (Knips) legen, bevor du quer nähst.' },
    ], prevent: 'Nach der ersten Ecke messen, dann die zweite genau gleich nähen.' },
  { id: 'kugel-falten', area: 'Passform', problem: 'Falten beim Ärmel-Einsetzen', look: 'Die Ärmelkugel wirft Falten im Armloch.',
    causes: [
      { cause: 'Mehrweite nicht verteilt.', fix: 'Passzeichen zuerst stecken, die Mehrweite gleichmäßig dazwischen verteilen, mit dem Ärmel unten nähen (Transporteur hilft beim Einhalten).' },
      { cause: 'Knipse vertauscht (vorn/hinten).', fix: 'Einfachknips = vorn, Doppelknips = hinten. Prüfen, bevor du nähst.' },
    ], prevent: 'Bei der Hemdjacke ist die Mehrweite klein (unter 1 cm) – mit Stecken reicht es.' },
  { id: 'kragen-spitzen', area: 'Passform', problem: 'Kragenspitzen ungleich', look: 'Eine Kragenspitze ist länger oder runder als die andere.',
    causes: [
      { cause: 'Ungleich genäht oder zurückgeschnitten.', fix: 'Kragen vor dem Wenden falten und Spitzen übereinanderlegen; ggf. Naht nachkorrigieren.' },
    ], prevent: 'Mit Kreide beide Spitzen nach Schnitt anzeichnen und genau auf der Linie nähen.' },
  { id: 'gurt-franst', area: 'Gurtband & Hardware', problem: 'Gurtband franst aus', look: 'Die Schnittkanten lösen sich auf.',
    causes: [
      { cause: 'Kante nicht versiegelt.', fix: 'Polyester/Nylon-Gurtband mit einem Feuerzeug kurz anschmelzen. Baumwollband einschlagen und übernähen.' },
    ], prevent: 'Gurtband mit einem heißen Messer schneiden, das schneidet und versiegelt gleichzeitig.' },
  { id: 'zu-dick', area: 'Gurtband & Hardware', problem: 'Maschine schafft die Lagen nicht', look: 'Die Nadel kommt nicht durch, der Motor brummt.',
    causes: [
      { cause: 'Zu viele Lagen Canvas + Gurtband.', fix: 'Jeansnadel 110/18, Handrad benutzen, langsam. Nahtzugaben in dicken Ecken zurückschneiden.' },
      { cause: 'Füßchen kippt an der Stufe.', fix: 'Einen gefalteten Stoffrest hinter die Stufe legen (Höhenausgleich).' },
    ], prevent: 'Gurtband-Enden versetzt anordnen, damit sich nicht alle Lagen an einer Stelle stapeln.' },
  { id: 'einlage-blasen', area: 'Stoff & Zuschnitt', problem: 'Einlage wirft Blasen oder löst sich', look: 'Nach dem Bügeln oder Waschen bilden sich Blasen.',
    causes: [
      { cause: 'Zu kurz oder zu kalt gebügelt.', fix: 'Je Stelle 10–12 Sekunden drücken, nicht schieben, mit feuchtem Tuch.' },
      { cause: 'Stoff nicht vorgewaschen (eingelaufen).', fix: 'Oberstoff vor dem Zuschnitt waschen wie später auch.' },
    ], prevent: 'Teil nach dem Bügeln flach abkühlen lassen, bevor du es bewegst.' },
];
