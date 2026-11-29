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
