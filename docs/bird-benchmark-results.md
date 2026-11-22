# Bird presence and annotated richness

Logistic regression reaches 83.4% accuracy, 87.7% precision and 80.9% recall for annotated bird presence. AdaBoost reaches 87.0% accuracy, 87.8% precision and 88.3% recall. The training-majority baseline reaches 54.4%; the provided segmentation flag reaches 85.3%.

Ridge predicts annotated species counts with RMSE 0.878, MAE 0.680 and R² 0.440; Poisson has RMSE 0.948, MAE 0.765 and R² 0.348. The training-mean RMSE is 1.178. Ridge produces 6 negative count predictions; Poisson stays nonnegative.

Bird monitoring begins with two distinct questions: is a bird audible, and how many named species can be heard? A model may answer the first well while still struggling with the second. We test these questions on annotated forest recordings rather than treating recording state as a biological label.

The exploratory feature follow-up uses the same outer site folds. Feature-focused AdaBoost reaches 85.1% accuracy, 83.8% precision and 90.0% recall. Nonlinear logistic reaches 81.9% accuracy, 83.2% precision and 83.5% recall. Eight nonlinear logistic settings learn a curved feature representation inside training folds. Twelve AdaBoost settings compare spectral, segment and combined feature groups. This follow-up was designed after examining the first results, so it is not a new independent confirmation.

The H. J. Andrews forest benchmark supplies 645 ten-second recordings represented by 259 acoustic and segmentation features, with 19 bird-species labels. We combine those labels into bird presence and sum them for annotated richness. There are 351 positive clips and 294 with no named bird annotation. Location and all species labels are excluded from the predictors.

Five outer folds hold out whole location groups. Three inner folds choose regularization, class weighting, AdaBoost depth and learning rate, and the decision threshold. Eight logistic and six AdaBoost configurations are compared; Ridge searches six penalties and Poisson four. Every clip receives a prediction from a model that did not train on its location.

This is a bird-presence benchmark, not a replacement score for the California–Arizona–Texas classifier. The features were supplied by the benchmark: upstream segmentation and codebook fitting were not rebuilt inside our folds. The result therefore evaluates downstream models on provided representations, not a fully independent end-to-end audio system. Absence of an annotation is not proof that a bird is ecologically absent.

The original paper describes 13 sites, while the downloaded feature table contains 12 distinct location codes. We use and report those 12 groups. The mirror also contains an outdated text description; our sample and label counts come from the actual file. Site-bootstrap intervals resample saved predictions and do not refit models; they describe sensitivity to these sites.

Sources: [MLSP2013 paper](https://malea.winkler.site/Publications/mlsp2013ma.pdf), [Mulan](https://mulan.sourceforge.net/datasets-mlc.html), [OpenML file](https://www.openml.org/data/v1/download/4644181/birds.arff).
