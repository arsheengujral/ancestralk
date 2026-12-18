# 03 · Competitor research matrix

**Research date:** 18 December 2026. **Method:** public web search results and listings only. **Nothing here was hands-on tested** — every feature is "publicly advertised", not "verified working". Prices change often and some figures come from third-party listings; treat them as indicative. Founding/launch dates are deliberately left blank unless a primary source stated them — the brief says not to guess.

Network note: this build environment could reach search results but not most company websites directly, so several Indian competitors could not be researched at all. They are marked **Requires investigation** rather than guessed.

## Matrix

| Company | Website | Audience | Public pricing (as found) | Networking / messaging | Tree / relationships | Stories, voice, books | Appreciation / events | Strengths | Weaknesses (for our market) | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Storyworth | storyworth.com | Adult children gifting a parent | ~US$69 Basic, ~$99 colour; "unlimited" tier ~$179–199 (one year of questions + printed book) | No | No | Weekly emailed questions; voice answers with transcription; printed book | Gift-led | Simple weekly cadence; strong gifting proposition | Print-centric; single storyteller; English/US-centric | Search results, official domain |
| Remento | remento.co | Families recording a parent | ~US$99/yr; extra book ~$69; ebook ~$50 | No | No | Voice/video prompts, transcripts, QR codes linking printed pages to recordings | Gift-led | Voice-first; QR bridge to audio | Print-centric | Search results |
| Memorygram | memorygram.com | Gift buyers | One-off purchase (no subscription), figures not confirmed | No | No | Phone interviewer, QR voice codes, hardcover + PDF ebook | Gift-led | Interview done for the customer | Manual interviewing (we exclude manual ops) | Search results |
| Tribute | tribute.co | Group video montages | DIY from ~$29–35 (sources conflict); Concierge ~$99 | No | No | Group video compilation | Birthdays, retirements, weddings | Easy contributor links | Video only; no family space | Search results |
| Kudoboard | kudoboard.com | Workplaces + families | Third-party listings conflict (US$25/user/mo; $299/yr; $38) — **unverified** | No | No | Group boards with text/photo/GIF/video | Group appreciation boards | Frictionless contribution | Not family-oriented; pricing unclear | Capterra/Slashdot/GetApp listings |
| FamilyWall | familywall.com | Household organisation | Free; Premium ~US$44.99/yr (≈€39.99), 25 GB | Yes (private family messaging) | No | No | Shared calendar, lists, location | Daily-use utility | No legacy/story layer | Search results |
| FamilyAlbum | (official URL not confirmed) | Parents sharing child photos | Free with unlimited photo storage; Premium ~$5.99/mo; Pro ~$10.99/mo (US snapshot) | Comments on photos | No | Photo books (print) | Milestones | Grandparent-friendly simplicity | Child-photo focus only | Search results |
| MyHeritage | myheritage.com | Genealogy hobbyists | Free tree up to 250 people, 500 MB; Complete ~US$299/yr (undated third-party) | Limited | Large trees, record matching, DNA | Photo enhance/colourise/animate | No | Records + photo tools | Clinical, Western-record centric, DNA (excluded for us) | Search results |
| Ancestry | ancestry.com | Genealogy | Subscription; ~US$59.99/mo All Access (coupon blog — unverified) | No | Trees, records, DNA | Limited | No | Records depth | Expensive; DNA; not celebratory | Search results |
| FamilySearch | familysearch.org | Genealogy (non-profit) | Free | Limited | Shared world tree, records | Memories (photos, audio) | No | Free, huge | Shared global tree = less privacy | Search results |
| FamilyaConnect | familyaconnect.com | Indian families (per RootsTech listing) | Not found | Requires investigation | Requires investigation | Requires investigation | Requires investigation | — | — | RootsTech listing linking to purvaj.com |
| Kulvriksh | kulvriksh.org | Indian families | Not found | An App Store app named "Kulvriksh" is listed as social networking — **may not be the same company** | Requires investigation | Requires investigation | Requires investigation | — | — | App Store listing |
| Anantvansh | anantvansh.com | — | — | Requires investigation | | | | | | No results reachable |
| Rootsarchive | rootsarchive.com | — | — | Requires investigation | | | | | | No results reachable |
| Vedarth | vedarth.com | — | — | Requires investigation | | | | | | No results reachable |
| Imeourstory | imeourstory.com | — | — | Requires investigation | | | | | | No results reachable |
| Newlywords | newlywords.com | — | — | Requires investigation | | | | | | No results reachable |
| Famberry | famberry.co.uk | — | — | Requires investigation | | | | | | No results reachable |

**Other relevant players found:** Vanshdhara, Vamsha, Parivar Setu, ClansRoot (Indian family-tree apps — requires investigation); Life360 (location, not relevant); Google Photos/WhatsApp groups (the real incumbent behaviour in Indian families).

## The honest competitive picture

The strongest substitute in India is **WhatsApp family groups + Google Photos**, not any of the above. They are free, everyone already uses them, and they fail at exactly what we are building: memories get lost in chat scroll, there is no structure (who is who, how we are related), no long-term archive, no privacy between branches, and no way to turn love into a keepsake.

## Feature coverage vs. our platform

| Competitor feature | Seen at | Our status |
|---|---|---|
| Weekly emailed story question | Storyworth | **Planned** (Family Corner weekly question; notification pref exists) |
| Voice answers with transcription | Storyworth, Remento | **Partially implemented** (legacy transcription route — untested; original-transcript model in place) |
| QR codes in books linking to audio | Remento, Memorygram | **Not relevant as print**; the digital book plays audio inline — **Planned** |
| Printed books | most | **Not relevant** (brief: 100% digital) |
| Group contribution links | Tribute, Kudoboard | **Missing → Planned (Phase 2, top priority)** |
| Group video montage | Tribute | **Planned (Phase 4 video engine)** |
| Private family messaging | FamilyWall | **Already working (demo)**; prod wiring planned |
| Shared calendar and lists | FamilyWall | **Planned** (calendar Phase 2; shared lists — new suggestion) |
| Location sharing | FamilyWall, Life360 | **Not relevant** (privacy risk; out of scope) |
| Unlimited free photo storage | FamilyAlbum | **Not relevant** (brief forbids unsustainable promises) |
| Child milestone timeline | FamilyAlbum | **Planned** (child memory journeys §24) |
| Large free tree | MyHeritage, FamilySearch | **Partially implemented** (tree works; limits configurable per plan) |
| Record matching / DNA | MyHeritage, Ancestry | **Not relevant** (excluded) |
| Photo enhance / colourise | MyHeritage | **Planned (Phase 4)** — originals kept, modified media labelled |
| Photo animation of faces | MyHeritage | **Not relevant** — conflicts with "no synthetic impersonation" principle |
| Shared global tree | FamilySearch | **Not relevant** — each family space is private by design |
| GEDCOM import/export | genealogy tools | **Requires investigation** (legacy `/import` untested) |

## Differentiation we should own

1. **Living-first celebration**, not memorial or genealogy.
2. **Indian kinship intelligence** — "Rohan is your Chachera Bhai" with the path drawn — nobody above does this.
3. **Private family network + keepsakes in one place**: the feed feeds the book.
4. **Voice in the original language**, transcript preserved, translation optional.
5. **Digital-only, instantly delivered gifts** priced for India.
