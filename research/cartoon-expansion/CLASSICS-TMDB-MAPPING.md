# Looney Tunes / Tom and Jerry — TMDB identity options (2026-12-05)

Status: **IMPLEMENTATION DEFERRED** — accurate episode identity cannot be established for the classic theatrical shorts. No provider is built on a guess.

| TMDB id | Title | Years | Seasons / eps | Notes |
|---|---|---|---|---|
| 341615 | "Looney Tunes" | — | stub (not returned by /tv now) | earlier seen as a 4-episode stub; unusable |
| 334205 | Looney Tunes: Bugs Bunny 80th Anniversary Collection | 1940– | 1 / 60 | curated 60-short collection, not the full run |
| 342052 | Looney Tunes (Tubi) | 2003 | 1 / 1 | placeholder |
| 325716 | Merrie Melodies: Starring Bugs Bunny and Friends | 1990 | 1 / 1 | placeholder |
| 32605 | The Looney Tunes Show | 2011–13 | 2 / 52 (+S0 3) | modern series, distinct show |
| 65763 | New Looney Tunes | 2015–20 | 3 / 312 | modern, segments are 2 per episode — numbering risk |
| 102321 | Looney Tunes Cartoons | 2020– | 6 / 231 (+S0 25) | modern shorts series |
| 7842 | The Tom and Jerry Show (1975) | 1975 | 1 / 48 | Hanna-Barbera TV series |
| 14705 | The Tom and Jerry Comedy Show | 1980 | 1 / 45 | |
| 4274 | Tom & Jerry Kids Show | 1990 | 4 / 195 | |
| 676 | Tom and Jerry Tales | 2006 | 2 / 78 | |
| 47480 | The Tom and Jerry Show (2014) | 2014 | 5 / 325 (+S0 1) | |

## Findings
- The 1940–1967 theatrical Tom and Jerry shorts and the 1930–1969 Looney Tunes/Merrie Melodies shorts have **no complete TMDB TV episode graph** (release order, studio production numbers and compilation re-cuts differ between sources).
- Same-named series are different shows (1975 vs 2014 Tom and Jerry Show; Looney Tunes Show vs New Looney Tunes vs Cartoons). A title-only match would silently return the wrong show: sources must be bound by year/edition AND episode title.
- Several of these series pack multiple segments per TMDB episode (New Looney Tunes, Tom and Jerry Kids): a source's per-short numbering will not align with TMDB numbering.

## Decision rule for any future implementation
1. Only TMDB ids with real episode lists (rows 32605, 65763, 102321, 7842, 14705, 4274, 676, 47480) can be matched, and only if the source exposes exact episode titles that equal the TMDB titles for that edition.
2. Theatrical-short collections (334205) can be matched only by exact short title; any source ordering differences must be checked per the numbering-audit rule.
3. No cross-edition fallback, no nearest-episode fallback.
