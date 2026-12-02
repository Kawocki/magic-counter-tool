// Ein Muster = genau eine Definition. Alles andere (Schnitt, PDF, Legeplan, Material,
// Anleitung, Animation, Mockup) wird aus dem Ergebnis von build() erzeugt.
import type { Piece } from './piece';
import type { Scene } from './scene';

export type ParamValue = number | string | boolean;
export type Params = Record<string, ParamValue>;

export interface ParamSpec {
  key: string;
  label: string;
  group: 'size' | 'body' | 'dims' | 'variant' | 'look';
  type: 'number' | 'select' | 'bool' | 'color';
  /** number: mm-Werte, Anzeige in cm */
  min?: number; max?: number; step?: number; unit?: 'cm' | 'mm' | 'stk';
  options?: { value: string; label: string; swatch?: string }[];
  help?: string;
  /** Körpermaß: wird musterübergreifend gespeichert (keine doppelte Datenpflege). */
  shared?: boolean;
}

export interface SeamCheck {
  id: string;
  label: string;
  a: { piece: string; edge: string; from?: number; to?: number }[];
  b: { piece: string; edge: string; from?: number; to?: number }[];
  /** gewollte Mehrweite: Länge(b) − Länge(a), in mm */
  ease?: number;
  tol?: number;
}

export interface MaterialItem {
  group: 'Stoff' | 'Einlage' | 'Kurzwaren' | 'Garn & Nadel' | 'Hardware';
  name: string;
  qty: string;
  note?: string;
  /** Stoffmenge wird aus dem Legeplan dieses Materials ergänzt */
  fabric?: import('./piece').Material;
}

export interface Step {
  id: string;
  title: string;
  /** Ziel des Schritts */
  goal: string;
  /** Genau eine Handlung. Glossarbegriffe in [[Begriff]] */
  action: string;
  stitch?: string;
  sa?: string;
  check: string;
  mistake: { problem: string; avoid: string };
  scene: Scene;
  /** Techniken, die dieser Schritt übt (Lernpfad) */
  tech?: string[];
  /** Fehler-Doktor-Einträge, die hier relevant sind */
  doctor?: string[];
}

export interface Draft {
  pieces: Piece[];
  seams: SeamCheck[];
  materials: MaterialItem[];
  tools: string[];
  steps: Step[];
  /** Kurzbeschreibung der Fertigmaße */
  summary: { label: string; value: string }[];
  /** Zusatzinfos/Warnungen aus der Berechnung (z. B. Bedarf) */
  notes: string[];
  /** „Bevor du anfängst“: gilt für alle Schritte */
  prep?: string[];
  /** Name der Größe/Variante für Teilbeschriftung */
  sizeLabel: string;
}

export interface NeedField {
  key: string; label: string; type: 'number' | 'select' | 'list';
  unit?: string; options?: { value: string; label: string }[];
  /** für 'list': Spalten */
  columns?: { key: string; label: string; unit?: string; type: 'text' | 'number' }[];
  help?: string;
}

export interface PatternDef {
  id: string;
  nr: string;
  title: string;
  subtitle: string;
  category: 'Ausrüstung' | 'Bekleidung';
  level: 1 | 2 | 3;
  levelLabel: string;
  hours: string;
  intro: string;
  techniques: string[];
  params: ParamSpec[];
  defaults: Params;
  build(p: Params): Draft;
  /** Abhängige Werte setzen, wenn sich ein Parameter ändert (z. B. Größe → Körpermaße) */
  onParam?(key: string, p: Params): Params;
  /** Größentabelle mit Quellenangabe (Bekleidung) */
  sizeSource?: string;
  /** Live-Produktansicht als SVG-String */
  mockup(p: Params, d: Draft): string;
  /** Bedarfsrechner: Eingaben → Parameter */
  needs?: {
    intro: string;
    fields: NeedField[];
    defaults: Record<string, unknown>;
    apply(input: Record<string, unknown>, p: Params): { params: Params; explain: string[] };
  };
}

export const num = (p: Params, k: string) => Number(p[k]);
export const str = (p: Params, k: string) => String(p[k]);
export const bool = (p: Params, k: string) => p[k] === true || p[k] === 'true';
