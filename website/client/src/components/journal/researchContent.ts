import { birdnetClassifierPage } from "./birdnetClassifierContent";
import { birdnetRefinementPage } from "./birdnetRefinementContent";
import { regionalImprovementPage } from "./regionalImprovementContent";
import { part5Chapters, part5Comparison, part5Biodiversity, part5QA, part5Conclusions } from "./part5Content";
type Block =
  | { kind: 'paragraph' | 'heading'; text: string }
  | { kind: 'note'; title: string; text: string }
  | { kind: 'figure'; file: string; caption: string; collapsed?: boolean }
  | { kind: 'table'; caption: string; head: string[]; rows: string[][] }
  | { kind: 'links'; links: { label: string; href: string }[] }
  | { kind: 'viz'; name: string };
export type Page = { label: string; title: string; lead?: string; blocks: Block[] };
export type ResearchChapter = { stage: string; pages: Page[] };
export const researchChapters: Record<string, ResearchChapter> = {
  "NaiveBayes": {
    "stage": "Study A · supervised learning · development + final test",
    "pages": [
      {
        "label": "Overview",
        "title": "Predicting recording state with Naïve Bayes",
        "lead": "Naïve Bayes uses the acoustic measurements to compare the evidence for California, Arizona and Texas.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Naïve Bayes combines a class prior with feature likelihoods, assuming conditional independence given the class. Acoustic measurements can be correlated, so this simplifying assumption is an approximation."
          },
          {
            "kind": "paragraph",
            "text": "A class prior is the frequency of a state in the training data, before considering a new recording. A likelihood describes how common an observed feature value is within a state. The model combines these quantities and predicts the state with the highest score. Its independence assumption treats measurements as independent once the state is known, even though acoustic features may remain correlated."
          },
          {
            "kind": "paragraph",
            "text": "For Multinomial NB, a token identifies a feature and its bin, such as a spectral-centroid measurement falling in the lowest training-derived range. Each recording activates one bin for each feature. Training counts these tokens separately within each state; a new recording is encoded with the same training-derived boundaries."
          },
          {
            "kind": "heading",
            "text": "Multinomial Naïve Bayes"
          },
          {
            "kind": "paragraph",
            "text": "Each of 50 acoustic features is assigned to a training-derived quantile bin. The selected five-bin representation has 250 possible tokens and 50 active tokens per recording. These tokens describe measurement ranges, not bird counts."
          },
          {
            "kind": "paragraph",
            "text": "Training counts tokens within each state. Prediction chooses the state with the largest log score: log P(state) + Σ token count × log P(token | state). Summing logarithms avoids multiplying many small numbers."
          },
          {
            "kind": "heading",
            "text": "Why additive smoothing matters"
          },
          {
            "kind": "paragraph",
            "text": "The estimate is θ = (token count + α) / (total class tokens + α × vocabulary size). An unseen token would otherwise have zero likelihood. The selected model uses α = 1. In the worked fit, a rare token has count 2; the zero-count example is explicitly hypothetical. Here, θ is the estimated probability of a token within a state; α is the smoothing amount. Without smoothing, a token absent from that state in training gives a zero likelihood and can eliminate the state from consideration. Adding α to every token count prevents this zero-frequency problem."
          },
          {
            "kind": "figure",
            "file": "nb_smoothing.png",
            "caption": "Additive smoothing: a real rare-token example and a separately labeled hypothetical unseen token.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "smoothing"
          },
          {
            "kind": "heading",
            "text": "Bernoulli and Gaussian comparisons"
          },
          {
            "kind": "paragraph",
            "text": "Bernoulli NB models binary features. Training estimates the probability of each indicator being one within each state, with additive smoothing to avoid zero probabilities. Prediction combines the state prior with the probabilities of both observed ones and observed zeros, then chooses the largest score. Here it uses 50 indicators thresholded at training medians; a one denotes the upper bin and a zero the lower bin. Values exactly on an internal boundary enter the upper bin. These do not encode bird absence or presence. Gaussian NB instead models continuous feature distributions within each class."
          }
        ]
      },
      {
        "label": "Data Preparation",
        "title": "Preparing labeled acoustic measurements",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Only labeled recordings enter supervised learning. The corrected primary cohort contains 236 recordings: CA 85, AZ 79 and TX 72. Geographic decisions preserved the original source data; 38 outside-scope recordings and one unresolved case are not in the modeling cohort."
          },
          {
            "kind": "paragraph",
            "text": "The target label is the recorded state: California (CA), Arizona (AZ) or Texas (TX). The 50 acoustic measurements are the inputs used to predict that label. The original collection contained 275 recordings; geographic review retained 236 eligible recordings for this task."
          },
          {
            "kind": "paragraph",
            "text": "The split used StratifiedGroupKFold with five folds, shuffle=True and random_state=42. The first fold was reserved in advance as the test set; folds and seeds were not searched for a favorable result. This produced 184 development and 52 test recordings. Grouping keeps recordings at identical coordinates together, while stratification attempts to preserve the state proportions. Five grouped folds within the development set were then used for model selection. The final models were fitted on all 184 development recordings before scoring the 52 test recordings."
          },
          {
            "kind": "viz",
            "name": "partition"
          },
          {
            "kind": "table",
            "caption": "Fixed partition support",
            "head": [
              "Recorded state",
              "Development",
              "Held-out test"
            ],
            "rows": [
              [
                "CA",
                "65",
                "20"
              ],
              [
                "AZ",
                "66",
                "13"
              ],
              [
                "TX",
                "53",
                "19"
              ],
              [
                "Total",
                "184",
                "52"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "Training and test sets must be disjoint: no recording, audio window derived from it, or exact-coordinate group may occur in both. Overlap would leak familiar examples into evaluation and inflate apparent generalization. The fixed partition was created before model selection; transformations and model settings were learned using development data only."
          },
          {
            "kind": "paragraph",
            "text": "Recordings sharing an exact coordinate group remain together. Five development folds use the same grouping rule. This prevents exact-coordinate overlap, but does not guarantee independence from nearby sites, shared recordists or species. The modeling unit is a recording, not one of its constituent audio windows."
          },
          {
            "kind": "paragraph",
            "text": "The 50 mean acoustic predictors are complete and finite. Recording IDs, coordinates, species names and state labels are not included as predictors. All fitted transformations use training rows only; validation and test measurements do not set bin boundaries."
          },
          {
            "kind": "figure",
            "file": "sample.png",
            "caption": "Labeled sample: IDs identify records and model_state supplies the target; three of 50 predictors are shown.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "training.png",
            "caption": "Development training pool: 184 recordings. Each cross-validation model uses only its own training folds.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "test.png",
            "caption": "Held-out test sample: 52 recordings, not used to fit or select these models.",
            "collapsed": false
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Labeled sample CSV",
                "href": "/research/labeled_sample.csv"
              },
              {
                "label": "Development CSV",
                "href": "/research/development_train.csv"
              },
              {
                "label": "Held-out sample/data CSV",
                "href": "/research/heldout_test.csv"
              },
              {
                "label": "Split and representation notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/splits_and_representations.ipynb"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Fourteen original features contain valid negative values, including MFCCs and NDSI. They were not clipped to zero. Multinomial NB receives nonnegative one-hot bin indicators; Bernoulli NB receives binary indicators."
          },
          {
            "kind": "figure",
            "file": "encoded_training.png",
            "caption": "An illustrative three-bin training representation from the preparation audit. The selected MNB model subsequently uses five bins, not three.",
            "collapsed": false
          }
        ]
      },
      {
        "label": "Code",
        "title": "Naïve Bayes code and saved results",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The notebook records the six-setting Multinomial search, Bernoulli and Gaussian comparisons, saved out-of-fold predictions and a manual prediction calculation. The reusable representation module keeps preprocessing inside each training fold."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Naïve Bayes notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Naive_Bayes.ipynb"
              },
              {
                "label": "Reusable representation code",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/src/supervised/representations.py"
              },
              {
                "label": "Saved NB results",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/tree/main/data/processed/supervised/v1/naive_bayes"
              }
            ]
          },
          {
            "kind": "note",
            "title": "Selection rule",
            "text": "Choose by mean macro-F1 across the five fixed development folds. Pooled out-of-fold summaries answer a different aggregation question and do not replace that rule."
          },
          {
            "kind": "figure",
            "file": "nb_worked_prediction.png",
            "caption": "Worked held-out development prediction for recording 1080405. Relative log scores are not calibrated confidence.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "evidence"
          }
        ]
      },
      {
        "label": "Results",
        "title": "Naïve Bayes development results",
        "blocks": [
          {
            "kind": "note",
            "title": "Development evidence only",
            "text": "184 development recordings; five fixed exact-coordinate-group folds. Model configurations were selected on these folds, so these scores are selection-conditioned. The 52-recording held-out test was evaluated once, after the protocol was frozen: see the Final Test page."
          },
          {
            "kind": "paragraph",
            "text": "Accuracy is the fraction of correct state predictions. Balanced accuracy averages recall across the three states. Macro-F1 averages their F1 scores, giving each state equal weight. An out-of-fold prediction comes from a model trained without that recording or its coordinate group. The table pools these predictions across development folds; model selection instead used the mean of the five fold-level macro-F1 scores."
          },
          {
            "kind": "table",
            "caption": "Pooled development out-of-fold scores",
            "head": [
              "Model",
              "Accuracy",
              "Balanced accuracy",
              "Macro-F1"
            ],
            "rows": [
              [
                "Multinomial NB",
                "0.462",
                "0.459",
                "0.459"
              ],
              [
                "Bernoulli NB",
                "0.473",
                "0.464",
                "0.464"
              ],
              [
                "Gaussian NB",
                "0.440",
                "0.439",
                "0.438"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "selected_nb_oof_confusion_matrices.png",
            "caption": "Selected NB confusion matrices: every prediction excludes that recording’s coordinate group from training.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "folds"
          },
          {
            "kind": "note",
            "title": "High scores did not imply reliability",
            "text": "MNB assigned scores ≥ 0.90 to 113 recordings; 55 were correct. Their mean probability was about 0.982, but observed accuracy was about 0.487."
          },
          {
            "kind": "figure",
            "file": "top_label_reliability.png",
            "caption": "Top-label reliability on development predictions. Small bins and shared locations limit precision.",
            "collapsed": true
          },
          {
            "kind": "paragraph",
            "text": "Sigmoid calibration reduced mean-fold log loss from 2.7611 to 1.1083 while macro-F1 decreased from 0.4698 to 0.3930. Inner calibration splits preserve location groups, but the base configuration was selected on the outer development folds."
          },
          {
            "kind": "figure",
            "file": "calibration_tradeoff.png",
            "caption": "Calibration improves probability scoring while weakening classification in this development experiment.",
            "collapsed": true
          }
        ]
      },
      {
        "label": "Final Test",
        "title": "Fifty-two recordings the models never saw.",
        "lead": "One evaluation, after the protocol was frozen.",
        "blocks": [
          {
            "kind": "note",
            "title": "How to read this page",
            "text": "The held-out set (CA 20, AZ 13, TX 19) shares no exact-coordinate group with the development recordings. Configurations, bins and α were fixed before scoring. The prior-class baseline predicts the most common training state for everyone."
          },
          {
            "kind": "viz",
            "name": "scoreboardNB"
          },
          {
            "kind": "viz",
            "name": "confusionNB"
          },
          {
            "kind": "table",
            "caption": "Final held-out test: Naïve Bayes",
            "head": [
              "Model",
              "Correct",
              "Accuracy",
              "Macro-F1"
            ],
            "rows": [
              [
                "Prior baseline",
                "13 / 52",
                "0.250",
                "0.133"
              ],
              [
                "Multinomial NB",
                "27 / 52",
                "0.519",
                "0.513"
              ],
              [
                "Bernoulli NB",
                "26 / 52",
                "0.500",
                "0.504"
              ],
              [
                "Gaussian NB",
                "22 / 52",
                "0.423",
                "0.421"
              ]
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Final-test notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Final_holdout_evaluation.ipynb"
              },
              {
                "label": "Reproducible final evaluation code",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/src/supervised/final_holdout.py"
              },
              {
                "label": "Frozen protocol",
                "href": "/research/frozen_protocol.json"
              },
              {
                "label": "Final predictions CSV",
                "href": "/research/final_predictions.csv"
              },
              {
                "label": "Final metrics CSV",
                "href": "/research/final_metrics.csv"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Multinomial NB correctly classified 27 recordings and misclassified 25. Its accuracy was 26.9 percentage points above the prior baseline. Bernoulli NB was one correct prediction behind it. With only 52 recordings, one changed prediction moves accuracy by about 1.9 percentage points, so this small difference does not establish a reliable advantage."
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "What the Naïve Bayes results show",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "On the final test, Multinomial NB correctly classified 27 of 52 recordings (51.9%), exceeding the prior baseline of 25.0%, but still misclassifying nearly half. Acoustic measurements contain some regional information in this sample; they do not establish species richness or habitat quality. Species mix, recording conditions and uneven sampling remain plausible influences."
          },
          {
            "kind": "paragraph",
            "text": "The models distinguish some aspects of this sampled regional collection, with substantial variability across held-out coordinate groups. They do not establish geography independently of taxonomy, habitat or recording conditions."
          },
          {
            "kind": "note",
            "title": "Connection to Q7 and Q10",
            "text": "Consistency and uncertainty must be evaluated together. A confident state prediction is not an estimate of biodiversity or evidence of habitat quality."
          },
          {
            "kind": "paragraph",
            "text": "The next biological test uses expert-annotated soundscapes. Until that evaluation is complete, predictions support acoustic discrimination rather than direct richness claims."
          }
        ]
      }
    ]
  },
  "DecTrees": {
    "stage": "Study A · supervised learning · development + final test",
    "pages": [
      {
        "label": "Overview",
        "title": "How a decision tree predicts recording state",
        "lead": "Decision trees make a prediction inspectable: follow the measurements from a split to a leaf.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A tree selects feature thresholds that reduce class impurity, recursively dividing training recordings. A new recording follows those rules to a terminal leaf. Depth limits, minimum leaf support and pruning constrain complexity."
          },
          {
            "kind": "paragraph",
            "text": "At each node, the training algorithm compares candidate feature thresholds and selects a split with the largest weighted reduction in impurity. It repeats this process within each child node until a stopping rule applies. To classify a new recording, the model follows the threshold tests from the root to a leaf and predicts the most frequent training state at that leaf. A greedy choice at one node does not guarantee the best complete tree."
          },
          {
            "kind": "paragraph",
            "text": "For Gini and entropy, p is the fraction of training examples belonging to a state at the node. A pure node contains only one state and has impurity zero. Mixing states increases impurity. Child impurities are weighted by their sample counts so that small branches do not receive the same influence as large ones. Information gain uses entropy reduction; Gini-based trees use the corresponding reduction in Gini impurity."
          },
          {
            "kind": "heading",
            "text": "Gini, entropy and information gain"
          },
          {
            "kind": "paragraph",
            "text": "Gini impurity is 1 − Σ p². Entropy is −Σ p log₂ p. Both measure class mixing; information gain is parent entropy minus the sample-weighted entropy of the children. A larger reduction is a cleaner split of the training labels."
          },
          {
            "kind": "figure",
            "file": "annotated_stump.png",
            "caption": "An entropy stump fitted on 150 fold-0 training recordings. Its value arrays follow the displayed class order.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "split_class_composition.png",
            "caption": "The split changes class composition; it does not discover a biological boundary.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "Different features, threshold values, branch orders and constraints produce many trees. Unrestricted real-valued thresholds allow infinitely many numerical descriptions, while a fixed finite dataset and bounded tree structure admit finitely many distinct training partitions."
          }
        ]
      },
      {
        "label": "Worked Split",
        "title": "Measure the goodness of a split.",
        "blocks": [
          {
            "kind": "table",
            "caption": "Spectral centroid ≤ 2,335.9602 Hz",
            "head": [
              "Node",
              "n",
              "CA",
              "AZ",
              "TX"
            ],
            "rows": [
              [
                "Parent",
                "150",
                "52",
                "58",
                "40"
              ],
              [
                "Left",
                "50",
                "31",
                "6",
                "13"
              ],
              [
                "Right",
                "100",
                "21",
                "52",
                "27"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "Parent entropy is 1.568400 bits. Child entropies are 1.29994 and 1.47342 bits. Weighted child entropy = (50/150 × 1.29994) + (100/150 × 1.47342) = 1.415596 bits. Information gain is therefore 0.152804 bits."
          },
          {
            "kind": "paragraph",
            "text": "The same split reduces Gini impurity by 0.072933. This calculation evaluates the entropy-selected split; it does not claim that a Gini stump would select the same threshold."
          },
          {
            "kind": "viz",
            "name": "impurity"
          },
          {
            "kind": "note",
            "title": "Physical interpretation",
            "text": "Spectral centroid describes the center of spectral energy. It is not a direct measurement of bird pitch, species richness or habitat condition."
          }
        ]
      },
      {
        "label": "Data Preparation",
        "title": "The same grouped comparison.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Only labeled recordings enter supervised learning. The corrected primary cohort contains 236 recordings: CA 85, AZ 79 and TX 72. Geographic decisions preserved the original source data; 38 outside-scope recordings and one unresolved case are not in the modeling cohort."
          },
          {
            "kind": "paragraph",
            "text": "The target label is the recorded state: California (CA), Arizona (AZ) or Texas (TX). The 50 acoustic measurements are the inputs used to predict that label. The original collection contained 275 recordings; geographic review retained 236 eligible recordings for this task."
          },
          {
            "kind": "paragraph",
            "text": "The split used StratifiedGroupKFold with five folds, shuffle=True and random_state=42. The first fold was reserved in advance as the test set; folds and seeds were not searched for a favorable result. This produced 184 development and 52 test recordings. Grouping keeps recordings at identical coordinates together, while stratification attempts to preserve the state proportions. Five grouped folds within the development set were then used for model selection. The final models were fitted on all 184 development recordings before scoring the 52 test recordings."
          },
          {
            "kind": "viz",
            "name": "partition"
          },
          {
            "kind": "table",
            "caption": "Fixed partition support",
            "head": [
              "Recorded state",
              "Development",
              "Held-out test"
            ],
            "rows": [
              [
                "CA",
                "65",
                "20"
              ],
              [
                "AZ",
                "66",
                "13"
              ],
              [
                "TX",
                "53",
                "19"
              ],
              [
                "Total",
                "184",
                "52"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "Training and test sets must be disjoint: no recording, audio window derived from it, or exact-coordinate group may occur in both. Overlap would leak familiar examples into evaluation and inflate apparent generalization. The fixed partition was created before model selection; transformations and model settings were learned using development data only."
          },
          {
            "kind": "paragraph",
            "text": "Recordings sharing an exact coordinate group remain together. Five development folds use the same grouping rule. This prevents exact-coordinate overlap, but does not guarantee independence from nearby sites, shared recordists or species. The modeling unit is a recording, not one of its constituent audio windows."
          },
          {
            "kind": "paragraph",
            "text": "The 50 mean acoustic predictors are complete and finite. Recording IDs, coordinates, species names and state labels are not included as predictors. All fitted transformations use training rows only; validation and test measurements do not set bin boundaries."
          },
          {
            "kind": "figure",
            "file": "sample.png",
            "caption": "Labeled sample: IDs identify records and model_state supplies the target; three of 50 predictors are shown.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "training.png",
            "caption": "Development training pool: 184 recordings. Each cross-validation model uses only its own training folds.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "test.png",
            "caption": "Held-out test sample: 52 recordings, not used to fit or select these models.",
            "collapsed": false
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Labeled sample CSV",
                "href": "/research/labeled_sample.csv"
              },
              {
                "label": "Development CSV",
                "href": "/research/development_train.csv"
              },
              {
                "label": "Held-out sample/data CSV",
                "href": "/research/heldout_test.csv"
              },
              {
                "label": "Split and representation notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/splits_and_representations.ipynb"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Trees use continuous numeric predictors. Scaling is not required for threshold splits. The preprocessing pipeline remains training-fitted, and species labels are excluded from the predictors."
          }
        ]
      },
      {
        "label": "Code",
        "title": "Decision-tree code and settings",
        "blocks": [
          {
            "kind": "links",
            "links": [
              {
                "label": "Decision Trees notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Decision_trees.ipynb"
              },
              {
                "label": "Saved configurations and rules",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/tree/main/data/processed/supervised/v1/decision_trees"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "The search compares Gini depth 3, entropy depth 5 and a predefined cost-complexity pruning grid. All use a minimum of five samples per leaf and the same validation folds. The three diagrams in Results are full-development presentation fits, not the fold-specific models used for development predictions."
          }
        ]
      },
      {
        "label": "Results",
        "title": "Decision-tree development results",
        "blocks": [
          {
            "kind": "note",
            "title": "Development evidence only",
            "text": "184 development recordings; five fixed exact-coordinate-group folds. Model configurations were selected on these folds, so these scores are selection-conditioned. The 52-recording held-out test was evaluated once, after the protocol was frozen: see the Final Test page."
          },
          {
            "kind": "paragraph",
            "text": "Accuracy is the fraction of correct state predictions. Balanced accuracy averages recall across the three states. Macro-F1 averages their F1 scores, giving each state equal weight. An out-of-fold prediction comes from a model trained without that recording or its coordinate group. The table pools these predictions across development folds; model selection instead used the mean of the five fold-level macro-F1 scores."
          },
          {
            "kind": "figure",
            "file": "Gini_depth3.svg",
            "caption": "Selected Gini tree, maximum depth 3, fitted on the full development set.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "Entropy_depth5.svg",
            "caption": "Entropy comparator, maximum depth 5, fitted on the full development set.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "Gini_pruning_0.02.svg",
            "caption": "Pruned Gini comparator, cost-complexity α = 0.02, fitted on the full development set.",
            "collapsed": false
          },
          {
            "kind": "table",
            "caption": "Pooled development out-of-fold scores",
            "head": [
              "Configuration",
              "Accuracy",
              "Macro-F1"
            ],
            "rows": [
              [
                "Gini depth 3",
                "0.489",
                "0.482"
              ],
              [
                "Entropy depth 5",
                "0.413",
                "0.401"
              ],
              [
                "Gini pruning α = 0.02",
                "0.408",
                "0.402"
              ]
            ]
          },
          {
            "kind": "viz",
            "name": "pruning"
          },
          {
            "kind": "figure",
            "file": "three_tree_oof_confusion_matrices.png",
            "caption": "Counts and per-state recall for three configurations on the same development recordings.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "pruning_tradeoff.png",
            "caption": "Pruning trades training fit against rule complexity; excessive pruning reduced validation performance.",
            "collapsed": true
          },
          {
            "kind": "paragraph",
            "text": "The Gini depth-3 configuration led the tested trees by mean-fold macro-F1. Its comparison with entropy depth 5 changes both criterion and depth, so the difference cannot be attributed to criterion alone."
          }
        ]
      },
      {
        "label": "Final Test",
        "title": "Do the rules transfer?",
        "lead": "The same three trees, scored once on the held-out recordings.",
        "blocks": [
          {
            "kind": "viz",
            "name": "scoreboardDT"
          },
          {
            "kind": "viz",
            "name": "confusionDT"
          },
          {
            "kind": "note",
            "title": "Keep the selected model fixed",
            "text": "The Gini depth-3 tree remains the selected model despite higher comparator test scores. Replacing it or tuning against these 52 recordings would turn the test into development data."
          },
          {
            "kind": "table",
            "caption": "Final held-out test: decision trees",
            "head": [
              "Configuration",
              "Correct",
              "Accuracy",
              "Macro-F1"
            ],
            "rows": [
              [
                "Prior baseline",
                "13 / 52",
                "0.250",
                "0.133"
              ],
              [
                "Gini depth 3",
                "17 / 52",
                "0.327",
                "0.326"
              ],
              [
                "Entropy depth 5",
                "23 / 52",
                "0.442",
                "0.441"
              ],
              [
                "Gini pruning α = 0.02",
                "20 / 52",
                "0.385",
                "0.372"
              ]
            ]
          },
          {
            "kind": "viz",
            "name": "finalTable"
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Final-test notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Final_holdout_evaluation.ipynb"
              },
              {
                "label": "Final predictions CSV",
                "href": "/research/final_predictions.csv"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "The selected Gini tree scored 32.7% on the final test, compared with 48.9% pooled development accuracy. The entropy comparator scored 44.2%, reversing their development ordering. This is consistent with unstable performance on a small sample; it does not identify a single cause. The test results are reported for all frozen configurations, without using them to select a replacement."
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "What the tree results show",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The selected tree correctly predicted 17 of 52 test states (32.7%), compared with 13 of 52 for the prior baseline (25.0%). Its poorer final performance than development suggests that the learned regional rules transfer weakly. The comparator reversal does not justify selecting a replacement on this test. These rules predict recording region, not biodiversity."
          },
          {
            "kind": "paragraph",
            "text": "For held-out development recording 1080405, the tree predicted TX although the recorded state was AZ. Its path used spectral centroid, biophony and MFCC 3. The reached leaf contained 14 TX recordings out of 17 training examples."
          },
          {
            "kind": "note",
            "title": "Training composition is not calibrated confidence",
            "text": "A leaf fraction of 14/17 describes the training examples reaching that leaf. It does not establish an 82.4% chance that this new recording is from Texas."
          },
          {
            "kind": "paragraph",
            "text": "Root features changed among spectral centroid, RMS and zero-crossing rate across folds. Interpretability exposes decisions, but unstable rules should not be presented as universal ecological thresholds."
          }
        ]
      }
    ]
  },
  "Generalization": {
    "stage": "Study A · robustness and representation",
    "pages": [
      {
        "label": "Feature Families",
        "title": "Which measurements carry the distinction?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The same fixed depth-3 Gini tree was compared across registered feature families. Five temporal/amplitude features reached mean-fold macro-F1 0.4628 versus 0.4517 for all 50 features. This small average advantage concealed substantial fold variation."
          },
          {
            "kind": "figure",
            "file": "feature_family_paired_changes.png",
            "caption": "Paired changes against the all-feature tree. Individual fold points are not confidence intervals.",
            "collapsed": false
          },
          {
            "kind": "note",
            "title": "An acoustic result, not a biodiversity ranking",
            "text": "A feature family that distinguishes states poorly may still be biologically informative. Gain, distance and background noise can also affect amplitude measurements. Family size and correlation limit interpretation."
          }
        ]
      },
      {
        "label": "Quality & Regularization",
        "title": "Test the assumptions behind the score.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Using the same eligible validation recordings, restricting training by the predefined short-duration/bandwidth policy changed mean macro-F1 from 0.4505 to 0.4183. One fold drove much of the decrease. This does not prove that flagged recordings are beneficial."
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression tested continuous standardized features and the same five-bin representation used for MNB. Weaker regularization worsened log loss and Brier score in every fold for both representations; classification changes were less consistent."
          },
          {
            "kind": "figure",
            "file": "regularization_tradeoff.png",
            "caption": "Classification and probability quality respond differently to regularization. Grey lines connect the same fold.",
            "collapsed": false
          }
        ]
      },
      {
        "label": "Next Tests",
        "title": "Independent locations, unfamiliar taxa.",
        "blocks": [
          {
            "kind": "note",
            "title": "Registered, not yet reported",
            "text": "Nested location-group learning subsets are saved. No fitted learning-curve results are claimed in this checkpoint."
          },
          {
            "kind": "paragraph",
            "text": "Species familiarity and species-disjoint evaluation require a support audit. A change in performance under species holdout would reveal sensitivity to a changed evaluation population, not establish taxonomy as the sole explanation."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Generalization notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Generalization_and_feature_families.ipynb"
              },
              {
                "label": "Research status and limitations",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/docs/research-status.md"
              }
            ]
          }
        ]
      },
      {
        "label": "Development Extension",
        "title": "Do broader model comparisons help?",
        "blocks": [
          {
            "kind": "note",
            "title": "Exploratory development results",
            "text": "These experiments were designed after viewing the original final test. Only the 184 development recordings enter this comparison; the original 52-recording evaluation remains unchanged. A new independent test is required for further generalization claims."
          },
          {
            "kind": "paragraph",
            "text": "Five outer exact-coordinate-group folds evaluate tuning procedures. Three inner grouped folds select settings by macro-F1. Preprocessing is fitted within training folds. Exact-coordinate grouping does not guarantee independence of nearby sites, recordists or species."
          },
          {
            "kind": "table",
            "caption": "Nested development comparison",
            "head": [
              "Model",
              "Mean outer macro-F1",
              "Fold SD",
              "Pooled accuracy",
              "Pooled macro-F1"
            ],
            "rows": [
              [
                "Random forest",
                "0.504",
                "0.056",
                "52.2%",
                "0.509"
              ],
              [
                "Decision tree",
                "0.491",
                "0.133",
                "51.6%",
                "0.510"
              ],
              [
                "Bernoulli NB",
                "0.487",
                "0.050",
                "50.0%",
                "0.490"
              ],
              [
                "Multinomial NB",
                "0.477",
                "0.069",
                "48.4%",
                "0.477"
              ],
              [
                "Logistic regression",
                "0.451",
                "0.060",
                "45.1%",
                "0.452"
              ],
              [
                "Gaussian NB",
                "0.370",
                "0.096",
                "38.6%",
                "0.379"
              ],
              [
                "Prior",
                "0.170",
                "0.005",
                "34.2%",
                "0.241"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "Exploratory nested cross-validation found modest regional discrimination. Random forest achieved the highest mean outer-fold macro-F1 (0.504), followed by decision trees (0.491) and Bernoulli Naïve Bayes (0.487). Random forest correctly classified 96 of 184 out-of-fold recordings, only one more than the tree. Tree performance varied substantially across folds. Random forest identified 18 of 53 Texas recordings (34.0%), compared with 41 of 65 California recordings (63.1%). These post-test development experiments do not establish improved independent-test performance or measure biodiversity."
          },
          {
            "kind": "note",
            "title": "How to compare the scores",
            "text": "Mean outer-fold macro-F1 is the predefined comparison metric. Pooled macro-F1 aggregates all out-of-fold predictions and can rank models differently. Fold SD describes variability, not confidence intervals or proof of superiority."
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/development_comparison.png",
            "caption": "development comparison — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Bernoulli_NB_development_confusion.png",
            "caption": "Bernoulli NB development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Decision_tree_development_confusion.png",
            "caption": "Decision tree development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Gaussian_NB_development_confusion.png",
            "caption": "Gaussian NB development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Logistic_regression_development_confusion.png",
            "caption": "Logistic regression development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Multinomial_NB_development_confusion.png",
            "caption": "Multinomial NB development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Prior_development_confusion.png",
            "caption": "Prior development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "figure",
            "file": "development_extension_v2/Random_forest_development_confusion.png",
            "caption": "Random forest development confusion — development only; 184 recordings, class order AZ, CA, TX for matrices.",
            "collapsed": true
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Development summary CSV",
                "href": "/research/development_extension_v2/development_summary.csv"
              },
              {
                "label": "Out-of-fold predictions",
                "href": "/research/development_extension_v2/nested_oof_predictions.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/development_extension_v2/protocol.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Species Controls",
        "title": "Does regional discrimination survive a species control?",
        "blocks": [
          {
            "kind": "note",
            "title": "A closer look · development recordings only",
            "text": "All regional extensions use only the original 184 development recordings. The 52 legacy-test recordings were not loaded, rescored or used to select models. These are exploratory controls after earlier research, not a new final test."
          },
          {
            "kind": "paragraph",
            "text": "Species composition is a plausible confound because a focal-bird recording contains strong information about the recorded bird. Four complementary checks probe that concern: a species-only lookup; acoustic models after species residualization; validation with both species and location held out; and a balanced AZ–CA matched subset."
          },
          {
            "kind": "table",
            "caption": "Available support constrains the experiment",
            "head": [
              "Control",
              "Species",
              "Recordings",
              "Interpretation"
            ],
            "rows": [
              [
                "Full development",
                "108",
                "184",
                "63 singleton species"
              ],
              [
                "Species shared across states",
                "28",
                "87",
                "Shared does not mean balanced"
              ],
              [
                "Exact three-state matching",
                "4",
                "12",
                "Too sparse for a stable comparison"
              ],
              [
                "Matched AZ–CA",
                "21",
                "54",
                "Exploratory grouped CV"
              ],
              [
                "Matched AZ–TX",
                "8",
                "16",
                "Support only"
              ],
              [
                "Matched CA–TX",
                "7",
                "14",
                "Support only"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "species_audit_v1/species_overlap.png",
            "caption": "Development-only species-by-state counts. Most shared species have just one or two examples per state.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "Fixed NB, logistic, Gini tree and AdaBoost configurations are evaluated with seeds 5612, 2026 and 104729. Full-cohort validation has five folds; AZ–CA matching uses three. Every fold keeps exact-coordinate groups separate. The joint split uses connected components: sharing either a species or a coordinate links recordings, preventing both forms of overlap."
          },
          {
            "kind": "figure",
            "file": "species_audit_v1/audit_comparison.png",
            "caption": "Mean pooled OOF accuracy and its range across three seeds. Ranges are sensitivity to fold assignment, not confidence intervals; the matched panel has a binary target.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "Fixed NB averages 50.7% under location grouping and 48.4% under joint species/location grouping. The species-only lookup averages 26.1% under location grouping, below the 34.2% prior. Only 275 of 552 validation appearances across seeds have a species present in training. In the joint split, all species are unseen and the lookup necessarily falls back to the training prior. This weak lookup cannot rule out species confounding."
          },
          {
            "kind": "paragraph",
            "text": "Residualization subtracts each training species mean within a fold; unknown validation species use the global training mean. This removes some species-associated information but may also remove regional signal. Singleton training species become zero residuals, and repeated zero values collapse some quantile bins in NB. The resulting lower accuracy is a sensitivity result, not a causal estimate of the amount of species confounding. Known species labels are privileged metadata unavailable to a purely acoustic deployment model."
          },
          {
            "kind": "paragraph",
            "text": "Matched AZ–CA NB averages 54.9% versus a 50% prior. Logistic, the tree and AdaBoost average 48.8%, 52.5% and 49.4%. Counts are balanced per species across the complete matched subset, though not necessarily within individual folds. These small differences and sparse examples support caution; they neither establish a strong independent state signal nor prove its absence."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Executed species audit notebook",
                "href": "/research/species_audit_v1/06_Species_confounding_audit.ipynb"
              },
              {
                "label": "Complete reproducible module",
                "href": "/research/species_audit_v1/species_audit.py"
              },
              {
                "label": "All comparison results",
                "href": "/research/species_audit_v1/comparison.csv"
              },
              {
                "label": "OOF predictions",
                "href": "/research/species_audit_v1/oof_predictions.csv"
              },
              {
                "label": "Matched support and manifests",
                "href": "/research/species_audit_v1/matched_support.csv"
              },
              {
                "label": "Development dataset",
                "href": "/research/species_audit_v1/audit_development_data.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/species_audit_v1/protocol.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Expanded Models",
        "title": "Broader searches, stricter questions",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The same model families are tested in expanded forms. NB searches 3/5/8 quantile bins and smoothing 0.1/1/10 across three feature families (27 candidates). Logistic searches C = 0.01/0.1/1/10 across the same families (12 candidates). Trees search depth 1/3/5 and leaf size 3/5/10 (nine candidates). AdaBoost searches depth-1 stumps or depth-2 trees, 25/100 rounds, and learning rate 0.05/0.2/1 (12 candidates). The original Part 4 stump model remains unchanged."
          },
          {
            "kind": "paragraph",
            "text": "Feature families are all 50 measurements, 24 without MFCCs, or five temporal measurements. Five outer grouped folds evaluate the complete selection process. Within each outer training set, three grouped inner folds choose settings by mean macro-F1. Imputation, scaling and quantile boundaries are fitted inside those inner folds. Both outer and inner splits use seed 5612. The second scheme holds out joint species/location components, not just locations."
          },
          {
            "kind": "figure",
            "file": "expanded_models_v1/nested_comparison.png",
            "caption": "Nested outer-fold accuracy under two separation rules. All models use the same 184 development recordings; the original legacy test is untouched.",
            "collapsed": false
          },
          {
            "kind": "table",
            "caption": "Expanded nested development results",
            "head": [
              "Split",
              "Model",
              "Pooled accuracy",
              "Mean fold macro-F1",
              "Fold SD"
            ],
            "rows": [
              [
                "Location grouped",
                "AdaBoost",
                "45.7%",
                "0.437",
                "0.069"
              ],
              [
                "Location grouped",
                "Decision tree",
                "51.1%",
                "0.496",
                "0.135"
              ],
              [
                "Location grouped",
                "Logistic",
                "46.7%",
                "0.458",
                "0.063"
              ],
              [
                "Location grouped",
                "Multinomial NB",
                "48.4%",
                "0.461",
                "0.042"
              ],
              [
                "Location grouped",
                "Prior",
                "34.2%",
                "0.170",
                "0.005"
              ],
              [
                "Unseen species + locations",
                "AdaBoost",
                "44.0%",
                "0.411",
                "0.131"
              ],
              [
                "Unseen species + locations",
                "Decision tree",
                "38.0%",
                "0.344",
                "0.067"
              ],
              [
                "Unseen species + locations",
                "Logistic",
                "42.4%",
                "0.408",
                "0.061"
              ],
              [
                "Unseen species + locations",
                "Multinomial NB",
                "45.1%",
                "0.409",
                "0.071"
              ],
              [
                "Unseen species + locations",
                "Prior",
                "31.0%",
                "0.157",
                "0.011"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "The tree is strongest under location grouping (94/184), but its joint-held-out score falls to 70/184. NB reaches 83/184 under joint grouping versus 57/184 for the prior. The model ordering changes with the validation question. Larger parameter searches therefore do not establish a single best ecological model, and none is promoted to a new final-test winner."
          },
          {
            "kind": "paragraph",
            "text": "NB chooses the 24-feature non-MFCC representation in three of five outer folds under each scheme. Other folds select temporal features or all 50 features. Logistic also changes families across folds. This suggests redundancy and selection instability, not proof that MFCCs are intrinsically harmful. Outer-fold SD describes fold variability; it is not a confidence interval. Prior exploration of this cohort still limits prospective interpretation."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Executed expanded-model notebook",
                "href": "/research/expanded_models_v1/07_Expanded_grouped_models.ipynb"
              },
              {
                "label": "Complete search module",
                "href": "/research/expanded_models_v1/expanded_models.py"
              },
              {
                "label": "Selected settings by outer fold",
                "href": "/research/expanded_models_v1/selected_settings.csv"
              },
              {
                "label": "All inner candidate scores",
                "href": "/research/expanded_models_v1/inner_search_scores.csv"
              },
              {
                "label": "Outer predictions",
                "href": "/research/expanded_models_v1/oof_predictions.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/expanded_models_v1/protocol.json"
              }
            ]
          }
        ]
      }
    ]
  },
  "Biodiversity": {
    "stage": "Study B · annotated richness pilot · BirdNET validation unresolved",
    "pages": [
      {
        "label": "Biological Reference",
        "title": "What was audibly present?",
        "lead": "An annotated species set is a more direct biological reference than a state label.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The Sapsucker Woods collection contains 285 hour-long New York soundscapes with expert time–frequency annotations. Its 53,503 boxes include 2,743 unidentified-call boxes; the lookup contains 81 named species and one unknown category."
          },
          {
            "kind": "table",
            "caption": "One-minute biological reference",
            "head": [
              "Measure",
              "Support"
            ],
            "rows": [
              [
                "Recording files",
                "285"
              ],
              [
                "Provisional UTC sampling sessions",
                "21"
              ],
              [
                "One-minute intervals",
                "17,100"
              ],
              [
                "Intervals with zero named species annotated",
                "8,255"
              ],
              [
                "Intervals without positive-duration annotations",
                "7,970"
              ]
            ]
          },
          {
            "kind": "note",
            "title": "No annotation is not confirmed absence",
            "text": "Count distinct named species with positive time overlap. Track unknown calls separately; never count “unknown” as one species. Source selection and annotation limitations prevent treating this as total site biodiversity."
          },
          {
            "kind": "paragraph",
            "text": "Nine zero-duration boxes remain in the audit and flag affected intervals. They do not contribute to primary overlap counts. UTC dates are provisional temporal groups, not independent recorder locations."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Source dataset and annotation protocol",
                "href": "https://zenodo.org/records/7079380"
              }
            ]
          }
        ]
      },
      {
        "label": "Pilot & Detector",
        "title": "Establish the measurement before the claim.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Seven recordings were selected using metadata and a fixed seed, one per sampled month, without using species outcomes. Their sessions are development-reserved. All seven files passed ZIP CRC verification and are exactly one hour of 32 kHz mono audio."
          },
          {
            "kind": "paragraph",
            "text": "BirdNET-Analyzer 2.4.0 uses the V2.4 FP32 acoustic model in an isolated environment. The first fixed pilot recording was analyzed without location/date filtering or an annotation-derived species list, using nonoverlapping three-second windows."
          },
          {
            "kind": "note",
            "title": "10,655 candidate rows are not bird counts",
            "text": "An output floor of 0.01 retains candidates for later scoring. Candidate labels, taxonomy and biological errors still require validation. No detector-derived richness result is reported here."
          },
          {
            "kind": "paragraph",
            "text": "Model and label hashes, run settings and source-audio fingerprints are saved. Potential overlap with pretrained-model development data remains unresolved; this is not yet established as independent external validation."
          }
        ]
      },
      {
        "label": "Research Bridge",
        "title": "From signals to biological evidence.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Study A asks whether acoustic features distinguish regional recording groups. Study B asks whether the same measurements relate to annotated audible species composition and richness. The datasets remain separate; New York results cannot establish CA/AZ/TX biodiversity differences."
          },
          {
            "kind": "paragraph",
            "text": "Planned paired signal experiments examine bandwidth and background-noise sensitivity. Evaluate species precision/recall alongside richness error: predicting two incorrect species can still produce the correct count of two."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Annotated soundscape notebook",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/annotated_soundscapes_biodiversity.ipynb"
              },
              {
                "label": "Pilot and reference artifacts",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/tree/main/data/processed/biodiversity"
              }
            ]
          }
        ]
      },
      {
        "label": "Richness Pilot",
        "title": "From acoustic indices to an annotated biological target",
        "blocks": [
          {
            "kind": "note",
            "title": "Study B · new biological-reference result",
            "text": "Seven previously selected development-reserved sessions provide 420 one-minute intervals. This is an exploratory, single-site pilot, not 420 independent sites or a new external test. It remains separate from the CA/AZ/TX focal-recording study."
          },
          {
            "kind": "paragraph",
            "text": "The target is annotated_named_richness: distinct named species with positive-duration annotation overlap in each minute. Unknown calls are flagged but not counted as named species. Target values range from zero to seven; 243 intervals contain zero named annotations and 25 contain unknown annotations. An unannotated or unidentified bird can still be present."
          },
          {
            "kind": "paragraph",
            "text": "Features are computed directly from the existing 32 kHz mono recordings: ACI, ADI, NDSI and bioacoustic index. Fixed 60-second windows use a Hann spectrogram with 1024 samples and 512 overlap, without detrending or per-window amplitude normalization. ACI/ADI/BI use amplitude spectra; NDSI uses power. ADI covers 0–10 kHz, NDSI compares 1–2 against 2–8 kHz, and BI covers 2–8 kHz. These band names are conventional proxies, not verified sound-source labels."
          },
          {
            "kind": "paragraph",
            "text": "Leave-one-session-out validation trains on six complete sessions and evaluates the seventh. All minutes from a recording stay together; there is one file per selected session. Each fold fits median imputation and standardization on training data only. The fixed comparison uses LinearRegression, PoissonRegressor with alpha = 1, and a training-mean predictor. No BirdNET scores or annotation-derived quantities enter as predictors."
          },
          {
            "kind": "table",
            "caption": "Pooled out-of-session pilot predictions, n=420",
            "head": [
              "Model",
              "RMSE species/min",
              "MAE species/min",
              "Pooled R²",
              "Negative predictions"
            ],
            "rows": [
              [
                "Linear",
                "1.186",
                "0.792",
                "0.309",
                "53"
              ],
              [
                "Poisson alpha=1",
                "1.405",
                "0.977",
                "0.029",
                "0"
              ],
              [
                "Training mean",
                "1.605",
                "1.138",
                "-0.266",
                "0"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "richness_pilot_v1/richness_predictions.png",
            "caption": "Every prediction comes from a model trained on the other six sessions. Colors show the held-out session; the diagonal marks perfect prediction.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "richness_pilot_v1/session_errors.png",
            "caption": "Errors vary substantially across sessions. The June session is particularly difficult; this does not identify season as the cause.",
            "collapsed": false
          },
          {
            "kind": "note",
            "title": "The pooled score is not the whole answer",
            "text": "Linear regression has pooled R² 0.309 but negative within-session R² for all seven held-out sessions. It improves on the training-mean baseline in four of seven sessions by RMSE and produces 53 negative counts. Within-session R² compares predictions with that session’s observed mean; this is a diagnostic reference, not a deployable baseline learned from training. Positive pooled performance can coexist with poor prediction of fluctuations within each session. It is not ready for operational richness estimation."
          },
          {
            "kind": "paragraph",
            "text": "Mean annotated richness ranges from 0.05 in the selected May session to 3.8 in June. These are selected sessions, not estimates of monthly biodiversity. With one site and one selected file per month, time of day, month, weather, sound conditions and session are not separable. No causal explanation of June errors is established."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Executed richness notebook",
                "href": "/research/richness_pilot_v1/08_Annotated_richness_pilot.ipynb"
              },
              {
                "label": "Complete audio-feature and modeling code",
                "href": "/research/richness_pilot_v1/richness_pilot.py"
              },
              {
                "label": "420 intervals with indices and reference",
                "href": "/research/richness_pilot_v1/interval_features_and_reference.csv"
              },
              {
                "label": "Session-level scores",
                "href": "/research/richness_pilot_v1/session_scores.csv"
              },
              {
                "label": "OOF predictions",
                "href": "/research/richness_pilot_v1/oof_predictions.csv"
              },
              {
                "label": "Audio hashes, not audio downloads",
                "href": "/research/richness_pilot_v1/audio_provenance.csv"
              },
              {
                "label": "Protocol and band definitions",
                "href": "/research/richness_pilot_v1/protocol.json"
              }
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Sapsucker Woods source and attribution",
                "href": "https://doi.org/10.5281/zenodo.7079380"
              },
              {
                "label": "scikit-maad acoustic-index reference",
                "href": "https://scikit-maad.github.io/maad.features.html"
              }
            ]
          }
        ]
      },
      {
        "label": "Richness Sensitivity",
        "title": "Does tuning improve the biological relationship?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A transparent nested follow-up asks whether a single index works better than all four and whether Poisson regularization helps. Each of seven outer folds holds out a complete session. Six inner leave-one-session-out folds choose the index set by mean MAE. Linear regression compares the four individual indices with all four together. Poisson compares those five sets at alpha = 0.01, 0.1, 1 and 10. This is an exploratory reanalysis after the fixed pilot, not fresh confirmation."
          },
          {
            "kind": "figure",
            "file": "richness_nested_v1/richness_model_comparison.png",
            "caption": "All fixed and nested pilot approaches are retained. RMSE and MAE can rank predictions differently in a zero-heavy count target.",
            "collapsed": false
          },
          {
            "kind": "table",
            "caption": "Nested sensitivity and two baselines",
            "head": [
              "Model",
              "RMSE",
              "MAE",
              "R²",
              "Negative counts"
            ],
            "rows": [
              [
                "Constant zero",
                "1.679",
                "0.886",
                "-0.386",
                "0"
              ],
              [
                "Nested Poisson",
                "1.395",
                "0.926",
                "0.044",
                "0"
              ],
              [
                "Nested linear",
                "1.527",
                "0.947",
                "-0.147",
                "76"
              ],
              [
                "Training mean",
                "1.605",
                "1.138",
                "-0.266",
                "0"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "Nested linear regression worsens to RMSE 1.527 and produces 76 negative predictions. Nested Poisson remains nonnegative and reaches RMSE 1.395, but its MAE of 0.926 is worse than simply predicting zero (0.886). The zero baseline exploits the many zero-annotation minutes and fails to estimate richer intervals. Its RMSE is 1.679. A model must be judged on both the target distribution and the errors that matter biologically."
          },
          {
            "kind": "paragraph",
            "text": "Bioacoustic index alone is selected in six of seven Poisson outer fits; the other uses all four indices. This recurring selection is exploratory evidence of usefulness, not independent proof of a stable biodiversity indicator. The fixed four-index linear model retains the lowest observed pooled RMSE, but its negative counts and uniformly negative within-session R² prevent a strong reliability claim. More tuning is not a substitute for more independent sessions."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Nested sensitivity module",
                "href": "/research/richness_nested_v1/richness_nested.py"
              },
              {
                "label": "Selected index sets and penalties",
                "href": "/research/richness_nested_v1/selected_settings.csv"
              },
              {
                "label": "All inner search results",
                "href": "/research/richness_nested_v1/inner_scores.csv"
              },
              {
                "label": "All model comparisons",
                "href": "/research/richness_nested_v1/all_pilot_comparisons.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/richness_nested_v1/protocol.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Bird Benchmark",
        "title": "From bird presence to species counts",
        "lead": "A separate bird-only test of what acoustic models can support.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Bird monitoring begins with two distinct questions: is a bird audible, and how many named species can be heard? A model may answer the first well while still struggling with the second. We test these questions on annotated forest recordings rather than treating recording state as a biological label."
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression reaches 83.4% accuracy, 87.7% precision and 80.9% recall for annotated bird presence. AdaBoost reaches 87.0% accuracy, 87.8% precision and 88.3% recall. The training-majority baseline reaches 54.4%; the provided segmentation flag reaches 85.3%."
          },
          {
            "kind": "paragraph",
            "text": "The exploratory feature follow-up uses the same outer site folds. Feature-focused AdaBoost reaches 85.1% accuracy, 83.8% precision and 90.0% recall. Nonlinear logistic reaches 81.9% accuracy, 83.2% precision and 83.5% recall. Eight nonlinear logistic settings learn a curved feature representation inside training folds. Twelve AdaBoost settings compare spectral, segment and combined feature groups. This follow-up was designed after examining the first results, so it is not a new independent confirmation."
          },
          {
            "kind": "viz",
            "name": "birdPresence"
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/bird_benchmark.png",
            "caption": "All 645 clips are included. Classification measures annotated bird presence; regression measures annotated species counts. The dashed 90% line is a reference, not a selection rule."
          },
          {
            "kind": "paragraph",
            "text": "Ridge predicts annotated species counts with RMSE 0.878, MAE 0.680 and R² 0.440; Poisson has RMSE 0.948, MAE 0.765 and R² 0.348. The training-mean RMSE is 1.178. Ridge produces 6 negative count predictions; Poisson stays nonnegative."
          },
          {
            "kind": "heading",
            "text": "What did the models learn from?"
          },
          {
            "kind": "paragraph",
            "text": "The H. J. Andrews forest benchmark supplies 645 ten-second recordings represented by 259 acoustic and segmentation features, with 19 bird-species labels. We combine those labels into bird presence and sum them for annotated richness. There are 351 positive clips and 294 with no named bird annotation. Location and all species labels are excluded from the predictors."
          },
          {
            "kind": "paragraph",
            "text": "Five outer folds hold out whole location groups. Three inner folds choose regularization, class weighting, AdaBoost depth and learning rate, and the decision threshold. Eight logistic and six AdaBoost configurations are compared; Ridge searches six penalties and Poisson four. Every clip receives a prediction from a model that did not train on its location."
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/site_transfer.png",
            "caption": "Accuracy at each held-out location. These locations share a single forest benchmark, so this is not a test across continents or habitat types."
          },
          {
            "kind": "note",
            "title": "Where the evidence stops",
            "text": "This is a bird-presence benchmark, not a replacement score for the California–Arizona–Texas classifier. The features were supplied by the benchmark: upstream segmentation and codebook fitting were not rebuilt inside our folds. The result therefore evaluates downstream models on provided representations, not a fully independent end-to-end audio system. Absence of an annotation is not proof that a bird is ecologically absent."
          },
          {
            "kind": "paragraph",
            "text": "The original paper describes 13 sites, while the downloaded feature table contains 12 distinct location codes. We use and report those 12 groups. The mirror also contains an outdated text description; our sample and label counts come from the actual file. Site-bootstrap intervals resample saved predictions and do not refit models; they describe sensitivity to these sites."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Presence scores",
                "href": "/research/hja_birds_v1/presence_summary.csv"
              },
              {
                "label": "Richness scores",
                "href": "/research/hja_birds_v1/richness_summary.csv"
              },
              {
                "label": "Presence predictions",
                "href": "/research/hja_birds_v1/presence_predictions.csv"
              },
              {
                "label": "Richness predictions",
                "href": "/research/hja_birds_v1/richness_predictions.csv"
              },
              {
                "label": "Settings and thresholds",
                "href": "/research/hja_birds_v1/selected_settings.csv"
              },
              {
                "label": "Site sensitivity",
                "href": "/research/hja_birds_v1/site_bootstrap.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/hja_birds_v1/protocol.json"
              },
              {
                "label": "Complete source",
                "href": "/research/hja_birds_v1/bird_presence.py"
              },
              {
                "label": "Dataset paper",
                "href": "https://malea.winkler.site/Publications/mlsp2013ma.pdf"
              },
              {
                "label": "Mulan source",
                "href": "https://mulan.sourceforge.net/datasets-mlc.html"
              },
              {
                "label": "Feature follow-up scores",
                "href": "/research/hja_features_v1/summary.csv"
              },
              {
                "label": "Feature follow-up predictions",
                "href": "/research/hja_features_v1/presence_predictions.csv"
              },
              {
                "label": "Feature follow-up source",
                "href": "/research/hja_features_v1/bird_feature_search.py"
              },
              {
                "label": "Executed bird notebook",
                "href": "/research/hja_birds_v1/11_Bird_presence_and_richness.ipynb"
              }
            ]
          }
        ]
      }
    ]
  },
  "Conclusions": {
    "stage": "Synthesis · evidence before inference",
    "pages": [
      {
        "label": "Findings",
        "title": "Distinguishing sound is the starting point.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Geographic review corrected the foundation of the supervised analysis. Grouped development evaluation reveals some regional acoustic discrimination, substantial variation across locations, and a separation between classification accuracy and probability quality."
          },
          {
            "kind": "note",
            "title": "The central distinction",
            "text": "A successful state prediction is not a measurement of species richness, habitat quality or conservation value. The annotated-soundscape pilot introduces a biological reference for testing that next step."
          },
          {
            "kind": "paragraph",
            "text": "The goal is to support ecological interpretation with reproducible evidence. Acoustic models complement field knowledge and conservation practice; they do not replace them."
          }
        ]
      },
      {
        "label": "Limitations & Next Steps",
        "title": "Limitations and next steps",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Species composition, sampling design and recording conditions remain potential explanations for regional differences. Exact-coordinate grouping addresses one dependence mechanism. Development scores are selection-conditioned; the single held-out evaluation (52 recordings) is a small sample."
          },
          {
            "kind": "paragraph",
            "text": "Next steps are to align detector labels with the biological reference, evaluate the biodiversity pilot and complete the planned robustness analyses. The regional holdout has already been evaluated; further model revisions require a new independent test. Biological interpretation also requires investigation of possible overlap between the reference recordings and pretrained-model development data."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Current research status",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/docs/research-status.md"
              }
            ]
          }
        ]
      },
      {
        "label": "Research Answers",
        "title": "Ten questions, answered to the strength of the evidence",
        "blocks": [
          {
            "kind": "heading",
            "text": "01 · How does the acoustic character of recordings differ across California, Arizona, and Texas?"
          },
          {
            "kind": "note",
            "title": "Descriptive regional differences, limited causal interpretation",
            "text": "Development median spectral centroid is 3469 Hz in Arizona, 2306 Hz in California and 2985 Hz in Texas. Median ACI is much closer: 434.0, 433.4 and 426.0, respectively. Different descriptors therefore do not tell the same regional story. These are distributions of acquired focal recordings, not representative soundscape averages for entire states."
          },
          {
            "kind": "paragraph",
            "text": "Species, recorder, habitat and acquisition choices remain entangled with region. The 184 development recordings supply these summaries; earlier EDA used historical cohorts. New independent sites, balanced species and recorded conditions are needed to separate geographic from sampling mechanisms."
          },
          {
            "kind": "heading",
            "text": "02 · How much acoustic variation occurs among recordings of different bird species?"
          },
          {
            "kind": "note",
            "title": "Species association is supported; its size is sample-dependent",
            "text": "Historical PCA analysis of 172 recordings from 56 species reported a state-adjusted species partial R² of 0.477 across nine retained components. That is a historical multivariate association, not classifier accuracy. In the new development-only subset, 45 species have repeated observations (121 recordings); descriptive between-species fractions are 0.479 for ACI and 0.641 for ADI. These unadjusted variance fractions are inflated by sparse groups and are not independent causal effect estimates."
          },
          {
            "kind": "paragraph",
            "text": "Of 108 development species, 63 are singletons. Species-level variance and new-species identification cannot be estimated reliably for those species. The new species-held-out validation addresses transfer of regional discrimination, not accurate identification of unseen species."
          },
          {
            "kind": "heading",
            "text": "03 · Which acoustic characteristics tend to vary together?"
          },
          {
            "kind": "note",
            "title": "Strong redundancy is directly observed",
            "text": "Development Spearman correlation is 0.952 between mean zero-crossing rate and spectral centroid, 0.926 between spectral centroid and rolloff, and 0.987 between the two NDSI-related summaries. The original Part 4 linear model reconstructs spectral centroid with legacy-test R² 0.934. This strong reconstruction is consistent with shared frequency information, not an independent biological relationship."
          },
          {
            "kind": "paragraph",
            "text": "Correlation does not identify which measurement is biologically meaningful. All feature-family choices in the expanded model search occur inside inner training folds. Their instability across outer folds argues against declaring a single universally best acoustic feature set."
          },
          {
            "kind": "heading",
            "text": "04 · How do duration, recording quality, season, and time of day differ across regions?"
          },
          {
            "kind": "note",
            "title": "Sampling conditions differ and are incompletely observed",
            "text": "Development median duration is 31.8 seconds in AZ, 24.4 in CA and 18.5 in TX. Quality A/B counts are AZ 14/52, CA 23/42 and TX 16/37. Spring contributes AZ 22/66, CA 24/65 and TX 25/53 recordings. Median reported hour is 9.5, 10 and 10, with five missing hours overall. These descriptions reveal unequal recording conditions and seasonal coverage."
          },
          {
            "kind": "paragraph",
            "text": "Reported local clock times are not a common solar-time measure. Season and time are not randomized, and the data do not support attributing model errors to one condition independently. In Study B, one selected session per month also entangles month, time of day and session."
          },
          {
            "kind": "heading",
            "text": "05 · How evenly are species represented within the acquired acoustic sample?"
          },
          {
            "kind": "note",
            "title": "Strongly uneven; overlap limits controlled comparisons",
            "text": "There are 108 species among 184 development recordings, including 63 singleton species. Only 28 species occur in multiple states, covering 87 recordings. Texas has 53 recordings and 53 species in development. Only four species occur in all three states, so equal-count three-state matching would yield just 12 recordings. These are sampling counts, not ecological species-richness comparisons among states."
          },
          {
            "kind": "paragraph",
            "text": "The defensible matched analysis is limited to AZ–CA: 54 recordings, 21 shared species and equal counts per species per state. AZ–TX and CA–TX yield only 16 and 14 matched recordings; their support is reported without fitting unstable comparative CV experiments."
          },
          {
            "kind": "heading",
            "text": "06 · How does the geographic distribution of recordings shape the patterns visible in the data?"
          },
          {
            "kind": "note",
            "title": "The unit of separation materially changes the result",
            "text": "The development cohort occupies 136 exact-coordinate groups. Linking any recordings sharing either a species or a coordinate produces 79 connected components; the largest contains 32 recordings. Holding out these components prevents both species and exact-location overlap. The expanded tree achieves 51.1% location-grouped OOF accuracy but 38.0% under this stricter split. These are different validation conditions, not a paired causal effect of species."
          },
          {
            "kind": "paragraph",
            "text": "Exact coordinates do not guarantee separation from nearby sites or shared recordists. Species composition can also correlate with unmeasured habitat and recording conditions even when species names do not cross folds. No claim of geographic representativeness follows from grouped CV alone."
          },
          {
            "kind": "heading",
            "text": "07 · How consistently do acoustic characteristics distinguish different groups of recordings?"
          },
          {
            "kind": "note",
            "title": "Modest discrimination, sensitive to task and validation design",
            "text": "Fixed-model repeated grouped CV gives NB mean OOF accuracy 50.7%, ranging 49.5–51.6% across three seeds. Its species-and-location-held-out mean is 48.4%, ranging 43.5–51.6%. In the separate expanded nested search, NB scores 45.1% on species-and-location-held-out folds versus a 31.0% prior baseline. These protocols answer different questions; repeated fixed settings and nested tuning should not be merged into one ranking."
          },
          {
            "kind": "paragraph",
            "text": "The historical 52-row test remains unchanged: three-state NB 27/52, selected tree 17/52, Part 4 AdaBoost 21/52. It was previously inspected and is not fresh confirmation of the extensions. Seed ranges and fold SDs are sensitivity summaries, not confidence intervals."
          },
          {
            "kind": "heading",
            "text": "08 · Can patterns among many acoustic measurements reveal meaningful ecological or geographic structure?"
          },
          {
            "kind": "note",
            "title": "Acoustic structure exists; ecological meaning needs independent evidence",
            "text": "Historical K-means and hierarchical analyses found two-cluster solutions with silhouettes 0.1402 and 0.1840; these suggest weak separation rather than sharply distinct communities. The historical density-based methods did not find a multi-cluster solution meeting the saved coverage criterion. Species association in PCA and new grouped prediction show structure in acoustic measurements, but a cluster is not automatically an ecological community."
          },
          {
            "kind": "paragraph",
            "text": "Expanded NB and logistic searches compare all 50 features, 24 non-MFCC features and five temporal features. Selected families differ across folds. Thus a simpler representation can be useful, but we do not infer a universal ecological axis or choose a favorable representation using test scores."
          },
          {
            "kind": "heading",
            "text": "09 · How reliably can acoustic information distinguish species or other meaningful groups across regions?"
          },
          {
            "kind": "note",
            "title": "Some regional transfer; species identification remains untested",
            "text": "On the balanced AZ–CA species-matched subset, fixed NB averages 54.9% accuracy against 50% for the prior; logistic averages 48.8%, the tree 52.5% and AdaBoost 49.4%. Holding species composition more nearly constant leaves only modest separation in this small contrast. In the broader cohort, some discrimination survives holding out species and locations together. This does not support the simple conclusion that all regional performance is memorized species identity."
          },
          {
            "kind": "paragraph",
            "text": "The species-only lookup is weak because many species are unseen or sparsely represented; on matched folds it can be systematically misleading when the held-out row belongs to the other state. Its failure does not rule out species confounding. Species identification itself would require a separate adequately replicated target and evaluation design."
          },
          {
            "kind": "heading",
            "text": "10 · When does acoustic information provide useful evidence of biodiversity—and when does that evidence become uncertain?"
          },
          {
            "kind": "note",
            "title": "Biological evidence at coarse scales, unreliable minute-level estimates",
            "text": "Study B now supplies a direct biological reference: 420 one-minute intervals from seven development-reserved Sapsucker Woods sessions. A fixed four-index linear model achieves pooled out-of-session RMSE 1.186 species/minute and R² 0.309, versus RMSE 1.605 for the training-mean baseline. Yet all seven within-session R² values are negative, and 53 predictions are negative counts. It captures some broad differences while failing to estimate minute-to-minute richness dependably."
          },
          {
            "kind": "paragraph",
            "text": "There are 243 intervals with zero named species and 25 with unknown annotations. Zero named annotations do not prove absence. Nested index selection worsens linear performance (RMSE 1.527; R² −0.147); nested Poisson remains nonnegative but weak (RMSE 1.395; R² 0.044). Seven sessions at one site cannot establish cross-habitat reliability. New independently reserved sessions and sites are necessary before operational biodiversity estimation."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "All ten answers as editable data",
                "href": "/research/species_audit_v1/research_question_answers.csv"
              },
              {
                "label": "Regional medians",
                "href": "/research/species_audit_v1/regional_feature_medians.csv"
              },
              {
                "label": "Species variance descriptors",
                "href": "/research/species_audit_v1/descriptive_species_variance.csv"
              },
              {
                "label": "Correlations",
                "href": "/research/species_audit_v1/feature_correlations.csv"
              },
              {
                "label": "Duration and time summaries",
                "href": "/research/species_audit_v1/metadata_by_state.csv"
              },
              {
                "label": "Quality counts",
                "href": "/research/species_audit_v1/quality_by_state.csv"
              },
              {
                "label": "Season counts",
                "href": "/research/species_audit_v1/season_by_state.csv"
              }
            ]
          }
        ]
      },
      {
        "label": "Bird Evidence",
        "title": "Two additional questions about birds",
        "blocks": [
          {
            "kind": "heading",
            "text": "Can acoustic features detect annotated bird presence at held-out forest locations?"
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression reaches 83.4% accuracy, 87.7% precision and 80.9% recall for annotated bird presence. AdaBoost reaches 87.0% accuracy, 87.8% precision and 88.3% recall. The training-majority baseline reaches 54.4%; the provided segmentation flag reaches 85.3%."
          },
          {
            "kind": "heading",
            "text": "Can regression estimate the number of annotated bird species in a short clip?"
          },
          {
            "kind": "paragraph",
            "text": "Ridge predicts annotated species counts with RMSE 0.878, MAE 0.680 and R² 0.440; Poisson has RMSE 0.948, MAE 0.765 and R² 0.348. The training-mean RMSE is 1.178. Ridge produces 6 negative count predictions; Poisson stays nonnegative."
          },
          {
            "kind": "note",
            "title": "Keep the claims separate",
            "text": "Bird presence, audible species counts and geographic origin are different targets. Success on one does not validate the others. This supplied-feature benchmark expands the bird evidence while retaining all earlier regional and richness limitations."
          }
        ]
      }
    ]
  },
  "Sources": {
    "stage": "Open field record · provenance and reproducibility",
    "pages": [
      {
        "label": "Code & Data",
        "title": "Code, data and provenance",
        "blocks": [
          {
            "kind": "links",
            "links": [
              {
                "label": "Geographic and eligibility audit",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Supervised_data_audit.ipynb"
              },
              {
                "label": "Splits and representations",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/splits_and_representations.ipynb"
              },
              {
                "label": "Naïve Bayes",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Naive_Bayes.ipynb"
              },
              {
                "label": "Decision Trees",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Decision_trees.ipynb"
              },
              {
                "label": "Generalization",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Generalization_and_feature_families.ipynb"
              },
              {
                "label": "Biodiversity pilot",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/annotated_soundscapes_biodiversity.ipynb"
              },
              {
                "label": "Final held-out evaluation",
                "href": "https://github.com/SMukherjee07/From-Soundscapes-to-Biodiversity/blob/main/research/notebooks/Final_holdout_evaluation.ipynb"
              },
              {
                "label": "Chart data (built by scripts/build_viz_data.py)",
                "href": "/research/viz-data.json"
              },
              {
                "label": "Website asset provenance",
                "href": "/research/provenance.json"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Figures and sample CSVs are copied from the saved research artifacts. The provenance manifest records source paths and SHA-256 fingerprints. Research downloads and model weights are not bundled with the website."
          }
        ]
      },
      {
        "label": "Assignment Map",
        "title": "Where each requirement lives.",
        "blocks": [
          {
            "kind": "table",
            "caption": "Module 3 · Part 3 checklist",
            "head": [
              "Requirement",
              "Where on this site",
              "Evidence"
            ],
            "rows": [
              [
                "Introduction ≥ 4 paragraphs, 2 images",
                "Introduction",
                "Six field-note paragraphs · hero photo + spectrogram"
              ],
              [
                "NB overview incl. Bernoulli and smoothing",
                "Naive Bayes › Overview",
                "Smoothing lab · Bernoulli/Gaussian comparison"
              ],
              [
                "Sample, training and test data (image + link)",
                "Naive Bayes › Data Preparation",
                "sample / training / test images · 3 CSVs"
              ],
              [
                "Cleaned (encoded) data image",
                "Naive Bayes › Data Preparation",
                "encoded_training.png"
              ],
              [
                "Disjoint split explained",
                "Data Preparation (both tabs)",
                "Partition chart · location-group folds"
              ],
              [
                "NB code link",
                "Naive Bayes › Code",
                "Naive_Bayes.ipynb · representations.py"
              ],
              [
                "NB results: confusion matrix + accuracy",
                "Naive Bayes › Results and Final Test",
                "Confusion explorer · final table"
              ],
              [
                "DT overview: Gini, entropy, information gain, worked example, ≥ 2 images",
                "Decision Trees › Overview and Worked Split",
                "Impurity lab · annotated stump"
              ],
              [
                "Why infinitely many trees",
                "Decision Trees › Overview",
                "Feature and threshold choices, depth and stopping rules"
              ],
              [
                "≥ 3 trees",
                "Decision Trees › Results",
                "Three visible diagrams: Gini depth 3, entropy depth 5 and pruned Gini"
              ],
              [
                "DT results: confusion matrix + accuracy",
                "Decision Trees › Results and Final Test",
                "Confusion explorer · pruning curve · final table"
              ],
              [
                "What was learned about the topic",
                "Conclusions on each tab",
                "Regional prediction findings, errors and ecological limitations"
              ]
            ]
          }
        ]
      },
      {
        "label": "Credits & Scope",
        "title": "Acknowledge the observations.",
        "blocks": [
          {
            "kind": "links",
            "links": [
              {
                "label": "Xeno-canto recording archive",
                "href": "https://xeno-canto.org/"
              },
              {
                "label": "Sapsucker Woods — Kahl, Charif and Klinck",
                "href": "https://doi.org/10.5281/zenodo.7079380"
              },
              {
                "label": "BirdNET: avian diversity monitoring",
                "href": "https://doi.org/10.1016/j.ecoinf.2021.101236"
              },
              {
                "label": "Expedition recording credits",
                "href": "/audio/expedition/CREDITS.md"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Expedition recordings retain their individual source licenses and attribution. Scenery and animated habitat elements are illustrative. The expedition is an educational experience, not a live ecological survey."
          }
        ]
      }
    ]
  },
  "Regression": {
    "stage": "REGRESSION · FROM MEASUREMENTS TO MEANING",
    "pages": [
      {
        "label": "Overview",
        "title": "What can one measurement tell us about another?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A recording holds several kinds of information at once. Some describe the sound itself: how quickly the waveform changes, how its loudness varies, or where its energy lies across frequencies. Others concern the world around the microphone. Before asking sound to describe a bird community, it helps to understand which of its measurements repeat the same information—and which answer a different question."
          },
          {
            "kind": "paragraph",
            "text": "Linear regression describes a relationship with a weighted sum. Each input contributes to a predicted number, and the model chooses those contributions to make its errors as small as possible. Our first target is spectral centroid, measured in hertz. It is the balance point of a sound’s frequency distribution: a recording with more high-frequency energy generally has a higher centroid."
          },
          {
            "kind": "figure",
            "file": "narrative/spectral_centroid_story.png",
            "caption": "Illustration, not recorded study data. The dashed line marks the energy-weighted center of each spectrum. Spectral centroid describes sound; it does not count species.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "We ask whether five measurements of the waveform can reconstruct that balance point. These describe changes in amplitude, temporal entropy—a measure of how evenly energy is distributed through time—and zero-crossing rate, the fraction of samples where the waveform changes sign. Other frequency measurements are excluded from the inputs. A successful prediction would reveal shared acoustic information, rather than a direct measure of biodiversity."
          },
          {
            "kind": "figure",
            "file": "part4_v1/linear_explained.png",
            "caption": "Illustration, not study data: linear regression chooses an intercept and coefficients to minimize squared residuals.",
            "collapsed": false
          },
          {
            "kind": "heading",
            "text": "When the answer is a category"
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression asks a different question: is a recording from Texas, or from California or Arizona? Instead of predicting a number of hertz, it estimates the probability of belonging to the Texas group. The model first adds the weighted measurements into a score. A sigmoid—a smooth S-shaped curve—turns that score into a value between zero and one."
          },
          {
            "kind": "paragraph",
            "text": "The decision threshold is fixed at 0.5. A probability above that value predicts Texas; a lower value predicts California or Arizona. An exact tie is assigned to the latter group by this implementation. The combined California–Arizona category is a comparison group for this experiment, not a claim that the two landscapes are ecologically alike."
          },
          {
            "kind": "figure",
            "file": "part4_v1/sigmoid_explained.png",
            "caption": "Illustration: the sigmoid maps an unrestricted linear score into a probability between zero and one.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "part4Sigmoid"
          },
          {
            "kind": "paragraph",
            "text": "The expanded experiments below ask whether changing the way a model represents sound, limits its complexity, or learns from difficult recordings improves its predictions. The target and the recordings stay fixed. This matters because a better score is only useful when it answers the same question under an equally demanding test."
          }
        ]
      },
      {
        "label": "Data Prep",
        "title": "Keep the question separate from its answer",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A model learns from examples, so the meaning of an example matters. Here, one row represents one recording. The regional collection contains 236 eligible recordings: 184 for developing the models and 52 in the earlier comparison set. Recordings made at identical coordinates stay together. Pieces cut from the same recording are never treated as independent examples on opposite sides of the split."
          },
          {
            "kind": "paragraph",
            "text": "During development, the recordings are divided into five groups of folds. A model learns from four folds and predicts the fifth, rotating until each fold has been left out once. The split also tries to retain a reasonable mix of states. This gives settings a chance to fail on recordings they were not fitted to. It cannot eliminate every shared influence: nearby sites, the same recordist, or related species may still connect recordings."
          },
          {
            "kind": "note",
            "title": "How to read these results",
            "text": "The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection."
          },
          {
            "kind": "figure",
            "file": "part4_v1/labeled_data_sample.png",
            "caption": "Labeled sample: is_texas is the binary target; spectral_centroid_mean_mean is the numeric target in Hz. The linked full CSV includes all predictors.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "part4_v1/development_sample.png",
            "caption": "Training/development sample: 184 recordings; transforms learn only from the training side of validation folds.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "part4_v1/legacy_test_sample.png",
            "caption": "Legacy test sample: 52 recordings, accessed after the Part 4 freeze. Previously evaluated in Part 3.",
            "collapsed": false
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete labeled data",
                "href": "/research/part4_v1/labeled_data.csv"
              },
              {
                "label": "Training/development CSV",
                "href": "/research/part4_v1/development.csv"
              },
              {
                "label": "Legacy test CSV",
                "href": "/research/part4_v1/legacy_test.csv"
              },
              {
                "label": "Development fold manifest",
                "href": "/research/part4_v1/development_folds.csv"
              },
              {
                "label": "Frozen protocol",
                "href": "/research/part4_v1/frozen_protocol.json"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "For the numeric prediction, the target column is spectral_centroid_mean_mean. The five inputs are temporal_entropy_mean, rms_mean_mean, rms_std_mean, zcr_mean_mean and zcr_std_mean. The centroid itself, other spectral summaries and MFCCs—compact descriptions of spectral shape—are not inputs to this model."
          },
          {
            "kind": "paragraph",
            "text": "For the two-class prediction, is_texas is 1 for Texas and 0 for California or Arizona. The model uses the same 50 numeric acoustic inputs as the earlier classifiers. Recording identity, species, coordinates and state are kept out of those inputs. They remain available for checking the sample and understanding its limitations."
          },
          {
            "kind": "paragraph",
            "text": "Measurements have different units and scales. Logistic and linear regression therefore standardize each input using the training rows: subtract its training mean and divide by its training standard deviation. Any missing value would be replaced with a training-derived median. These steps are repeated within each training fold, so a validation recording cannot influence how its inputs are prepared."
          },
          {
            "kind": "paragraph",
            "text": "The Naive Bayes comparison is fitted again using the same two classes, recordings and acoustic measurements. It keeps the earlier method: divide each measurement into five training-derived ranges, encode the occupied range, and apply smoothing of 1. This is a fair binary comparison. The earlier three-state accuracy answers a different question and cannot be used as its score."
          },
          {
            "kind": "note",
            "title": "An expanded search, not a new final test",
            "text": "These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation."
          },
          {
            "kind": "paragraph",
            "text": "The expanded regional comparison has two versions. One holds out exact locations. The other holds out linked groups of species and locations, so neither a species nor its exact recording coordinates can appear on both sides. For the binary task, the labels remain Texas versus California/Arizona. For the three-state task, they remain Arizona, California and Texas. No rows are removed to make the score look better."
          }
        ]
      },
      {
        "label": "Code",
        "title": "Following the analysis from a row to a prediction",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The complete Python notebook follows the data through preparation, fitting, prediction and interpretation. LinearRegression fits the numeric relationship. LogisticRegression fits the two-class relationship, with regularization to restrain overly large coefficients. Four strengths are compared during development; C = 0.1 is selected. Smaller C means stronger restraint."
          },
          {
            "kind": "paragraph",
            "text": "Selection uses macro-F1, which gives each class equal weight when combining the ability to find that class and the reliability of its predictions. This helps prevent the larger California–Arizona group from dominating the choice. The 0.5 probability threshold is fixed throughout."
          },
          {
            "kind": "paragraph",
            "text": "The code separates choosing settings from scoring the earlier comparison set. Saved protocols identify the inputs and settings, while the notebooks retain predictions, figures and coefficient tables. The broader studies ask additional questions without replacing these original results."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete regression notebook",
                "href": "/research/part4_v1/04_Regression.ipynb"
              },
              {
                "label": "Complete AdaBoost notebook",
                "href": "/research/part4_v1/05_AdaBoost.ipynb"
              },
              {
                "label": "Reusable Python pipeline",
                "href": "/research/part4_v1/part4.py"
              },
              {
                "label": "Pinned analysis environment",
                "href": "/research/part4_v1/requirements-part4.txt"
              },
              {
                "label": "Results JSON",
                "href": "/research/part4_v1/results.json"
              }
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "LinearRegression documentation",
                "href": "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html"
              },
              {
                "label": "LogisticRegression documentation",
                "href": "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "The broader code separates model selection from evaluation with nested grouped validation. For this search, settings maximize inner-validation accuracy; class-balanced accuracy and Texas recall are reported alongside it. This differs from the earlier macro-F1 selection rule, and the earlier results are retained. The decision threshold remains 0.5; it is not adjusted after viewing the outer predictions."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete expanded regression notebook",
                "href": "/research/regression_adaboost_expansion_v1/09_Regression_expanded.ipynb"
              },
              {
                "label": "Complete expanded AdaBoost notebook",
                "href": "/research/regression_adaboost_expansion_v1/10_AdaBoost_expanded.ipynb"
              },
              {
                "label": "Full nested-search Python code",
                "href": "/research/regression_adaboost_expansion_v1/regression_adaboost_expansion.py"
              },
              {
                "label": "Fixed settings on identical folds",
                "href": "/research/regression_adaboost_expansion_v1/expansion_references.py"
              },
              {
                "label": "All selected settings",
                "href": "/research/regression_adaboost_expansion_v1/selected_settings.csv"
              },
              {
                "label": "All inner candidate results",
                "href": "/research/regression_adaboost_expansion_v1/inner_candidate_scores.csv"
              },
              {
                "label": "Experiment protocol",
                "href": "/research/regression_adaboost_expansion_v1/protocol.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Results",
        "title": "A close acoustic relationship—and a harder regional question",
        "blocks": [
          {
            "kind": "note",
            "title": "Read the two kinds of evidence separately",
            "text": "The original results below use the earlier 52-recording comparison set. The new Model Laboratory uses only the 184 development recordings and reports predictions from nested validation. Those percentages should not be treated as before-and-after scores on one test."
          },
          {
            "kind": "note",
            "title": "How to read these results",
            "text": "The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection."
          },
          {
            "kind": "table",
            "caption": "Numeric target: spectral centroid, legacy test n=52",
            "head": [
              "Model",
              "RMSE (Hz)",
              "MAE (Hz)",
              "R²"
            ],
            "rows": [
              [
                "Linear",
                "259.1",
                "217.2",
                "0.934"
              ],
              [
                "Training-mean baseline",
                "1017.0",
                "799.4",
                "-0.017"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "part4_v1/linear_predictions.png",
            "caption": "Actual versus predicted spectral centroid and residuals. Each point is a legacy-test recording; colors identify recorded state.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "The linear model predicts spectral centroid with a typical squared-error scale, or RMSE, of 259 Hz. Its mean absolute error is 217 Hz. A simpler model that always predicts the training average has an RMSE of 1,017 Hz. The R² of 0.934 means the fitted relationship accounts for much of the variation in this comparison set. The plot shows where individual recordings still depart from that relationship."
          },
          {
            "kind": "paragraph",
            "text": "Two coefficients make the relationship more tangible. Holding the other inputs fixed, an increase of 0.01 in mean zero-crossing rate adds about 92 Hz to the predicted centroid. An increase of 0.1 in temporal entropy subtracts about 23 Hz. These are conditional associations, not causes. The two measurements come from the same sound, and their connection is part of what makes the reconstruction possible."
          },
          {
            "kind": "heading",
            "text": "A probability is not the same as a dependable distinction"
          },
          {
            "kind": "table",
            "caption": "Binary comparison: Texas versus CA/AZ, identical 52 examples",
            "head": [
              "Model",
              "Correct",
              "Accuracy",
              "Balanced accuracy",
              "Macro-F1"
            ],
            "rows": [
              [
                "Logistic",
                "33/52",
                "63.46%",
                "56.70%",
                "0.563"
              ],
              [
                "Binary NB",
                "39/52",
                "75.00%",
                "70.26%",
                "0.711"
              ],
              [
                "Binary prior",
                "33/52",
                "63.46%",
                "50.00%",
                "0.388"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "part4_v1/logistic_confusion.png",
            "caption": "Binary logistic regression: rows are actual labels; columns are predictions. Texas recall is 6/19 (31.6%).",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "part4_v1/binary_nb_confusion.png",
            "caption": "Refitted binary Naive Bayes: same features, labels and test rows. Texas recall is 10/19 (52.6%).",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression correctly labels 33 of 52 recordings. That equals the accuracy of always choosing the larger California–Arizona group. Its confusion matrix reveals what the overall percentage hides: only 6 of the 19 Texas recordings are recognized. Binary Naive Bayes identifies 10 of those 19 and gets 39 of 52 recordings right overall—six more than logistic regression."
          },
          {
            "kind": "paragraph",
            "text": "The logistic coefficient for ACI, an index of changes in acoustic intensity, is −0.269 per training standard deviation. Its odds ratio is 0.764. In plain terms, one training-standard-deviation higher ACI multiplies the odds of a Texas label by 0.764 when the other measurements are held fixed. That is about 24% lower odds, not a 24 percentage-point drop in probability, and it does not mean ACI determines location."
          },
          {
            "kind": "paragraph",
            "text": "The probability estimates also need caution. Their Brier score, which measures squared probability error and is better when lower, is 0.241 for logistic regression, 0.225 for Naive Bayes and 0.238 for the training-prior baseline. Logistic regression does not improve on that simple probability baseline here. Resampling whole coordinate groups gives a descriptive interval of −22.8 to −1.8 percentage points for logistic accuracy minus Naive Bayes accuracy. This reflects uncertainty within the reused sample, not confirmation on new data."
          },
          {
            "kind": "heading",
            "text": "Moving closer to the biological question"
          },
          {
            "kind": "paragraph",
            "text": "The soundscape study asks a more direct question: how many named bird species were annotated within a minute? Seven complete recording sessions provide 420 minutes. Four acoustic indices predict the annotated counts, with each whole session left out of training in turn. The linear model reaches a pooled RMSE of 1.186 species per minute, compared with 1.605 for the training-average prediction."
          },
          {
            "kind": "figure",
            "file": "narrative/richness_scale_story.png",
            "caption": "Real soundscape-pilot predictions. The left panel compares session averages; the right shows R² within each held-out session. Broad differences can be partly captured while minute-level detail remains unreliable.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "That encouraging average has a boundary. R² within every held-out session is negative, meaning predictions are worse than that session’s observed mean as a descriptive reference. That mean is not available in advance to a deployed model. The linear model also produces 53 negative counts. Sound carries some information about differences among these sessions, but this fit is not a dependable minute-by-minute richness estimate."
          },
          {
            "kind": "paragraph",
            "text": "A broader search compares individual indices with all four together. It makes linear prediction worse: RMSE rises to 1.527. A Poisson model, which uses a log link to keep expected counts positive, reaches RMSE 1.395 after tuning its regularization within the training sessions. Its average absolute error is still worse than always predicting zero in this zero-heavy sample. More flexibility does not automatically yield more biological understanding."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Linear coefficients in original units",
                "href": "/research/part4_v1/linear_coefficients.csv"
              },
              {
                "label": "All logistic coefficients and odds ratios",
                "href": "/research/part4_v1/logistic_coefficients.csv"
              },
              {
                "label": "Predictions and residuals",
                "href": "/research/part4_v1/regression_predictions.csv"
              },
              {
                "label": "Classification predictions",
                "href": "/research/part4_v1/classification_predictions.csv"
              },
              {
                "label": "Development validation scores",
                "href": "/research/part4_v1/classification_validation.csv"
              },
              {
                "label": "Errors by recorded state",
                "href": "/research/part4_v1/errors_by_state.csv"
              }
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Read the annotated-richness study",
                "href": "?chapter=Biodiversity#research"
              },
              {
                "label": "Explore broader regression settings",
                "href": "?chapter=Generalization#research"
              }
            ]
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "Where the relationship holds, and where it loosens",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The clearest result is a relationship among measurements. A small set of waveform descriptions reconstructs spectral centroid closely, suggesting that parts of the larger feature collection carry overlapping information. This helps answer which acoustic characteristics vary together. It does not turn an acoustic measurement into a census of birds."
          },
          {
            "kind": "paragraph",
            "text": "The regional question is less settled. Logistic regression finds some Texas recordings, but misses most of them. Naive Bayes performs better in the matched binary comparison. Neither result separates the effects of geography from the species, equipment and recording conditions represented in the collection. The species controls and broader validation studies show why those distinctions matter."
          },
          {
            "kind": "paragraph",
            "text": "The annotated soundscapes bring the analysis closer to biodiversity. They also show how easily an overall score can promise more than individual predictions deliver. The model captures some differences across sessions, yet struggles with the changing number of annotated species within them. A quiet or unannotated minute is not proof that birds were absent; unidentified calls add another limit to the reference."
          },
          {
            "kind": "paragraph",
            "text": "The next useful improvement is therefore not simply a more elaborate curve. It is a broader set of independent sessions and sites, reserved before exploring the relationship, with comparable annotation effort. That would test whether the connection travels beyond the few mornings, evenings and conditions already represented here. Until then, the recordings support a cautious account of acoustic and biological variation, rather than a reliable tool for estimating habitat richness."
          },
          {
            "kind": "paragraph",
            "text": "The expanded numeric search achieves its lowest development RMSE with Linear OLS: 320.7 Hz, with R² 0.920. That describes the reconstruction of spectral centroid, not the percentage of correct region labels. Expanded binary logistic regression reaches 68.5% accuracy under location grouping. The model laboratory shows its recall and errors so that the overall percentage cannot hide missed Texas recordings."
          }
        ]
      },
      {
        "label": "Model Laboratory",
        "title": "Can a broader model earn a better prediction?",
        "blocks": [
          {
            "kind": "note",
            "title": "An expanded search, not a new final test",
            "text": "These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation."
          },
          {
            "kind": "note",
            "title": "The simpler classifier remains stronger here",
            "text": "On identical location-grouped folds, fixed logistic regression gets 136 of 184 recordings right (73.9%), compared with 126 for the expanded search. More options do not automatically improve the selected model. None of the tested classification approaches reaches 88%."
          },
          {
            "kind": "viz",
            "name": "numericRegression"
          },
          {
            "kind": "paragraph",
            "text": "Linear regression can be expanded without changing what it predicts. A quadratic version adds squared inputs and pairs of inputs, allowing a curved relationship with spectral centroid. Ridge regression adds a penalty that restrains large coefficients; the inner folds choose both the curve degree and penalty strength. Only the original five temporal measurements are used, so the target and its direct spectral descriptions remain excluded."
          },
          {
            "kind": "note",
            "title": "A more flexible curve can become less plausible",
            "text": "The quadratic model produces a negative spectral-centroid prediction for a held-out recording, although a frequency centroid cannot be negative. This is a warning about extrapolation: adding curved relationships can fit unusual training patterns without improving prediction. The simpler linear model has lower error on these same folds. No negative prediction is clipped to improve the reported score."
          },
          {
            "kind": "figure",
            "file": "regression_adaboost_expansion_v1/numeric_model_comparison.png",
            "caption": "Every point is a held-out development prediction. All three models predict spectral centroid from the same five temporal inputs; lower RMSE is better.",
            "collapsed": false
          },
          {
            "kind": "table",
            "caption": "Numeric prediction, 184 development recordings",
            "head": [
              "Model",
              "RMSE (Hz)",
              "MAE (Hz)",
              "R²"
            ],
            "rows": [
              [
                "Linear OLS",
                "320.7",
                "242.1",
                "0.920"
              ],
              [
                "Nested Ridge",
                "324.8",
                "246.3",
                "0.918"
              ],
              [
                "Quadratic OLS",
                "507.1",
                "299.1",
                "0.799"
              ],
              [
                "Training mean",
                "1140.8",
                "928.6",
                "-0.015"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "The classification search is broader too. It compares regularization strengths and equal-versus-balanced class weighting; a transformation that reduces skewed feature distributions; PCA, which compresses correlated measurements; selection of the 10 or 25 strongest training-derived features; squared and paired temporal measurements; and penalties that can reduce or remove coefficients. All 72 configurations are prepared within the training folds."
          },
          {
            "kind": "figure",
            "file": "regression_adaboost_expansion_v1/binary_accuracy_comparison.png",
            "caption": "Expanded and fixed models use identical outer folds. The dashed line is the requested target, not a measured score.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "expandedRegression"
          },
          {
            "kind": "paragraph",
            "text": "A model that always chooses California/Arizona is already correct for 131 of 184 recordings. That 71.2% baseline is why accuracy must be read alongside Texas recall. Balanced accuracy averages the recall of the two classes, giving Texas an equal contribution. The Brier score also checks whether the predicted probabilities are useful, rather than only whether they cross 0.5."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Numeric predictions",
                "href": "/research/regression_adaboost_expansion_v1/numeric_predictions.csv"
              },
              {
                "label": "Numeric selected settings",
                "href": "/research/regression_adaboost_expansion_v1/numeric_selected_settings.csv"
              },
              {
                "label": "All classification results",
                "href": "/research/regression_adaboost_expansion_v1/all_classification_summary.csv"
              },
              {
                "label": "Paired group sensitivity",
                "href": "/research/regression_adaboost_expansion_v1/paired_group_sensitivity.csv"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "Three candidate fits reached the initial solver iteration limit. Rechecking the affected elastic-net candidates with a higher limit removed those warnings and did not improve on the originally selected inner-validation scores. The numerical audit is saved alongside the results."
          }
        ]
      },
      {
        "label": "Precision & Recall",
        "title": "Finding more of the recordings we miss",
        "lead": "A higher overall score does not always mean fewer missed Texas recordings. Here we change what the training process rewards and examine the consequences.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "We tested eight logistic settings and sixteen AdaBoost settings, including class weighting. Each candidate was compared at 33 decision thresholds. Five outer folds kept locations separate; a second experiment kept both species and locations separate. Three inner folds chose the parameters and threshold without access to the outer labels."
          },
          {
            "kind": "paragraph",
            "text": "The accuracy-focused logistic model correctly predicts 138 of 184 recordings (75.0%), compared with 136 (73.9%) for the earlier fixed logistic model. That is two additional correct predictions, not a confirmed breakthrough: Texas recall slips from 32.1% to 30.2%. Training logistic regression for balanced recall finds 43.4% of Texas recordings, but overall accuracy falls to 66.8%. No tested configuration reaches 88% accuracy."
          },
          {
            "kind": "paragraph",
            "text": "AdaBoost shows the same tension. Its accuracy-focused version reaches 70.7% accuracy but finds only 7.5% of Texas recordings. Rewarding balanced recall raises that recall to 47.2%, with 54.9% accuracy and 31.3% precision. When both species and locations are unfamiliar, recall can reach 62.3%, but precision is only 32.4%. More detections are useful only if the false alarms are acceptable."
          },
          {
            "kind": "viz",
            "name": "precisionRecall"
          },
          {
            "kind": "figure",
            "file": "precision_recall_v1/precision_recall.png",
            "caption": "Precision and recall from complete held-out development predictions. All three training goals are reported, including poorer outcomes. Nearby points can overlap."
          },
          {
            "kind": "table",
            "caption": "Binary TX versus CA/AZ; precision and recall refer to Texas. These are exploratory development comparisons.",
            "head": [
              "Grouping",
              "Model",
              "Training goal",
              "Accuracy",
              "Precision",
              "Recall",
              "Balanced recall"
            ],
            "rows": [
              [
                "Locations",
                "AdaBoost",
                "Accuracy",
                "70.7%",
                "44.4%",
                "7.5%",
                "51.9%"
              ],
              [
                "Locations",
                "AdaBoost",
                "Balanced recall",
                "54.9%",
                "31.2%",
                "47.2%",
                "52.6%"
              ],
              [
                "Locations",
                "AdaBoost",
                "Macro F1",
                "62.5%",
                "35.2%",
                "35.8%",
                "54.6%"
              ],
              [
                "Locations",
                "Logistic",
                "Accuracy",
                "75.0%",
                "64.0%",
                "30.2%",
                "61.7%"
              ],
              [
                "Locations",
                "Logistic",
                "Balanced recall",
                "66.8%",
                "42.6%",
                "43.4%",
                "59.9%"
              ],
              [
                "Locations",
                "Logistic",
                "Macro F1",
                "69.0%",
                "45.5%",
                "37.7%",
                "59.7%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Accuracy",
                "63.0%",
                "24.1%",
                "13.2%",
                "48.2%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Balanced recall",
                "51.6%",
                "32.4%",
                "62.3%",
                "54.8%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Macro F1",
                "56.5%",
                "29.2%",
                "35.8%",
                "50.4%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Accuracy",
                "66.8%",
                "27.8%",
                "9.4%",
                "49.8%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Balanced recall",
                "61.4%",
                "35.5%",
                "41.5%",
                "55.5%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Macro F1",
                "64.7%",
                "40.6%",
                "49.1%",
                "60.0%"
              ]
            ]
          },
          {
            "kind": "note",
            "title": "What changed, and what did not",
            "text": "This follow-up changes the model settings and the threshold for calling a recording Texas. It keeps the target and recordings unchanged. It does not improve the numeric regression result or establish biodiversity accuracy. Failed AdaBoost training candidates are recorded and excluded using training results only."
          },
          {
            "kind": "paragraph",
            "text": "The same development recordings have now informed several experiments. These results guide the next study, but cannot serve as a fresh confirmation. More useful data would cover the same species across all three states, several independent sites and recordists, and comparable seasons. New recordings should be deduplicated and reserved by site before tuning. Unrelated audio alone would not resolve this geographic question."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "All scores",
                "href": "/research/precision_recall_v1/summary.csv"
              },
              {
                "label": "Held-out predictions",
                "href": "/research/precision_recall_v1/predictions.csv"
              },
              {
                "label": "Selected settings and thresholds",
                "href": "/research/precision_recall_v1/selected_settings.csv"
              },
              {
                "label": "Complete source code",
                "href": "/research/precision_recall_v1/recall_search.py"
              },
              {
                "label": "Protocol",
                "href": "/research/precision_recall_v1/protocol.json"
              },
              {
                "label": "Failed training candidates",
                "href": "/research/precision_recall_v1/failed_candidates.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Bird Benchmark",
        "title": "From bird presence to species counts",
        "lead": "A separate bird-only test of what acoustic models can support.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Bird monitoring begins with two distinct questions: is a bird audible, and how many named species can be heard? A model may answer the first well while still struggling with the second. We test these questions on annotated forest recordings rather than treating recording state as a biological label."
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression reaches 83.4% accuracy, 87.7% precision and 80.9% recall for annotated bird presence. AdaBoost reaches 87.0% accuracy, 87.8% precision and 88.3% recall. The training-majority baseline reaches 54.4%; the provided segmentation flag reaches 85.3%."
          },
          {
            "kind": "paragraph",
            "text": "The exploratory feature follow-up uses the same outer site folds. Feature-focused AdaBoost reaches 85.1% accuracy, 83.8% precision and 90.0% recall. Nonlinear logistic reaches 81.9% accuracy, 83.2% precision and 83.5% recall. Eight nonlinear logistic settings learn a curved feature representation inside training folds. Twelve AdaBoost settings compare spectral, segment and combined feature groups. This follow-up was designed after examining the first results, so it is not a new independent confirmation."
          },
          {
            "kind": "viz",
            "name": "birdPresence"
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/bird_benchmark.png",
            "caption": "All 645 clips are included. Classification measures annotated bird presence; regression measures annotated species counts. The dashed 90% line is a reference, not a selection rule."
          },
          {
            "kind": "paragraph",
            "text": "Ridge predicts annotated species counts with RMSE 0.878, MAE 0.680 and R² 0.440; Poisson has RMSE 0.948, MAE 0.765 and R² 0.348. The training-mean RMSE is 1.178. Ridge produces 6 negative count predictions; Poisson stays nonnegative."
          },
          {
            "kind": "heading",
            "text": "What did the models learn from?"
          },
          {
            "kind": "paragraph",
            "text": "The H. J. Andrews forest benchmark supplies 645 ten-second recordings represented by 259 acoustic and segmentation features, with 19 bird-species labels. We combine those labels into bird presence and sum them for annotated richness. There are 351 positive clips and 294 with no named bird annotation. Location and all species labels are excluded from the predictors."
          },
          {
            "kind": "paragraph",
            "text": "Five outer folds hold out whole location groups. Three inner folds choose regularization, class weighting, AdaBoost depth and learning rate, and the decision threshold. Eight logistic and six AdaBoost configurations are compared; Ridge searches six penalties and Poisson four. Every clip receives a prediction from a model that did not train on its location."
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/site_transfer.png",
            "caption": "Accuracy at each held-out location. These locations share a single forest benchmark, so this is not a test across continents or habitat types."
          },
          {
            "kind": "note",
            "title": "Where the evidence stops",
            "text": "This is a bird-presence benchmark, not a replacement score for the California–Arizona–Texas classifier. The features were supplied by the benchmark: upstream segmentation and codebook fitting were not rebuilt inside our folds. The result therefore evaluates downstream models on provided representations, not a fully independent end-to-end audio system. Absence of an annotation is not proof that a bird is ecologically absent."
          },
          {
            "kind": "paragraph",
            "text": "The original paper describes 13 sites, while the downloaded feature table contains 12 distinct location codes. We use and report those 12 groups. The mirror also contains an outdated text description; our sample and label counts come from the actual file. Site-bootstrap intervals resample saved predictions and do not refit models; they describe sensitivity to these sites."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Presence scores",
                "href": "/research/hja_birds_v1/presence_summary.csv"
              },
              {
                "label": "Richness scores",
                "href": "/research/hja_birds_v1/richness_summary.csv"
              },
              {
                "label": "Presence predictions",
                "href": "/research/hja_birds_v1/presence_predictions.csv"
              },
              {
                "label": "Richness predictions",
                "href": "/research/hja_birds_v1/richness_predictions.csv"
              },
              {
                "label": "Settings and thresholds",
                "href": "/research/hja_birds_v1/selected_settings.csv"
              },
              {
                "label": "Site sensitivity",
                "href": "/research/hja_birds_v1/site_bootstrap.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/hja_birds_v1/protocol.json"
              },
              {
                "label": "Complete source",
                "href": "/research/hja_birds_v1/bird_presence.py"
              },
              {
                "label": "Dataset paper",
                "href": "https://malea.winkler.site/Publications/mlsp2013ma.pdf"
              },
              {
                "label": "Mulan source",
                "href": "https://mulan.sourceforge.net/datasets-mlc.html"
              },
              {
                "label": "Feature follow-up scores",
                "href": "/research/hja_features_v1/summary.csv"
              },
              {
                "label": "Feature follow-up predictions",
                "href": "/research/hja_features_v1/presence_predictions.csv"
              },
              {
                "label": "Feature follow-up source",
                "href": "/research/hja_features_v1/bird_feature_search.py"
              },
              {
                "label": "Executed bird notebook",
                "href": "/research/hja_birds_v1/11_Bird_presence_and_richness.ipynb"
              }
            ]
          }
        ]
      },
      {
        "label": "Error Perspective",
        "title": "What improves, and for whom?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The increase from 136 to 138 correct regional predictions consists of 6 corrected errors and 4 new errors. It is a net gain of two recordings, not a uniform improvement. The state-by-state comparison shows who gains and who loses. These are retrospective development diagnostics."
          },
          {
            "kind": "figure",
            "file": "regional_perspective_v1/error_perspective.png",
            "caption": "Left: binary TX versus CA/AZ decisions broken down by actual state. Right: numeric prediction errors across four equally sized ranges of observed spectral centroid. All 184 development recordings are retained."
          },
          {
            "kind": "table",
            "caption": "The same recordings, before and after threshold/candidate tuning",
            "head": [
              "Actual state",
              "Recordings",
              "Fixed accuracy",
              "Tuned accuracy",
              "Errors corrected",
              "New errors"
            ],
            "rows": [
              [
                "AZ",
                "66",
                "92.4%",
                "93.9%",
                "3",
                "2"
              ],
              [
                "CA",
                "65",
                "89.2%",
                "92.3%",
                "2",
                "0"
              ],
              [
                "TX",
                "53",
                "32.1%",
                "30.2%",
                "1",
                "2"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "A high R² shows that the linear model captures much of the spread in spectral centroid. It does not mean every bird recording is predicted precisely, and it does not measure species richness. Splitting its saved errors by frequency range makes those limits visible. These ranges describe errors; they were not used to train or select the model."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Paired decisions",
                "href": "/research/regional_perspective_v1/paired_predictions.csv"
              },
              {
                "label": "Regional errors",
                "href": "/research/regional_perspective_v1/state_errors.csv"
              },
              {
                "label": "Numeric error ranges",
                "href": "/research/regional_perspective_v1/numeric_error_ranges.csv"
              },
              {
                "label": "Audit source",
                "href": "/research/regional_perspective_v1/regional_perspective.py"
              }
            ]
          }
        ]
      }
    ]
  },
  "AdaBoost": {
    "stage": "ADABOOST · SMALL RULES, SHARED LIMITS",
    "pages": [
      {
        "label": "Overview",
        "title": "What can several small rules hear together?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A single decision tree follows a recording through a sequence of questions. Sometimes one question is useful but incomplete: a threshold may separate part of the sample while leaving several recordings on the wrong side. AdaBoost begins with that modest kind of rule and asks whether a series of them can make a better decision together."
          },
          {
            "kind": "paragraph",
            "text": "The simplest rule is a decision stump, a tree with one split. After fitting the first stump, AdaBoost gives more importance to the recordings it misclassified. The next stump is fitted to that reweighted sample. The recordings themselves do not change; their influence on the next rule does. Repeating the process creates a collection of rules that attend to different difficulties in the data."
          },
          {
            "kind": "paragraph",
            "text": "This differs from bagging. Bagging fits models separately on resampled training data and combines their predictions. Boosting builds a sequence: what one rule gets wrong changes what the next rule pays attention to."
          },
          {
            "kind": "figure",
            "file": "part4_v1/boosting_explained.png",
            "caption": "Conceptual diagram: sequential reweighting connects the stumps. Bagging does not use this error-driven sequence.",
            "collapsed": false
          },
          {
            "kind": "heading",
            "text": "How a mistake gains weight"
          },
          {
            "kind": "paragraph",
            "text": "The weight of a stump’s vote depends on its weighted error: the share of the current training weight assigned to mistakes. A useful stump receives a positive vote weight, called alpha. A larger alpha means that stump contributes more strongly to the final decision. The learning rate controls how strongly each round changes the process."
          },
          {
            "kind": "paragraph",
            "text": "Our three-state implementation uses SAMME, the multiclass form of AdaBoost. For three classes, alpha = learning rate × [ln((1 − error)/error) + ln(2)]. The natural logarithm converts the error ratio into a vote weight; the extra ln(2) accounts for the three-class problem. Before the next round, weights of misclassified rows are multiplied by exp(alpha), and all row weights are rescaled to sum to one. Correct rows retain their weight before that rescaling."
          },
          {
            "kind": "paragraph",
            "text": "A stump with weighted error at or above two-thirds is rejected, and perfect training classification stops the sequence. At prediction time, each stump votes for a state. Those votes are added with their alpha weights, and the state receiving the largest total is selected. The illustration below shows the reweighting step; the slider lets you examine how error and learning rate change it."
          },
          {
            "kind": "figure",
            "file": "part4_v1/samme_weights.png",
            "caption": "Illustration only: with three classes, error 0.4 and learning rate 1, incorrect rows receive three times their previous weight before normalization.",
            "collapsed": false
          },
          {
            "kind": "viz",
            "name": "part4Boost"
          },
          {
            "kind": "paragraph",
            "text": "The expanded experiments below ask whether changing the way a model represents sound, limits its complexity, or learns from difficult recordings improves its predictions. The target and the recordings stay fixed. This matters because a better score is only useful when it answers the same question under an equally demanding test."
          }
        ]
      },
      {
        "label": "Data Prep",
        "title": "Let difficult recordings matter without letting them leak",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A model learns from examples, so the meaning of an example matters. Here, one row represents one recording. The regional collection contains 236 eligible recordings: 184 for developing the models and 52 in the earlier comparison set. Recordings made at identical coordinates stay together. Pieces cut from the same recording are never treated as independent examples on opposite sides of the split."
          },
          {
            "kind": "paragraph",
            "text": "During development, the recordings are divided into five groups of folds. A model learns from four folds and predicts the fifth, rotating until each fold has been left out once. The split also tries to retain a reasonable mix of states. This gives settings a chance to fail on recordings they were not fitted to. It cannot eliminate every shared influence: nearby sites, the same recordist, or related species may still connect recordings."
          },
          {
            "kind": "note",
            "title": "How to read these results",
            "text": "The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection."
          },
          {
            "kind": "figure",
            "file": "part4_v1/labeled_data_sample.png",
            "caption": "Labeled sample: is_texas is the binary target; spectral_centroid_mean_mean is the numeric target in Hz. The linked full CSV includes all predictors.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "part4_v1/development_sample.png",
            "caption": "Training/development sample: 184 recordings; transforms learn only from the training side of validation folds.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "part4_v1/legacy_test_sample.png",
            "caption": "Legacy test sample: 52 recordings, accessed after the Part 4 freeze. Previously evaluated in Part 3.",
            "collapsed": false
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete labeled data",
                "href": "/research/part4_v1/labeled_data.csv"
              },
              {
                "label": "Training/development CSV",
                "href": "/research/part4_v1/development.csv"
              },
              {
                "label": "Legacy test CSV",
                "href": "/research/part4_v1/legacy_test.csv"
              },
              {
                "label": "Development fold manifest",
                "href": "/research/part4_v1/development_folds.csv"
              },
              {
                "label": "Frozen protocol",
                "href": "/research/part4_v1/frozen_protocol.json"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "AdaBoost keeps the original three-state question: model_state is California, Arizona or Texas. Its inputs are the same 50 numeric acoustic measurements used by the earlier tree. No species names, coordinates, state labels or recording identifiers enter as predictors. There are no categorical input columns to encode. A training-median step handles missing values if they occur; these inputs are complete."
          },
          {
            "kind": "paragraph",
            "text": "Trees split measurements at thresholds, so they do not require the standard scaling used by logistic regression. The important preparation is the separation of examples. A stump must learn from the training recordings, not from a recording or location it will later be asked to predict."
          },
          {
            "kind": "paragraph",
            "text": "The comparison keeps the originally selected depth-three Gini tree. It requires at least five training recordings in each leaf. Although another historical tree scored better on the comparison set, replacing the selected tree with it now would let those results influence the choice. Retaining the original selection keeps the question honest: does this boosting approach improve on the tree chosen during development?"
          },
          {
            "kind": "note",
            "title": "An expanded search, not a new final test",
            "text": "These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation."
          },
          {
            "kind": "paragraph",
            "text": "The expanded regional comparison has two versions. One holds out exact locations. The other holds out linked groups of species and locations, so neither a species nor its exact recording coordinates can appear on both sides. For the binary task, the labels remain Texas versus California/Arizona. For the three-state task, they remain Arizona, California and Texas. No rows are removed to make the score look better."
          }
        ]
      },
      {
        "label": "Code",
        "title": "Choose the rounds before judging the result",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The Python notebook fits AdaBoostClassifier with depth-one decision trees. During development, it compares learning rates of 0.05, 0.2, 0.5 and 1, and ensembles of 10, 25, 50, 100 and 200 rounds. A round adds another rule unless the algorithm stops early."
          },
          {
            "kind": "paragraph",
            "text": "The selected model uses 25 rounds and a learning rate of 1. Selection is based on mean validation macro-F1, which balances the contribution of the three states. The plotted curve instead shows validation accuracy because it is easy to read as the fraction classified correctly. These two measures answer slightly different questions, so the highest point on the accuracy curve need not identify the selected model."
          },
          {
            "kind": "paragraph",
            "text": "The wider study also tests depth-two trees, changes the number of rounds and learning rate, and compares them with broader versions of the same earlier models. It uses nested validation: settings are chosen inside the training portion, then assessed on a separate outer fold. The stronger split keeps both species and exact locations out of the training data when their recordings are evaluated. None of these searches reopens the earlier 52-recording comparison set."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete regression notebook",
                "href": "/research/part4_v1/04_Regression.ipynb"
              },
              {
                "label": "Complete AdaBoost notebook",
                "href": "/research/part4_v1/05_AdaBoost.ipynb"
              },
              {
                "label": "Reusable Python pipeline",
                "href": "/research/part4_v1/part4.py"
              },
              {
                "label": "Pinned analysis environment",
                "href": "/research/part4_v1/requirements-part4.txt"
              },
              {
                "label": "Results JSON",
                "href": "/research/part4_v1/results.json"
              }
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Official AdaBoostClassifier documentation",
                "href": "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.AdaBoostClassifier.html"
              },
              {
                "label": "Official ensemble guide",
                "href": "https://scikit-learn.org/stable/modules/ensemble.html#adaboost"
              }
            ]
          },
          {
            "kind": "paragraph",
            "text": "The broader code separates model selection from evaluation with nested grouped validation. For this search, settings maximize inner-validation accuracy; class-balanced accuracy and Texas recall are reported alongside it. This differs from the earlier macro-F1 selection rule, and the earlier results are retained. The decision threshold remains 0.5; it is not adjusted after viewing the outer predictions."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Complete expanded regression notebook",
                "href": "/research/regression_adaboost_expansion_v1/09_Regression_expanded.ipynb"
              },
              {
                "label": "Complete expanded AdaBoost notebook",
                "href": "/research/regression_adaboost_expansion_v1/10_AdaBoost_expanded.ipynb"
              },
              {
                "label": "Full nested-search Python code",
                "href": "/research/regression_adaboost_expansion_v1/regression_adaboost_expansion.py"
              },
              {
                "label": "Fixed settings on identical folds",
                "href": "/research/regression_adaboost_expansion_v1/expansion_references.py"
              },
              {
                "label": "All selected settings",
                "href": "/research/regression_adaboost_expansion_v1/selected_settings.csv"
              },
              {
                "label": "All inner candidate results",
                "href": "/research/regression_adaboost_expansion_v1/inner_candidate_scores.csv"
              },
              {
                "label": "Experiment protocol",
                "href": "/research/regression_adaboost_expansion_v1/protocol.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Results",
        "title": "An improvement over one tree, not a solution to the whole problem",
        "blocks": [
          {
            "kind": "note",
            "title": "Read the two kinds of evidence separately",
            "text": "The original results below use the earlier 52-recording comparison set. The new Model Laboratory uses only the 184 development recordings and reports predictions from nested validation. Those percentages should not be treated as before-and-after scores on one test."
          },
          {
            "kind": "note",
            "title": "How to read these results",
            "text": "The 52-recording comparison set had already been examined in the earlier study. New settings were chosen using the separate development recordings, but the comparison is still exploratory. The later species controls and broader model searches use development data only. A new, independently reserved sample is needed to confirm how well these models work beyond this collection."
          },
          {
            "kind": "figure",
            "file": "part4_v1/validation_rounds.png",
            "caption": "Five-fold development validation accuracy versus maximum rounds; shaded bands show fold SD, not confidence intervals. All four learning rates are shown.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "The development curve does not rise steadily as rounds are added. Giving difficult examples more influence can help, but it can also draw the model toward unusual recordings or noise. The chosen ensemble has mean validation accuracy of 51.1% and macro-F1 of 0.492. The shading shows variation across the five validation folds, not a confidence interval."
          },
          {
            "kind": "table",
            "caption": "Same three-state labels and legacy test examples",
            "head": [
              "Model",
              "Correct / 52",
              "Accuracy",
              "Difference from selected tree"
            ],
            "rows": [
              [
                "Training-majority prior (AZ)",
                "13 / 52",
                "25.00%",
                "−7.69 percentage points"
              ],
              [
                "Historical selected Gini tree",
                "17 / 52",
                "32.69%",
                "Reference"
              ],
              [
                "AdaBoost, 25 stumps",
                "21 / 52",
                "40.38%",
                "+7.69 percentage points"
              ]
            ]
          },
          {
            "kind": "figure",
            "file": "part4_v1/adaboost_confusion.png",
            "caption": "Legacy test: AdaBoost gets CA 8/20, AZ 5/13 and TX 8/19 correct. Errors remain spread across all states.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "On the earlier comparison set, AdaBoost gets 21 of 52 recordings right, compared with 17 for the selected tree. The difference is four recordings, or 7.69 percentage points. The confusion matrix shows that errors remain spread across the states: 8 of 20 California recordings, 5 of 13 Arizona recordings and 8 of 19 Texas recordings are correct."
          },
          {
            "kind": "paragraph",
            "text": "The majority-class baseline predicts Arizona because Arizona is most common in the training data. It scores 13 of 52. Both the tree and AdaBoost exceed that baseline, although AdaBoost still labels fewer than half the examples correctly. The earlier three-state Naive Bayes result remains higher at 27 of 52."
          },
          {
            "kind": "paragraph",
            "text": "The apparent gain over the tree is uncertain. Resampling whole coordinate groups gives a descriptive interval from −7.3 to +23.5 percentage points for the difference in accuracy. That interval includes no improvement. The resampling respects the grouping of these examples, but it cannot undo earlier inspection of the comparison set or create independent new locations."
          },
          {
            "kind": "heading",
            "text": "What happens when familiar species are removed?"
          },
          {
            "kind": "figure",
            "file": "narrative/boost_transfer_story.png",
            "caption": "Expanded nested development validation, not the 52-recording comparison set. Both model families are tuned within training folds. Their relative performance changes when the validation rule excludes familiar species as well as locations.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "In the broader search, the tuned tree reaches 51.1% accuracy when exact locations are held out; AdaBoost reaches 45.7%. When both species and locations are held out together, the tree falls to 38.0%, while AdaBoost reaches 44.0%. Boosting is therefore not consistently better or worse. Its position depends on what “a new recording” is allowed to share with the training collection."
          },
          {
            "kind": "paragraph",
            "text": "The species-matched Arizona–California comparison is another useful restraint. Here, each shared species contributes equal numbers of recordings from the two states. AdaBoost averages 49.4% accuracy across three grouped splits, close to the 50% baseline. Only 54 recordings support that comparison. The result offers little evidence of a dependable distinction in that subset, but the sample is too small to establish that no regional information exists."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "All round-by-round validation scores",
                "href": "/research/part4_v1/adaboost_validation_rounds.csv"
              },
              {
                "label": "Candidate selection table",
                "href": "/research/part4_v1/adaboost_selection.csv"
              },
              {
                "label": "Test predictions",
                "href": "/research/part4_v1/classification_predictions.csv"
              },
              {
                "label": "Per-state errors",
                "href": "/research/part4_v1/errors_by_state.csv"
              },
              {
                "label": "Metrics and paired intervals",
                "href": "/research/part4_v1/results.json"
              }
            ]
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Read the species controls and expanded searches",
                "href": "?chapter=Generalization#research"
              }
            ]
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "Attention to mistakes has a limit",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "AdaBoost shows that several simple rules can improve on the selected individual tree in one comparison. It also shows why an improvement in a score needs context. Four additional correct recordings are useful evidence, but their uncertainty and the many remaining errors do not support a strong claim of reliable regional prediction."
          },
          {
            "kind": "paragraph",
            "text": "The wider searches bring the sampling question into view. A model may face a new exact location while still encountering familiar species, or it may face both an unfamiliar species and an unfamiliar location. Those are different challenges. Changing that boundary changes the ordering of the tree and boosting models. The boundary matters at least as much as adding more rounds."
          },
          {
            "kind": "paragraph",
            "text": "For the biodiversity question, the lesson is narrower than the algorithm’s ambition. Reweighting can help a model attend to hard examples; it cannot tell us whether those examples are difficult because of habitat, species composition, recording equipment or noise. A state prediction remains a prediction about this collection of recordings, not an estimate of the community around the microphone."
          },
          {
            "kind": "paragraph",
            "text": "The next study should therefore preserve the difficult cases and investigate them, while reserving new independent recordings before choosing settings. The annotated soundscape pilot provides a separate biological reference for that work. Together, these analyses make the project’s limits more visible: sound carries structure, but turning that structure into ecological evidence requires a carefully chosen target and an evaluation that resembles the place where the model would be used."
          },
          {
            "kind": "paragraph",
            "text": "Expanded AdaBoost reaches 46.7% on the three-state development task and 66.3% on the binary task. These are different questions. The wider parameter search does not justify an 88% accuracy claim. Its value is in showing which improvements persist under a controlled comparison and which disappear when the examples become less familiar."
          }
        ]
      },
      {
        "label": "Model Laboratory",
        "title": "More ways to learn, one unchanged question",
        "blocks": [
          {
            "kind": "note",
            "title": "An expanded search, not a new final test",
            "text": "These experiments use only the 184 development recordings. The earlier 52-recording comparison set is unchanged. Five outer validation folds assess settings chosen within three inner folds. Every reported prediction is made for a recording excluded from that model’s training data. The collection has already been explored, so these are stronger development checks, not independent confirmation."
          },
          {
            "kind": "note",
            "title": "A small gain in one task, a loss in another",
            "text": "Binary AdaBoost improves from 119 to 122 correct development predictions with the expanded search, but Texas recall falls from 24.5% to 17.0%. The descriptive paired-group interval for the accuracy change is −4.3 to +7.1 percentage points, including no gain. In the three-state task, expanded AdaBoost falls from 94 to 86 correct predictions. These outcomes do not support replacing the fixed model with a more complicated one."
          },
          {
            "kind": "paragraph",
            "text": "The expanded AdaBoost search compares 25, 75, 150 and 300 rounds; learning rates from 0.01 to 1; trees from one to four levels deep; and minimum leaf sizes of 1, 3, 5 or 10 recordings. Thirty-six combinations are sampled with a fixed random seed from the 320 possible settings. This is a planned search budget, not a claim that every possible ensemble has been tested."
          },
          {
            "kind": "paragraph",
            "text": "Deeper trees can capture interactions that a stump misses, while larger leaves discourage rules based on only one or two recordings. More rounds and a smaller learning rate change how the ensemble builds its decision. None guarantees better predictions. The training folds choose a configuration; separate outer folds assess it."
          },
          {
            "kind": "figure",
            "file": "regression_adaboost_expansion_v1/adaboost_inner_search.png",
            "caption": "Each point is a candidate’s mean inner-validation accuracy. Depth and leaf size also vary, so this is a view of the search rather than a controlled causal effect of round count. No outer-test scores appear here.",
            "collapsed": false
          },
          {
            "kind": "figure",
            "file": "regression_adaboost_expansion_v1/three_state_comparison.png",
            "caption": "Expanded AdaBoost and the earlier fixed settings are refitted on identical development folds, allowing a direct comparison of the approaches.",
            "collapsed": false
          },
          {
            "kind": "table",
            "caption": "Three-state outer-validation results",
            "head": [
              "Model",
              "Correct / 184",
              "Accuracy",
              "Balanced accuracy"
            ],
            "rows": [
              [
                "Expanded AdaBoost",
                "86 / 184",
                "46.7%",
                "45.4%"
              ],
              [
                "Fixed AdaBoost 25",
                "94 / 184",
                "51.1%",
                "50.0%"
              ],
              [
                "Fixed selected tree",
                "88 / 184",
                "47.8%",
                "47.4%"
              ],
              [
                "Training prior",
                "63 / 184",
                "34.2%",
                "31.9%"
              ]
            ]
          },
          {
            "kind": "viz",
            "name": "expandedAdaBoost"
          },
          {
            "kind": "paragraph",
            "text": "The explorer also includes a binary AdaBoost model trained on exactly the same labels, features and recordings as logistic regression and binary Naive Bayes. That comparison isolates the model choice more clearly. Its higher or lower accuracy cannot be compared directly with the harder three-state task."
          },
          {
            "kind": "paragraph",
            "text": "The paired-group sensitivity table resamples saved prediction errors in whole held-out groups. It describes uncertainty conditional on these fitted predictions; it does not refit the entire search and is not a promise of future performance. Every expanded approach and fixed reference remains visible, even when a larger search performs worse."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "All held-out predictions",
                "href": "/research/regression_adaboost_expansion_v1/all_classification_predictions.csv"
              },
              {
                "label": "Errors with species, quality and duration",
                "href": "/research/regression_adaboost_expansion_v1/error_review.csv"
              },
              {
                "label": "Errors by recorded state",
                "href": "/research/regression_adaboost_expansion_v1/errors_by_recorded_state.csv"
              },
              {
                "label": "Chosen settings by fold",
                "href": "/research/regression_adaboost_expansion_v1/selected_settings.csv"
              },
              {
                "label": "Paired differences and uncertainty",
                "href": "/research/regression_adaboost_expansion_v1/paired_group_sensitivity.csv"
              },
              {
                "label": "Recorded fitting warnings",
                "href": "/research/regression_adaboost_expansion_v1/fit_warnings.csv"
              }
            ]
          }
        ]
      },
      {
        "label": "Precision & Recall",
        "title": "Finding more of the recordings we miss",
        "lead": "A higher overall score does not always mean fewer missed Texas recordings. Here we change what the training process rewards and examine the consequences.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "We tested eight logistic settings and sixteen AdaBoost settings, including class weighting. Each candidate was compared at 33 decision thresholds. Five outer folds kept locations separate; a second experiment kept both species and locations separate. Three inner folds chose the parameters and threshold without access to the outer labels."
          },
          {
            "kind": "paragraph",
            "text": "The accuracy-focused logistic model correctly predicts 138 of 184 recordings (75.0%), compared with 136 (73.9%) for the earlier fixed logistic model. That is two additional correct predictions, not a confirmed breakthrough: Texas recall slips from 32.1% to 30.2%. Training logistic regression for balanced recall finds 43.4% of Texas recordings, but overall accuracy falls to 66.8%. No tested configuration reaches 88% accuracy."
          },
          {
            "kind": "paragraph",
            "text": "AdaBoost shows the same tension. Its accuracy-focused version reaches 70.7% accuracy but finds only 7.5% of Texas recordings. Rewarding balanced recall raises that recall to 47.2%, with 54.9% accuracy and 31.3% precision. When both species and locations are unfamiliar, recall can reach 62.3%, but precision is only 32.4%. More detections are useful only if the false alarms are acceptable."
          },
          {
            "kind": "viz",
            "name": "precisionRecall"
          },
          {
            "kind": "figure",
            "file": "precision_recall_v1/precision_recall.png",
            "caption": "Precision and recall from complete held-out development predictions. All three training goals are reported, including poorer outcomes. Nearby points can overlap."
          },
          {
            "kind": "table",
            "caption": "Binary TX versus CA/AZ; precision and recall refer to Texas. These are exploratory development comparisons.",
            "head": [
              "Grouping",
              "Model",
              "Training goal",
              "Accuracy",
              "Precision",
              "Recall",
              "Balanced recall"
            ],
            "rows": [
              [
                "Locations",
                "AdaBoost",
                "Accuracy",
                "70.7%",
                "44.4%",
                "7.5%",
                "51.9%"
              ],
              [
                "Locations",
                "AdaBoost",
                "Balanced recall",
                "54.9%",
                "31.2%",
                "47.2%",
                "52.6%"
              ],
              [
                "Locations",
                "AdaBoost",
                "Macro F1",
                "62.5%",
                "35.2%",
                "35.8%",
                "54.6%"
              ],
              [
                "Locations",
                "Logistic",
                "Accuracy",
                "75.0%",
                "64.0%",
                "30.2%",
                "61.7%"
              ],
              [
                "Locations",
                "Logistic",
                "Balanced recall",
                "66.8%",
                "42.6%",
                "43.4%",
                "59.9%"
              ],
              [
                "Locations",
                "Logistic",
                "Macro F1",
                "69.0%",
                "45.5%",
                "37.7%",
                "59.7%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Accuracy",
                "63.0%",
                "24.1%",
                "13.2%",
                "48.2%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Balanced recall",
                "51.6%",
                "32.4%",
                "62.3%",
                "54.8%"
              ],
              [
                "Species + locations",
                "AdaBoost",
                "Macro F1",
                "56.5%",
                "29.2%",
                "35.8%",
                "50.4%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Accuracy",
                "66.8%",
                "27.8%",
                "9.4%",
                "49.8%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Balanced recall",
                "61.4%",
                "35.5%",
                "41.5%",
                "55.5%"
              ],
              [
                "Species + locations",
                "Logistic",
                "Macro F1",
                "64.7%",
                "40.6%",
                "49.1%",
                "60.0%"
              ]
            ]
          },
          {
            "kind": "note",
            "title": "What changed, and what did not",
            "text": "This follow-up changes the model settings and the threshold for calling a recording Texas. It keeps the target and recordings unchanged. It does not improve the numeric regression result or establish biodiversity accuracy. Failed AdaBoost training candidates are recorded and excluded using training results only."
          },
          {
            "kind": "paragraph",
            "text": "The same development recordings have now informed several experiments. These results guide the next study, but cannot serve as a fresh confirmation. More useful data would cover the same species across all three states, several independent sites and recordists, and comparable seasons. New recordings should be deduplicated and reserved by site before tuning. Unrelated audio alone would not resolve this geographic question."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "All scores",
                "href": "/research/precision_recall_v1/summary.csv"
              },
              {
                "label": "Held-out predictions",
                "href": "/research/precision_recall_v1/predictions.csv"
              },
              {
                "label": "Selected settings and thresholds",
                "href": "/research/precision_recall_v1/selected_settings.csv"
              },
              {
                "label": "Complete source code",
                "href": "/research/precision_recall_v1/recall_search.py"
              },
              {
                "label": "Protocol",
                "href": "/research/precision_recall_v1/protocol.json"
              },
              {
                "label": "Failed training candidates",
                "href": "/research/precision_recall_v1/failed_candidates.json"
              }
            ]
          }
        ]
      },
      {
        "label": "Bird Benchmark",
        "title": "From bird presence to species counts",
        "lead": "A separate bird-only test of what acoustic models can support.",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Bird monitoring begins with two distinct questions: is a bird audible, and how many named species can be heard? A model may answer the first well while still struggling with the second. We test these questions on annotated forest recordings rather than treating recording state as a biological label."
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression reaches 83.4% accuracy, 87.7% precision and 80.9% recall for annotated bird presence. AdaBoost reaches 87.0% accuracy, 87.8% precision and 88.3% recall. The training-majority baseline reaches 54.4%; the provided segmentation flag reaches 85.3%."
          },
          {
            "kind": "paragraph",
            "text": "The exploratory feature follow-up uses the same outer site folds. Feature-focused AdaBoost reaches 85.1% accuracy, 83.8% precision and 90.0% recall. Nonlinear logistic reaches 81.9% accuracy, 83.2% precision and 83.5% recall. Eight nonlinear logistic settings learn a curved feature representation inside training folds. Twelve AdaBoost settings compare spectral, segment and combined feature groups. This follow-up was designed after examining the first results, so it is not a new independent confirmation."
          },
          {
            "kind": "viz",
            "name": "birdPresence"
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/bird_benchmark.png",
            "caption": "All 645 clips are included. Classification measures annotated bird presence; regression measures annotated species counts. The dashed 90% line is a reference, not a selection rule."
          },
          {
            "kind": "paragraph",
            "text": "Ridge predicts annotated species counts with RMSE 0.878, MAE 0.680 and R² 0.440; Poisson has RMSE 0.948, MAE 0.765 and R² 0.348. The training-mean RMSE is 1.178. Ridge produces 6 negative count predictions; Poisson stays nonnegative."
          },
          {
            "kind": "heading",
            "text": "What did the models learn from?"
          },
          {
            "kind": "paragraph",
            "text": "The H. J. Andrews forest benchmark supplies 645 ten-second recordings represented by 259 acoustic and segmentation features, with 19 bird-species labels. We combine those labels into bird presence and sum them for annotated richness. There are 351 positive clips and 294 with no named bird annotation. Location and all species labels are excluded from the predictors."
          },
          {
            "kind": "paragraph",
            "text": "Five outer folds hold out whole location groups. Three inner folds choose regularization, class weighting, AdaBoost depth and learning rate, and the decision threshold. Eight logistic and six AdaBoost configurations are compared; Ridge searches six penalties and Poisson four. Every clip receives a prediction from a model that did not train on its location."
          },
          {
            "kind": "figure",
            "file": "hja_birds_v1/site_transfer.png",
            "caption": "Accuracy at each held-out location. These locations share a single forest benchmark, so this is not a test across continents or habitat types."
          },
          {
            "kind": "note",
            "title": "Where the evidence stops",
            "text": "This is a bird-presence benchmark, not a replacement score for the California–Arizona–Texas classifier. The features were supplied by the benchmark: upstream segmentation and codebook fitting were not rebuilt inside our folds. The result therefore evaluates downstream models on provided representations, not a fully independent end-to-end audio system. Absence of an annotation is not proof that a bird is ecologically absent."
          },
          {
            "kind": "paragraph",
            "text": "The original paper describes 13 sites, while the downloaded feature table contains 12 distinct location codes. We use and report those 12 groups. The mirror also contains an outdated text description; our sample and label counts come from the actual file. Site-bootstrap intervals resample saved predictions and do not refit models; they describe sensitivity to these sites."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Presence scores",
                "href": "/research/hja_birds_v1/presence_summary.csv"
              },
              {
                "label": "Richness scores",
                "href": "/research/hja_birds_v1/richness_summary.csv"
              },
              {
                "label": "Presence predictions",
                "href": "/research/hja_birds_v1/presence_predictions.csv"
              },
              {
                "label": "Richness predictions",
                "href": "/research/hja_birds_v1/richness_predictions.csv"
              },
              {
                "label": "Settings and thresholds",
                "href": "/research/hja_birds_v1/selected_settings.csv"
              },
              {
                "label": "Site sensitivity",
                "href": "/research/hja_birds_v1/site_bootstrap.csv"
              },
              {
                "label": "Protocol",
                "href": "/research/hja_birds_v1/protocol.json"
              },
              {
                "label": "Complete source",
                "href": "/research/hja_birds_v1/bird_presence.py"
              },
              {
                "label": "Dataset paper",
                "href": "https://malea.winkler.site/Publications/mlsp2013ma.pdf"
              },
              {
                "label": "Mulan source",
                "href": "https://mulan.sourceforge.net/datasets-mlc.html"
              },
              {
                "label": "Feature follow-up scores",
                "href": "/research/hja_features_v1/summary.csv"
              },
              {
                "label": "Feature follow-up predictions",
                "href": "/research/hja_features_v1/presence_predictions.csv"
              },
              {
                "label": "Feature follow-up source",
                "href": "/research/hja_features_v1/bird_feature_search.py"
              },
              {
                "label": "Executed bird notebook",
                "href": "/research/hja_birds_v1/11_Bird_presence_and_richness.ipynb"
              }
            ]
          }
        ]
      },
      {
        "label": "Error Perspective",
        "title": "What improves, and for whom?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The increase from 136 to 138 correct regional predictions consists of 6 corrected errors and 4 new errors. It is a net gain of two recordings, not a uniform improvement. The state-by-state comparison shows who gains and who loses. These are retrospective development diagnostics."
          },
          {
            "kind": "figure",
            "file": "regional_perspective_v1/error_perspective.png",
            "caption": "Left: binary TX versus CA/AZ decisions broken down by actual state. Right: numeric prediction errors across four equally sized ranges of observed spectral centroid. All 184 development recordings are retained."
          },
          {
            "kind": "table",
            "caption": "The same recordings, before and after threshold/candidate tuning",
            "head": [
              "Actual state",
              "Recordings",
              "Fixed accuracy",
              "Tuned accuracy",
              "Errors corrected",
              "New errors"
            ],
            "rows": [
              [
                "AZ",
                "66",
                "92.4%",
                "93.9%",
                "3",
                "2"
              ],
              [
                "CA",
                "65",
                "89.2%",
                "92.3%",
                "2",
                "0"
              ],
              [
                "TX",
                "53",
                "32.1%",
                "30.2%",
                "1",
                "2"
              ]
            ]
          },
          {
            "kind": "paragraph",
            "text": "A high R² shows that the linear model captures much of the spread in spectral centroid. It does not mean every bird recording is predicted precisely, and it does not measure species richness. Splitting its saved errors by frequency range makes those limits visible. These ranges describe errors; they were not used to train or select the model."
          },
          {
            "kind": "links",
            "links": [
              {
                "label": "Paired decisions",
                "href": "/research/regional_perspective_v1/paired_predictions.csv"
              },
              {
                "label": "Regional errors",
                "href": "/research/regional_perspective_v1/state_errors.csv"
              },
              {
                "label": "Numeric error ranges",
                "href": "/research/regional_perspective_v1/numeric_error_ranges.csv"
              },
              {
                "label": "Audit source",
                "href": "/research/regional_perspective_v1/regional_perspective.py"
              }
            ]
          }
        ]
      }
    ]
  }
};

// Bird-only regional follow-up; original chapter content is preserved.
const regionalComparisonPage: Page = {
  "label": "State Comparisons",
  "title": "Does the choice of bird recording state change the result?",
  "lead": "Three targets, the same recordings, and the same validation groups.",
  "blocks": [
    {
      "kind": "paragraph",
      "text": "California, Arizona and Texas are each compared with the other two states using all 184 development recordings and the same five outer folds. Three inner folds select model settings and, where specified, a decision threshold. The original 52-recording test set is not reopened. These are exploratory comparisons on previously examined development data, not new independent confirmation."
    },
    {
      "kind": "figure",
      "file": "regional_comparison_v1/regional_comparison.png",
      "caption": "Accuracy-selected logistic and AdaBoost models against a training-majority baseline, with identical outer folds for all three targets."
    },
    {
      "kind": "table",
      "caption": "Locations. Model settings and thresholds are chosen using inner-fold accuracy.",
      "head": [
        "Target",
        "Model",
        "Correct",
        "Accuracy",
        "Precision",
        "Target recall",
        "Other recall"
      ],
      "rows": [
        [
          "CA",
          "AdaBoost",
          "126/184",
          "68.5%",
          "58.5%",
          "36.9%",
          "85.7%"
        ],
        [
          "CA",
          "Logistic",
          "120/184",
          "65.2%",
          "51.3%",
          "30.8%",
          "84.0%"
        ],
        [
          "CA",
          "Training majority",
          "119/184",
          "64.7%",
          "0.0%",
          "0.0%",
          "100.0%"
        ],
        [
          "AZ",
          "AdaBoost",
          "115/184",
          "62.5%",
          "46.9%",
          "34.8%",
          "78.0%"
        ],
        [
          "AZ",
          "Logistic",
          "110/184",
          "59.8%",
          "43.3%",
          "39.4%",
          "71.2%"
        ],
        [
          "AZ",
          "Training majority",
          "118/184",
          "64.1%",
          "0.0%",
          "0.0%",
          "100.0%"
        ],
        [
          "TX",
          "AdaBoost",
          "130/184",
          "70.7%",
          "44.4%",
          "7.5%",
          "96.2%"
        ],
        [
          "TX",
          "Logistic",
          "138/184",
          "75.0%",
          "64.0%",
          "30.2%",
          "93.1%"
        ],
        [
          "TX",
          "Training majority",
          "131/184",
          "71.2%",
          "0.0%",
          "0.0%",
          "100.0%"
        ]
      ]
    },
    {
      "kind": "table",
      "caption": "Species + locations. Model settings and thresholds are chosen using inner-fold accuracy.",
      "head": [
        "Target",
        "Model",
        "Correct",
        "Accuracy",
        "Precision",
        "Target recall",
        "Other recall"
      ],
      "rows": [
        [
          "CA",
          "AdaBoost",
          "123/184",
          "66.8%",
          "54.0%",
          "41.5%",
          "80.7%"
        ],
        [
          "CA",
          "Logistic",
          "116/184",
          "63.0%",
          "47.2%",
          "38.5%",
          "76.5%"
        ],
        [
          "CA",
          "Training majority",
          "119/184",
          "64.7%",
          "0.0%",
          "0.0%",
          "100.0%"
        ],
        [
          "AZ",
          "AdaBoost",
          "116/184",
          "63.0%",
          "46.4%",
          "19.7%",
          "87.3%"
        ],
        [
          "AZ",
          "Logistic",
          "108/184",
          "58.7%",
          "41.1%",
          "34.8%",
          "72.0%"
        ],
        [
          "AZ",
          "Training majority",
          "118/184",
          "64.1%",
          "0.0%",
          "0.0%",
          "100.0%"
        ],
        [
          "TX",
          "AdaBoost",
          "116/184",
          "63.0%",
          "24.1%",
          "13.2%",
          "83.2%"
        ],
        [
          "TX",
          "Logistic",
          "123/184",
          "66.8%",
          "27.8%",
          "9.4%",
          "90.1%"
        ],
        [
          "TX",
          "Training majority",
          "131/184",
          "71.2%",
          "0.0%",
          "0.0%",
          "100.0%"
        ]
      ]
    },
    {
      "kind": "paragraph",
      "text": "A model can obtain respectable accuracy by calling nearly every recording “other state.” Target recall measures the fraction of that state found; other recall measures the fraction of the remaining states correctly rejected. Precision is the fraction of positive predictions that are correct. For the majority baseline, no positive predictions are made and precision is reported as zero by convention."
    },
    {
      "kind": "paragraph",
      "text": "The download retains every result: fixed-threshold accuracy, tuned-threshold accuracy, balanced recall and macro-F1 objectives. Eight logistic settings and sixteen AdaBoost settings are compared. All preprocessing is fitted within training folds. Choosing a favorable state after reviewing these scores would not make that result a new confirmatory test."
    },
    {
      "kind": "heading",
      "text": "Can these recordings identify bird species?"
    },
    {
      "kind": "paragraph",
      "text": "There are 108 species in the regional development cohort, and 63 occur only once. Eighteen species, accounting for 64 recordings, appear at three or more locations; only one species appears at five locations. A five-fold location-independent closed-set classifier across all species is therefore unsupported. No easy species were selected using model scores. A stronger species study requires more independent recordings per species. HJA bird presence remains a separate task; its accuracy does not measure species identification."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "All metrics and objectives",
          "href": "/research/regional_comparison_v1/all_metrics.csv"
        },
        {
          "label": "Species recording support",
          "href": "/research/regional_comparison_v1/species_support.csv"
        },
        {
          "label": "Reproducible comparison source",
          "href": "/research/regional_comparison_v1/regional_comparison.py"
        },
        {
          "label": "Full results and interpretation",
          "href": "/research/regional_comparison_v1/results.md"
        }
      ]
    }
  ]
};
for (const chapter of ["Regression", "AdaBoost", "Conclusions"]) {
  researchChapters[chapter].pages.push(regionalComparisonPage);
}

// Expanded-data experiment; earlier chapter content is retained.
const moreBirdDataPage: Page = {
  "label": "More Bird Data",
  "title": "Does a larger bird dataset improve performance?",
  "lead": "New recordings, matched test sets, and explicit species support.",
  "blocks": [
    {
      "kind": "paragraph",
      "text": "To test whether the small dataset constrained performance, we collected 1,270 usable new recordings from California, Arizona and Texas, then added 858 global recordings for the species question. The combined species collection contains 2,128 recordings. All recordings come from Xeno-canto, with source and license metadata retained. Previously downloaded recording IDs are excluded."
    },
    {
      "kind": "heading",
      "text": "A direct test of adding regional recordings"
    },
    {
      "kind": "paragraph",
      "text": "Both training conditions predict the same new recordings. The smaller condition uses the original development data after removing any recordings in the held-out spatial cells. The augmented condition adds the new training recordings. Model settings are fixed, and imputation and scaling are fitted inside each training subset. These accuracies should not be compared directly with earlier scores from a different evaluation population."
    },
    {
      "kind": "table",
      "caption": "Pooled predictions from five spatially grouped folds; each new regional recording is held out once.",
      "head": [
        "State",
        "Model",
        "Training data",
        "Accuracy",
        "Precision",
        "Recall"
      ],
      "rows": [
        [
          "AZ",
          "AdaBoost",
          "Original development",
          "61.3%",
          "56.8%",
          "32.8%"
        ],
        [
          "AZ",
          "Logistic",
          "Original development",
          "60.7%",
          "56.4%",
          "29.0%"
        ],
        [
          "AZ",
          "Training majority",
          "Original development",
          "58.0%",
          "0.0%",
          "0.0%"
        ],
        [
          "CA",
          "AdaBoost",
          "Original development",
          "61.4%",
          "51.5%",
          "33.4%"
        ],
        [
          "CA",
          "Logistic",
          "Original development",
          "59.7%",
          "48.1%",
          "30.4%"
        ],
        [
          "CA",
          "Training majority",
          "Original development",
          "60.6%",
          "0.0%",
          "0.0%"
        ],
        [
          "TX",
          "AdaBoost",
          "Original development",
          "67.8%",
          "22.5%",
          "30.1%"
        ],
        [
          "TX",
          "Logistic",
          "Original development",
          "71.0%",
          "25.0%",
          "28.0%"
        ],
        [
          "TX",
          "Training majority",
          "Original development",
          "81.4%",
          "0.0%",
          "0.0%"
        ],
        [
          "AZ",
          "AdaBoost",
          "Original plus new",
          "63.7%",
          "60.2%",
          "40.4%"
        ],
        [
          "AZ",
          "Logistic",
          "Original plus new",
          "63.5%",
          "59.0%",
          "42.9%"
        ],
        [
          "AZ",
          "Training majority",
          "Original plus new",
          "58.0%",
          "0.0%",
          "0.0%"
        ],
        [
          "CA",
          "AdaBoost",
          "Original plus new",
          "64.5%",
          "57.2%",
          "39.0%"
        ],
        [
          "CA",
          "Logistic",
          "Original plus new",
          "64.7%",
          "57.5%",
          "39.8%"
        ],
        [
          "CA",
          "Training majority",
          "Original plus new",
          "60.6%",
          "0.0%",
          "0.0%"
        ],
        [
          "TX",
          "AdaBoost",
          "Original plus new",
          "81.3%",
          "48.7%",
          "8.1%"
        ],
        [
          "TX",
          "Logistic",
          "Original plus new",
          "81.0%",
          "41.9%",
          "5.5%"
        ],
        [
          "TX",
          "Training majority",
          "Original plus new",
          "81.4%",
          "0.0%",
          "0.0%"
        ]
      ]
    },
    {
      "kind": "paragraph",
      "text": "On these matched new recordings, logistic accuracy rises from 59.7% to 64.7% for California and from 60.7% to 63.5% for Arizona. Texas accuracy reaches 81.0%, but the majority baseline is 81.4% and Texas recall is only 5.5%. Descriptive spatial-bootstrap intervals include zero for the Arizona gains and for California AdaBoost; the California logistic interval is positive. More data help some comparisons, but high accuracy from predicting the majority class is not evidence of useful Texas detection."
    },
    {
      "kind": "heading",
      "text": "Separating training-set size from test-set difficulty"
    },
    {
      "kind": "paragraph",
      "text": "The regional learning curves use 184, 500 and all available new training recordings. Every point predicts the same held-out recordings with the same features and model settings. Three seeded nested subsets show sensitivity to which training examples are available. The shaded range is variation across those subsets, not a confidence interval. The regional-only species panel uses its own supported species roster."
    },
    {
      "kind": "figure",
      "file": "expanded_birds_v1/learning_curves.png",
      "caption": "Learning curves on the new regional collection. More data are evaluated against the same test recordings, so changes cannot be explained by choosing an easier test subset."
    },
    {
      "kind": "heading",
      "text": "More recordings per bird species"
    },
    {
      "kind": "paragraph",
      "text": "For species identification, the global supplemented collection supports 105 of the original 108 species under a rule set before fitting: at least ten usable recordings from at least five spatial cells. All qualifying species are retained. Training uses two, five or all available examples per species, while the roster and held-out recordings stay fixed. Precision and recall are macro averages, giving every species equal weight."
    },
    {
      "kind": "figure",
      "file": "expanded_species_v1/learning_curves.png",
      "caption": "Focal-species identification with global supplements. This is closed-set classification of the labelled focal species, not detection of every bird audible in a soundscape."
    },
    {
      "kind": "table",
      "caption": "Mean pooled out-of-fold metrics across three training-subset seeds; these seeds reuse the same test recordings.",
      "head": [
        "Model",
        "Training per species",
        "Accuracy",
        "Macro precision",
        "Macro recall"
      ],
      "rows": [
        [
          "AdaBoost",
          "2",
          "3.0%",
          "5.6%",
          "3.0%"
        ],
        [
          "Logistic",
          "2",
          "8.4%",
          "10.3%",
          "8.4%"
        ],
        [
          "Training majority",
          "2",
          "1.0%",
          "0.0%",
          "1.0%"
        ],
        [
          "AdaBoost",
          "5",
          "4.7%",
          "8.0%",
          "4.6%"
        ],
        [
          "Logistic",
          "5",
          "13.4%",
          "14.9%",
          "13.4%"
        ],
        [
          "Training majority",
          "5",
          "1.0%",
          "0.0%",
          "1.0%"
        ],
        [
          "AdaBoost",
          "All",
          "8.4%",
          "10.8%",
          "8.4%"
        ],
        [
          "Logistic",
          "All",
          "20.8%",
          "21.2%",
          "20.7%"
        ],
        [
          "Training majority",
          "All",
          "0.3%",
          "0.0%",
          "0.3%"
        ]
      ]
    },
    {
      "kind": "heading",
      "text": "What this experiment can establish"
    },
    {
      "kind": "paragraph",
      "text": "On the expanded species roster, Logistic accuracy changes from 8.4% with two training recordings per species to 20.8% with all available training recordings. The final macro precision is 21.2% and macro recall is 20.7%. These comparisons use the same species and test recordings at every training size."
    },
    {
      "kind": "paragraph",
      "text": "On the expanded species roster, AdaBoost accuracy changes from 3.0% with two training recordings per species to 8.4% with all available training recordings. The final macro precision is 10.8% and macro recall is 8.4%. These comparisons use the same species and test recordings at every training size."
    },
    {
      "kind": "paragraph",
      "text": "Uniform random guessing among these 105 supported species would have expected accuracy 0.95%. The separately fitted training-majority baseline is shown in the table."
    },
    {
      "kind": "paragraph",
      "text": "A gain on matched test recordings supports the value of additional training examples for this collection. It does not establish that dataset size is the only limitation. These are curated focal-bird clips, spatial cells can share recordists, and model settings remain fixed to isolate data quantity. The supplied acoustic indices and MFCC summaries may omit useful species information. The original 52-recording test set remains unopened, and the larger species result applies only to the disclosed supported roster."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "Regional learning-curve metrics",
          "href": "/research/expanded_birds_v1/learning_summary.csv"
        },
        {
          "label": "Original versus augmented training",
          "href": "/research/expanded_birds_v1/augmentation_summary.csv"
        },
        {
          "label": "Species learning-curve metrics",
          "href": "/research/expanded_species_v1/learning_summary.csv"
        },
        {
          "label": "Per-species precision and recall",
          "href": "/research/expanded_species_v1/species_class_metrics.csv"
        },
        {
          "label": "All original species: recording support",
          "href": "/research/expanded_species_v1/usable_species_support.csv"
        },
        {
          "label": "Full collection and results report",
          "href": "/research/expanded_species_v1/Expanded-Bird-Results.txt"
        }
      ]
    }
  ]
};
for (const chapter of ["Regression", "AdaBoost", "Biodiversity", "Conclusions"]) {
  researchChapters[chapter].pages.push(moreBirdDataPage);
}

Object.assign(researchChapters, part5Chapters);
researchChapters.Biodiversity.pages.push(part5Biodiversity);
researchChapters.Generalization.pages.push(part5Comparison);
researchChapters.Conclusions.pages.push(part5Conclusions, part5QA);

const historicalFindings = researchChapters.Conclusions.pages[0];
researchChapters.Conclusions.pages[0] = { ...part5Conclusions, label: "Findings" };
researchChapters.Conclusions.pages.push({ ...historicalFindings, label: "Historical Findings", title: "Historical synthesis before Part5" });
researchChapters.Conclusions.pages[2].title = "Historical research answers (before the Part5 extensions)";

for (const chapter of ["GradientBoosting", "XGBoost", "Generalization", "Conclusions"]) {
  researchChapters[chapter].pages.push(regionalImprovementPage);
}

for (const chapter of ["XGBoost", "Generalization", "Conclusions"]) {
  researchChapters[chapter].pages.push(birdnetRefinementPage);
}

for (const chapter of ["AdaBoost", "GradientBoosting", "XGBoost", "Generalization", "Conclusions"]) {
  researchChapters[chapter].pages.push(birdnetClassifierPage);
}
