// Werkstatt-Modus: groß, kontrastreich, Bildschirm bleibt an, optional Sprachsteuerung.
import type { PatternDef } from '../core/pattern';
import { getParams, draftOf, getDone, setDone, getCurrent, setCurrent } from '../store';
import { stepCard } from './guide';
import { icon, $ } from '../ui';

type SR = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: { 0: { transcript: string }; isFinal: boolean }[] }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

export function renderWorkshop(root: HTMLElement, def: PatternDef) {
  document.body.classList.add('workshop');
  const d = draftOf(def, getParams(def));
  const done = new Set(getDone(def.id));
  let cur = Math.min(getCurrent(def.id), d.steps.length - 1);
  let lock: { release(): Promise<void> } | null = null;
  let rec: SR | null = null;
  let listening = false;
  const Rec = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;

  root.innerHTML = `
    <div class="ws">
      <div class="ws-top">
        <a class="btn ghost" href="#/muster/${def.id}/anleitung">${icon.close} Beenden</a>
        <div class="ws-title"><b>${def.nr} ${def.title}</b><span id="ws-pos"></span></div>
        <div class="ws-tools">
          <button class="btn ghost" id="ws-read" aria-label="Schritt vorlesen">Vorlesen</button>
          ${Rec ? `<button class="btn ghost" id="ws-mic" aria-pressed="false">${icon.mic} Sprache</button>` : ''}
        </div>
      </div>
      <div class="progress big"><i id="ws-bar"></i></div>
      <div id="ws-step" class="ws-step"></div>
      <div class="ws-nav">
        <button class="btn huge ghost" id="ws-prev" aria-label="Zurück">${icon.arrowL}<span>Zurück</span></button>
        <button class="btn huge" id="ws-done">${icon.check}<span>Erledigt &amp; weiter</span></button>
        <button class="btn huge ghost" id="ws-next" aria-label="Weiter"><span>Weiter</span>${icon.arrowR}</button>
      </div>
      <p class="ws-hint" id="ws-hint">Tasten: ← → wechseln · Leertaste = erledigt · Bildschirm bleibt an, solange diese Ansicht offen ist.</p>
      <dialog id="ws-consent"><h2>Sprachsteuerung</h2><p>Die Spracherkennung übernimmt dein Browser. In Chrome und Edge wird die Aufnahme dafür an Server des Browser-Herstellers (z. B. Google) übertragen – Nahtwerk selbst speichert oder sendet nichts. Befehle: „weiter“, „zurück“, „erledigt“, „vorlesen“.</p><div class="row"><button class="btn" value="ok" id="ws-ok">Einverstanden, starten</button><button class="btn ghost" id="ws-no">Abbrechen</button></div></dialog>
    </div>`;
  const draw = () => {
    $('#ws-step', root).innerHTML = stepCard(def, d, d.steps[cur], cur, done.has(d.steps[cur].id), true);
    $('#ws-pos', root).textContent = `Schritt ${cur + 1} von ${d.steps.length}`;
    $('#ws-bar', root).style.width = `${(done.size / d.steps.length) * 100}%`;
    ($('#ws-prev', root) as HTMLButtonElement).disabled = cur === 0;
    ($('#ws-next', root) as HTMLButtonElement).disabled = cur === d.steps.length - 1;
    setCurrent(def.id, cur);
  };
  const go = (k: number) => { cur = Math.max(0, Math.min(d.steps.length - 1, cur + k)); draw(); };
  const markDone = () => { done.add(d.steps[cur].id); setDone(def.id, [...done]); if (cur < d.steps.length - 1) cur++; draw(); };
  const read = () => {
    if (!('speechSynthesis' in window)) return;
    const st = d.steps[cur];
    const txt = `${st.title}. ${st.action.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, a, b) => b ?? a)} ${st.stitch ? 'Stich: ' + st.stitch + '.' : ''}`;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt); u.lang = 'de-DE'; speechSynthesis.speak(u);
  };
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.id === 'ws-prev') go(-1);
    if (b.id === 'ws-next') go(1);
    if (b.id === 'ws-done') markDone();
    if (b.id === 'ws-read') read();
    if (b.dataset.tick) { const id = b.dataset.tick; if (done.has(id)) done.delete(id); else done.add(id); setDone(def.id, [...done]); draw(); }
    if (b.id === 'ws-mic') { if (listening) stopRec(); else ($('#ws-consent', root) as HTMLDialogElement).showModal(); }
    if (b.id === 'ws-ok') { ($('#ws-consent', root) as HTMLDialogElement).close(); startRec(); }
    if (b.id === 'ws-no') ($('#ws-consent', root) as HTMLDialogElement).close();
  };
  const key = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input,textarea,select,dialog')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { go(-1); e.preventDefault(); }
    if (e.key === ' ' && !(e.target as HTMLElement).closest('button,a')) { markDone(); e.preventDefault(); }
  };
  document.addEventListener('keydown', key);
  const startRec = () => {
    if (!Rec) return;
    rec = new Rec(); rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        const t = e.results[i][0].transcript.toLowerCase();
        if (/weiter|nächst/.test(t)) go(1);
        else if (/zurück/.test(t)) go(-1);
        else if (/erledigt|fertig/.test(t)) markDone();
        else if (/vorlesen|lies/.test(t)) read();
        $('#ws-hint', root).textContent = `Verstanden: „${t.trim()}“`;
      }
    };
    rec.onend = () => { if (listening) try { rec!.start(); } catch { /* */ } };
    rec.onerror = (e) => { $('#ws-hint', root).textContent = `Spracherkennung: ${e.error}. Tasten funktionieren weiter.`; };
    try { rec.start(); listening = true; } catch { listening = false; }
    const m = $('#ws-mic', root); m.setAttribute('aria-pressed', String(listening)); m.classList.toggle('on', listening);
  };
  const stopRec = () => { listening = false; rec?.stop(); const m = $('#ws-mic', root); m.setAttribute('aria-pressed', 'false'); m.classList.remove('on'); };
  const wake = async () => { try { lock = await (navigator as unknown as { wakeLock: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock.request('screen'); } catch { /* nicht unterstützt */ } };
  const vis = () => { if (document.visibilityState === 'visible') wake(); };
  document.addEventListener('visibilitychange', vis);
  wake();
  draw();
  return () => { document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); stopRec(); if ('speechSynthesis' in window) speechSynthesis.cancel(); document.body.classList.remove('workshop'); };
}
