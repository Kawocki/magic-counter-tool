// Lernpfad: Werkstattpass. Techniken gelten als geübt, sobald ein Schritt mit dieser Technik erledigt ist.
import { PATTERNS, PATH } from '../patterns';
import { TECHNIQUES } from '../data/techniques';
import { getParams, draftOf, getDone } from '../store';
import { esc, levelBar, icon } from '../ui';

export function techProgress() {
  const count = new Map<string, Set<string>>();
  for (const def of PATTERNS) {
    const d = draftOf(def, getParams(def));
    const done = new Set(getDone(def.id));
    for (const s of d.steps) if (done.has(s.id)) for (const t of s.tech ?? []) { const set = count.get(t) ?? new Set(); set.add(def.id); count.set(t, set); }
  }
  return count;
}

export function renderPath(root: HTMLElement) {
  const prog = techProgress();
  const seen = new Set<string>();
  let nextMarked = false;
  const ORDER = PATH();
  const stations = ORDER.map((def, i) => {
    const d = draftOf(def, getParams(def));
    const done = getDone(def.id).length;
    const pct = Math.round((done / d.steps.length) * 100);
    const fresh = def.techniques.filter((t) => !seen.has(t));
    def.techniques.forEach((t) => seen.add(t));
    const prev = ORDER[i - 1];
    const prevPct = prev ? getDone(prev.id).length / draftOf(prev, getParams(prev)).steps.length : 1;
    const state = pct === 100 ? 'fertig' : pct > 0 ? 'in Arbeit' : prevPct >= 0.8 ? 'bereit' : 'empfohlen nach ' + (prev?.nr ?? '');
    const isNext = pct === 0 && prevPct >= 0.8 && !nextMarked;
    if (isNext) nextMarked = true;
    return `<li class="station ${pct === 100 ? 'done' : pct > 0 ? 'active' : isNext ? 'next' : ''}">
      <div class="st-nr">${def.nr}</div>
      <div class="st-body">
        <h3><a href="#/muster/${def.id}">${esc(def.title)}</a> ${levelBar(def.level)}</h3>
        <p class="muted">${esc(def.levelLabel)} · ${def.hours} · Status: <b>${state}</b></p>
        ${pct ? `<div class="progress"><i style="width:${pct}%"></i></div>` : `<p class="small muted">0 von ${d.steps.length} Schritten erledigt</p>`}
        <p class="small">Neu in diesem Projekt: ${fresh.map((t) => esc(TECHNIQUES.find((x) => x.id === t)?.name ?? t)).join(' · ')}</p>
      </div></li>`;
  }).join('');
  const groups = [...new Set(TECHNIQUES.map((t) => t.group))];
  const total = TECHNIQUES.length, have = TECHNIQUES.filter((t) => prog.has(t.id)).length;
  root.innerHTML = `
  <section class="wrap page">
    <p class="eyebrow">Vom ersten Saum zum Rucksack</p>
    <h1>Lernpfad</h1>
    <p class="lead">Sortiert nach Schwierigkeit – jedes Projekt baut auf den vorigen auf. Nichts ist gesperrt – die Reihenfolge ist eine Empfehlung. Erledigte Schritte tragen die geübten Techniken in deinen Werkstattpass ein.</p>
    <ol class="stations">${stations}</ol>
    <h2 class="pass-h">Werkstattpass <span class="muted">${have} von ${total} Techniken geübt</span></h2>
    <div class="pass">${groups.map((g) => `<section><h3>${esc(g)}</h3><ul>${TECHNIQUES.filter((t) => t.group === g).map((t) => {
      const n = prog.get(t.id)?.size ?? 0;
      const lvl = n >= 2 ? 'sicher' : n === 1 ? 'geübt' : 'offen';
      const where = PATTERNS.filter((p) => p.techniques.includes(t.id)).map((p) => p.nr).join(', ');
      return `<li class="t-${lvl}"><span class="stamp">${n >= 1 ? icon.check : ''}</span><div><b>${esc(t.name)}</b><small>${esc(t.desc)} · in ${where || '–'}</small></div><em>${lvl}</em></li>`;
    }).join('')}</ul></section>`).join('')}</div>
  </section>`;
}
