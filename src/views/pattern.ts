import type { PatternDef, Params, ParamSpec, Draft, NeedField } from '../core/pattern';
import { getParams, setParams, resetParams, draftOf, getNeeds, setNeeds, getPref, setPref, getDone } from '../store';
import { esc, levelBar, icon, $, $$, cm, seamReport, download, rich } from '../ui';
import { makePlan, planSvg, buildPdf, FORMATS, formatPages, planSvgFile, printablePieces, ExportOpts } from '../core/export';
import { cutLayouts } from '../core/cutplan';
import { cutLabel, edgeLen, MATERIAL_LABEL } from '../core/piece';
import { FACE } from '../core/illus';
import { renderGuide } from './guide';
import { renderAssembly } from './assembly';
import { toast } from '../main';

const TABS = [
  { id: 'konfigurator', label: 'Konfigurator', short: 'Konfig.' },
  { id: 'schnitt', label: 'Schnitt & PDF', short: 'Schnitt' },
  { id: 'zuschnitt', label: 'Zuschnitt & Material', short: 'Zuschnitt' },
  { id: 'anleitung', label: 'Anleitung', short: 'Anleitung' },
  { id: 'montage', label: 'Montage-Animation', short: 'Montage' },
];

export function renderPattern(root: HTMLElement, def: PatternDef, tab: string) {
  let p = getParams(def);
  let d = draftOf(def, p);
  const seams = seamReport(d);
  const okCount = seams.filter((s) => s.ok).length;
  const done = getDone(def.id).length;
  root.innerHTML = `
  <section class="pat-head">
    <div class="wrap">
      <nav class="crumb" aria-label="Brotkrumen"><a href="#/">Muster</a> / <span>${def.nr}</span></nav>
      <div class="titleblock">
        <div class="tb-nr"><small>Muster</small>${def.nr}</div>
        <div class="tb-title"><small>${def.category}</small><h1>${esc(def.title)}</h1></div>
        <div><small>Niveau</small>${levelBar(def.level)} ${def.levelLabel}</div>
        <div><small>Zeit</small>${def.hours}</div>
        <div><small>Größe / Maße</small><span id="tb-size">${esc(d.sizeLabel)}</span></div>
        <div><small>Nahtprüfung</small><span id="tb-seams" class="${okCount === seams.length ? 'okc' : 'badc'}">${okCount}/${seams.length} ✓</span></div>
      </div>
      <p class="intro">${esc(def.intro)}</p>
    </div>
    <nav class="tabs wrap" aria-label="Bereiche">${TABS.map((t) => `<a href="#/muster/${def.id}/${t.id}" ${t.id === tab ? 'aria-current="page"' : ''}><span class="l">${t.label}</span><span class="s">${t.short}</span>${t.id === 'anleitung' && done ? `<em>${done}/${d.steps.length}</em>` : ''}</a>`).join('')}</nav>
  </section>
  <section class="wrap tab-body" id="tab"></section>`;
  $$('.tabs a', root).forEach((a) => a.addEventListener('click', () => sessionStorage.setItem('nw.keepScroll', '1')));
  $('.tabs a[aria-current]', root)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  const el = $('#tab', root);
  const refreshHead = () => {
    d = draftOf(def, p);
    const s = seamReport(d); const ok = s.filter((x) => x.ok).length;
    $('#tb-size').textContent = d.sizeLabel;
    const tb = $('#tb-seams'); tb.textContent = `${ok}/${s.length} ✓`; tb.className = ok === s.length ? 'okc' : 'badc';
  };
  switch (tab) {
    case 'schnitt': return renderCut(el, def, d);
    case 'zuschnitt': return renderLayout(el, def, d);
    case 'anleitung': return renderGuide(el, def, d);
    case 'montage': return renderAssembly(el, d);
    default: return renderConfig(el, def, () => p, (np) => { p = np; setParams(def, p); refreshHead(); });
  }
}

// ---------- Konfigurator ----------
function paramInput(s: ParamSpec, v: unknown): string {
  const id = 'p-' + s.key;
  const help = s.help ? `<small class="help">${esc(s.help)}</small>` : '';
  if (s.type === 'bool') return `<label class="sw-field"><input type="checkbox" id="${id}" data-k="${s.key}" ${v === true || v === 'true' ? 'checked' : ''}><span>${esc(s.label)}</span></label>${help}`;
  if (s.type === 'color') return `<fieldset class="swatches"><legend>${esc(s.label)}</legend>${(s.options ?? []).map((o) => `<label title="${esc(o.label)}"><input type="radio" name="${id}" data-k="${s.key}" value="${o.value}" ${o.value === v ? 'checked' : ''}><span class="swc" style="${o.swatch ? `background:${o.swatch}` : 'background:repeating-linear-gradient(45deg,#ddd 0 4px,#fff 4px 8px)'}"></span><span class="sr">${esc(o.label)}</span></label>`).join('')}<span class="sw-name" aria-hidden="true">${esc((s.options ?? []).find((o) => o.value === v)?.label ?? '')}</span></fieldset>`;
  if (s.type === 'select') return `<label class="field"><span>${esc(s.label)}</span><select id="${id}" data-k="${s.key}">${(s.options ?? []).map((o) => `<option value="${o.value}" ${o.value === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>${help}`;
  const unit = s.unit ?? 'cm';
  const k = unit === 'cm' ? 10 : 1;
  const val = Number(v) / k;
  return `<label class="field num"><span>${esc(s.label)}</span><span class="inp"><input type="number" inputmode="decimal" id="${id}" data-k="${s.key}" data-f="${k}" value="${Math.round(val * 10) / 10}" min="${(s.min ?? 0) / k}" max="${(s.max ?? 99999) / k}" step="${s.step ?? (unit === 'stk' ? 1 : 0.5)}"><em>${unit === 'stk' ? 'Stk.' : unit}</em></span></label>${help}`;
}

function needsEditor(f: NeedField, v: unknown): string {
  if (f.type === 'list') {
    const rows = (v as Record<string, unknown>[]) ?? [];
    const cols = f.columns ?? [];
    return `<div class="needs-list" data-need="${f.key}">
      <div class="nl-head">${cols.map((c) => `<span>${esc(c.label)}${c.unit ? ` <em>${c.unit}</em>` : ''}</span>`).join('')}<span></span></div>
      ${rows.map((r, i) => `<div class="nl-row">${cols.map((c) => `<label class="nl-cell"><small>${esc(c.label)}${c.unit ? ' ' + c.unit : ''}</small><input aria-label="${esc(c.label)} Zeile ${i + 1}" type="${c.type === 'number' ? 'number' : 'text'}" ${c.type === 'number' ? 'inputmode="decimal" min="0"' : ''} data-r="${i}" data-c="${c.key}" value="${esc(r[c.key] == null ? '' : String(r[c.key]))}"></label>`).join('')}<button class="x" data-del="${i}" aria-label="Zeile ${i + 1} entfernen">${icon.close}</button></div>`).join('')}
      <button class="btn ghost sm" data-add="${f.key}">+ Zeile</button></div>`;
  }
  if (f.type === 'select') return `<label class="field"><span>${esc(f.label)}</span><select data-need="${f.key}">${(f.options ?? []).map((o) => `<option value="${o.value}" ${o.value === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}`;
  return `<label class="field num"><span>${esc(f.label)}</span><span class="inp"><input type="number" inputmode="decimal" data-need="${f.key}" value="${esc(String(v ?? ''))}"><em>${f.unit ?? ''}</em></span></label>${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}`;
}

function renderConfig(el: HTMLElement, def: PatternDef, get: () => Params, set: (p: Params) => void) {
  const groups: [ParamSpec['group'], string][] = [['size', 'Größe'], ['body', 'Körpermaße'], ['dims', 'Maße'], ['variant', 'Varianten'], ['look', 'Aussehen']];
  let needs = getNeeds(def) as Record<string, unknown>;
  let explain: string[] = [];
  const drawControls = () => {
    const p = get();
    const needsHtml = def.needs ? `
      <section class="panel needs"><h2>Was soll rein?</h2><p class="muted">${esc(def.needs.intro)}</p>
        <div id="needs-fields">${def.needs.fields.map((f) => `<div class="nf"><h3 class="sr">${esc(f.label)}</h3>${needsEditor(f, needs[f.key])}</div>`).join('')}</div>
        <button class="btn" id="needs-apply">Maße berechnen und übernehmen ${icon.arrowR}</button>
        ${explain.length ? `<ul class="explain">${explain.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </section>` : '';
    const ctr = groups.map(([g, title]) => {
      const specs = def.params.filter((s) => s.group === g);
      if (!specs.length) return '';
      const extra = g === 'body' && def.sizeSource ? `<p class="source">Quelle/Annahmen: ${rich(def.sizeSource)}</p>` : '';
      return `<section class="panel"><h2>${title}</h2>${g === 'body' ? '<p class="muted small">Körpermaße gelten für alle Kleidungsmuster und bleiben auf diesem Gerät.</p>' : ''}<div class="fields">${specs.map((s) => paramInput(s, p[s.key])).join('')}</div>${extra}</section>`;
    }).join('');
    $('#cfg-left', el).innerHTML = needsHtml + ctr + `<button class="btn ghost sm" id="cfg-reset">Auf Standard zurücksetzen</button>`;
  };
  const drawRight = () => {
    const p = get();
    const d = draftOf(def, p);
    const sr = seamReport(d);
    $('#cfg-right', el).innerHTML = `
      <div class="mock">${def.mockup(p, d)}</div>
      <dl class="summary">${d.summary.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>
      ${d.notes.length ? `<ul class="notes">${d.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <details class="seamcheck"><summary>Nahtprüfung: ${sr.filter((s) => s.ok).length} von ${sr.length} Nähten passen ${sr.every((s) => s.ok) ? '✓' : '⚠'}</summary>
        <table><thead><tr><th>Naht</th><th>A</th><th>B</th><th>Soll-Diff.</th><th></th></tr></thead><tbody>
        ${sr.map((s) => `<tr><td>${esc(s.label)}</td><td>${cm(s.la)}</td><td>${cm(s.lb)}</td><td>${cm(s.ease ?? 0)}</td><td>${s.ok ? '✓' : '✗ ' + cm(s.diff)}</td></tr>`).join('')}
        </tbody></table><p class="muted small">Längen in cm, gemessen auf der Nählinie. Wird bei jeder Änderung neu berechnet.</p></details>
      <div class="row"><a class="btn" href="#/muster/${def.id}/schnitt">Zum Schnitt ${icon.arrowR}</a><a class="btn ghost" href="#/muster/${def.id}/anleitung">Zur Anleitung</a></div>`;
  };
  el.innerHTML = `<div class="cfg"><div id="cfg-left" class="cfg-left"></div><div id="cfg-right" class="cfg-right" aria-live="polite"></div></div>`;
  drawControls(); drawRight();

  let tmr = 0;
  const update = (k: string, v: unknown) => {
    let p = { ...get(), [k]: v as never };
    if (def.onParam) p = def.onParam(k, p);
    set(p);
    if (def.onParam) { const ae = document.activeElement?.id; drawControls(); if (ae) (document.getElementById(ae) as HTMLElement | null)?.focus(); }
    clearTimeout(tmr); tmr = window.setTimeout(drawRight, 60);
  };
  el.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.k) {
      const s = def.params.find((x) => x.key === t.dataset.k)!;
      if (s.type === 'bool') update(s.key, t.checked);
      else if (s.type === 'number') {
        let v = parseFloat(t.value.replace(',', '.')) * Number(t.dataset.f);
        if (!isFinite(v)) return;
        v = Math.max(s.min ?? -Infinity, Math.min(s.max ?? Infinity, v));
        update(s.key, v);
      } else update(s.key, t.value);
    }
    if (t.dataset.r != null || t.dataset.need) readNeeds();
  });
  const readNeeds = () => {
    if (!def.needs) return;
    for (const f of def.needs.fields) {
      if (f.type === 'list') {
        const rows: Record<string, unknown>[] = [];
        $$<HTMLInputElement>(`[data-need="${f.key}"] input`, el).forEach((inp) => {
          const r = +inp.dataset.r!; rows[r] = rows[r] ?? {};
          const col = f.columns!.find((c) => c.key === inp.dataset.c)!;
          rows[r][col.key] = col.type === 'number' ? (inp.value === '' ? undefined : parseFloat(inp.value)) : inp.value;
        });
        needs[f.key] = rows;
      } else {
        const inp = $<HTMLInputElement>(`[data-need="${f.key}"]`, el);
        needs[f.key] = f.type === 'number' ? parseFloat(inp.value) : inp.value;
      }
    }
    setNeeds(def, needs);
  };
  el.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.id === 'needs-apply') {
      readNeeds();
      const r = def.needs!.apply(needs, get());
      set(r.params); explain = r.explain; drawControls(); drawRight();
      toast('Maße übernommen – Schnitt, Anleitung und Material sind angepasst.');
    }
    if (t.dataset.add) { readNeeds(); (needs[t.dataset.add] as unknown[]).push({}); drawControls(); }
    if (t.dataset.del != null) { readNeeds(); const f = def.needs!.fields.find((x) => x.type === 'list')!; (needs[f.key] as unknown[]).splice(+t.dataset.del, 1); drawControls(); }
    if (t.id === 'cfg-reset') { if (confirm('Alle Einstellungen dieses Musters auf Standard setzen?')) { resetParams(def); needs = structuredClone(def.needs?.defaults ?? {}); setNeeds(def, needs); set({ ...def.defaults }); explain = []; drawControls(); drawRight(); } }
  });
}

// ---------- Schnitt ----------
function renderCut(el: HTMLElement, def: PatternDef, d: Draft) {
  let sa = getPref('sa', true);
  let zoom = 1;
  let sel: string | null = null;
  const plan = makePlan(def, d, 1150, false);
  let fmt = getPref<string>('fmt', 'a4');
  let dlSa = getPref('dlSa', true), dlOverview = true;
  let dlPieces = printablePieces(d).map((p) => p.id);
  const sr = seamReport(d);
  const partners = (id: string) => sr.filter((s) => s.a.some((r) => r.piece === id) || s.b.some((r) => r.piece === id));
  el.innerHTML = `
    <div class="toolbar">
      <label class="sw-field"><input type="checkbox" id="sa" ${sa ? 'checked' : ''}><span>Nahtzugabe anzeigen</span></label>
      <div class="zoom" role="group" aria-label="Zoom"><button class="btn ghost sm" data-z="-1" aria-label="Verkleinern">−</button><button class="btn ghost sm" data-z="0">Einpassen</button><button class="btn ghost sm" data-z="1" aria-label="Vergrößern">+</button></div>
      <a class="btn ghost sm" href="#/projektor/${def.id}">${icon.beam} Projektor</a>
      <a class="btn sm" href="#dl">${icon.pdf} Schnitt herunterladen</a>
    </div>
    <p class="muted small">Tipp ein Teil an: Du siehst Zuschnitt-Angaben und die Nahtpartner mit Längenvergleich. Linien: <b>durchgezogen</b> = Schnittkante, <b>gestrichelt</b> = Nählinie, <span class="blue">blau</span> = Markierungen.</p>
    <div class="cut-grid">
      <div class="planbox" id="planbox"><svg id="plan" viewBox="-15 -15 ${plan.w + 30} ${plan.h + 30}" role="img" aria-label="Alle Schnittteile">${planSvg(plan, { sa })}</svg></div>
      <aside class="pinfo" id="pinfo" aria-live="polite"><p class="muted">Kein Teil gewählt.</p><ul class="plist">${d.pieces.map((pc) => `<li><button data-pc="${pc.id}">${esc(pc.name)}</button> <span class="muted">${pc.notion ? esc(pc.notion.label) : esc(cutLabel(pc))}</span></li>`).join('')}</ul></aside>
    </div>
    <section class="dl" id="dl" aria-labelledby="dl-h">
      <h2 id="dl-h">Schnitt herunterladen</h2>
      <p class="muted">Wähle das Format, das zu deinem Drucker oder Copyshop passt. Alle Formate sind 1:1 mit 10-cm-Kontrollquadrat.</p>
      <div class="dl-grid" id="dl-fmts" role="radiogroup" aria-label="Format"></div>
      <div class="dl-opts">
        <label class="sw-field"><input type="checkbox" id="dl-sa" ${dlSa ? 'checked' : ''}><span>Mit Nahtzugabe (empfohlen)</span></label>
        <label class="sw-field"><input type="checkbox" id="dl-ov" checked><span>Übersichts- und Klebeanleitung (A4, A3, Letter)</span></label>
        <details><summary>Nur bestimmte Teile drucken</summary><div class="dl-pieces">${printablePieces(d).map((pc) => `<label class="sw-field"><input type="checkbox" data-dlp="${pc.id}" checked><span>${esc(pc.name)}</span></label>`).join('')}</div></details>
      </div>
      <button class="btn big" id="dl-go">${icon.pdf} <span id="dl-label">Herunterladen</span></button>
    </section>`;
  const svg = $<SVGSVGElement>('#plan', el);
  const box = $('#planbox', el);
  const opts = (): ExportOpts => ({ sa: dlSa, overview: dlOverview, pieces: dlPieces });
  const drawFmts = () => {
    const o = opts();
    const list = [...FORMATS.map((f) => ({ id: f.id, name: f.name, label: f.label, n: dlPieces.length ? formatPages(def, d, f, o) : 0, roll: !!f.roll })), { id: 'svg', name: 'SVG', label: 'SVG 1:1 – für Inkscape, Plotter, Lasercutter', n: 1, roll: false }];
    $('#dl-fmts', el).innerHTML = list.map((f) => `<label class="dl-card${f.id === fmt ? ' on' : ''}"><input type="radio" name="fmt" value="${f.id}" ${f.id === fmt ? 'checked' : ''}><b>${esc(f.name)}</b><span>${esc(f.label)}</span><em>${f.id === 'svg' ? '1 Datei' : f.roll ? '1 Bahn' : `${f.n} Seiten`}</em></label>`).join('');
    const cur = list.find((f) => f.id === fmt)!;
    $('#dl-label', el).textContent = `${cur.name} herunterladen${cur.id !== 'svg' && !cur.roll ? ` · ${cur.n} Seiten` : ''}`;
  };
  drawFmts();
  el.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'fmt') { fmt = t.value; setPref('fmt', fmt); drawFmts(); }
    if (t.id === 'dl-sa') { dlSa = t.checked; setPref('dlSa', dlSa); drawFmts(); }
    if (t.id === 'dl-ov') { dlOverview = t.checked; drawFmts(); }
    if (t.dataset.dlp) { dlPieces = $$<HTMLInputElement>('[data-dlp]', el).filter((x) => x.checked).map((x) => x.dataset.dlp!); drawFmts(); }
  });
  const applyZoom = () => { svg.style.width = `${zoom * 100}%`; };
  const redraw = () => { svg.innerHTML = planSvg(plan, { sa, highlight: sel ?? undefined }); markPartners(); };
  const markPartners = () => {
    if (!sel) return;
    for (const s of partners(sel)) for (const r of [...s.a, ...s.b]) if (r.piece !== sel) svg.querySelector(`[data-piece="${r.piece}"]`)?.classList.add('partner');
  };
  const info = (id: string) => {
    const pc = d.pieces.find((x) => x.id === id)!;
    sel = id; redraw();
    const ps = partners(id);
    $('#pinfo', el).innerHTML = `
      <h3>${esc(pc.name)}</h3>
      <p><b>Zuschnitt:</b> ${pc.notion ? esc(pc.notion.label) : esc(cutLabel(pc))}</p>
      ${pc.note ? `<p class="muted">${esc(pc.note)}</p>` : ''}
      <h4>Kanten</h4>
      <table class="mini-t"><tbody>${pc.edges.map((e) => `<tr><td>${esc(e.name ?? e.id)}</td><td>${cm(edgeLen(pc, e.id))} cm</td><td>${e.fold ? 'Bruch' : 'NZ ' + cm(e.sa) + ' cm'}</td></tr>`).join('')}</tbody></table>
      <h4>Nahtpartner</h4>
      ${ps.length ? `<ul class="partners">${ps.map((s) => `<li class="${s.ok ? 'ok' : 'bad'}"><b>${esc(s.label)}</b><br>${cm(s.la)} cm ↔ ${cm(s.lb)} cm${s.ease ? ` (Mehrweite ${cm(s.ease)} cm gewollt)` : ''} ${s.ok ? '✓ passt' : '✗ Abweichung ' + cm(s.diff) + ' cm'}</li>`).join('')}</ul>` : '<p class="muted">Keine geprüfte Naht.</p>'}
      <button class="btn ghost sm" data-clear>Auswahl aufheben</button>`;
  };
  el.onclick = (e) => {
    const t = e.target as Element;
    const g = t.closest('[data-piece]') as HTMLElement | null;
    if (g && svg.contains(g)) { info(g.dataset.piece!); return; }
    const b = t.closest('button') as HTMLButtonElement | null;
    if (!b) return;
    if (b.dataset.pc) { info(b.dataset.pc); svg.querySelector(`[data-piece="${b.dataset.pc}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    if (b.dataset.clear != null) { sel = null; redraw(); renderCut(el, def, d); }
    if (b.dataset.z != null) { const z = +b.dataset.z; zoom = z === 0 ? 1 : Math.max(1, Math.min(6, zoom * (z > 0 ? 1.5 : 1 / 1.5))); applyZoom(); }
    if (b.id === 'dl-go') {
      if (!dlPieces.length) { toast('Bitte mindestens ein Teil auswählen.'); return; }
      const base = `nahtwerk-${def.nr}-${def.id}${dlSa ? '' : '-ohne-NZ'}`;
      if (fmt === 'svg') { download(`${base}.svg`, planSvgFile(def, d, opts()), 'image/svg+xml'); toast('SVG erstellt – Maßstab 1:1 in Millimetern.'); return; }
      const f = FORMATS.find((x) => x.id === fmt)!;
      const r = buildPdf(def, d, f, opts());
      download(`${base}-${f.id}.pdf`, r.bytes, 'application/pdf');
      toast(`PDF erstellt: ${r.pages} Seite(n) ${f.name}. Mit 100 % / „Tatsächliche Größe“ drucken!`);
    }
  };
  $<HTMLInputElement>('#sa', el).onchange = (e) => { sa = (e.target as HTMLInputElement).checked; setPref('sa', sa); redraw(); };
  void box;
}

// ---------- Zuschnitt & Material ----------
function renderLayout(el: HTMLElement, def: PatternDef, d: Draft) {
  let width = getPref('fabricWidth', 1500);
  const draw = () => {
    const lays = cutLayouts(d, width);
    const lenOf = (m: string) => lays.find((l) => l.material === m);
    const notions = d.pieces.filter((p) => p.notion);
    el.innerHTML = `
      <div class="toolbar"><span>Stoffbreite:</span>${[1400, 1500].map((w) => `<button class="btn sm ${w === width ? '' : 'ghost'}" data-w="${w}" aria-pressed="${w === width}">${w / 10} cm</button>`).join('')}</div>
      <p class="muted small">Einlagig zuschneiden: Stoff mit der rechten Seite nach oben auslegen, Teile wie gezeigt auflegen. Der Fadenlauf-Pfeil liegt parallel zur Webkante (links/rechts). „gewendet“ = Schnittteil umdrehen. Teile im Bruch sind hier bereits aufgeklappt.</p>
      <div class="lay-grid">${lays.map((l) => layoutSvg(l)).join('')}</div>
      <div class="mat-grid">
        <section class="panel"><h2>Materialliste</h2>
          <table class="mat"><tbody>
          ${d.materials.map((m) => { const l = m.fabric ? lenOf(m.fabric) : undefined; const q = l ? `${cm(l.buy, 0)} cm × ${l.width / 10} cm` : m.qty; return `<tr><th>${esc(m.group)}</th><td>${esc(m.name)}${m.note ? `<br><small class="muted">${esc(m.note)}</small>` : ''}</td><td class="q">${esc(q || '–')}</td></tr>`; }).join('')}
          </tbody></table>
          <p class="muted small">Stoffmengen inkl. ${10} cm Reserve zum Begradigen, auf 5 cm aufgerundet. Stoff vorher waschen, wenn das fertige Teil gewaschen werden soll.</p>
          ${notions.length ? `<h3>Zuschnitt ohne Schnittteil</h3><ul>${notions.map((n) => `<li><b>${esc(n.name)}:</b> ${esc(n.notion!.label)} (${n.count}×)</li>`).join('')}</ul>` : ''}
        </section>
        <section class="panel"><h2>Werkzeug</h2><ul class="tools">${d.tools.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
      </div>`;
  };
  el.onclick = (e) => { const b = (e.target as HTMLElement).closest('button'); if (b?.dataset.w) { width = +b.dataset.w; setPref('fabricWidth', width); draw(); } };
  draw();
}

function layoutSvg(l: ReturnType<typeof cutLayouts>[number]): string {
  const f = (n: number) => Math.round(n * 10) / 10;
  const face = FACE[`${l.material}-rs`] ?? FACE['outer-rs'];
  const H = l.length + 40;
  let s = `<rect x="0" y="-20" width="${l.width}" height="${H}" fill="#fff" stroke="#999" stroke-width="2"/>`;
  s += `<rect x="0" y="-20" width="15" height="${H}" fill="#e6e2d8"/><rect x="${l.width - 15}" y="-20" width="15" height="${H}" fill="#e6e2d8"/>`;
  for (const sh of l.shapes) {
    const xs = sh.pts.map((p) => p.x), ys = sh.pts.map((p) => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = Math.max(...xs) - Math.min(...xs);
    const fs = Math.max(12, Math.min(28, w / 9));
    s += `<path d="${sh.pts.map((p, i) => (i ? 'L' : 'M') + f(p.x) + ' ' + f(p.y)).join('')}Z" fill="${face.fill}" fill-opacity=".85" stroke="${face.stroke}" stroke-width="2"/>`;
    s += `<text x="${f(cx)}" y="${f(cy)}" font-size="${f(fs)}" text-anchor="middle" font-weight="700" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="4">${esc(sh.piece.name)}</text>`;
    if (sh.mirrored) s += `<text x="${f(cx)}" y="${f(cy + fs * 1.1)}" font-size="${f(fs * 0.8)}" text-anchor="middle" fill="#B3140C" paint-order="stroke" stroke="#fff" stroke-width="4">gewendet</text>`;
    s += `<path d="M${f(cx)} ${f(cy + fs * 1.6)}v${f(Math.min(80, (Math.max(...ys) - Math.min(...ys)) / 3))}" stroke="#111" stroke-width="2" marker-end="url(#lay-ah)"/>`;
  }
  // Längenmaß
  s += `<path d="M${l.width + 30} 0V${l.length}" stroke="#1C5FD4" stroke-width="3"/><text x="${l.width + 45}" y="${f(l.length / 2)}" font-size="30" fill="#1C5FD4" transform="rotate(90 ${l.width + 45} ${f(l.length / 2)})" text-anchor="middle">${cm(l.length, 0)} cm</text>`;
  return `<figure class="lay"><figcaption><b>${esc(l.label)}</b> · ${l.width / 10} cm breit · Bedarf <b>${cm(l.buy, 0)} cm</b> · Ausnutzung ${Math.round(l.usage * 100)} %</figcaption>
    <svg viewBox="-10 -30 ${l.width + 100} ${H + 30}" role="img" aria-label="Legeplan ${esc(MATERIAL_LABEL[l.material])}"><defs><marker id="lay-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker></defs>${s}</svg></figure>`;
}
