import { Inter, Inter_Tight } from 'next/font/google';

/*
 * One type family across the whole site: Inter Tight for headings, Inter for
 * text. The legacy CSS variable names (--font-cormorant for headings,
 * --font-jost for body) are kept so every older page switches to the new type
 * without per-page edits.
 */
export const cormorant = Inter_Tight({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const jost = Inter({
  subsets: ['latin'],
  variable: '--font-jost',
  display: 'swap',
});

export const directionFontVars = '';
