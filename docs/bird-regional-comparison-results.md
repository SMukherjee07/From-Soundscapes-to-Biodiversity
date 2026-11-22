# California, Arizona and Texas: bird recording comparisons

Exploratory development analysis of 184 recordings. The previously examined 52-recording test set was not opened. Every target uses the same five outer folds as the prior expansion, with three grouped inner folds. All 50 features and preprocessing remain inside training pipelines. Eight logistic and sixteen AdaBoost settings are compared. Fixed-threshold accuracy selects settings at 0.5; the other objectives jointly select settings and one of 33 thresholds from inner predictions. All searched candidates and selected settings are retained. These repeated development experiments require independent confirmation.

## Accuracy-selected models

| Grouping | Target | Model | Correct | Accuracy | Precision | Target recall | Other recall |
|---|---|---|---:|---:|---:|---:|---:|
| Locations | CA | AdaBoost | 126/184 | 68.5% | 58.5% | 36.9% | 85.7% |
| Locations | CA | Logistic | 120/184 | 65.2% | 51.3% | 30.8% | 84.0% |
| Locations | CA | Training majority | 119/184 | 64.7% | 0.0% | 0.0% | 100.0% |
| Species + locations | CA | AdaBoost | 123/184 | 66.8% | 54.0% | 41.5% | 80.7% |
| Species + locations | CA | Logistic | 116/184 | 63.0% | 47.2% | 38.5% | 76.5% |
| Species + locations | CA | Training majority | 119/184 | 64.7% | 0.0% | 0.0% | 100.0% |
| Locations | AZ | AdaBoost | 115/184 | 62.5% | 46.9% | 34.8% | 78.0% |
| Locations | AZ | Logistic | 110/184 | 59.8% | 43.3% | 39.4% | 71.2% |
| Locations | AZ | Training majority | 118/184 | 64.1% | 0.0% | 0.0% | 100.0% |
| Species + locations | AZ | AdaBoost | 116/184 | 63.0% | 46.4% | 19.7% | 87.3% |
| Species + locations | AZ | Logistic | 108/184 | 58.7% | 41.1% | 34.8% | 72.0% |
| Species + locations | AZ | Training majority | 118/184 | 64.1% | 0.0% | 0.0% | 100.0% |
| Locations | TX | AdaBoost | 130/184 | 70.7% | 44.4% | 7.5% | 96.2% |
| Locations | TX | Logistic | 138/184 | 75.0% | 64.0% | 30.2% | 93.1% |
| Locations | TX | Training majority | 131/184 | 71.2% | 0.0% | 0.0% | 100.0% |
| Species + locations | TX | AdaBoost | 116/184 | 63.0% | 24.1% | 13.2% | 83.2% |
| Species + locations | TX | Logistic | 123/184 | 66.8% | 27.8% | 9.4% | 90.1% |
| Species + locations | TX | Training majority | 131/184 | 71.2% | 0.0% | 0.0% | 100.0% |

Precision is defined as zero when no positive predictions are made; this convention does not indicate a useful detector. Training-majority baselines are computed separately in each outer training fold. See all_metrics.csv for every fixed-threshold, accuracy, balanced-recall and macro-F1 result.

## Species identification support

The original cohort has 108 species, of which 63 occur once. Only 18 species (64 recordings) have at least three distinct locations, and only one species has five. A location-independent, five-fold, closed-set identification experiment across all species is therefore unsupported. No species were selected by observed model performance, and no species-identification accuracy is claimed. The external HJA benchmark is a separate, multilabel bird task; bird-presence accuracy is not species-identification accuracy.

## Interpretation

None of these results establishes 90% regional or species-identification accuracy. Numeric centroid R² remains a regression metric and is not a classification score. Holding out locations tests new sampled locations; jointly holding out species and locations tests a stronger shift. Region labels can still reflect species composition, equipment and recording conditions, so these are predictive comparisons rather than causal evidence of regional biodiversity.

## Validation

All 54 model/objective/target/grouping summaries have exactly 184 out-of-fold predictions; every target fold manifest matches the previously saved expansion manifest. No old experiment output was overwritten.