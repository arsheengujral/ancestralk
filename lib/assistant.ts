import { QUESTIONS, QUICK_QUESTIONS } from './questions';

/**
 * The AI profile assistant (#21). The assistant interviews the user in natural
 * conversation and extracts structured profile data as it goes. This module
 * defines the shared shape of that extraction, a human-readable field guide for
 * the model, and a deterministic fallback interview for when no AI key is set.
 */

export interface AssistantExtract {
  name?: string;
  year?: string; // birth year
  town?: string; // where they grew up / are from
  known?: string; // known for in the family
  relationshipStatus?: string;
  who?: string; // relationship of the person being recorded (mother, father, myself, ...)
  answers?: Record<string, string>; // keyed by QUESTIONS / QUICK_QUESTIONS id
  milestones?: { type: string; year: string; detail: string }[];
  socials?: Record<string, string>;
}

export interface AssistantTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Relationship options the assistant can set for `who`. */
export const WHO_VALUES = [
  'myself', 'mother', 'father', 'sister', 'brother', 'grandparent',
  'spouse', 'child', 'aunt_uncle', 'cousin', 'someone',
];

/** A compact, always-in-sync description of every field the model may fill. */
export function fieldGuide(): string {
  const q = QUESTIONS.map((x) => `  - answers["${x.id}"]: ${x.label}`).join('\n');
  const quick = QUICK_QUESTIONS.map((x) => `  - answers["${x.id}"]: ${x.label}`).join('\n');
  return [
    'Top-level fields:',
    '  - who: who this profile is FOR, one of: ' + WHO_VALUES.join(', '),
    '  - name: their full name',
    '  - year: their birth year (e.g. "1948")',
    '  - town: where they are from / grew up',
    '  - known: what they are known for in the family (short phrase)',
    '  - relationshipStatus: one of Single / In a relationship / Married / Divorced / Widowed (optional)',
    '  - milestones: array of { type, year, detail } for major life events',
    '  - socials: object of { linkedin, instagram, facebook, x, youtube, website, other }',
    '',
    'Life-story answers (answers[...] by id):',
    q,
    '',
    'Quick one-line favourites (answers[...] by id):',
    quick,
  ].join('\n');
}

/**
 * Deterministic fallback interview (no AI key). An ordered list of questions the
 * assistant asks in turn; each maps the user's answer to a field via `apply`.
 */
export interface FallbackStep {
  ask: string;
  apply: (value: string, into: AssistantExtract) => void;
}

export const FALLBACK_PLAN: FallbackStep[] = [
  { ask: "Hello — I'd love to help you capture someone's story. Who is this profile for? (for example: my mother, my father, myself, my grandparent)", apply: (v, e) => { e.who = matchWho(v); } },
  { ask: "Lovely. What's their full name?", apply: (v, e) => { e.name = v; } },
  { ask: 'And what year were they born?', apply: (v, e) => { e.year = (v.match(/\d{4}/)?.[0]) ?? v; } },
  { ask: 'Where are they from, or where did they grow up?', apply: (v, e) => { e.town = v; } },
  { ask: 'What were they best known for in the family?', apply: (v, e) => { e.known = v; e.answers = { ...e.answers, knownfor: v }; } },
  { ask: 'What did they mainly do — their work or role in life?', apply: (v, e) => { e.answers = { ...e.answers, work: v }; } },
  { ask: 'What values did they live by?', apply: (v, e) => { e.answers = { ...e.answers, values: v }; } },
  { ask: 'What is the family most proud of about them?', apply: (v, e) => { e.answers = { ...e.answers, proud: v }; } },
  { ask: 'Share a favourite memory of them.', apply: (v, e) => { e.answers = { ...e.answers, memory: v }; } },
  { ask: 'In three words, how would you describe them?', apply: (v, e) => { e.answers = { ...e.answers, q_three_words: v }; } },
  { ask: "One piece of advice they'd give future generations?", apply: (v, e) => { e.answers = { ...e.answers, q_advice: v }; } },
];

function matchWho(v: string): string {
  const s = v.toLowerCase();
  if (/mother|mum|mom|ma\b/.test(s)) return 'mother';
  if (/father|dad|papa/.test(s)) return 'father';
  if (/sister/.test(s)) return 'sister';
  if (/brother/.test(s)) return 'brother';
  if (/grand/.test(s)) return 'grandparent';
  if (/wife|husband|spouse|partner/.test(s)) return 'spouse';
  if (/son|daughter|child|kid/.test(s)) return 'child';
  if (/aunt|uncle/.test(s)) return 'aunt_uncle';
  if (/cousin/.test(s)) return 'cousin';
  if (/myself|\bme\b|my own/.test(s)) return 'myself';
  return 'someone';
}
