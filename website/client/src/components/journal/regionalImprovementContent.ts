import type { Page } from "./researchContent";
export const regionalImprovementPage = {
  "label": "Regional Follow-up",
  "title": "Does equal attention to places improve regional recognition?",
  "blocks": [
    {
      "kind": "paragraph",
      "text": "This development-only follow-up changes the question from “How many recordings were correct?” to “How well does each state fare when its locations count equally?” It uses only the original 1,817 regional development recordings. The 487-recording original test and the separate 350-recording external species test are excluded from all new fitting and scoring."
    },
    {
      "kind": "paragraph",
      "text": "Five outer folds hold out whole spatial cells, stratified by state. Cells that cross a state boundary remain together, assigned to the stratum of their majority state. Every state contributes at least 14 cells to every outer validation fold, avoiding the earlier test’s one-cell Arizona concentration. Three inner spatial folds choose settings separately inside each outer training partition. Each recording receives exactly one outer prediction per method."
    },
    {
      "kind": "paragraph",
      "text": "The primary score first averages correctness within each cell, then across cells within each state, then across the three states. A constant-state predictor scores 33.3%. Ordinary training gives every recording equal influence. Balanced training gives each state equal total weight, each cell within that state equal weight, and shares that cell’s weight among its recordings. Both variants use the same folds and the same predefined searches."
    },
    {
      "kind": "table",
      "caption": "Nested spatial development validation; this is not a new final test",
      "head": [
        "Model",
        "Training",
        "Equal-state/place score",
        "Recording accuracy"
      ],
      "rows": [
        [
          "GradientBoosting",
          "Balanced",
          "43.6%",
          "51.1%"
        ],
        [
          "XGBoost",
          "Balanced",
          "43.5%",
          "49.1%"
        ],
        [
          "GradientBoosting",
          "Ordinary",
          "42.9%",
          "53.9%"
        ],
        [
          "XGBoost",
          "Ordinary",
          "41.7%",
          "55.1%"
        ],
        [
          "Logistic",
          "Balanced",
          "40.3%",
          "46.5%"
        ],
        [
          "Logistic",
          "Ordinary",
          "39.9%",
          "52.3%"
        ]
      ]
    },
    {
      "kind": "figure",
      "file": "regional_balanced_cv_v1/comparison.png",
      "caption": "Primary evaluation gives each state and its spatial cells equal influence. Scores cannot be directly compared with the earlier 66.5% pooled holdout accuracy."
    },
    {
      "kind": "paragraph",
      "text": "Balanced gradient boosting reaches 43.6% on the primary score, compared with 42.9% under ordinary training. Balanced XGBoost reaches 43.5%, compared with 41.7%. The paired descriptive intervals for these weighting differences include zero: gradient boosting −3.0 to +4.6 percentage points; XGBoost −2.5 to +5.6 points. There is no clear overall advantage established by this comparison."
    },
    {
      "kind": "figure",
      "file": "regional_balanced_cv_v1/state_recall_tradeoff.png",
      "caption": "Texas recognition improves while Arizona recognition falls; a single overall accuracy conceals this trade-off."
    },
    {
      "kind": "table",
      "caption": "Per-state recording recall on the same development predictions",
      "head": [
        "Model",
        "Training",
        "Arizona",
        "California",
        "Texas"
      ],
      "rows": [
        [
          "Logistic",
          "Ordinary",
          "55.2%",
          "61.5%",
          "9.4%"
        ],
        [
          "Logistic",
          "Balanced",
          "43.7%",
          "52.5%",
          "34.8%"
        ],
        [
          "GradientBoosting",
          "Ordinary",
          "58.9%",
          "61.1%",
          "10.3%"
        ],
        [
          "GradientBoosting",
          "Balanced",
          "49.1%",
          "60.6%",
          "25.0%"
        ],
        [
          "XGBoost",
          "Ordinary",
          "59.3%",
          "63.9%",
          "8.9%"
        ],
        [
          "XGBoost",
          "Balanced",
          "45.7%",
          "58.1%",
          "29.5%"
        ]
      ]
    },
    {
      "kind": "paragraph",
      "text": "For gradient boosting, Texas recall rises from 10.3% to 25.0%, while Arizona recall falls from 58.9% to 49.1%. For XGBoost, Texas rises from 8.9% to 29.5%, while Arizona falls from 59.3% to 45.7%. Weighting changes the trade-off; it does not create new evidence. Recordist overlap and dependence between nearby cells remain. This study follows earlier exploration and is developmental, not confirmatory."
    },
    {
      "kind": "paragraph",
      "text": "The practical implication is to improve geographic and species coverage, especially for Texas, before promising reliable state recognition. Another round of tuning cannot establish an 85% claim from these results. Species identity and recording practices can also explain regional signals; state prediction does not measure biodiversity."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "Complete comparison",
          "href": "/research/regional_balanced_cv_v1/comparison.csv"
        },
        {
          "label": "Per-state results",
          "href": "/research/regional_balanced_cv_v1/per_state.csv"
        },
        {
          "label": "Fold and location support",
          "href": "/research/regional_balanced_cv_v1/fold_state_support.csv"
        },
        {
          "label": "Nested model selections",
          "href": "/research/regional_balanced_cv_v1/selected_settings.csv"
        },
        {
          "label": "Paired weighting differences",
          "href": "/research/regional_balanced_cv_v1/paired_weighting_effect.csv"
        },
        {
          "label": "Saved predictions",
          "href": "/research/regional_balanced_cv_v1/predictions.csv"
        },
        {
          "label": "Protocol and limits",
          "href": "/research/regional_balanced_cv_v1/protocol.json"
        },
        {
          "label": "Run the regional follow-up",
          "href": "/research/regional_balanced_cv_v1/regional_balanced_cv.py"
        }
      ]
    },
    {
      "kind": "heading",
      "text": "A different question: species identification within each state"
    },
    {
      "kind": "paragraph",
      "text": "The following breakdown uses only previously saved predictions from the original 616-recording species test. It adds no training and no new test inference. The prediction list remains 105 species, but each state’s test subset contains a different species mixture. These figures must not be read as intrinsic state difficulty or as region-wise BirdNET results."
    },
    {
      "kind": "table",
      "caption": "Support for the original species-test regional breakdown",
      "head": [
        "Region",
        "Recordings",
        "Spatial cells",
        "Represented species"
      ],
      "rows": [
        [
          "AZ",
          "184",
          "38",
          "43"
        ],
        [
          "CA",
          "207",
          "51",
          "47"
        ],
        [
          "Global supplement",
          "172",
          "145",
          "56"
        ],
        [
          "TX",
          "53",
          "17",
          "24"
        ]
      ]
    },
    {
      "kind": "table",
      "caption": "Species-identification accuracy by acquired state",
      "head": [
        "Model",
        "Arizona",
        "California",
        "Texas"
      ],
      "rows": [
        [
          "NaiveBayes",
          "25.5%",
          "24.6%",
          "17.0%"
        ],
        [
          "DecisionTree",
          "14.7%",
          "16.9%",
          "3.8%"
        ],
        [
          "Logistic",
          "39.1%",
          "39.1%",
          "15.1%"
        ],
        [
          "AdaBoost",
          "21.7%",
          "22.2%",
          "1.9%"
        ],
        [
          "GradientBoosting",
          "34.8%",
          "34.3%",
          "17.0%"
        ],
        [
          "XGBoost",
          "30.4%",
          "30.9%",
          "3.8%"
        ],
        [
          "MLP",
          "36.4%",
          "36.7%",
          "11.3%"
        ],
        [
          "TrainingMajority",
          "2.2%",
          "8.7%",
          "0.0%"
        ]
      ]
    },
    {
      "kind": "paragraph",
      "text": "Logistic species identification reaches 39.1% in Arizona, 39.1% in California and 15.1% in Texas. Texas has only 53 test recordings covering 24 species. The “global supplement” is an acquisition category spanning many places, not a fourth region. BirdNET’s separate 77.1% external score was measured on a global collection and does not establish CA/AZ/TX-specific performance."
    },
    {
      "kind": "links",
      "links": [
        {
          "label": "Species results by region",
          "href": "/research/species_by_region_v1/comparison.csv"
        },
        {
          "label": "Support and coverage",
          "href": "/research/species_by_region_v1/support.csv"
        },
        {
          "label": "Breakdown code",
          "href": "/research/species_by_region_v1/species_results_by_region.py"
        }
      ]
    }
  ]
} as Page;
