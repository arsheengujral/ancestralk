/**
 * Central brand configuration. "Ancestralk" is a TEMPORARY working name: the
 * product name, mark, tagline and default palette are read from here (and can
 * be overridden by NEXT_PUBLIC_BRAND_* env vars) so a rename touches one file.
 */
export const BRAND = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'Ancestralk',
  /** Emotional tagline — fixed by the founder. Do not edit casually. */
  tagline: 'No one in your family should ever be forgotten.',
  positioning: 'Preserve the past. Celebrate the present. Connect future generations.',
  /** Short descriptor used in nav and meta. */
  descriptor: 'A private home for your family',
  /** Default design direction until one is approved: see lib/design/directions.ts */
  defaultDirection: (process.env.NEXT_PUBLIC_BRAND_DIRECTION || 'aangan') as DirectionId,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '',
} as const;

export type DirectionId = 'aangan' | 'utsav' | 'noor';
