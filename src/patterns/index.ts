import type { PatternDef } from '../core/pattern';
import { toolroll } from './toolroll';
import { doppkit } from './doppkit';
import { overshirt } from './overshirt';
import { rolltop } from './rolltop';

export const PATTERNS: PatternDef[] = [toolroll, doppkit, overshirt, rolltop];
export const byId = (id: string) => PATTERNS.find((p) => p.id === id);
