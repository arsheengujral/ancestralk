# 05 · Database schema, security architecture and third-party services

## Schema (migrations 0001–0008)

Existing tables (0001–0007) are kept unchanged in shape. Migration **0008_family_network.sql** adds:

| Area | Tables / functions | Key constraints |
|---|---|---|
| Membership | `family_memberships (family_id, user_id, role owner/keeper/contributor/viewer, status active/suspended/left)` | unique (family_id, user_id); back-filled from `profiles.user_id` |
| Helpers | `auth_family_ids()`, `is_family_member(fid)`, `auth_is_family_admin(fid)`, `is_client_role()` | SECURITY DEFINER with fixed `search_path` |
| Profiles | new optional columns: preferred_name, gender, pronouns, birth_date + visibility, death_year, current city/country, cover_url, profession, bio, interests[], languages[], profile_state (claimed/unclaimed/minor/deceased), managed_by, created_by | `guard_profiles` trigger blocks privilege changes from clients |
| Relationships | `relationships (from_profile, to_profile, type parent/partner/sibling, qualifier biological/adoptive/step/half/foster/guardian/chosen, status verified/unverified/disputed)` | both ends in same family; only admins or participants may verify |
| Invitations | invites + role, profile_id, expires_at (14 d), accepted_by/at, revoked_at; `accept_invite(token)` | tokens visible to admins only; generic error on failure |
| Consent | `profile_requests` (claim/correction/removal/consent_withdrawal), `consent_records` (append-only) | |
| Safety | `user_blocks`, `user_mutes`, `is_blocked_between()`, `reports` (reason category: harassment/privacy/inappropriate/misinformation/impersonation/other) | blocks apply both ways. Note: the demo report form takes free text; the production adapter needs a category picker plus an optional details column (small follow-up migration). |
| Groups | `family_groups`, `group_members` | creator becomes admin; membership checks |
| Feed | `posts` (kind, audience family/group/members/only_me, group_id, pinned, is_memory, scheduled_for, expires_at, edited_at, deleted_at), `post_audience_members`, `post_tags` (removed_at), `comments` (parent_id), `reactions` (6 kinds, one per user), `poll_options`, `poll_votes`, `saved_posts`; `can_see_post(pid)` | `guard_posts`: pin admin-only; group posts only by members |
| Messaging | `conversations`, `conversation_members` (muted_until, read_receipts default **false**, last_read_at), `messages` (soft delete, deletion_rule); `start_direct_conversation()` | refuses blocked or non-family pairs; **not end-to-end encrypted** (documented in schema comments and UI) |
| Notifications | `notifications`, `notification_preferences` | own rows only |
| Audit | `audit_logs` | append-only; client inserts revoked |

**Not yet in the schema (next migrations):** stories/story_versions/sources, questionnaires/answers, media_assets + albums (beyond legacy), events/RSVPs, celebration_projects/contributions/contributor_tokens, books/chapters/templates, products/orders/payments/subscriptions/usage_credits/generation_jobs (with cost columns), content_embeddings (pgvector, per-row ACL), privacy_preferences, legacy_caretakers, traditions/recipes/map_places normalisation, businesses/skills/opportunities.

## Security architecture

1. **Family isolation first.** Every family-scoped row has `family_id`; every policy checks `is_family_member(family_id)`; `guard_family_id` triggers stop clients writing rows into families they are not in. Tested: 65 checks in `supabase/tests/rls_test.sql`, including cross-family reads/writes of profiles, posts, comments, reactions, groups, conversations, messages, invites and relationships.
2. **Content-level permissions on top.** Posts go through `can_see_post` (audience, group membership, selected members, schedule, expiry, blocks). Messages are visible only to conversation members.
3. **No client privilege changes.** Role, admin, family and account links are only changed by SECURITY DEFINER functions or the service role on the server.
4. **Service-role key server-only** (`lib/supabase/admin.ts` is `server-only`). Used for webhooks and admin routes; never shipped to the browser.
5. **Paid endpoints** (`story/generate`, `voice/transcribe`, `ask`, `assistant`, `text/polish`) check a signed-in caller server-side (`requireCaller`) and rate-limit. Gap: the rate limiter is per-instance (S6).
6. **Media**: legacy uploads use Supabase Storage. Target design: private buckets, paths `family_id/…`, storage RLS on `foldername[1]`, short-lived signed URLs (≤ 1 h), MIME + size validation server-side, malware scanning (ClamAV in a worker or a provider), EXIF location stripping by default.
7. **Search and Ask**: retrieval must filter by the same permission functions **before** ranking. The new demo search does this (`searchFamily` uses `feedFor` and conversation membership; unit-tested). For LLM answers: retrieve only permitted chunks, pass them as quoted data with an instruction that document text is untrusted, never include sealed future messages, cite sources.
8. **Prompt-injection posture**: uploaded text is always data; system prompts are fixed server-side; model output is never executed or used to change permissions.
9. **Admins don't see memories by default.** Support tooling should act on metadata and reports; content access requires a logged, time-limited, user-consented "break-glass" grant (to design).
10. **Audit logs** for invitations, role changes, blocks, reports, exports, deletions.
11. **Children**: minor profiles are managed by a guardian, never discoverable, never in quizzes/recommendations; ownership transfer at adulthood (to design).
12. **Encryption**: TLS in transit; provider-managed encryption at rest. Messaging is not E2E encrypted and the UI says so. Sealed future messages use an application key (`FUTURE_MESSAGE_KEY`); key rotation and escrow still need a design before enabling for customers.

## External providers and how they handle content (to confirm in contracts)

| Provider | Used for | Data sent | Notes |
|---|---|---|---|
| Supabase | DB, auth, storage | Everything | Choose an India-adjacent region (e.g. ap-south-1 Mumbai) for latency/data residency. |
| Anthropic API | Story drafts, polish, Ask | Answers/transcripts the user chose to generate from | Commercial API terms say inputs are not used for training by default — confirm current terms and set zero-retention if available. |
| OpenAI API (Whisper) | Transcription | Audio | Same check. Alternatives with stronger Indian-language coverage: Sarvam AI, Google Speech-to-Text, AI4Bharat models. |
| Stripe / Razorpay | Payments | Name, email, amount | Card data never touches our servers. |
| Email (Resend/Postmark/SES) | OTP, invites, notifications | Email + message | Needed; not configured. |
| SMS (MSG91/Twilio) | Mobile OTP | Phone | Needs DLT registration in India. |

No private family data may be used for model training without separate, informed opt-in.

## Missing configuration (exactly what is needed)

| Variable | Purpose | Without it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Real accounts and data | App runs in degraded/demo mode only |
| `SUPABASE_SERVICE_ROLE_KEY` | Webhooks, admin routes | Those routes fail closed |
| `ANTHROPIC_API_KEY` | Story generation, Ask, assistant | Generation endpoints return a clear error |
| `OPENAI_API_KEY` | Transcription | Transcription unavailable |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` / `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payments | Checkout unavailable |
| `FUTURE_MESSAGE_KEY`, `CRON_SECRET` | Sealed letters, scheduled delivery | Sealing/delivery disabled |
| Email provider (new) | OTP, invitations | Supabase default mailer (rate-limited) |
| `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_DIRECTION` (new, optional) | Brand name and default design | Defaults: "Ancestralk", "aangan" |
| Migration 0008 applied to the Supabase project | New tables and RLS fixes | Security fixes S1–S4 not live in production |
