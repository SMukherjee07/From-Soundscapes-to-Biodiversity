BIRDNET HEAD + WINDOW REFINEMENT — REAL DEVELOPMENT RECORDINGS ONLY

Use RUN-BIRDNET-REFINEMENT.cmd from Windows Command Prompt / VS Code. Do not
launch a duplicate while extraction or training is already running.

Run order:
1. prepare: pin the original data/split hashes and the fixed36-candidate search.
2. extract: encode up to9 real three-second windows per development recording.
3. sparse: compare neural heads with the existing three-window logistic results.
4. dense: compare mean, max, and concatenated mean+max pooling with both heads.
5. finalize: select by mean spatial validation accuracy and refit development rows.
6. report: independently recompute saved scores, check row/fold membership, plot.

The CMD launcher uses the existing .venv-birdnet environment for the encoder;
work/ast_env for PyTorch classifier-head training; and the original venv for
reporting. No dependency upgrades or model downloads are needed on this machine.
Adjust REPO and environment paths for another computer. birdnet_refinement.py
also defines ROOT at its top. All scripts live beside their output folders.

Required existing folders alongside the script:
regional_expansion_v2: expanded_species_105_features.csv and downloaded audio;
part5_species_v2: original protocol.json and split.csv;
birdnet_transfer_v1: original protocol, selection, embeddings and validation files.
Other original audio roots are under the repository data/raw/external folders.

All computation uses the2473 original development recordings and the same3
spatial validation folds. Neither existing test set is evaluated. Each recording
contributes one pooled vector. Its windows never become independent fold rows.
Frozen BirdNET2.4 weights and source audio are NOT redistributed in public assets.
The encoder license and recording-specific source licenses continue to apply.

Caching:
Per-recording window vectors and per-candidate/fold validation files are resumable.
Dense validation requires the complete window cache. No partial-cohort scores
are used to select a model. Do not alter the protocol while keeping its caches.

Interpretation:
All new accuracies are DEVELOPMENT VALIDATION scores, not test accuracy.
The folds have already been used in earlier searches and pretraining overlap is
unresolved. The original77.1% external result is NOT replaced by a validation
score. A new independently reserved evaluation is needed to test further gains.
This trains classifier heads on a frozen encoder; it is not full-network tuning.
