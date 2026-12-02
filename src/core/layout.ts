// Einfache "Bottom-Left"-Packung auf Rechteck-Basis (für Druckplan und Stoff-Legeplan).

export interface PackItem { id: string; w: number; h: number }
export interface Placed { id: string; x: number; y: number; w: number; h: number }

export function pack(items: PackItem[], width: number, gap = 10, fixed: Placed[] = []): { placed: Placed[]; height: number; width: number } {
  const order = items.slice().sort((a, b) => b.h - a.h || b.w - a.w);
  const placed: Placed[] = fixed.slice();
  for (const it of order) {
    const w = it.w + gap, h = it.h + gap;
    const xs = new Set<number>([0]);
    for (const p of placed) xs.add(p.x + p.w);
    let best: Placed | null = null;
    for (const x of xs) {
      if (x + it.w > width + 1e-6) continue;
      let y = 0;
      for (const p of placed) if (p.x < x + w - 1e-6 && p.x + p.w > x + 1e-6) y = Math.max(y, p.y + p.h);
      if (!best || y < best.y - 1e-6 || (Math.abs(y - best.y) < 1e-6 && x < best.x)) best = { id: it.id, x, y, w, h };
    }
    if (!best) best = { id: it.id, x: 0, y: placed.reduce((m, p) => Math.max(m, p.y + p.h), 0), w, h }; // breiter als Bahn
    placed.push(best);
  }
  const res = placed.filter((p) => !fixed.includes(p)).map((p) => ({ ...p, w: p.w - gap, h: p.h - gap }));
  const height = Math.max(0, ...placed.map((p) => p.y + p.h - gap));
  const w = Math.max(0, ...placed.map((p) => p.x + p.w - gap));
  return { placed: res, height, width: w };
}
