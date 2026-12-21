/**
 * A photograph for a moment (a post, a cover, a book page). Shows the real
 * photo when one exists (lib/photos.ts); otherwise a quiet tonal panel with a
 * short caption, so nothing pretends to be a photo it isn't.
 */
import { scenePhoto } from '@/lib/photos';

export type SceneKind = 'diya' | 'chai' | 'kitchen' | 'city' | 'kite' | 'garden' | 'beach' | 'graduation' | 'sweets' | 'wedding';

export const SCENE_LABELS: Record<SceneKind, string> = {
  diya: 'Diyas lit on the balcony',
  chai: 'Chai on the verandah',
  kitchen: 'Mango pickle drying in the sun',
  city: 'An evening in London',
  kite: 'Kites over the rooftops',
  garden: 'The balcony garden',
  beach: 'Backwaters at sunset',
  graduation: 'Graduation day',
  sweets: 'A tray of jalebis',
  wedding: 'Marigolds at the wedding',
};

export function hasScenePhoto(kind: SceneKind): boolean { return !!scenePhoto(kind); }

export default function Scene({ kind, rounded = true, className, style }: {
  kind: SceneKind; rounded?: boolean; className?: string; style?: React.CSSProperties;
}) {
  const src = scenePhoto(kind);
  const base: React.CSSProperties = { display: 'block', width: '100%', height: '100%', borderRadius: rounded ? 'var(--radius-md)' : 0, ...style };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={SCENE_LABELS[kind]} className={className} loading="lazy" style={{ ...base, objectFit: 'cover' }} />;
  }
  return (
    <div role="img" aria-label={`Photo placeholder: ${SCENE_LABELS[kind]}`} className={`ui-photo-empty ${className ?? ''}`} style={base}>
      <span>{SCENE_LABELS[kind]}</span>
    </div>
  );
}
