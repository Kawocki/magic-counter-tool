// Projektor-Modus: Schnittteile 1:1 auf schwarzem Grund, kalibrierbar im Browser.
import type { PatternDef } from '../core/pattern';
import { getParams, draftOf, getCalib, setCalib } from '../store';
import { piecePrims, unfoldPrims, primsBox, Prim } from '../core/draw';
import { foldLine } from '../core/piece';
import { esc, icon, $ } from '../ui';

export function renderProjector(root: HTMLElement, def: PatternDef) {
  document.body.classList.add('projector');
  const d = draftOf(def, getParams(def));
  const pcs = d.pieces.filter((p) => !p.notion);
  let calib = getCalib();
  let idx = 0, rot = 0, panX = 0, panY = 0, unfold = true, showCal = !localStorage.getItem('nahtwerk.calib');
  root.innerHTML = `
    <div class="pj">
      <svg id="pj-svg" class="pj-svg" aria-label="Projektion"></svg>
      <div class="pj-ui" id="pj-ui">
        <a class="btn ghost sm" href="#/muster/${def.id}/schnitt">${icon.close} Ende</a>
        <label class="pj-sel"><span class="sr">Teil</span><select id="pj-piece">${pcs.map((p, i) => `<option value="${i}">${esc(p.name)} (${p.count}×)</option>`).join('')}</select></label>
        <button class="btn ghost sm" id="pj-rot">Drehen 90°</button>
        <button class="btn ghost sm" id="pj-mir" aria-pressed="${calib.mirror}">Spiegeln</button>
        <button class="btn ghost sm" id="pj-unf" aria-pressed="${unfold}">Bruch aufklappen</button>
        <button class="btn ghost sm" id="pj-cal">Kalibrieren</button>
        <button class="btn ghost sm" id="pj-fs">Vollbild</button>
        <button class="btn ghost sm" id="pj-hide">UI ausblenden</button>
      </div>
      <div class="pj-cal" id="pj-calbox" ${showCal ? '' : 'hidden'}>
        <h2>Kalibrierung</h2>
        <p>Projiziere auf die Schneidematte oder den Stoff und miss das Quadrat. Es muss <b>10 × 10 cm</b> groß sein.</p>
        <div class="row"><button class="btn sm" data-k="0.98">−2 %</button><button class="btn sm" data-k="0.998">−0,2 %</button><button class="btn sm" data-k="1.002">+0,2 %</button><button class="btn sm" data-k="1.02">+2 %</button></div>
        <label class="field num"><span>Gemessen hab ich</span><span class="inp"><input id="pj-meas" type="number" inputmode="decimal" step="0.1" placeholder="z. B. 9,6"><em>cm</em></span></label>
        <button class="btn sm" id="pj-apply">Aus Messung korrigieren</button>
        <p class="small">Verschieben: ziehen oder Pfeiltasten. Maßstab: ${'<span id="pj-ppm"></span>'} px/mm.</p>
        <button class="btn ghost sm" id="pj-calclose">Fertig</button>
      </div>
    </div>`;
  const svg = $<SVGSVGElement>('#pj-svg', root);
  const draw = () => {
    const W = window.innerWidth, H = window.innerHeight, k = calib.pxPerMm;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pc = pcs[idx];
    let prims: Prim[] = piecePrims(pc, { pattern: `${def.nr} ${def.title}`, size: d.sizeLabel, full: unfold });
    if (unfold && foldLine(pc)) prims = unfoldPrims(pc, prims);
    const b = primsBox(prims);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const tf = `translate(${W / 2 + panX} ${H / 2 + panY}) rotate(${rot}) scale(${(calib.mirror ? -1 : 1) * k} ${k}) translate(${-cx} ${-cy})`;
    let s = '';
    for (const p of prims) {
      if (p.t === 'path') s += `<path d="${p.pts.map((q, i) => (i ? 'L' : 'M') + q.x.toFixed(2) + ' ' + q.y.toFixed(2)).join('')}${p.closed ? 'Z' : ''}" fill="none" stroke="${p.color === 'blue' ? '#6CF' : '#fff'}" stroke-width="${(p.role === 'cut' ? 2.4 : 1.4) / k}" ${p.dash ? `stroke-dasharray="${p.dash.join(' ')}"` : ''}/>`;
      else if (!calib.mirror) s += `<text x="${p.at.x}" y="${p.at.y}" font-size="${p.size}" fill="#fff" text-anchor="${p.align === 'center' ? 'middle' : 'start'}" ${p.rot ? `transform="rotate(${-p.rot} ${p.at.x} ${p.at.y})"` : ''}>${esc(p.text)}</text>`;
    }
    let cal = '';
    if (!$('#pj-calbox', root).hidden) {
      const q = 100 * k;
      cal = `<g transform="translate(${W / 2 - q / 2} ${H / 2 - q / 2})"><rect width="${q}" height="${q}" fill="none" stroke="#FF5B1F" stroke-width="3"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${(i + 1) * 10 * k} 0v${12}M0 ${(i + 1) * 10 * k}h12" stroke="#FF5B1F" stroke-width="2"/>`).join('')}<text x="${q / 2}" y="${q / 2}" fill="#FF5B1F" font-size="28" text-anchor="middle">10 cm</text></g>`;
      $('#pj-ppm', root).textContent = k.toFixed(3);
    }
    svg.innerHTML = cal ? cal : `<g transform="${tf}">${s}</g>`;
  };
  const save = () => { setCalib(calib); draw(); };
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    if (b.dataset.k) { calib = { ...calib, pxPerMm: calib.pxPerMm * +b.dataset.k }; save(); }
    if (b.id === 'pj-apply') { const m = parseFloat(($<HTMLInputElement>('#pj-meas', root)).value.replace(',', '.')); if (m > 1) { calib = { ...calib, pxPerMm: calib.pxPerMm * (10 / m) }; save(); } }
    if (b.id === 'pj-cal') { $('#pj-calbox', root).hidden = false; draw(); }
    if (b.id === 'pj-calclose') { $('#pj-calbox', root).hidden = true; localStorage.setItem('nahtwerk.calib', JSON.stringify(calib)); draw(); }
    if (b.id === 'pj-rot') { rot = (rot + 90) % 360; draw(); }
    if (b.id === 'pj-mir') { calib = { ...calib, mirror: !calib.mirror }; b.setAttribute('aria-pressed', String(calib.mirror)); save(); }
    if (b.id === 'pj-unf') { unfold = !unfold; b.setAttribute('aria-pressed', String(unfold)); draw(); }
    if (b.id === 'pj-fs') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
    if (b.id === 'pj-hide') { $('#pj-ui', root).classList.add('hid'); }
  };
  svg.addEventListener('click', () => $('#pj-ui', root).classList.remove('hid'));
  ($<HTMLSelectElement>('#pj-piece', root)).onchange = (e) => { idx = +(e.target as HTMLSelectElement).value; panX = panY = 0; draw(); };
  let drag: { x: number; y: number } | null = null;
  svg.onpointerdown = (e) => { drag = { x: e.clientX - panX, y: e.clientY - panY }; svg.setPointerCapture(e.pointerId); };
  svg.onpointermove = (e) => { if (drag) { panX = e.clientX - drag.x; panY = e.clientY - drag.y; draw(); } };
  svg.onpointerup = () => { drag = null; };
  const key = (e: KeyboardEvent) => {
    const st = e.shiftKey ? 20 : 2;
    if (e.key === 'ArrowLeft') panX -= st; else if (e.key === 'ArrowRight') panX += st; else if (e.key === 'ArrowUp') panY -= st; else if (e.key === 'ArrowDown') panY += st; else return;
    e.preventDefault(); draw();
  };
  document.addEventListener('keydown', key);
  window.addEventListener('resize', draw);
  draw();
  return () => { document.removeEventListener('keydown', key); window.removeEventListener('resize', draw); document.body.classList.remove('projector'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
}
