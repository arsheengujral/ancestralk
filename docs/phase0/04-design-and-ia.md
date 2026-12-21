# 04 · UX audit, design system and information architecture

## UX audit of the previous interface

| Problem | Why it matters | What the redesign does |
|---|---|---|
| Brown/gold, parchment, ornate serif | Reads as memorial/heritage; the brief wants a living, celebratory lifestyle brand | Three fresh palettes on semantic tokens; no gold-on-brown |
| Many top-level destinations | Overwhelming, especially for older users | Five primary destinations; 12 modules become "Spaces" + the Create hub |
| No mobile bottom navigation | India is mobile-first | Bottom bar with a raised Create button; desktop left rail |
| Small, low-contrast error text | Fails older users and WCAG | `.ui-alert-error`: 1.5 px border, bold, AA colours, `role="alert"` |
| Icon font from a CDN | Blank icons when blocked; privacy | Inline SVG icon set |
| Nostalgic copy | Feels sad | Present-tense, warm copy ("Celebrate Kamala", "Dreams still to come") |
| Hard-coded colours | Themes drift | Every colour is a token (`--bg`, `--fg`, `--primary`, `--accent`, `--tint`, …) |

## Chosen design: "Signature" (photo-led premium)

The three earlier directions (Aangan, Utsav, Noor) were rejected by the owner: cartoon avatars, wrong colours and fonts, a template look and too much clutter. They have been removed, and `/preview` now redirects to the homepage.

The replacement, chosen by the owner, is applied to the whole product:

- **Look:** white surfaces, warm near-black text, one terracotta accent (`#B4472D`, AA contrast on white), Inter Tight for headings and Inter for body text, generous whitespace, rounded photographs.
- **People:** real photographs when supplied, otherwise initials on a soft neutral disc. There are no illustrated or cartoon faces.
- **Photographs:** a post or cover with no photograph shows no image box at all, rather than an empty placeholder. On the homepage, close-up views of the real product stand in until photographs are added.
- **One shell everywhere:** every app page, including the older pages (life stories, vault, book studio, letters, settings, business, values, ask, invite), uses the same app shell: five main destinations, with the other spaces folded under "More spaces". The public pages (`/`, `/auth`, `/learn`) use the public site header.
- **Declutter:** each post shows its latest comment, with "View all N comments" for the rest. The comment box appears only after the reader taps Comment.
- **Tokens:** `app/ui.css` holds the semantic tokens. The legacy token names in `app/globals.css` are mapped onto the same palette. Heritage is the default; Emerald, Royal and Rose are accent swaps, and Midnight is dark.

### Adding photographs

Put files in `public/photos/` and run `npm run photos`:

| Folder | File names | Used for |
|---|---|---|
| `site/` | `hero`, `together`, `celebrate`, `voices`, `roots` | Homepage sections (briefs in `lib/photos.ts`) |
| `people/` | sample person id, e.g. `kamala.jpg` | Portraits in the demo family |
| `scenes/` | scene kind, e.g. `kitchen.jpg`, `kite.jpg` | Post photos, profile covers, book pages |

Formats: jpg, jpeg, webp or png. You must hold the rights to every photograph, plus permission from anyone recognisable in it. Generated images could not be supplied in this build: the image tool returned only 200×133 thumbnails, and its full-size export failed because the account had no credits.

## Information architecture

```
Primary (mobile bottom bar / desktop rail)
├── Home ............ /feed       Family Connect feed, On this day, Coming up, groups
├── Family .......... /family     Tree · Directory · How are we related?   → /family/[id] profiles
├── Create .......... /create     Post · Message · Life story · Memory · Letter · Recipe · Invite · Celebrate · Book
├── Messages ........ /messages   1:1 and group chats
└── Profile ......... /me         Look and feel, accessibility, notifications, privacy (muted/blocked), account

Global: search (/search) · family-space switcher · demo banner when in demo

Spaces (secondary — the 12 modules)
  Family Connect → Home          Our Family → Family           Life Stories → /begin
  Celebrate Someone → Create     Memory Vault → /album         Legacy Studio → /book (studio planned)
  Our Roots → /map, /values      Family Corner → planned       For Future Generations → /future
  Talent & Business → /business  Discover & Ask → /search, /ask  My Space → /me
```

Spaces that still open an older-design page say so in Create ("Opens in the earlier design"); unbuilt ones are labelled "Soon"/"Coming next" and are not clickable.
