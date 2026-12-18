import type { KinGraph } from '@/lib/kinship';

export interface LaidOutNode {
  id: string;
  gen: number;      // 0 = oldest generation present
  index: number;    // position within generation
  count: number;    // nodes in that generation
}

/**
 * Assign generations from the relationship graph (parent = one generation up,
 * partners/siblings = same) and order each generation so couples sit together,
 * children sit under their parents and parent→child lines cross as little as
 * possible. Couples are treated as one unit; ordering uses repeated
 * barycentre sweeps (down and up) plus couple-orientation flips, keeping the
 * arrangement with the fewest crossings. Deterministic for a given graph.
 */
export function layoutGenerations(graph: KinGraph, rootId?: string): LaidOutNode[] {
  const ids = graph.people.map((p) => p.id);
  if (!ids.length) return [];
  const gen = new Map<string, number>();
  const start = rootId && ids.includes(rootId) ? rootId : ids[0];
  const visitFrom = (s: string) => {
    const queue = [s];
    while (queue.length) {
      const cur = queue.shift()!;
      const g = gen.get(cur)!;
      for (const e of graph.edges) {
        let other: string | null = null;
        let og = g;
        if (e.from === cur) { other = e.to; og = e.type === 'parent' ? g + 1 : g; }
        else if (e.to === cur) { other = e.from; og = e.type === 'parent' ? g - 1 : g; }
        if (other && !gen.has(other)) { gen.set(other, og); queue.push(other); }
      }
    }
  };
  gen.set(start, 0);
  visitFrom(start);
  // Disconnected people get their own row at the end rather than being dropped.
  for (const id of ids) if (!gen.has(id)) { gen.set(id, Math.max(...gen.values()) + 1); visitFrom(id); }
  const min = Math.min(...gen.values());
  for (const [k, v] of gen) gen.set(k, v - min);
  const maxGen = Math.max(...gen.values());

  const parentEdges = graph.edges.filter((e) => e.type === 'parent' && gen.get(e.to) === gen.get(e.from)! + 1);
  const partnerOf = new Map<string, string>();
  for (const e of graph.edges) {
    if (e.type !== 'partner' || gen.get(e.from) !== gen.get(e.to)) continue;
    if (e.current === false) continue;
    if (!partnerOf.has(e.from) && !partnerOf.has(e.to)) { partnerOf.set(e.from, e.to); partnerOf.set(e.to, e.from); }
  }

  // Units per row: [a] or [a, b] for a couple.
  type Unit = string[];
  const rows: Unit[][] = Array.from({ length: maxGen + 1 }, () => []);
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    const p = partnerOf.get(id);
    const unit = p && !seen.has(p) ? [id, p] : [id];
    unit.forEach((u) => seen.add(u));
    rows[gen.get(id)!].push(unit);
  }

  const flat = (r: Unit[]) => r.flat();
  const positions = (rs: Unit[][]) => {
    const pos = new Map<string, number>();
    rs.forEach((r) => flat(r).forEach((id, i) => pos.set(id, i)));
    return pos;
  };
  // A parent's line leaves from the middle of their couple.
  const anchor = (pos: Map<string, number>, id: string) => {
    const p = partnerOf.get(id);
    return p !== undefined && pos.has(p) ? (pos.get(id)! + pos.get(p)!) / 2 : pos.get(id)!;
  };
  const crossings = (rs: Unit[][]) => {
    const pos = positions(rs);
    let c = 0;
    for (let i = 0; i < parentEdges.length; i++) {
      const a = parentEdges[i];
      for (let j = i + 1; j < parentEdges.length; j++) {
        const b = parentEdges[j];
        if (gen.get(a.from) !== gen.get(b.from)) continue;
        const d1 = anchor(pos, a.from) - anchor(pos, b.from);
        const d2 = pos.get(a.to)! - pos.get(b.to)!;
        if (d1 * d2 < 0) c++;
      }
    }
    // Long couple separation is not possible (units), so crossings is the cost.
    return c;
  };

  const sortRow = (rs: Unit[][], g: number, dir: 'down' | 'up') => {
    const pos = positions(rs);
    const row = rs[g];
    const key = (u: Unit, idx: number) => {
      const neigh: number[] = [];
      for (const m of u) for (const e of parentEdges) {
        if (dir === 'down' && e.to === m) neigh.push(pos.get(e.from)!);
        if (dir === 'up' && e.from === m) neigh.push(pos.get(e.to)!);
      }
      return neigh.length ? neigh.reduce((s, x) => s + x, 0) / neigh.length : idx;
    };
    const keyed = row.map((u, i) => ({ u, k: key(u, flat(row.slice(0, i)).length) }));
    keyed.sort((a, b) => a.k - b.k);
    rs[g] = keyed.map((x) => x.u);
  };

  const clone = (rs: Unit[][]) => rs.map((r) => r.map((u) => [...u]));
  let best = clone(rows);
  let bestC = crossings(best);
  let cur = clone(rows);
  for (let iter = 0; iter < 12 && bestC > 0; iter++) {
    for (let g = 1; g <= maxGen; g++) sortRow(cur, g, 'down');
    for (let g = maxGen - 1; g >= 0; g--) sortRow(cur, g, 'up');
    // Try flipping each couple and swapping neighbouring units.
    for (let g = 0; g <= maxGen; g++) {
      for (let i = 0; i < cur[g].length; i++) {
        if (cur[g][i].length === 2) {
          const before = crossings(cur);
          cur[g][i].reverse();
          if (crossings(cur) >= before) cur[g][i].reverse();
        }
        if (i + 1 < cur[g].length) {
          const before = crossings(cur);
          [cur[g][i], cur[g][i + 1]] = [cur[g][i + 1], cur[g][i]];
          if (crossings(cur) >= before) [cur[g][i], cur[g][i + 1]] = [cur[g][i + 1], cur[g][i]];
        }
      }
    }
    const c = crossings(cur);
    if (c < bestC) { best = clone(cur); bestC = c; }
  }

  return best.flatMap((row, g) => {
    const f = flat(row);
    return f.map((id, i) => ({ id, gen: g, index: i, count: f.length }));
  });
}
