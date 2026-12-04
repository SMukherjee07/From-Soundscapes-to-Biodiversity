PART 5: REAL-DATA SPATIAL COMPARISONS

Already executed results are in part5_species_v2 and part5_regional_v1.
part5_species_v1 was a split-only initialization rejected before fitting because
one species lacked test coverage. No models or scores were produced there.

Windows Command Prompt / VS Code:
  RUN-PART5.cmd species prepare
  RUN-PART5.cmd species tune
  RUN-PART5.cmd species evaluate
  RUN-PART5.cmd regional prepare
  RUN-PART5.cmd regional tune
  RUN-PART5.cmd regional evaluate

Use the full quoted path to RUN-PART5.cmd if your terminal is in another directory.
The wrapper uses the existing repository venv, not .venv-birdnet.
XGBoost 3.2.0 was installed separately under ../work/python_packages using --no-deps.
Existing project packages were not upgraded. On another machine, install XGBoost
in your chosen environment or pass its package directory via --package-dir.

Both tasks use the same 50-feature allowlist from the original protocol.
Metadata never enter the predictor matrix. Naive Bayes uses training-fitted
quantile bins with MultinomialNB, preserving continuity with earlier work.
Imputation/scaling/binning are fit separately inside each training fold.
Histogram gradient boosting and XGBoost handle missing values natively.

Spatial test split: first fixed-seed fold meeting all-class train/test coverage
and all-class inner-training coverage. No model scores enter this choice.
Three spatially grouped folds inside training select all settings.
All six required models plus a feature-based neural network use shared test rows.
The regional task is THREE-WAY state identification, not the older one-vs-rest tasks.
It must not be compared directly with their accuracies or the 105-species scores.

Gradient boosting tunes depth and learning rate and selects its number of rounds
from mean validation accuracy. AdaBoost also selects its rounds using validation.
XGBoost tunes depth, learning rate and lambda. Early stopping uses validation
log-loss and patience20. Its primary final model retains one spatial training
fold for early stopping; the other models fit all development rows. Actual fit
counts are reported, so this data-use difference is explicit.
The neural network tunes width and regularization with spatial validation,
uses training-only scaling, and has a fixed 300-epoch budget. Convergence warnings
are retained in checkpoints; this is a bounded extension, not an optimized deep model.

Tuning resumes from per-candidate/fold checkpoints. Frozen input hashes prevent
silently using different data or splits. The evaluate command first checks that
every model is selected and fitted, then creates an exclusive evaluation log.
Once final_comparison.csv exists it returns without reevaluating the test set.
Do not remove the log or change settings after seeing test scores.

Outputs: protocol.json, split.csv, label_encoding.csv, selected_*.json,
*_validation.csv, *_validation_curves.csv, models/, figures/,
final_comparison.csv, test_predictions.csv, confusion_*.csv,
per_class_recall.csv, paired_accuracy_differences.csv,
xgboost_feature_importance.csv, test_evaluation_log.json.

Intervals use 1,000 shared spatial-cell bootstrap draws of fixed test predictions.
They are descriptive and do not capture model-fitting uncertainty. These data
include previously examined cohorts, and recordists can cross spatial partitions.
This is exploratory evaluation, not confirmatory independent ecological validation.
Species identification and state classification do not estimate local biodiversity.
Transformer representations and annotated-richness analysis remain separate stages.

Documentation:
https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.HistGradientBoostingClassifier.html
https://xgboost.readthedocs.io/en/stable/python/sklearn_estimator.html
