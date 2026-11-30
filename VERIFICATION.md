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

## Directional Blue ice refinement (2026-11-30)

The original saved comparison and the main-page snowflake glyph were opened before editing. The former only showed a mild color shift. The revised `renderIce()` keeps the exact same geometry, framing, background and final alpha clip, but creates two clearly separated bevel bands from opposite mask offsets. A mask shifted up/left exposes the lower-right blue wall; a mask shifted down/right exposes the upper-left white edge. The blue offset is 1.1% of output width; the white offset is 60% of that. The shadow is now a high-contrast blue at 92% opacity, with only a small blur to soften transitions. Wider branches retain pale faces; the final white pass keeps thin tips bright.

Verification used a separate headless Chromium project test with the actual site HTML, scripts, workers, Canvas renderer and export functions. Local files were fulfilled at an isolated test origin without starting a preview server. Shared desktop control was unavailable in this turn. The screenshots are browser captures of the actual on-page canvases, not mockups or image-editor composites.

Visually inspected at 1280 px desktop and 390 px mobile viewport widths:

- Existing comparison fixture: `winter-garden-2026`, accepted flake 47, candidate index 94, numeric seed 2251775018. `examples/render-comparison.png` is its revised 1536 × 820 Canvas PNG. The prior PNG is retained as `examples/render-comparison-before.png`.
- `examples/render-comparison-page.png`: screenshot of that fixture displayed on the browser test page, with identical left/right framing and size.
- `examples/render-desktop-checks.png` and `examples/render-mobile-checks.png`: the thin dendrite and broader accepted flake 3 in both finishes. The blue and white bands remain visible at native display size; broad faces remain pale and fine branches remain legible.
- `examples/render-generator-comparison.png` and `examples/render-generator-mobile.png`: screenshots of the existing generator's inline comparison, using the first accepted flake from the same run seed. No alternate renderer is used.

Assertions passed:

- Exact pre-background ice alpha equality at 128, 256, 512 and 768 px on the dendrite, broader crystal and seven-cell narrow-tip fixture.
- All 64 earlier-match indices and IoU scores agree with the saved manifest.
- All raw masks remain unchanged after rendering and exporting.
- Seed replay and accepted order agree between one-worker and four-worker runs.
- The actual generator accepted 64 flakes from `winter-garden-2026`; switching to Blue ice, Classic and back retained the same run, simulation elapsed time, masks, seeds, attempts and scores.
- The downloaded live Blue ice ZIP contains 66 files and passes CRC validation. Its candidate indices, seeds and closest-match scores match the saved batch exactly.
- All eight Node checks still pass. The Classic branch and growth/comparison modules were not changed.

Same-browser export comparison (`examples/render-directional-verification.json`): with the actual 64-flake gallery resident, the previous finish took **78,222.6 ms** and the revised finish took **77,678.4 ms** to render/encode 64 individual 768 px PNGs, a contact sheet and manifest, and assemble the 66-file ZIP. That is a **0.7% difference**, within normal single-run variation: no material performance regression. ZIP size fell from **18,008,082** to **16,141,022 bytes** (about 10.4%). Both variants ran sequentially in the same headless browser, using the previous renderer from commit `3cd69de` as the baseline. These resident-gallery timings are not directly comparable with the earlier shared-browser measurement.

The separate, lighter standalone renderer-page check measured Classic at **11,038.1 ms** and revised Blue ice at **12,283.4 ms**. Its results are saved in `examples/render-verification.json`; the different browser context/setup explains why it should not be mixed with the resident-gallery before/after comparison. No cross-device timing guarantee is implied.

## Broad faceted Blue ice (2026-11-30)

Opened the actual public generator in Chromium and captured **the snowflake in `#empty .crystal`, immediately above “A little order. A little chance.”** at device scale factor 2. The URL was `https://wookieewright.github.io/snowflake_generator/`. The unaltered capture is `examples/blue-ice-target.png`. Sampling its foreground found dominant colors `#95c7ec` (18,488 pixels), `#afe3ff` (8,099), and `#fefefe` (2,140). The pale transition `#d4efff` is also sampled; `#76aed5` is a darker derived face color. See `examples/blue-ice-palette.json`.

The previous narrow edge-band renderer is preserved as a development fixture in `tests/fixtures/render-edge-v2.js`. The chosen prototype instead uses a bounded 384 × 384 Euclidean distance field as a tent-shaped height map. Normals produce broad discrete blue/lit planes, with a narrow highlight at roof crests. Those crests naturally meet at forks and the center. The field colors the complete branch interior; the final antialiased output mask still supplies all coverage. No geometry, central polygon, branch template, random draw or growth rule was added.

Visual evidence was opened and judged against the captured reference, rather than accepted solely from a pixel delta:

- `examples/blue-ice-reference-comparison.png`: actual reference, previous Blue ice, and revised Blue ice at comparable sizes. The two generated panels use **the exact same first accepted mask** of `winter-garden-2026`.
- `examples/render-generator-comparison.png`: actual generator inline comparison (Classic / revised Blue ice), with the first accepted mask from that same seed.
- `examples/render-generator-mobile.png`: that generator comparison at a 390 px viewport.
- `examples/render-desktop-checks.png` and `examples/render-mobile-checks.png`: the broad crystal and thin dendrite at normal desktop/mobile sizes. Medium blue covers substantial branch faces; brighter faces and ridge highlights remain visible through forks and toward the center. Thin details retain their original coverage and stay readable.

The revised treatment is materially closer in palette and surface-plane structure to the target glyph. It retains the simulated snowflake's irregular branching, so it does not duplicate the target's simplified outline or manually modeled central hexagon.

All ten Node checks pass, including two new tests comparing the separable distance transform with brute-force Euclidean distances and checking opaque, directionally distinct face colors. Browser checks passed exact **previous-versus-revised ice alpha equality at 128, 256, 512 and 768 px**, on the dendrite, broader crystal and narrow-tip fixture. All 64 uniqueness scores match the original manifest, and one-/four-worker replay agrees. The actual generator restyled 64 flakes in both directions without changing its run, masks or scores.

The last measured 64-flake Blue ice switch took **5,223 ms** with the color fields cached (Classic also 5,223 ms). Initial field construction is a one-time cost per accepted points array; the final color plane is reused across sizes. Full collection export/download in that headless generator session took **71,377 ms**. The separate standalone renderer page measured Classic at **10,838.6 ms** and revised Blue ice at **16,955.7 ms**, including initial field construction, 64 PNG encodes, the sheet and ZIP assembly. These are different browser contexts, not directly comparable timings. The additional cold field work is real; repeated restyling reuses it. ZIP size for the same masks was **12,068,944 bytes**. See `examples/render-facet-verification.json` and `examples/render-verification.json`.

The live collection ZIP contained 64 PNGs, the 8 × 8 contact sheet, and the manifest. CRC validation passed. Candidate indices, seeds and closest-match scores match the saved batch. The separately clicked individual PNG and contact-sheet downloads match their ZIP entries **byte for byte**, confirming that all export paths use this finish. Classic, the style selector, live comparison, seed handling, worker scheduling and uniqueness rules remain available and unchanged.

After Pages deployed the facet renderer, opened the actual public URL again in a fresh Chromium context, selected Blue ice, generated `winter-garden-2026`, and captured its inline comparison as `examples/blue-ice-live-generator.png`. The first candidate seed was confirmed as **3432507989**, matching the mask used in the three-way comparison. `examples/blue-ice-live-check.json` records the public URL and check. This final screenshot is from the published generator, not the isolated test origin.
