# Precision and recall follow-up

The homepage now opens Research Journal → Introduction when no explicit destination is supplied. Explicit chapter/destination links remain functional. Introduction content is unchanged.

Eight logistic and sixteen AdaBoost configurations; 33 thresholds; three selection objectives; five outer/three inner grouped folds. All thresholds and settings use training-only predictions. Original 52-row test never accessed. Repeated development analysis is exploratory.

| Grouping | Model | Training goal | Accuracy | TX precision | TX recall | Balanced recall |
|---|---|---|---|---|---|---|
| Locations | AdaBoost | Accuracy | 70.7% | 44.4% | 7.5% | 51.9% |
| Locations | AdaBoost | Balanced recall | 54.9% | 31.2% | 47.2% | 52.6% |
| Locations | AdaBoost | Macro F1 | 62.5% | 35.2% | 35.8% | 54.6% |
| Locations | Logistic | Accuracy | 75.0% | 64.0% | 30.2% | 61.7% |
| Locations | Logistic | Balanced recall | 66.8% | 42.6% | 43.4% | 59.9% |
| Locations | Logistic | Macro F1 | 69.0% | 45.5% | 37.7% | 59.7% |
| Species + locations | AdaBoost | Accuracy | 63.0% | 24.1% | 13.2% | 48.2% |
| Species + locations | AdaBoost | Balanced recall | 51.6% | 32.4% | 62.3% | 54.8% |
| Species + locations | AdaBoost | Macro F1 | 56.5% | 29.2% | 35.8% | 50.4% |
| Species + locations | Logistic | Accuracy | 66.8% | 27.8% | 9.4% | 49.8% |
| Species + locations | Logistic | Balanced recall | 61.4% | 35.5% | 41.5% | 55.5% |
| Species + locations | Logistic | Macro F1 | 64.7% | 40.6% | 49.1% | 60.0% |

No extra audio was downloaded: independent sites, recordists and cross-state species coverage are the missing evidence, and an unrelated dataset would change the question. Retain the existing numeric regression results.

Method reference: https://scikit-learn.org/stable/modules/classification_threshold.html
