import { GLOSSARY, termSlug } from '../data/glossary';
import { esc, $ } from '../ui';

export function renderGlossary(root: HTMLElement, sel?: string) {
  const sorted = GLOSSARY.slice().sort((a, b) => a.term.localeCompare(b.term, 'de'));
  root.innerHTML = `
  <section class="wrap page">
    <p class="eyebrow">Werkstattsprache</p>
    <h1>Glossar</h1>
    <p class="lead">Jeder Fachbegriff in den Anleitungen ist hierher verlinkt. Kurz, praktisch, ohne Umwege.</p>
    <label class="field search"><span>Begriff suchen</span><input id="gl-q" type="search" placeholder="z. B. Knips"></label>
    <dl class="gloss">${sorted.map((t) => `<div id="g-${termSlug(t)}" class="${termSlug(t) === sel ? 'hl' : ''}"><dt>${esc(t.term)}${t.aliases?.length ? `<small>${esc(t.aliases.join(', '))}</small>` : ''}</dt><dd>${esc(t.def)}${t.tip ? `<p class="tip"><b>Tipp:</b> ${esc(t.tip)}</p>` : ''}</dd></div>`).join('')}</dl>
  </section>`;
  if (sel) setTimeout(() => document.getElementById('g-' + sel)?.scrollIntoView({ block: 'center' }), 30);
  $<HTMLInputElement>('#gl-q', root).oninput = (e) => {
    const q = (e.target as HTMLInputElement).value.toLowerCase();
    root.querySelectorAll<HTMLElement>('.gloss > div').forEach((d) => { d.hidden = !!q && !d.textContent!.toLowerCase().includes(q); });
  };
}
