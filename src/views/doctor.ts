import { DOCTOR } from '../data/doctor';
import { PATTERNS } from '../patterns';
import { getParams, draftOf } from '../store';
import { esc, rich, $ } from '../ui';

export function renderDoctor(root: HTMLElement, sel?: string) {
  const areas = [...new Set(DOCTOR.map((d) => d.area))];
  root.innerHTML = `
  <section class="wrap page">
    <p class="eyebrow">Diagnose statt Frust</p>
    <h1>Fehler-Doktor</h1>
    <p class="lead">Wähle, was du siehst. Du bekommst die häufigsten Ursachen – sortiert nach Wahrscheinlichkeit – und was du jetzt tun kannst.</p>
    <label class="field search"><span>Problem suchen</span><input id="doc-q" type="search" placeholder="z. B. Reißverschluss, wellt, Faden"></label>
    <div class="doc-grid">
      <nav class="doc-list" aria-label="Probleme">${areas.map((a) => `<h2>${esc(a)}</h2><ul>${DOCTOR.filter((d) => d.area === a).map((d) => `<li><a href="#/doktor/${d.id}" data-id="${d.id}" ${d.id === sel ? 'aria-current="true"' : ''}>${esc(d.problem)}</a></li>`).join('')}</ul>`).join('')}</nav>
      <div id="doc-detail" class="doc-detail" aria-live="polite"></div>
    </div>
  </section>`;
  const show = (id?: string) => {
    const d = DOCTOR.find((x) => x.id === id);
    const el = $('#doc-detail', root);
    if (!d) { el.innerHTML = `<div class="panel"><p class="muted">Wähle links ein Problem.</p></div>`; return; }
    const used: string[] = [];
    for (const def of PATTERNS) {
      const dr = draftOf(def, getParams(def));
      dr.steps.forEach((s, i) => { if (s.doctor?.includes(d.id)) used.push(`<a href="#/muster/${def.id}/anleitung" data-step="${def.id}:${i}">${def.nr} ${esc(def.title)} – Schritt ${i + 1}: ${esc(s.title)}</a>`); });
    }
    el.innerHTML = `<article class="panel diag">
      <p class="eyebrow">${esc(d.area)}</p><h2>${esc(d.problem)}</h2><p class="muted">${esc(d.look)}</p>
      <ol class="causes">${d.causes.map((c) => `<li><h3>${rich(c.cause)}</h3><p><b>Lösung:</b> ${rich(c.fix)}</p></li>`).join('')}</ol>
      <p class="prevent"><b>Vorbeugen:</b> ${rich(d.prevent)}</p>
      ${used.length ? `<h3>Betrifft diese Schritte</h3><ul>${used.map((u) => `<li>${u}</li>`).join('')}</ul>` : ''}
    </article>`;
  };
  show(sel);
  root.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a[data-step]') as HTMLAnchorElement | null;
    if (a) { const [pid, i] = a.dataset.step!.split(':'); localStorage.setItem('nahtwerk.cur.' + pid, i); }
  });
  $<HTMLInputElement>('#doc-q', root).oninput = (e) => {
    const q = (e.target as HTMLInputElement).value.toLowerCase();
    root.querySelectorAll<HTMLAnchorElement>('.doc-list a').forEach((a) => {
      const d = DOCTOR.find((x) => x.id === a.dataset.id)!;
      const hit = !q || (d.problem + d.look + d.causes.map((c) => c.cause + c.fix).join(' ')).toLowerCase().includes(q);
      (a.parentElement as HTMLElement).hidden = !hit;
    });
  };
}
