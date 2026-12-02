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
  overshirt: [
    ['Gr. 44 körpernah, ohne Taschen', { size: '44', chest: 875, neck: 365, shoulder: 430, arm: 610, wrist: 155, height: 1680, fit: 'slim', pockets: 'none' }],
    ['Gr. 60 weit, Taschen', { size: '60', chest: 1195, neck: 425, shoulder: 505, arm: 670, wrist: 205, height: 1905, fit: 'loose', pockets: 'patch' }],
    ['Gr. 52 lang', { size: '52', chest: 1035, neck: 395, shoulder: 470, arm: 645, wrist: 180, height: 1792, lenAdd: 120, sleeveAdd: 40 }],
  ],
  rolltop: [
    ['ohne Laptop, zwei Flaschen', { laptop: 'none', bottle: 'two', W: 260, D: 120, H: 380 }],
    ['16 Zoll groß', { laptop: '16', bottle: 'none', W: 400, D: 200, H: 520, roll: 300 }],
  ],
  packsack: [['klein', { D: 100, H: 150, contrastBase: false }], ['groß', { D: 350, H: 700 }]],
  lenkerrolle: [['kurz dünn', { L: 250, D: 120 }], ['lang dick', { L: 480, D: 250 }]],
};
