import { sitePhoto, SITE_SLOTS, type SiteSlot } from '@/lib/photos';

/** A homepage photograph, or a quiet tonal panel until the photo is added. */
export default function SitePhoto({ slot, className, priority, fallback }: { slot: SiteSlot; className?: string; priority?: boolean; fallback?: React.ReactNode }) {
  const src = sitePhoto(slot);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={SITE_SLOTS[slot]} className={`site-photo ${className ?? ''}`} loading={priority ? 'eager' : 'lazy'} />;
  }
  if (fallback) return <div className={`site-photo site-shot ${className ?? ''}`}>{fallback}</div>;
  return <div className={`site-photo ui-photo-empty ${className ?? ''}`} role="img" aria-label={`Photo placeholder: ${SITE_SLOTS[slot]}`} />;
}
