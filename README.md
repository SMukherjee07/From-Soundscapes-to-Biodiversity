# From Soundscapes to Biodiversity

This project studies when acoustic differences provide useful evidence about birds. It combines regional classification of selected Xeno-canto recordings with an expert-annotated soundscape pilot for audible species composition and richness. State classification is not a biodiversity estimate, and the datasets are analyzed separately.

Built for CSCI 5612 (Fall 2026), CU Boulder â€” designed to extend beyond the
course into a full research pipeline (clustering, classification, regression,
neural networks) across five project modules.

## Repository structure

- `research/` â€” Python pipeline: acquisition, preprocessing, feature
  extraction, visualization, and Colab notebooks
- `data/` â€” raw (gitignored, large files), interim, processed, and manifest
  (cleaning log, acquisition log) data
- `audio/` â€” raw/validated/processed audio (gitignored â€” see note below)
- `figures/` â€” EDA and introduction images used on the website
- `website/` â€” React/Vite site (dark forest theme, real habitat photography,
  interactive tabs matching the assignment's required section names)

## Data sources

- **Xeno-canto API v3** â€” https://xeno-canto.org/api/3/recordings
- **eBird API 2.0** â€” https://api.ebird.org/v2/data/obs/{regionCode}/recent

Both require a free API key â€” see `.env.example`.

## Why raw audio isn't in this repo

Hundreds of audio files don't belong in Git. Raw audio stays local or in
Drive; only code, notebooks, small figures, and processed CSV/JSON outputs
are versioned here.

## Status

PCA and clustering are available. The supervised research now includes geographic corrections, grouped development validation, Naive Bayes, decision trees, calibration and sensitivity analyses. An annotated-soundscape pilot has reached initial BirdNET inference. The regional final test was evaluated on November 1, 2026: selected Multinomial NB 27/52; selected Gini tree 17/52. Historical results are preserved.

See [the current research checkpoint](docs/research-status.md) for notebook links, exact cohort definitions, performance interpretation, artifact locations and pending work. The current website integrates the supervised research within the forest expedition and paginated journal. Part 4 adds Regression and AdaBoost with explicit legacy-test labeling.

See [the website content brief](docs/website-content-brief.md) before editing presentation or making scientific claims.

## Part 4 reproducibility

Run `python research/src/supervised/part4.py select`, then `python research/src/supervised/part4.py evaluate`. See [the Part 4 protocol](docs/part4-protocol.md). Saved results are under `data/processed/supervised/part4_v1`; editable website narrative is in `website/client/src/components/journal/researchContent.ts`. The previous test was already inspected, so these are exploratory legacy comparisons, not new prospective evidence.
