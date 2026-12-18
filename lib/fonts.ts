import { Cormorant_Garamond, Jost, Fraunces, DM_Sans, Bricolage_Grotesque, Manrope, Instrument_Serif, Instrument_Sans } from 'next/font/google';

// Headings — warm literary serif. Matches the prototype's Cormorant Garamond.
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

// Body — quiet, premium sans. Matches the prototype's Jost.
export const jost = Jost({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-jost',
  display: 'swap',
});

// ── Design-direction fonts (new design system; see lib/design/directions.ts) ──

export const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', axes: ['opsz', 'SOFT'] });
export const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dmsans', display: 'swap' });
export const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' });
export const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
export const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-iserif', display: 'swap' });
export const instrumentSans = Instrument_Sans({ subsets: ['latin'], variable: '--font-isans', display: 'swap' });

export const directionFontVars = [fraunces, dmSans, bricolage, manrope, instrumentSerif, instrumentSans]
  .map((f) => f.variable)
  .join(' ');
