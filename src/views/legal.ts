import { clearAll } from '../store';
import { toast } from '../main';

export function renderLegal(root: HTMLElement, which: 'impressum' | 'datenschutz') {
  if (which === 'impressum') {
    root.innerHTML = `<section class="wrap page legal">
      <h1>Impressum</h1>
      <p class="warn"><b>Platzhalter:</b> Vor der Veröffentlichung mit den echten Angaben füllen (§ 5 DDG). Die Inhalte unten sind Beispieltext.</p>
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>[Vorname Nachname]<br>[Straße Hausnummer]<br>[PLZ Ort]</p>
      <h2>Kontakt</h2><p>E-Mail: [adresse@example.de]</p>
      <h2>Verantwortlich für den Inhalt</h2><p>[Vorname Nachname, Anschrift wie oben]</p>
      <h2>Hinweis zu den Schnittmustern</h2><p>Die Schnitte sind rechnerisch konstruiert und automatisch geprüft, aber nicht an realem Stoff erprobt. Nähe bei Kleidung zuerst ein Probeteil. Nutzung auf eigene Verantwortung.</p>
    </section>`;
    return;
  }
  root.innerHTML = `<section class="wrap page legal">
    <h1>Datenschutz</h1>
    <p class="warn"><b>Platzhalter:</b> Vor der Veröffentlichung prüfen und um die Angaben zum Verantwortlichen und zum Hoster ergänzen.</p>
    <h2>Kurz gesagt</h2>
    <p>Diese Website lädt keine Inhalte von fremden Servern (keine externen Schriften, kein CDN, keine Analyse, keine Cookies). Alles, was du eingibst – Körpermaße, Taschen-Inhalte, Fortschritt, Projektor-Kalibrierung – speichert dein Browser lokal (localStorage). Es wird nicht übertragen.</p>
    <h2>Server-Logdateien</h2>
    <p>Beim Aufruf der Seite verarbeitet der Webhoster technisch notwendige Daten (z. B. IP-Adresse, Zeitpunkt, abgerufene Datei) in Server-Logs. [Angaben zum Hoster, Speicherdauer und Rechtsgrundlage Art. 6 Abs. 1 lit. f DSGVO ergänzen.]</p>
    <h2>Sprachsteuerung (optional)</h2>
    <p>Im Werkstatt-Modus kannst du freiwillig die Spracherkennung deines Browsers einschalten. Dabei überträgt der Browser (z. B. Chrome, Edge) die Aufnahme an Server seines Herstellers. Nahtwerk erhält davon nur den erkannten Befehl im Browser. Ohne Einschalten passiert nichts.</p>
    <h2>Deine Daten löschen</h2>
    <p>Du kannst alle lokal gespeicherten Daten jederzeit löschen:</p>
    <button class="btn" id="wipe">Alle meine Daten auf diesem Gerät löschen</button>
  </section>`;
  root.querySelector('#wipe')!.addEventListener('click', () => { if (confirm('Wirklich alle Maße, Einstellungen und Fortschritte löschen?')) { clearAll(); toast('Alle lokalen Daten gelöscht.'); } });
}
