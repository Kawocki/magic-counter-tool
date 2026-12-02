// Kleine UI-Helfer.
import { findTerm, termSlug } from './data/glossary';
import { edgeLen } from './core/piece';
import type { Draft } from './core/pattern';

export const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Text mit [[Glossar]]-Verweisen → HTML mit Tooltip-Links */
export function rich(s: string): string {
  return esc(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, key: string, label?: string) => {
    const t = findTerm(key);
    const text = label ?? key;
    if (!t) return text;
    return `<a class="term" href="#/glossar/${termSlug(t)}" data-term="${esc(t.term)}" title="${esc(t.def)}">${text}</a>`;
  });
}

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];

export const cm = (mm: number, d = 1) => (Math.round((mm / 10) * 10 ** d) / 10 ** d).toString().replace('.', ',');

export function seamReport(d: Draft) {
  return d.seams.map((s) => {
    const L = (refs: typeof s.a) => refs.reduce((sum, r) => sum + edgeLen(d.pieces.find((x) => x.id === r.piece)!, r.edge, r.from ?? 0, r.to), 0);
    const a = L(s.a), b = L(s.b);
    const diff = b - a - (s.ease ?? 0);
    return { ...s, la: a, lb: b, diff, ok: Math.abs(diff) <= (s.tol ?? 1) };
  });
}

export function download(name: string, data: Uint8Array | string, type: string) {
  const blob = new Blob([data as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function levelBar(level: number) {
  return `<span class="lvl" role="img" aria-label="Niveau ${level} von 3">${[1, 2, 3].map((i) => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>`;
}

export const icon = {
  arrowR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h9l5 5v15H6z M15 2v5h5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 13h6M9 17h6" stroke="currentColor" stroke-width="2"/></svg>',
  beam: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="13" height="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="12" r="2" fill="currentColor"/><path d="M15 10l7-4v12l-7-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0014 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3.5a5 5 0 00-6 6.4L3 15.4 6.6 19l5.5-5.5a5 5 0 006.4-6l-3 3-2.9-.6-.6-2.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.4"/></svg>',
};
