# Branch independence and release candidate report

Nothing has been pushed or published. Published heads: Master `e47bd39`, Nexus `46e3e8e`.

## Dependency audit

Before: Master's Re:ANIME, Tubi and KissKH loaders downloaded code that lived only on Nexus, by branch head or by Nexus commit. After: each is one self-contained file built from Master-owned copies in `custom/bundles/`. Nexus had no runtime dependency on Master.

| Branch | Component | Previous dependency | Dependency type | Resolution | Verified |
|---|---|---|---|---|---|
| Master | reanime-master | reanime-production-v5 @e076be0 | Direct, commit pin | Bundled | Replay identical |
| Master | Re:ANIME chain | season-aware-v1, resilient-v2, resilient, anime-identity | Transitive, Nexus head | Bundled | Replay identical |
| Master | anime-identity | core @a6e9abb | Transitive, commit pin | Bundled | Replay identical |
| Master | tubi-master | tubi-production-v4 @0dc4cae | Direct, commit pin | Bundled | Replay identical |
| Master | Tubi chain | production-v3, production, nexus-probe-v5, anime-identity | Transitive, Nexus head | Bundled | Replay identical |
| Master | kisskh-master | kisskh-production-v2 @0dc4cae | Direct, commit pin | Bundled | Replay identical |
| Master | KissKH chain | kisskh-standalone-nexus-v1 @8e48328 | Transitive, commit pin | Bundled | Replay identical |
| Master | 25 unshipped legacy loaders | Nexus head or commit | Latent | Repointed to Master; wco-production-v5 added | Static check |
| Master | wco-unified-production-v1 | Nexus URLs as lookup keys | Text only, never fetched | File unchanged; hash-bound exception | Runtime, code hosts blocked |
| Master | deploy-flixcloud-proxy workflow | Ran on Nexus pushes | Workflow | Push trigger removed; manual run remains | Static check |

WCO, AsiaFlix, NetMirror and Vidlink had no runtime dependency on Nexus. Third-party services (TMDB, AniList, Jikan, enc-dec.app and the source sites) are not branch dependencies. No provider calls the FlixCloud worker.

The two WCO Power Rangers legacy files (`wco-power-rangers-nexus` and `-v2`) differ between the branches. Unshipped loaders that used to fetch the Nexus copies now fetch Master's older ones. No manifest provider is affected.

## Isolation verification

- Replay: provider responses were recorded from the published Master loaders, then fed to the new files with GitHub and jsDelivr unreachable. 10 of 10 cases gave identical output and identical requests, with 0 code downloads (published: 2 to 6 per run).
- Cases: Re:ANIME (two episodes, one special, one movie-type), Tubi (three series, one movie), KissKH (one series, one movie). Special and MHA S4 return nothing, and Naruto/KissKH return error rows, on both old and new.
- All 7 Master providers reach their service calls with code hosts blocked.
- Checker: 0 violations on both branches; positive and negative tests included.
- The manifest version and `rev` of Re:ANIME, Tubi and KissKH were bumped so clients fetch the new files.

## Provider regression

| Provider | Original behaviour (Master) | After isolation | Regression status | Testing limitations |
|---|---|---|---|---|
| Re:ANIME | Downloads Nexus code; CAPTCHA blocks streams | Same output | None found | Not played in Nuvio |
| Tubi | Downloads Nexus code; streams where titled | Same output | None found | Not played in Nuvio |
| KissKH | Downloads Nexus code; error row from this container | Same output | None found | No successful playback from here |
| WCO | Self-contained | File unchanged | None | Sites return 403 from this container |
| AsiaFlix, NetMirror, Vidlink | Self-contained | Files unchanged | None | Not playback tested |

## Nexus tests and strict standards

- 156 of 160 tests pass, plus WCO offline 29/29. (Counted before the placeholder fix added one passing test.) The 4 failures are outdated tests that read deleted files.
- Tubi live: Hunter x Hunter, Pokemon and a movie pass with 0 errors. Naruto returns nothing; the checker accepts that only when told no safe error display exists.
- Manifest strict check: 0 errors.
- Every strict result has one review item: selection completeness cannot be proven without a source inventory.

## Anime provider health (Nexus candidate)

| Provider | Status |
|---|---|
| WCO | Unchanged; offline 29/29; live playback untested here |
| Tubi | Works where it has the title; no hostname mirrors or error rows |
| Re:ANIME | Unavailable: upstream CAPTCHA. Returns nothing |
| AniKoto | Disabled and held at tag `held/anikoto-0.2.2` |

A supported AniKoto implementation needs a source that the service permits third-party clients to use: a documented API or written permission, with no embedded decryption or signing keys. The episode-matching tests are kept in the held tag.

## Outstanding issues, in priority order

1. Error rows on other providers (KissKH, AsiaFlix and others) may still be picked by autoplay. Tubi is fixed on Nexus.
2. Cached old Master loaders keep downloading from Nexus until each device refreshes the repository.
3. Arc-named seasons, merged cours and specials do not match and return nothing.
4. Four outdated AsiaFlix and NetMirror tests.
5. Strict violations in providers not touched here (see `docs/provider-standards/ACTIVE_PROVIDER_AUDIT.md`).
6. Master's CloudStream config points at a `main` branch that does not exist (predates this work).

## Publication sequence

1. Review Master isolation.
2. Approve and push Master. Its daily bot commits to the branch, so merge the remote head first if it moved.
3. In Nuvio, refresh the Master repository on every device and check Re:ANIME 1.8.1, Tubi 1.3.2, KissKH 1.1.2 and normal playback.
4. Only then approve and push Nexus.
5. Test Nexus in Nuvio and confirm.
6. Selectively transfer approved fixes into `custom/bundles/` on Master, rebuild, test, and approve separately.

## Local commits

Master:

```
09d0a90 refactor(master): make Master independent of the Nexus branch
6df9b47 test(master): enforce branch isolation
207bc0a docs(master): record branch independence rules
3f5480e test(master): accept same-branch folder URLs in the isolation check
```

Nexus (before this report):

```
2b28dd8 fix(nexus): bound anime identity, reject wrong-year matches, honest Tubi audio labels
bd4aa65 fix(nexus): AniKoto 0.2.2 season, remake and MAL-id guards (held for review)
65a9009 docs(nexus): anime restoration report
dfeff78 fix(nexus): Tubi returns no error rows or hostname-only mirrors
514be16 revert(nexus): hold AniKoto out of the release candidate and disable it
e134957 test(nexus): enforce branch isolation
be6905b docs(nexus): record branch independence rules
733ba4f fix(nexus): Tubi ignores placeholder audio track names
```

Held: tag `held/master-tubi-labels` (`4778325`), tag `held/anikoto-0.2.2` (`bd4aa65`).
