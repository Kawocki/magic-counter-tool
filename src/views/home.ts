import { PATTERNS, TAGS } from '../patterns';
import { getParams, getDone, draftOf } from '../store';
import { makePlan } from '../core/export';
import { esc, levelBar, icon } from '../ui';
import { techById } from '../data/techniques';
import type { PatternDef } from '../core/pattern';
import { renderScene } from '../core/illus';

export function miniPlan(def: PatternDef): string {
  const d = draftOf(def, getParams(def));
  const plan = makePlan(def, d, 900, false);
  const f = (n: number) => Math.round(n);
  let s = '';
  for (const e of plan.entries) {
    for (const p of e.prims) if (p.t === 'path' && (p.role === 'cut' || p.role === 'net' || p.role === 'grain' || p.role === 'fold')) {
      s += `<path d="${p.pts.map((q, i) => (i ? 'L' : 'M') + f(q.x + e.dx) + ' ' + f(q.y + e.dy)).join('')}${p.closed ? 'Z' : ''}" class="r-${p.role}"/>`;
    }
  }
  return `<svg viewBox="-20 -20 ${f(plan.w + 40)} ${f(plan.h + 40)}" class="mini" aria-hidden="true">${s}</svg>`;
}

export function renderHome(root: HTMLElement) {
  const seen = new Set<string>();
  const cards = PATTERNS.map((def) => {
    const d = draftOf(def, getParams(def));
    const done = getDone(def.id).length;
    const pct = Math.round((done / d.steps.length) * 100);
    const fresh = def.techniques.filter((t) => !seen.has(t));
    fresh.forEach((t) => seen.add(t));
    return `
    <a class="card" href="#/muster/${def.id}" data-tags="${(TAGS[def.id] ?? []).join(' ')}" data-lvl="${def.level}">
      <div class="card-head"><span class="nr">${def.nr}</span><span class="cat">${def.category}</span>${levelBar(def.level)}</div>
      <div class="card-fig">${miniPlan(def)}</div>
      <h3>${esc(def.title)}</h3>
      <p>${esc(def.subtitle)}</p>
      <dl class="specs"><div><dt>Niveau</dt><dd>${def.levelLabel}</dd></div><div><dt>Zeit</dt><dd>${def.hours}</dd></div><div><dt>Schritte</dt><dd>${d.steps.length}</dd></div></dl>
      <p class="newtech"><b>${fresh.length} neue Techniken</b>${fresh.slice(0, 4).map((t) => `<span>${esc(techById(t)?.name ?? t)}</span>`).join('')}${fresh.length > 4 ? `<span>+${fresh.length - 4}</span>` : ''}</p>
      ${done ? `<div class="progress" aria-label="${pct} % erledigt"><i style="width:${pct}%"></i></div>` : ''}
      <span class="go">${done ? 'Weiter nähen' : 'Öffnen'} ${icon.arrowR}</span>
    </a>`;
  }).join('');

  const roll = PATTERNS[0];
  const heroDraft = draftOf(roll, getParams(roll));
  const heroStep = heroDraft.steps.find((x) => x.id === 'channels') ?? heroDraft.steps[0];
  const heroFig = renderScene(heroStep.scene, heroDraft.pieces, { title: heroStep.title });
  const toolsN = (JSON.parse(String(getParams(roll).tools)) as unknown[]).length;
  const stepsN = heroDraft.steps.length;
  const seamsN = PATTERNS.reduce((n, d) => n + draftOf(d, getParams(d)).seams.length, 0);
  root.innerHTML = `
  <section class="hero">
    <div class="wrap hero-in">
      <p class="eyebrow">Werkstatt für Kleidung & Ausrüstung · ${PATTERNS.length} Muster</p>
      <h1>Kauf's nicht.<br>Näh's dir.<br><span>Auf den Millimeter.</span></h1>
      <p class="lead">Rucksack, Rahmentasche, Hemdjacke, weite Hose – gebaut nach deinen Maßen und für das, was du wirklich trägst. Jeder Schnitt wird für dich konstruiert, jedes Anleitungsbild zeigt genau deine Teile. Drucken, beamen oder am Tablet neben der Maschine.</p>
      <div class="hero-cta"><a class="btn big" href="#/muster/werkzeugrolle">Maschine an. Los geht's ${icon.arrowR}</a><a class="btn ghost big" href="#muster">Alle Muster</a></div>
      <ul class="facts">
        <li><b>${toolsN} → 1 → ${stepsN}</b>Werkzeuge → ein Schnitt → Schritte (Projekt 01)</li>
        <li><b>1:1</b>A4, A3, Letter, A0, Plotterrolle, SVG – oder per Beamer direkt auf den Stoff</li>
        <li><b>${seamsN}</b>Nahtlängen, bei jeder Änderung nachgemessen</li>
      </ul>
      <figure class="hero-fig">${heroFig}<figcaption>Schritt „Fächer abnähen“ der Werkzeugrolle – gezeichnet aus dem aktuellen Schnitt (${esc(heroDraft.sizeLabel)}). Ändere die Werkzeuge, und dieses Bild ändert sich mit.</figcaption></figure>
    </div>
  </section>
  <section class="wrap" aria-labelledby="h-muster">
    <div class="sec-head" id="muster"><h2 id="h-muster">Die Muster</h2><p>Kleidung, Taschen, Outdoor- und Fahrradausrüstung – jedes Projekt vollständig, vom Schnitt bis zum letzten Stich.</p></div>
    <div class="filter" role="group" aria-label="Muster filtern">
      <button data-f="all" aria-pressed="true">Alle ${PATTERNS.length}</button>${['Kleidung', 'Taschen', 'Outdoor', 'Fahrrad', 'Werkstatt'].map((t) => `<button data-f="${t}">${t}</button>`).join('')}<button data-f="lvl1">Für Einsteiger</button><button data-f="lvl3">Für Könner</button>
    </div>
    <div class="cards">${cards}</div>
  </section>
  <section class="wrap features" aria-labelledby="h-feat">
    <div class="sec-head"><h2 id="h-feat">Was hier anders ist</h2></div>
    <div class="feat-grid">
      <article><h3>Bilder aus deiner Geometrie</h3><p>Die Schritt-Illustrationen werden aus deinen Schnittteilen gezeichnet. Andere Größe, andere Fächer, anderer Laptop – andere Bilder.</p></article>
      <article><h3>„Was soll rein?“</h3><p>Werkzeug, Kulturbeutel-Inhalt, Laptop oder Flasche eintragen. Nahtwerk rechnet die Maße und passt den Schnitt an.</p></article>
      <article><h3>Vom Flachen zum Produkt</h3><p>Eine Montage-Animation zeigt, wie aus den Teilen Schritt für Schritt das fertige Stück wird – berechnet, nicht gefilmt.</p></article>
      <article><h3>Nahtpartner-Prüfung</h3><p>Tipp eine Kante an und sieh ihr Gegenstück samt Längenvergleich. Jede Naht wird bei jeder Änderung automatisch nachgemessen.</p></article>
      <article><h3>Projektor & Werkstatt</h3><p>Schnitt per Beamer 1:1 auf den Stoff, kalibriert im Browser. Werkstatt-Modus mit großen Tasten, Sprachbefehlen und wachem Bildschirm.</p></article>
      <article><h3>Fehler-Doktor</h3><p>Naht wellt sich? Reißverschluss schief? Problem wählen, Ursache und Lösung lesen – verlinkt mit den passenden Schritten.</p></article>
    </div>
  </section>
  <section class="wrap"><div class="punch"><div><h2>Erstes Projekt? 2 Stunden.</h2><p>Die Werkzeugrolle: nur gerade Nähte, sofort benutzbar – und danach willst du mehr.</p></div><a class="btn big" href="#/muster/werkzeugrolle">Jetzt anfangen ${icon.arrowR}</a></div></section>
  <section class="wrap honest">
    <h2>Ehrlich gesagt</h2>
    <p>Alle Schnitte sind konstruiert und automatisch geprüft (Nahtlängen, Nahtzugaben, Druckmaßstab). Am echten Stoff genäht wurden sie von uns <strong>nicht</strong>. Bei Kleidung gilt deshalb: erst ein Probeteil aus günstigem Stoff, dann der gute Stoff.</p>
  </section>`;
  root.querySelector('.filter')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    root.querySelectorAll('.filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.f!;
    root.querySelectorAll<HTMLElement>('.cards .card').forEach((c) => {
      c.hidden = !(f === 'all' || (c.dataset.tags ?? '').split(' ').includes(f) || (f === 'lvl1' && c.dataset.lvl === '1') || (f === 'lvl3' && c.dataset.lvl === '3'));
    });
  });
}
