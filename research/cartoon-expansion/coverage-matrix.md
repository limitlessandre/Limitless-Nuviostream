> **Internet Archive = REJECTED / EXCLUDED (owner decision 2026-12-04): unstable user-upload retention.** Any Internet Archive row, column, count or result below is historical provenance only; it is NOT delivered, NOT on Nexus and NOT counted as coverage. Only Pluto TV from the feature branch was transferred.

# Coverage matrix — new providers only (LIVE_HTTP, 2026-12-04)

Generated from `data/live-matrix-2026-12-04.json` (160 provider×episode runs via the real provider modules against live Pluto/Internet Archive/TMDB; extraction + bounded media probe). **No Nuvio Mobile/Desktop playback has been performed: NATIVE_PLAYBACK = PENDING for every cell.**

Baseline providers (WCO, Tubi, NetMirror, Vidlink, ...) were NOT re-verified in this session (WCO hosts return HTTP 403 to this sandbox; no Nuvio client available), so “total working source families” below counts only what this session verified and must be added to the operator-verified baseline. Aoneroom-backed NetMirror and Vidlink are ONE family, not two.

Episodes tested: S1E1, S1E2, S1E3, S2E2 (TMDB identity from the lineup JSON). “—” = no verified stream; each failure carries an internal typed diagnostic in the JSON (e.g. NO SERIES MATCH / NO EPISODE MATCH / IDENTITY CONFLICT / HTTP 403).

| Show | TMDB | Tier | Pluto TV (verified eps) | Internet Archive (verified eps) | New verified non-WCO families | Gap to 2 new families |
|---|---|---|---|---|---|---|
| The Owl House | 92685 | A | — | — | 0 | 2 |
| Amphibia | 85349 | A | — | — | 0 | 2 |
| Gravity Falls | 40075 | A | — | S1E1,S1E2,S1E3,S2E2 | 1 | 1 |
| Adventure Time | 15260 | A | — | S1E1,S1E2,S1E3,S2E2 | 1 | 1 |
| The Amazing World of Gumball | 37606 | A | — | — | 0 | 2 |
| Steven Universe | 61175 | A | — | — | 0 | 2 |
| Regular Show | 31132 | A | — | S1E1,S1E2,S1E3,S2E2 | 1 | 1 |
| SpongeBob SquarePants | 387 | A | — | — | 0 | 2 |
| Ben 10 (2005) | 4686 | A | — | — | 0 | 2 |
| Star vs. the Forces of Evil | 61923 | A | — | — | 0 | 2 |
| Teen Titans (2003) | 604 | B | — | — | 0 | 2 |
| Danny Phantom | 2309 | B | — | — | 0 | 2 |
| The Ren & Stimpy Show | 504 | B | — | — | 0 | 2 |
| Daria | 2131 | B | S1E1,S1E2,S1E3 | S1E1,S1E2,S2E2 | 2 | 0 |
| Ed, Edd n Eddy | 606 | B | — | — | 0 | 2 |
| Rocko's Modern Life | 657 | B | — | — | 0 | 2 |
| Hey Arnold! | 537 | B | — | S1E1 | 1 | 1 |
| The Simpsons | 456 | B | — | S1E1,S1E2,S1E3,S2E2 | 1 | 1 |
| Futurama | 615 | B | — | — | 0 | 2 |
| DuckTales (2017) | 72350 | B | — | S1E1,S1E2,S1E3,S2E2 | 1 | 1 |

## Reading the numbers

- Daria is the only show with **two** new independent non-WCO families (Pluto TV S1E1–3; Internet Archive S1E1, S1E2, S2E2). Pluto carries Daria Season 1 only; later seasons correctly return NO EPISODE MATCH.
- Gravity Falls, Adventure Time, Regular Show, The Simpsons, DuckTales (2017): **one** new family (Internet Archive) each, verified on all four tested episodes incl. S2E2. Hey Arnold!: S1E1 only (combined “Downtown as Fruits / Eugene’s Bike” package; S1E2 refused as IDENTITY CONFLICT).
- Not covered by any new verified family: The Owl House, Amphibia, Gumball, Steven Universe, SpongeBob, Ben 10, Star vs. the Forces of Evil, Teen Titans (2003), Danny Phantom, The Ren & Stimpy Show, Ed Edd n Eddy (IA item access-restricted → HTTP 403), Rocko, Futurama. Strongest unreleased lead for these: the 111477 open directory (lists nearly all of them) — blocked behind a Cloudflare challenge/secret token and deliberately not bypassed.
- Target (3–5 independent families per show, ≥2 non-WCO) is **NOT met** for any show on new-provider evidence alone. Only Daria reaches 2 new non-WCO families.

## Edition/identity notes

- Daria = TMDB 2131 (1997). Pluto/IA episode titles equal TMDB titles for all matched episodes.
- The Ren & Stimpy Show = TMDB 504 (1991); no new family returned any episode (IA only has uncut DVD ISO uploads, which are not playable files).
- Classics: TMDB models Looney Tunes (341615) as a 4-episode stub and has no usable Tom and Jerry shorts graph, so TMDB-keyed classic-short providers (Supercartoons, TopCartoons, IA public-domain shorts) cannot satisfy the episode-identity rule today. Not implemented; documented as a gap.
