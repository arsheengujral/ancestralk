# Ancestralk — Redesign Prompt (v2 visual design)

> Paste everything below the line into your design tool (Claude, v0, Figma AI,
> Lovable, Cursor…). It describes the product as it exists today so the new
> design covers every real screen and feature, and states which rules must
> survive the redesign.

---

## Brief

Design **version 2** of **Ancestralk**, a premium family legacy platform.
Tagline: **"No one gets forgotten."**
Promise: *Capture the voices, stories, and faces of everyone you love — so that a
century from now, your great-grandchildren will know exactly who you were.*

This is a redesign of a working product. Keep every feature and screen listed
below, but give it a fresh, more distinctive and emotionally resonant visual
language. Families use it to record grandparents' voices, build a multi-generation
tree, seal letters for the future, and print heirloom books. It should feel like a
beautifully bound family heirloom crossed with a calm, modern app. It must not
look like a SaaS dashboard.

### Audience
- Adult children (30–50) preserving parents' and grandparents' stories, many of
  them in diaspora families (India ↔ Dubai ↔ Toronto ↔ London).
- Elderly parents and grandparents who speak their answers instead of typing.
  They need very large targets and almost no reading.
- Business families (family-office segment) recording founder stories.
- Children (from age 6) reading child-friendly versions of their ancestors' lives.

### Tone
Warm, premium, unhurried, reverent but not funereal. Talks like a kind archivist.
Uses the language of *passing the torch*, never "account management".

## Non-negotiable rules (keep these in v2)

1. **The words "AI", "AI-powered" and "artificial intelligence" never appear in
   the UI.** The intelligence is invisible. For example, the archive search is
   called "Ask your family archive" and the writing assistant is "Help me write".
2. **Five live colour themes** switch instantly from the nav: **Heritage** (default),
   **Emerald**, **Royal**, **Rose** and **Midnight** (dark). Design every screen
   so it works in all five. Base everything on semantic tokens, never one-off hex
   values.
3. **15 languages**: English, Hinglish, Hindi, Arabic, Punjabi, Tamil, Telugu,
   Gujarati, Bengali, Marathi, Urdu, Spanish, French, Chinese and Tagalog.
   **Arabic and Urdu are RTL**, so layouts must mirror cleanly. Leave room for long
   Indic and German-length strings.
4. **Voice input on every question**: a tap-to-record mic, a live recording state,
   a waveform, playback, and a transcript the user reviews and approves.
5. **Mobile-first**, readable and usable at 360px. Everything is editable and
   nothing is locked away.
6. **Accessibility**: WCAG AA contrast in all five themes, an elderly mode with
   very large text and controls, and visible focus states.

## Current design system (v1, the starting point)

You can evolve or replace it, but explain the mapping so engineering can port it.

| Token | Heritage (default) | Role |
| --- | --- | --- |
| `--paper` / `--paper2` / `--paper3` | `#FDFAF5` / `#F5EFE3` / `#EDE3D3` | backgrounds, borders |
| `--g` / `--g2` / `--g3` / `--g5` | `#B8935A` / `#E8D5B0` / `#8A6B34` / `#FAF4EA` | gold accent, light, dark, wash |
| `--ink` … `--ink4` | `#141009` / `#2E2518` / `#6B5E4E` / `#A8998A` | text scale |
| `--w` / `--dk` | `#FFF` / `#141009` | card surface, inverted bars |
| radius | `10px` / `18px` | default / large |
| shadow | soft `0 2px 20px rgba(20,16,9,.06)`, lift `0 8px 40px rgba(20,16,9,.12)` | |

- Theme accents: Emerald `#3E7C5B`, Royal `#4E5FAB`, Rose `#B05E72`, Midnight
  (dark paper `#14110C`, gold `#C9A56A`).
- Type: **Cormorant Garamond** (light serif headings, italic emphasis in gold) and
  **Jost** (light 300 body text).
- Icons: Tabler Icons.
- Motifs: a radial gold glow behind the hero, thin gold progress bars, a
  circular "logo mark", pill suggestion chips, dashed photo drop-zones, and a
  floating round guide button at the bottom right with a speech bubble.

**What v2 should improve:** v1 is elegant but generic and card-heavy. Push for
more character: heirloom textures and print-like typography, better rhythm and
hierarchy, more emotion in empty states, a more memorable family tree, and a
dashboard that feels like opening a family book rather than an admin panel.

## Information architecture: every screen to design

**Global:** sticky nav (logo, Home, Archive, Settings, account menu, "Begin"
CTA, theme picker, language picker, mobile burger), a demo-mode banner, a
floating guide/help button, and a contextual "?" help on each screen.

1. **Home / landing** (`/`): eyebrow "FOR EVERY FAMILY · FOR EVERY GENERATION", hero "No one in your family should ever be *forgotten*", CTAs "Start your
   family's story" and "See a family archive", a six-feature grid (Speak, don't type ·
   Living family tree · Future messages · Yearly album · Every voice included ·
   Gentle reminders), and pricing: **Starter $0** (1 profile, 4 questions,
   1 chapter, 5 photos) vs **Family Legacy $60/yr or ₹4,999/yr in India**
   (unlimited members, voice archive, future messages, yearly album and photo
   book, and more).
2. **Sign in / Create account** (`/auth`): tabbed page with email + password
   (show/hide eye toggle), a **6-digit email OTP** option (resend, retry limit),
   and clear red inline errors.
3. **Onboarding: "Begin"** (`/begin`): a 13-step guided flow with a visible
   stepper/progress bar:
   Family & Relationships → Basic Information → Life Story → Questionnaire &
   Memories → Photos → Videos → Audio Recordings → Letters & Messages →
   Documents (optional) → Social Media → Family Tree → Timeline & Major Life
   Events → Review & Publish.
   - "Who are you remembering?" grid: Myself, Mother, Father, Sister, Brother,
     A grandparent, Spouse or partner, A child.
   - Pronoun- and region-tailored questions with India-specific examples, an
     optional relationship status, voice or text on every question, and
     suggestion chips.
   - Ends in a **5-step save ceremony** (an emotional "your chapter is preserved"
     moment).
4. **Conversational assistant** (`/assistant`): create a profile by chatting
   instead of filling forms.
5. **Archive / family dashboard** (`/archive`): the family's home, with members,
   profile-completion progress, recent stories, reminders ("Your mother turns 75
   today. Her chapter is still blank.") and quick actions.
6. **Profile / person page** (`/profile`): portrait, name, years, hometown, and
   edit/delete (admin only). A completion checklist (Basics, Life story,
   Questionnaire, Quick favourites, Photos & videos, Voice recordings, Social &
   web links, Testimonials).
   - **Six biography tabs**: Short bio · Full life story · Premium · Timeline ·
     For children · Legacy letter (first person: "If you are reading this…").
   - **Personal vs Professional** chapter tabs.
   - Voice recordings with playback and original-audio download.
   - Testimonials from relatives (pending → approved).
   - Writing help: fix grammar, translate to English, change tone.
7. **Family tree builder** (`/tree/build`): build step by step (parents,
   siblings, grandparents and beyond) with a soft glow, sparkle accents and soft
   connectors. Tapping a node opens the person.
8. **Design gallery** (`/designs`): **20 album/tree designs** in 4 families,
   each a genuinely different layout:
   - *Classic Heritage*: Royal Lineage, Vintage Parchment, Old World Manuscript,
     Victorian Frame, Family Crest.
   - *Modern Minimal*: Clean Lines, Nordic Calm, Monochrome Elegant, Circular
     Orbit (radial), Grid Modern.
   - *Botanical*: Living Tree (photos as leaves), Roots & Branches (ancestors as
     roots), Vine Growth, Seasonal, Watercolor Garden.
   - *Cinematic*: Midnight Gold, Gallery Wall, Timeline River (horizontal),
     Constellation (stars), Storybook.
   The chosen design re-skins the tree, the digital book and the printed PDF.
9. **Album** (`/album`): photo and video upload, old-photo scanning, auto-tagging
   and decade detection, 3 album views, and a yearly auto-album.
10. **Digital Book Studio** (`/book`): flip-through pages, media slots, inline
    video, QR codes linking to voice clips, and printed-book ordering.
11. **Future messages** (`/future`): text or voice letters **sealed** until an
    unlock condition (a birthday, a date, a wedding, 18th birthday and so on).
    Show the sealed state ("no one can read this until…") and delivery.
12. **Collaborate** (`/collaborate`): invite relatives anywhere in the world,
    show contributor status, and an approval queue for contributions.
13. **Legacy plan / inheritance** (`/legacy`): three modes for passing the torch:
    scheduled or inactivity transfer, named heir, and multi-generation roles
    (Owner → Keeper → Contributor → Viewer). Includes a "This archive will
    outlive all of us" continuity reassurance and a "designated keeper" badge.
14. **Import** (`/import`): bring in your own Instagram, Facebook, LinkedIn
    (professional chapter), Google Photos or a generic ZIP. The steps are pick
    source → instructions → preview → confirm, with a clear privacy and consent
    note.
15. **Ask your family archive** (`/ask`): a calm search/chat where you type or
    speak a question ("Who started our family business?", "Show photos from
    Dubai"). Answers are grounded only in the family's own content, with
    citations. When nothing is found, the reply says so warmly and never invents
    anything.
16. **Family values & traditions** (`/values`): principles, traditions and
    rituals, recipes (photo, ingredients, method, the memory behind it), advice
    from elders (voice), and a composed "What our family stands for" page.
17. **Family map** (`/map`): birthplaces, animated migration arcs (Lahore → Delhi
    → Dubai → Toronto), homes and important places, and a decade time-slider.
18. **Family business legacy** (`/business`): founder story, company timeline,
    business values, major decisions, lessons for the next generation, and the
    enterprise archive.
19. **Elderly mode** (`/elderly`): voice-only, one question at a time, huge
    type, one giant record button, almost no chrome.
20. **Learn** (`/learn`): 10 tutorial cards (looping video, one-line description,
    "Try it now"), plus a 5-step first-run coachmark walkthrough.
21. **Settings** (`/settings`): theme, language, legacy plan, plan/billing
    (Stripe or Razorpay), and full archive export.
22. **Demo / Test mode**: a realistic sample Indian family (Arjun Sharma, b.1988,
    Delhi; Dadi Kamala Devi Sharma, b.1938, Varanasi; Papa Rajesh, b.1961; Mummy
    Sunita, b.1965, Jaipur; sister Priya, b.1992), with a guided, explanatory
    **Demo Tour** and a visible demo banner. Use this family as the sample
    content in every mockup. A sample testimonial: *"Dadi taught me to make
    kachoris the winter before she passed. I still hear her voice: 'gently, beta,
    the dough can feel if you are angry.'"*

## Key states to design

Empty states (a blank chapter, no photos, a tree with only you), recording
(live, paused, transcribing, review), sealed vs unlocked message, pending vs
approved contribution, the save ceremony steps, loading and error (warm and
recoverable), demo mode, RTL (Arabic) and Midnight dark mode.

## Deliverables

1. A v2 **design system**: colour tokens for all 5 themes (light + Midnight
   dark), a type scale, spacing, radius, elevation, iconography, textures and
   ornaments, and motion principles (framer-motion friendly).
2. **Core components**: nav, buttons, inputs, voice recorder, suggestion chips,
   stepper, person card, tree node, biography tabs, timeline item, photo tile,
   sealed-letter card, role badge, help/guide bubble, modal, toast.
3. **High-fidelity screens** for at least: Home, Auth, Onboarding (step 1 +
   a question step + save ceremony), Archive dashboard, Profile (with
   biography tabs), Family tree, Design gallery, Future messages, Ask your
   archive, Elderly mode and Family map. Show mobile and desktop for each.
4. A short note mapping v1 → v2 tokens and classes so the existing Next.js 14 +
   Tailwind codebase (with CSS-variable themes switched by `data-theme` on
   `<body>`) can adopt it without changing features.

Before designing, list 2–3 distinct visual directions (for example "Heirloom
Book", "Quiet Modern Museum", "Living Garden"), each with a one-line rationale and
palette and type sketch. Then develop the strongest one fully.
