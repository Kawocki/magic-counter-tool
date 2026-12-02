import type { Params } from '../src/core/pattern';
// Zusätzliche Parameter-Kombinationen, die die Tests durchlaufen.
export const VARIANTS: Record<string, [string, Params][]> = {
  werkzeugrolle: [
    ['ohne Klappe, Gurt', { flap: false, closure: 'gurt' }],
    ['ein Stift', { tools: JSON.stringify([{ n: 'Stift', l: 140, w: 8 }]) }],
    ['große Werkzeuge', { tools: JSON.stringify([{ n: 'Hammer', l: 330, w: 110, t: 30 }, { n: 'Säge', l: 300, w: 60, t: 4 }, { n: 'Meißel', l: 250, w: 22 }]) }],
  ],
  kulturbeutel: [
    ['klein, ohne Schlaufe', { L: 160, W: 60, H: 80, loop: false }],
    ['groß', { L: 350, W: 160, H: 200 }],
  ],
};
