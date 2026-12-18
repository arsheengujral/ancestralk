import type { DirectionId } from '@/lib/brand';

export interface Direction {
  id: DirectionId;
  name: string;
  meaning: string;
  oneLiner: string;
  rationale: string;
  bestFor: string;
  risks: string;
  fonts: { display: string; body: string };
  swatches: { name: string; token: string }[];
  treeStyle: 'botanical' | 'radial' | 'generations';
}

export const DIRECTIONS: Direction[] = [
  {
    id: 'aangan',
    name: 'Aangan',
    meaning: 'the open courtyard at the heart of an Indian home',
    oneLiner: 'Warm editorial. Ivory, forest green and coral — like a beautifully designed lifestyle magazine about your own family.',
    rationale:
      'Feels premium and grown-up without being sombre. Big expressive serif headlines carry emotion; a clean sans keeps everything readable for elders. Forest green signals trust and growth; coral brings celebration.',
    bestFor: 'Gifting buyers (30–55), parents and grandparents, the flagship digital book.',
    risks: 'Most "classic" of the three — needs strong photography to avoid feeling quiet.',
    fonts: { display: 'Fraunces', body: 'DM Sans' },
    swatches: [
      { name: 'Ivory', token: '--bg' }, { name: 'Forest', token: '--primary' },
      { name: 'Coral', token: '--accent' }, { name: 'Sage', token: '--tint' }, { name: 'Ink', token: '--fg' },
    ],
    treeStyle: 'botanical',
  },
  {
    id: 'utsav',
    name: 'Utsav',
    meaning: 'celebration, festival',
    oneLiner: 'Joyful and contemporary. Lilac, marigold and plum with bold grotesque type — a family app that feels like a celebration.',
    rationale:
      'The most social and youthful option: confident colour-blocking, playful rounded shapes and expressive type make posting, reacting and celebrating feel fun. Strong fit for Family Connect and Celebrate Someone.',
    bestFor: 'Younger relatives (18–40), group gifts, birthdays and weddings, daily feed use.',
    risks: 'Must be restrained in long-form reading (books, memoirs) so it does not feel loud.',
    fonts: { display: 'Bricolage Grotesque', body: 'Manrope' },
    swatches: [
      { name: 'Lilac', token: '--tint' }, { name: 'Plum', token: '--primary' },
      { name: 'Marigold', token: '--accent' }, { name: 'Blush', token: '--bg-sunken' }, { name: 'Night', token: '--fg' },
    ],
    treeStyle: 'radial',
  },
  {
    id: 'noor',
    name: 'Noor',
    meaning: 'light, radiance',
    oneLiner: 'Cinematic and calm. Deep teal-night, warm light and saffron — a gallery for your family’s best moments.',
    rationale:
      'Dark-first and immersive, so photographs, video and voice feel cinematic. An elegant serif against generous negative space gives a quiet luxury feel; a full light mode keeps it accessible.',
    bestFor: 'Memory Vault, documentaries, voice library, premium Heritage plan.',
    risks: 'Dark-first can read as night-time/serious; the light mode must be equally polished.',
    fonts: { display: 'Instrument Serif', body: 'Instrument Sans' },
    swatches: [
      { name: 'Night teal', token: '--bg' }, { name: 'Warm light', token: '--fg' },
      { name: 'Saffron', token: '--accent' }, { name: 'Sage', token: '--primary' }, { name: 'Slate', token: '--bg-raised' },
    ],
    treeStyle: 'generations',
  },
];

export function getDirection(id: string | undefined | null): Direction {
  return DIRECTIONS.find((d) => d.id === id) ?? DIRECTIONS[0];
}
