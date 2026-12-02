import type { PatternDef } from '../core/pattern';
import { toolroll } from './toolroll';
import { doppkit } from './doppkit';

export const PATTERNS: PatternDef[] = [toolroll, doppkit];
export const byId = (id: string) => PATTERNS.find((p) => p.id === id);
