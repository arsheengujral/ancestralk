import type { KinGraph, KinPerson } from '@/lib/kinship';

/**
 * The Sharma Family — FICTIONAL sample data for demo mode, design previews and
 * tests. Every name, date, place and story here is invented. It must never be
 * mixed with real customer data.
 *
 * Four generations, both maternal and paternal sides, a relative abroad, a
 * minor, and a late grandparent — so every profile state can be demonstrated.
 */

export type ProfileState = 'claimed' | 'unclaimed' | 'minor' | 'deceased';

export interface SamplePerson extends KinPerson {
  preferredName?: string;
  city: string;
  country: string;
  hometown?: string;
  profession?: string;
  bio: string;
  state: ProfileState;
  deathYear?: number;
  /** Gradient used for the illustrated avatar placeholder. */
  hue: number;
  interests: string[];
  languages: string[];
}

export const SAMPLE_FAMILY_NAME = 'The Sharma Family';
export const SAMPLE_ME = 'arjun';

export const SAMPLE_PEOPLE: SamplePerson[] = [
  { id: 'hari', name: 'Hari Prasad Sharma', preferredName: 'Dada ji', gender: 'male', birthYear: 1934, deathYear: 2011,
    city: 'Varanasi', country: 'India', hometown: 'Varanasi', profession: 'Sanskrit teacher',
    bio: 'Taught Sanskrit at a ghat-side school for 38 years. Known for his morning walks and terrible puns.',
    state: 'deceased', hue: 28, interests: ['Poetry', 'Chess'], languages: ['Hindi', 'Sanskrit'] },
  { id: 'kamala', name: 'Kamala Devi Sharma', preferredName: 'Dadi', gender: 'female', birthYear: 1938,
    city: 'Delhi', country: 'India', hometown: 'Varanasi', profession: 'Homemaker & tailor',
    bio: 'Ran a tailoring business from the verandah for three decades. Still makes the best aam ka achaar in the family.',
    state: 'claimed', hue: 340, interests: ['Pickling', 'Bhajans', 'Embroidery'], languages: ['Hindi', 'Bhojpuri'] },
  { id: 'shanti', name: 'Shanti Verma', preferredName: 'Nani', gender: 'female', birthYear: 1942,
    city: 'Jaipur', country: 'India', hometown: 'Ajmer', profession: 'Retired school principal',
    bio: 'First woman principal in her district. Reads two newspapers a day and argues with both.',
    state: 'unclaimed', hue: 200, interests: ['Gardening', 'Crosswords'], languages: ['Hindi', 'Marwari', 'English'] },
  { id: 'rajesh', name: 'Rajesh Sharma', preferredName: 'Papa', gender: 'male', birthYear: 1961,
    city: 'Delhi', country: 'India', hometown: 'Varanasi', profession: 'Civil engineer (retired)',
    bio: 'Built bridges in four states. Now builds an impressive balcony garden and an even more impressive WhatsApp forward collection.',
    state: 'claimed', hue: 160, interests: ['Gardening', 'Old Hindi films', 'Cricket'], languages: ['Hindi', 'English'] },
  { id: 'kavita', name: 'Kavita Mehta', preferredName: 'Bua', gender: 'female', birthYear: 1963,
    city: 'Pune', country: 'India', hometown: 'Varanasi', profession: 'Kathak teacher',
    bio: 'Has taught Kathak to over 600 students. Insists everyone dance at every wedding.',
    state: 'claimed', hue: 300, interests: ['Kathak', 'Travel'], languages: ['Hindi', 'Marathi', 'English'] },
  { id: 'vikram', name: 'Vikram Sharma', preferredName: 'Chacha', gender: 'male', birthYear: 1966,
    city: 'Lucknow', country: 'India', hometown: 'Varanasi', profession: 'Runs Sharma Sweets',
    bio: 'Third-generation owner of Sharma Sweets. Opinions on jalebi crispness are not negotiable.',
    state: 'claimed', hue: 40, interests: ['Food', 'Business', 'Kite flying'], languages: ['Hindi', 'Urdu'] },
  { id: 'neha', name: 'Neha Sharma', preferredName: 'Chachi', gender: 'female', birthYear: 1970,
    city: 'Lucknow', country: 'India', hometown: 'Kanpur', profession: 'Chartered accountant',
    bio: 'Keeps the family business — and the family WhatsApp group — in order.',
    state: 'claimed', hue: 260, interests: ['Finance', 'Book club'], languages: ['Hindi', 'English'] },
  { id: 'sunita', name: 'Sunita Sharma', preferredName: 'Mummy', gender: 'female', birthYear: 1965,
    city: 'Delhi', country: 'India', hometown: 'Jaipur', profession: 'Botany professor',
    bio: 'Professor of botany for 30 years. Can name every tree on any road trip, whether asked or not.',
    state: 'claimed', hue: 120, interests: ['Botany', 'Classical music', 'Cooking'], languages: ['Hindi', 'Marwari', 'English'] },
  { id: 'anil', name: 'Anil Verma', preferredName: 'Mama', gender: 'male', birthYear: 1962,
    city: 'Dubai', country: 'UAE', hometown: 'Jaipur', profession: 'Logistics manager',
    bio: 'Moved to Dubai in 1994. Video-calls Nani every evening at 7, without fail.',
    state: 'claimed', hue: 190, interests: ['Photography', 'Desert drives'], languages: ['Hindi', 'English', 'Arabic'] },
  { id: 'arjun', name: 'Arjun Sharma', gender: 'male', birthYear: 1988,
    city: 'Bengaluru', country: 'India', hometown: 'Delhi', profession: 'Product designer',
    bio: 'Started this family space so the stories at Dadi’s dinner table would not get lost.',
    state: 'claimed', hue: 12, interests: ['Design', 'Cycling', 'Filter coffee'], languages: ['Hindi', 'English', 'Kannada (learning)'] },
  { id: 'meera', name: 'Meera Nair Sharma', gender: 'female', birthYear: 1990,
    city: 'Bengaluru', country: 'India', hometown: 'Kochi', profession: 'Paediatrician',
    bio: 'Brought Onam sadya to the Sharma family and never looked back.',
    state: 'claimed', hue: 170, interests: ['Carnatic music', 'Running'], languages: ['Malayalam', 'English', 'Hindi'] },
  { id: 'priya', name: 'Priya Sharma', gender: 'female', birthYear: 1992,
    city: 'London', country: 'UK', hometown: 'Delhi', profession: 'Data scientist',
    bio: 'Moved to London for her master’s. Organises the family’s Sunday video calls.',
    state: 'claimed', hue: 320, interests: ['Pottery', 'Bollywood quizzes'], languages: ['Hindi', 'English'] },
  { id: 'rohan', name: 'Rohan Sharma', gender: 'male', birthYear: 1996,
    city: 'Lucknow', country: 'India', hometown: 'Lucknow', profession: 'Pastry chef',
    bio: 'Training to take over Sharma Sweets — with a fusion menu Chacha is still deciding about.',
    state: 'claimed', hue: 30, interests: ['Baking', 'Football'], languages: ['Hindi', 'English'] },
  { id: 'anaya', name: 'Anaya Sharma', gender: 'female', birthYear: 2019,
    city: 'Bengaluru', country: 'India', hometown: 'Bengaluru',
    bio: 'Loves dinosaurs and Dadi’s stories. Profile managed by her parents.',
    state: 'minor', hue: 50, interests: ['Dinosaurs', 'Drawing'], languages: ['English', 'Hindi', 'Malayalam'] },
];

export const SAMPLE_GRAPH: KinGraph = {
  people: SAMPLE_PEOPLE,
  edges: [
    { from: 'hari', to: 'kamala', type: 'partner' },
    { from: 'hari', to: 'rajesh', type: 'parent' }, { from: 'kamala', to: 'rajesh', type: 'parent' },
    { from: 'hari', to: 'kavita', type: 'parent' }, { from: 'kamala', to: 'kavita', type: 'parent' },
    { from: 'hari', to: 'vikram', type: 'parent' }, { from: 'kamala', to: 'vikram', type: 'parent' },
    { from: 'vikram', to: 'neha', type: 'partner' },
    { from: 'vikram', to: 'rohan', type: 'parent' }, { from: 'neha', to: 'rohan', type: 'parent' },
    { from: 'shanti', to: 'sunita', type: 'parent' }, { from: 'shanti', to: 'anil', type: 'parent' },
    { from: 'rajesh', to: 'sunita', type: 'partner' },
    { from: 'rajesh', to: 'arjun', type: 'parent' }, { from: 'sunita', to: 'arjun', type: 'parent' },
    { from: 'rajesh', to: 'priya', type: 'parent' }, { from: 'sunita', to: 'priya', type: 'parent' },
    { from: 'arjun', to: 'meera', type: 'partner' },
    { from: 'arjun', to: 'anaya', type: 'parent' }, { from: 'meera', to: 'anaya', type: 'parent' },
  ],
};

export function samplePerson(id: string): SamplePerson | undefined {
  return SAMPLE_PEOPLE.find((p) => p.id === id);
}

export function displayName(p: { name: string; preferredName?: string }): string {
  return p.preferredName ? `${p.preferredName}` : p.name.split(' ')[0];
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}
