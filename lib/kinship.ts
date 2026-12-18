/**
 * Relationship intelligence — a real family graph, not relationship text.
 *
 * Model
 *   - People are nodes. Gender and birth year are OPTIONAL and never inferred
 *     (not from names, surnames, appearance, religion or location). When gender
 *     is unknown we return a neutral term instead of guessing.
 *   - Edges are typed: `parent` (from parent → child), `partner`, `sibling`.
 *     Each edge carries a qualifier (biological, adoptive, step, half, foster,
 *     guardian, chosen) and a verification status (verified, unverified,
 *     disputed). Disputed edges are excluded from path finding by default.
 *
 * Output
 *   relate(graph, from, to) answers "what is `to` to `from`?" with:
 *   - the path (for animated visualisation),
 *   - a culturally-specific term (Hindi default; Punjabi, Tamil, English),
 *   - an English explanation,
 *   - the closest common ancestor(s) when the two are blood/adoptive kin,
 *   - qualifiers met on the path (so the UI can say "step", "adoptive", etc.
 *     only where the family has chosen to record it).
 */

export type Gender = 'female' | 'male' | 'nonbinary';
export type EdgeType = 'parent' | 'partner' | 'sibling';
export type Qualifier =
  | 'biological' | 'adoptive' | 'step' | 'half' | 'foster' | 'guardian' | 'chosen';
export type Verification = 'verified' | 'unverified' | 'disputed';
export type TermLocale = 'hi' | 'pa' | 'ta' | 'en';

export interface KinPerson {
  id: string;
  name: string;
  gender?: Gender;
  birthYear?: number;
}

export interface KinEdge {
  /** For `parent` edges: the parent. For symmetric edges: either side. */
  from: string;
  /** For `parent` edges: the child. */
  to: string;
  type: EdgeType;
  qualifier?: Qualifier;
  status?: Verification;
  /** Partners only: false for former partners (divorce, separation). */
  current?: boolean;
}

export interface KinGraph {
  people: KinPerson[];
  edges: KinEdge[];
}

/** One move along the path. U = to a parent, D = to a child, B = to a sibling, P = to a partner. */
export type Move = 'U' | 'D' | 'B' | 'P';

export interface PathStep {
  move: Move;
  personId: string;
  qualifier: Qualifier;
  status: Verification;
}

export interface Relation {
  fromId: string;
  toId: string;
  /** People along the way, starting with `fromId`, ending with `toId`. */
  path: string[];
  steps: PathStep[];
  /** Normalised move string, e.g. "UU", "UBD", "PU". */
  moves: string;
  /** Localised term, e.g. "Dadi", "Mama", "Chachera Bhai". */
  term: string;
  /** English description, e.g. "your father's mother". */
  explanation: string;
  /** Closest common ancestors (empty for in-law or partner relations). */
  commonAncestors: string[];
  qualifiers: Qualifier[];
  includesUnverified: boolean;
}

export interface RelateOptions {
  locale?: TermLocale;
  /** Include disputed edges in path finding. Default false. */
  includeDisputed?: boolean;
  /** Include former partners. Default true (ex-spouses can still be family). */
  includeFormerPartners?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Graph traversal
// ─────────────────────────────────────────────────────────────────────────────

interface Adj {
  to: string;
  move: Move;
  qualifier: Qualifier;
  status: Verification;
}

function buildAdjacency(g: KinGraph, opts: RelateOptions): Map<string, Adj[]> {
  const adj = new Map<string, Adj[]>();
  const add = (a: string, b: Adj) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push(b);
  };
  for (const e of g.edges) {
    const status = e.status ?? 'verified';
    if (status === 'disputed' && !opts.includeDisputed) continue;
    if (e.type === 'partner' && e.current === false && opts.includeFormerPartners === false) continue;
    const q = e.qualifier ?? 'biological';
    if (e.type === 'parent') {
      add(e.to, { to: e.from, move: 'U', qualifier: q, status });
      add(e.from, { to: e.to, move: 'D', qualifier: q, status });
    } else if (e.type === 'partner') {
      add(e.from, { to: e.to, move: 'P', qualifier: q, status });
      add(e.to, { to: e.from, move: 'P', qualifier: q, status });
    } else {
      add(e.from, { to: e.to, move: 'B', qualifier: q, status });
      add(e.to, { to: e.from, move: 'B', qualifier: q, status });
    }
  }
  return adj;
}

/** Cost per move: prefer blood paths over marriage hops when equally short. */
const COST: Record<Move, number> = { U: 10, D: 10, B: 10, P: 11 };

/** Cheapest path (Dijkstra over small integer weights). */
function shortestPath(adj: Map<string, Adj[]>, from: string, to: string): PathStep[] | null {
  if (from === to) return [];
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, { node: string; step: PathStep }>();
  const queue: { node: string; d: number }[] = [{ node: from, d: 0 }];
  const done = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const { node, d } = queue.shift()!;
    if (done.has(node)) continue;
    done.add(node);
    if (node === to) break;
    for (const n of adj.get(node) ?? []) {
      const nd = d + COST[n.move];
      if (nd < (dist.get(n.to) ?? Infinity)) {
        dist.set(n.to, nd);
        prev.set(n.to, {
          node,
          step: { move: n.move, personId: n.to, qualifier: n.qualifier, status: n.status },
        });
        queue.push({ node: n.to, d: nd });
      }
    }
  }
  if (!prev.has(to)) return null;
  const steps: PathStep[] = [];
  let cur = to;
  while (cur !== from) {
    const p = prev.get(cur)!;
    steps.unshift(p.step);
    cur = p.node;
  }
  return steps;
}

/** Collapse "UD" (through a shared parent) into "B" so terms are canonical. */
export function normaliseMoves(moves: string): string {
  let m = moves;
  let prev = '';
  while (prev !== m) {
    prev = m;
    m = m.replace('UD', 'B');
  }
  return m;
}

/** All ancestors of a person with their generation distance (1 = parent). */
function ancestors(g: KinGraph, id: string, opts: RelateOptions): Map<string, number> {
  const parentsOf = new Map<string, string[]>();
  for (const e of g.edges) {
    if (e.type !== 'parent') continue;
    if ((e.status ?? 'verified') === 'disputed' && !opts.includeDisputed) continue;
    if (!parentsOf.has(e.to)) parentsOf.set(e.to, []);
    parentsOf.get(e.to)!.push(e.from);
  }
  const out = new Map<string, number>();
  let frontier = [id];
  let gen = 0;
  while (frontier.length) {
    gen += 1;
    const next: string[] = [];
    for (const p of frontier) {
      for (const par of parentsOf.get(p) ?? []) {
        if (!out.has(par)) {
          out.set(par, gen);
          next.push(par);
        }
      }
    }
    frontier = next;
  }
  return out;
}

/** Closest common ancestors of two people (both members of a couple are returned). */
export function commonAncestors(g: KinGraph, a: string, b: string, opts: RelateOptions = {}): string[] {
  const A = ancestors(g, a, opts);
  const B = ancestors(g, b, opts);
  // A person can be the common ancestor of themselves and a descendant.
  A.set(a, 0);
  B.set(b, 0);
  let best = Infinity;
  const found: string[] = [];
  for (const [id, da] of A) {
    const db = B.get(id);
    if (db === undefined) continue;
    const total = da + db;
    if (total < best) {
      best = total;
      found.length = 0;
      found.push(id);
    } else if (total === best) {
      found.push(id);
    }
  }
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// Terms
// ─────────────────────────────────────────────────────────────────────────────

type G = 'f' | 'm' | 'x';

function g(p?: KinPerson): G {
  if (p?.gender === 'female') return 'f';
  if (p?.gender === 'male') return 'm';
  return 'x';
}

/** Pick a term by gender; neutral fallback when unknown. */
function pick(gender: G, f: string, m: string, x: string): string {
  return gender === 'f' ? f : gender === 'm' ? m : x;
}

/** older: true when a is known to be older than b; null when unknown. */
function older(a?: KinPerson, b?: KinPerson): boolean | null {
  if (!a?.birthYear || !b?.birthYear || a.birthYear === b.birthYear) return null;
  return a.birthYear < b.birthYear;
}

interface TermContext {
  self: KinPerson;
  target: KinPerson;
  /** People along the path (index 0 = self). */
  chain: KinPerson[];
  moves: string;
  locale: TermLocale;
}

/** Regional vocabularies. Keys are semantic slots; every slot must exist in `en`. */
const VOCAB: Record<TermLocale, Partial<Record<string, string>>> = {
  en: {
    mother: 'Mother', father: 'Father', parent: 'Parent',
    daughter: 'Daughter', son: 'Son', child: 'Child',
    sister: 'Sister', brother: 'Brother', sibling: 'Sibling',
    olderSister: 'Older sister', olderBrother: 'Older brother',
    wife: 'Wife', husband: 'Husband', partner: 'Partner',
    pGrandmother: 'Grandmother (father’s side)', pGrandfather: 'Grandfather (father’s side)',
    mGrandmother: 'Grandmother (mother’s side)', mGrandfather: 'Grandfather (mother’s side)',
    grandparent: 'Grandparent',
    pGreatGrandmother: 'Great-grandmother (father’s side)', pGreatGrandfather: 'Great-grandfather (father’s side)',
    mGreatGrandmother: 'Great-grandmother (mother’s side)', mGreatGrandfather: 'Great-grandfather (mother’s side)',
    greatGrandparent: 'Great-grandparent',
    sonsDaughter: 'Granddaughter', sonsSon: 'Grandson',
    daughtersDaughter: 'Granddaughter', daughtersSon: 'Grandson', grandchild: 'Grandchild',
    fYoungerBrother: 'Uncle (father’s younger brother)', fOlderBrother: 'Uncle (father’s older brother)',
    fBrother: 'Uncle (father’s brother)', fSister: 'Aunt (father’s sister)',
    mBrother: 'Uncle (mother’s brother)', mSister: 'Aunt (mother’s sister)',
    fYoungerBrotherWife: 'Aunt (father’s younger brother’s wife)',
    fOlderBrotherWife: 'Aunt (father’s older brother’s wife)',
    fBrotherWife: 'Aunt (father’s brother’s wife)', fSisterHusband: 'Uncle (father’s sister’s husband)',
    mBrotherWife: 'Aunt (mother’s brother’s wife)', mSisterHusband: 'Uncle (mother’s sister’s husband)',
    auntOrUncle: 'Aunt or uncle',
    fBrotherChildM: 'Cousin', fBrotherChildF: 'Cousin',
    fSisterChildM: 'Cousin', fSisterChildF: 'Cousin',
    mBrotherChildM: 'Cousin', mBrotherChildF: 'Cousin',
    mSisterChildM: 'Cousin', mSisterChildF: 'Cousin', cousin: 'Cousin',
    brothersSon: 'Nephew', brothersDaughter: 'Niece',
    sistersSon: 'Nephew', sistersDaughter: 'Niece', niblingX: 'Niece or nephew',
    brothersWife: 'Sister-in-law', sistersHusband: 'Brother-in-law',
    motherInLaw: 'Mother-in-law', fatherInLaw: 'Father-in-law', parentInLaw: 'Parent-in-law',
    wifesBrother: 'Brother-in-law', wifesSister: 'Sister-in-law',
    husbandsOlderBrother: 'Brother-in-law', husbandsYoungerBrother: 'Brother-in-law',
    husbandsBrother: 'Brother-in-law', husbandsSister: 'Sister-in-law', siblingInLaw: 'Sibling-in-law',
    daughterInLaw: 'Daughter-in-law', sonInLaw: 'Son-in-law', childInLaw: 'Child-in-law',
    stepMother: 'Stepmother', stepFather: 'Stepfather', stepParent: 'Step-parent',
  },
  hi: {
    mother: 'Maa', father: 'Papa', parent: 'Mata-Pita',
    daughter: 'Beti', son: 'Beta', child: 'Santaan',
    sister: 'Behen', brother: 'Bhai', sibling: 'Bhai-Behen',
    olderSister: 'Didi', olderBrother: 'Bhaiya',
    wife: 'Patni', husband: 'Pati', partner: 'Jeevansaathi',
    pGrandmother: 'Dadi', pGrandfather: 'Dada',
    mGrandmother: 'Nani', mGrandfather: 'Nana',
    pGreatGrandmother: 'Pardadi', pGreatGrandfather: 'Pardada',
    mGreatGrandmother: 'Parnani', mGreatGrandfather: 'Parnana',
    sonsDaughter: 'Poti', sonsSon: 'Pota',
    daughtersDaughter: 'Natin', daughtersSon: 'Nati',
    fYoungerBrother: 'Chacha', fOlderBrother: 'Tau', fBrother: 'Chacha / Tau',
    fSister: 'Bua', mBrother: 'Mama', mSister: 'Mausi',
    fYoungerBrotherWife: 'Chachi', fOlderBrotherWife: 'Tai', fBrotherWife: 'Chachi / Tai',
    fSisterHusband: 'Phupha', mBrotherWife: 'Mami', mSisterHusband: 'Mausa',
    fBrotherChildM: 'Chachera Bhai', fBrotherChildF: 'Chacheri Behen',
    fSisterChildM: 'Phuphera Bhai', fSisterChildF: 'Phupheri Behen',
    mBrotherChildM: 'Mamera Bhai', mBrotherChildF: 'Mameri Behen',
    mSisterChildM: 'Mausera Bhai', mSisterChildF: 'Mauseri Behen',
    brothersSon: 'Bhatija', brothersDaughter: 'Bhatiji',
    sistersSon: 'Bhanja', sistersDaughter: 'Bhanji',
    brothersWife: 'Bhabhi', sistersHusband: 'Jija',
    motherInLaw: 'Saas', fatherInLaw: 'Sasur',
    wifesBrother: 'Saala', wifesSister: 'Saali',
    husbandsOlderBrother: 'Jeth', husbandsYoungerBrother: 'Devar', husbandsBrother: 'Jeth / Devar',
    husbandsSister: 'Nanad',
    daughterInLaw: 'Bahu', sonInLaw: 'Damaad',
    stepMother: 'Sauteli Maa', stepFather: 'Sautele Pita',
  },
  pa: {
    mother: 'Maa', father: 'Pitaji', olderSister: 'Bhenji', olderBrother: 'Veerji',
    sister: 'Bhain', brother: 'Veer',
    pGrandmother: 'Dadi', pGrandfather: 'Dada', mGrandmother: 'Nani', mGrandfather: 'Nana',
    pGreatGrandmother: 'Pardadi', pGreatGrandfather: 'Pardada',
    mGreatGrandmother: 'Parnani', mGreatGrandfather: 'Parnana',
    fYoungerBrother: 'Chacha', fOlderBrother: 'Taya', fBrother: 'Chacha / Taya',
    fSister: 'Bhua', mBrother: 'Mama', mSister: 'Massi',
    fYoungerBrotherWife: 'Chachi', fOlderBrotherWife: 'Tayi', fBrotherWife: 'Chachi / Tayi',
    fSisterHusband: 'Phupharji', mBrotherWife: 'Mami', mSisterHusband: 'Massar',
    brothersWife: 'Bharjai', sistersHusband: 'Jijaji',
    motherInLaw: 'Sass', fatherInLaw: 'Sohra',
    daughterInLaw: 'Nooh', sonInLaw: 'Jawai',
    brothersSon: 'Bhatija', brothersDaughter: 'Bhatiji', sistersSon: 'Bhanja', sistersDaughter: 'Bhanji',
  },
  ta: {
    mother: 'Amma', father: 'Appa', olderSister: 'Akka', olderBrother: 'Anna',
    sister: 'Thangai', brother: 'Thambi',
    pGrandmother: 'Paati', pGrandfather: 'Thatha', mGrandmother: 'Paati', mGrandfather: 'Thatha',
    fYoungerBrother: 'Chithappa', fOlderBrother: 'Periyappa', fBrother: 'Chithappa / Periyappa',
    fSister: 'Athai', mBrother: 'Maama',
    fYoungerBrotherWife: 'Chithi', fOlderBrotherWife: 'Periyamma', fBrotherWife: 'Chithi / Periyamma',
    fSisterHusband: 'Maama', mBrotherWife: 'Athai',
    wife: 'Manaivi', husband: 'Kanavar',
    brothersWife: 'Anni', motherInLaw: 'Maamiyaar', fatherInLaw: 'Maamanaar',
  },
};

function word(locale: TermLocale, slot: string): string {
  return VOCAB[locale][slot] ?? VOCAB.en[slot] ?? slot;
}

const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

/** Generic English kinship for any ups/downs combination. */
function genericEnglish(ups: number, downs: number, gender: G): string {
  if (ups === 0 && downs === 0) return 'You';
  if (downs === 0) {
    const base = pick(gender, 'mother', 'father', 'parent');
    if (ups === 1) return cap(base);
    if (ups === 2) return cap(`grand${base}`);
    return cap(`${'great-'.repeat(ups - 2)}grand${base}`);
  }
  if (ups === 0) {
    const base = pick(gender, 'daughter', 'son', 'child');
    if (downs === 1) return cap(base);
    if (downs === 2) return cap(`grand${base === 'child' ? 'child' : base}`);
    return cap(`${'great-'.repeat(downs - 2)}grand${base}`);
  }
  if (ups === 1 && downs === 1) return cap(pick(gender, 'sister', 'brother', 'sibling'));
  if (downs === 1) {
    const base = pick(gender, 'aunt', 'uncle', 'aunt or uncle');
    return cap(ups === 2 ? base : `${'great-'.repeat(ups - 2)}${base === 'aunt or uncle' ? 'aunt or uncle' : base}`);
  }
  if (ups === 1) {
    const base = pick(gender, 'niece', 'nephew', 'niece or nephew');
    return cap(downs === 2 ? base : `${'great-'.repeat(downs - 2)}${base}`);
  }
  const degree = Math.min(ups, downs) - 1;
  const removed = Math.abs(ups - downs);
  const ord = ORDINAL[degree] ?? `${degree}th`;
  return cap(`${ord} cousin${removed ? `, ${removed === 1 ? 'once' : removed === 2 ? 'twice' : `${removed} times`} removed` : ''}`);
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Compute the term for the specific, culturally named patterns. */
function namedTerm(c: TermContext): string | null {
  const { chain, moves, target, locale } = c;
  const t = g(target);
  const at = (i: number) => chain[i];
  const W = (slot: string) => word(locale, slot);
  const viaFather = () => g(at(1)) === 'm';
  const viaMother = () => g(at(1)) === 'f';
  const side = (): 'p' | 'm' | null => (viaFather() ? 'p' : viaMother() ? 'm' : null);

  switch (moves) {
    case 'U':
      return W(pick(t, 'mother', 'father', 'parent'));
    case 'D':
      return W(pick(t, 'daughter', 'son', 'child'));
    case 'P':
      return W(pick(t, 'wife', 'husband', 'partner'));
    case 'B': {
      const o = older(target, c.self);
      if (o === true) return W(pick(t, 'olderSister', 'olderBrother', 'sibling'));
      return W(pick(t, 'sister', 'brother', 'sibling'));
    }
    case 'UU': {
      const s = side();
      if (!s || t === 'x') return W('grandparent');
      return W(`${s}${t === 'f' ? 'Grandmother' : 'Grandfather'}`);
    }
    case 'UUU': {
      const s = side();
      if (!s || t === 'x') return W('greatGrandparent');
      return W(`${s}${t === 'f' ? 'GreatGrandmother' : 'GreatGrandfather'}`);
    }
    case 'DD': {
      const mid = g(at(1));
      if (mid === 'x' || t === 'x') return W('grandchild');
      return W(`${mid === 'f' ? 'daughters' : 'sons'}${t === 'f' ? 'Daughter' : 'Son'}`);
    }
    case 'UB': {
      // Parent's sibling.
      const s = side();
      if (!s || t === 'x') return W('auntOrUncle');
      if (s === 'p' && t === 'm') {
        const o = older(target, at(1));
        return W(o === true ? 'fOlderBrother' : o === false ? 'fYoungerBrother' : 'fBrother');
      }
      if (s === 'p') return W('fSister');
      return W(t === 'm' ? 'mBrother' : 'mSister');
    }
    case 'UBP': {
      // Parent's sibling's partner.
      const s = side();
      const sib = at(2);
      const sg = g(sib);
      if (!s || sg === 'x') return W(pick(t, 'auntOrUncle', 'auntOrUncle', 'auntOrUncle'));
      if (s === 'p' && sg === 'm') {
        const o = older(sib, at(1));
        return W(o === true ? 'fOlderBrotherWife' : o === false ? 'fYoungerBrotherWife' : 'fBrotherWife');
      }
      if (s === 'p') return W('fSisterHusband');
      return W(sg === 'm' ? 'mBrotherWife' : 'mSisterHusband');
    }
    case 'UBD': {
      // First cousin — named by which parent's which sibling.
      const s = side();
      const sg = g(at(2));
      if (!s || sg === 'x' || t === 'x') return W('cousin');
      const key = `${s === 'p' ? 'f' : 'm'}${sg === 'm' ? 'Brother' : 'Sister'}Child${t === 'f' ? 'F' : 'M'}`;
      return W(key);
    }
    case 'BD': {
      const sg = g(at(1));
      if (sg === 'x' || t === 'x') return W('niblingX');
      return W(`${sg === 'm' ? 'brothers' : 'sisters'}${t === 'f' ? 'Daughter' : 'Son'}`);
    }
    case 'BP': {
      const sg = g(at(1));
      if (sg === 'm' && t === 'f') return W('brothersWife');
      if (sg === 'f' && t === 'm') return W('sistersHusband');
      return W('siblingInLaw');
    }
    case 'PU':
      return W(pick(t, 'motherInLaw', 'fatherInLaw', 'parentInLaw'));
    case 'PB': {
      const pg = g(at(1));
      if (pg === 'f') return W(pick(t, 'wifesSister', 'wifesBrother', 'siblingInLaw'));
      if (pg === 'm') {
        if (t === 'f') return W('husbandsSister');
        if (t === 'm') {
          const o = older(target, at(1));
          return W(o === true ? 'husbandsOlderBrother' : o === false ? 'husbandsYoungerBrother' : 'husbandsBrother');
        }
      }
      return W('siblingInLaw');
    }
    case 'DP':
      return W(pick(t, 'daughterInLaw', 'sonInLaw', 'childInLaw'));
    case 'UP':
      // Parent's partner who is not also a parent (step-parent).
      return W(pick(t, 'stepMother', 'stepFather', 'stepParent'));
    default:
      return null;
  }
}

const MOVE_EN: Record<Move, [string, string, string]> = {
  U: ['mother', 'father', 'parent'],
  D: ['daughter', 'son', 'child'],
  B: ['sister', 'brother', 'sibling'],
  P: ['wife', 'husband', 'partner'],
};

/** "your father's sister's son" */
function explain(chain: KinPerson[], moves: string): string {
  if (!moves) return 'you';
  const parts: string[] = [];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i] as Move;
    const person = chain[i + 1];
    const [f, ma, x] = MOVE_EN[m];
    parts.push(pick(g(person), f, ma, x));
  }
  return 'your ' + parts.join('’s ');
}

/** Re-derive the chain of people for a normalised move string. */
function chainForNormalised(steps: PathStep[], people: Map<string, KinPerson>, selfId: string): KinPerson[] {
  const raw: { move: Move; id: string }[] = steps.map((s) => ({ move: s.move, id: s.personId }));
  // Collapse U,D pairs (via a shared parent) into one B step landing on the D target.
  const out: { move: Move; id: string }[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].move === 'U' && raw[i + 1]?.move === 'D') {
      out.push({ move: 'B', id: raw[i + 1].id });
      i++;
    } else {
      out.push(raw[i]);
    }
  }
  const chain = [people.get(selfId)!, ...out.map((s) => people.get(s.id)!)];
  return chain;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

export function relate(graph: KinGraph, fromId: string, toId: string, opts: RelateOptions = {}): Relation | null {
  const locale = opts.locale ?? 'hi';
  const people = new Map(graph.people.map((p) => [p.id, p]));
  if (!people.has(fromId) || !people.has(toId)) return null;
  const adj = buildAdjacency(graph, opts);
  const steps = shortestPath(adj, fromId, toId);
  if (!steps) return null;

  const rawMoves = steps.map((s) => s.move).join('');
  const moves = normaliseMoves(rawMoves);
  const chain = chainForNormalised(steps, people, fromId);
  const self = people.get(fromId)!;
  const target = people.get(toId)!;

  // Step-parent detection: "UP" where the partner is not also a parent of self.
  let effectiveMoves = moves;
  if (moves === 'UP') {
    const isAlsoParent = graph.edges.some(
      (e) => e.type === 'parent' && e.from === toId && e.to === fromId && (e.status ?? 'verified') !== 'disputed',
    );
    if (isAlsoParent) effectiveMoves = 'U';
  }

  const ctx: TermContext = { self, target, chain, moves: effectiveMoves, locale };
  let term = namedTerm(ctx);
  if (!term) {
    // Generic: blood relation of the form U^a B? D^b.
    const m = /^(U*)(B?)(D*)$/.exec(effectiveMoves);
    if (m) {
      const ups = m[1].length + (m[2] ? 1 : 0);
      const downs = m[3].length + (m[2] ? 1 : 0);
      term = genericEnglish(ups, downs, g(target));
    } else {
      term = 'Family by marriage';
    }
  }

  const qualifiers = Array.from(new Set(steps.map((s) => s.qualifier).filter((q) => q !== 'biological')));
  const blood = !effectiveMoves.includes('P');
  return {
    fromId,
    toId,
    path: [fromId, ...steps.map((s) => s.personId)],
    steps,
    moves: effectiveMoves,
    term,
    explanation: explain(chain, effectiveMoves === 'U' && moves === 'UP' ? 'U' : moves),
    commonAncestors: blood ? commonAncestors(graph, fromId, toId, opts) : [],
    qualifiers,
    includesUnverified: steps.some((s) => s.status !== 'verified'),
  };
}

/**
 * Possible duplicate people — same normalised name AND same birth year (when
 * both present). Never merges automatically: returns candidates for human
 * review. Deliberately does NOT match on surname alone, location or religion.
 */
export function duplicateCandidates(people: KinPerson[]): [string, string][] {
  const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ').trim();
  const out: [string, string][] = [];
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i];
      const b = people[j];
      if (norm(a.name) !== norm(b.name)) continue;
      if (a.birthYear && b.birthYear && a.birthYear !== b.birthYear) continue;
      out.push([a.id, b.id]);
    }
  }
  return out;
}
