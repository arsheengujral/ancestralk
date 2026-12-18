# 04 · UX audit, three design directions and information architecture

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

## The three directions (working previews at `/preview`)

All three use the **same real components** (feed, composer, post card, profile, tree, book reader) with the fictional Sharma family, so the comparison is about look and feel, not different features. Switch direction, screen, light/dark and large text from the toolbar.

| | **Aangan** — courtyard | **Utsav** — celebration | **Noor** — light |
|---|---|---|---|
| Feel | Warm editorial lifestyle magazine | Joyful, contemporary, festive | Cinematic, calm, gallery-like |
| Palette | Ivory, forest green, coral, sage | Lilac, plum, marigold | Deep teal-night, warm light, saffron (dark-first) |
| Type | Fraunces + DM Sans | Bricolage Grotesque + Manrope | Instrument Serif + Instrument Sans |
| Tree | Botanical (grows from roots) | Radial horseshoe | Generations with decade labels |
| Best for | Broadest appeal incl. elders; premium gifting | Younger families, celebrations | Evening use, photo-rich families |
| Risk | Needs great photography to avoid feeling quiet | Can feel playful for sombre moments | Dark-first is harder for some older eyes (light mode provided) |

**Recommendation:** Aangan as the default (it carries the warmth and trust gifting needs and is easiest for older users), with Utsav's celebration accents for Celebrate Someone and occasion pages. The default is configurable (`NEXT_PUBLIC_BRAND_DIRECTION`) and every user can switch in Profile → Look and feel. **This is your decision** — all three keep working until you choose.

Photography note: the previews use original illustrations as stand-ins. Before launch we need licensed or commissioned photography of real Indian families (multi-generational, regional diversity, everyday joy rather than weddings only).

Heritage / Emerald / Royal / Rose / Midnight: the legacy `data-theme` themes still work on the old pages. In the new system they map naturally onto the directions (Emerald ≈ Aangan, Royal/Rose ≈ Utsav variants, Midnight ≈ Noor); Heritage's brown/gold is retired as a default but can return as an optional accent theme if you want it.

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
