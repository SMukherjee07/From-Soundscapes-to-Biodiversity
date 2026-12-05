import type { Page } from "./researchContent";
export const birdnetRefinementPage = {
  "label": "Audio Refinement",
  "title": "Does a neural head or more of the recording help?",
  "blocks": [
    {
      "kind": "note",
      "title": "Development results only",
      "text": "This experiment uses only the 2,473 original development recordings. Neither the 616-recording original test nor the 350-recording external test is evaluated again. BirdNET’s previously reported 77.1% external accuracy remains the result of the original model."
    },
    {
      "kind": "paragraph",
      "text": "The first experiment holds the audio representation fixed and replaces logistic regression with a small neural classifier. The second retains more audio windows and compares mean, maximum, and concatenated mean-plus-maximum embeddings. The BirdNET 2.4 encoder is frozen throughout. This is classifier-head training, not fine-tuning of the full BirdNET network."
    },
    {
      "kind": "paragraph",
      "text": "The search was declared before these scores: four representations; logistic C values 0.1,1 and 10; two neural configurations; and 20,40 or 80 training epochs. The neural heads use 128 units with dropout 0.3 and weight decay 0.001, or 256 units with dropout 0.5 and weight decay 0.01. AdamW uses learning rate 0.001 and batches of 64. All 36 candidates share the original three spatial validation folds; scaling is fitted within each training fold."
    },
    {
      "kind": "paragraph",
      "text": "Denser extraction uses up to nine evenly spaced three-second windows at 48 kHz. Short recordings use fewer windows; start, middle and end are retained. Windows are pooled into one vector per recording, and are never split across training and validation or counted as independent observations. No predicted species score or true label selects the windows. The original three-window embeddings are numerically reproduced as a consistency check."
    },
    {
      "kind": "paragraph",
      "text": "The original selected logistic classifier averages 80.55% spatial validation accuracy. The best candidate in this predefined search averages 84.35%, a difference of+3.81 percentage points. The selected representation is Denser-window maximum, with a logistic classifier. This is model-selection evidence; it is not a new held-out accuracy."
    },
    {
      "kind": "table",
      "caption": "Best configuration within each representation/head family; all are development validation results",
      "head": [
        "Representation",
        "Classifier",
        "Mean validation accuracy",
        "Mean macro F1"
      ],
      "rows": [
        [
          "Denser-window maximum",
          "logistic",
          "84.35%",
          "0.821"
        ],
        [
          "Denser-window maximum",
          "neural",
          "83.59%",
          "0.811"
        ],
        [
          "Denser-window mean + maximum",
          "logistic",
          "83.58%",
          "0.815"
        ],
        [
          "Denser-window mean + maximum",
          "neural",
          "83.33%",
          "0.809"
        ],
        [
          "Denser-window mean",
          "logistic",
          "82.01%",
          "0.796"
        ],
        [
          "Denser-window mean",
          "neural",
          "81.67%",
          "0.787"
        ],
        [
          "Original up-to-3-window mean",
          "logistic",
          "80.55%",
          "0.780"
        ],
        [
          "Original up-to-3-window mean",
          "neural",
          "79.81%",
          "0.769"
        ]
      ]
    },
    {
      "kind": "figure",
      "file": "birdnet_refinement_v1/development_comparison.png",
      "caption": "The same development folds compare audio aggregation and classifier complexity."
    },
    {
      "kind": "paragraph",
      "text": "On the original three-window features, the tested neural heads did not outperform the existing logistic classifier: their best mean validation accuracy was 79.8%, versus 80.5%. A more complex classifier is therefore not automatically a better use of these limited recordings. Any benefit from a different representation must be distinguished from a benefit from the neural head."
    },
    {
      "kind": "figure",
      "file": "birdnet_refinement_v1/neural_learning_curves.png",
      "caption": "Training loss and spatial validation accuracy for the best neural configuration. The epoch count is selected across all three folds from the predeclared candidates."
    },
    {
      "kind": "paragraph",
      "text": "These development folds have been used in earlier searches, and overlap between the original recordings and BirdNET pretraining remains unresolved. Selecting the largest of 36 validation scores can overstate its expected performance on new recordings. The selected classifier has been refitted on all 2,473 development recordings and saved locally, but its generalization improvement remains untested. Another independently reserved recording collection is needed before claiming that the external accuracy has improved."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "All36 candidate results",
          "href": "/research/birdnet_refinement_v1/validation_comparison.csv"
        },
        {
          "label": "Paired fold results",
          "href": "/research/birdnet_refinement_v1/paired_fold_comparison.csv"
        },
        {
          "label": "Frozen protocol",
          "href": "/research/birdnet_refinement_v1/protocol.json"
        },
        {
          "label": "Selected configuration",
          "href": "/research/birdnet_refinement_v1/selection.json"
        },
        {
          "label": "Saved validation predictions",
          "href": "/research/birdnet_refinement_v1/validation_predictions.csv"
        },
        {
          "label": "Verification",
          "href": "/research/birdnet_refinement_v1/verification.json"
        },
        {
          "label": "Experiment code",
          "href": "/research/birdnet_refinement_v1/birdnet_refinement.py"
        },
        {
          "label": "Verification and figures code",
          "href": "/research/birdnet_refinement_v1/report_birdnet_refinement.py"
        },
        {
          "label": "Reproduction instructions",
          "href": "/research/birdnet_refinement_v1/BIRDNET-REFINEMENT-README.txt"
        }
      ]
    }
  ]
} as Page;
