'use client';

import { useMemo, useRef, useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import { relate, type KinGraph, type TermLocale } from '@/lib/kinship';
import { layoutGenerations } from '@/lib/family/layout';
import type { SamplePerson } from '@/lib/sampleFamily';

export type TreeStyle = 'botanical' | 'radial' | 'generations';

interface P { x: number; y: number }

/**
 * Interactive family tree: three styles, zoom/pan (buttons, wheel, drag,
 * keyboard), focus on a person, and an animated "how are we related" path.
 */
export default function TreeView({
  graph, people, meId, style, locale = 'hi', onOpenProfile, height = 560,
}: {
  graph: KinGraph;
  people: SamplePerson[];
  meId: string;
  style: TreeStyle;
  locale?: TermLocale;
  onOpenProfile?: (id: string) => void;
  height?: number;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<P>({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const W = 1000;
  const H = 760;
  const CY = 445; // radial centre (horseshoe opens downward)
  const layout = useMemo(() => layoutGenerations(graph, meId), [graph, meId]);
  const maxGen = Math.max(0, ...layout.map((n) => n.gen));
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const positions = useMemo(() => {
    const m = new Map<string, P>();
    for (const n of layout) {
      const t = n.count === 1 ? 0.5 : n.index / (n.count - 1);
      if (style === 'radial') {
        // Bend the generation rows into a 270° horseshoe (open at the bottom):
        // eldest on the inner ring, youngest outside. Using the same horizontal
        // fraction as the row layout keeps children beside their parents.
        const span = Math.min(880, 160 * n.count);
        const f = (W / 2 - span / 2 + t * span - 60) / 880;
        const r = ringRadius(n.gen, maxGen);
        const a = Math.PI * 0.75 + f * Math.PI * 1.5;
        m.set(n.id, { x: W / 2 + r * Math.cos(a), y: CY + r * Math.sin(a) });
      } else if (style === 'generations') {
        // Leave a left gutter for the generation labels.
        const left = 200, avail = W - left - 30;
        const span = Math.min(avail - 60, 150 * n.count);
        const x = left + avail / 2 - span / 2 + t * span;
        m.set(n.id, { x, y: 90 + (n.gen * (H - 180)) / Math.max(1, maxGen) });
      } else {
        const span = Math.min(880, 160 * n.count);
        const x = W / 2 - span / 2 + t * span;
        const rowY = 90 + (n.gen * (H - 180)) / Math.max(1, maxGen);
        // Botanical grows upward: oldest generation forms the roots at the bottom.
        m.set(n.id, { x, y: H - rowY });
      }
    }
    return m;
  }, [layout, style, maxGen, H]);

  const relation = selected && selected !== meId ? relate(graph, meId, selected, { locale }) : null;
  const pathEdges = new Set<string>();
  if (relation) {
    for (let i = 0; i < relation.path.length - 1; i++) {
      pathEdges.add([relation.path[i], relation.path[i + 1]].sort().join('|'));
    }
  }

  // Couples: draw one connector from the couple midpoint to each shared child.
  const couples = graph.edges.filter((e) => e.type === 'partner');
  const parentEdges = graph.edges.filter((e) => e.type === 'parent');
  const childLinks: { from: P; to: P; key: string; ids: string[] }[] = [];
  const done = new Set<string>();
  for (const e of parentEdges) {
    const otherParent = parentEdges.find((o) => o.to === e.to && o.from !== e.from)?.from;
    const k = `${[e.from, otherParent ?? ''].sort().join('+')}>${e.to}`;
    if (done.has(k)) continue;
    done.add(k);
    const a = positions.get(e.from)!;
    const b = otherParent ? positions.get(otherParent)! : a;
    const c = positions.get(e.to)!;
    if (!a || !b || !c) continue;
    childLinks.push({ from: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, to: c, key: k, ids: [e.from, otherParent ?? e.from, e.to] });
  }

  const onPath = (ids: string[]) => {
    if (!relation) return false;
    return ids.some((a) => ids.some((b) => a !== b && pathEdges.has([a, b].sort().join('|'))));
  };

  // Polar helpers for the radial horseshoe (angles normalised to 135°–405°).
  const polar = (q: P) => {
    let a = Math.atan2(q.y - CY, q.x - W / 2);
    if (a < Math.PI / 2) a += Math.PI * 2;
    return { a, r: Math.hypot(q.x - W / 2, q.y - CY) };
  };
  const pt = (r: number, a: number) => `${(W / 2 + r * Math.cos(a)).toFixed(1)},${(CY + r * Math.sin(a)).toFixed(1)}`;
  const arc = (r: number, a1: number, a2: number) => `A${r},${r} 0 ${Math.abs(a2 - a1) > Math.PI ? 1 : 0} ${a2 > a1 ? 1 : 0} ${pt(r, a2)}`;
  const radialLink = (parents: P[], child: P) => {
    const ps = parents.map(polar);
    const aP = ps.reduce((s, x) => s + x.a, 0) / ps.length;
    const rP = ps[0].r;
    const c = polar(child);
    const rm = (rP + c.r) / 2;
    return `M${pt(rP, aP)} L${pt(rm, aP)} ${arc(rm, aP, c.a)} L${pt(c.r, c.a)}`;
  };

  const linkPath = (f: P, t: P, ids?: string[]) => {
    if (style === 'radial') {
      const ps = (ids ?? []).slice(0, 2).map((id) => positions.get(id)).filter(Boolean) as P[];
      return ps.length ? radialLink(ps, t) : `M${f.x},${f.y} L${t.x},${t.y}`;
    }
    if (style === 'generations') { const my = (f.y + t.y) / 2; return `M${f.x},${f.y} V${my} H${t.x} V${t.y}`; }
    const my = (f.y + t.y) / 2;
    return `M${f.x},${f.y} C${f.x},${my} ${t.x},${my} ${t.x},${t.y}`;
  };

  const R = style === 'botanical' ? 38 : 30;
  const clampZoom = (z: number) => Math.min(2.5, Math.max(0.5, z));
  const vbW = W / zoom;
  const vbH = H / zoom;
  const vb = `${(W - vbW) / 2 - pan.x} ${(H - vbH) / 2 - pan.y} ${vbW} ${vbH}`;

  return (
    <div className="tv-wrap">
    <div className={`tv tv-${style}`} style={{ height }}>
      <svg
        viewBox={vb} className="tv-svg" role="group" aria-label="Family tree. Use the buttons to zoom; select a person to see how you are related."
        onWheel={(e) => setZoom((z) => clampZoom(z * (e.deltaY < 0 ? 1.1 : 0.9)))}
        onPointerDown={(e) => { if ((e.target as Element).closest('[data-node]')) return; drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { if (!drag.current) return; const s = (W / zoom) / (e.currentTarget.clientWidth || W); setPan({ x: drag.current.px + (e.clientX - drag.current.x) * s, y: drag.current.py + (e.clientY - drag.current.y) * s }); }}
        onPointerUp={() => { drag.current = null; }}
      >
        <defs>
          <radialGradient id="tv-glow"><stop offset="0" stopColor="var(--accent)" stopOpacity=".35" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient>
        </defs>
        {style === 'radial' && Array.from({ length: maxGen + 1 }, (_, g) => {
          const r = ringRadius(g, maxGen);
          return <circle key={g} cx={W / 2} cy={CY} r={r} fill="none" stroke="var(--border)" strokeDasharray="4 8" />;
        })}
        {style === 'generations' && Array.from({ length: maxGen + 1 }, (_, g) => {
          const y = 90 + (g * (H - 180)) / Math.max(1, maxGen);
          const yrs = layout.filter((n) => n.gen === g).map((n) => byId.get(n.id)?.birthYear).filter(Boolean) as number[];
          const decade = yrs.length ? `${Math.floor(Math.min(...yrs) / 10) * 10}s` : '';
          return (
            <g key={g}>
              <line x1={180} x2={W - 20} y1={y} y2={y} stroke="var(--border)" />
              <text x={24} y={y - 4} className="tv-gen-label">Generation {g + 1}</text>
              {decade && <text x={24} y={y + 16} className="tv-gen-label tv-gen-sub">Born {decade}</text>}
            </g>
          );
        })}
        {style === 'botanical' && (
          <path d={`M${W / 2} ${H} C${W / 2 - 20} ${H - 40} ${W / 2 + 20} ${H - 60} ${W / 2} ${H - 90}`} stroke="var(--primary)" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".35" />
        )}

        {couples.map((e) => {
          const a = positions.get(e.from); const b = positions.get(e.to);
          if (!a || !b) return null;
          const hot = onPath([e.from, e.to]);
          return <path key={`${e.from}-${e.to}`} d={style === 'radial' ? (() => { const pa = polar(a), pb = polar(b); return `M${pt(pa.r, pa.a)} ${arc(pa.r, pa.a, pb.a)}`; })() : `M${a.x},${a.y} Q${(a.x + b.x) / 2},${a.y - (style === 'botanical' ? -14 : 0)} ${b.x},${b.y}`}
            className={`tv-link tv-couple${hot ? ' tv-hot' : ''}`} strokeDasharray={e.current === false ? '6 6' : undefined} />;
        })}
        {childLinks.map((l) => {
          const hot = onPath(l.ids);
          const d = linkPath(l.from, l.to, l.ids);
          return (
            <g key={l.key}>
              <path d={d} className={`tv-link${hot ? ' tv-hot' : ''}`} />
              {style === 'botanical' && (
                <g fill="var(--primary)" opacity=".55">
                  <ellipse cx={(l.from.x * 2 + l.to.x) / 3 + 8} cy={(l.from.y * 2 + l.to.y) / 3} rx="9" ry="4" transform={`rotate(-30 ${(l.from.x * 2 + l.to.x) / 3 + 8} ${(l.from.y * 2 + l.to.y) / 3})`} />
                  <ellipse cx={(l.from.x + l.to.x * 2) / 3 - 8} cy={(l.from.y + l.to.y * 2) / 3} rx="9" ry="4" transform={`rotate(30 ${(l.from.x + l.to.x * 2) / 3 - 8} ${(l.from.y + l.to.y * 2) / 3})`} />
                </g>
              )}
            </g>
          );
        })}

        {layout.map((n) => {
          const p = positions.get(n.id)!;
          const person = byId.get(n.id);
          if (!person) return null;
          const isMe = n.id === meId;
          const isSel = n.id === selected;
          const inPath = relation?.path.includes(n.id);
          const dim = relation && !inPath;
          const term = n.id !== meId ? relate(graph, meId, n.id, { locale })?.term : 'You';
          return (
            <g key={n.id} data-node transform={`translate(${p.x},${p.y})`} className={`tv-node${dim ? ' tv-dim' : ''}`}
              tabIndex={0} role="button" aria-pressed={isSel}
              aria-label={`${person.name}${term ? `, ${term}` : ''}${person.state === 'deceased' ? ', in loving memory' : ''}`}
              onClick={() => setSelected(isSel ? null : n.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(isSel ? null : n.id); } }}>
              {(isMe || isSel) && <circle r={R + 26} fill="url(#tv-glow)" />}
              <circle r={R + 4} fill="var(--bg)" stroke={isSel ? 'var(--accent)' : isMe ? 'var(--primary)' : 'var(--border-strong)'} strokeWidth={isSel || isMe ? 4 : 2} />
              <foreignObject x={-R} y={-R} width={R * 2} height={R * 2} style={{ borderRadius: '50%', overflow: 'hidden' }}>
                <Portrait person={person} size={R * 2} label={`Portrait of ${person.name}`} />
              </foreignObject>
              {person.state === 'deceased' && <circle r={R + 4} fill="none" stroke="var(--fg-subtle)" strokeDasharray="2 5" strokeWidth={2} />}
              {person.state === 'unclaimed' && <circle cx={R - 4} cy={-R + 6} r={8} fill="var(--accent)" />}
              <text y={R + 24} textAnchor="middle" className="tv-name">{person.name.split(' ')[0]}</text>
              <text y={R + 42} textAnchor="middle" className="tv-sub">{isMe ? 'You' : term}</text>
            </g>
          );
        })}
      </svg>

      <div className="tv-controls" role="toolbar" aria-label="Tree controls">
        <button className="ui-btn ui-btn-ghost ui-icon-btn" aria-label="Zoom in" onClick={() => setZoom((z) => clampZoom(z * 1.2))}><Icon name="plus" /></button>
        <button className="ui-btn ui-btn-ghost ui-icon-btn" aria-label="Zoom out" onClick={() => setZoom((z) => clampZoom(z / 1.2))}><span aria-hidden style={{ fontSize: 22, lineHeight: 1 }}>−</span></button>
        <button className="ui-btn ui-btn-ghost ui-icon-btn" aria-label="Reset view" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); setSelected(null); }}><Icon name="expand" /></button>
      </div>

      <div className="tv-legend ui-subtle">
        <span><i className="tv-dot tv-dot-me" /> You</span>
        <span><i className="tv-dot tv-dot-unclaimed" /> Invite to claim</span>
        <span><i className="tv-dot tv-dot-memory" /> In loving memory</span>
      </div>
    </div>

      {selected && (
        <div className="tv-card ui-card ui-rise" role="status" aria-live="polite">
          {selected === meId ? (
            <p><strong>That’s you.</strong> Select anyone else to see how you’re connected.</p>
          ) : relation ? (
            <>
              <div className="ui-eyebrow">How you’re related</div>
              <p className="ui-display" style={{ fontSize: '1.6em', margin: '4px 0' }}>
                {byId.get(selected)?.name.split(' ')[0]} is your <span style={{ color: 'var(--accent-strong)' }}>{relation.term}</span>
              </p>
              <p className="ui-muted" style={{ fontSize: '.92em' }}>{cap(relation.explanation)}.</p>
              {relation.commonAncestors.length > 0 && (
                <p className="ui-subtle">Common ancestors: {relation.commonAncestors.map((a) => byId.get(a)?.name).join(' & ')}</p>
              )}
              {relation.includesUnverified && <p className="ui-subtle">Includes a relationship not yet confirmed by the family.</p>}
              {onOpenProfile && <button className="ui-btn ui-btn-primary" style={{ marginTop: 10 }} onClick={() => onOpenProfile(selected)}>Open profile <Icon name="right" size={16} /></button>}
            </>
          ) : (
            <p>No confirmed connection yet. You can suggest one from their profile.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Radial chart: eldest on the inner ring, youngest outside. */
function ringRadius(g: number, maxGen: number) { return 115 + g * (290 / Math.max(1, maxGen)); }

function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
