# Abschluss- und Testbericht – Nahtwerk

Stand: 02.12.2026

## Was gebaut wurde

Eine statische Lernplattform (Vite + TypeScript, ohne Server). Sie enthält vier parametrische Muster, die alle aus je einer Definitionsdatei erzeugt werden:

| Muster | Schnittteile | Schritte* | Nahtprüfungen* | Eingabe |
|---|---|---|---|---|
| 01 Werkzeugrolle | 3 + Band | 14 | 10 (je Fach eine) | Werkzeugliste (Länge, Breite/Ø, Dicke) |
| 02 Kulturbeutel | 5 + Reißverschluss/Schlaufe | 13 | 7 | Inhalt oder L × B × H |
| 03 Overshirt | 8–9 + 3–4 Einlagen | bis 23 | 10–11 | Gr. 44–60 oder 6 Körpermaße, Passform, Taschen |
| 04 Rolltop-Rucksack | 5–7 + 5 Gurtbänder + Schaum | 13–15 | 5–6 | Laptop, Volumen, Flaschentaschen |

\*bei Standardeinstellungen bzw. je nach Variante

Zu jedem Muster gibt es:
- Konfigurator mit Live-Mockup
- Schnitt mit Nahtpartner-Prüfung
- PDF als A4-Kacheln und A0
- Projektor-Modus
- Legeplan für 140 und 150 cm Stoffbreite, Materialliste und Werkzeugliste
- Anleitung mit Illustrationen aus der echten Geometrie
- Werkstatt-Modus
- Montage-Animation

Übergreifend: Fehler-Doktor (19 Probleme), Glossar (über 50 Begriffe), Lernpfad mit Werkstattpass (32 Techniken), Offline-Fähigkeit (PWA), Impressum und Datenschutz als Platzhalter.

## Umgesetzte Innovationen

1. **Anleitung aus echter Geometrie:** Jede Schritt-Abbildung wird aus den Schnittteilen der gewählten Größe bzw. Variante gezeichnet.
2. **Bedarfsrechner:** Werkzeug, Kulturbeutel-Inhalt oder Laptop und Volumen ergeben die Maße. Der Rechenweg wird erklärt.
3. **Montage-Animation:** Die Teile wandern aus denselben Szenendaten vom flachen Zuschnitt zum fertigen Produkt.
4. **Nahtpartner-Prüfung:** Tippst du ein Teil an, siehst du das Gegenstück und den Längenvergleich. Die Prüfung läuft live bei jeder Änderung.
5. **Projektor-Modus:** Kalibrierung im Browser, Spiegeln, Bruch aufklappen, Verschieben.
6. **Werkstatt-Modus:** Große Bedienfelder, der Bildschirm bleibt an (Wake Lock), Vorlesen und Sprachbefehle. Sprachbefehle laufen nur nach Einwilligung.
7. **Fehler-Doktor:** Verknüpft mit den betroffenen Schritten.
8. **Lernpfad:** Ein Stempelpass, der nichts sperrt.
9. **Offline:** Funktioniert über einen Service Worker auch ohne Netz.

## Wie getestet wurde

### Automatisch getestet (`npm test`, 111 Tests, alle grün)
- **Geometrie:** Für jedes Muster und 2–3 Varianten (14 Kombinationen) werden geprüft:
  - Teile sind im Uhrzeigersinn definiert.
  - Keine Selbstüberschneidung der Nählinie, der Schnittkante und des aufgeklappten Bruchteils.
  - Nahtzugabe ist an jeder Nicht-Bruchkante vorhanden.
- **Nahtlängen:** Alle definierten Nahtpaare passen zusammen, Toleranz 0,5–1 mm. Beispiele:
  - Ärmelkugel = Armloch + 4 mm Mehrweite je Seite
  - Kragenansatz = Halsausschnitt
  - Boden = Mantel beim Rucksack, mit Rundungen
  - Boxecken
  - Reißverschluss = Oberkante + Zugaben
  - Fachbreiten der Werkzeugrolle
- **Vollständigkeit:** Jeder Schritt hat Ziel, Handlung, Kontrolle, typischen Fehler und Illustration. Jedes Mockup rendert ohne `NaN`.
- **Bedarfsrechner:**
  - Jeder Laptop passt ins Rückenfach (3 Volumina je Laptop).
  - Das Volumen liegt bei mindestens 85 % des Wunschvolumens; ein größeres Volumen wird erklärt.
  - Das längste Teil passt auf den Boden des Kulturbeutels.
  - Die Fächer der Werkzeugrolle decken den Werkzeugumfang.
- **Druck (gerendert mit pdftoppm bei 254 dpi, 10 px/mm):**
  - Das Kontrollquadrat misst 100 × 100 mm (Toleranz ±0,3 mm).
  - Die Kacheln A1/A2 überlappen deckungsgleich (über 99 % der Linienpixel innerhalb ±0,2 mm).
  - Seitenformat A4 bzw. A0 stimmt.
- **Barrierefreiheit (`node scripts/a11y.mjs`):** axe-core findet 0 WCAG-2-A/AA-Verstöße auf 11 Seiten in 390 und 1366 px Breite. Tastaturbedienung geprüft: Musterkarte per Tab und Enter, Werkstatt-Modus per Pfeiltasten.

### Visuell geprüft (Playwright-Screenshots, selbst angesehen)
- Alle Musterseiten, Schnitt, Zuschnitt, Anleitung (Stichproben je Muster), Projektor, Montage, Lernpfad, Fehler-Doktor, Werkstatt-Modus, jeweils mobil (390 px) und Desktop (1366 px). Die Endstände liegen in `screenshots/final/`.

### Unabhängige Reviews (Agenten)
- **Anfänger-Review:** 62 Befunde, alle eingearbeitet. Kritische Beispiele:
  - Gurte gerieten beim Rucksack in die Bodennaht.
  - Der Reißverschluss war 2 cm zu kurz.
  - Die Kreidelinien lagen unter dem Taschenstreifen.
  - Die Belegkante wurde nicht versäubert.
  
  Ergänzt wurde außerdem ein Block „Bevor du anfängst“ für alle Anleitungen.
- **Design-Review (Note 6/10):** Umgesetzt wurden:
  - Mobiler Überlauf behoben, ebenso unbeschriftete Felder, Schriftfeld-Raster und abgeschnittene Navigation.
  - Eigenständigere Startseite mit Live-Abbildung.
  - Gedämpfte Zeichnungsnorm mit größerer Beschriftung.
  - Mockups ohne Clipart-Effekte.
  - Werkstatt-Modus mobil kompakter.
  
  Nicht umgesetzt: die größeren Ideen wie Blattrahmen nach DIN und Maßlinien als UI-Element.

### Nicht getestet
- **Kein Schnitt wurde am echten Stoff genäht.** Passform, Stoffverhalten, Lagendicke an der Haushaltsmaschine und Tragekomfort sind ungeprüft.
- Der Ausdruck auf einem echten Drucker wurde nicht geprüft, nur das gerenderte PDF.
- Projektor-Kalibrierung, Sprachsteuerung und Wake Lock wurden nicht auf echten Geräten getestet.
- Safari/iOS und Firefox wurden nicht getestet. Getestet wurde nur mit Chromium (headless).

## Offen

1. Impressum und Datenschutz mit echten Angaben füllen (`src/views/legal.ts`).
2. Größentabelle: Werte ab Gr. 52 sind fortgeschrieben, Hals, Schulter, Arm und Handgelenk sind Proportionsformeln (Annahmen, im Code gekennzeichnet). Ideal wäre ein Abgleich mit DIN EN 13402-3 bzw. einer Konstruktionslehre.
3. Probeteile nähen, vor allem Overshirt (Passform, Kragen) und Rucksack (Lastnähte), und die Formeln danach justieren.
4. Weitere Ideen aus dem Design-Review: Blattrahmen nach DIN-Zeichnung, Maßlinien als UI-Element, Stoffstrukturen statt Flächenfarben.

## Empfehlung: Welches Muster als Nächstes vertiefen

**03 Overshirt.** Es hat den größten Hebel und das größte Risiko:
- Kleidung muss passen.
- Nur dort fließen nicht belegte Annahmen (Körperproportionen) in die Konstruktion ein.
- Die 3D-Schritte (Kragen, Beleg) sind am schwersten zu illustrieren.

Nächste Schritte:
1. Probeteil nähen.
2. Armlochtiefe, Kragen und Ärmellänge mit echten Messungen kalibrieren.
3. Varianten mit hohem Nutzen ergänzen: Ärmel mit Schlitz und Knopfmanschette, Kragen mit Steg, Seitentaschen.
4. Einen „Passform-Doktor“ einbauen: Problem am Probeteil → konkrete Parameteränderung.

---

## Nachtrag Runde 2 (02.12.2026)

**Neu:**
- Formatwahl beim Download: A4, A3, US-Letter, A0, Plotterrolle 91,4 cm und 61 cm, SVG 1:1. Optional ohne Nahtzugabe und mit Teileauswahl.
- Design „Werkbank“ (dunkel) mit eigener Tablet-Stufe.
- 8 neue Muster:

| Nr. | Muster |
|---|---|
| 05 | Packsack |
| 06 | Lenkerrolle |
| 07 | Rahmentasche |
| 08 | Oberrohrtasche |
| 09 | Hüfttasche |
| 10 | Messenger |
| 11 | Weite Hose |
| 12 | Werkstattschürze |

**Automatisch getestet:** 245 Tests, alle grün.
- Geometrie und Nahtlängen aller 12 Muster in jeweils 2–3 Varianten.
- Jedes Exportformat (MediaBox, Kontrollquadrat, Rolle = 1 Seite), Export ohne Nahtzugabe, Teileauswahl, SVG in mm.
- Gerenderter Drucktest für alle Muster.
- Neu: Plausibilitätstest für Gurtband- und Kurzwarenlängen (5 cm bis 2,5 m). Er fängt den gefundenen Faktor-10-Fehler künftig ab.

**Barrierefreiheit:** axe-core findet 0 WCAG-AA-Verstöße.

**Responsiv:** 53 Seiten in 390, 768 und 1024 px Breite ohne horizontalen Überlauf und ohne Skriptfehler. Endstände in `screenshots/final/` (Handy, Tablet hoch, Tablet quer, Desktop).

**Anfänger-Review 2:** 42 Befunde zu den neuen Mustern, alle eingearbeitet. Die wichtigsten:
- Gurtlängen von Hüft- und Schultergurt waren um den Faktor 10 zu lang.
- Gurte beim Packsack und bei der Lenkerrolle werden jetzt erst nach dem Säumen mit Box-X auf den Saum genäht.
- Klettlaschen sind einseitig statt als geschlossener Ring angenäht.
- Die Klappengurte des Messengers bekommen die Stecker erst nach dem Wenden.
- Hose: Mittelnaht wird zurückgeschnitten und versäubert statt eingeknipst. Tunnel auf 4 cm vergrößert, Kordellöcher verstärkt.
- Schürze: Armausschnitt mit Hilfsnaht, Hüftlaschen ragen über die Kante.

**Weiterhin nicht getestet:** Kein neues Muster wurde am Stoff genäht. Die Hosenkonstruktion und die Klettlaschen-Positionen sollten zuerst an einem Probeteil geprüft werden.
