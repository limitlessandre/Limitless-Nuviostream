# Existing Tubi provider returns the wrong show (found 2026-12-28) — NOT FIXED, needs owner approval

Affects Nexus `limitless-tubi` 1.3.6 (`tubi-production-v4.js`) and Master `limitless-tubi` 1.3.2 (`tubi-master.js`). No provider code was changed.

| Requested | TMDB episode | Tubi series actually matched | Episode served | Nexus | Master |
|---|---|---|---|---|---|
| Amphibia S1E1 | Anne or Beast? | AMP (2026) | S01:E01 - Golden Bachelor | wrong rows | diagnostic only |
| Adventure Time S1E2 | Trouble in Lumpy Space | Outdoor Adventure Time With Cowboy Jack (2023) | Beach Safety | wrong rows | wrong rows |
| Hey Arnold! S1E2 | Eugene's Bike | Arn (2010) | Arn and Cecilia | wrong rows | wrong rows |
| The Simpsons S1E2 | Bart the Genius | Icons Unearthed: The Simpsons (2022) | The Pilot | wrong rows | wrong rows |

Rows are labelled with the requested show and `Sxx Exx`, so the user cannot tell before playing.

## Cause
`score()` gives 90 when either normalized title is a prefix of the other ("amp" / "amphibia") and 80 for any substring ("arn" in "hey arnold"); the accept threshold is 70. The year bonus only adds points; it never rejects. Episode titles are never compared with TMDB.

## Proposed fix (not applied)
Require exact normalized series title AND compatible year, then require the Tubi episode title to equal the TMDB episode title (with the numbering audit rule). Fail closed otherwise. Add one regression test per row above. Legitimate Tubi titles with different naming would need an explicit alias list.

## Reproduce
Call `getStreams(<tmdbId>, "tv", s, e)` for 85349 (1,1), 15260 (1,2), 537 (1,2), 456 (1,2) and read the `title` of Tubi's `/api/v3/content` responses. Live results depend on Tubi's catalogue at the time.

## Scope of the check
Only S1E1/S1E2-type requests for the cartoon lineup were inspected. Movies, other shows and the anime path were not tested.
