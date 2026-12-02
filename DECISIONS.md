# DECISIONS – Entscheidungen und Annahmen

Kurz dokumentiert, damit spätere Änderungen nachvollziehbar sind. **A** = Annahme, die vor echtem Einsatz geprüft werden sollte.

## Projekt
- **Altes Repo-Projekt entfernt.** „Lösche die Repo“ wurde als „Inhalt löschen“ umgesetzt. Das GitHub-Repository selbst bleibt bestehen (unumkehrbar, und es wird für die Sicherung gebraucht). Die alte Version liegt in der Git-Historie.
- **Name „Nahtwerk“**: eigener Arbeitstitel, kurz, deutsch, werkstattnah. **A:** Marken-/Namensrecht nicht geprüft.

## Technik
- **Vite + TypeScript, ohne UI-Framework.** Kleines Bundle (~50 kB gzip JS), keine Laufzeitabhängigkeiten, nichts von fremden Servern.
- **Hash-Routing (`#/…`)** statt History-API: funktioniert in jedem Unterordner ohne Rewrite-Regeln. Die `.htaccess` braucht deshalb keinen Fallback auf `index.html`.
- **`base: './'`** in Vite: alle Pfade relativ, Upload in beliebigen Ordner.
- **Eigener PDF-Schreiber** (~150 Zeilen) statt jsPDF: volle Kontrolle über Maßstab, keine Abhängigkeit. Schriften: PDF-Standardschrift Helvetica (WinAnsi) – Umlaute funktionieren, nichts wird eingebettet.
- **Schriften lokal** über `@fontsource` (Archivo, Archivo Narrow, JetBrains Mono, SIL OFL).
- **Offline:** Service Worker wird nach dem Build mit allen Dateien erzeugt (`scripts/postbuild.mjs`), versioniert über einen Inhalts-Hash.
- **Speicherung nur lokal** (`localStorage`). Körpermaße werden einmal gespeichert und von allen Kleidungsmustern genutzt (keine doppelte Datenpflege).

## Datenmodell (eine Quelle der Wahrheit)
- Jedes Muster ist **eine Datei** in `src/patterns/` mit `build(params) → Draft`. Daraus entstehen Schnitt-SVG, PDF, Projektor, Legeplan, Materialliste, Anleitung, Montage-Animation und Nahtprüfung.
- Teile werden als **Nählinie (Netto)** mit Nahtzugabe je Kante definiert; die Schnittkante wird berechnet. So lassen sich Nahtlängen exakt vergleichen.
- Teile müssen **im Uhrzeigersinn** definiert sein (Test erzwingt das).
- **Nahtprüfungen** (`seams`) stehen im Muster und laufen sowohl in den Tests als auch live in der App.
- **Illustrationen** sind Szenen aus echten Teilen (`SceneBuilder`). Wo ein 3D-Zustand nicht flach darstellbar ist (Boxecke, gewendeter Beutel), werden Formen aus den echten Maßen berechnet und als Schema gezeichnet.

## Konstruktion
- **Nahtzugabe 10 mm** Standard, Säume 25–40 mm, Gurtband ohne Zugabe. Einheitlich, damit Anfänger nicht umdenken müssen.
- **Legeplan einlagig**, Bruchteile aufgeklappt, Fadenlauf immer parallel zur Webkante, keine Drehung. Einfacher und fehlerärmer für Anfänger; Stoffverbrauch dadurch eher etwas höher (bewusst).
- **Werkzeugrolle:** Fachbreite aus dem Querschnittsumfang (rund: π·Ø, flach: 2·(B+D)) + 14 mm Spiel; Mehrweite unten als Falte. Verschluss an der Kante, die nach dem Rollen außen liegt.
- **Kulturbeutel:** Boxecken direkt im Schnitt (Ausschnitt W/2 × W), Boden und Futter im Bruch → weniger Nähte. Spiralreißverschluss (überquerbar, kürzbar).
- **Overshirt:** kastige Form mit überschnittener Schulter (einfacheres Ärmeleinsetzen, flache Kugel), symmetrischer Ärmel (kann nicht verkehrt herum eingesetzt werden; Knipse trotzdem vorn/hinten unterschieden), Mehrweite Kugel 8 mm gesamt, Manschette ohne Schlitz (Umfang ≥ 26,5 cm, Hand passt durch), einteiliger Kragen mit Beleg + Schrägstreifen statt Kragensteg. Passe einlagig mit falscher Kappnaht statt „Burrito“-Methode (anfängerfreundlicher).
- **Rucksack:** Seitennähte in der Mitte der hinteren Bodenrundungen → Nähte liegen nicht im Trägerbereich; Laptopfach flach (Rückenteil ≥ Laptop + Dicke + 12 mm). Innennähte eingefasst statt Futter.

## Größentabelle (Bekleidung)
- Brust und Körperhöhe Gr. 44–50 aus Normalgrößen-Tabellen deutscher Händler (BAUR/OTTO, über Websuche); Rahmen DIN EN 13402-3. Die Norm selbst war nicht einsehbar.
- **A:** Werte ab Gr. 52 lineare Fortschreibung.
- **A:** Hals, Schulterbreite, Armlänge, Handgelenk über Proportionsformeln (`src/patterns/sizes.ts`). Die App empfiehlt, diese Maße selbst zu nehmen.
- **A:** Konstruktionsformeln (Armlochtiefe, Halsausschnitt, Schulterneigung 13°, Kragenhöhe) sind eigene, gängige Faustformeln, nicht aus einem bestimmten Lehrbuch übernommen.

## Innovation (Auswahl und Begründung)
Umgesetzt: Anleitung aus echter Geometrie, Bedarfsrechner, Montage-Animation, Nahtpartner-Prüfung, Projektor-Modus mit Kalibrierung, Werkstatt-Modus (Wake Lock, Sprache, Vorlesen), Fehler-Doktor, Lernpfad mit Werkstattpass, PWA/offline.
- **Sprachsteuerung nur nach Einwilligung**, weil Chrome/Edge das Audio an Herstellerserver senden (DSGVO). Ohne Einwilligung bleibt alles lokal.
- **Lernpfad sperrt nichts** („Mensch vor Maschine“): Reihenfolge ist Empfehlung, Fortschritt ein Stempelpass statt Punkte/Badges.

## Was bewusst nicht gemacht wurde
- Kein Benutzerkonto, kein Server, keine Bildgenerierung, kein 3D-Engine – hält das Projekt wartbar und datensparsam.
- Keine Hosen/Jacken mit komplexer Passform: lieber vier Muster tief als viele halb.

## Erweiterung (Runde 2)
- **Design „Werkbank“:** dunkler Grund, Zeichnungen als helle Blätter mit Signalorange-Schatten, Warnstreifen als Markenelement. Zeichnungsflächen bekommen lokal wieder dunkle Tinte (CSS-Variablen pro Blatt), damit Kontraste (WCAG AA) stimmen.
- **Tablet:** eigene Layoutstufe 700–1180 px (Konfigurator zweispaltig ab 900 px, Schritte einspaltig, größere Touch-Ziele bei grobem Zeiger). Das Screenshot-Skript prüft vier Breiten und meldet horizontalen Überlauf.
- **Formatwahl beim Download:** A4, A3, US-Letter, A0, Plotterrolle 91,4 cm und 61 cm, SVG 1:1; optional ohne Nahtzugabe und nur ausgewählte Teile. Rollenformat = eine Seite in Planhöhe.
- **„Sakhu-Hose“** wurde als weite Gummizug-Hose im Sakhu-/Fischer-Stil interpretiert (**A**). Eigene einfache Hosenkonstruktion; Hüfte = Brust + 1 cm und Taille ab Gr. 46 sind Annahmen.
- **Ethnotek als Inspiration:** übernommen wurde nur die Idee eines eingesetzten Felds aus gewebtem Stoff. Keine Formen, Namen oder Designs der Marke.
- **Taschen-Baukasten (gear.ts):** Seitenteil + umlaufender Steg + Reißverschlussblende als wiederverwendbare Konstruktion; Nahtlängen werden automatisch geprüft. Innennähte werden eingefasst statt gefüttert (robuster, weniger Teile).
- **Rahmentasche:** Dreieck aus drei Innenmaßen, ringsum 12 mm für Rohre/Schweißnähte abgezogen, Ecken R = 35 mm.
