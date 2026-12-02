import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/800.css';
import '@fontsource/archivo-narrow/500.css';
import '@fontsource/archivo-narrow/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles/main.css';

import { renderHome } from './views/home';
import { renderPattern } from './views/pattern';
import { renderWorkshop } from './views/workshop';
import { renderProjector } from './views/projector';
import { renderDoctor } from './views/doctor';
import { renderGlossary } from './views/glossary';
import { renderPath } from './views/path';
import { renderLegal } from './views/legal';
import { byId } from './patterns';
import { $ } from './ui';

export type Cleanup = (() => void) | void;
let cleanup: Cleanup;

function header() {
  $('#top').innerHTML = `
    <div class="wrap top-in">
      <a class="brand" href="#/" aria-label="Nahtwerk – Startseite">
        <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 30L30 8" stroke="currentColor" stroke-width="3"/><path d="M8 20h4M16 20h4M24 20h4M32 20h0" stroke="var(--signal)" stroke-width="3"/><circle cx="30" cy="8" r="3" fill="currentColor"/></svg>
        <span>NAHTWERK</span>
      </a>
      <nav class="nav" aria-label="Hauptnavigation">
        <a href="#/" data-nav="home">Muster</a>
        <a href="#/lernpfad" data-nav="lernpfad">Lernpfad</a>
        <a href="#/doktor" data-nav="doktor"><span class="l">Fehler-Doktor</span><span class="s">Doktor</span></a>
        <a href="#/glossar" data-nav="glossar">Glossar</a>
      </nav>
    </div>`;
  $('#foot').innerHTML = `
    <div class="wrap foot-in">
      <div><strong>NAHTWERK</strong> · Werkstatt für Kleidung & Ausrüstung</div>
      <div class="muted">Alle Eingaben bleiben auf deinem Gerät. Keine Cookies, kein Tracking, keine externen Server.</div>
      <nav aria-label="Rechtliches"><a href="#/impressum">Impressum</a> · <a href="#/datenschutz">Datenschutz</a></nav>
    </div>`;
}

function route() {
  if (typeof cleanup === 'function') cleanup();
  cleanup = undefined;
  const hash = location.hash.replace(/^#\/?/, '');
  const [a, b, c] = hash.split('/').map(decodeURIComponent);
  const main = $('#main');
  document.body.className = '';
  const nav = a || 'home';
  document.querySelectorAll('[data-nav]').forEach((el) => el.toggleAttribute('aria-current', (el as HTMLElement).dataset.nav === (a === 'muster' ? 'home' : nav)));
  let title = 'Nahtwerk';
  if (!a) { cleanup = renderHome(main); }
  else if (a === 'muster' && byId(b)) { const def = byId(b)!; cleanup = renderPattern(main, def, c || 'konfigurator'); title = `${def.title} – Nahtwerk`; }
  else if (a === 'werkstatt' && byId(b)) { cleanup = renderWorkshop(main, byId(b)!); title = 'Werkstatt-Modus – Nahtwerk'; }
  else if (a === 'projektor' && byId(b)) { cleanup = renderProjector(main, byId(b)!); title = 'Projektor – Nahtwerk'; }
  else if (a === 'doktor') { cleanup = renderDoctor(main, b); title = 'Fehler-Doktor – Nahtwerk'; }
  else if (a === 'glossar') { cleanup = renderGlossary(main, b); title = 'Glossar – Nahtwerk'; }
  else if (a === 'lernpfad') { cleanup = renderPath(main); title = 'Lernpfad – Nahtwerk'; }
  else if (a === 'impressum' || a === 'datenschutz') { cleanup = renderLegal(main, a); title = (a === 'impressum' ? 'Impressum' : 'Datenschutz') + ' – Nahtwerk'; }
  else { main.innerHTML = `<section class="wrap page"><h1>Seite nicht gefunden</h1><p><a href="#/">Zur Startseite</a></p></section>`; }
  document.title = title;
  if (!(a === 'muster' && c && sessionStorage.getItem('nw.keepScroll') === '1')) window.scrollTo(0, 0);
  sessionStorage.removeItem('nw.keepScroll');
}

export function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

header();
window.addEventListener('hashchange', route);
route();

// Offline-Fähigkeit (Service Worker wird beim Build erzeugt)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* z. B. file:// */ }); });
}
