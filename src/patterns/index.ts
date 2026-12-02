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
