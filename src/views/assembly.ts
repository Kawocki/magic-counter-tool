// Montage-Animation: Die Szenen der Anleitung werden ineinander überführt.
// Teile mit gleichem Schlüssel wandern von Position zu Position, der Rest wird überblendet.
import type { Draft } from '../core/pattern';
import { sceneBox, renderItem } from '../core/illus';
import type { Scene, SceneItem } from '../core/scene';
import type { Box } from '../core/geom';
import { esc, icon, $ } from '../ui';
import type { Piece } from '../core/piece';

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

function frame(d: Draft, a: Scene, b: Scene | null, t: number, ba: Box, bb: Box | null, map: Map<string, Piece>): string {
  const box = b && bb ? lerpBox(ba, bb, t) : ba;
  // gemeinsames Seitenverhältnis 4:3 für ruhiges Bild
  const W = Math.max(box.w, box.h * 4 / 3), H = W * 3 / 4;
  const vb = { x: box.x + box.w / 2 - W / 2, y: box.y + box.h / 2 - H / 2, w: W, h: H };
  const u = Math.max(vb.w, vb.h * 1.3) / 480;
  const id = 'anim';
  let body = '';
  const bKeys = new Map<string, SceneItem>();
  if (b) for (const it of b.items) if (it.kind === 'piece') bKeys.set(it.key, it);
  const moved = new Set<string>();
  for (const it of a.items) {
    if (it.kind === 'piece' && b && bKeys.has(it.key)) {
      const to = bKeys.get(it.key) as Extract<SceneItem, { kind: 'piece' }>;
      moved.add(it.key);
      const fx = it.tf.flip ? -1 : 1, tx = to.tf.flip ? -1 : 1;
      const sx = lerp(fx * (it.tf.sx ?? 1), tx * (to.tf.sx ?? 1), t);
      const mix: SceneItem = { ...it, side: t < 0.5 ? it.side : to.side, showSa: t < 0.5 ? it.showSa : to.showSa, alpha: lerp(it.alpha ?? 1, to.alpha ?? 1, t), tf: { x: lerp(it.tf.x, to.tf.x, t), y: lerp(it.tf.y, to.tf.y, t), rot: lerp(it.tf.rot, to.tf.rot, t), flip: false, sx: Math.abs(sx) < 0.04 ? 0.04 : sx, sy: lerp(it.tf.sy ?? 1, to.tf.sy ?? 1, t) } };
      body += renderItem(mix, map, id, u);
    } else {
      const op = b ? Math.max(0, 1 - t * 2) : 1;
      if (op > 0.01) body += `<g opacity="${op.toFixed(2)}">${renderItem(it, map, id, u)}</g>`;
    }
  }
  if (b) {
    const op = Math.max(0, t * 2 - 1);
    if (op > 0.01) for (const it of b.items) if (!(it.kind === 'piece' && moved.has(it.key))) body += `<g opacity="${op.toFixed(2)}">${renderItem(it, map, id, u)}</g>`;
  }
  void d;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" class="scene anim">${defsOnce(u)}${body}</svg>`;
}

// Muster-Definitionen für die Schraffuren (gleich wie in illus.ts, aber mit fester ID)
import { FACE } from '../core/illus';
function defsOnce(u: number) {
  const s = 6 * u;
  let out = '';
  for (const [k, v] of Object.entries(FACE)) {
    if (!v.hatch) continue;
    if (v.hatch === 'dots') out += `<pattern id="anim-${k}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${v.fill}"/><circle cx="${s / 2}" cy="${s / 2}" r="${u * 0.9}" fill="#8A8A8A"/></pattern>`;
    else if (v.hatch === 'grid') out += `<pattern id="anim-${k}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${v.fill}"/><path d="M0 0H${s}M0 0V${s}" stroke="#5C676D" stroke-width="${u * 0.6}"/></pattern>`;
    else out += `<pattern id="anim-${k}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${s}" height="${s}" fill="${v.fill}"/><path d="M0 0V${s}" stroke="${v.hatch}" stroke-width="${u * 1.1}"/></pattern>`;
  }
  out += `<marker id="anim-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker>`;
  return `<defs>${out}</defs>`;
}

export function renderAssembly(el: HTMLElement, d: Draft): () => void {
  const map = new Map(d.pieces.map((p) => [p.id, p]));
  const scenes = d.steps.map((s) => s.scene);
  const boxes = scenes.map((s) => sceneBox(s, d.pieces));
  const HOLD = 1700, MOVE = 1100, SEG = HOLD + MOVE;
  const total = SEG * scenes.length - MOVE;
  let t0 = performance.now(), pos = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, last = -1;
  el.innerHTML = `
    <div class="anim-wrap">
      <div class="anim-stage" id="anim-stage"></div>
      <div class="anim-cap"><span id="anim-n"></span><strong id="anim-t"></strong></div>
      <div class="anim-ctl">
        <button class="btn sm" id="anim-play" aria-label="Abspielen/Pause">${icon.pause}</button>
        <input type="range" id="anim-pos" min="0" max="${total}" value="0" aria-label="Position in der Animation">
        <a class="btn ghost sm" id="anim-step" href="#">Zum Schritt</a>
      </div>
      <p class="muted small">Die Animation wird aus denselben Daten berechnet wie Schnitt und Anleitung. Teile, die von Schritt zu Schritt erhalten bleiben, wandern an ihre neue Position.</p>
    </div>`;
  const stage = $('#anim-stage', el), cap = $('#anim-t', el), capn = $('#anim-n', el), range = $<HTMLInputElement>('#anim-pos', el), btn = $('#anim-play', el), stepLink = $<HTMLAnchorElement>('#anim-step', el);
  const show = (ms: number) => {
    const i = Math.min(scenes.length - 1, Math.floor(ms / SEG));
    const local = ms - i * SEG;
    const moving = local > HOLD && i < scenes.length - 1;
    const t = moving ? ease((local - HOLD) / MOVE) : 0;
    const key = moving ? `${i}:${t.toFixed(3)}` : `${i}`;
    if (key !== String(last)) {
      stage.innerHTML = frame(d, scenes[i], moving ? scenes[i + 1] : null, t, boxes[i], moving ? boxes[i + 1] : null, map);
      const si = moving && t > 0.5 ? i + 1 : i;
      capn.textContent = `Schritt ${si + 1}/${scenes.length}`;
      cap.textContent = d.steps[si].title;
      stepLink.onclick = (e) => { e.preventDefault(); localStorage.setItem('nahtwerk.cur.' + location.hash.split('/')[2], String(si)); location.hash = location.hash.replace(/\/montage$/, '/anleitung'); };
      (last as unknown) = key;
    }
    range.value = String(Math.round(ms));
  };
  const tick = (now: number) => {
    if (playing) { pos = (now - t0) % (total + HOLD); show(Math.min(pos, total)); }
    raf = requestAnimationFrame(tick);
  };
  btn.onclick = () => { playing = !playing; btn.innerHTML = playing ? icon.pause : icon.play; t0 = performance.now() - pos; };
  range.oninput = () => { playing = false; btn.innerHTML = icon.play; pos = +range.value; show(pos); };
  if (!playing) btn.innerHTML = icon.play;
  show(0);
  raf = requestAnimationFrame(tick);
  void esc;
  return () => cancelAnimationFrame(raf);
}
