# Snow Crystal Lab

A buildless HTML, CSS and ES-module JavaScript snowflake generator. Simulation, silhouette comparison, Canvas PNG rendering and ZIP creation happen locally. No runtime packages, CDN, API keys, uploads or server computation.

## Preview

Requires a modern browser with module Web Workers, Canvas, typed arrays and `crypto.getRandomValues`. Serve HTTP rather than opening `index.html` as a file:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. Default: **one** flake. Generate chooses a fresh run seed unless you uncheck **Fresh seed on Generate**. Typing a seed also unchecks it. The actual seed remains visible and is saved with settings in localStorage and the ZIP manifest. **Replay this run** restores the last completed/cancelled run; **Replay saved run** works after a reload. A replay of a cancelled run targets the original requested count.

**Grow a 64-flake gallery** restores the varied preset and generates 64 accepted shapes. It respects the entered seed/fresh-seed toggle. Export individual PNGs, a labeled contact sheet, or a ZIP with every PNG, contact sheet and JSON manifest. 64 flakes always use eight columns and eight rows; other sizes use `ceil(sqrt(N))` columns. Sheets use 256 px thumbnails plus a 28 px caption per row (2048 × 2272 for 64). Individual PNG size is independent.

## Render styles

The generator defaults to **Classic**, the existing flat pale-ice finish. **Blue ice** takes its blue contours and white surfaces from the main-page snowflake glyph. Use **Render style** to switch a completed single flake or batch without running growth again. **Compare Classic & Blue ice** displays the first accepted flake in both finishes side by side. The selected style applies to previews, gallery cards, individual PNGs, contact sheets and collection ZIPs; `renderStyle` is recorded at the top level of the JSON manifest. Old manifests default to `classic`. The style selector is remembered locally; seed replay uses the currently selected finish.

The Blue ice finish uses the actual **Ready to grow** snowflake as its palette reference: medium blue `#95c7ec`, lit blue `#afe3ff`, and near-white `#fefefe`. A darker derived blue and a pale blue-white transition complete the palette. [The live reference capture and sampled colors](examples/blue-ice-palette.json) are saved with the project.

The Canvas pass builds exactly the same filled-hex mask and framing as Classic. A **384 × 384** Euclidean distance-to-boundary field becomes a tent-shaped height map: its slopes divide branch interiors into broad blue and lit faces, while its crests catch a narrow highlight. Smooth height gradients and discrete palette levels produce visible surface planes; forks and the center junction come from the mask's own distance field. No ridges, arms or central polygons are stamped onto the snowflake. The height field supplies **color only**: the original output-size antialiased mask is applied once at the end, so no geometry, coverage, tips or holes change.

The separable distance transform is O(width × height), uses typed arrays, and runs only when Blue ice first sees a finalized mask. A weak cache retains one bounded 384 px color plane per accepted points array (about 0.56 MiB uncompressed); previews, gallery thumbnails, PNGs and contact sheets reuse it. Distance/gradient arrays are temporary. Classic bypasses all field work. This is a stylized 2D rendering pass, not a change to the ice-growth model.

Rendering does not enter the worker settings, random stream or raw-mask comparison. A ZIP captures the selected style when its export starts, so changing the selector while PNGs are being encoded cannot mix styles inside the archive. Browser verification and a 64-mask export benchmark are available at `tests/render.html` after serving the repository; the Pages workflow includes its required accepted-mask fixtures. Those fixtures are the 64 distinct masks documented in `examples/manifest.json`, not 64 copies of one flake.

See [reference / previous / revised Blue ice](examples/blue-ice-reference-comparison.png) for the actual reference alongside two renders of the **same seeded mask**. Also included: [actual generator screenshot](examples/render-generator-comparison.png), [desktop broad/thin checks](examples/render-desktop-checks.png), [mobile broad/thin checks](examples/render-mobile-checks.png), and [facet smoke-test results](examples/render-facet-verification.json). The generated panels use `winter-garden-2026`, accepted flake 1; the separate Classic/Blue ice comparison continues to use accepted flake 47 (candidate 94, seed 2251775018).

The optional headless regression runner is `tests/render-regression.cjs` (development-only Playwright; install with `npm install --no-save playwright` and `npx playwright install chromium`). It exercises the actual generator, restyles 64 accepted flakes, verifies the same run and scores remain, downloads a collection ZIP, and records export timings. `SNOW_BASELINE_RENDER` can point to a previous `src/render.js` file for a same-browser before/after benchmark; `SNOW_SKIP_BENCHMARK=1` runs the restyle/download smoke check without a second export benchmark. No preview server is needed: the test fulfills local site files at an isolated test origin.

## Visual guide

Open [How it works](how-it-works.html) for illustrated local rules, snapshots of one seeded crystal, and a controlled noise comparison. These static SVGs are generated by the production simulator: run `node scripts/build-guide-assets.js` to regenerate them. `assets/how-it-works/provenance.json` records seeds, settings, tick counts and cell counts; the script checks that earlier snapshots are subsets of later ones and the two seed examples differ. Grid diagrams are explicitly schematic.

## Growth model and simplifications

This is a deliberately simplified **Gravner–Griffeath-style** boundary-growth automaton, not a calibrated physical implementation or reproduction of the published model.

- An axial hexagonal lattice has neighbors `(1,0), (0,1), (-1,1), (-1,0), (0,-1), (1,-1)`. A single central ice cell seeds growth. `Uint8Array` holds ice and boundary neighbor counts; `Float32Array` holds vapor and accumulated boundary mass.
- Each synchronous tick diffuses vapor toward the mean of the six neighbors, with diffusion coefficient in [0,1]. Ice neighbors reflect the vapor value; the outer boundary is held at the specified vapor level.
- Cells adjacent to ice capture their newly diffused vapor plus a small deposition source. This mass accumulates over ticks; captured vapor is removed. Optional independent local fluctuations multiply this capture by `1 + noise × U[-1,1]`.
- Boundary cells freeze when accumulated mass plus a small coordination contribution reaches the attachment threshold. Coordination contributes `relaxation × max(0, iceNeighbors - 2)` each tick. Neighbor counts are computed before freezing, so scan order does not affect the frontier for that tick.
- Growth stops at the requested tick count or when it approaches within four cells of the rectangular storage boundary. The seed, equal six-neighbor rules and diffusion produce sixfold structure; arms are **not** drawn, copied, or imposed by a radial shape template. Noise may differentiate arm details.

Simplifications: two states (ice/non-ice), a single boundary mass reservoir, constant ambient supply, phenomenological deposition/coordination terms, no temperature evolution, latent heat, explicit liquid layer, melting, 3D structure or physical units. The finite grid can stop fast-growing crystals early. This is an exploratory visual model, not scientific prediction.

### Update equations used by the code

For an unfrozen cell `i`, let `v_i` be vapor, `m_i` stored boundary mass, `k_i` the number of frozen neighbors before this tick, and `D` the diffusion rate. Each frozen neighbor contributes `v_i` to the average (a reflecting boundary); other neighbors contribute their own vapor:

```text
v*_i = v_i + D × (sum(neighbor contributions) / 6 - v_i)
```

Only cells with `k_i > 0` accumulate boundary mass. With deposition `d`, coordination coefficient `a`, local noise strength `η`, and one seeded draw `u` in [0,1):

```text
f_i = 1 + η × (2u - 1)          # f_i = 1, no draw, when η = 0
capture_i = (v*_i + d) × f_i
m_i = m_i + capture_i + a × max(0, k_i - 2)
v_i = max(0, v*_i - capture_i)
freeze if m_i >= attachment threshold; set frozen-cell vapor to 0
```

The deposition term is an external source, not strictly conserved vapor. Neighbor counts and diffusion are computed before the freezing pass, so newly frozen cells affect the frontier on the following tick. Default fixed-setting coefficients are `d = 0.002`, `a = 0.005`; parameter randomization can sample different values as listed below. Typed-array rounding and the seeded draw order are part of the implementation.

## Parameters and varied preset

| Control | Default / preset | Allowed |
| --- | --- | --- |
| Grid side | 129 | odd 65–257 |
| Steps | 650 | 100–3000 |
| Vapor | 0.55 | 0.1–1 |
| Diffusion | 0.85 | 0.1–1 |
| Attachment threshold | 1.4 | 0.3–4 |
| Local noise | 0.12 | 0–1; **0 disables local fluctuations** |
| Parameter randomization | on | independent of local noise |
| PNG side | 768 px | 128–2048 |
| Workers | min(10, hardwareConcurrency), fallback 4 | 1–12 |
| Near-duplicate IoU | 0.87 | 0.1–1 |

With parameter randomization **on**, the base vapor, diffusion and threshold controls are replaced by independent uniform samples for each candidate: vapor [0.25,0.75), diffusion [0.55,1), threshold [0.8,2.4), steps rounded from base steps × U[0.65,1.4), deposition [0.0002,0.008), relaxation [0,0.015). Grid size, noise, PNG size, comparison threshold and worker count remain as entered. With randomization **off**, the entered values apply, deposition is 0.002 and relaxation is 0.005. Each flake's effective values are recorded in the manifest.

The preset favors a mixture of compact plates, broad stars and finely branched dendrites. Parameter randomization changes whole-crystal conditions; noise changes local boundary capture. Either can be enabled alone. Turning **both off** makes candidate seeds irrelevant: the same settings produce one distinct shape, so larger requests stop after one attempt and explain the shortfall.

## Reproducibility and scheduling

String seeds are hashed with FNV-1a (32-bit JavaScript `Math.imul`); Mulberry32 generates candidate-local uniform draws. Candidate `i` uses `FNV1a(runSeed + ':' + i)`. Parameter sampling uses a separate Mulberry32 stream seeded by candidate seed XOR `0x9e3779b9`, so changing noise does not change parameter draws. Fresh run seeds use browser cryptographic randomness.

A pool of module Web Workers performs simulation and signature construction. Results are buffered and **evaluated strictly in candidate-index order**, including rejection decisions. A bounded reorder window limits pending data. Changing worker count preserves accepted masks, candidate indices, seeds, match scores and order for the same settings and model version. Timing and worker-count metadata naturally differ. Cancellation terminates workers immediately and retains the accepted prefix. The finite budget is `max(32,20*N)` evaluated candidates (or 1 when both randomness sources are disabled); speculative unevaluated worker results do not count as attempts or rejections.

## What “unique” means

Only raw occupied ice masks are compared, before color, labels or rendering. For every candidate, all 12 axial D6 transformations (six rotations and six reflected rotations) are projected to Cartesian coordinates. Occupied-cell centroids are centered and maximum radius is normalized; filled hexagonal cells are rasterized into an 80 × 80 binary silhouette. This removes position and overall scale while retaining branching. Comparisons use maximum intersection-over-union over the 12 orientations, implemented with `Uint32Array` bitsets and population counts.

A shape is accepted only if its maximum IoU with every earlier accepted shape is **strictly less than** the chosen threshold. Thus exact duplicates (IoU 1) are rejected even at threshold 1. The first flake has no closest match (`null`); later flakes record the closest earlier accepted flake's 1-based index and IoU. This is uniqueness **within the current batch at this raster resolution and threshold**, not a claim of global mathematical uniqueness. Thin subpixel differences may merge at this resolution; near-threshold choices are approximate silhouette judgments.

N is the accepted target, not number of attempts. The UI and manifest report accepted/rejected counts, evaluated attempts, budget, elapsed time, cancellation and shortfall. ZIP exports include run seed, base/effective run settings, each candidate index and numeric seed, per-flake sampled settings, closest earlier match, cell count and PNG filename.

## Verification

```sh
npm test
node tests/sample.js
```

No npm install is necessary. Tests cover seed replay, seed-independent deterministic growth, sixfold symmetry without noise, all six rotations and reflections, translation normalization, one/multiple-worker agreement (including accepted masks and scores), single generation, cancellation, deterministic shortfall, and ZIP headers. Node tests execute the actual browser worker through a small `worker_threads` transport adapter. `tests/browser.html` provides browser-side smoke checks for workers, replay, cancellation, Canvas PNGs, a 64-cell sheet and ZIP creation; open it over HTTP and click Run checks.

See [VERIFICATION.md](VERIFICATION.md) for the inspected 64-flake sample, exact settings and verification limits. `examples/manifest.json` records its full metadata; `examples/masks.json` preserves its accepted masks. `tests/sample.js` reproduces the run and emits an SVG using the same filled hex geometry and framing as the Canvas renderer; the checked-in PNG is rasterized from that SVG.

## GitHub Pages

Source: https://github.com/wookieewright/snowflake_generator

1. Push this repository to `main`.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**. A private repository may require an eligible GitHub plan; Pages access/visibility is controlled by GitHub.
3. Run **Actions → Deploy static site to GitHub Pages → Run workflow**, or push a new commit. The supplied workflow runs tests and uploads the static runtime files, visual-guide page and assets, and README.
4. Open the URL returned by the deployment job. Relative module/worker URLs work under a repository subpath.

No build step is required. The `.openai/hosting.json` file is preview-only metadata; `dist/` is an ignored preview copy, not the Pages source. This first version intentionally focuses on 2D generation, comparison, viewing and exports.
