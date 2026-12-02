# Nahtwerk – Werkstatt für Kleidung & Ausrüstung

Lernplattform für Männer, die ihre Kleidung oder Ausrüstung selbst nähen wollen. Zwölf parametrische Muster – Kleidung, Taschen, Outdoor- und Fahrradausrüstung. Jeder Schnitt wird im Browser aus deinen Maßen (oder aus dem, was hinein soll) konstruiert. Schnitt, PDF, Zuschnittplan, Materialliste, Anleitung, Mockup und Montage-Animation entstehen aus **einer** Musterdefinition.

| Nr. | Muster | Bereich | Niveau | Besonderheit |
|---|---|---|---|---|
| 01 | Werkzeugrolle | Werkstatt | Einsteiger | Fächer aus Länge und Querschnitt jedes Werkzeugs |
| 02 | Kulturbeutel | Reise | Mittel | Reißverschluss, Futter, Boxecken; Maße aus dem Inhalt |
| 03 | Overshirt | Kleidung | Mittel–fortgeschritten | Größe 44–60 oder Körpermaße, Passe, Kragen, Ärmel |
| 04 | Rolltop-Rucksack | Outdoor | Fortgeschritten | Laptop + Volumen → Maße, Box-X, runder Boden |
| 05 | Packsack | Outdoor | Einsteiger | Volumen → Durchmesser/Höhe, runder Boden |
| 06 | Lenkerrolle | Fahrrad | Einsteiger+ | Länge aus der freien Lenkerbreite, beidseitig rollbar |
| 07 | Rahmentasche | Fahrrad | Mittel | Aus drei Rohrmaßen konstruiert (Dreieck, Rundungen, Steg) |
| 08 | Oberrohrtasche | Fahrrad | Einsteiger+ | Kleiner Einstieg in Reißverschluss und Steg |
| 09 | Hüfttasche | Taschen | Mittel | Feld aus gewebtem Stoff, Steckschnalle, Sling-tauglich |
| 10 | Messenger | Taschen | Fortgeschritten | Klappe mit Webstoff-Feld, 38-mm-Gurt, Steckschnallen |
| 11 | Weite Hose | Kleidung | Einsteiger+ | Sakhu-/Fischer-Stil oder locker, Tunnelbund, aus Hüfte/Taille/Höhe |
| 12 | Werkstattschürze | Werkstatt | Einsteiger | Kreuzträger, wählbare Werkzeugfächer |

## Starten

```bash
npm install
npm run dev        # Entwicklungsserver, http://localhost:5173
npm test           # Geometrie-, Druck- und Bedarfsrechner-Tests
npm run build      # erzeugt dist/ (statisch, zum Hochladen)
npm run zip        # erzeugt nahtwerk-dist.zip aus dist/
```

Voraussetzung: Node.js ≥ 20. Für den gerenderten Drucktest wird `pdftoppm` (Poppler) genutzt; fehlt es, wird dieser Test übersprungen.

## Aufbau

```
src/
  core/          Geometrie und Ausgabe – musterunabhängig
    geom.ts        Punkte, Kurven, Versatz, Schnittpunkte
    piece.ts       Schnittteil-Modell: Kanten mit Nahtzugabe, Bruch, Knipse, Markierungen
    pattern.ts     Typen: PatternDef, Draft, Step, SeamCheck …
    draw.ts        Zeichen-Primitive eines Teils (für SVG, PDF und Projektor)
    export.ts      Druckplan, Formate (A4, A3, Letter, A0, Plotterrollen), SVG 1:1
    pdf.ts         eigener PDF-Schreiber
    cutplan.ts     Zuschnitt-Legeplan je Material und Stoffbreite
    layout.ts      Packalgorithmus
    scene.ts       Szenen für Anleitungsbilder (SceneBuilder)
    illus.ts       Szenen-Renderer, einheitliche Bildsprache + Legende
  patterns/      Musterdateien (+ sizes.ts: Größentabelle, gear.ts: Taschen-Baukasten mit Steg/Reißverschluss)
  data/          Glossar, Fehler-Doktor, Techniken (Lernpfad)
  views/         Seiten: Start, Muster (Konfigurator, Schnitt, Zuschnitt, Anleitung, Montage),
                 Werkstatt-Modus, Projektor, Fehler-Doktor, Glossar, Lernpfad, Rechtliches
  store.ts       lokale Speicherung (localStorage)
tests/           Vitest: Geometrie, Nahtlängen, PDF-Maßstab (gerendert), Bedarfsrechner
scripts/         postbuild (Service Worker), zip, Screenshots
docs/            ANLEITUNGEN.md (automatisch erzeugte Textfassung), TESTBERICHT.md
public/          .htaccess, Manifest, Icons
```

## Ein neues Muster hinzufügen

1. Datei `src/patterns/meinmuster.ts` anlegen und ein `PatternDef` exportieren:
   - `params` + `defaults`: was der Nutzer einstellen kann (Maße in **mm**, Anzeige in cm).
   - `build(p)`: liefert `pieces` (Teile), `seams` (Nahtprüfungen), `steps` (Anleitung), `materials`, `tools`, `summary`, `notes`, `sizeLabel`.
   - `mockup(p, draft)`: SVG-String der Produktansicht.
   - optional `needs`: Bedarfsrechner (Eingaben → Parameter) und `onParam` (abhängige Werte).
2. Teile **im Uhrzeigersinn** definieren (y zeigt nach unten). Jede Kante bekommt `sa` (Nahtzugabe) – Bruchkanten `sa: 0, fold: true`. Für Rechtecke gibt es `rectEdges()`.
3. Jede Naht, die zusammengehört, als `SeamCheck` eintragen (`ease` = gewollte Mehrweite in mm).
4. Anleitungsschritte mit `SceneBuilder` illustrieren: `sc.piece(id, 'rs'|'ws', x, y)` platziert ein echtes Teil, `placed.edge(id)` liefert die Nählinie für `sc.stitch()`.
5. In `src/patterns/index.ts` registrieren und in `tests/variants.ts` ein paar Parameter-Kombinationen ergänzen.
6. `npm test` – die Tests prüfen automatisch Orientierung, Selbstüberschneidung, Nahtzugaben, alle Nahtlängen, Vollständigkeit der Schritte, Mockup und PDF.

Alles Weitere (Schnitt, PDF, Projektor, Legeplan, Animation, Lernpfad) funktioniert ohne zusätzlichen Code.

## Datenschutz

Keine Cookies, kein Tracking, keine externen Server. Alle Eingaben bleiben im `localStorage` des Browsers. Die optionale Sprachsteuerung im Werkstatt-Modus nutzt die Spracherkennung des Browsers und fragt vorher um Erlaubnis (Chrome/Edge senden Audio an den Hersteller).

## Lizenzen

Eigener Code und eigene Inhalte. Schriften: Archivo, Archivo Narrow, JetBrains Mono (SIL Open Font License, lokal eingebunden über @fontsource).
