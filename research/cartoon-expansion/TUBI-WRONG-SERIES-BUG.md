# Existing Tubi provider returns the wrong show (found 2026-12-28) — FIXED on Nexus (1.3.8); Master 1.3.2 still affected

Affects Nexus `limitless-tubi` 1.3.6 (`tubi-production-v4.js`) and Master `limitless-tubi` 1.3.2 (`tubi-master.js`). Owner approved the Nexus repair on 2026-12-28.

| Requested | TMDB episode | Tubi series actually matched | Episode served | Nexus | Master |
|---|---|---|---|---|---|
| Amphibia S1E1 | Anne or Beast? | AMP (2026) | S01:E01 - Golden Bachelor | wrong rows | diagnostic only |
| Adventure Time S1E2 | Trouble in Lumpy Space | Outdoor Adventure Time With Cowboy Jack (2023) | Beach Safety | wrong rows | wrong rows |
| Hey Arnold! S1E2 | Eugene's Bike | Arn (2010) | Arn and Cecilia | wrong rows | wrong rows |
| The Simpsons S1E2 | Bart the Genius | Icons Unearthed: The Simpsons (2022) | The Pilot | wrong rows | wrong rows |

Rows are labelled with the requested show and `Sxx Exx`, so the user cannot tell before playing.

## Cause
`score()` gives 90 when either normalized title is a prefix of the other ("amp" / "amphibia") and 80 for any substring ("arn" in "hey arnold"); the accept threshold is 70. The year bonus only adds points; it never rejects. Episode titles are never compared with TMDB.

## Original proposal (superseded by the applied fix below)
Require exact normalized series title AND compatible year, then require the Tubi episode title to equal the TMDB episode title (with the numbering audit rule). Fail closed otherwise. Add one regression test per row above. Legitimate Tubi titles with different naming would need an explicit alias list.

## Reproduce
Call `getStreams(<tmdbId>, "tv", s, e)` for 85349 (1,1), 15260 (1,2), 537 (1,2), 456 (1,2) and read the `title` of Tubi's `/api/v3/content` responses. Live results depend on Tubi's catalogue at the time.

## Scope of the check
Only S1E1/S1E2-type requests for the cartoon lineup were inspected. Movies, other shows and the anime path were not tested.

## Applied fix (Tubi 1.3.7, 2026-12-28)
Where: `tubi-nexus-probe-v5.js` (matching and episode selection), `tubi-production.js` (old episode patches removed), `tubi-production-v3.js` (Power Rangers season titles become the accepted names).
- Series: normalized equality with the TMDB title, original title, US/GB/CA/AU alternative titles, or Power Rangers season title. A longer/shorter title is used only if the requested episode title also matches. Year orders candidates; Tubi years are unreliable (Ed, Edd n Eddy 2008), so it does not reject exact series on its own.
- Episode: requested season only; TMDB episode title first (follows different ordering), then number. Positional fallback removed. Coordinates alone only when a side has a generic title, the series is exact and the year is compatible.
- Movies: exact title, year within 1 when both known.
- Anime: same scorer and episode mapping. Episode titles are NOT verified for anime.

## Live comparison, old vs fixed (2026-12-28)
- Refused now: AMP, Outdoor Adventure Time, Arn, Icons Unearthed; also the sequel "Peninsula" that was served for "Train to Busan".
- Corrected: Forensic Files S2E1 served "The Dirty Deed"; now serves "The Common Thread" (Tubi E08).
- Same result: Power Rangers S1E1/S2E5/S4E3/S6E1, My Little Pony, Kitchen Nightmares, Everybody Hates Chris.
- Stops returning: Unsolved Mysteries (TMDB 126). Tubi splits it into "With Robert Stack/Dennis Farina" with only "Episode N" titles, so identity cannot be proven.
- Widevine only, unchanged: Ed, Edd n Eddy, Dexter's Laboratory, Courage, The Flintstones.
- Tubi search did not return Amphibia, The Simpsons, Hey Arnold! or Ren & Stimpy.

## Tests
`tests/tubi-identity.test.cjs` (four reported failures plus positive cases), existing Tubi suites, strict fixture `tests/fixtures/tubi-strict.json` (hand-built from the live row shape). Native playback PENDING USER TEST.

## Second wrong-show path (1.3.8)
Spider-Man (1994) served "Super Adam": the shared identity layer marks animation with a JP production country as anime, which skipped the strict rules, and the alias "Hörümçək-Adam" normalized to the fragment "adam". Now the Tubi anime route needs Japanese original language or an explicit anime request, and non-Latin aliases are ignored (Tubi only; `anime-identity.js` untouched). Old-vs-new on InuYasha, Beyblade, Sailor Moon: identical. "Ten" now equals "10" (Ben 10 S1E1; Tubi copy is Widevine only).

Open observation, pre-existing: Beyblade S1E1 (anime route) returns an episode titled in Spanish ("El asaltante de cuchillas"), tagged [UNK].

## Lineup coverage with 1.3.8 (S1E1 and S2E1 checked)
Playable lineup rows: none. Widevine only: Ed, Edd n Eddy, Teen Titans, Ben 10 (S2E1). Not in Tubi search: the other lineup shows. Outside the lineup, playable: Power Rangers, My Little Pony.
