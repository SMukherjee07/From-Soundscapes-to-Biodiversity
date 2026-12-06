import type { ResearchChapter, Page } from "./researchContent";
const content = {
  "chapters": {
    "GradientBoosting": {
      "stage": "Part5 · fixed105-species task · exploratory original holdout",
      "pages": [
        {
          "label": "Overview",
          "title": "Learning by adding small corrections",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Gradient boosting builds a running sum of trees. It begins with a simple starting prediction. Each new tree supplies a small correction to what the current collection misses: F_m(x)=F_(m−1)(x)+ηh_m(x). The learning rate η controls how much of each correction is accepted. A smaller rate usually requires more trees."
            },
            {
              "kind": "paragraph",
              "text": "The correction target follows the negative gradient of the chosen loss: the direction that reduces error. For half squared-error loss, that direction is the ordinary residual, observed value minus current prediction. Our 105-class classifier instead minimizes multiclass log-loss, so its corrections are class-specific differences between indicators and predicted probabilities, not ordinary numeric residuals of species names."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_explainers/gradient_boosting_running_sum.png",
              "caption": "Conceptual running sum of trees; this diagram contains no experimental accuracy values."
            },
            {
              "kind": "paragraph",
              "text": "A flexible collection can eventually memorize quirks of its training recordings. That is overfitting: training error may keep falling while error on withheld development recordings stops improving or rises. We therefore select learning rate, tree depth and tree count with spatial validation, before inspecting the test."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/GradientBoosting_validation_error.png",
              "caption": "Measured validation error as boosting stages are added, for learning rates 0.05/0.15 and depths 2/4. Curves summarize the three spatial folds; multiclass stages add class-specific trees."
            }
          ]
        },
        {
          "label": "Data Preparation",
          "title": "One label roster, one spatial split",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "The fixed target is the labelled focal bird: 105 possible species. The expanded collection contains 3,089 recordings. A spatially grouped split reserves 616 recordings for the exploratory test and 2,473 for development. Every species appears in both partitions; no spatial cell is shared. This cohort had been studied before, so its test remains exploratory. Recording contributors can overlap."
            },
            {
              "kind": "paragraph",
              "text": "Three spatially grouped folds inside development select settings using mean validation accuracy. Imputation, scaling and bin boundaries are fitted inside training folds. Latitude, longitude, recording duration and other metadata are excluded from the 50 acoustic predictors. Species eligibility and the split are fixed before scores; no class is removed because it is difficult."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/sample_data.png",
              "caption": "Example labelled recordings and acoustic measurements."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/train_data.png",
              "caption": "Training partition sample; the full split is downloadable."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/test_data.png",
              "caption": "Held-out partition sample; settings were fixed before its evaluation."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Expanded105-species feature dataset",
                  "href": "/research/part5_v1/data/expanded_species_105_features.csv"
                },
                {
                  "label": "Fixed train/test assignments",
                  "href": "/research/part5_v1/part5_species_v2/split.csv"
                },
                {
                  "label": "Class encoding and feature allowlist",
                  "href": "/research/part5_v1/part5_species_v2/protocol.json"
                }
              ]
            }
          ]
        },
        {
          "label": "Code",
          "title": "Reproduce the comparison",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Download the scripts and the feature dataset. The modelling README and CMD launcher document the existing local layout. Training selects settings; evaluation refuses a second test run. The audio-embedding extensions need separately installed encoders and the original licensed audio; neither weights nor audio are redistributed here."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "All Part5 code (ZIP)",
                  "href": "/research/part5_v1/part5-code.zip"
                },
                {
                  "label": "Modelling instructions",
                  "href": "/research/part5_v1/code/PART5-MODELING-README.txt"
                },
                {
                  "label": "Training and evaluation code",
                  "href": "/research/part5_v1/code/part5_models.py"
                },
                {
                  "label": "Saved-prediction verification",
                  "href": "/research/part5_v1/code/verify_part5_models.py"
                },
                {
                  "label": "Frozen external comparison code",
                  "href": "/research/part5_v1/code/external_compare.py"
                },
                {
                  "label": "Expanded feature dataset",
                  "href": "/research/part5_v1/data/expanded_species_105_features.csv"
                }
              ]
            }
          ]
        },
        {
          "label": "Results",
          "title": "Gradient boosting improves on AdaBoost in this feature benchmark",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Training-only validation selected depth 2, learning rate 0.15 and 105 boosting stages from a 150-stage budget. The implementation is histogram gradient boosting. On the fixed 616-recording test it reached 26.5% accuracy, against 14.9% for AdaBoost: a 11.5 percentage-point gain. The descriptive paired spatial interval for that gain is 8.5–14.9 points. Logistic regression remained higher at 30.7%; boosting did not win this benchmark."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/confusion_GradientBoosting.png",
              "caption": "Gradient boosting confusion matrix on the 616-recording exploratory holdout."
            },
            {
              "kind": "table",
              "caption": "Selected boosting settings and fixed-test accuracy",
              "head": [
                "Method",
                "Depth",
                "Learning rate",
                "Stages",
                "Accuracy"
              ],
              "rows": [
                [
                  "Gradient boosting",
                  "2",
                  "0.15",
                  "105",
                  "26.5%"
                ],
                [
                  "AdaBoost",
                  "3",
                  "0.5",
                  "136",
                  "14.9%"
                ]
              ]
            },
            {
              "kind": "paragraph",
              "text": "AdaBoost repeatedly increases the influence of difficult training examples, whereas gradient boosting fits corrections following a loss gradient. Both are sequential ensembles. Neither guarantees that more trees improve unseen recordings; the matched comparison holds the task and split constant."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Validation search",
                  "href": "/research/part5_v1/part5_species_v2/GradientBoosting_validation.csv"
                },
                {
                  "label": "Settings for all models",
                  "href": "/research/part5_v1/part5_species_v2/settings_summary.csv"
                },
                {
                  "label": "Confusion matrix CSV",
                  "href": "/research/part5_v1/part5_species_v2/confusion_GradientBoosting.csv"
                }
              ]
            }
          ]
        },
        {
          "label": "All Models",
          "title": "Every supervised method, with comparable tasks kept explicit",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Compare rows only within the same task and evaluation column. The original 616-recording test and the separate 350-recording external collection have different species support and sampling rules. A change between those columns is not a controlled effect of adding data. All models within each column see identical test recordings. External predictions retain 105 possible labels, although only 83 species have true examples."
            },
            {
              "kind": "table",
              "caption": "Closed-set focal-species classification: every current classifier",
              "head": [
                "Model",
                "Original test accuracy (616)",
                "External accuracy (350)",
                "External macro F1 (83 supported)"
              ],
              "rows": [
                [
                  "BirdNET",
                  "Not evaluated",
                  "77.1%",
                  "0.785"
                ],
                [
                  "AST",
                  "Not evaluated",
                  "47.1%",
                  "0.448"
                ],
                [
                  "GradientBoosting",
                  "26.5%",
                  "19.1%",
                  "0.176"
                ],
                [
                  "Logistic",
                  "30.7%",
                  "19.1%",
                  "0.187"
                ],
                [
                  "MLP",
                  "28.6%",
                  "18.3%",
                  "0.180"
                ],
                [
                  "XGBoost",
                  "23.5%",
                  "15.1%",
                  "0.140"
                ],
                [
                  "NaiveBayes",
                  "20.5%",
                  "10.9%",
                  "0.108"
                ],
                [
                  "AdaBoost",
                  "14.9%",
                  "7.1%",
                  "0.059"
                ],
                [
                  "DecisionTree",
                  "11.5%",
                  "4.0%",
                  "0.023"
                ],
                [
                  "TrainingMajority",
                  "3.6%",
                  "1.4%",
                  "0.000"
                ]
              ]
            },
            {
              "kind": "figure",
              "file": "part5_v1/external_comparison_v1/comparison.png",
              "caption": "Frozen models on the same external recordings. Intervals resample spatial cells and are descriptive."
            },
            {
              "kind": "paragraph",
              "text": "The feature-based neural network used 128 hidden units, regularization 0.1 and a 300-epoch budget; convergence warnings remain. AST uses a frozen AudioSet transformer and one central ten-second window, then a validation-selected classifier combining embeddings with acoustic measurements. BirdNET 2.4 uses mean embeddings from up to three short windows and a selected logistic classifier. Only training spatial folds choose these heads. BirdNET training-source overlap makes its 80.5% development validation score unsuitable as final generalization evidence."
            },
            {
              "kind": "paragraph",
              "text": "The external collection was reserved before its predictions: recordings dated 2024–2026,350 usable recordings,83 species and 291 spatial cells absent from the development collection. Forty-nine recordists overlap. The June 2023 BirdNET 2.4 release precedes the supplied recording dates, reducing one overlap concern without verifying dates or ruling out reposted audio. This quality-filtered collection is a separate test, not representative of all 105 species or mixed soundscapes."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "External comparison CSV",
                  "href": "/research/part5_v1/external_comparison_v1/final_comparison.csv"
                },
                {
                  "label": "Original comparison CSV",
                  "href": "/research/part5_v1/part5_species_v2/final_comparison.csv"
                },
                {
                  "label": "External paired improvements",
                  "href": "/research/part5_v1/external_comparison_v1/paired_improvement.csv"
                },
                {
                  "label": "External predictions",
                  "href": "/research/part5_v1/external_comparison_v1/test_predictions.csv"
                },
                {
                  "label": "External data and source links",
                  "href": "/research/part5_v1/external_post2023_v1/external_features.csv"
                },
                {
                  "label": "Frozen evaluation protocol",
                  "href": "/research/part5_v1/external_comparison_v1/frozen_protocol.json"
                },
                {
                  "label": "AST selection",
                  "href": "/research/part5_v1/ast_improvement_int8_v1/selection.json"
                },
                {
                  "label": "BirdNET selection",
                  "href": "/research/part5_v1/birdnet_transfer_v1/selection.json"
                }
              ]
            },
            {
              "kind": "heading",
              "text": "One inventory of supervised model families"
            },
            {
              "kind": "paragraph",
              "text": "This table gathers the current classifiers, all three historical Naive Bayes variants, tree variants, linear and quadratic regression, ridge, Poisson, boosting and neural representations. It is an inventory, not a ranking across tasks. Earlier parameter searches and sensitivity variants remain in their original chapters. The HJA presence and richness experiments use different fold protocols; their metrics are not interchangeable."
            },
            {
              "kind": "table",
              "caption": "Supervised methods across the site; compare only matching task and evaluation",
              "head": [
                "Method",
                "Task / evaluation",
                "Metric",
                "Value"
              ],
              "rows": [
                [
                  "BirdNET",
                  "Focal species · external350",
                  "Accuracy",
                  "77.1%"
                ],
                [
                  "AST",
                  "Focal species · external350",
                  "Accuracy",
                  "47.1%"
                ],
                [
                  "GradientBoosting",
                  "Focal species · external350",
                  "Accuracy",
                  "19.1%"
                ],
                [
                  "Logistic",
                  "Focal species · external350",
                  "Accuracy",
                  "19.1%"
                ],
                [
                  "MLP",
                  "Focal species · external350",
                  "Accuracy",
                  "18.3%"
                ],
                [
                  "XGBoost",
                  "Focal species · external350",
                  "Accuracy",
                  "15.1%"
                ],
                [
                  "NaiveBayes",
                  "Focal species · external350",
                  "Accuracy",
                  "10.9%"
                ],
                [
                  "AdaBoost",
                  "Focal species · external350",
                  "Accuracy",
                  "7.1%"
                ],
                [
                  "DecisionTree",
                  "Focal species · external350",
                  "Accuracy",
                  "4.0%"
                ],
                [
                  "TrainingMajority",
                  "Focal species · external350",
                  "Accuracy",
                  "1.4%"
                ],
                [
                  "GradientBoosting",
                  "Three states · exploratory487",
                  "Accuracy",
                  "66.5%"
                ],
                [
                  "AdaBoost",
                  "Three states · exploratory487",
                  "Accuracy",
                  "65.5%"
                ],
                [
                  "XGBoost",
                  "Three states · exploratory487",
                  "Accuracy",
                  "63.7%"
                ],
                [
                  "NaiveBayes",
                  "Three states · exploratory487",
                  "Accuracy",
                  "61.6%"
                ],
                [
                  "Logistic",
                  "Three states · exploratory487",
                  "Accuracy",
                  "61.2%"
                ],
                [
                  "MLP",
                  "Three states · exploratory487",
                  "Accuracy",
                  "57.5%"
                ],
                [
                  "DecisionTree",
                  "Three states · exploratory487",
                  "Accuracy",
                  "50.3%"
                ],
                [
                  "TrainingMajority",
                  "Three states · exploratory487",
                  "Accuracy",
                  "48.0%"
                ],
                [
                  "XGBoost",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.753"
                ],
                [
                  "GradientBoosting",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.758"
                ],
                [
                  "Ridge",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.848"
                ],
                [
                  "Poisson",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.971"
                ],
                [
                  "TrainingMean",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "1.178"
                ],
                [
                  "Prior baseline",
                  "Three states · historical52",
                  "Accuracy",
                  "25.0%"
                ],
                [
                  "Multinomial NB",
                  "Three states · historical52",
                  "Accuracy",
                  "51.9%"
                ],
                [
                  "Bernoulli NB",
                  "Three states · historical52",
                  "Accuracy",
                  "50.0%"
                ],
                [
                  "Gaussian NB",
                  "Three states · historical52",
                  "Accuracy",
                  "42.3%"
                ],
                [
                  "Gini_depth3",
                  "Three states · historical52",
                  "Accuracy",
                  "32.7%"
                ],
                [
                  "Entropy_depth5",
                  "Three states · historical52",
                  "Accuracy",
                  "44.2%"
                ],
                [
                  "Gini_pruning_0.02",
                  "Three states · historical52",
                  "Accuracy",
                  "38.5%"
                ],
                [
                  "Linear OLS",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "320.7"
                ],
                [
                  "Nested Ridge",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "324.8"
                ],
                [
                  "Quadratic OLS",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "507.1"
                ],
                [
                  "Training mean",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "1140.8"
                ],
                [
                  "AdaBoost",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "87.0%"
                ],
                [
                  "Logistic",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "83.4%"
                ],
                [
                  "Provided segmentation flag",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "85.3%"
                ],
                [
                  "Training majority",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "54.4%"
                ],
                [
                  "Logistic",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "63.5%"
                ],
                [
                  "Binary NB",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "75.0%"
                ],
                [
                  "Binary prior",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "63.5%"
                ],
                [
                  "AdaBoost",
                  "Historical52 ·3 states",
                  "Accuracy",
                  "40.4%"
                ],
                [
                  "Historical selected tree",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "32.7%"
                ]
              ]
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Download the supervised model inventory",
                  "href": "/research/part5_v1/supervised_model_inventory.csv"
                }
              ]
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "AST checkpoint and model card",
                  "href": "https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593"
                },
                {
                  "label": "BirdNET2.4 release and model documentation",
                  "href": "https://birdnet-team.github.io/BirdNET-Analyzer/stable/models.html#birdnet-2-4"
                }
              ]
            }
          ]
        },
        {
          "label": "Conclusions",
          "title": "What the corrections tell us",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Small corrections recover information that a single tree misses, but 50 summary measurements still lose much of a bird call’s detail. The gain over AdaBoost is a useful finding about this task, not evidence that a state contains more species. The separate audio-representation experiment tests whether retaining more of the sound improves identification."
            }
          ]
        }
      ]
    },
    "XGBoost": {
      "stage": "Part5 · regularized boosting · validation early stopping",
      "pages": [
        {
          "label": "Overview",
          "title": "Reward better predictions while penalizing complexity",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "XGBoost adds an explicitly regularized objective to boosted trees: prediction loss plus penalties on the trees. A common tree penalty combines the number of leaves with the squared leaf weights. This discourages unnecessarily complex or extreme corrections. The tuned lambda parameter controls the leaf-weight penalty; it does not guarantee generalization."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_explainers/xgboost_regularized_objective.png",
              "caption": "Conceptual regularized objective, distinguishing fit from complexity."
            },
            {
              "kind": "paragraph",
              "text": "Early stopping checks a validation set after each boosting stage. Here it stops after 20 stages without better validation multiclass log-loss and retains the best stage. Test labels never choose the stopping point. Learning rate and tree depth still matter: slow, shallow corrections behave differently from larger, deeper corrections."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/XGBoost_validation_accuracy_loss.png",
              "caption": "Actual validation accuracy and log-loss from the fold used for final early stopping; the test set is not this validation set."
            }
          ]
        },
        {
          "label": "Data Preparation",
          "title": "Separate fitting, stopping and final evaluation",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "The fixed target is the labelled focal bird: 105 possible species. The expanded collection contains 3,089 recordings. A spatially grouped split reserves 616 recordings for the exploratory test and 2,473 for development. Every species appears in both partitions; no spatial cell is shared. This cohort had been studied before, so its test remains exploratory. Recording contributors can overlap."
            },
            {
              "kind": "paragraph",
              "text": "Three spatially grouped folds inside development select settings using mean validation accuracy. Imputation, scaling and bin boundaries are fitted inside training folds. Latitude, longitude, recording duration and other metadata are excluded from the 50 acoustic predictors. Species eligibility and the split are fixed before scores; no class is removed because it is difficult."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/sample_data.png",
              "caption": "Example labelled recordings and acoustic measurements."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/train_data.png",
              "caption": "Training partition sample; the full split is downloadable."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/test_data.png",
              "caption": "Held-out partition sample; settings were fixed before its evaluation."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Expanded105-species feature dataset",
                  "href": "/research/part5_v1/data/expanded_species_105_features.csv"
                },
                {
                  "label": "Fixed train/test assignments",
                  "href": "/research/part5_v1/part5_species_v2/split.csv"
                },
                {
                  "label": "Class encoding and feature allowlist",
                  "href": "/research/part5_v1/part5_species_v2/protocol.json"
                }
              ]
            },
            {
              "kind": "paragraph",
              "text": "The primary XGBoost model fits 1,634 development recordings and holds 839 aside for early stopping. Other final classifiers fit all 2,473 development rows. That training-data difference is intentional and disclosed. The original 616 test recordings remain untouched until settings are fixed."
            }
          ]
        },
        {
          "label": "Code",
          "title": "Reproduce the comparison",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Download the scripts and the feature dataset. The modelling README and CMD launcher document the existing local layout. Training selects settings; evaluation refuses a second test run. The audio-embedding extensions need separately installed encoders and the original licensed audio; neither weights nor audio are redistributed here."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "All Part5 code (ZIP)",
                  "href": "/research/part5_v1/part5-code.zip"
                },
                {
                  "label": "Modelling instructions",
                  "href": "/research/part5_v1/code/PART5-MODELING-README.txt"
                },
                {
                  "label": "Training and evaluation code",
                  "href": "/research/part5_v1/code/part5_models.py"
                },
                {
                  "label": "Saved-prediction verification",
                  "href": "/research/part5_v1/code/verify_part5_models.py"
                },
                {
                  "label": "Frozen external comparison code",
                  "href": "/research/part5_v1/code/external_compare.py"
                },
                {
                  "label": "Expanded feature dataset",
                  "href": "/research/part5_v1/data/expanded_species_105_features.csv"
                }
              ]
            }
          ]
        },
        {
          "label": "Results",
          "title": "Regularization helps control fitting, but does not guarantee a win",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "The spatial validation search varied depth 2/4, learning rate 0.05/0.15 and lambda 1/10. It selected depth 4, rate 0.15 and lambda 10. Early stopping retained 119 stages for the primary model. Final exploratory test accuracy was 23.5%, below gradient boosting 26.5% and logistic regression 30.7%."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/XGBoost_validation_error.png",
              "caption": "Validation error across the predefined parameter combinations as stages are added."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/confusion_XGBoost.png",
              "caption": "XGBoost confusion matrix: all 105 labels remain possible."
            },
            {
              "kind": "figure",
              "file": "part5_v1/part5_species_v2/figures/xgboost_feature_importance.png",
              "caption": "Fitted-model feature importance. Correlated measurements can share or substitute importance; this is not a causal ecological ranking."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Validation search",
                  "href": "/research/part5_v1/part5_species_v2/XGBoost_validation.csv"
                },
                {
                  "label": "Confusion matrix CSV",
                  "href": "/research/part5_v1/part5_species_v2/confusion_XGBoost.csv"
                },
                {
                  "label": "Feature importance CSV",
                  "href": "/research/part5_v1/part5_species_v2/xgboost_feature_importance.csv"
                }
              ]
            }
          ]
        },
        {
          "label": "All Models",
          "title": "Every supervised method, with comparable tasks kept explicit",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Compare rows only within the same task and evaluation column. The original 616-recording test and the separate 350-recording external collection have different species support and sampling rules. A change between those columns is not a controlled effect of adding data. All models within each column see identical test recordings. External predictions retain 105 possible labels, although only 83 species have true examples."
            },
            {
              "kind": "table",
              "caption": "Closed-set focal-species classification: every current classifier",
              "head": [
                "Model",
                "Original test accuracy (616)",
                "External accuracy (350)",
                "External macro F1 (83 supported)"
              ],
              "rows": [
                [
                  "BirdNET",
                  "Not evaluated",
                  "77.1%",
                  "0.785"
                ],
                [
                  "AST",
                  "Not evaluated",
                  "47.1%",
                  "0.448"
                ],
                [
                  "GradientBoosting",
                  "26.5%",
                  "19.1%",
                  "0.176"
                ],
                [
                  "Logistic",
                  "30.7%",
                  "19.1%",
                  "0.187"
                ],
                [
                  "MLP",
                  "28.6%",
                  "18.3%",
                  "0.180"
                ],
                [
                  "XGBoost",
                  "23.5%",
                  "15.1%",
                  "0.140"
                ],
                [
                  "NaiveBayes",
                  "20.5%",
                  "10.9%",
                  "0.108"
                ],
                [
                  "AdaBoost",
                  "14.9%",
                  "7.1%",
                  "0.059"
                ],
                [
                  "DecisionTree",
                  "11.5%",
                  "4.0%",
                  "0.023"
                ],
                [
                  "TrainingMajority",
                  "3.6%",
                  "1.4%",
                  "0.000"
                ]
              ]
            },
            {
              "kind": "figure",
              "file": "part5_v1/external_comparison_v1/comparison.png",
              "caption": "Frozen models on the same external recordings. Intervals resample spatial cells and are descriptive."
            },
            {
              "kind": "paragraph",
              "text": "The feature-based neural network used 128 hidden units, regularization 0.1 and a 300-epoch budget; convergence warnings remain. AST uses a frozen AudioSet transformer and one central ten-second window, then a validation-selected classifier combining embeddings with acoustic measurements. BirdNET 2.4 uses mean embeddings from up to three short windows and a selected logistic classifier. Only training spatial folds choose these heads. BirdNET training-source overlap makes its 80.5% development validation score unsuitable as final generalization evidence."
            },
            {
              "kind": "paragraph",
              "text": "The external collection was reserved before its predictions: recordings dated 2024–2026,350 usable recordings,83 species and 291 spatial cells absent from the development collection. Forty-nine recordists overlap. The June 2023 BirdNET 2.4 release precedes the supplied recording dates, reducing one overlap concern without verifying dates or ruling out reposted audio. This quality-filtered collection is a separate test, not representative of all 105 species or mixed soundscapes."
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "External comparison CSV",
                  "href": "/research/part5_v1/external_comparison_v1/final_comparison.csv"
                },
                {
                  "label": "Original comparison CSV",
                  "href": "/research/part5_v1/part5_species_v2/final_comparison.csv"
                },
                {
                  "label": "External paired improvements",
                  "href": "/research/part5_v1/external_comparison_v1/paired_improvement.csv"
                },
                {
                  "label": "External predictions",
                  "href": "/research/part5_v1/external_comparison_v1/test_predictions.csv"
                },
                {
                  "label": "External data and source links",
                  "href": "/research/part5_v1/external_post2023_v1/external_features.csv"
                },
                {
                  "label": "Frozen evaluation protocol",
                  "href": "/research/part5_v1/external_comparison_v1/frozen_protocol.json"
                },
                {
                  "label": "AST selection",
                  "href": "/research/part5_v1/ast_improvement_int8_v1/selection.json"
                },
                {
                  "label": "BirdNET selection",
                  "href": "/research/part5_v1/birdnet_transfer_v1/selection.json"
                }
              ]
            },
            {
              "kind": "heading",
              "text": "One inventory of supervised model families"
            },
            {
              "kind": "paragraph",
              "text": "This table gathers the current classifiers, all three historical Naive Bayes variants, tree variants, linear and quadratic regression, ridge, Poisson, boosting and neural representations. It is an inventory, not a ranking across tasks. Earlier parameter searches and sensitivity variants remain in their original chapters. The HJA presence and richness experiments use different fold protocols; their metrics are not interchangeable."
            },
            {
              "kind": "table",
              "caption": "Supervised methods across the site; compare only matching task and evaluation",
              "head": [
                "Method",
                "Task / evaluation",
                "Metric",
                "Value"
              ],
              "rows": [
                [
                  "BirdNET",
                  "Focal species · external350",
                  "Accuracy",
                  "77.1%"
                ],
                [
                  "AST",
                  "Focal species · external350",
                  "Accuracy",
                  "47.1%"
                ],
                [
                  "GradientBoosting",
                  "Focal species · external350",
                  "Accuracy",
                  "19.1%"
                ],
                [
                  "Logistic",
                  "Focal species · external350",
                  "Accuracy",
                  "19.1%"
                ],
                [
                  "MLP",
                  "Focal species · external350",
                  "Accuracy",
                  "18.3%"
                ],
                [
                  "XGBoost",
                  "Focal species · external350",
                  "Accuracy",
                  "15.1%"
                ],
                [
                  "NaiveBayes",
                  "Focal species · external350",
                  "Accuracy",
                  "10.9%"
                ],
                [
                  "AdaBoost",
                  "Focal species · external350",
                  "Accuracy",
                  "7.1%"
                ],
                [
                  "DecisionTree",
                  "Focal species · external350",
                  "Accuracy",
                  "4.0%"
                ],
                [
                  "TrainingMajority",
                  "Focal species · external350",
                  "Accuracy",
                  "1.4%"
                ],
                [
                  "GradientBoosting",
                  "Three states · exploratory487",
                  "Accuracy",
                  "66.5%"
                ],
                [
                  "AdaBoost",
                  "Three states · exploratory487",
                  "Accuracy",
                  "65.5%"
                ],
                [
                  "XGBoost",
                  "Three states · exploratory487",
                  "Accuracy",
                  "63.7%"
                ],
                [
                  "NaiveBayes",
                  "Three states · exploratory487",
                  "Accuracy",
                  "61.6%"
                ],
                [
                  "Logistic",
                  "Three states · exploratory487",
                  "Accuracy",
                  "61.2%"
                ],
                [
                  "MLP",
                  "Three states · exploratory487",
                  "Accuracy",
                  "57.5%"
                ],
                [
                  "DecisionTree",
                  "Three states · exploratory487",
                  "Accuracy",
                  "50.3%"
                ],
                [
                  "TrainingMajority",
                  "Three states · exploratory487",
                  "Accuracy",
                  "48.0%"
                ],
                [
                  "XGBoost",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.753"
                ],
                [
                  "GradientBoosting",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.758"
                ],
                [
                  "Ridge",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.848"
                ],
                [
                  "Poisson",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "0.971"
                ],
                [
                  "TrainingMean",
                  "HJA richness ·12-location holdouts",
                  "RMSE (species)",
                  "1.178"
                ],
                [
                  "Prior baseline",
                  "Three states · historical52",
                  "Accuracy",
                  "25.0%"
                ],
                [
                  "Multinomial NB",
                  "Three states · historical52",
                  "Accuracy",
                  "51.9%"
                ],
                [
                  "Bernoulli NB",
                  "Three states · historical52",
                  "Accuracy",
                  "50.0%"
                ],
                [
                  "Gaussian NB",
                  "Three states · historical52",
                  "Accuracy",
                  "42.3%"
                ],
                [
                  "Gini_depth3",
                  "Three states · historical52",
                  "Accuracy",
                  "32.7%"
                ],
                [
                  "Entropy_depth5",
                  "Three states · historical52",
                  "Accuracy",
                  "44.2%"
                ],
                [
                  "Gini_pruning_0.02",
                  "Three states · historical52",
                  "Accuracy",
                  "38.5%"
                ],
                [
                  "Linear OLS",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "320.7"
                ],
                [
                  "Nested Ridge",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "324.8"
                ],
                [
                  "Quadratic OLS",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "507.1"
                ],
                [
                  "Training mean",
                  "Spectral centroid · development184 OOF",
                  "RMSE (Hz)",
                  "1140.8"
                ],
                [
                  "AdaBoost",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "87.0%"
                ],
                [
                  "Logistic",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "83.4%"
                ],
                [
                  "Provided segmentation flag",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "85.3%"
                ],
                [
                  "Training majority",
                  "HJA presence · historical grouped645",
                  "Accuracy",
                  "54.4%"
                ],
                [
                  "Logistic",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "63.5%"
                ],
                [
                  "Binary NB",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "75.0%"
                ],
                [
                  "Binary prior",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "63.5%"
                ],
                [
                  "AdaBoost",
                  "Historical52 ·3 states",
                  "Accuracy",
                  "40.4%"
                ],
                [
                  "Historical selected tree",
                  "Historical52 ·TX vs rest",
                  "Accuracy",
                  "32.7%"
                ]
              ]
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "Download the supervised model inventory",
                  "href": "/research/part5_v1/supervised_model_inventory.csv"
                }
              ]
            },
            {
              "kind": "links",
              "links": [
                {
                  "label": "AST checkpoint and model card",
                  "href": "https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593"
                },
                {
                  "label": "BirdNET2.4 release and model documentation",
                  "href": "https://birdnet-team.github.io/BirdNET-Analyzer/stable/models.html#birdnet-2-4"
                }
              ]
            }
          ]
        },
        {
          "label": "Conclusions",
          "title": "Better identification and better counting are separate findings",
          "blocks": [
            {
              "kind": "paragraph",
              "text": "Bird-specific audio representations reached 77.1% on the separate external collection; the AST transformer reached 47.1%. These are independently selected extensions, not XGBoost scores. The richness analysis below asks a different, directly biological question using annotated soundscape clips."
            }
          ]
        }
      ]
    }
  },
  "comparison": {
    "label": "All Models",
    "title": "Every supervised method, with comparable tasks kept explicit",
    "blocks": [
      {
        "kind": "paragraph",
        "text": "Compare rows only within the same task and evaluation column. The original 616-recording test and the separate 350-recording external collection have different species support and sampling rules. A change between those columns is not a controlled effect of adding data. All models within each column see identical test recordings. External predictions retain 105 possible labels, although only 83 species have true examples."
      },
      {
        "kind": "table",
        "caption": "Closed-set focal-species classification: every current classifier",
        "head": [
          "Model",
          "Original test accuracy (616)",
          "External accuracy (350)",
          "External macro F1 (83 supported)"
        ],
        "rows": [
          [
            "BirdNET",
            "Not evaluated",
            "77.1%",
            "0.785"
          ],
          [
            "AST",
            "Not evaluated",
            "47.1%",
            "0.448"
          ],
          [
            "GradientBoosting",
            "26.5%",
            "19.1%",
            "0.176"
          ],
          [
            "Logistic",
            "30.7%",
            "19.1%",
            "0.187"
          ],
          [
            "MLP",
            "28.6%",
            "18.3%",
            "0.180"
          ],
          [
            "XGBoost",
            "23.5%",
            "15.1%",
            "0.140"
          ],
          [
            "NaiveBayes",
            "20.5%",
            "10.9%",
            "0.108"
          ],
          [
            "AdaBoost",
            "14.9%",
            "7.1%",
            "0.059"
          ],
          [
            "DecisionTree",
            "11.5%",
            "4.0%",
            "0.023"
          ],
          [
            "TrainingMajority",
            "3.6%",
            "1.4%",
            "0.000"
          ]
        ]
      },
      {
        "kind": "figure",
        "file": "part5_v1/external_comparison_v1/comparison.png",
        "caption": "Frozen models on the same external recordings. Intervals resample spatial cells and are descriptive."
      },
      {
        "kind": "paragraph",
        "text": "The feature-based neural network used 128 hidden units, regularization 0.1 and a 300-epoch budget; convergence warnings remain. AST uses a frozen AudioSet transformer and one central ten-second window, then a validation-selected classifier combining embeddings with acoustic measurements. BirdNET 2.4 uses mean embeddings from up to three short windows and a selected logistic classifier. Only training spatial folds choose these heads. BirdNET training-source overlap makes its 80.5% development validation score unsuitable as final generalization evidence."
      },
      {
        "kind": "paragraph",
        "text": "The external collection was reserved before its predictions: recordings dated 2024–2026,350 usable recordings,83 species and 291 spatial cells absent from the development collection. Forty-nine recordists overlap. The June 2023 BirdNET 2.4 release precedes the supplied recording dates, reducing one overlap concern without verifying dates or ruling out reposted audio. This quality-filtered collection is a separate test, not representative of all 105 species or mixed soundscapes."
      },
      {
        "kind": "links",
        "links": [
          {
            "label": "External comparison CSV",
            "href": "/research/part5_v1/external_comparison_v1/final_comparison.csv"
          },
          {
            "label": "Original comparison CSV",
            "href": "/research/part5_v1/part5_species_v2/final_comparison.csv"
          },
          {
            "label": "External paired improvements",
            "href": "/research/part5_v1/external_comparison_v1/paired_improvement.csv"
          },
          {
            "label": "External predictions",
            "href": "/research/part5_v1/external_comparison_v1/test_predictions.csv"
          },
          {
            "label": "External data and source links",
            "href": "/research/part5_v1/external_post2023_v1/external_features.csv"
          },
          {
            "label": "Frozen evaluation protocol",
            "href": "/research/part5_v1/external_comparison_v1/frozen_protocol.json"
          },
          {
            "label": "AST selection",
            "href": "/research/part5_v1/ast_improvement_int8_v1/selection.json"
          },
          {
            "label": "BirdNET selection",
            "href": "/research/part5_v1/birdnet_transfer_v1/selection.json"
          }
        ]
      },
      {
        "kind": "heading",
        "text": "One inventory of supervised model families"
      },
      {
        "kind": "paragraph",
        "text": "This table gathers the current classifiers, all three historical Naive Bayes variants, tree variants, linear and quadratic regression, ridge, Poisson, boosting and neural representations. It is an inventory, not a ranking across tasks. Earlier parameter searches and sensitivity variants remain in their original chapters. The HJA presence and richness experiments use different fold protocols; their metrics are not interchangeable."
      },
      {
        "kind": "table",
        "caption": "Supervised methods across the site; compare only matching task and evaluation",
        "head": [
          "Method",
          "Task / evaluation",
          "Metric",
          "Value"
        ],
        "rows": [
          [
            "BirdNET",
            "Focal species · external350",
            "Accuracy",
            "77.1%"
          ],
          [
            "AST",
            "Focal species · external350",
            "Accuracy",
            "47.1%"
          ],
          [
            "GradientBoosting",
            "Focal species · external350",
            "Accuracy",
            "19.1%"
          ],
          [
            "Logistic",
            "Focal species · external350",
            "Accuracy",
            "19.1%"
          ],
          [
            "MLP",
            "Focal species · external350",
            "Accuracy",
            "18.3%"
          ],
          [
            "XGBoost",
            "Focal species · external350",
            "Accuracy",
            "15.1%"
          ],
          [
            "NaiveBayes",
            "Focal species · external350",
            "Accuracy",
            "10.9%"
          ],
          [
            "AdaBoost",
            "Focal species · external350",
            "Accuracy",
            "7.1%"
          ],
          [
            "DecisionTree",
            "Focal species · external350",
            "Accuracy",
            "4.0%"
          ],
          [
            "TrainingMajority",
            "Focal species · external350",
            "Accuracy",
            "1.4%"
          ],
          [
            "GradientBoosting",
            "Three states · exploratory487",
            "Accuracy",
            "66.5%"
          ],
          [
            "AdaBoost",
            "Three states · exploratory487",
            "Accuracy",
            "65.5%"
          ],
          [
            "XGBoost",
            "Three states · exploratory487",
            "Accuracy",
            "63.7%"
          ],
          [
            "NaiveBayes",
            "Three states · exploratory487",
            "Accuracy",
            "61.6%"
          ],
          [
            "Logistic",
            "Three states · exploratory487",
            "Accuracy",
            "61.2%"
          ],
          [
            "MLP",
            "Three states · exploratory487",
            "Accuracy",
            "57.5%"
          ],
          [
            "DecisionTree",
            "Three states · exploratory487",
            "Accuracy",
            "50.3%"
          ],
          [
            "TrainingMajority",
            "Three states · exploratory487",
            "Accuracy",
            "48.0%"
          ],
          [
            "XGBoost",
            "HJA richness ·12-location holdouts",
            "RMSE (species)",
            "0.753"
          ],
          [
            "GradientBoosting",
            "HJA richness ·12-location holdouts",
            "RMSE (species)",
            "0.758"
          ],
          [
            "Ridge",
            "HJA richness ·12-location holdouts",
            "RMSE (species)",
            "0.848"
          ],
          [
            "Poisson",
            "HJA richness ·12-location holdouts",
            "RMSE (species)",
            "0.971"
          ],
          [
            "TrainingMean",
            "HJA richness ·12-location holdouts",
            "RMSE (species)",
            "1.178"
          ],
          [
            "Prior baseline",
            "Three states · historical52",
            "Accuracy",
            "25.0%"
          ],
          [
            "Multinomial NB",
            "Three states · historical52",
            "Accuracy",
            "51.9%"
          ],
          [
            "Bernoulli NB",
            "Three states · historical52",
            "Accuracy",
            "50.0%"
          ],
          [
            "Gaussian NB",
            "Three states · historical52",
            "Accuracy",
            "42.3%"
          ],
          [
            "Gini_depth3",
            "Three states · historical52",
            "Accuracy",
            "32.7%"
          ],
          [
            "Entropy_depth5",
            "Three states · historical52",
            "Accuracy",
            "44.2%"
          ],
          [
            "Gini_pruning_0.02",
            "Three states · historical52",
            "Accuracy",
            "38.5%"
          ],
          [
            "Linear OLS",
            "Spectral centroid · development184 OOF",
            "RMSE (Hz)",
            "320.7"
          ],
          [
            "Nested Ridge",
            "Spectral centroid · development184 OOF",
            "RMSE (Hz)",
            "324.8"
          ],
          [
            "Quadratic OLS",
            "Spectral centroid · development184 OOF",
            "RMSE (Hz)",
            "507.1"
          ],
          [
            "Training mean",
            "Spectral centroid · development184 OOF",
            "RMSE (Hz)",
            "1140.8"
          ],
          [
            "AdaBoost",
            "HJA presence · historical grouped645",
            "Accuracy",
            "87.0%"
          ],
          [
            "Logistic",
            "HJA presence · historical grouped645",
            "Accuracy",
            "83.4%"
          ],
          [
            "Provided segmentation flag",
            "HJA presence · historical grouped645",
            "Accuracy",
            "85.3%"
          ],
          [
            "Training majority",
            "HJA presence · historical grouped645",
            "Accuracy",
            "54.4%"
          ],
          [
            "Logistic",
            "Historical52 ·TX vs rest",
            "Accuracy",
            "63.5%"
          ],
          [
            "Binary NB",
            "Historical52 ·TX vs rest",
            "Accuracy",
            "75.0%"
          ],
          [
            "Binary prior",
            "Historical52 ·TX vs rest",
            "Accuracy",
            "63.5%"
          ],
          [
            "AdaBoost",
            "Historical52 ·3 states",
            "Accuracy",
            "40.4%"
          ],
          [
            "Historical selected tree",
            "Historical52 ·TX vs rest",
            "Accuracy",
            "32.7%"
          ]
        ]
      },
      {
        "kind": "links",
        "links": [
          {
            "label": "Download the supervised model inventory",
            "href": "/research/part5_v1/supervised_model_inventory.csv"
          }
        ]
      },
      {
        "kind": "links",
        "links": [
          {
            "label": "AST checkpoint and model card",
            "href": "https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593"
          },
          {
            "label": "BirdNET2.4 release and model documentation",
            "href": "https://birdnet-team.github.io/BirdNET-Analyzer/stable/models.html#birdnet-2-4"
          }
        ]
      }
    ]
  },
  "biodiversity": {
    "label": "Part5 Richness",
    "title": "How closely can sound estimate annotated species counts?",
    "blocks": [
      {
        "kind": "paragraph",
        "text": "This separate HJA benchmark contains 645 clips from 12 locations with 19 annotated bird labels. The target is the number of annotated species per clip. Each location is held out in turn; three inner location-grouped folds choose settings using only the other locations. All methods are compared on the same held-out clips. These are counts, so accuracy percentages are inappropriate."
      },
      {
        "kind": "table",
        "caption": "Nested leave-one-location-out richness regression",
        "head": [
          "Method",
          "RMSE (species)",
          "MAE (species)",
          "R²"
        ],
        "rows": [
          [
            "XGBoost",
            "0.753",
            "0.556",
            "0.588"
          ],
          [
            "GradientBoosting",
            "0.758",
            "0.541",
            "0.583"
          ],
          [
            "Ridge",
            "0.848",
            "0.662",
            "0.479"
          ],
          [
            "Poisson",
            "0.971",
            "0.776",
            "0.316"
          ],
          [
            "TrainingMean",
            "1.178",
            "0.936",
            "-0.007"
          ]
        ]
      },
      {
        "kind": "figure",
        "file": "part5_v1/hja_richness_boosting_v1/richness_comparison.png",
        "caption": "Count errors from the 12-location benchmark. Lower RMSE means more accurate counts."
      },
      {
        "kind": "paragraph",
        "text": "XGBoost’s typical squared-error scale is 0.75 species, compared with 0.85 for ridge and 1.18 for predicting the training average. Gradient boosting is close at 0.76. Both count-boosting models return nonnegative values. The small difference between the two boosting methods does not establish a reliable winner."
      },
      {
        "kind": "paragraph",
        "text": "The supplied 259 features depend on upstream segmentation and learned codebooks that were not rebuilt inside the location folds. This limits the independence of the benchmark. Annotated audible species are also not every species present in the habitat. This is encouraging evidence for estimating annotated clip-level counts, not a validated census or abundance measure."
      },
      {
        "kind": "links",
        "links": [
          {
            "label": "Richness predictions",
            "href": "/research/part5_v1/hja_richness_boosting_v1/predictions.csv"
          },
          {
            "label": "Richness comparison",
            "href": "/research/part5_v1/hja_richness_boosting_v1/comparison.csv"
          },
          {
            "label": "Nested protocol",
            "href": "/research/part5_v1/hja_richness_boosting_v1/protocol.json"
          },
          {
            "label": "Executable richness code",
            "href": "/research/part5_v1/code/hja_richness_boosting.py"
          }
        ]
      }
    ]
  },
  "qa": {
    "label": "Q&A",
    "title": "Q&A: the original ten questions",
    "blocks": [
      {
        "kind": "heading",
        "text": "How does the acoustic character of recordings differ across California, Arizona, and Texas?"
      },
      {
        "kind": "paragraph",
        "text": "The acquired recordings differ in their frequency balance and other sound measurements. Earlier development summaries placed Arizona highest and California lowest in median spectral centroid, while acoustic complexity was much more similar. The expanded regional classifier distinguishes some recordings, but its 66.5% overall accuracy hides weak Texas recognition and a test set whose Arizona examples come from one spatial cell. These samples do not establish a characteristic sound for an entire state."
      },
      {
        "kind": "heading",
        "text": "How much acoustic variation occurs among recordings of different bird species?"
      },
      {
        "kind": "paragraph",
        "text": "There is enough species-related information to identify many labelled birds, but its usefulness depends strongly on how sound is represented. The fixed 105-species task reached 30.7% on the original test using acoustic summaries. On the separate external set, the same summary-based logistic model reached 19.1%, compared with 77.1% using bird-specific audio representations. These last two figures share the same 350 recordings;83 species are represented."
      },
      {
        "kind": "heading",
        "text": "Which acoustic characteristics tend to vary together?"
      },
      {
        "kind": "paragraph",
        "text": "Frequency-related measurements are strongly linked: earlier development correlations were 0.952 for zero-crossing rate versus spectral centroid and 0.926 for centroid versus rolloff. Two NDSI summaries correlated 0.987. Several measurements therefore repeat similar information. More columns do not necessarily provide more independent evidence about birds."
      },
      {
        "kind": "heading",
        "text": "How do duration, recording quality, season, and time of day differ across regions?"
      },
      {
        "kind": "paragraph",
        "text": "They are unevenly sampled. In the earlier 184-recording development cohort, median durations were 31.8 seconds in Arizona,24.4 in California and 18.5 in Texas. Quality grades and spring coverage also differed; reported median hours were 9.5,10 and 10. These are historical sample descriptions, not estimates for the expanded collection or explanations of cause. Missing times and differences in daylight limit interpretation."
      },
      {
        "kind": "heading",
        "text": "How evenly are species represented within the acquired acoustic sample?"
      },
      {
        "kind": "paragraph",
        "text": "Coverage remains unequal. Expansion retained the same 105-species roster and increased its usable recordings from 2,085 to 3,089. The regional collection contains 1,033 Arizona,992 California and 279 Texas recordings. The external collection covers 83 of 105 species. Overall accuracy must therefore be read alongside per-species recall; unrepresented species have no external performance estimate."
      },
      {
        "kind": "heading",
        "text": "How does the geographic distribution of recordings shape the patterns visible in the data?"
      },
      {
        "kind": "paragraph",
        "text": "Repeated places can make recordings more alike. We separate spatial cells during training and testing, and the new external collection contains 291 cells absent from development. Yet the regional test concentrates all 234 Arizona recordings in one cell. That concentration sharply limits claims about geographic transfer. Recording contributors also overlap, so place separation does not remove every shared recording habit."
      },
      {
        "kind": "heading",
        "text": "How consistently do acoustic characteristics distinguish different groups of recordings?"
      },
      {
        "kind": "paragraph",
        "text": "Consistency depends on the task and the sound representation. Simple acoustic summaries leave substantial species confusion. The separately evaluated bird-specific representation identifies 77.1% of external focal birds, while the transformer identifies 47.1%. Regional recognition is much less balanced across states. No single headline score describes all these questions."
      },
      {
        "kind": "heading",
        "text": "Can patterns among many acoustic measurements reveal meaningful ecological or geographic structure?"
      },
      {
        "kind": "paragraph",
        "text": "The earlier component and clustering analyses reveal shared sound structure, and the classification results show that some of it helps distinguish labelled groups. A cluster is not automatically a habitat or a biological community. Species composition, recording quality and sampling choices can all create structure. Independent ecological labels are needed to establish its meaning."
      },
      {
        "kind": "heading",
        "text": "How reliably can acoustic information distinguish species or other meaningful groups across regions?"
      },
      {
        "kind": "paragraph",
        "text": "The new external test provides the strongest additional species-identification evidence here: 77.1% accuracy for a fixed 105-label predictor on 350 recordings representing 83 species. It uses new spatial cells and later recording dates, but it is quality-filtered and does not test every species. Recordist overlap and unverified recording dates remain. We have not established equally reliable performance in every region or in overlapping soundscapes. A later development-only experiment improved the mean spatial validation score from 80.55% to 84.35% by pooling more audio windows. That result has not been checked on a new independent test and does not replace the 77.1% external result."
      },
      {
        "kind": "heading",
        "text": "When does acoustic information provide useful evidence of biodiversity—and when does that evidence become uncertain?"
      },
      {
        "kind": "paragraph",
        "text": "Sound is useful when its predictions are compared with independently supplied biological labels and the claim matches the recording. The 12-location HJA analysis estimates annotated clip-level species counts with 0.75-species RMSE, compared with 1.18 for a training-average baseline. Its supplied features have an upstream codebook limitation. Identifying one focal bird does not count a whole community, and silent or unannotated birds remain outside the evidence."
      }
    ]
  },
  "conclusions": {
    "label": "Part5 Synthesis",
    "title": "What listening can tell us now",
    "blocks": [
      {
        "kind": "paragraph",
        "text": "The project began with a simple hope: that listening could reveal something useful about birds and the places they inhabit. The results now give that hope a more specific meaning. A recording carries recognizable information about the bird that was labelled. It also carries traces of where, when and how it was recorded. Those sources of information cannot always be separated. A convincing answer therefore needs more than a high score. It needs recordings held apart from the examples used to develop the answer. It needs an honest account of the birds and places that were actually tested. This project provides that account for several distinct questions. The findings are strongest when those questions remain separate."
      },
      {
        "kind": "paragraph",
        "text": "The largest improvement came from retaining more of the sound’s detail. On 350 newly reserved recordings, a bird-specific listening system correctly identified 77.1% of the labelled birds. A system using broad sound summaries identified 19.1% on those same recordings. The prediction list stayed fixed at 105 species. The new recordings supplied examples of 83 of them. The other 22 species therefore have no result from this particular test. Recording dates were later than the documented release of the bird-specific listening system. That reduces a concern about previously encountered recordings, but the dates were supplied by contributors. Some contributors also appear in the development material. The finding is a substantial improvement within this collection, with clear limits on how widely it can be extended."
      },
      {
        "kind": "figure",
        "file": "part5_v1/external_comparison_v1/comparison.png",
        "caption": "The strongest identification evidence comes from comparing fixed systems on exactly the same recordings."
      },
      {
        "kind": "paragraph",
        "text": "The regional story is more cautious. California, Arizona and Texas recordings differ, but they were not collected with equal coverage. Texas contributes far fewer recordings to the expanded regional collection. The regional test also concentrates its Arizona examples in one geographic cell. A system can consequently appear successful overall while doing poorly on an underrepresented state. That is what the per-state results warn us about. More recordings helped enlarge the available evidence, but quantity alone did not make the sampling representative. The observed differences can reflect bird species, habitat, recording equipment and contributor choices together. These results do not rank the states by biodiversity. They show why the location and balance of new recordings matter as much as their number."
      },
      {
        "kind": "paragraph",
        "text": "The biodiversity question required a different kind of evidence. In the forest soundscape collection, the reference labels identify the species annotated within each short clip. Predicting those counts while leaving out an entire location gives a direct test of a biological quantity. The best count estimate had an error scale of about three-quarters of a species. Predicting the average count from the other locations had an error scale of about 1.18 species. That difference suggests useful information about annotated audible richness. It does not show that every species in a habitat was counted. The supplied sound measurements also depend on earlier processing that was not rebuilt separately for every test. That limitation remains part of the result. The count experiment is promising evidence for a focused use, rather than a complete ecological census."
      },
      {
        "kind": "figure",
        "file": "part5_v1/hja_richness_boosting_v1/richness_comparison.png",
        "caption": "A separate question: estimating annotated species counts at withheld forest locations."
      },
      {
        "kind": "paragraph",
        "text": "These findings suggest a practical role for listening tools. They can help organize recordings, suggest likely identities and direct attention to uncertain examples. They can support comparisons when the same collection rules and biological references are used. They should not turn missing calls into proof that a bird is absent. Quiet birds, distant birds and overlapping calls can escape the microphone or the annotation. Nor should a collection of focal-bird recordings be treated as a complete community survey. Human expertise remains necessary when labels are doubtful or the consequences of an error are important. The useful output of this project is therefore a set of reproducible predictions and measured errors. Those outputs make both successes and failures available for inspection. That transparency is part of what makes the findings useful."
      },
      {
        "kind": "paragraph",
        "text": "The next field collection should address the gaps revealed here. It should include more distinct Texas locations and repeated examples of sparsely represented species. It should reserve new contributors and locations before any further model development. It should include difficult, overlapping soundscapes as well as clear focal calls. The current external collection should now remain a recorded test result, not become a target for repeated tuning. New recordings would be needed to judge further improvements fairly. Matching the recordings to independent biological observations would strengthen the link to conservation questions. Repeating the work across seasons would show how stable that link is. Until those steps are completed, the strongest conclusion is specific: sound supports useful bird identification and promising annotated richness estimates under the tested conditions. It does not yet provide a universal measure of biodiversity."
      },
      {
        "kind": "paragraph",
        "text": "A later experiment asked whether listening to more of each recording would help. It did improve the development comparison. The best score rose from about 80.5 to 84.4 percent on the recordings used to develop the approach. A more complicated decision system did not produce the best result. The improvement instead came from changing how the sound was summarized across short portions of each recording. That is a useful direction for further work. It is not yet a new result on independently reserved recordings. The separate external result remains 77.1 percent. Keeping that distinction visible prevents an encouraging development score from becoming an unsupported promise. The next test should determine whether this improvement also holds for new recordings."
      },
      {
        "kind": "paragraph",
        "text": "A follow-up kept the sound representation fixed and compared five ways of making the final decision. The simplest of these remained strongest in development validation at 84.35 percent, followed by the neural network at 82.30 percent. The three tree-based approaches scored between 16.29 and 60.37 percent. Better sound information did not make every decision method equally effective. These results came from a small search on development recordings already used in earlier experiments. They do not replace the separate 77.1 percent external-test result."
      }
    ]
  }
};
export const part5Chapters = content.chapters as Record<string, ResearchChapter>;
export const part5Comparison = content.comparison as Page;
export const part5Biodiversity = content.biodiversity as Page;
export const part5QA = content.qa as Page;
export const part5Conclusions = content.conclusions as Page;
