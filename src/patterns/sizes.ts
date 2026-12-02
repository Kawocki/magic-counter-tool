// Herren-Größentabelle (Normalgrößen 44–60) mit Quellen.
//
// BELEGT (Quelle: Normalgrößen-Tabellen deutscher Versandhändler, z. B. BAUR
//   https://www.baur.de/magazin/anzug-groessentabelle , gleichlautend bei OTTO und eBay):
//   Gr. 44: Brust 86–89 cm, Körperhöhe 166–170 cm · Gr. 50: Brust 98–101 cm, Körperhöhe 174–179 cm.
//   Faustregel dieser Tabellen: Konfektionsgröße ≈ Brustumfang / 2.
//   Rahmen: DIN EN 13402-3 (Größenbezeichnung über Körpermaße; Tabelle 6: Hals/Brust Männer).
// Daraus: Brust = 87,5 cm + 2 cm je Größennummer (Mittelwerte der Spannen, linear).
//         Körperhöhe = 168 cm + 1,4 cm je Größennummer.
//   Für 52–60 ist das eine lineare FORTSCHREIBUNG (Annahme), nicht direkt belegt.
//
// ANNAHMEN (Proportionsformeln, nicht aus einer Norm entnommen – bitte selbst messen):
//   Halsumfang     = 0,19 × Brust + 20 cm
//   Schulterbreite = 0,24 × Brust + 22 cm  (Schulterpunkt bis Schulterpunkt, über den Rücken)
//   Armlänge       = 0,355 × Körperhöhe + 1 cm  (Schulterpunkt bis Handgelenk, Arm leicht gebeugt)
//   Handgelenk     = 0,165 × Brust + 1 cm
export interface BodyRow { size: number; chest: number; height: number; neck: number; shoulder: number; arm: number; wrist: number }

export const SIZES: number[] = [44, 46, 48, 50, 52, 54, 56, 58, 60];

export function bodyFor(size: number): BodyRow {
  const chest = 875 + (size - 44) * 20;
  const height = 1680 + (size - 44) * 14;
  const r = (v: number) => Math.round(v / 5) * 5;
  return {
    size, chest, height,
    neck: r(0.19 * chest + 200),
    shoulder: r(0.24 * chest + 220),
    arm: r(0.355 * height + 10),
    wrist: r(0.165 * chest + 10),
  };
}

export const SIZE_SOURCE = 'Brustumfang und Körperhöhe für Gr. 44–50 aus den Normalgrößen-Tabellen deutscher Händler (z. B. BAUR, OTTO; Größe ≈ Brust/2), Rahmen DIN EN 13402-3. Werte ab Gr. 52 lineare Fortschreibung (Annahme). Hals, Schulterbreite, Armlänge und Handgelenk sind Proportionsformeln (Annahme) – miss diese Maße am besten selbst und trag sie ein.';
