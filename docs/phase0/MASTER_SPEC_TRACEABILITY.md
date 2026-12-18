# Master specification — traceability

One row per section of the master build specification, so nothing approved is forgotten. Status uses the words in `02-feature-inventory-and-gaps.md`. "Where" points at code or a document.

| § | Requirement | Status | Where / next step |
|---|---|---|---|
| 1 | Configurable brand; exact tagline; positioning | Partially working | `lib/brand.ts` (env `NEXT_PUBLIC_BRAND_NAME`). Legacy pages still hard-code the name. |
| 2 | 100% digital, no physical fulfilment | Respected | No print/shipping anywhere in new work; legacy copy to be reviewed for print mentions. |
| 3 | Full redesign; 3 directions with working previews; semantic tokens | Working (previews + new screens) | `/preview`, `app/ui.css`, `04-design-and-ia.md`. **Awaiting your choice of direction.** |
| 4 | 12 modules; 5-item mobile nav; search; family switcher | Partially working | `components/shell/AppShell.tsx`, `/search`. Switcher shows one space until memberships are live. |
| 5 | Family Connect feed + controls | Working (demo) / planned (prod) | `/feed`, `lib/social/*`, migration 0008. Video, voice recording, mentions, notifications delivery planned. |
| 6 | Messaging and groups; no false E2E claim | Working (demo) / planned (prod) | `/messages`. Voice messages, shared albums, calls planned. |
| 7 | Member profiles incl. claimed/unclaimed/minor/deceased | Partially working | `/family/[id]`; DB columns + request tables in 0008. Editing/claiming UI planned. |
| 8 | Relationship graph, kinship terms, how-are-we-related, tree styles, no inference | Working (demo, 3 of 20 styles) | `lib/kinship.ts`, `TreeView`. Merge/GEDCOM/relationship cards planned. |
| 9 | Family talent & business | Untested (legacy `/business`) / planned | Phase 3. |
| 10 | Onboarding options + 13-step journey; auth with OTP etc. | Untested (legacy) | Fix S5 signup; restyle on new system. Mobile OTP blocked on SMS provider. |
| 11 | Personalised questionnaires and journeys | Untested (legacy `/begin`) | Quick 17-question flow on new system next. |
| 12 | Source-based story generation, no fabrication, versions | Untested (legacy) / planned | Needs `ANTHROPIC_API_KEY`; fact/uncertain labelling to build. |
| 13 | Multilingual audio/video, original transcript preserved | Partially (data model) | `VoiceClip` keeps original + optional translation; recording/transcription UI to rebuild. |
| 14 | Celebrate Someone | Planned (Phase 1 needs one appreciation-book workflow) | Backlog item 10. |
| 15 | Memory Vault | Untested (legacy `/album`) / planned | |
| 16 | Voices We Love | Planned | |
| 17 | Legacy Studio catalogue, configurable prices | Planned | Prices recorded in `06-…`. |
| 18 | Interactive digital book engine | Partially (reader only, preview) | `BookReader`. Editor, PDF, sharing planned. |
| 19 | Video engine; never present storyboards as videos | Planned | Phase 4. |
| 20 | Our Roots; no sensitive inference | Untested (legacy `/map`, `/values`) / planned | |
| 21 | Recipes and wisdom | Untested (legacy `/values`) / planned | |
| 22 | Family Corner | Planned | |
| 23 | Calendar and events | Mocked (upcoming card) / planned | Phase 2. |
| 24 | For Future Generations; no auto life-event detection | Untested (legacy `/future`) / planned | Key management design required before enabling sealed messages. |
| 25 | Discover & Ask, permission-respecting | Partially working (search) | `lib/social/search.ts` (unit-tested exclusions). LLM Ask untested. |
| 26 | i18n and cultural fit; India-first sample data | Partially | Indian sample family; kinship in 4 languages; UI locales legacy. |
| 27 | Elderly accessibility | Partially working | Large text, contrast, motion, dark mode, big targets, keyboard tree. Voice-first + read-aloud instructions planned. |
| 28 | Plans, payments, credits, export after cancelling | Untested (legacy checkout + verified webhooks) / planned | |
| 29 | Competitor research matrix | Done (with "requires investigation" gaps) | `03-competitor-research.md`. |
| 30 | Normalised schema, migrations preserving data | Partially (0008) | `05-architecture-and-security.md` lists remaining tables. |
| 31 | Privacy and security | Partially | RLS fixes tested; open items S5, S6, storage, break-glass, key management. |
| 32 | Demo mode | Working | e2e-tested isolation, persistence, reset, exit, labels. Page-aware guide exists on legacy pages only. |
| 33 | Admin and business operations | Planned | `audit_logs`, `reports` tables exist. |
| 34 | Ethical growth features | Planned | No dark patterns in new code. |
| 35 | Phased roadmap with dependencies, criteria, tests | Done | `06-…`. |
| 36 | End-to-end testing | Partially working | 53 unit, 65 DB, 24 e2e. Supabase-backed e2e, payments, a11y audit to add. |
| 37 | Deliverables (17 + per-phase report) | Done for Phase 0 + increment 1 | `docs/phase0/`. |
| 38 | Co-founder suggestions | Done | `07-cofounder-suggestions.md`. |
