> **Internet Archive = REJECTED / EXCLUDED (owner decision 2026-12-04): unstable user-upload retention.** Any Internet Archive row, column, count or result below is historical provenance only; it is NOT delivered, NOT on Nexus and NOT counted as coverage. Only Pluto TV from the feature branch was transferred.

# Western-cartoon candidate review (2026-12-04)

Evidence levels: DISCOVERED < SOURCE_INSPECTED < LIVE_HTTP < NATIVE_PLAYBACK (none reached; no Nuvio client available in this sandbox). REJECTED/BLOCKED carry a reason. WCO family = baseline, never counted as an independent alternative.

Probe environment: sandbox egress is allowlisted (many hosts return no connection); curl from here gets 403 from WCO hosts, so WCO itself could not be re-verified live here.

| # | Candidate | Source family / backend | Lineage (original code) | Western-cartoon coverage evidenced | Result |
|---|---|---|---|---|---|
| 1 | **Pluto TV on-demand** | Pluto first-party API (boot/service-vod/stitcher) | official service; no 3rd-party code | **Daria** S1 (13 eps, titles identical to TMDB for S1E1-3); no Owl House/Amphibia/Gravity Falls/Ren&Stimpy/Rocko/Hey Arnold/etc. in VOD search; SpongeBob is a linear "timeline" only | LIVE_HTTP → **IMPLEMENT** (`pluto-cartoons`) |
| 2 | **Internet Archive episode files** | archive.org first-party search/metadata/download | official API | user-uploaded episode files: Gravity Falls, Adventure Time, Regular Show, Daria, The Simpsons, DuckTales (2017) (S1E1/E2/E3/S2E2 verified), Hey Arnold! S1E1 | LIVE_HTTP → **IMPLEMENTED** (`limitless-internet-archive-cartoons`). Classic public-domain shorts are NOT usable: TMDB has no episode graph for them |
| 3 | 111477 open directory | a.111477.xyz index + p.111477.xyz download + st.111477.xyz Stremio config | SA7ANI dahmermovies (token-gated) | Index lists Owl House, Amphibia, Gravity Falls, Adventure Time, Gumball, Steven Universe, Regular Show, SpongeBob, Ben 10, Star vs., Teen Titans, Danny Phantom, Ren & Stimpy, Daria, Ed Edd n Eddy, Rocko, Hey Arnold, Simpsons, Futurama, DuckTales (S1 mkv files with correct SxxExx titles) | **BLOCKED**: downloads sit behind a Cloudflare managed challenge; Stremio endpoint needs a secret token. Not bypassed. Highest-coverage lead if the operator can supply an authorised access path. |
| 4 | vidrock.net | vidrock API `/api/tv/{tmdb}/{s}/{e}` → encrypted URLs → HLS on rotating CDNs, VTT subs (English) | SA7ANI vidrock (obfuscated), Streamline src/_shared/sources/vidrock.js (AGPL) | Owl House S1E1 returns 5+ HLS servers + English VTT (browser capture) | LIVE_HTTP (browser); decrypt step lives in obfuscated client → DEFERRED, needs license-safe clean-room work |
| 5 | vidsrc family (vidsrc.to, vsembed.ru, vaplayer.ru, data.vidsrc.sh) | vidsrc: tmdb→api.php→rotating embed domains with `vs=` token | SA7ANI playimdb (obfuscated), Streamline vaplayer | Owl House S1E1 file identity returned (S01E01 title match) | LIVE_HTTP (metadata only); player chain is iframe/token based → DEFERRED |
| 6 | vidlink.pro | Aoneroom/MovieBox media (hakunaymatata CDN) | already in Nexus | observed in browser capture | **NOT INDEPENDENT of NetMirror/MovieBox** (same media backend) - already counted in baseline |
| 7 | vidzee / videasy / vidfast / vidcore / hexa / primesrc / cinejoy / allmovieland | TMDB-keyed embed APIs | Streamline (AGPL, readable src, ports of CineStream) | vidfast: Cloudflare "Attention Required" page; others untested | SOURCE_INSPECTED; need per-site live proof |
| 8 | Supercartoons | supercartoons.net WP site | Kraptor123/Cs-Karma Supercartoons (Kotlin) | classic shorts only (home page lists Pink Panther, etc.) | LIVE_HTTP (site 200) → candidate for classics |
| 9 | TopCartoons | www.topcartoons.tv WP site (same WP structure family as Supercartoons?) | phisher98 Topcartoons; SA7ANI (obfuscated) | search for Gravity Falls/Owl House returns none; classic shorts | LIVE_HTTP → classics only; independence from Supercartoons unproven |
| 10 | ToonStream / PureToons | toonstream.us(+rubystm.com) | SA7ANI toonstream.js | search "gravity falls" → no result; Hindi/anime-heavy | REJECTED for Western coverage (re-test other titles later) |
| 11 | kimcartoon.com.co | WP anime clone | - | search returns unrelated anime index | REJECTED (anime) |
| 12 | animetoon.org | JS-redirect bot wall | - | not reachable without JS | BLOCKED |
| 13 | Torrentio (Stremio) | torrent indexers, infoHash | TheBeastLT/torrentio-scraper | P2P/debrid only | OUT OF SCOPE for HTTP provider; separate P2P path (needs debrid/P2P gate testing) |
| 14 | WebStreamr | Stremio addon | webstreamr | public instance deprecated | REJECTED |
| 15 | Vega plugins | - | vega-org/plugins | only archive/jellyfin/nasa/plex/webdav providers | REJECTED (no cartoon sources) |
| 16 | Wcoflix (CloudStream) | WCO family | Cs-Karma | - | NOT INDEPENDENT (WCO family) |
| 17 | StreamPlay / SuperStream (CloudStream) | TMDB aggregators of the embed families above | phisher98 | wrappers | NOT a separate family (aggregates #4/#5/#7) |
| 18 | MovieBox / NetMirror | Aoneroom | already in Nexus | - | baseline, same family as #6 |
| 19 | Tubi | Tubi API | already in Nexus | - | baseline (excluded by brief) |
| 20 | Kodi / SkyStream / Hikari add-ons | various | xbmc/repo-plugins, skystream, hikari | not yet mined | DISCOVERED |

| 21 | Plex Discover (anonymous token) | plex.tv metadata + availabilities | - | Search finds Amphibia, Gumball, SpongeBob, Daria, Hey Arnold!, Simpsons, Futurama, DuckTales... but availabilities are subscription/buy (Disney+, Paramount+, Max, Hulu...) — metadata/availability oracle only, DRM'd services | REJECTED as stream source |
| 22 | PrimeSrc | primesrc.me `/api/v1/s` (plain JSON, identity echo S/E/title, Dood/Mixdrop servers) + `/api/v1/l` | Streamline (AGPL) | Owl House S1E1 identity returned with 4 file-host servers | **BLOCKED**: link endpoint behind Cloudflare managed challenge; not bypassed |
| 23 | Hexa / Videasy | TMDB embed APIs | Streamline | - | REJECTED: depend on a third-party decrypt service + captcha-style token header; not a self-contained extraction |
| 24 | Vidzee | player.vidzee.wtf `/api/server` | Streamline (AES secret) | API now returns an HTML SPA page, not JSON | REJECTED/STALE: ported protocol no longer valid |

Conclusion: only #1 (Pluto TV) and #2 (Internet Archive) were independent, first-party, non-obfuscated and verifiably extractable from this sandbox; both are implemented. #3 (111477) would add by far the most coverage but is gated by Cloudflare/secret token and was deliberately not bypassed. 15+ candidates were reviewed (24 rows above); the up-to-ten ceiling was NOT reached — two verified providers is the defensible number today.

## Round 2 (2026-12-05) — Nexus-era probes
| Candidate | Result | Evidence |
|---|---|---|
| kimcartoon.com.co | REJECTED | anime catalogue; search ignores Western titles |
| animetoon.tv | REJECTED | stub page |
| Kodi repo-plugins (matrix/omega) | MINED | only first-party broadcaster add-ons (aswim = Adult Swim, plutotv, pbskids, crackle); no new open Western-cartoon family beyond Pluto |
| Xumo Play (valencia-app-mds.xumo.com) | NOT VIABLE | web app is live-channel centred; VOD cartoon catalogue not found; geoId handshake undocumented |
| Plex free (clients.plex.tv anonymous) | BLOCKED | anonymous endpoint 404; account/token required |
| Nepu (nepu.io, CloudStream raghav) | BLOCKED | Cloudflare 403; plugin ships its own CF-solver (not used) |
| movienestbd.best | REJECTED | Simpsons S1–S3 only for the lineup; depends on r.jina.ai proxy + third-party encode workers |
| allmovieland (Streamline port) | REJECTED (stale) | domain rotated (.one -> .art); site is now a Hindi/Tamil catalogue; protocol no longer matches |
| movy.sx / api.wecollege.net | BLOCKED | Cloudflare 403 |
| playimdb / vaplayer.ru -> nextgencloudfabric.com (cb-providers `playimdb.js`) | BLOCKED | Embed chain is plain until `streamdata.vaplayer.ru/api.php`, which needs a signed, IP/title-bound `api_token` minted by the embed page; request returned 403 "invalid api token" even in a real browser. Client script is obfuscated (not executed). Token requirement not bypassed |
| castle (`api.hlowb.com`), movix, redflix.biz (SA7ANI) | NOT PURSUED | castle API root 404 and needs signed requests; movix/redflix catalogues are generic movie/TV mirrors with no verified Western-cartoon coverage |

## Round 3 (2026-12-25) — Stremio / SkyStream / Hikari / Nuvio manifest repos
Mined manifests: A2R14N, Abinanthankv, D3adlyRocket All-in-One (66 providers), JaredJomar, arifbutitv, bebokurd, Gowaru (French), KennethJYS (Latino). Almost all are either the already-blocked embed families, anime/Indian/Arabic/French/Latino catalogues, or wrappers of Aoneroom/111477/vidrock.
| Candidate | Result | Evidence |
|---|---|---|
| Stremio addons (Torrentio, MediaFusion, Comet-style) | NOT VIABLE | P2P/debrid (user credentials) — no direct-HTTP independent family; WebStreamr deprecated |
| xpass (play.xpass.top) | REJECTED | page issues a signed dataUrl but the payload is encrypted and decrypted by an obfuscated client script (same class as vidrock) |
| mapple.fun | BLOCKED | request-token + proof-of-work + encrypt handshake (site challenge) |
| moonflix | DEAD | all three railway backends return "Application not found" |
| movieblast (app.cloud-mb.xyz) | REJECTED | needs the Android app's embedded token, spoofed app headers and URL signing secret (impersonates app client) |
| goated.cx, fibwatch, cinemacity, vixsrc.to, peachify | BLOCKED | Cloudflare 403/522 |
| 1shows, cinefreak, vidking/videasy, vidlove, yflix, dooflix | UNREACHABLE | host not reachable via egress proxy / not resolvable |
| Hikari / SkyStream | MINED | app source only lists third-party repos (same CloudStream/Nuvio repos above); no new first-party source |
| Classics (Looney Tunes, Tom and Jerry) | DEFERRED | see `CLASSICS-TMDB-MAPPING.md` |

## Round 4 (2026-12-28): free first-party services
| Source | Result |
|---|---|
| PBS KIDS content API | IMPLEMENTED (0.1.0) |
| The CW (`cwtv.com/feed/app-2`) | UNVERIFIED. Catalogue lists Speed Racer (52), Danger Mouse (49), Monsuno (65), Strange Hill High (26), The Goode Family (13), but the video feed returned 0 items in every query form tried from this sandbox. Cause not determined (region or wrong parameters). DRM status unknown |
| Kidoodle, RetroCrush, Toon Goggles, Plex, Xumo, Roku Channel | Home pages answer; playback not examined in this round |
