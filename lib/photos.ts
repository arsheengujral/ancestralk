import manifest from '@/lib/photoManifest.json';

/**
 * Photography registry. The design is photo-led: people and scenes show a real
 * photograph when one exists in /public/photos, and a calm neutral fallback
 * (initials, soft tone) when not — never an illustration pretending to be a
 * person.
 *
 * Add photos:   public/photos/people/<personId>.jpg   (square, ≥ 600 px)
 *               public/photos/scenes/<scene>.jpg      (3:2, ≥ 1600 px)
 *               public/photos/site/<slot>.jpg         (homepage, see SITE_SLOTS)
 * then run      npm run photos   (regenerates lib/photoManifest.json)
 *
 * Use only photos you have the rights to (licensed stock or your own) and,
 * for identifiable people, their permission.
 */
const files = new Set<string>(manifest.files);

const find = (dir: string, name: string) => {
  for (const ext of ['jpg', 'jpeg', 'webp', 'png']) {
    const f = `${dir}/${name}.${ext}`;
    if (files.has(f)) return `/photos/${f}`;
  }
  return null;
};

export const personPhoto = (id: string) => find('people', id);
export const scenePhoto = (kind: string) => find('scenes', kind);
export const sitePhoto = (slot: SiteSlot) => find('site', slot);

/** Homepage photography slots, with the brief for each photo. */
export const SITE_SLOTS = {
  hero: 'Three generations laughing together at home, natural daylight (3:2, wide)',
  together: 'Grandparent and grandchild looking at an old photo album (4:5)',
  celebrate: 'A parent opening a gift or a book from their children, joyful reaction (4:5)',
  voices: 'An elder speaking while a younger relative records on a phone (4:5)',
  roots: 'A family meal or festival at a family home (3:2)',
} as const;
export type SiteSlot = keyof typeof SITE_SLOTS;
