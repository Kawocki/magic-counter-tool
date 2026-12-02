import type { PatternDef } from '../core/pattern';
import { toolroll } from './toolroll';
import { doppkit } from './doppkit';
import { overshirt } from './overshirt';
import { rolltop } from './rolltop';
import { packsack, barroll } from './tubes';
import { framebag, toptube, hipbag, messenger } from './bags';
import { pants, apron } from './garments';

export const PATTERNS: PatternDef[] = [toolroll, doppkit, overshirt, rolltop, packsack, barroll, framebag, toptube, hipbag, messenger, pants, apron];
export const byId = (id: string) => PATTERNS.find((p) => p.id === id);

/** Themen für die Filter auf der Startseite. */
export const TAGS: Record<string, string[]> = {
  werkzeugrolle: ['Werkstatt'], kulturbeutel: ['Taschen', 'Reise'], overshirt: ['Kleidung'], rolltop: ['Outdoor', 'Taschen'],
  packsack: ['Outdoor'], lenkerrolle: ['Fahrrad', 'Outdoor'], rahmentasche: ['Fahrrad'], oberrohrtasche: ['Fahrrad'],
  hueftasche: ['Taschen', 'Outdoor'], messenger: ['Taschen'], 'weite-hose': ['Kleidung'], schuerze: ['Werkstatt', 'Kleidung'],
};
/** Empfohlene Reihenfolge im Lernpfad: nach Niveau, innerhalb nach Nummer. */
export const PATH = () => PATTERNS.slice().sort((a, b) => a.level - b.level || a.nr.localeCompare(b.nr));
