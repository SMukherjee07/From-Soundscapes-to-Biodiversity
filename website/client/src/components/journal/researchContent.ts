type Block =
  | { kind: 'paragraph' | 'heading'; text: string }
  | { kind: 'note'; title: string; text: string }
  | { kind: 'figure'; file: string; caption: string; collapsed?: boolean }
  | { kind: 'table'; caption: string; head: string[]; rows: string[][] }
  | { kind: 'links'; links: { label: string; href: string }[] }
  | { kind: 'viz'; name: string };
type Page = { label: string; title: string; lead?: string; blocks: Block[] };
type ResearchChapter = { stage: string; pages: Page[] };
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
      }
    ]
  },
  "Biodiversity": {
    "stage": "Study B · engineering pilot · biological scoring pending",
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
    "stage": "PART 4 · STUDY A · ACOUSTIC RECONSTRUCTION + BINARY REGION",
    "pages": [
      {
        "label": "Overview",
        "title": "What can a straight line tell us about sound?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Linear regression predicts a continuous quantity. Here the target is spectral_centroid_mean_mean, the average spectral centroid in hertz: a measure of where the spectrum’s energy is centered. Five temporal measurements describe amplitude, temporal entropy and zero-crossing behavior. This asks which acoustic measurements carry overlapping information, one of the project’s original research questions."
          },
          {
            "kind": "paragraph",
            "text": "The predictors are temporal_entropy_mean, rms_mean_mean, rms_std_mean, zcr_mean_mean and zcr_std_mean. Spectral centroid, bandwidth, rolloff, spectral entropy, MFCCs and spectral indices are excluded from this regression. Zero-crossing rate and spectral centroid are physically related, but neither is a deterministic formula for the other in general audio. Predicting one from the other is acoustic reconstruction, not ecological validation."
          },
          {
            "kind": "figure",
            "file": "part4_v1/linear_explained.png",
            "caption": "Illustration, not study data: linear regression chooses an intercept and coefficients to minimize squared residuals.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression answers a two-class question: is this recording from Texas (is_texas = 1), or from California/Arizona (0)? This fixed geographic contrast tests regional discrimination. It does not separate species, measure habitat quality or imply that California and Arizona are ecologically identical."
          },
          {
            "kind": "paragraph",
            "text": "A linear score z = intercept + Σ βⱼxⱼ becomes p = 1/(1+exp(−z)) through the sigmoid. The fixed threshold is 0.5: probabilities above it predict Texas; below it predict California/Arizona. At an exact tie, this scikit-learn classifier selects class 0. The threshold is never optimized on test labels."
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
          }
        ]
      },
      {
        "label": "Data Prep",
        "title": "Two targets, one traceable partition",
        "blocks": [
          {
            "kind": "note",
            "title": "A reused test, disclosed",
            "text": "The fixed 52-recording test was first evaluated on November 1, 2026. Part 4 is a post-test exploratory extension. New settings were chosen only on the 184 development recordings and frozen before this additional scoring, but that does not undo prior knowledge of the test. These are legacy-test comparisons, not fresh prospective estimates. No settings were changed after these scores were observed."
          },
          {
            "kind": "paragraph",
            "text": "The corrected cohort remains 236 recordings: 184 development (CA 65, AZ 66, TX 53) and 52 legacy test (CA 20, AZ 13, TX 19). The original five-fold StratifiedGroupKFold split used shuffle=True and seed 42, with its first fold reserved. We reuse its exact manifest; no reshuffling creates a supposedly fresh test."
          },
          {
            "kind": "paragraph",
            "text": "Recordings and exact-coordinate groups are disjoint across development and test. All windows derived from a recording stay with that recording. Inside development, five StratifiedGroupKFold folds use seed 5612 and the original three-state labels for stratification. Every transformer is fitted anew on the training side of each fold. Group separation prevents exact-location leakage but not shared species, recordists or nearby sites."
          },
          {
            "kind": "paragraph",
            "text": "For classification, the predictors are the same 50 numeric acoustic measurements as Part 3. IDs, partition, location, state, species and the derived is_texas label are excluded from inputs. Inputs are finite; a training-median imputer is retained in each pipeline for reproducibility. There are no categorical predictors to one-hot encode. State is a supervised target, not an encoded input."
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
            "text": "Linear regression uses only the five prespecified temporal inputs; its numeric target is never also an input. Median imputation and standardization are fitted on development training rows, followed by LinearRegression with an intercept. Standardization changes coefficient units, so reported coefficients are converted back to original units."
          },
          {
            "kind": "paragraph",
            "text": "Logistic regression uses all 50 acoustic predictors, training-median imputation, StandardScaler and L2 regularization. Candidate C values are 0.01, 0.1, 1 and 10; mean-fold macro-F1 selects C = 0.1. Macro-F1 balances attention to the two classes, rather than rewarding only the larger CA/AZ group. The resulting selected validation score is not an unbiased performance estimate."
          },
          {
            "kind": "paragraph",
            "text": "The binary Naive Bayes comparator is refitted on precisely the same rows, features and binary labels. It retains the Part 3 method: five training-derived quantile bins per feature, one-hot bin tokens, MultinomialNB with alpha = 1 and empirical class priors. Its fixed historical settings are not newly tuned for the binary outcome. Comparing this binary accuracy to historical three-state accuracy would be misleading."
          }
        ]
      },
      {
        "label": "Code",
        "title": "Reproduce the prediction, inspect the evidence",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Run the notebook from the repository root or research/notebooks. The complete companion module separates development selection from evaluation. The freeze records versions, exact inputs and their SHA-256 hashes; evaluation refuses changed inputs. Existing artifacts are reused. To independently rerun, choose a new output directory; do not delete the historical record."
          },
          {
            "kind": "paragraph",
            "text": "Command sequence: python research/src/supervised/part4.py select, then python research/src/supervised/part4.py evaluate. The first command fits only development folds; the second verifies the freeze before opening the legacy test. Both notebooks contain executable loading, fitting/reporting, coefficient interpretation and figure inspection cells."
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
          }
        ]
      },
      {
        "label": "Results",
        "title": "Strong acoustic reconstruction, modest regional discrimination",
        "blocks": [
          {
            "kind": "note",
            "title": "A reused test, disclosed",
            "text": "The fixed 52-recording test was first evaluated on November 1, 2026. Part 4 is a post-test exploratory extension. New settings were chosen only on the 184 development recordings and frozen before this additional scoring, but that does not undo prior knowledge of the test. These are legacy-test comparisons, not fresh prospective estimates. No settings were changed after these scores were observed."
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
            "text": "The training-mean baseline predicts one development-derived centroid for every test recording. Linear regression reduces its RMSE from 1017.0 to 259.1 Hz. Development-fold RMSE ranges from 279.2 to 413.7 Hz. The high R² is consistent with related acoustic measurements carrying shared frequency information. It does not show that sound predicts biodiversity."
          },
          {
            "kind": "paragraph",
            "text": "Holding the other four predictors fixed, a 0.01 increase in mean zero-crossing rate corresponds to a 92.04 Hz increase in predicted centroid (coefficient 9204.01 Hz per unit fraction). A 0.1 increase in temporal entropy corresponds to a 23.38 Hz decrease (−233.78 Hz per unit entropy). These conditional associations are not causal effects. Correlated inputs and the selected recording sample limit generalization; no negative centroid predictions occurred in this test."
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
            "text": "Logistic regression matches the majority-class baseline at 63.46% accuracy, while distinguishing some Texas recordings. Binary NB is higher by 11.54 percentage points (six recordings). Logistic Brier score is 0.241, compared with 0.238 for the prior and 0.225 for NB; lower is better. The probabilities therefore do not justify strong confidence claims."
          },
          {
            "kind": "paragraph",
            "text": "The logistic ACI coefficient is −0.269 per training standard deviation, giving an odds ratio exp(−0.269) = 0.764. Holding the other standardized inputs fixed, one training-SD higher ACI multiplies Texas-versus-CA/AZ odds by 0.764, about 23.6% lower odds. This is not a 23.6 percentage-point probability change or evidence that ACI causes a region label."
          },
          {
            "kind": "paragraph",
            "text": "A paired bootstrap resamples the 34 test coordinate groups 2,000 times. The descriptive 95% interval for logistic-minus-NB accuracy is −22.8 to −1.8 percentage points. It describes variation within this reused sample and does not repair test reuse, sampling bias or unmeasured dependence."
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
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "Redundancy is evidence about measurements",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The linear result answers the question about correlated acoustic characteristics: temporal waveform measurements strongly reconstruct spectral centroid in this cohort. A compact description may preserve information that also appears in a larger acoustic feature set. Because both sides come from the same recording, this is an internal measurement relationship, not independent biological evidence."
          },
          {
            "kind": "paragraph",
            "text": "The binary result answers the question about reliable group discrimination more cautiously. A linear probability boundary misses most Texas examples, and its overall accuracy hides that weakness. Naive Bayes provides the stronger observed binary comparison, although this conclusion remains conditional on the chosen contrast and reused test."
          },
          {
            "kind": "paragraph",
            "text": "Future validation should reserve new independent recording groups before feature exploration, then test a frozen model once. A biodiversity regression additionally needs independently justified biological targets, adequate session-level support and careful control of recording effort. The Sapsucker Woods annotations remain a separate study; they are not added to these regional labels."
          }
        ]
      }
    ]
  },
  "AdaBoost": {
    "stage": "PART 4 · STUDY A · THREE-STATE BOOSTING",
    "pages": [
      {
        "label": "Overview",
        "title": "Can small rules add up to better regional evidence?",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "A decision stump is a tree with a single split. Alone it can only make a coarse distinction, such as whether one acoustic measurement crosses a threshold. AdaBoost builds stumps sequentially, increasing the emphasis on recordings the earlier rule misclassified. Bagging instead fits models on independently drawn bootstrap samples and aggregates their predictions."
          },
          {
            "kind": "figure",
            "file": "part4_v1/boosting_explained.png",
            "caption": "Conceptual diagram: sequential reweighting connects the stumps. Bagging does not use this error-driven sequence.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "This experiment uses scikit-learn 1.9.1’s discrete multiclass SAMME implementation with K = 3 states. Starting with equal row weights, each stump minimizes a weighted classification criterion. Its error ε is the total normalized weight of the rows it gets wrong. For 0 < ε < 2/3, its vote weight is α = η[ln((1−ε)/ε) + ln(K−1)], where η is the learning rate."
          },
          {
            "kind": "paragraph",
            "text": "Before fitting the next stump, incorrect rows are multiplied by exp(α), correct rows retain their weight, and all row weights are normalized. Larger positive α gives the stump a stronger vote. Prediction chooses the class with the largest sum of weights from stumps voting for it. A stump at or worse than the three-class random-guessing bound is rejected; perfect training classification stops the sequence. The binary half-log formula is not the implementation used here."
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
          }
        ]
      },
      {
        "label": "Data Prep",
        "title": "Keep the comparison on the same recordings",
        "blocks": [
          {
            "kind": "note",
            "title": "A reused test, disclosed",
            "text": "The fixed 52-recording test was first evaluated on November 1, 2026. Part 4 is a post-test exploratory extension. New settings were chosen only on the 184 development recordings and frozen before this additional scoring, but that does not undo prior knowledge of the test. These are legacy-test comparisons, not fresh prospective estimates. No settings were changed after these scores were observed."
          },
          {
            "kind": "paragraph",
            "text": "The corrected cohort remains 236 recordings: 184 development (CA 65, AZ 66, TX 53) and 52 legacy test (CA 20, AZ 13, TX 19). The original five-fold StratifiedGroupKFold split used shuffle=True and seed 42, with its first fold reserved. We reuse its exact manifest; no reshuffling creates a supposedly fresh test."
          },
          {
            "kind": "paragraph",
            "text": "Recordings and exact-coordinate groups are disjoint across development and test. All windows derived from a recording stay with that recording. Inside development, five StratifiedGroupKFold folds use seed 5612 and the original three-state labels for stratification. Every transformer is fitted anew on the training side of each fold. Group separation prevents exact-location leakage but not shared species, recordists or nearby sites."
          },
          {
            "kind": "paragraph",
            "text": "For classification, the predictors are the same 50 numeric acoustic measurements as Part 3. IDs, partition, location, state, species and the derived is_texas label are excluded from inputs. Inputs are finite; a training-median imputer is retained in each pipeline for reproducibility. There are no categorical predictors to one-hot encode. State is a supervised target, not an encoded input."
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
            "text": "AdaBoost predicts model_state with classes CA, AZ and TX, using the original 50 numeric predictors. It does not use the binary is_texas target from the logistic experiment. Its pipeline fits a median imputer on each training fold and a depth-1 DecisionTreeClassifier ensemble. Trees need no standard scaling. Because every predictor is already numeric, no categorical encoding step is required or fabricated."
          },
          {
            "kind": "paragraph",
            "text": "The baseline is the original selected Gini tree: max_depth = 3, min_samples_leaf = 5, ccp_alpha = 0, random_state = 42. Its saved 17/52 result is retained. The historical entropy comparator scored better, but selecting it now would change the baseline using test outcomes. No such reselection is made."
          }
        ]
      },
      {
        "label": "Code",
        "title": "Freeze the sequence before evaluating it",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "The complete Python module uses AdaBoostClassifier with depth-1 DecisionTreeClassifier stumps. It evaluates learning rates 0.05, 0.2, 0.5 and 1.0, and candidate round counts 10, 25, 50, 100 and 200. staged_predict generates development validation curves for rounds 1–200; after an early stop the final stage is carried forward. The actual round count is saved with each score."
          },
          {
            "kind": "paragraph",
            "text": "Mean grouped validation macro-F1 selects the model; ties prefer fewer rounds, then a smaller learning rate. Curves display validation accuracy for interpretability, not the selection objective. The selected configuration is 25 rounds with learning rate 1.0. Test accuracy never determines rounds, learning rate, preprocessing or stopping."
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
          }
        ]
      },
      {
        "label": "Results",
        "title": "Four additional correct recordings, with uncertainty",
        "blocks": [
          {
            "kind": "note",
            "title": "A reused test, disclosed",
            "text": "The fixed 52-recording test was first evaluated on November 1, 2026. Part 4 is a post-test exploratory extension. New settings were chosen only on the 184 development recordings and frozen before this additional scoring, but that does not undo prior knowledge of the test. These are legacy-test comparisons, not fresh prospective estimates. No settings were changed after these scores were observed."
          },
          {
            "kind": "figure",
            "file": "part4_v1/validation_rounds.png",
            "caption": "Five-fold development validation accuracy versus maximum rounds; shaded bands show fold SD, not confidence intervals. All four learning rates are shown.",
            "collapsed": false
          },
          {
            "kind": "paragraph",
            "text": "The selected 25-round, learning-rate-1 ensemble has mean development macro-F1 0.4923 and mean validation accuracy 51.08%. The 200-round, learning-rate-0.2 candidate has slightly higher validation accuracy but lower macro-F1, so it is not selected. These search scores are optimistic because the same folds chose the settings."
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
            "text": "AdaBoost exceeds the selected historical tree by four correct recordings, or 7.69 percentage points. Its balanced accuracy is 40.19% and macro-F1 is 0.399. The paired coordinate-group bootstrap gives a descriptive 95% interval of −7.3 to +23.5 percentage points for the accuracy difference, which includes no improvement. The apparent advantage is not strong evidence of a general improvement."
          },
          {
            "kind": "paragraph",
            "text": "The historical three-state Multinomial NB result remains 27/52 (51.92%). AdaBoost does not surpass that benchmark. The binary NB score on the Regression page uses a different target and must not appear in this three-class ranking."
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
          }
        ]
      },
      {
        "label": "Conclusions",
        "title": "Boosting cannot remove the sampling problem",
        "blocks": [
          {
            "kind": "paragraph",
            "text": "Combining small rules improves the observed score over the selected depth-3 tree, but fewer than half the test recordings are correctly classified. Sequential attention to difficult examples can reveal patterns; it can also amplify noise, unusual recording conditions or sampling artifacts. The validation curve shows why more rounds alone are not a solution."
          },
          {
            "kind": "paragraph",
            "text": "These results connect to the original questions about consistent group discrimination and geographic sampling. A region label summarizes a heterogeneous collection of birds, microphones, habitats and recording practices. Boosting cannot identify which of those mechanisms produced a useful split without additional evidence."
          },
          {
            "kind": "paragraph",
            "text": "A defensible next study would collect new independent groups, register the target and evaluation protocol first, and examine errors by species and recordist where metadata support it. Study B’s independent annotations are needed to move from acoustic differences toward biological inference. No number of regional stump votes constitutes a species-richness estimate."
          }
        ]
      }
    ]
  }
};
