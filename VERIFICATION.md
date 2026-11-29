# Verification record

Verified 2026-11-29 in the managed Linux workspace, using the real model, comparison and browser-worker modules with Node's worker_threads transport adapter.

## Inspected 64-flake example

- Preset: defaults from `src/model.js` (grid 129, base steps 650, vapor 0.55, diffusion 0.85, threshold 1.4, noise 0.12, parameter randomization on, near-duplicate IoU 0.87, PNG side 768).
- Run seed: `winter-garden-2026`.
- Workers: 8.
- Accepted masks: **64**.
- Evaluated attempts: **144**; rejected: **80**; budget: **1280**.
- Simulation/comparison elapsed time: **21,199.45 ms** (transport adapter, not a browser benchmark; PNG conversion excluded).
- Closest accepted pair across the entire batch: **3 and 46**, maximum normalized D6 silhouette IoU **0.8693181818181818**, below the 0.87 threshold.
- Contact sheet: `examples/contact-sheet.png`, **2048 × 2272**, exactly **8 × 8** cells.
- Full run and per-flake metadata: `examples/manifest.json`. Accepted raw axial masks: `examples/masks.json`.

The contact sheet was opened and visually inspected. It shows meaningful changes in arm width, branch spacing, tip shape, central plate area and overall silhouette: fine dendrites (e.g. 14, 19, 47), narrow stars (31, 37), broad stars (3, 46), and compact plates (9, 30). Some shapes remain visually related, as expected near the chosen threshold. This is not a promise that every pair looks radically different.

The example was rendered by a headless SVG rasterizer from the same filled-hex geometry and bounding-box framing as the Canvas renderer. It verifies simulation output and visual variety, **not** the browser Canvas/download path.

## Automated checks

`npm test` passes eight checks:

1. Seeded PRNG/candidate derivation and simulation replay.
2. Different seeds give identical masks when both randomness sources are disabled; masks have sixfold lattice symmetry.
3. All six rotations and all six reflected orientations reject as exact duplicates.
4. Translation normalization and a contrasting silhouette.
5. ZIP local/central-directory headers.
6. One-, two-, and four-worker runs agree on eight accepted masks, order, candidate seeds, closest-match scores, attempts and rejection count.
7. A deterministic 64-target run stops after one shape and reports shortfall 63.
8. Single generation and cancellation preserve the accepted prefix.

Cancellation testing found and fixed a race where buffered results could be accepted after cancellation. The queue now returns immediately after an abort delivered during its progress callback.

## Browser verification limit

Browser interaction checks **could not be completed**. The managed preview first required configuration repairs and then failed with `relay could not open browser port 4173: timed out waiting for relay readiness`; status reported the preview stopped. No replacement server or browser infrastructure was introduced.

Consequently the main-interface Generate, batch gallery layout, cancellation button, individual PNG, sheet PNG and ZIP download clicks remain **unverified in a live browser**. `tests/browser.html` is supplied for browser-side worker, replay, D6, cancellation, Canvas PNG, sheet geometry and ZIP smoke checks when served over HTTP; it has not been executed here. The browser test's sheet geometry uses repeated fixtures and does not claim 64 unique flakes; the separate recorded example above contains 64 accepted masks.

GitHub Pages deployment is provided as a workflow and documented setup. Hosting was not enabled automatically for this private repository.

## GitHub delivery check

Pushed to `wookieewright/snowflake_generator` on `main`. GitHub Actions independently passed `npm test` under Node 22. The initial deployment run then stopped at `actions/configure-pages`: “Get Pages site failed … verify that the repository has Pages enabled and configured to build using GitHub Actions … Not Found.” Enable Pages in repository settings and rerun the workflow to publish; this is repository setup, not a failed application test.

## Blue ice render verification (2026-11-29)

Reference: the main generator's blue-and-white snowflake glyph in its initial empty state. Classic remains the default. Blue ice uses the same ice path and framing, with a pale directional surface gradient, a blue inverse-mask edge pass, a displaced white highlight pass, and one final silhouette clip. No simulation or shape-comparison rules changed.

The deployed `tests/render.html` was exercised in Chrome 156 on Linux. It passed:

- Exact per-pixel alpha equality between Classic and Blue ice at 128, 256 and 768 px, on a 6,763-cell branched flake and a narrow seven-cell fixture. RGB differs; exterior coverage and thin branches do not.
- Recalculation of every closest-match score and earlier-match index for the 64 accepted masks in `examples/masks.json`, matching the original manifest exactly.
- Unchanged serialized raw masks after all rendering/export operations.
- Seed replay and equality of accepted masks, candidate seeds, order, rejection counts and closest-match scores across one-worker and four-worker runs after shading.
- Manifest selection of `blue-ice`.

Benchmark: the same 64 distinct accepted masks from `winter-garden-2026`, rendered and encoded sequentially as 64 individual **768 × 768** PNGs plus the **2048 × 2272** contact sheet and JSON manifest, then packed into a 66-file ZIP. Simulation time is excluded. One browser measurement, not a cross-device performance guarantee:

| Finish | Complete export time | ZIP bytes |
| --- | ---: | ---: |
| Classic | 10,882.5 ms | 5,265,174 |
| Blue ice | 13,779.5 ms | 18,008,082 |

The shading/encoding difference is about 2.9 seconds for 64 flakes in this environment. The gradient creates more PNG data than the flat fill. Timings and browser identity are saved in `examples/render-verification.json`.

`examples/render-comparison.png` is the actual browser Canvas side-by-side export of accepted flake 47, candidate index 94, seed 2251775018. It was opened and inspected: the Blue ice finish adds a restrained blue inner contour and soft white directional light while keeping the small branches visible.

Generator UI checks: generated seed `blue-ice-finish`, switched its completed result from Classic to Blue ice, and opened its inline comparison without changing seed, accepted count, attempts, rejection count or recorded simulation time. Individual Blue ice PNG and contact-sheet download bytes exactly matched their corresponding ZIP entries. The ZIP's manifest recorded `blue-ice`; extraction and CRC validation passed.

The local preview relay remained unavailable, so these checks used the actual deployed Pages site. Pages artifact discovery initially raced the upload; the workflow now has explicit artifact-read permission and a bounded metadata wait before deployment. GitHub tests and the corrected deployment passed.

Final live-batch UI check: replayed `winter-garden-2026` to **64 accepted flakes, 144 attempts, 80 rejected**. All gallery thumbnails use 256 px rendering for batches; the single-flake preview and inline comparison keep 512 px rendering. Switched the completed 64-flake gallery to Classic and back to Blue ice: each redraw finished with 64 cards and unchanged run status. Redraws yield after each group of four to keep controls responsive. A downloaded live 64-flake ZIP passed CRC validation, contained 66 files, and matched every saved candidate index, seed and closest-match score from the original batch. Browser control round trips were about 5.4 seconds per 64-card style change; this includes automation overhead and is separate from the PNG export benchmark above.
