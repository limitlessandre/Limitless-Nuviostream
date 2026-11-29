# Nexus diagnostic playback safety — initial migration

Scope: KissKH and WCO only, based on Nexus `1b9cbd901e334e385105dcc02d4024898548f714`. No Master or Provider Lab promotion. Other six providers remain unchanged until this initial solution has native validation. This is a safety update for Nexus testing, not completion of the global migration.

## Result and limits

Both updated entry points return **media rows or `[]`**, never a URL-bearing diagnostic. Their failure evidence is an allowlisted, bounded log record with canonical code, original scoped stage and season/episode coordinates. Successful streams suppress final-failure logging. There is no verified cross-client visible diagnostic row in these plugin APIs; failures will not display as stream cards. No favicon, placeholder video, blank-URL card, invented URI, or copied WCO magnet workaround is emitted as a failure result.

KissKH's old HTTP favicon is manual/autoplay eligible even when named DIAG. Regex is not a safety boundary: preferred binge-group selection precedes regex filtering. The exact old WCO hashless magnet is excluded by the examined manual/shared autoplay predicates, but that is insufficient for a universal guarantee: cached-link reuse bypasses those predicates. Neither provider can remove a URL already stored inside the application, replace in-memory results already loaded by an older provider, or patch the native player entry points.

**Already cached diagnostic URLs remain a client vulnerability.** Before testing, disable **Settings → Playback → Reuse Last Link**, refresh the Nexus repository/plugins and completely restart the app to discard old in-memory source lists. Start a new source search. Keep reuse disabled until affected cache entries are removed or the application implements validation/migration. The inspected clients do not establish a dedicated bulk-clear-link-cache UI; do not assume media/P2P/Continue-Watching cache controls remove stream links. Disabling reuse bypasses old entries; it does not erase them. Regex exclusions alone are inadequate.

## Exact provider changes

- **KissKH 1.1.2, rev=112:** retain the same immutable standalone resolver, extraction/identity/failover, row normalization, classifications, qualities, headers and subtitle routes. Remove the fallback favicon and suppress upstream diagnostic rows after normalization. Record observed loader HTTP 403/429/503, network/module failures and resolver exceptions honestly. When the unchanged inner resolver returns an unexplained empty result, record `EXTRACTION FAILED`; it does not expose enough information to claim missing content or a particular inner stage. Do not infer a downstream cause from a playable URL or guessed season mapping.
- **KissKH loader recursion fix:** a module without an export previously allowed `typeof getStreams` inside the factory to resolve to the outer wrapper and recursively invoke itself. Shadow that global binding with a factory parameter; actual local function exports continue working. The newly added missing-export test exposed the old recursion/OOM and passes with the repair.
- **WCO 2.9.1, rev=291:** append a small output boundary to the exact audited 2.9.0 self-contained bytes. Preserve original extraction, strict ownership, Guardian Fitz, multipart Power Rangers, combined Amphibia, independent legacy fallback, quality selection and 52-second budget. Preserve the observed scoped failure stage internally and suppress the final diagnostic row. No frozen inner source is changed. Existing internal diagnostics never enter normal media validation; their final output is then removed from the stream API.

`transport.js` is embedded into both standalone candidates by `build.js`; there is no new runtime code download. WCO remains self-contained. KissKH retains its existing **immutable** resolver dependency, verified by Git blob/SHA-256 and preserved in `dependencies/`; this update does not add or change executable dependencies. Full pre-update artifacts are in `baselines/`, with hashes in `provenance.json`.

No quality/audio/subtitle migration is included. A final safety boundary must not rerank or relabel legitimate results. Full frozen KissKH and WCO before/after fixture comparisons verify this scope. Known global compliance findings for unchanged extraction remain separately scoped in the original provider audit.

## Client contract investigation

Actual Kotlin source, not a guessed regex filter:

| Client | Exact source revision | Evidence |
|---|---|---|
| NuvioMobile 1.1.0-beta.4 | `6a4c781f4a901a0c7488f5f8a4c9ac08357dc0ce` | Official release tag |
| NuvioDesktop Dev | `1ece6d7ae5dbda29d0ab05952375692a56d81078` | Pinned current default branch |
| NuvioDesktop 0.1.39-alpha | `04c94b54334c6ad2a1b18f48393d2a31e0dda2fc` | Official Linux release tag; user's installed Desktop version still needs confirmation |

For each repository, inspect `composeApp/src/` paths captured with SHA-256 in `reports/client-*-provenance.json`:

1. `fullCommonMain/.../plugins/runtime/PluginRuntime.kt`, `parseJsonResults`: requires nonblank URL, no typed diagnostic discriminator; missing/blank URLs drop the row.
2. `commonMain/.../streams/StreamFetchSupport.kt`, `toStreamItem`: plugin mapping does not confer nonplayability on DIAG text.
3. `StreamModels.kt`, `playableDirectUrl` / `isSelectableForPlayback`: HTTP icons are direct playback candidates; arbitrary schemes are not a safe diagnostic API. Hashless magnet exclusion is limited to these predicates.
4. `StreamAutoPlaySelector.kt`, `evaluateAutoPlayStream`: First Stream and Regex share playback eligibility, but preferred binge-group candidates can win before regex matches; binge-only can also return early. `PlayerNextEpisodeAutoPlay.kt` calls it for early/settled selection and fallback.
5. `PlayerScreenRuntimeSourceFallback.kt`, `nextSourceFallbackCandidate`: filters tried identities then uses the same selector. There is no diagnostic exemption for favicon rows.
6. `StreamLinkCacheRepository.kt`, `getValid`: validates age/presence, not diagnostic type or media identity. `StreamDestination.kt` constructs a `PlayerLaunch(sourceUrl=cached.url)` without calling the provider/shared selector. Saved legacy favicon **and** WCO sentinel URLs survive this cache check. Reuse can thus attempt player initialization even where normal manual/autoplay predicates reject the row.
7. `StreamsScreen.kt` and `PlayerStreamList.kt` use the manual predicate. These full UI call sites were inspected, not run by the contract harness.

The JVM harness compiles the actual complete models, selector and cache bodies, extracted parser/mapping/fallback bodies, and original identity helper. Platform storage/clock/repository state is stubbed, resource fallback text replaced, and fallback default repository arguments supplied by the harness. Provenance records these adaptations. It does not execute the native next-episode coroutine, Compose UI, P2P/debrid engines or actual player. Tests intentionally assert old unsafe behavior to reproduce the regression, then verify actual candidate failure arrays introduce no selection/cache/fallback targets while genuine rows retain their mapping.

## Validation

- 299 Node tests pass: 63 standards tests, 205 preserved WCO regressions, 31 new provider/transport tests.
- 224 source-contract assertions pass per client revision above (672 total).
- Actual frozen KissKH resolver: owned HLS 1080/720 selection, headers, decrypted subtitle route and stream names identical before/after.
- Exact WCO candidate: Guardian Fitz four verified 1080/720 DUB/HSUB rows; Amphibia S1E2 → source Episode 1; AOT S0E7 internal `NO SPECIAL MATCH` without selecting another OVA. Existing full suite covers ordinary anime, 720/480 retention, measured/source quality, wrong identity, Power Rangers multipart and invalid media, fallback and budget.
- Candidate rebuild/check, JS syntax, 30 WCO snapshot hashes, strict scoped empty-failure and manifest validation pass. See `reports/` and `artifact-hashes.json`.
- Live HTTP with the environment proxy enabled: Guardian Fitz 4 streams (1080/720 per DUB/HSUB), Amphibia 2 streams (1080/720), ordinary AOT 4 streams (720/480 per DUB/HSUB); bounded range probes measured all ten advertised heights with HTTP 206. Total extraction/probe timings were 23.0s, 28.6s and 21.7s. AOT S0E7 returned zero streams with internal NO SPECIAL MATCH in 14.8s. See `reports/live-http.json`. The initial direct Node network attempt could not load metadata; configuring Node to use the existing environment proxy resolved it. These are HTTP/media checks, not native playback proof.

### Native status — pending

**Neither platform is native-validated in this update.** There is no connected Android device, Android SDK/emulator or `/dev/kvm` in this environment. The official Desktop Linux 0.1.39-alpha AppImage was downloaded and verified against its release SHA-256 (`b31f3a130e714a1916b551dd5a4a7e9bb8b5b1cc814966a9fe0929e5792b56f9`). Native startup was attempted; the player bridge could not load `libmpv.so.2`, and the shell launch lacked X display authorization. No native playback/selection success is claimed. User-installed clients are required for the remaining acceptance matrix.

Run [NATIVE_VALIDATION.md](NATIVE_VALIDATION.md) before proceeding to AniKoto/Tubi/Re:ANIME/NetMirror/Vidlink/AsiaFlix. No permission to promote Master follows from this Nexus update.

## Application changes required for the complete guarantee

1. Introduce a typed plugin result/envelope that carries diagnostics separately from media (allowlisted code, safe message/context, **no playback targets**). Negotiate compatibility; legacy clients must continue receiving media arrays only.
2. Use one typed eligibility check at manual selection, regex/first/binge/next-episode selection, fallback, debrid/P2P/external resolution, caching and the final `PlayerLaunch`/engine handoff. A diagnostic must fail it before all preference branches, even if it carries an accidental URL. Do not rely on names, MP4 type or user regex.
3. Refuse diagnostic cache writes; revalidate/purge existing affected cached entries and any in-memory/preloaded results. Gate cached launches too. Recognize legacy diagnostics only under scoped known provider identities/patterns when migrating old caches, avoiding a broad title-word filter that could reject genuine videos.
4. Render typed diagnostics as noninteractive status UI, never stream cards wired to play. Add application-native tests for each route/settings combination and stale-cache upgrades.

This repository cannot enforce those changes in released Nuvio binaries. No Nuvio application source is modified or published by this task.

## Reproduction and rollback

```sh
node diagnostic-safety/build.js --check
node --test diagnostic-safety/safety.test.js
node --test tests/provider-standards/*.test.js tests/wco-unified/*.test.js wco-audit/audit.test.js
python diagnostic-safety/client-tests/run.py /path/to/mobile-tag /path/to/desktop-dev /path/to/desktop-release
```

The original 205-test WCO development package remains preserved locally; it was not newly uploaded by the standards commit. The 31 focused transport tests are independently runnable from this migration directory using copied sanitized fixture networks; they do not depend on the unpublished development package. The client source harness runs with published `client-tests/rows.json` and separately provided exact client checkouts. Do not claim the full 205-test WCO suite is installed by this migration. Kotlin harness prerequisites: JDK 21, Kotlin 2.2.0 compiler, kotlinx-serialization core/json 1.9.0, expected under `DIAGNOSTIC_TOOLS` (default `/workspace/diagnostic-tools`); no automatic dependency download/execution occurs in the runner. Use the official JetBrains release/Maven artifacts.

Rollback reference: Nexus `1b9cbd901e334e385105dcc02d4024898548f714`, manifest 2.3.49; artifact hashes in `provenance.json`. Prefer disabling the affected provider if a new playback regression appears. Restoring KissKH 1.1.1 reintroduces its unsafe favicon diagnostic; do not present that as a safe rollback. If restoring historical extraction is necessary, retain the safe result boundary. Use a new minimal Nexus commit, forward manifest/provider versions and fresh cache revisions; preserve concurrent unrelated changes and re-run regression/native validation. Never reset/merge whole branches. Keep Reuse Last Link disabled until affected cache data is removed or the client is repaired.
