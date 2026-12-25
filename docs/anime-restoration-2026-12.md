# Anime provider restoration, December 2026

Status: local Nexus work only. Nothing pushed. No native Nuvio validation yet. Measurements come from a cloud container, not a device.

## Provider health

| Provider | Before | Root cause | Nexus (local) | Master | Time |
|---|---|---|---|---|---|
| AniKoto Resurrection Test 0.2.2 | Error row only | 3.5s identity budget; 6-server cut dropped DUB; season ignored; wrong remake/arc | Streams (VidPlay only). **Held: see "AniKoto access mechanism"** | Not carried | 3.3-7.3s |
| Re:ANIME 1.8.1 | 62s, then false "No Episode" row | Identity stall; FlixCloud downloads now need a CAPTCHA | **Unavailable**; empty in about 3.5s | Unchanged until isolation | 3.3-3.8s |
| Tubi 1.3.2 | About 64s | Identity stall; Japanese audio reported as English | Streams where Tubi has the title | Unchanged until approval | 5-7s |
| WCO 2.9.1 | Working for the user | Not changed | Offline 29/29. Live untested: site returns 403 to this container | Unchanged | - |

## Re:ANIME: unavailable pending a supported access method

FlixCloud's download data now carries a Cloudflare Turnstile site key and a token endpoint instead of a token (7 of 7 titles checked, 2026-12-25). Turnstile is an access control and is not worked around. Do not spend effort re-testing this endpoint until FlixCloud or Re:ANIME offers a supported method. Timeout and error-handling fixes are retained.

## AniKoto access mechanism (decision needed)

`anikoto-resurrection-nexus-v1.js` contains, from before this work: a key and IV that decrypt the MegaPlay/VidTube `enc` payload, an HMAC secret that signs the CDN `token` parameter (`signMedia`), and the keys for the site's `vrf` parameter. On Frieren S1E1 the decrypt ran 8 times and the signer 8 times, and both playable URLs carried a signed token. The restored streams therefore depend on producing tokens the host intends only its own player to produce. It is also fragile: any key rotation breaks it.

Recommendation: do not push or promote AniKoto unless you have permission from the service or accept it as out of bounds and drop it. Its changes are a separate commit. Dropping that commit is not enough by itself: the previous AniKoto code now clears its identity step and returns streams again, with the same keys and without the season or remake guards. Set its manifest entry to `enabled: false` as well.

Other hard-coded keys: TMDB API keys in several providers (normal for client-side code, but public and shared; rotation would break several providers at once).

## Strict provider standards check (live output)

| Output | Errors | Notes |
|---|---:|---|
| AniKoto playable rows (2 titles) | 0 | 1 review: selection completeness unproved |
| AniKoto DIAG row | 2 | DIAGNOSTIC_FORMAT, DIAGNOSTIC_PLAYBACK_SAFETY |
| Tubi HxH (4 rows) | 6 | MIRROR_EVIDENCE x4, REDUNDANT_QUALITY x2 |
| Tubi Pokemon (2 rows) | 3 | MIRROR_EVIDENCE x2, REDUNDANT_QUALITY x1 |
| Tubi DIAG row | 2 | Same two diagnostic errors |
| Re:ANIME empty result | 1 / 0 | UNEXPLAINED_EMPTY; 0 when recorded as the documented API limitation |
| Manifest against published Nexus | 0 | |

The Tubi mirrors are two CDN hostnames for one asset, and the DIAG rows use a favicon URL that autoplay could select. Both predate this work and were left alone. Fixing them needs a decision: drop the second CDN row, and return no row instead of DIAG.

## Episode and identity mapping

Now fails closed: wrong broadcast year; MAL id mismatch; same-titled entries that cannot be told apart; later-season arc names claiming season 1; "Part 2+" entries for a season start; later seasons TMDB numbers continuously; specials (AniKoto).

Known gaps (nothing returned, never another episode in the cases tested):

- Arc-named seasons with no number (Demon Slayer S3, Attack on Titan S4).
- Cours TMDB merges into season 1 beyond the first entry's length (JJK S1E30, Dandadan S1E13).
- Continuous numbering (One Piece later seasons).
- Specials.

Residual risk: a season-1 request relies on the source page's numbering matching TMDB's. No count or air-date cross-check exists. A general next step would be mapping through AniList relations and episode counts.

## Cross-branch dependencies

Published heads: Nexus `46e3e8e`, Master `e47bd39`.

Master loads these from the **Nexus branch head**:

| File | Last changed on Nexus | Master chain | Same file also on Master |
|---|---|---|---|
| anime-identity.js | 26b54dd | Re:ANIME, Tubi | identical |
| reanime-season-aware-v1.js | f777e66 | Re:ANIME | no |
| reanime-resilient-v2.js | 5293882 | Re:ANIME | identical |
| reanime-resilient.js | 22219b4 | Re:ANIME | identical |
| tubi-production-v3.js | ebb4b52 | Tubi | identical |
| tubi-production.js | 371a4e9 | Tubi | identical |
| tubi-nexus-probe-v5.js | 9fd9941 | Tubi | identical |

Master pins: `reanime-production-v5.js` at `e076be0`; `tubi-production-v4.js` at `0dc4cae`; `kisskh-production-v2.js` at `0dc4cae`, which pins `kisskh-standalone-nexus-v1.js` at `8e48328`; `anime-identity.js` core at `a6e9abb` (inside the file above). All four commits are on published Nexus. A pin does not help where the pinned file itself loads from the branch head (Re:ANIME, Tubi).

Self-contained on Master: WCO (its Nexus URLs are served from its own bundle and unbundled names throw), AsiaFlix, NetMirror, Vidlink. Vidlink uses the third-party service enc-dec.app, which is not a branch dependency.

**Consequence:** the local Nexus commits change three head-loaded files (anime-identity, season-aware-v1, resilient-v2). Pushing Nexus today would change Master's Re:ANIME and Tubi.

## Proposed isolation (not implemented)

1. **Recommended:** on Master, build Re:ANIME and Tubi as self-contained files from the exact published blobs above, the way WCO is built. Behaviour is identical to today. Add a Master test that fails on any `refs/heads/Limitless-nexus` URL reaching the network. Publish after approval, then push Nexus.
2. **Fallback, Master untouched:** put the Nexus fixes under new filenames and leave the seven head-loaded files byte-identical. This protects one push only and duplicates files.

KissKH's pins are safe while Nexus history is never rewritten; vendor it at its next promotion.

Release flow: fix on Nexus; automated and local tests; push Nexus when authorized; native Nuvio test; explicit confirmation; copy approved bytes into Master-local files; test Master on its own; publish when authorized. Master references only Master files.

Existing local Master commit `4778325` (Tubi audio labels, version bumps) is unpushed and predates this rule. Do not publish it; it will be redone from the approved Nexus code. Its Re:ANIME version bump has no effect on its own.

## Existing test failures (not repaired)

| Test | Missing file | Removed by cleanup |
|---|---|---|
| asiaflix-probe | asiaflix-nexus-probe-v3.js | yes |
| netmirror-device-candidate | netmirror-standalone-nexus-v1.js | yes |
| netmirror-hls | netmirror-standalone-nexus-v1.js | yes |
| netmirror-standalone | netmirror-standalone-nexus-v1.js | yes |

All four are outdated tests, not observed provider regressions. They also mean those behaviours are not currently covered for the replacement files.

## Native Nuvio test checklist (after a Nexus push)

Record time to results, the top row, and whether autoplay picked it.

| # | Title | Expected |
|---|---|---|
| 1 | Frieren S1E5 | AniKoto DUB+SUB FHD 1080p first; English audio; subtitles selectable |
| 2 | Jujutsu Kaisen S1E1 | Yuji's first episode, not the Culling Game |
| 3 | Hunter x Hunter (2011) S1E1 | 2011 series at 1080p; Tubi 720p says Japanese |
| 4 | Fruits Basket (2019) S1E1 | 2019 series |
| 5 | My Hero Academia S4E3 | Season 4 episode |
| 6 | Attack on Titan S3E13 | "The Town Where Everything Began" |
| 7 | Your Name | DUB listed first, 1080p |
| 8 | Naruto S1E1 | SD 480p DUB+SUB, not labelled higher |
| 9 | Dandadan S1E13, Frieren S0E1 | No playable AniKoto row; never another episode |
| 10 | Frieren S1E1, Re:ANIME | No rows within about 5s |
| 11 | Pokemon S1E1, Tubi | Tag UNK; language not claimed as English |
| 12 | Autoplay on 1, 2 and 9 | Picks DUB 1080p; never a DIAG row (known risk) |
| 13 | WCO: your usual anime, cartoon and movie | Same results and timing as before |

Items 1-7 for AniKoto apply only if you keep it. Times should be under about 10s.

Caveat: from another network more AniKoto hosts may answer than did from this container.
