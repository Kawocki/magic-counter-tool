// Gemeinsame Farben, Optionen und Mockup-Helfer.
import type { ParamSpec } from '../core/pattern';

export const FABRICS = [
  { value: '#4B5534', label: 'Oliv' },
  { value: '#B8935A', label: 'Khaki' },
  { value: '#7A4A2A', label: 'Tabak' },
  { value: '#2F3A4A', label: 'Marine' },
  { value: '#5B6670', label: 'Schiefer' },
  { value: '#8C3A23', label: 'Rost' },
  { value: '#1F2022', label: 'Schwarz' },
  { value: '#D8CFBC', label: 'Ecru' },
];
export const THREADS = [
  { value: 'tone', label: 'Ton in Ton' },
  { value: '#E9E1CF', label: 'Natur' },
  { value: '#D9A441', label: 'Ocker' },
  { value: '#D23B1E', label: 'Signalrot' },
  { value: '#1F2022', label: 'Schwarz' },
];
export const HARDWARE = [
  { value: 'black', label: 'Schwarz matt' },
  { value: 'silver', label: 'Stahl' },
  { value: 'brass', label: 'Messing' },
];

export const lookParams = (o: { contrast?: string; hardware?: boolean } = {}): ParamSpec[] => {
  const ps: ParamSpec[] = [
    { key: 'color', label: 'Stofffarbe', group: 'look', type: 'color', options: FABRICS.map((f) => ({ ...f, swatch: f.value })) },
  ];
  if (o.contrast) ps.push({ key: 'contrast', label: o.contrast, group: 'look', type: 'color', options: FABRICS.map((f) => ({ ...f, swatch: f.value })) });
  ps.push({ key: 'thread', label: 'Garnfarbe (Absteppen)', group: 'look', type: 'color', options: THREADS.map((f) => ({ ...f, swatch: f.value === 'tone' ? undefined : f.value })) });
  if (o.hardware) ps.push({ key: 'hardware', label: 'Hardware', group: 'look', type: 'select', options: HARDWARE });
  return ps;
};

export function hwColor(v: string): { base: string; hi: string } {
  return v === 'silver' ? { base: '#9DA3A8', hi: '#E5E8EA' } : v === 'brass' ? { base: '#B08A3E', hi: '#EBD08E' } : { base: '#1B1C1D', hi: '#55595C' };
}

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  const h = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function threadOf(p: Record<string, unknown>, base: string): string {
  const t = String(p.thread ?? 'tone');
  return t === 'tone' ? shade(base, -0.35) : t;
}

/** Stoffstruktur (Köper) für Mockups */
export function weaveDefs(id: string, color: string): string {
  return `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="6" height="6" fill="${color}"/><path d="M0 1.5H6M0 4.5H6" stroke="${shade(color, -0.12)}" stroke-width="1.1" opacity=".55"/></pattern>`;
}

export const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
export const pts = (a: { x: number; y: number }[]) => a.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' ');

/** Zahl mit deutschem Komma, 1 Nachkommastelle (ohne ,0) */
export const de = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ',');

/** Hinweise, die für jede Anleitung gelten (Vorwaschen, Garn, Probenaht, Bügeln, Nadeln). */
export const commonPrep = (extra: string[] = []): string[] => [
  'Vorwaschen: Baumwolle und Canvas vor dem Zuschnitt so waschen und trocknen wie später das fertige Teil – sie laufen 3–5 % ein. Gewachsten Canvas, Cordura und beschichtete Stoffe nicht waschen.',
  'Garn: Für alle Nähte Ober- und Unterfaden Allesnäher (Polyester). Nur zum sichtbaren Absteppen kommt Topstitch-Garn in den Oberfaden; der Unterfaden bleibt Allesnäher. Dann die Oberfadenspannung etwas erhöhen.',
  'Probenaht: Vor jedem neuen Stich (Absteppen, Zickzack, Knopfloch) erst auf einem Reststück mit gleicher Lagenzahl testen.',
  'Bügeln: Baumwolle/Canvas auf Baumwoll-Stufe; Synthetik (Cordura, Nylon) auf Synthetik-Stufe mit Tuch dazwischen. Gewachsten Canvas und beschichtete Stoffe nicht bügeln – Kanten mit Fingernagel oder Falzbein scharf falzen.',
  'Nach jeder Naht: zuerst flach bügeln, so wie sie genäht wurde, dann in die angegebene Richtung.',
  'Nadeln: Stecknadeln kurz vor dem Füßchen herausziehen, nie darübernähen. Bei Cordura, beschichteten oder gewachsten Stoffen Klammern statt Nadeln – Löcher bleiben sonst sichtbar.',
  'Dicke Stellen: Über mehr als 4 Lagen langsam mit dem Handrad nähen. Liegt das Füßchen schief, einen gefalteten Stoffrest hinter die Stufe legen.',
  ...extra,
];
