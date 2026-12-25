# Anime provider research and performance, December 2026

Nexus only. Nothing here is published or on Master.

## Resources reviewed

| Resource | Snapshot | Licence | What it gave |
|---|---|---|---|
| yuzono/anime-extensions | 3057561f, 2026-12-24 | Apache-2.0 | Re:ANIME and AniKoto methods; WCO theme changes |
| salmanbappi/sb-extensions-source | 5c863a8, 2026-12-25 | Apache-2.0 | Cloned; AniKoto reference already covered by Yuzono |
| anibridge/anibridge-mappings | a7ed36e, 2026-12-20 | MIT | Episode-level TMDB to AniList mappings |
| Fribb/anime-lists | 44bff2c, 2026-12-22 | ODbL | Cloned; ID lists, less precise than AniBridge for episodes |
| NuvioMedia/NuvioDesktop | 1d282e5, 2026-12-23 | not checked | Plugin runtime and autoplay behaviour |
| NuvioMedia/NuvioTV | 697a239, 2026-12-25 | GPL | Plugin runtime and autoplay behaviour |
| yoruix/nuvio-providers, NuvioPlugin/All-in-One-Nuvio | 2026-02, 2026-10 | GPL / none found | Cloned, not examined in detail |
| Limitless-Provider-Lab (12 anime providers) | 24b4dd7 | own | Reachability and method check |

No code was copied from any of them.

## Upstream findings

- **Re:ANIME.** Upstream sends the embed page's protected data to a third-party service (`enc-dec.app`) to obtain the token and decrypt the stream. That defeats the protection, so it was not adopted.
- **AniKoto.** Upstream moved MegaPlay handling into a shared extractor that still decrypts an AES payload and uses a token scheme. No supported route found.
- **AniDB.** `anidb.app` now redirects elsewhere; upstream signs requests as the official app.
- **Provider Lab.** Each source checked from here was behind a bot challenge, unreachable, or depended on decrypting or unpacking protected data. None is a ready candidate. "Unreachable from a cloud host" does not prove it is dead.
- **WCO.** Upstream now resolves iframes in parallel and reports premium-only and server-full pages.

## Nuvio runtime facts that affect performance

| | Desktop | TV |
|---|---|---|
| `fetch` | asynchronous; requests can overlap | blocking; one at a time |
| Timers | provided | none found in the plugin runtime source |
| Default autoplay wait | 3 s | 10 s |
| Plugin limit | 60 s | 60 s runtime |

When the wait ends, autoplay chooses among streams that have arrived. These are current upstream sources; an installed build or your settings may differ. On TV, the concurrency gain below does not apply and time limits may not fire.

## Changes

| Change | Effect |
|---|---|
| Shared identity asks AniList first, Jikan only as fallback | Removes a 2.5 s stall while Jikan is down |
| Same change inside the shipped WCO bundle (2.9.2) | AniList is consulted again; the stalled Jikan call had used up WCO's whole anime-lookup budget |
| Tubi title searches run together (Desktop) | About 2.5 s saved |
| Tubi tags verified English audio `[DUB]` | Autoplay can recognise dubs |
| Tubi drops a failed copy when the same quality loads | No duplicate "Unknown" row |
| `scripts/time-provider.cjs` | Times a published provider on your own network |

## Measurements

Cloud host, fresh process per run, repository code read locally (so module download time is excluded).

| Provider | Before | After |
|---|---|---|
| Tubi, Hunter x Hunter S1E1 | 4.8 to 7.3 s | 2.3, 1.9, 1.8 s |
| Tubi, 12 other titles | not measured | 1.6 to 3.2 s |
| WCO identity and first search, 3 titles | 4.4 to 4.6 s | 1.6 to 2.1 s |
| Re:ANIME, no result | 61.8 s originally | 1.3 s |

WCO's sites refuse this host, so its real end-to-end time is unmeasured.

## Tubi coverage sample

Streams: Inuyasha, Sailor Moon, Death Note (360p), Yu Yu Hakusho (English), JoJo, Black Clover (English), Hunter x Hunter S1 and S3, Pokemon S1 and S2.
Nothing: One-Punch Man, Bleach, Attack on Titan, Naruto, Mononoke, Frieren, Spirited Away.

## Episode mapping (not implemented)

AniBridge's data resolves cases that fail today, for example Attack on Titan S4 (two cours), Demon Slayer S3 (arc season), One Piece S2 (absolute numbering) and specials. It is 9.4 MB, so it would need per-show files generated into this repository. No working provider would use it yet: Re:ANIME is blocked, AniKoto is held, Tubi numbers episodes its own way and WCO has its own matching. Build it when a consumer exists, or for WCO once on-device results show season mismatches.

## Still open

- WCO resolves its qualities one after another. Parallelising is the next candidate, once timing from your network shows it matters.
- AniKoto needs a source that permits third-party clients, with no embedded decryption or signing keys.
- Re:ANIME needs a supported API or written permission.
- Four outdated AsiaFlix and NetMirror tests.
- Black Clover's "720p" is Tubi's own tier; the picture measures 1280x666.

## Checks

- 161 of 165 tests pass; the 4 failures are the outdated ones above. WCO offline 29/29.
- Branch isolation: 0 violations. Manifest strict check: 0 errors.
- Nothing has been played in Nuvio.
