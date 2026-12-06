import type { Page } from "./researchContent";
export const birdnetClassifierPage = {
  "label": "Classifier Comparison",
  "title": "Same BirdNET embeddings, different classifiers",
  "blocks": [
    {
      "kind": "note",
      "title": "Development spatial cross-validation only",
      "text": "All models use the same 2,473 development recordings, 105 species, 1,024 max-pooled BirdNET features and three saved spatial folds. Neither the 616-recording original test nor the 350-recording external test was evaluated. The external headline remains 77.1% for the previously evaluated model."
    },
    {
      "kind": "paragraph",
      "text": "This follow-up asks whether changing the classifier improves predictions when the audio representation stays fixed. The BirdNET encoder is frozen. Each recording has one vector pooled across its audio windows. All classifiers receive the full vector; no PCA compression is introduced. Standardization for logistic regression and the neural network is fitted within each training fold."
    },
    {
      "kind": "table",
      "caption": "Best setting per classifier in the bounded search; mean across three development folds",
      "head": [
        "Classifier",
        "Validation accuracy",
        "Macro F1"
      ],
      "rows": [
        [
          "Logistic (reused result)",
          "84.35%",
          "0.821"
        ],
        [
          "MLP",
          "82.30%",
          "0.801"
        ],
        [
          "XGBoost",
          "60.37%",
          "0.547"
        ],
        [
          "GradientBoosting",
          "59.20%",
          "0.527"
        ],
        [
          "AdaBoost",
          "16.29%",
          "0.094"
        ]
      ]
    },
    {
      "kind": "paragraph",
      "text": "Logistic regression remains strongest at 84.35%, followed by the MLP neural network at 82.30%. XGBoost reaches 60.37%, histogram gradient boosting 59.20%, and AdaBoost 16.29%. These results do not support the expectation that every classifier will reach 70% or more simply by receiving BirdNET embeddings. They apply to this small search, not every possible configuration of each algorithm."
    },
    {
      "kind": "paragraph",
      "text": "Eight new configurations were declared before fitting: two per classifier, evaluated on three folds, for 24 new fits. Three cached logistic settings on the same representation and folds are included, making 11 compared configurations. AdaBoost uses depth-3 trees, learning rate 0.3 and 50 or 100 stages. Histogram gradient boosting uses depth 3, learning rate 0.1 and 50 or 100 stages. XGBoost uses depth 3, learning rate 0.1, lambda 10 and 50 or 100 stages. The MLP uses 128 hidden units, alpha 0.01 or 0.1, and a 150-iteration cap. Random internal validation early stopping is disabled."
    },
    {
      "kind": "note",
      "title": "Selection and convergence limits",
      "text": "The max-pooled representation was selected in an earlier 36-candidate refinement search using these same development folds. These are selection-conditioned scores, not independent confirmation. BirdNET pretraining overlap with development recordings remains unresolved. The selected MLP (alpha 0.1) reached its 150-iteration cap without convergence in all three folds. No further tuning was triggered by these results."
    },
    {
      "kind": "paragraph",
      "text": "The strongest supported conclusion is that classifier choice still matters after improving the audio representation. A linear classifier remains an effective match for these frozen embeddings. The experiment does not establish a new held-out improvement, and its scores must not be compared directly with the older test scores as if they came from the same evaluation."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "All 11 configurations",
          "href": "/research/birdnet_classifier_comparison_v1/all_candidates.csv"
        },
        {
          "label": "Every fold score",
          "href": "/research/birdnet_classifier_comparison_v1/fold_scores.csv"
        },
        {
          "label": "Development recording IDs and folds",
          "href": "/research/birdnet_classifier_comparison_v1/development_rows.csv"
        },
        {
          "label": "Declared protocol",
          "href": "/research/birdnet_classifier_comparison_v1/protocol.json"
        },
        {
          "label": "Verification",
          "href": "/research/birdnet_classifier_comparison_v1/verification.json"
        },
        {
          "label": "Runnable comparison code",
          "href": "/research/birdnet_classifier_comparison_v1/birdnet_classifier_comparison.py"
        },
        {
          "label": "Printed results",
          "href": "/research/birdnet_classifier_comparison_v1/RESULTS.txt"
        }
      ]
    }
  ]
} as Page;
