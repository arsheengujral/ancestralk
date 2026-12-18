import { describe, expect, it } from 'vitest';
import { layoutGenerations } from '@/lib/family/layout';
import { SAMPLE_GRAPH } from '@/lib/sampleFamily';

describe('layoutGenerations', () => {
  const l = layoutGenerations(SAMPLE_GRAPH, 'arjun');
  const at = new Map(l.map((n) => [n.id, n]));

  it('places every person exactly once', () => {
    expect(l.length).toBe(SAMPLE_GRAPH.people.length);
  });

  it('puts parents one generation above children', () => {
    for (const e of SAMPLE_GRAPH.edges.filter((e) => e.type === 'parent')) {
      expect(at.get(e.to)!.gen).toBe(at.get(e.from)!.gen + 1);
    }
  });

  it('keeps couples adjacent', () => {
    for (const e of SAMPLE_GRAPH.edges.filter((e) => e.type === 'partner')) {
      expect(Math.abs(at.get(e.from)!.index - at.get(e.to)!.index)).toBe(1);
    }
  });

  it('has no crossing parent-child lines for the sample family', () => {
    const pe = SAMPLE_GRAPH.edges.filter((e) => e.type === 'parent');
    const partner = new Map<string, string>();
    for (const e of SAMPLE_GRAPH.edges.filter((e) => e.type === 'partner')) { partner.set(e.from, e.to); partner.set(e.to, e.from); }
    const anchor = (id: string) => (partner.has(id) ? (at.get(id)!.index + at.get(partner.get(id)!)!.index) / 2 : at.get(id)!.index);
    let c = 0;
    for (const a of pe) for (const b of pe) {
      if (a === b || at.get(a.from)!.gen !== at.get(b.from)!.gen) continue;
      if ((anchor(a.from) - anchor(b.from)) * (at.get(a.to)!.index - at.get(b.to)!.index) < 0) c++;
    }
    expect(c).toBe(0);
  });
});
