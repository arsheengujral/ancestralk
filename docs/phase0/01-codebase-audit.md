# 01 · Existing codebase audit

_Audited 18 Dec 2026 on branch `claude/family-platform-phase1`, starting from `088c4fc` ("Complete the demo create->save loop")._

## Stack (kept — it is functional)

| Layer | What is there | Verdict |
|---|---|---|
| Framework | Next.js 14.2.35 App Router, React 18, TypeScript (strict) | Keep. Typecheck, lint and build all passed before any change. |
| Styling | Tailwind 3 + a large hand-written `app/globals.css` (Cormorant/Jost, gold/paper tokens, 5 `data-theme` themes) | Replaced for new screens by `app/ui.css` semantic tokens. Legacy CSS kept so old pages still work. |
| Data | Supabase Postgres + Auth + Storage via `@supabase/ssr`; 7 migrations | Keep. Schema needed significant security fixes (below). |
| AI | Anthropic SDK (story, polish, ask, assistant), OpenAI Whisper (transcription) | Keep, server-side only. Keys are read in route handlers, never shipped to the client. |
| Payments | Stripe + Razorpay checkout and webhooks | Keep. Both webhooks verify signatures (Stripe `constructEvent`; Razorpay HMAC with `timingSafeEqual`). |
| i18n | next-intl, 10 locale files | Keep. Only UI strings; no content translation pipeline yet. |
| Other | framer-motion, leaflet maps, Tabler icon **webfont from cdn.jsdelivr.net** | The CDN icon font is a production fragility (blank icons if the CDN is blocked — it is blocked in this sandbox). New screens use inline SVG icons (`components/ui/Icon.tsx`). |

## Routes found

Pages: `/` home, `/auth`, `/begin` (13-step profile journey), `/album`, `/archive`, `/ask`, `/assistant`, `/book`, `/business`, `/collaborate` (invite + approve members), `/designs`, `/elderly`, `/future` (letters), `/import`, `/learn`, `/legacy` (succession), `/map`, `/profile`, `/settings`, `/tree`, `/values` (traditions + recipes).

API routes (16): ask, assistant, auth/signup, checkout, family/ensure, future-messages/seal + deliver, import/[source], legacy/check-inactivity + transfer, member/admin, story/generate, text/polish, voice/transcribe, webhooks/stripe, webhooks/razorpay. All except signup, import and the webhooks check the caller with `lib/apiAuth.ts`.

## Security findings

The previous `docs/AUDIT.md` marked its critical item **C1 (role escalation) as fixed. It was not.** I reproduced each of these against a real Postgres 16 with a Supabase-compatible stub (`supabase/tests/`), then fixed them in migration `0008` and covered them with automated tests.

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | Critical | A contributor could promote themselves to owner: `0005` used `revoke update (role, is_admin)` but a table-level `UPDATE` grant existed, which makes a column-level revoke ineffective in Postgres. | **Fixed** in 0008 (`guard_profiles` trigger refuses role/admin/family/user changes from client roles). Test: `rls_test.sql`. |
| S2 | Critical | A contributor could insert a new profile row with `role = 'owner'` and their own `user_id`, gaining owner rights. | **Fixed** (inserts force contributor/viewer, cannot set `user_id`, `created_by = auth.uid()`). |
| S3 | High | `auth_is_admin()` was not family-scoped: an owner of family A could delete or edit members of family B in some policies. | **Fixed** (`auth_is_family_admin(family_id)` everywhere). |
| S4 | High | Several legacy tables accepted a `family_id` the caller did not belong to on insert/update. | **Fixed** (`guard_family_id` trigger on 13 tables). |
| S5 | High | `/api/auth/signup` creates accounts that are **already email-confirmed** with the service role. Anyone can register an address they do not own. Success vs failure responses also differ, which allows slow email enumeration. | **Open.** Recommended fix (next increment): create the account unconfirmed and require the existing 6-digit email OTP before first sign-in; return the same response for new and existing addresses. |
| S6 | Medium | Rate limiting is in-memory per server instance (`lib/rateLimit.ts`), so it resets on cold starts and is not shared between instances. | Open. Needs Upstash/Redis or Postgres-backed limiter before launch. |
| S7 | Medium | Relationships stored as free text on profiles; no verification, no consent, no way to express step/adoptive/disputed links. | **Fixed for new data**: `relationships` table with qualifier, status and verification guard. Legacy text column untouched. |
| S8 | Medium | Invite tokens had no expiry/revocation and were readable by all family members. | **Fixed**: 14-day expiry, revocation, admin-only token visibility, generic `accept_invite` errors. |
| S9 | Low | Icon webfont from a third-party CDN (availability + privacy: leaks page views to the CDN). | Fixed for new screens (inline SVG). Legacy pages still load it. |
| S10 | Info | `profiles` mixes "account user" and "family member record". | Mitigated: `family_memberships` now separates people-with-accounts from member records; `profiles.user_id` kept for backward compatibility. |

## Data model gaps (before this work)

No feed, posts, comments, reactions, groups, conversations, messages, notifications, blocks, mutes, reports, consent records or audit log. Relationships as text. Single family per user in practice. All of these now exist in `0008` with RLS (see `05-architecture-and-security.md`).

## UX audit (summary — details in `04-design-and-ia.md`)

- Brown/gold "heritage" palette and serif-heavy styling read as memorial/funeral, which the brief explicitly rejects.
- Navigation exposes many top-level destinations at once; no mobile bottom bar.
- Several error messages are small, low-contrast text.
- The demo family is Indian (good) but the product voice is nostalgic rather than celebratory.

## What was preserved

No existing page, API route, migration or stored row was removed or rewritten. Migration `0008` is additive and idempotent, and was tested on a database seeded with legacy data: profile count unchanged, memberships back-filled with the correct roles.
