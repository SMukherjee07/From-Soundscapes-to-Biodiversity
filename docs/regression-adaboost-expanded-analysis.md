# Expanded Regression and AdaBoost: what changed

The main Introduction tab is unchanged. The Regression and AdaBoost chapters retain their five required sections and add a Model Laboratory with saved-data interactive comparisons, numeric prediction plots, annotated failures and full code/data links. All prior research extensions are included.

## Code and evaluation

- Logistic regression: 72 configurations across regularization, class weighting, power transformation, PCA, feature selection, quadratic temporal relationships and elastic-net/L1 penalties.
- AdaBoost: 36 fixed-seed sampled candidates from 320 combinations of rounds, learning rates, tree depths and leaf sizes. Binary and original three-state tasks remain separate.
- Numeric regression:ordinary linear, quadratic linear and Ridge with 14 degree/penalty choices, compared against a training-mean prediction.
- Five outer / three inner grouped folds. Candidate selection uses inner accuracy for classification and inner RMSE for numeric prediction. All transformations are learned inside the training folds.
- Fixed logistic and AdaBoost references are refitted on the identical outer splits. Joint species/location grouping provides an additional binary transfer check.
- No old 52-row test access, no new target definition, no threshold tuning, and no favorable-subset selection.

## Results

On location-grouped binary validation, fixed logistic reaches 136/184 (73.9%); expanded logistic 126/184 (68.5%); expanded AdaBoost 122/184 (66.3%); fixed AdaBoost 119/184 (64.7%); binary NB 120/184 (65.2%); training prior 131/184 (71.2%). Expanded AdaBoost's three additional correct predictions come with lower Texas recall: 17.0% versus 24.5%.

On three-state validation, fixed AdaBoost reaches 94/184 (51.1%), expanded AdaBoost 86/184 (46.7%), the fixed selected tree 88/184 (47.8%), and prior 63/184 (34.2%). These are development results, not replacements for the earlier 52-row comparison.

No tested classification approach reaches 88%. At n=184, exceeding 88% would require at least 162 correct predictions. A wider search is not proof of a better model, and these experiments do not establish an upper limit on what future independent data might support.

Numeric prediction is strongest for ordinary linear regression: RMSE 320.7 Hz, MAE 242.1 Hz, R² 0.920. Nested Ridge has RMSE 324.8 Hz, R² 0.918; quadratic regression has RMSE 507.1 Hz, R² 0.799 and produces an impossible negative centroid prediction. R² is never labeled classification accuracy.

Three original candidate fits reported iteration-limit warnings. A higher-iteration audit of the affected elastic-net candidates removed the warnings without exceeding the originally selected inner score. The audit is saved, and no outer score was used to choose a repair.

## What this answers

The results strengthen the answers about correlated acoustic measurements and reliable group discrimination. A simple temporal-to-spectral relationship is stable enough that extra curvature hurts more than it helps. Regional prediction is less reliable, particularly for Texas and unfamiliar species. Model complexity does not resolve the sampling imbalance or make geographic labels a biodiversity measure. The separate annotated-richness pilot remains the biological reference and retains its limitations.

The uncertainty tables resample whole groups of saved prediction errors; they are conditional sensitivity summaries, not prospective guarantees. A fresh independently reserved cohort is needed to confirm generalization.
