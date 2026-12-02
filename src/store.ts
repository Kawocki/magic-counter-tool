// Alle Benutzerdaten bleiben lokal im Browser (localStorage). Kein Server, keine Cookies.
import type { Params, PatternDef, Draft } from './core/pattern';

const K = 'nahtwerk.';
function read<T>(k: string, fb: T): T { try { const v = localStorage.getItem(K + k); return v ? (JSON.parse(v) as T) : fb; } catch { return fb; } }
function write(k: string, v: unknown) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch { /* privat/voll */ } }

/** Körpermaße werden musterübergreifend gespeichert (einmal eingeben, überall nutzen). */
export function getParams(def: PatternDef): Params {
  const own = read<Params>('params.' + def.id, {});
  const body = read<Params>('body', {});
  const p: Params = { ...def.defaults, ...own };
  for (const s of def.params) if (s.shared && body[s.key] != null) p[s.key] = body[s.key];
  return p;
}
export function setParams(def: PatternDef, p: Params) {
  const shared: Params = read<Params>('body', {});
  const own: Params = {};
  for (const [k, v] of Object.entries(p)) {
    const spec = def.params.find((s) => s.key === k);
    if (spec?.shared) shared[k] = v; else own[k] = v;
  }
  write('params.' + def.id, own);
  write('body', shared);
}
export function resetParams(def: PatternDef) { try { localStorage.removeItem(K + 'params.' + def.id); } catch { /* */ } }

export function getNeeds(def: PatternDef): Record<string, unknown> { return read('needs.' + def.id, def.needs?.defaults ?? {}); }
export function setNeeds(def: PatternDef, v: Record<string, unknown>) { write('needs.' + def.id, v); }

export function getDone(id: string): string[] { return read<string[]>('done.' + id, []); }
export function setDone(id: string, steps: string[]) { write('done.' + id, steps); }
export function getCurrent(id: string): number { return read<number>('cur.' + id, 0); }
export function setCurrent(id: string, i: number) { write('cur.' + id, i); }

export interface Calib { pxPerMm: number; mirror: boolean; invert: boolean }
export function getCalib(): Calib { return read<Calib>('calib', { pxPerMm: 96 / 25.4, mirror: false, invert: true }); }
export function setCalib(c: Calib) { write('calib', c); }

export function getPref<T>(k: string, fb: T): T { return read<T>('pref.' + k, fb); }
export function setPref(k: string, v: unknown) { write('pref.' + k, v); }

export function clearAll() {
  try { Object.keys(localStorage).filter((k) => k.startsWith(K)).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
}

// Entwürfe zwischenspeichern (Berechnung ist schnell, aber Re-Render häufig)
const cache = new Map<string, Draft>();
export function draftOf(def: PatternDef, p: Params): Draft {
  const key = def.id + JSON.stringify(p);
  let d = cache.get(key);
  if (!d) { d = def.build(p); cache.set(key, d); if (cache.size > 30) cache.delete(cache.keys().next().value as string); }
  return d;
}
