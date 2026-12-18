/** FICTIONAL rich profile + appreciation-book content for Kamala Devi Sharma (Dadi). */
import type { SceneKind } from '@/components/ui/Scene';

export const KAMALA = {
  id: 'kamala',
  headline: 'Tailor, pickle-maker, keeper of every family secret worth keeping.',
  favourites: [
    { label: 'Song', value: 'Lag Jaa Gale' }, { label: 'Food', value: 'Kachori-sabzi on Sunday' },
    { label: 'Festival', value: 'Sankranti — for the kites' }, { label: 'Film', value: 'Guide (1965)' },
    { label: 'Place', value: 'Dashashwamedh Ghat at dawn' }, { label: 'Saying', value: '“Sui mein dhaaga, ghar mein pyaar.”' },
  ],
  threeWords: ['Patient', 'Witty', 'Unshakeable'],
  dreams: ['See Anaya dance at her first Kathak recital', 'Visit Priya in London — “once, before the knees give up”'],
  timeline: [
    { year: '1938', title: 'Born in Varanasi', note: 'Youngest of five, in a house near the ghats.' },
    { year: '1956', title: 'Married Hari Prasad', note: 'He recited a Sanskrit shloka instead of a speech.' },
    { year: '1961', title: 'Rajesh is born', note: 'Followed by Kavita (1963) and Vikram (1966).' },
    { year: '1972', title: 'Opens a tailoring business', note: 'From the verandah, with one Singer machine.' },
    { year: '2003', title: 'Moves to Delhi', note: 'The Singer machine came too.' },
    { year: '2019', title: 'Becomes a great-grandmother', note: 'Anaya is born in Bengaluru.' },
  ],
  testimonials: [
    { from: 'priya', text: 'She taught me that you can be soft-spoken and still be the strongest person in the room.' },
    { from: 'vikram', text: 'Every recipe at Sharma Sweets started as an argument with Amma. She usually won.' },
    { from: 'meera', text: 'She welcomed me into this family with a hand-stitched shawl and a list of everyone’s birthdays.' },
    { from: 'rohan', text: 'Dadi tastes one spoon of anything and tells you exactly what’s missing. Usually salt. Sometimes patience.' },
  ],
  voiceNotes: [
    { title: 'How Dada ji proposed (he didn’t)', seconds: 142, language: 'Hindi' },
    { title: 'Blessing for Anaya’s 7th birthday', seconds: 38, language: 'Hindi' },
    { title: 'Aam ka achaar — the full method', seconds: 94, language: 'Hindi' },
  ],
};

export interface BookPage {
  kind: 'cover' | 'dedication' | 'chapter' | 'quote' | 'photo' | 'voices' | 'timeline' | 'end';
  title?: string;
  body?: string;
  scene?: SceneKind;
  attribution?: string;
  items?: { who: string; text: string }[];
}

export const APPRECIATION_BOOK = {
  title: 'Dadi at 88',
  subtitle: 'Through the eyes of those who love you',
  for: 'Kamala Devi Sharma',
  contributors: 11,
  pages: [
    { kind: 'cover' },
    { kind: 'dedication', body: 'For Dadi — who stitched this family together, one shawl, one jar of achaar, one story at a time. From all eleven of us, with love.' },
    { kind: 'chapter', title: 'Chapter 1 · Varanasi, 1938', body: 'She was the youngest of five, born in a narrow house a short walk from the ghats. Her earliest memory, she says, is the sound of temple bells mixing with her mother’s sewing machine — “two kinds of prayer.”\n\nBy twelve she could hem a sari faster than her older sisters. By sixteen she was mending clothes for half the lane.' },
    { kind: 'photo', scene: 'kite', title: 'Sankranti on the rooftop', body: 'Every January the whole family gathered on the Varanasi rooftop. Dada ji flew the kites; Dadi held the manjha and the opinions.' },
    { kind: 'quote', body: 'Sui mein dhaaga, ghar mein pyaar.', attribution: 'Kamala Devi Sharma — “Thread in the needle, love in the home.”' },
    { kind: 'voices', title: 'What we admire about you', items: [
      { who: 'Priya', text: 'You can be soft-spoken and still be the strongest person in the room.' },
      { who: 'Vikram', text: 'Every recipe at Sharma Sweets started as an argument with you. You usually won.' },
      { who: 'Meera', text: 'You welcomed me with a hand-stitched shawl and a list of everyone’s birthdays.' },
    ] },
    { kind: 'timeline', title: 'A life in moments' },
    { kind: 'photo', scene: 'kitchen', title: 'The achaar summers', body: 'Jars lined up on the terrace every May. Nobody was allowed to touch them for two weeks. Everybody did.' },
    { kind: 'end', body: 'This book keeps growing. Add a memory for Dadi any time — new pages appear in the online edition.' },
  ] as BookPage[],
};
