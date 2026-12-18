import { describe, it, expect } from 'vitest';
import { relate, commonAncestors, normaliseMoves, duplicateCandidates, type KinGraph } from '@/lib/kinship';
import { SAMPLE_GRAPH } from '@/lib/sampleFamily';

const t = (to: string, from = 'arjun', locale: 'hi' | 'en' | 'pa' | 'ta' = 'hi') =>
  relate(SAMPLE_GRAPH, from, to, { locale })?.term;

describe('kinship terms (Hindi default)', () => {
  it('parents and grandparents by side', () => {
    expect(t('rajesh')).toBe('Papa');
    expect(t('sunita')).toBe('Maa');
    expect(t('kamala')).toBe('Dadi');
    expect(t('hari')).toBe('Dada');
    expect(t('shanti')).toBe('Nani');
  });

  it("parent's siblings: Chacha vs Tau uses known birth years", () => {
    // Vikram (1966) is younger than Rajesh (1961) → Chacha
    expect(t('vikram')).toBe('Chacha');
    expect(t('kavita')).toBe('Bua');
    expect(t('anil')).toBe('Mama');
    expect(t('neha')).toBe('Chachi');
  });

  it('cousins named by branch', () => {
    expect(t('rohan')).toBe('Chachera Bhai');
  });

  it('siblings, older/younger', () => {
    expect(t('priya')).toBe('Behen'); // Priya younger than Arjun
    expect(t('arjun', 'priya')).toBe('Bhaiya'); // Arjun older than Priya
  });

  it('in-laws and partners', () => {
    expect(t('meera')).toBe('Patni');
    expect(t('meera', 'priya')).toBe('Bhabhi');
    expect(t('sunita', 'meera')).toBe('Saas');
    expect(t('meera', 'sunita')).toBe('Bahu');
  });

  it('descendants', () => {
    expect(t('anaya')).toBe('Beti');
    expect(t('anaya', 'rajesh')).toBe('Poti');
    expect(t('anaya', 'priya')).toBe('Bhatiji');
  });

  it('nephew from the uncle’s side', () => {
    expect(t('arjun', 'vikram')).toBe('Bhatija');
    expect(t('arjun', 'anil')).toBe('Bhanja');
  });
});

describe('regional and English vocabularies', () => {
  it('Punjabi', () => {
    expect(t('kavita', 'arjun', 'pa')).toBe('Bhua');
    expect(t('anil', 'arjun', 'pa')).toBe('Mama');
  });
  it('Tamil', () => {
    expect(t('vikram', 'arjun', 'ta')).toBe('Chithappa');
    expect(t('kamala', 'arjun', 'ta')).toBe('Paati');
  });
  it('English falls back sensibly', () => {
    expect(t('kamala', 'arjun', 'en')).toBe('Grandmother (father’s side)');
    expect(t('rohan', 'arjun', 'en')).toBe('Cousin');
  });
  it('Generic cousin degrees for distant relatives', () => {
    // Anaya → Rohan: U U B D  = first cousin once removed
    expect(t('rohan', 'anaya', 'en')).toBe('First cousin, once removed');
  });
});

describe('graph mechanics', () => {
  it('returns a renderable path and explanation', () => {
    const r = relate(SAMPLE_GRAPH, 'arjun', 'rohan')!;
    expect(r.path[0]).toBe('arjun');
    expect(r.path[r.path.length - 1]).toBe('rohan');
    expect(r.explanation).toBe('your father’s brother’s son');
    expect(r.moves).toBe('UBD');
  });

  it('finds the common ancestors (both grandparents)', () => {
    expect(commonAncestors(SAMPLE_GRAPH, 'arjun', 'rohan').sort()).toEqual(['hari', 'kamala']);
  });

  it('no common ancestor for in-laws', () => {
    expect(relate(SAMPLE_GRAPH, 'arjun', 'meera')!.commonAncestors).toEqual([]);
  });

  it('normalises up-down into sibling', () => {
    expect(normaliseMoves('UUDD')).toBe('UBD');
  });

  it('returns null for unknown or disconnected people', () => {
    expect(relate(SAMPLE_GRAPH, 'arjun', 'nobody')).toBeNull();
    const g: KinGraph = { people: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], edges: [] };
    expect(relate(g, 'a', 'b')).toBeNull();
  });
});

describe('inclusive family structures', () => {
  it('never guesses gender: neutral terms when unknown', () => {
    const g: KinGraph = {
      people: [{ id: 'me', name: 'Sam' }, { id: 'p', name: 'Kiran' }, { id: 'gp', name: 'Ira' }],
      edges: [{ from: 'p', to: 'me', type: 'parent' }, { from: 'gp', to: 'p', type: 'parent' }],
    };
    expect(relate(g, 'me', 'gp', { locale: 'hi' })!.term).toBe('Grandparent');
    expect(relate(g, 'me', 'p', { locale: 'en' })!.term).toBe('Parent');
  });

  it('adoption and step relations are recorded as qualifiers, not hidden', () => {
    const g: KinGraph = {
      people: [
        { id: 'c', name: 'Child', gender: 'female' },
        { id: 'm', name: 'Mother', gender: 'female' },
        { id: 's', name: 'Stepdad', gender: 'male' },
      ],
      edges: [
        { from: 'm', to: 'c', type: 'parent', qualifier: 'adoptive' },
        { from: 'm', to: 's', type: 'partner' },
      ],
    };
    const mom = relate(g, 'c', 'm', { locale: 'en' })!;
    expect(mom.term).toBe('Mother');
    expect(mom.qualifiers).toEqual(['adoptive']);
    expect(relate(g, 'c', 's', { locale: 'en' })!.term).toBe('Stepfather');
  });

  it('disputed relationships are excluded unless requested', () => {
    const g: KinGraph = {
      people: [{ id: 'a', name: 'A', gender: 'male' }, { id: 'b', name: 'B', gender: 'male' }],
      edges: [{ from: 'b', to: 'a', type: 'parent', status: 'disputed' }],
    };
    expect(relate(g, 'a', 'b')).toBeNull();
    const r = relate(g, 'a', 'b', { includeDisputed: true, locale: 'en' })!;
    expect(r.term).toBe('Father');
    expect(r.includesUnverified).toBe(true);
  });
});

describe('duplicate detection', () => {
  it('flags same name + same year, never surname-only', () => {
    const d = duplicateCandidates([
      { id: '1', name: 'Kamala Devi Sharma', birthYear: 1938 },
      { id: '2', name: 'kamala devi  sharma', birthYear: 1938 },
      { id: '3', name: 'Rajesh Sharma', birthYear: 1961 },
      { id: '4', name: 'Kamala Devi Sharma', birthYear: 1950 },
    ]);
    expect(d).toEqual([['1', '2']]);
  });
});
