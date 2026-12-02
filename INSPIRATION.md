# INSPIRATION – Recherche (Phase 0)

Stand: 02.12.2026. Recherche per Websuche. Die Netzwerkrichtlinie dieser Umgebung erlaubte nur Suchergebnisse, keinen Direktabruf der Seiten. Alle Aussagen unten beruhen auf den Suchtreffern und auf allgemeinem Fachwissen. Übernommen werden **nur Prinzipien**, keine Texte, Schnitte, Grafiken oder Designs.

## 1. Was andere gut machen

| Angebot | Stärke (Prinzip) | Schwäche für Anfänger |
|---|---|---|
| **FreeSewing** (Open Source, viel Herrenmode) | Schnitte werden aus Körpermaßen im Browser konstruiert, nicht gradiert. Nahtzugaben-Offset und Auto-Layout im Kern. | Anleitungen sind meist Text plus generische Bilder, die nicht zur eigenen Größe passen. Wer nie genäht hat, findet den Einstieg schwer. |
| **Seamly2D / Valentina** (Desktop-CAD) | Formelbasierte Konstruktion, Maßdateien, Multi-Size-Tabellen. | Werkzeug für Konstrukteure, nicht für Lernende. Keine Nähanleitung. |
| **Kommerzielle Maßschnitt-Shops** (z. B. Minerva Patterns) | PDF, Plotterdatei, DXF in einem Paket. | Anleitung statisch, Ergebnis nicht vorab sichtbar. |
| **MYOG-Szene** (Ripstop by the Roll, LearnMYOG, bikepacking.com, Instructables) | Generatoren für Packsäcke („Maße eingeben → Schnitt“), offene Materialwissen-Kultur, Podcast zu Einsteigerstoffen. | Verstreut über Blogs, Videos, Foren. Qualität schwankt stark. Erfahrungsberichte zeigen: Viele Erstprojekte (Rucksack) scheitern kurz vor Schluss. |
| **Projektor-Szene** (Pattern Projector, Seamwork-Projektordateien) | Kalibrierung über ein Raster auf der Schneidematte, Zuschneiden ohne Ausdruck. | Braucht extra Dateien und eine separate App. Kalibrierung ist ein eigener, fehleranfälliger Schritt. |
| **Montageanleitungen** (IKEA, iFixit, BILT, AR-Forschung) | Eine Handlung pro Bild. Erwartung setzen (Teile, Werkzeug, Dauer) vor Schritt 1. Bestätigung „Schritt erledigt“. Studien zeigen: Explosionszeichnung ersetzt keine Schrittanleitung. | Keine Parametrik: die Abbildung passt immer nur zu einem Produkt. |

## 2. Die Lücke

Niemand verbindet **Konstruktion, Anleitung und Werkstattpraxis aus einer Datenquelle**. Die Schritt-Bilder stammen bei allen Anbietern aus einer Mustergröße. Wer eine andere Größe oder Variante näht, muss im Kopf übersetzen. Gerade Anfänger scheitern daran. Bei Taschen gilt dasselbe: Generatoren liefern Maße, aber keine passende, bebilderte Anleitung.

## 3. Daraus abgeleitete Funktionen, die es so noch nicht gibt

1. **Anleitung aus echter Geometrie** – jede Schritt-Illustration wird aus den Schnittteilen der gewählten Größe und Variante gezeichnet. Ändert sich die Laptop-Größe, ändert sich das Bild.
2. **Bedarfs-Konfigurator** – „Was soll rein?“ (Werkzeuge mit Länge/Durchmesser, Laptop, Flasche, Kulturbeutel-Inhalt) → Maße → Schnitt → Anleitung → Material. Ein Durchgang ohne Umrechnen.
3. **Montage-Animation vom Flachen zum Produkt** – dieselben Schnittteile wandern Schritt für Schritt zusammen. Kein Video, sondern berechnet aus dem Datenmodell.
4. **Nahtpartner-Prüfung** – auf jedem Teil lassen sich Kanten antippen; die Plattform zeigt das Gegenstück und vergleicht beide Längen (inkl. gewollter Mehrweite).
5. **Projektor-Modus ohne extra Datei** – Kalibrierung direkt im Browser über ein 10-cm-Quadrat, Spiegeln für „gegengleich“, Teile einzeln einblendbar.
6. **Werkstatt-Modus** – Bedienung mit großen Flächen, Bildschirm bleibt an, optional Sprachbefehle.
7. **Fehler-Doktor** – Problem wählen, Ursache und Abhilfe sehen, verlinkt mit Glossar und den betroffenen Schritten.

## Quellen (Suchtreffer)

- FreeSewing: https://freesewing.org/docs/about/guide , https://www.npmjs.com/package/@freesewing/patterns
- GarmentCode (parametrische Schnitte, Forschung): https://arxiv.org/pdf/2306.03642
- Seamly2D / Valentina: https://en.wikipedia.org/wiki/Valentina_(software)
- Minerva Patterns: https://minervapatterns.com/catalog/free-men
- MYOG: https://weallsew.com/myog-roll-top-stuff-sack/ , https://www.seekadventure.net/d/132/6 , https://www.sailrite.com/how-to-make-roll-top-backpack , https://instructables.com/Rolltop-Commuter-Backpack
- Projektor: https://help.seamwork.com/hc/en-us/articles/4402983283475-Projector-Files , Pattern Projector (GitHub)
- Anleitungs-UX: https://biltapp.com/news/7-common-mistakes-with-product-assembly-and-installation-instructions/ , https://www.viget.com/articles/what-ux-designers-can-learn-from-ikea/ , https://arxiv.org/pdf/2601.11535
- Größen: https://www.baur.de/magazin/anzug-groessentabelle (Normalgrößen), DIN EN 13402-3 (Inhaltsverzeichnis bei din.de, Tabelle 6 Hals/Brust Männer)
