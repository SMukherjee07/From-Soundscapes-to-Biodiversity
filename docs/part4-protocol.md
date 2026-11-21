# Part 4 protocol and interpretation

The original test was opened November 1, 2026. This extension freezes new settings using development only, then reports transparent legacy-test comparisons. It cannot provide a fresh prospective claim. No new cohort was reshuffled from previously explored recordings.

## Targets

- Linear: spectral_centroid_mean_mean in Hz; five temporal features, specified before scoring. No spectral features or deterministic constituents of the target. This is acoustic reconstruction, not biodiversity prediction.
- Logistic: is_texas, 1 for TX and 0 for CA/AZ. All 50 historical acoustic features; fixed 0.5 threshold. NB refitted to identical binary labels/rows/features using historical five-bin alpha-1 method.
- AdaBoost: original model_state CA/AZ/TX; same 50 features and historical split. Compare with saved selected Gini-depth-3 tree, never the test-favored comparator.

## Selection and evidence

Five development folds: StratifiedGroupKFold(5, shuffle=True, random_state=5612), stratified by original state and grouped by exact coordinates. Each fold fits its own transformations. Logistic C grid: .01, .1, 1, 10. AdaBoost learning rates .05, .2, .5, 1 and rounds 10,25,50,100,200. Selection uses mean-fold macro-F1; staged validation accuracy curves show all rounds 1–200. Fold SD is not a confidence interval. Selected settings: C=.1; 25 stumps at learning rate 1.

The immutable frozen_protocol.json includes code/data SHA-256 hashes and versions. Evaluation verifies those hashes and recording/group disjointness, then saves all outcomes without tuning. Repeating commands reads existing results. An interrupted run requires inspection and a new output directory; do not silently overwrite it.

## Results and limits

Linear RMSE 259.13 Hz, MAE 217.21 Hz, R² .93398; training-mean RMSE 1016.97 Hz. Binary logistic 33/52, binary NB 39/52, binary prior 33/52. AdaBoost 21/52 versus historical selected tree 17/52. Binary and multiclass accuracies answer different tasks and must not share a leaderboard.

Paired bootstrap: 2,000 resamples of 34 test coordinate groups, all recordings in sampled groups retained, seed5612. This descriptive percentile interval preserves within-coordinate dependence but not unknown nearby-site/recordist/species dependence. Logistic-minus-NB interval −22.81 to −1.79 percentage points; AdaBoost-minus-tree −7.32 to 23.53. These are conditional on the reused cohort and do not undo adaptive research history.

## Reproduce

Use Python 3.11+ with research/requirements-part4.txt (exact producing versions recorded in JSON). From repository root:

```powershell
python research/src/supervised/part4.py select
python research/src/supervised/part4.py evaluate
```

For an independent rerun, append `--output work/part4-rerun` to both commands. The notebooks in research/notebooks are complete executable reports using the supplied module; each runs selection before evaluation and preserves existing results. All original data and Part 3 results remain unchanged.

## Sources

[AdaBoostClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.AdaBoostClassifier.html), [ensemble guide](https://scikit-learn.org/stable/modules/ensemble.html#adaboost), [LinearRegression](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html), [LogisticRegression](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html). Existing repository data credits and licenses continue to apply. No audio is redistributed in this package.
