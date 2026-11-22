# Regression

## Overview — What can one measurement tell us about another?

A recording holds several kinds of information at once. Some describe the sound itself: how quickly the waveform changes, how its loudness varies, or where its energy lies across frequencies. Others concern the world around the microphone. Before asking sound to describe a bird community, it helps to understand which of its measurements repeat the same information—and which answer a different question.

Linear regression describes a relationship with a weighted sum. Each input contributes to a predicted number, and the model chooses those contributions to make its errors as small as possible. Our first target is spectral centroid, measured in hertz. It is the balance point of a sound’s frequency distribution: a recording with more high-frequency energy generally has a higher centroid.

*Figure: Illustration, not recorded study data. The dashed line marks the energy-weighted center of each spectrum. Spectral centroid describes sound; it does not count species.*

We ask whether five measurements of the waveform can reconstruct that balance point. These describe changes in amplitude, temporal entropy—a measure of how evenly energy is distributed through time—and zero-crossing rate, the fraction of samples where the waveform changes sign. Other frequency measurements are excluded from the inputs. A successful prediction would reveal shared acoustic information, rather than a direct measure of biodiversity.

*Figure: Illustration, not study data: linear regression chooses an intercept and coefficients to minimize squared residuals.*

When the answer is a category

Logistic regression asks a different question: is a recording from Texas, or from California or Arizona? Instead of predicting a number of hertz, it estimates the probability of belonging to the Texas group. The model first adds the weighted measurements into a score. A sigmoid—a smooth S-shaped curve—turns that score into a value between zero and one.

The decision threshold is fixed at 0.5. A probability above that value predicts Texas; a lower value predicts California or Arizona. An exact tie is assigned to the latter group by this implementation. The combined California–Arizona category is a comparison group for this experiment, not a claim that the two landscapes are ecologically alike.

*Figure: Illustration: the sigmoid maps an unrestricted linear score into a probability between zero and one.*

The expanded experiments below ask whether changing the way a model represents sound, limits its complexity, or learns from difficult recordings improves its predictions. The target and the recordings stay fixed. This matters because a better score is only useful when it answers the same question under an equally demanding test.

## Data Prep — Keep the question separate from its answer

A model learns from examples, so the meaning of an example matters. Here, one row represents one recording. The regional collection contains 236 eligible recordings: 184 for developing the models and 52 in the earlier comparison set. Recordings made at identical coordinates stay together. Pieces cut from the same recording are never treated as independent examples on opposite sides of the split.

During development, the recordings are divided into five groups of folds. A model learns from four folds and predicts the fifth, rotating until each fold has been left out once. The split also tries to retain a reasonable mix of states. This gives settings a chance to fail on recordings they were not fitted to. It cannot eliminate every shared influence: nearby sites, the same recordist, or related species may still connect recordings.

**How to read these results**

The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection.

*Figure: Labeled sample: is_texas is the binary target; spectral_centroid_mean_mean is the numeric target in Hz. The linked full CSV includes all predictors.*

*Figure: Training/development sample: 184 recordings; transforms learn only from the training side of validation folds.*

*Figure: Legacy test sample: 52 recordings, accessed after the Part 4 freeze. Previously evaluated in Part 3.*

For the numeric prediction, the target column is spectral_centroid_mean_mean. The five inputs are temporal_entropy_mean, rms_mean_mean, rms_std_mean, zcr_mean_mean and zcr_std_mean. The centroid itself, other spectral summaries and MFCCs—compact descriptions of spectral shape—are not inputs to this model.

For the two-class prediction, is_texas is 1 for Texas and 0 for California or Arizona. The model uses the same 50 numeric acoustic inputs as the earlier classifiers. Recording identity, species, coordinates and state are kept out of those inputs. They remain available for checking the sample and understanding its limitations.

Measurements have different units and scales. Logistic and linear regression therefore standardize each input using the training rows: subtract its training mean and divide by its training standard deviation. Any missing value would be replaced with a training-derived median. These steps are repeated within each training fold, so a validation recording cannot influence how its inputs are prepared.

The Naive Bayes comparison is fitted again using the same two classes, recordings and acoustic measurements. It keeps the earlier method: divide each measurement into five training-derived ranges, encode the occupied range, and apply smoothing of 1. This is a fair binary comparison. The earlier three-state accuracy answers a different question and cannot be used as its score.

**An expanded search, not a new final test**

These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation.

The expanded regional comparison has two versions. One holds out exact locations. The other holds out linked groups of species and locations, so neither a species nor its exact recording coordinates can appear on both sides. For the binary task, the labels remain Texas versus California/Arizona. For the three-state task, they remain Arizona, California and Texas. No rows are removed to make the score look better.

## Code — Following the analysis from a row to a prediction

The complete Python notebook follows the data through preparation, fitting, prediction and interpretation. LinearRegression fits the numeric relationship. LogisticRegression fits the two-class relationship, with regularization to restrain overly large coefficients. Four strengths are compared during development; C = 0.1 is selected. Smaller C means stronger restraint.

Selection uses macro-F1, which gives each class equal weight when combining the ability to find that class and the reliability of its predictions. This helps prevent the larger California–Arizona group from dominating the choice. The 0.5 probability threshold is fixed throughout.

The code separates choosing settings from scoring the earlier comparison set. Saved protocols identify the inputs and settings, while the notebooks retain predictions, figures and coefficient tables. The broader studies ask additional questions without replacing these original results.

The broader code separates model selection from evaluation with nested grouped validation. For this search, settings maximize inner-validation accuracy; class-balanced accuracy and Texas recall are reported alongside it. This differs from the earlier macro-F1 selection rule, and the earlier results are retained. The decision threshold remains 0.5; it is not adjusted after viewing the outer predictions.

## Results — A close acoustic relationship—and a harder regional question

**Read the two kinds of evidence separately**

The original results below use the earlier 52-recording comparison set. The new Model Laboratory uses only the 184 development recordings and reports predictions from nested validation. Those percentages should not be treated as before-and-after scores on one test.

**How to read these results**

The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection.

*Figure: Actual versus predicted spectral centroid and residuals. Each point is a legacy-test recording; colors identify recorded state.*

The linear model predicts spectral centroid with a typical squared-error scale, or RMSE, of 259 Hz. Its mean absolute error is 217 Hz. A simpler model that always predicts the training average has an RMSE of 1,017 Hz. The R² of 0.934 means the fitted relationship accounts for much of the variation in this comparison set. The plot shows where individual recordings still depart from that relationship.

Two coefficients make the relationship more tangible. Holding the other inputs fixed, an increase of 0.01 in mean zero-crossing rate adds about 92 Hz to the predicted centroid. An increase of 0.1 in temporal entropy subtracts about 23 Hz. These are conditional associations, not causes. The two measurements come from the same sound, and their connection is part of what makes the reconstruction possible.

A probability is not the same as a dependable distinction

*Figure: Binary logistic regression: rows are actual labels; columns are predictions. Texas recall is 6/19 (31.6%).*

*Figure: Refitted binary Naive Bayes: same features, labels and test rows. Texas recall is 10/19 (52.6%).*

Logistic regression correctly labels 33 of 52 recordings. That equals the accuracy of always choosing the larger California–Arizona group. Its confusion matrix reveals what the overall percentage hides: only 6 of the 19 Texas recordings are recognized. Binary Naive Bayes identifies 10 of those 19 and gets 39 of 52 recordings right overall—six more than logistic regression.

The logistic coefficient for ACI, an index of changes in acoustic intensity, is −0.269 per training standard deviation. Its odds ratio is 0.764. In plain terms, one training-standard-deviation higher ACI multiplies the odds of a Texas label by 0.764 when the other measurements are held fixed. That is about 24% lower odds, not a 24 percentage-point drop in probability, and it does not mean ACI determines location.

The probability estimates also need caution. Their Brier score, which measures squared probability error and is better when lower, is 0.241 for logistic regression, 0.225 for Naive Bayes and 0.238 for the training-prior baseline. Logistic regression does not improve on that simple probability baseline here. Resampling whole coordinate groups gives a descriptive interval of −22.8 to −1.8 percentage points for logistic accuracy minus Naive Bayes accuracy. This reflects uncertainty within the reused sample, not confirmation on new data.

Moving closer to the biological question

The soundscape study asks a more direct question: how many named bird species were annotated within a minute? Seven complete recording sessions provide 420 minutes. Four acoustic indices predict the annotated counts, with each whole session left out of training in turn. The linear model reaches a pooled RMSE of 1.186 species per minute, compared with 1.605 for the training-average prediction.

*Figure: Real soundscape-pilot predictions. The left panel compares session averages; the right shows R² within each held-out session. Broad differences can be partly captured while minute-level detail remains unreliable.*

That encouraging average has a boundary. R² within every held-out session is negative, meaning predictions are worse than that session’s observed mean as a descriptive reference. That mean is not available in advance to a deployed model. The linear model also produces 53 negative counts. Sound carries some information about differences among these sessions, but this fit is not a dependable minute-by-minute richness estimate.

A broader search compares individual indices with all four together. It makes linear prediction worse: RMSE rises to 1.527. A Poisson model, which uses a log link to keep expected counts positive, reaches RMSE 1.395 after tuning its regularization within the training sessions. Its average absolute error is still worse than always predicting zero in this zero-heavy sample. More flexibility does not automatically yield more biological understanding.

## Conclusions — Where the relationship holds, and where it loosens

The clearest result is a relationship among measurements. A small set of waveform descriptions reconstructs spectral centroid closely, suggesting that parts of the larger feature collection carry overlapping information. This helps answer which acoustic characteristics vary together. It does not turn an acoustic measurement into a census of birds.

The regional question is less settled. Logistic regression finds some Texas recordings, but misses most of them. Naive Bayes performs better in the matched binary comparison. Neither result separates the effects of geography from the species, equipment and recording conditions represented in the collection. The species controls and broader validation studies show why those distinctions matter.

The annotated soundscapes bring the analysis closer to biodiversity. They also show how easily an overall score can promise more than individual predictions deliver. The model captures some differences across sessions, yet struggles with the changing number of annotated species within them. A quiet or unannotated minute is not proof that birds were absent; unidentified calls add another limit to the reference.

The next useful improvement is therefore not simply a more elaborate curve. It is a broader set of independent sessions and sites, reserved before exploring the relationship, with comparable annotation effort. That would test whether the connection travels beyond the few mornings, evenings and conditions already represented here. Until then, the recordings support a cautious account of acoustic and biological variation, rather than a reliable tool for estimating habitat richness.

The expanded numeric search achieves its lowest development RMSE with Linear OLS: 320.7 Hz, with R² 0.920. That describes the reconstruction of spectral centroid, not the percentage of correct region labels. Expanded binary logistic regression reaches 68.5% accuracy under location grouping. The model laboratory shows its recall and errors so that the overall percentage cannot hide missed Texas recordings.

## Model Laboratory — Can a broader model earn a better prediction?

**An expanded search, not a new final test**

These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation.

**The simpler classifier remains stronger here**

On identical location-grouped folds, fixed logistic regression gets 136 of 184 recordings right (73.9%), compared with 126 for the expanded search. More options do not automatically improve the selected model. None of the tested classification approaches reaches 88%.

Linear regression can be expanded without changing what it predicts. A quadratic version adds squared inputs and pairs of inputs, allowing a curved relationship with spectral centroid. Ridge regression adds a penalty that restrains large coefficients; the inner folds choose both the curve degree and penalty strength. Only the original five temporal measurements are used, so the target and its direct spectral descriptions remain excluded.

**A more flexible curve can become less plausible**

The quadratic model produces a negative spectral-centroid prediction for a held-out recording, although a frequency centroid cannot be negative. This is a warning about extrapolation: adding curved relationships can fit unusual training patterns without improving prediction. The simpler linear model has lower error on these same folds. No negative prediction is clipped to improve the reported score.

*Figure: Every point is a held-out development prediction. All three models predict spectral centroid from the same five temporal inputs; lower RMSE is better.*

The classification search is broader too. It compares regularization strengths and equal-versus-balanced class weighting; a transformation that reduces skewed feature distributions; PCA, which compresses correlated measurements; selection of the 10 or 25 strongest training-derived features; squared and paired temporal measurements; and penalties that can reduce or remove coefficients. All 72 configurations are prepared within the training folds.

*Figure: Expanded and fixed models use identical outer folds. The dashed line is the requested target, not a measured score.*

A model that always chooses California/Arizona is already correct for 131 of 184 recordings. That 71.2% baseline is why accuracy must be read alongside Texas recall. Balanced accuracy averages the recall of the two classes, giving Texas an equal contribution. The Brier score also checks whether the predicted probabilities are useful, rather than only whether they cross 0.5.

Three candidate fits reached the initial solver iteration limit. Rechecking the affected elastic-net candidates with a higher limit removed those warnings and did not improve on the originally selected inner-validation scores. The numerical audit is saved alongside the results.

# AdaBoost

## Overview — What can several small rules hear together?

A single decision tree follows a recording through a sequence of questions. Sometimes one question is useful but incomplete: a threshold may separate part of the sample while leaving several recordings on the wrong side. AdaBoost begins with that modest kind of rule and asks whether a series of them can make a better decision together.

The simplest rule is a decision stump, a tree with one split. After fitting the first stump, AdaBoost gives more importance to the recordings it misclassified. The next stump is fitted to that reweighted sample. The recordings themselves do not change; their influence on the next rule does. Repeating the process creates a collection of rules that attend to different difficulties in the data.

This differs from bagging. Bagging fits models separately on resampled training data and combines their predictions. Boosting builds a sequence: what one rule gets wrong changes what the next rule pays attention to.

*Figure: Conceptual diagram: sequential reweighting connects the stumps. Bagging does not use this error-driven sequence.*

How a mistake gains weight

The weight of a stump’s vote depends on its weighted error: the share of the current training weight assigned to mistakes. A useful stump receives a positive vote weight, called alpha. A larger alpha means that stump contributes more strongly to the final decision. The learning rate controls how strongly each round changes the process.

Our three-state implementation uses SAMME, the multiclass form of AdaBoost. For three classes, alpha = learning rate × [ln((1 − error)/error) + ln(2)]. The natural logarithm converts the error ratio into a vote weight; the extra ln(2) accounts for the three-class problem. Before the next round, weights of misclassified rows are multiplied by exp(alpha), and all row weights are rescaled to sum to one. Correct rows retain their weight before that rescaling.

A stump with weighted error at or above two-thirds is rejected, and perfect training classification stops the sequence. At prediction time, each stump votes for a state. Those votes are added with their alpha weights, and the state receiving the largest total is selected. The illustration below shows the reweighting step; the slider lets you examine how error and learning rate change it.

*Figure: Illustration only: with three classes, error 0.4 and learning rate 1, incorrect rows receive three times their previous weight before normalization.*

The expanded experiments below ask whether changing the way a model represents sound, limits its complexity, or learns from difficult recordings improves its predictions. The target and the recordings stay fixed. This matters because a better score is only useful when it answers the same question under an equally demanding test.

## Data Prep — Let difficult recordings matter without letting them leak

A model learns from examples, so the meaning of an example matters. Here, one row represents one recording. The regional collection contains 236 eligible recordings: 184 for developing the models and 52 in the earlier comparison set. Recordings made at identical coordinates stay together. Pieces cut from the same recording are never treated as independent examples on opposite sides of the split.

During development, the recordings are divided into five groups of folds. A model learns from four folds and predicts the fifth, rotating until each fold has been left out once. The split also tries to retain a reasonable mix of states. This gives settings a chance to fail on recordings they were not fitted to. It cannot eliminate every shared influence: nearby sites, the same recordist, or related species may still connect recordings.

**How to read these results**

The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection.

*Figure: Labeled sample: is_texas is the binary target; spectral_centroid_mean_mean is the numeric target in Hz. The linked full CSV includes all predictors.*

*Figure: Training/development sample: 184 recordings; transforms learn only from the training side of validation folds.*

*Figure: Legacy test sample: 52 recordings, accessed after the Part 4 freeze. Previously evaluated in Part 3.*

AdaBoost keeps the original three-state question: model_state is California, Arizona or Texas. Its inputs are the same 50 numeric acoustic measurements used by the earlier tree. No species names, coordinates, state labels or recording identifiers enter as predictors. There are no categorical input columns to encode. A training-median step handles missing values if they occur; these inputs are complete.

Trees split measurements at thresholds, so they do not require the standard scaling used by logistic regression. The important preparation is the separation of examples. A stump must learn from the training recordings, not from a recording or location it will later be asked to predict.

The comparison keeps the originally selected depth-three Gini tree. It requires at least five training recordings in each leaf. Although another historical tree scored better on the comparison set, replacing the selected tree with it now would let those results influence the choice. Retaining the original selection keeps the question honest: does this boosting approach improve on the tree chosen during development?

**An expanded search, not a new final test**

These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation.

The expanded regional comparison has two versions. One holds out exact locations. The other holds out linked groups of species and locations, so neither a species nor its exact recording coordinates can appear on both sides. For the binary task, the labels remain Texas versus California/Arizona. For the three-state task, they remain Arizona, California and Texas. No rows are removed to make the score look better.

## Code — Choose the rounds before judging the result

The Python notebook fits AdaBoostClassifier with depth-one decision trees. During development, it compares learning rates of 0.05, 0.2, 0.5 and 1, and ensembles of 10, 25, 50, 100 and 200 rounds. A round adds another rule unless the algorithm stops early.

The selected model uses 25 rounds and a learning rate of 1. Selection is based on mean validation macro-F1, which balances the contribution of the three states. The plotted curve instead shows validation accuracy because it is easy to read as the fraction classified correctly. These two measures answer slightly different questions, so the highest point on the accuracy curve need not identify the selected model.

The wider study also tests depth-two trees, changes the number of rounds and learning rate, and compares them with broader versions of the same earlier models. It uses nested validation: settings are chosen inside the training portion, then assessed on a separate outer fold. The stronger split keeps both species and exact locations out of the training data when their recordings are evaluated. None of these searches reopens the earlier 52-recording comparison set.

The broader code separates model selection from evaluation with nested grouped validation. For this search, settings maximize inner-validation accuracy; class-balanced accuracy and Texas recall are reported alongside it. This differs from the earlier macro-F1 selection rule, and the earlier results are retained. The decision threshold remains 0.5; it is not adjusted after viewing the outer predictions.

## Results — An improvement over one tree, not a solution to the whole problem

**Read the two kinds of evidence separately**

The original results below use the earlier 52-recording comparison set. The new Model Laboratory uses only the 184 development recordings and reports predictions from nested validation. Those percentages should not be treated as before-and-after scores on one test.

**How to read these results**

The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection.

*Figure: Five-fold development validation accuracy versus maximum rounds; shaded bands show fold SD, not confidence intervals. All four learning rates are shown.*

The development curve does not rise steadily as rounds are added. Giving difficult examples more influence can help, but it can also draw the model toward unusual recordings or noise. The chosen ensemble has mean validation accuracy of 51.1% and macro-F1 of 0.492. The shading shows variation across the five validation folds, not a confidence interval.

*Figure: Legacy test: AdaBoost gets CA 8/20, AZ 5/13 and TX 8/19 correct. Errors remain spread across all states.*

On the earlier comparison set, AdaBoost gets 21 of 52 recordings right, compared with 17 for the selected tree. The difference is four recordings, or 7.69 percentage points. The confusion matrix shows that errors remain spread across the states: 8 of 20 California recordings, 5 of 13 Arizona recordings and 8 of 19 Texas recordings are correct.

The majority-class baseline predicts Arizona because Arizona is most common in the training data. It scores 13 of 52. Both the tree and AdaBoost exceed that baseline, although AdaBoost still labels fewer than half the examples correctly. The earlier three-state Naive Bayes result remains higher at 27 of 52.

The apparent gain over the tree is uncertain. Resampling whole coordinate groups gives a descriptive interval from −7.3 to +23.5 percentage points for the difference in accuracy. That interval includes no improvement. The resampling respects the grouping of these examples, but it cannot undo earlier inspection of the comparison set or create independent new locations.

What happens when familiar species are removed?

*Figure: Expanded nested development validation, not the 52-recording comparison set. Both model families are tuned within training folds. Their relative performance changes when the validation rule excludes familiar species as well as locations.*

In the broader search, the tuned tree reaches 51.1% accuracy when exact locations are held out; AdaBoost reaches 45.7%. When both species and locations are held out together, the tree falls to 38.0%, while AdaBoost reaches 44.0%. Boosting is therefore not consistently better or worse. Its position depends on what “a new recording” is allowed to share with the training collection.

The species-matched Arizona–California comparison is another useful restraint. Here, each shared species contributes equal numbers of recordings from the two states. AdaBoost averages 49.4% accuracy across three grouped splits, close to the 50% baseline. Only 54 recordings support that comparison. The result offers little evidence of a dependable distinction in that subset, but the sample is too small to establish that no regional information exists.

## Conclusions — Attention to mistakes has a limit

AdaBoost shows that several simple rules can improve on the selected individual tree in one comparison. It also shows why an improvement in a score needs context. Four additional correct recordings are useful evidence, but their uncertainty and the many remaining errors do not support a strong claim of reliable regional prediction.

The wider searches bring the sampling question into view. A model may face a new exact location while still encountering familiar species, or it may face both an unfamiliar species and an unfamiliar location. Those are different challenges. Changing that boundary changes the ordering of the tree and boosting models. The boundary matters at least as much as adding more rounds.

For the biodiversity question, the lesson is narrower than the algorithm’s ambition. Reweighting can help a model attend to hard examples; it cannot tell us whether those examples are difficult because of habitat, species composition, recording equipment or noise. A state prediction remains a prediction about this collection of recordings, not an estimate of the community around the microphone.

The next study should therefore preserve the difficult cases and investigate them, while reserving new independent recordings before choosing settings. The annotated soundscape pilot provides a separate biological reference for that work. Together, these analyses make the project’s limits more visible: sound carries structure, but turning that structure into ecological evidence requires a carefully chosen target and an evaluation that resembles the place where the model would be used.

Expanded AdaBoost reaches 46.7% on the three-state development task and 66.3% on the binary task. These are different questions. The wider parameter search does not justify an 88% accuracy claim. Its value is in showing which improvements persist under a controlled comparison and which disappear when the examples become less familiar.

## Model Laboratory — More ways to learn, one unchanged question

**An expanded search, not a new final test**

These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation.

**A small gain in one task, a loss in another**

Binary AdaBoost improves from 119 to 122 correct development predictions with the expanded search, but Texas recall falls from 24.5% to 17.0%. The descriptive paired-group interval for the accuracy change is −4.3 to +7.1 percentage points, including no gain. In the three-state task, expanded AdaBoost falls from 94 to 86 correct predictions. These outcomes do not support replacing the fixed model with a more complicated one.

The expanded AdaBoost search compares 25, 75, 150 and 300 rounds; learning rates from 0.01 to 1; trees from one to four levels deep; and minimum leaf sizes of 1, 3, 5 or 10 recordings. Thirty-six combinations are sampled with a fixed random seed from the 320 possible settings. This is a planned search budget, not a claim that every possible ensemble has been tested.

Deeper trees can capture interactions that a stump misses, while larger leaves discourage rules based on only one or two recordings. More rounds and a smaller learning rate change how the ensemble builds its decision. None guarantees better predictions. The training folds choose a configuration; separate outer folds assess it.

*Figure: Each point is a candidate’s mean inner-validation accuracy. Depth and leaf size also vary, so this is a view of the search rather than a controlled causal effect of round count. No outer-test scores appear here.*

*Figure: Expanded AdaBoost and the earlier fixed settings are refitted on identical development folds, allowing a direct comparison of the approaches.*

The explorer also includes a binary AdaBoost model trained on exactly the same labels, features and recordings as logistic regression and binary Naive Bayes. That comparison isolates the model choice more clearly. Its higher or lower accuracy cannot be compared directly with the harder three-state task.

The paired-group sensitivity table resamples saved prediction errors in whole held-out groups. It describes uncertainty conditional on these fitted predictions; it does not refit the entire search and is not a promise of future performance. Every expanded approach and fixed reference remains visible, even when a larger search performs worse.
