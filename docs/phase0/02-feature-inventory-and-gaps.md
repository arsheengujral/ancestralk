# 02 · Feature inventory and missing-functionality matrix

Status words (as the brief requires):

- **Working** — implemented and covered by an automated test I ran in this session.
- **Partially working** — some of the requirement works and is tested; the rest is missing.
- **Mocked** — runs on fictional demo data or a simulation and is labelled as such in the UI.
- **Untested** — existed before this work; I did not exercise it end-to-end, so I make no claim.
- **Planned** — in the roadmap, not built.
- **Blocked** — cannot be built or verified without missing configuration (named).

"Demo" means the feature works against the fictional Sharma family stored in the browser. "Prod" means against real Supabase data.

## By module

| Module (spec §) | Feature | Demo | Prod | Evidence / notes |
|---|---|---|---|---|
| Family Connect (§5) | Feed: text, photos (validated, downscaled), polls, 24-hour updates, scheduled posts | Working | Planned | `tests/unit/store.test.ts`, e2e "create a post". DB tables + `can_see_post` exist and are RLS-tested; UI not wired to Supabase yet. |
| | Audiences: family / group / selected people / only me | Working | Partially (DB only) | Unit + RLS tests. |
| | Reactions (6 emotional kinds, one per person), threaded comments, edit, delete, save, pin (admin), keep as memory, remove my tag | Working | Partially (DB only) | Unit + e2e. |
| | Chronological feed, pinned first, no engagement ranking | Working | — | `feedFor`. |
| | Mute, block (both directions), report with reason | Working | Partially (DB only) | Unit + e2e + RLS tests for blocks. |
| | Voice posts | Mocked | Planned | Sample voice note has a transcript and translation but **no audio file**; labelled "Sample — no audio file". |
| | Short/long video posts, mentions autocomplete, notifications delivery, On This Day from real data, birthday auto-posts | Planned | Planned | `extractMentions` exists and is unit-tested but not wired into the composer. On This Day card is sample content. |
| | Convert posts into books/yearbooks | Planned | Planned | |
| Messaging (§6) | 1:1 and group chats, send text + photo, delete own (tombstone), unread counts, search own chats, mute for a week, opt-in read receipts, leave group, block from chat, report message | Working | Partially (DB only) | Unit + e2e. Honest "not end-to-end encrypted" notice in UI (e2e-checked). |
| | Voice messages, shared albums, group admin management UI | Planned | Planned | `addGroupMember` exists + tested; no UI yet. |
| | Voice/video calls, virtual reunions, watch parties | Planned (advanced roadmap) | — | |
| Our Family (§7) | Profiles: claimed / unclaimed / minor / deceased states, celebratory profile page | Working (demo) | Untested (legacy `/profile`) | Profile shows claim/minor notices. New profile columns exist in DB. |
| | Provisional profiles, claim/correct/remove requests, consent records | Planned (UI) | Partially (DB only) | `profile_requests`, `consent_records` tables with RLS. |
| Relationships (§8) | Graph with parent/partner/sibling edges, step/adoptive/half/guardian qualifiers, disputed edges excluded | Working | Partially (DB table) | `lib/kinship.ts`, 20 unit tests. |
| | Hindi/Punjabi/Tamil/English kinship terms incl. Dada/Dadi/Nana/Nani/Chacha/Tau/Bua/Mama/Mausi/Chachera Bhai… | Working | — | Neutral terms when gender unknown; no inference from surnames. |
| | "How am I related?", path visualisation, common ancestor, directory, abroad filter | Working | Planned | e2e. |
| | Tree: 3 styles (botanical, radial, generations), zoom/pan/keyboard, crossing-free layout | Working | Planned | `layout.test.ts`, e2e. 17 more styles are roadmap (brief asks for 20). |
| | Duplicate detection (name + birth year only) | Partially | Planned | `duplicateCandidates`; no merge UI. |
| | Branch merging, conflict review, GEDCOM import/export, relationship cards | Planned | Planned | Legacy `/import` exists — untested. |
| Talent & Business (§9) | Business story page | Untested (legacy `/business`) | | Directory/mentorship/referrals planned. |
| Onboarding & auth (§10) | Email+password, 6-digit email OTP with 45 s resend + 5 attempts, password toggle | Untested (legacy) | Untested | Code reviewed only. **Signup issue S5** (pre-confirmed accounts) must be fixed. |
| | 13-step detailed journey | Untested (legacy `/begin`) | | |
| | Quick questionnaire / speak naturally / conversational assistant | Untested (legacy `/begin`, `/assistant`) | | |
| | Mobile OTP | Blocked | | Needs an SMS provider (MSG91/Twilio) + DLT registration in India. |
| Life stories (§11–12) | Story generation from answers | Untested (legacy `/api/story/generate`) | Blocked locally | Needs `ANTHROPIC_API_KEY`. Fact/uncertain/conflict labelling and version approval: planned. |
| Audio/video (§13) | Transcription | Untested (legacy `/api/voice/transcribe`) | Blocked locally | Needs `OPENAI_API_KEY`. Original transcript preservation in new model (`VoiceClip.transcript` + optional `translation`). |
| Celebrate Someone (§14) | Contributor links, appreciation book | Planned | Planned | Marked "Coming next" in Create; book reader preview exists in `/preview`. |
| Memory Vault (§15) | Albums, captions | Untested (legacy `/album`) | | Restoration/OCR planned. |
| Legacy Studio (§17) | Catalogue, product pages | Planned | | Indicative prices recorded in `06-plan-costs-testing-deployment.md`. |
| Digital book (§18) | Reader: page-turn, swipe/keys, read-aloud (device voice), fullscreen, online-only labels | Working (preview) | Planned | Visible in `/preview?s=book`. Editor, PDF export, sharing links: planned. |
| Video engine (§19) | | Planned | | |
| Our Roots (§20) | Map, traditions | Untested (legacy `/map`, `/values`) | | |
| Recipes (§21) | Recipes with ingredients | Untested (legacy `/values`) | | |
| Family Corner (§22), Calendar (§23) | Upcoming events card | Mocked | Planned | Events, RSVPs, quizzes: planned. |
| Future Generations (§24) | Sealed letters with date release | Untested (legacy `/future`, `/api/future-messages/*`) | | Needs `FUTURE_MESSAGE_KEY` + `CRON_SECRET`. Event-based release, recipient verification: planned. |
| Discover & Ask (§25) | Family search (people, visible posts, own chats only) | Working | Planned | `lib/social/search.ts`, unit test proves private posts/messages are excluded. Legacy `/ask` (LLM Q&A) untested. |
| i18n (§26) | UI locales | Untested (legacy) | | |
| Accessibility (§27) | Large text, high contrast, reduced motion (honours OS setting), dark mode, skip link, focus rings, 44 px targets, keyboard tree | Working | | e2e checks preference persistence. Full WCAG audit: planned. |
| Payments (§28) | Stripe/Razorpay checkout + verified webhooks | Untested | Blocked locally | Needs keys. Orders/invoices/refunds/credits: planned. |
| Demo mode (§32) | Isolated demo, label, persistence, reset, exit, gate when not in demo | Working | — | e2e. |
| Admin (§33) | | Planned | | `audit_logs` + `reports` tables exist. |
| Brand config (§1) | Name, tagline, direction from env | Working | | `lib/brand.ts`. Legacy pages still hard-code "Ancestralk" in places. |

## Gaps vs. competitors (summary)

From `03-competitor-research.md`, the useful features we do not yet have: weekly prompted questions by email (Storyworth), voice-first interviews with QR codes in books (Remento, Memorygram), group appreciation boards with simple contributor links (Kudoboard, Tribute), shared family calendar and lists (FamilyWall), private photo sharing with grandparent-friendly apps (FamilyAlbum), large free trees and record matching (MyHeritage, FamilySearch — record matching is out of scope). All are in the backlog except DNA, manual genealogy and printed books, which the brief excludes.
