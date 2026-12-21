/**
 * A person's picture: their photo when one exists (lib/photos.ts), otherwise
 * a calm monogram of their initials. Never an illustration, and nothing is
 * inferred from a person's name beyond its initials.
 */
import { personPhoto } from '@/lib/photos';

export interface PortraitPerson {
  id: string;
  name?: string;
  photoUrl?: string | null;
}

// Soft, warm neutrals for monograms (text colour passes AA on each).
const TONES = [
  ['#F3E6DF', '#7A2E1C'], ['#EDE7DF', '#4A3F33'], ['#E6ECE6', '#2F4A3A'],
  ['#E9E6EF', '#3D3552'], ['#F1EAD9', '#5C4410'], ['#E4EBEF', '#284152'],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function initialsOf(name = ''): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export default function Portrait({
  person, size = 48, ring = false, label,
}: { person: PortraitPerson; size?: number; ring?: boolean; label?: string }) {
  const src = person.photoUrl ?? personPhoto(person.id);
  const ringStyle = ring ? { boxShadow: '0 0 0 2px var(--bg), 0 0 0 4px var(--primary)' } : {};
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={label ?? ''} width={size} height={size} loading="lazy"
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', display: 'block', flex: 'none', ...ringStyle }} />
    );
  }
  const [bg, fg] = TONES[hash(person.id) % TONES.length];
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{
        width: size, height: size, borderRadius: '50%', background: bg, color: fg, flex: 'none',
        display: 'inline-grid', placeItems: 'center', fontFamily: 'var(--font-display)', fontWeight: 600,
        fontSize: Math.max(11, Math.round(size * 0.36)), letterSpacing: '-0.02em', lineHeight: 1, userSelect: 'none', ...ringStyle,
      }}>
      {initialsOf(person.name)}
    </span>
  );
}
