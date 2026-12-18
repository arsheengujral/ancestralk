# 06 · Backlog, phased plan, costs, acceptance criteria, testing and deployment

## Prioritised backlog (Phase 1 remainder, in order)

| # | Item | Depends on | Size |
|---|---|---|---|
| 1 | Apply migration 0008 to the Supabase project; run `npm run test:db` in CI | Supabase access | S |
| 2 | Fix signup S5 (unconfirmed account + OTP verification, identical responses) | — | S |
| 3 | Supabase adapter for feed + messages behind the same action API as the demo store (`lib/social/store.ts`); reports with category | 1 | L |
| 4 | Private storage bucket + signed URLs for post/message photos; server-side MIME/size checks | 1 | M |
| 5 | Family-space switcher wired to `family_memberships`; invitations UI on the new design (create, expire, revoke, accept) | 1 | M |
| 6 | Profiles on the new design backed by DB (edit, claim, correction/removal requests, minor/deceased rules) | 1 | M |
| 7 | Relationship editor (add parent/partner/sibling with qualifier; verify; dispute) feeding the tree from the DB | 1 | M |
| 8 | Quick 17-question questionnaire + "speak naturally" on the new design; save answers; hand off to story generation | keys | M |
| 9 | Story generation with fact/uncertain/conflict labels, source references, versions, approval | 8 | L |
| 10 | One complete appreciation-book workflow: create project → contributor links (expiring, no account) → moderation → book reader → share link (password/revocable) → PDF | 3,4,9 | XL |
| 11 | Payment for that one product (Razorpay + Stripe), order record, receipt, no charge on failed generation | 10 | M |
| 12 | Durable rate limiting (Upstash/Postgres) | — | S |
| 13 | Notifications (in-app first, then email) respecting preferences | 3 | M |
| 14 | Move remaining legacy pages to the new design system; remove the CDN icon font | — | L |

## Phases (from the brief), with dependencies and exit criteria

| Phase | Scope | Depends on | Exit criteria |
|---|---|---|---|
| 1 Foundation & private networking | audit ✔, schema/security fixes ✔ (DB), redesign ✔ (new screens), demo ✔, feed/messages/tree ✔ (demo) → backlog items 1–14 | Supabase + email + one payment provider + LLM/STT keys | All Phase-1 e2e flows in §36 pass **against Supabase**; RLS suite green in CI; no open Critical/High findings |
| 2 Digital revenue | Celebrate Someone (all occasions), contributor collection, book editor, templates, greetings, sharing, subscriptions, orders/usage, calendar, richer messaging | Phase 1 | Product e2e (choose → contribute → generate → edit → pay → deliver) passes with test payments; refunds work; usage credits enforced |
| 3 Engagement & discovery | relationship intelligence, professional directory, quizzes, weekly questions, newsletters, yearbooks, recipes, heritage, relationship cards, consent-based discovery, events | Phase 2 | Privacy review of every generated summary/quiz; opt-out works |
| 4 Advanced media & legacy | documentary rendering, podcasts, audiobooks, restoration, magazines, museum, maps, time capsules, verified release, caretakers, international | Phase 3 | Render pipeline with retries/cost caps; release workflow reviewed by counsel |

## Acceptance criteria (Phase 1 — abbreviated)

- **Isolation:** a member of family A cannot read or write any row of family B (profiles, posts, comments, reactions, groups, conversations, messages, invites, relationships, files, search results). *Automated in `rls_test.sql`; storage + search still to add.*
- **Audience:** a post shared with a group/selected people is invisible to everyone else, including in search. *Unit + RLS tests.*
- **Blocking:** after A blocks B, neither sees the other's posts/comments, they cannot start or continue a 1:1 chat, and B is not notified. *Unit + e2e (demo).*
- **Auth:** wrong password and unknown email produce the same message; OTP expires, resend has a countdown, 5 attempts max; no success screen before the server confirms. *To automate with Supabase.*
- **Honesty:** no screen claims E2E encryption, no simulated feature without a label, no clickable control that does nothing. *e2e checks the encryption notice and the gate.*
- **Accessibility:** WCAG 2.1 AA contrast; every control keyboard-reachable with visible focus; 44 px targets; large-text mode doesn't break layout at 390 px. *Partially checked (mobile overflow test); full axe audit to add.*

## Testing strategy

| Layer | Tool | Command | Today |
|---|---|---|---|
| Unit (pure logic: kinship, layout, social rules, store actions, search) | Vitest | `npm test` | 53 passing |
| Database security (RLS, triggers, functions) on real Postgres 16 | psql + Supabase stub | `npm run test:db` (needs a local Postgres; see script header) | 65 passing |
| End-to-end (browser) | Playwright | `npm run build && npx next start -p 3100 & BASE_URL=http://localhost:3100 npm run test:e2e` | 24 passing (demo) |
| Static | TypeScript, ESLint | `npx tsc --noEmit`, `npm run lint` | clean |
| To add | axe-core accessibility, Supabase-backed e2e (two families, two users each), payment webhooks with signed fixtures, visual regression for the 3 directions | | |

CI recommendation: GitHub Actions running typecheck, lint, unit, DB tests (Postgres service container) and e2e on every PR.

## Development cost estimate (indicative)

Assumptions: Indian senior engineers ₹2.5–4 lakh/month, designer ₹2–3 lakh/month, part-time QA; or an agency at roughly 1.5–2× these.

| Phase | Team | Duration | Estimate |
|---|---|---|---|
| 1 remainder | 2 full-stack + 1 designer (part) + QA (part) | 8–10 weeks | ₹15–25 lakh |
| 2 | 3 full-stack + designer + QA | 12–14 weeks | ₹30–45 lakh |
| 3 | 3 full-stack + designer + QA | 10–12 weeks | ₹25–40 lakh |
| 4 | 3–4 engineers incl. media pipeline + designer + QA | 14–18 weeks | ₹40–65 lakh |

Plus one-off: legal/privacy review (DPDP Act 2023, GDPR for UK/EU users) ₹3–8 lakh; brand identity + photography ₹3–10 lakh; security penetration test before launch ₹2–5 lakh.

## Monthly operating cost estimate (indicative, early stage)

| Item | ~1,000 active families | ~25,000 active families |
|---|---|---|
| Hosting (Vercel Pro or similar) | ₹2–5k | ₹20–60k |
| Supabase (Pro + compute + storage ~0.5 → 10 TB incl. egress) | ₹3–8k | ₹1.5–4 lakh |
| LLM story generation (~₹2–10 per story) | ₹5–20k | ₹1–4 lakh |
| Transcription (~₹0.5–1.5 per audio minute) | ₹5–15k | ₹1–3 lakh |
| Email + SMS OTP | ₹2–5k | ₹30–80k |
| Payment fees (Razorpay ~2%, Stripe ~3–4% intl.) | % of revenue | % of revenue |
| Monitoring, backups, malware scanning | ₹3–8k | ₹30–60k |

Storage is the cost that grows forever: that's why plans have storage limits and why we should keep originals plus one web-optimised copy, not many renditions. Video rendering (Phase 4) must be metered with credits.

## Product catalogue (indicative test prices, configurable — not confirmed)

Personal digital biography ₹299–499 · Premium interactive memoir ₹999–1,499 · Parents' appreciation book ₹999–1,999 · Family recipe e-book ₹499–999 · Birthday tribute video ₹999–2,499 · Family documentary ₹1,999–4,999 · Wedding memory book ₹1,499–2,999 · Annual yearbook ₹999–1,999 · Retirement tribute ₹1,999–4,999 · Celebration website ₹499–1,499 · Anniversary book ₹999–1,999 · Appreciation cards ₹99–299 · Group greetings ₹299–599 · Digital letters ₹199–499 · Family podcast ₹499–1,499 · Audiobook ₹499–1,499 · Digital magazine ₹499–999 · Childhood memory book ₹999–1,999 · Love story ₹999–1,999 · Time capsule ₹299–999 · Photo restoration ₹99–299/image · Reunion album ₹499–999 · Family calendar ₹299–499 · Wisdom book ₹499–999 · Invitations ₹99–299 · Travel memory book ₹499–999 · Career journey book ₹499–999. Plans: Free · Family ~₹1,999/yr · Heritage ~₹4,999/yr.

## Deployment instructions

1. **Supabase**: create a project (Mumbai region recommended). In SQL editor, run `supabase/migrations/0001…0008` in order (0008 is idempotent and safe on existing data). Create private storage buckets as the legacy README describes.
2. **Environment** (Vercel → Settings → Environment Variables): the variables in `05-architecture-and-security.md` → "Missing configuration". Never expose `SUPABASE_SERVICE_ROLE_KEY` as `NEXT_PUBLIC_*`.
3. **Payments**: create Razorpay and/or Stripe webhooks pointing at `/api/webhooks/razorpay` and `/api/webhooks/stripe`; paste their signing secrets.
4. **Cron**: schedule `/api/future-messages/deliver` and `/api/legacy/check-inactivity` with `Authorization: Bearer $CRON_SECRET`.
5. **Deploy**: `npm ci && npm run build` (Vercel does this automatically).
6. **Verify**: `npm test`, `npm run test:db` against a scratch database, then the e2e script against the preview URL.
7. **Backups**: enable Supabase PITR; export storage nightly to a second provider (continuity plan, below).

**Continuity if the business closes:** every family can export everything (JSON + original media + PDF books) at any time, including on the free plan; we commit to 90 days' notice and a read-only export window; consider an escrow arrangement for the export service.
