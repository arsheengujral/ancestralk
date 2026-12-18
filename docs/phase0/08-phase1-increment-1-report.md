# 08 · Phase 1, increment 1 — report

Branch `claude/family-platform-phase1` (3 code commits + docs). Nothing existing was deleted.

## Implemented

1. **Security + schema** — migration `0008_family_network.sql`: fixes for 4 verified privilege-escalation / cross-family holes, plus memberships, relationships graph, invitations with expiry, consent/requests, blocks/mutes/reports, groups, posts with audiences, comments, reactions, polls, saves, conversations/messages, notifications, audit log — all with RLS.
2. **Kinship engine** — `lib/kinship.ts`: shortest relationship path, Hindi/Punjabi/Tamil/English terms, common ancestors, step/adoptive/half qualifiers, disputed edges excluded, duplicate candidates.
3. **Design system + three directions** — `app/ui.css` tokens (light/dark, large text, high contrast, reduced motion), inline SVG icons, illustrated portraits/scenes, `/preview` studio with homepage, feed, profile, tree and book in Aangan, Utsav and Noor.
4. **Family Connect app (demo backend)** — `/feed`, `/family` (tree, directory, how-are-we-related), `/family/[id]`, `/messages`, `/me`, `/create`, `/search`; mobile bottom bar + desktop rail; persistent browser-only demo store with reset/exit; honest gate outside demo.

## Files changed

Added: `app/{create,feed,family,family/[id],me,messages,preview,search}/page.tsx`, `app/ui.css`, `components/LegacyChrome.tsx`, `components/app/*` (ConnectFrame, CreateScreen, FamilyScreen, FeedScreen, Feedback, MeScreen, MessagesScreen, ProfileScreen, SearchScreen, UiRoot), `components/book/BookReader.tsx`, `components/connect/{Composer,PostCard}.tsx`, `components/family/{ProfileView,TreeView}.tsx`, `components/preview/{Homes,PreviewStudio}.tsx`, `components/shell/AppShell.tsx`, `components/ui/{Icon,Portrait,Scene}.tsx`, `lib/brand.ts`, `lib/design/{directions,prefs}.ts`, `lib/family/layout.ts`, `lib/kinship.ts`, `lib/sampleFamily.ts`, `lib/social/{demoClient,model,sampleContent,sampleProfile,search,store}.ts`, `scripts/test-db.sh`, `supabase/migrations/0008_family_network.sql`, `supabase/tests/{rls_test,supabase_stub}.sql`, `tests/e2e/run.mjs`, `tests/unit/{kinship,layout,social,store}.test.ts`, `vitest.config.mts`, `docs/phase0/*`.
Modified: `app/layout.tsx` (fonts, LegacyChrome), `lib/fonts.ts`, `middleware.ts` (`/preview` public), `package.json` (vitest, test scripts).

## Database migrations

`supabase/migrations/0008_family_network.sql` — additive and idempotent. Verified: applies cleanly after 0001–0007, re-applies without error, preserves legacy rows (profile count unchanged; memberships back-filled with correct roles).

## Test commands and actual results (run 18 Dec 2026 in this environment)

| Command | Result |
|---|---|
| `npx tsc --noEmit` | 0 errors |
| `npm run lint` | No ESLint warnings or errors |
| `npm test` | 4 files, **53 passed**, 0 failed |
| `PGHOST=/tmp PGPORT=5433 PGUSER=postgres npm run test:db` | **65 PASS**, 0 FAIL, "ALL RLS TESTS PASSED"; idempotent re-apply OK |
| `npm run build` | succeeded |
| `BASE_URL=http://localhost:3100 npm run test:e2e` | **24 passed**, 0 failed |

The e2e run covers: gate outside demo; entering demo; create/persist/react/comment/edit/save posts; "only me" audience; block + unblock; report with required reason; messages send/persist/delete; group chat creation; honest encryption notice; kinship term; tree selection; directory filter; profile → message; search; design preference persistence; reset; mobile bottom nav without horizontal overflow; exit demo; all 15 preview screens without page errors.

Only console noise during runs: blocked requests to `cdn.jsdelivr.net` (legacy icon font; the sandbox blocks it) and a missing favicon (404).

## Screenshots / previews

Run `npm run dev` and open `/preview` (design directions) and `/feed` (click "Explore the Sharma family demo").

## Status classification of what this increment touched

| Feature | Status |
|---|---|
| RLS fixes S1–S4, family isolation, post audiences, blocks, conversation membership | Working (DB tests) — **not yet applied to the production Supabase project** |
| Feed, comments, reactions, polls, saves, pins, memories, 24 h updates, scheduling | Working in demo; production wiring planned |
| Messaging (1:1, groups, photos, delete, unread, mute, read receipts, leave, block, report) | Working in demo; production wiring planned |
| Tree (3 styles), directory, how-are-we-related, profiles | Working in demo |
| Voice post sample | Mocked (labelled, no audio) |
| On this day / coming up cards | Mocked sample content |
| Family-space switcher | Partially working: shows the current space only (multiple spaces need production memberships) |
| Notification preferences | Saved; no notifications are sent (stated in UI) |
| "Save data" (low bandwidth) | Saved; no effect until media hosting serves smaller images (stated in UI) |
| Celebrate Someone, digital book studio | Planned (labelled "Coming next") |

## Remaining bugs / known limitations

- New screens don't read real Supabase data yet (by design for this increment; the gate says so).
- Two sample families exist: the legacy demo (5 people) and the new Sharma family (14 people). They should be unified.
- Legacy pages still use the old visual design and the CDN icon font.
- Photos in the demo are stored as data URLs in localStorage (~5 MB browser limit; the UI reports a clear error when full).
- The radial tree is legible for 4 generations / ~15 people; large families need collapsing branches (planned).
- Mentions are parsed but not linked/notified.

## Missing configuration

See `05-architecture-and-security.md` → "Missing configuration". Nothing in this increment needs a key; the next increment needs Supabase access to apply 0008 and wire the adapter.

## Security concerns still open

S5 (pre-confirmed signups), S6 (per-instance rate limiting), storage bucket policies and signed URLs for new media, admin "break-glass" design, key management for sealed letters.

## Next recommended increment

Backlog items 1–5 in `06-plan-costs-testing-deployment.md`: apply 0008, fix signup, Supabase adapter for feed + messages, private media storage, invitations and the family switcher on the new design.
