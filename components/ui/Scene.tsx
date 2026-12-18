/**
 * Illustrated scene placeholders standing in for family photographs in demo
 * mode and design previews. They are labelled as illustrations; production
 * marketing needs licensed, culturally relevant photography (see
 * docs/DESIGN_DIRECTIONS.md → "Photography").
 */
export type SceneKind = 'diya' | 'chai' | 'kitchen' | 'city' | 'kite' | 'garden' | 'beach' | 'graduation' | 'sweets' | 'wedding';

const LABELS: Record<SceneKind, string> = {
  diya: 'Illustration: diyas lit on a balcony',
  chai: 'Illustration: chai on the verandah',
  kitchen: 'Illustration: jars of pickle in the sun',
  city: 'Illustration: London skyline at dusk',
  kite: 'Illustration: kites over rooftops',
  garden: 'Illustration: balcony garden',
  beach: 'Illustration: backwaters at sunset',
  graduation: 'Illustration: graduation day',
  sweets: 'Illustration: a tray of jalebis',
  wedding: 'Illustration: marigold wedding mandap',
};

export default function Scene({ kind, rounded = true, className, style }: {
  kind: SceneKind; rounded?: boolean; className?: string; style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label={LABELS[kind]}
      className={className} style={{ display: 'block', width: '100%', height: '100%', borderRadius: rounded ? 'var(--radius-sm)' : 0, ...style }}>
      {kind === 'diya' && (<>
        <rect width="400" height="260" fill="#2B1B3D" />
        {[...Array(30)].map((_, i) => <circle key={i} cx={(i * 53) % 400} cy={(i * 37) % 140} r={i % 3 ? 1 : 1.6} fill="#FFE9B0" opacity=".7" />)}
        <rect y="180" width="400" height="80" fill="#4A2E5E" />
        {[60, 140, 220, 300].map((x, i) => (<g key={x}>
          <ellipse cx={x} cy="182" rx="26" ry="8" fill="#C4572E" />
          <path d={`M${x - 26} 182 q26 22 52 0`} fill="#A3431F" />
          <ellipse cx={x} cy={164 - (i % 2) * 3} rx="7" ry="14" fill="#FFB547" opacity=".95" />
          <ellipse cx={x} cy={168} rx="3" ry="7" fill="#FFF3C4" />
          <circle cx={x} cy="166" r="34" fill="#FFB547" opacity=".12" />
        </g>))}
      </>)}
      {kind === 'chai' && (<>
        <rect width="400" height="260" fill="#F6D7B0" />
        <rect y="170" width="400" height="90" fill="#B5734A" />
        <rect x="40" y="40" width="120" height="120" rx="6" fill="#9DD0C6" opacity=".55" />
        <path d="M40 100h120M100 40v120" stroke="#F6D7B0" strokeWidth="6" />
        <rect x="200" y="120" width="56" height="62" rx="8" fill="#FFF8EC" />
        <path d="M256 135 q22 4 0 30" fill="none" stroke="#FFF8EC" strokeWidth="8" />
        <rect x="204" y="128" width="48" height="10" fill="#C8823F" />
        <path d="M220 110 q-8 -14 4 -24 M236 108 q-8 -14 4 -24" stroke="#fff" strokeWidth="3" fill="none" opacity=".7" />
        <ellipse cx="320" cy="178" rx="34" ry="6" fill="#8E5533" />
        <circle cx="306" cy="170" r="9" fill="#E9B04A" /><circle cx="326" cy="168" r="9" fill="#E3A23A" /><circle cx="340" cy="172" r="8" fill="#E9B04A" />
      </>)}
      {kind === 'kitchen' && (<>
        <rect width="400" height="260" fill="#FFE2A8" />
        <circle cx="330" cy="60" r="36" fill="#FFC15A" />
        <rect y="190" width="400" height="70" fill="#C97B4A" />
        {[70, 160, 250].map((x, i) => (<g key={x}>
          <rect x={x} y={110 - i * 6} width="70" height={84 + i * 6} rx="18" fill="#E6EFE9" opacity=".9" />
          <rect x={x + 6} y={140 - i * 6} width="58" height={50 + i * 6} rx="12" fill={['#D9541E', '#C8861E', '#A33A1C'][i]} />
          <rect x={x + 14} y={98 - i * 6} width="42" height="16" rx="4" fill="#7A4F2E" />
        </g>))}
      </>)}
      {kind === 'city' && (<>
        <rect width="400" height="260" fill="#F7B6A0" />
        <rect y="130" width="400" height="130" fill="#6C5B7B" opacity=".25" />
        {[[20, 120], [70, 90], [120, 140], [170, 60], [210, 110], [260, 80], [320, 125], [360, 100]].map(([x, y]) => (
          <rect key={x} x={x} y={y} width="40" height={260 - y} fill="#3D3552" />
        ))}
        <circle cx="300" cy="80" r="30" fill="none" stroke="#3D3552" strokeWidth="5" />
        <path d="M0 220 q200 -20 400 0 v40H0z" fill="#2A2440" />
      </>)}
      {kind === 'kite' && (<>
        <rect width="400" height="260" fill="#BDE3F2" />
        <path d="M0 200 h70 v-40 h60 v40 h50 v-60 h80 v60 h60 v-30 h80 v90 H0z" fill="#E7A46A" />
        {[[90, 60, '#E8456B'], [220, 40, '#FFC22E'], [320, 90, '#6A4BD8']].map(([x, y, c]) => (
          <g key={String(x)}>
            <path d={`M${x} ${y} l18 22 l-18 22 l-18 -22z`} fill={String(c)} />
            <path d={`M${x} ${Number(y) + 44} q20 60 60 120`} stroke="#fff" fill="none" strokeWidth="1.5" />
          </g>
        ))}
      </>)}
      {kind === 'garden' && (<>
        <rect width="400" height="260" fill="#DDEFD8" />
        <rect y="200" width="400" height="60" fill="#8C6A4F" />
        {[40, 120, 200, 280, 340].map((x, i) => (<g key={x}>
          <path d={`M${x} 205 q-20 -${60 + i * 8} 0 -${90 + i * 10} q20 ${30 + i * 4} 0 ${90 + i * 10}`} fill={['#3E8E5E', '#5BAA6E', '#2F7A4F'][i % 3]} />
          <rect x={x - 20} y="196" width="40" height="36" rx="4" fill="#C4572E" />
        </g>))}
        <circle cx="200" cy="118" r="10" fill="#FF7A59" /><circle cx="120" cy="138" r="8" fill="#FFC22E" />
      </>)}
      {kind === 'beach' && (<>
        <rect width="400" height="260" fill="#FFC38A" />
        <circle cx="200" cy="150" r="48" fill="#FF8A4C" />
        <rect y="150" width="400" height="110" fill="#2E6F73" />
        <path d="M0 175 q100 -10 200 0 t200 0" stroke="#FFC38A" strokeWidth="3" fill="none" opacity=".6" />
        <path d="M60 150 q10 -70 -10 -110 M50 40 q30 0 40 20 M50 40 q-30 0 -40 20 M50 40 q10 -20 40 -18 M50 40 q-14 -20 -40 -16" stroke="#1E3B2A" strokeWidth="5" fill="none" />
      </>)}
      {kind === 'graduation' && (<>
        <rect width="400" height="260" fill="#E7DCFF" />
        {[...Array(18)].map((_, i) => <rect key={i} x={(i * 47) % 400} y={(i * 29) % 200} width="8" height="14" rx="2" fill={['#FFB21E', '#FF6B8A', '#5B2A9E'][i % 3]} transform={`rotate(${i * 25} ${(i * 47) % 400} ${(i * 29) % 200})`} />)}
        <path d="M200 70 l80 30 -80 30 -80 -30z" fill="#1E1230" />
        <path d="M150 112 v34 q50 26 100 0 v-34" fill="#1E1230" />
        <path d="M280 100 v50" stroke="#FFB21E" strokeWidth="4" /><circle cx="280" cy="154" r="6" fill="#FFB21E" />
      </>)}
      {kind === 'sweets' && (<>
        <rect width="400" height="260" fill="#FFF0D6" />
        <ellipse cx="200" cy="160" rx="160" ry="60" fill="#C9C9C9" />
        <ellipse cx="200" cy="152" rx="150" ry="52" fill="#E6E6E6" />
        {[[140, 140], [210, 130], [270, 155], [170, 170], [240, 178]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} m-20 0 a20 14 0 1 0 40 0 a14 10 0 1 0 -28 0 a8 6 0 1 0 16 0`} fill="none" stroke="#F29A1F" strokeWidth="7" strokeLinecap="round" />
        ))}
      </>)}
      {kind === 'wedding' && (<>
        <rect width="400" height="260" fill="#FFF1E0" />
        {[...Array(9)].map((_, i) => (
          <g key={i}>{[...Array(7)].map((__, j) => <circle key={j} cx={30 + i * 42} cy={18 + j * 14} r="6" fill={j % 2 ? '#FF9F1C' : '#FFC93C'} />)}</g>
        ))}
        <path d="M60 260 V140 q140 -80 280 0 V260" fill="none" stroke="#C2185B" strokeWidth="10" />
        <rect x="150" y="190" width="100" height="70" fill="#C2185B" opacity=".18" />
      </>)}
    </svg>
  );
}
