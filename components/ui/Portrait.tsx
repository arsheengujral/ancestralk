/**
 * Illustrated portrait placeholder for FICTIONAL sample people (demo and design
 * previews). Deterministic flat-vector style; skin tones drawn from a broad,
 * warm South-Asian range. Real members see their own uploaded photo — this is
 * never used to represent a real person.
 *
 * Gender, when unknown, gives a neutral hairstyle. Nothing is inferred from a
 * person's name.
 */
import type { Gender } from '@/lib/kinship';

const SKIN = ['#8D5A3B', '#A86B45', '#C68A5E', '#B97A52', '#7A4A2E', '#D4A27A', '#9C6440'];
const HAIR_DARK = ['#1C1410', '#2A1C14', '#151515', '#3A2618'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export interface PortraitPerson {
  id: string;
  gender?: Gender;
  birthYear?: number;
  hue?: number;
}

export default function Portrait({
  person, size = 48, ring = false, label,
}: { person: PortraitPerson; size?: number; ring?: boolean; label?: string }) {
  const h = hash(person.id);
  const skin = SKIN[h % SKIN.length];
  const age = person.birthYear ? 2026 - person.birthYear : 40;
  const elder = age >= 62;
  const child = age < 13;
  const hair = elder ? (h % 2 ? '#D9D4CC' : '#BDB6AC') : HAIR_DARK[h % HAIR_DARK.length];
  const hue = person.hue ?? (h % 360);
  const bg = `hsl(${hue} 55% 86%)`;
  const cloth = `hsl(${(hue + 25) % 360} 45% ${elder ? 42 : 48}%)`;
  const g = person.gender;
  const glasses = elder || h % 5 === 0;
  const faceY = child ? 46 : 42;
  const faceR = child ? 15 : 14;

  return (
    <svg
      width={size} height={size} viewBox="0 0 100 100" className="ui-avatar"
      role="img" aria-label={label ?? 'Illustrated portrait'}
      style={ring ? { boxShadow: '0 0 0 3px var(--bg), 0 0 0 5px var(--accent)' } : undefined}
    >
      <rect width="100" height="100" fill={bg} />
      {/* back hair */}
      {g === 'female' && !elder && <path d={`M${50 - faceR - 5} ${faceY} q0 -22 ${faceR + 5} -22 q${faceR + 5} 0 ${faceR + 5} 22 v26 h-${(faceR + 5) * 2} z`} fill={hair} />}
      {g === 'female' && elder && <circle cx="50" cy={faceY - 17} r="8" fill={hair} />}
      {g !== 'female' && g !== 'male' && <path d={`M${50 - faceR - 3} ${faceY + 4} q0 -24 ${faceR + 3} -24 q${faceR + 3} 0 ${faceR + 3} 24 v6 h-${(faceR + 3) * 2} z`} fill={hair} />}
      {/* body */}
      <path d={`M18 100 q2 -28 32 -30 q30 2 32 30 z`} fill={cloth} />
      <path d={`M44 71 l6 8 l6 -8`} fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="2" />
      {/* neck + face */}
      <rect x="44" y={faceY + 8} width="12" height="14" rx="5" fill={skin} />
      <ellipse cx="50" cy={faceY} rx={faceR} ry={faceR + 2} fill={skin} />
      {/* front hair */}
      {g === 'male' && <path d={`M${50 - faceR} ${faceY - 3} q2 -15 ${faceR} -15 q${faceR - 2} 0 ${faceR} 15 q-6 -8 -${faceR} -8 q-${faceR - 6} 0 -${faceR} 8z`} fill={hair} />}
      {g === 'female' && <path d={`M${50 - faceR} ${faceY - 2} q1 -16 ${faceR} -16 q${faceR} 0 ${faceR} 16 q-4 -10 -${faceR} -9 q-${faceR - 4} -1 -${faceR} 9z`} fill={hair} />}
      {g !== 'female' && g !== 'male' && <path d={`M${50 - faceR} ${faceY - 1} q2 -15 ${faceR} -15 q${faceR - 2} 0 ${faceR} 15 q-8 -9 -${faceR} -9 q-${faceR - 8} 0 -${faceR} 9z`} fill={hair} />}
      {/* features */}
      <circle cx="44.5" cy={faceY + 1} r="1.6" fill="#1b1b1b" />
      <circle cx="55.5" cy={faceY + 1} r="1.6" fill="#1b1b1b" />
      <path d={`M45 ${faceY + 8} q5 4 10 0`} fill="none" stroke="#3a1f14" strokeWidth="1.6" strokeLinecap="round" />
      {glasses && (
        <g fill="none" stroke="#2b2b2b" strokeWidth="1.3">
          <circle cx="44.5" cy={faceY + 1} r="4.2" /><circle cx="55.5" cy={faceY + 1} r="4.2" />
          <path d={`M48.7 ${faceY + 1} h2.6`} />
        </g>
      )}
    </svg>
  );
}
