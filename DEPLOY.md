# DEPLOY – Nahtwerk auf eigenen Webspace hochladen

Nahtwerk ist eine rein statische Website. Auf dem Server wird **kein** Node.js, PHP oder eine Datenbank gebraucht – nur ein normaler Webserver (Apache auf Shared Hosting genügt).

## 1. Bauen

```bash
npm install          # einmalig
npm test             # optional: alles grün?
npm run build        # erzeugt den Ordner dist/
npm run zip          # optional: nahtwerk-dist.zip zum Archivieren/Übertragen
```

Die fertige ZIP-Datei aus dieser Lieferung (`nahtwerk-dist.zip`) enthält genau den Inhalt von `dist/`.

## 2. Was wohin hochgeladen wird

Lade den **Inhalt** von `dist/` (nicht den Ordner selbst) per FTP/SFTP in das Zielverzeichnis:

```
dist/
  index.html            → /naehen/index.html
  .htaccess             → /naehen/.htaccess   (versteckte Datei! im FTP-Programm „versteckte Dateien anzeigen“)
  sw.js                 → Service Worker (Offline-Fähigkeit)
  manifest.webmanifest, icon.svg, icon-192.png, icon-512.png
  assets/               → JS, CSS, Schriften (Dateinamen mit Hash)
```

Beispiel: Soll die Seite unter `https://meinedomain.de/naehen/` laufen, kommt alles nach `/naehen/` auf dem Webspace.

## 3. Unterordner / Basis-URL

Standardmäßig sind alle Pfade **relativ** (`base: './'`). Die Seite funktioniert damit ohne Änderung in jedem Ordner – Hauptdomain, `/naehen/` oder `/projekte/naehen/`. Es gibt keine Rewrite-Regel, weil die Seite Hash-Routing nutzt (Adressen wie `…/naehen/#/muster/overshirt`).

Falls du trotzdem eine feste Basis brauchst (z. B. für einen Proxy):

```bash
BASE_URL=/naehen/ npm run build
```

## 4. .htaccess

Die mitgelieferte `.htaccess`:
- leitet auf **HTTPS** um (auskommentieren, falls dein Hoster das schon macht oder kein Zertifikat vorhanden ist – sonst Umleitungsschleife),
- setzt **Caching** (Assets 1 Jahr, `index.html` und `sw.js` immer frisch),
- aktiviert **Kompression**, wenn `mod_deflate` verfügbar ist,
- setzt Sicherheits-Header inkl. Content-Security-Policy (nur eigene Quellen).

Alle Blöcke stehen in `<IfModule>` – fehlt ein Modul beim Hoster, wird der Block ignoriert statt einen Fehler 500 zu erzeugen.

## 5. Updates einspielen

1. `npm run build`
2. Neuen Inhalt von `dist/` hochladen und **alte Dateien in `assets/` löschen** (die neuen haben andere Hash-Namen; alte stören nicht, belegen aber Platz).
3. `index.html` und `sw.js` immer mit hochladen. Der Service Worker erkennt die neue Version am geänderten Hash und tauscht den Offline-Speicher beim nächsten Besuch aus. Nutzer sehen das Update spätestens beim zweiten Aufruf.

## 6. Vor der Veröffentlichung

- **Impressum und Datenschutz** ausfüllen: `src/views/legal.ts` (Platzhalter in eckigen Klammern), dann neu bauen.
- Hoster-Angaben (Server-Logs) in der Datenschutzerklärung ergänzen.
- Optional Domain/Name prüfen.

## 7. Prüfen nach dem Upload

- Seite öffnen, ein Muster wählen, PDF herunterladen, 10-cm-Quadrat nachmessen.
- In den Entwicklertools (F12 → Netzwerk) prüfen: alle Anfragen gehen nur an deine Domain.
- Offline-Test: Seite einmal laden, WLAN aus, neu laden – sie läuft weiter.
