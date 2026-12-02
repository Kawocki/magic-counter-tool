// Anleitung: Schritt-Karten (geteilt mit Werkstatt-Modus).
import type { Draft, Step, PatternDef } from '../core/pattern';
import { renderScene, usedFaces, legendHtml } from '../core/illus';
import { esc, rich, icon, $, $$ } from '../ui';
import { getDone, setDone, getCurrent, setCurrent } from '../store';
import { DOCTOR } from '../data/doctor';
import { techById } from '../data/techniques';

export function stepCard(def: PatternDef, d: Draft, st: Step, i: number, done: boolean, big = false): string {
  const faces = usedFaces(st.scene, d.pieces);
  const hasTop = st.scene.items.some((x) => x.kind === 'stitch' && x.top);
  const hasFold = st.scene.items.some((x) => x.kind === 'line' && x.style === 'fold') || st.scene.items.some((x) => x.kind === 'piece' && d.pieces.find((p) => p.id === x.piece)?.edges.some((e) => e.fold));
  const doc = (st.doctor ?? []).map((id) => DOCTOR.find((x) => x.id === id)).filter(Boolean);
  return `
  <article class="step${done ? ' is-done' : ''}${big ? ' big' : ''}" id="step-${st.id}" data-i="${i}">
    <header class="step-h">
      <span class="step-n">${String(i + 1).padStart(2, '0')}<small>/${d.steps.length}</small></span>
      <h3>${esc(st.title)}</h3>
      <button class="tick" data-tick="${st.id}" aria-pressed="${done}" aria-label="Schritt ${i + 1} als erledigt markieren">${icon.check}<span>${done ? 'Erledigt' : 'Erledigt?'}</span></button>
    </header>
    <div class="step-body">
      <figure class="step-fig">
        ${renderScene(st.scene, d.pieces, { title: `Abbildung zu Schritt ${i + 1}: ${st.title}` })}
        <figcaption>${legendHtml(faces, { top: hasTop, fold: hasFold })}<span class="geo-note">Gezeichnet aus deinem Schnitt: ${esc(d.sizeLabel)}</span></figcaption>
      </figure>
      <div class="step-text">
        <p class="goal"><b>Ziel</b>${rich(st.goal)}</p>
        <p class="action"><b>Handlung</b>${rich(st.action)}</p>
        <dl class="params">
          ${st.stitch ? `<div><dt>Stich</dt><dd>${esc(st.stitch)}</dd></div>` : ''}
          ${st.sa ? `<div><dt>Nahtzugabe</dt><dd>${esc(st.sa)}</dd></div>` : ''}
        </dl>
        <p class="ok"><b>So sieht es richtig aus</b>${rich(st.check)}</p>
        <div class="err"><b>Typischer Fehler</b><p>${rich(st.mistake.problem)}</p><p><strong>So vermeidest du ihn:</strong> ${rich(st.mistake.avoid)}</p></div>
        ${doc.length ? `<p class="doc-links">Fehler-Doktor: ${doc.map((x) => `<a href="#/doktor/${x!.id}">${esc(x!.problem)}</a>`).join(' · ')}</p>` : ''}
        ${st.tech?.length ? `<p class="tech-tags">${st.tech.map((t) => `<span>${esc(techById(t)?.name ?? t)}</span>`).join('')}</p>` : ''}
      </div>
    </div>
  </article>`;
}

export function renderGuide(el: HTMLElement, def: PatternDef, d: Draft) {
  let done = new Set(getDone(def.id));
  let cur = Math.min(getCurrent(def.id), d.steps.length - 1);
  let all = false;
  const draw = () => {
    const n = d.steps.length;
    const pct = Math.round((done.size / n) * 100);
    const chips = d.steps.map((s, i) => `<button class="chip${i === cur && !all ? ' cur' : ''}${done.has(s.id) ? ' done' : ''}" data-go="${i}" aria-label="Schritt ${i + 1}: ${esc(s.title)}${done.has(s.id) ? ' (erledigt)' : ''}">${i + 1}</button>`).join('');
    el.innerHTML = `
      <div class="guide-bar">
        <div class="progress big" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${pct}%"></i></div>
        <p class="muted">${done.size} von ${n} Schritten erledigt · Fortschritt wird nur auf diesem Gerät gespeichert.</p>
        <div class="chips" role="group" aria-label="Schritte">${chips}</div>
        <div class="row">
          <button class="btn ghost sm" data-all>${all ? 'Einzelschritt-Ansicht' : 'Alle Schritte untereinander'}</button>
          <a class="btn sm" href="#/werkstatt/${def.id}">${icon.wrench} Werkstatt-Modus</a>
          ${done.size ? '<button class="btn ghost sm" data-reset>Fortschritt zurücksetzen</button>' : ''}
        </div>
      </div>
      ${d.prep?.length ? `<details class="prep" ${done.size ? '' : 'open'}><summary>Bevor du anfängst – ${d.prep.length} Grundregeln für alle Schritte</summary><ul>${d.prep.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></details>` : ''}
      <div class="steps">${all ? d.steps.map((s, i) => stepCard(def, d, s, i, done.has(s.id))).join('') : stepCard(def, d, d.steps[cur], cur, done.has(d.steps[cur].id))}</div>
      ${all ? '' : `<nav class="pager" aria-label="Schritt-Navigation">
        <button class="btn ghost" data-prev ${cur === 0 ? 'disabled' : ''}>${icon.arrowL} Zurück</button>
        <button class="btn" data-next ${cur === n - 1 ? 'disabled' : ''}>Weiter ${icon.arrowR}</button>
      </nav>`}`;
  };
  const save = () => setDone(def.id, [...done]);
  el.onclick = (e) => {
    const t = (e.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.dataset.tick) { const id = t.dataset.tick; if (done.has(id)) done.delete(id); else { done.add(id); if (!all && cur < d.steps.length - 1) cur++; } save(); setCurrent(def.id, cur); draw(); if (!all) $('.steps', el).scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (t.dataset.go != null) { cur = +t.dataset.go; all = false; setCurrent(def.id, cur); draw(); return; }
    if (t.hasAttribute('data-all')) { all = !all; draw(); if (all) $('#step-' + d.steps[cur].id, el)?.scrollIntoView({ block: 'start' }); return; }
    if (t.hasAttribute('data-prev')) { cur = Math.max(0, cur - 1); setCurrent(def.id, cur); draw(); return; }
    if (t.hasAttribute('data-next')) { cur = Math.min(d.steps.length - 1, cur + 1); setCurrent(def.id, cur); draw(); return; }
    if (t.hasAttribute('data-reset')) { if (confirm('Fortschritt für dieses Muster löschen?')) { done = new Set(); save(); draw(); } }
  };
  draw();
  void $$;
}
