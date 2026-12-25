# Branch isolation

## How Master stays independent

- Every provider in `manifest.json` is one file on this branch.
- Re:ANIME, Tubi and KissKH are built from `custom/bundles/` (copies Master owns) by `scripts/build-bundles.js`. Their loaders serve those copies from memory.
- `custom/bundles/bundles.json` records where each copy came from. It is provenance only; nothing is fetched from those commits.

## The check

`scripts/check-branch-isolation.js` is identical on both release branches; only `--role` differs. It fails on:

- the other release branch or Provider Lab named in code, configuration, manifests or workflows;
- a repository commit pin that is not in this branch's history (needs a full clone);
- repository URLs that use `HEAD` or are assembled at runtime;
- manifest providers that are external or missing, following downloads between files.

## What it cannot detect

- File names appended to a folder URL: the branch is checked, the file is not followed.
- URLs built from fragments, encoded, or fetched from a service response or configuration at runtime.
- Code served by a third party that itself loads from the other branch.
- Services deployed from a branch (for example a Cloudflare Worker): the URL does not show which branch deployed it.
- Documentation, tests and research folders are not scanned.
- A commit present in both histories is accepted.

`tests/master-isolation.test.js` adds a runtime check with code hosts unreachable. It exercises only the paths reached without provider services, so it does not replace playback testing.

## Exceptions

`branch-isolation.allow.json` lists reviewed files with a content hash. Any edit to such a file voids the exception.

## Legacy WCO Power Rangers differences

`wco-power-rangers-nexus.js` and `wco-power-rangers-nexus-v2.js` differ between the release branches. Neither is in the manifest. Before isolation, loaders that used them on Master downloaded the Nexus copies; they now use Master's older copies, which lack these Nexus fixes:

| File | Nexus has, Master does not |
|---|---|
| `wco-power-rangers-nexus.js` | Ignores search results whose title and address name neither "Power Rangers" nor "Mighty Morphin"; accepts only episode links belonging to the chosen series page; adds part-number name normalisation; its `CORE_URL` points to `wco-verification-core-v1.js` instead of `wco.js` |
| `wco-power-rangers-nexus-v2.js` | Requires an exact normalised episode-name match instead of the looser title score |

Impact: only someone loading `wco-power-rangers-nexus-v2/v3.js` or `wco-production-v2/v3/v4.js` directly from Master could see looser Power Rangers matching. The shipped `wco-unified-production-v1.js` embeds its own sources and is unaffected. Transferring these fixes is a provider change and needs the normal Nexus-first approval.
