import type { PatternDef } from '../core/pattern';
import { toolroll } from './toolroll';

export const PATTERNS: PatternDef[] = [toolroll];
export const byId = (id: string) => PATTERNS.find((p) => p.id === id);
