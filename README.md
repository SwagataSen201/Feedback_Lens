# FeedbackLens
### Customer Feedback Analytics for Food Delivery Platforms

FeedbackLens is a customer-feedback analytics project that explores Google Play Store reviews for **Swiggy** and **Zomato**. It uses data cleaning, exploratory data analysis (EDA), and natural language processing (NLP) to examine customer experience, recurring complaint themes, review sentiment, and developer-response patterns.

The project is designed as a portfolio case study demonstrating a structured analytics workflow—from raw review data to interpretable findings that can inform product and customer-experience decisions.

> **Project status:** Completed end-to-end — data inspection, data cleaning, EDA, NLP sentiment and theme analysis (`01_notebooks/`, `02_reports/`), comparative Power BI dashboard (`03_powerbi/`), and live interactive web application MVP (`04_web_app/`).

---

## Full Case Study

The GitHub repository contains the technical implementation and supporting project files. The Notion case study provides the complete analytical narrative.

**Case Study:** **[FeedBack Lens Case Study](https://app.notion.com/p/FeedbackLens-AI-Powered-Customer-Feedback-Intelligence-Platform-4095ad086f5880dd9696d0d1f7e14f54?source=copy_link)**

## 1. Project objectives

- Examine customer ratings and review patterns for Swiggy and Zomato.
- Identify recurring customer complaint themes.
- Explore frequently occurring words, bigrams, and trigrams.
- Analyse review sentiment using VADER.
- Compare sentiment classifications with star ratings.
- Examine developer-response coverage and its distribution across rating levels.
- Translate the findings into product-management and customer-experience insights.

## 2. Dataset

The project uses the Kaggle dataset:

**Zomato and Swiggy Play Store Reviews**  
Source: [Kaggle dataset](https://www.kaggle.com/datasets/saloni1712/zomato-and-swiggy-play-store-reviews)

The dataset contains Google Play Store customer reviews for two food-delivery applications.

| Dataset | Reviews in the cleaned dataset |
|---|---:|
| Swiggy | 200,771 |
| Zomato | 264,764 |
| **Combined** | **465,535** |

The analysis uses review text and star ratings for NLP, alongside additional fields such as review dates, helpful-vote counts, app versions, and developer responses where relevant.

### Dataset licence and attribution

The Kaggle dataset is identified as **Creative Commons Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)**.

- Dataset source: [Kaggle – Zomato and Swiggy Play Store Reviews](https://www.kaggle.com/datasets/saloni1712/zomato-and-swiggy-play-store-reviews)
- Licence: [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/)
- The dataset is third-party material and is not owned by the FeedbackLens project author.
- Raw and cleaned review datasets are not included in this repository.
- The licence does not grant permission to publicly distribute adapted material. The publication of derived datasets or other transformed source material requires separate assessment.

The project is an independent portfolio analysis and is not affiliated with or endorsed by Swiggy, Zomato, or the dataset publisher.

## 3. Project workflow

The project follows these stages:

1. **Data inspection** — examined dataset dimensions, columns, data types, missing values, duplicate records, and rating distributions.
2. **Data cleaning** — prepared separate working datasets, reviewed data-quality issues, standardised fields, and exported processed datasets for analysis.
3. **Exploratory data analysis (EDA)** — examined ratings, complaint themes, developer responses, and other review characteristics.
4. **NLP preprocessing** — normalised review text, expanded common contractions, tokenised text, and filtered stopwords while preserving negation terms.
5. **Text frequency analysis** — examined frequent words and common two-word and three-word phrases.
6. **Sentiment analysis** — used VADER compound scores to classify review sentiment and compared the classifications with star ratings.
7. **Comparative analysis** — examined similarities and differences between the two platforms.
8. **Power BI visualisation** — planned dashboard development to present key metrics and comparisons.

## 4. Key findings

The following figures are taken from the reported analysis outputs.

### 4.1 Complaint-theme analysis

The three largest complaint categories were Customer Support, Refunds and Cancellations, and Delivery Issues.

| Metric | Swiggy | Zomato |
|---|---:|---:|
| Complaint-theme assignments | 64,340 | 77,992 |
| Assignments in the top three themes | 53,932 | 63,538 |
| Top-three share of theme assignments | 83.82% | 81.47% |

These figures indicate that the three largest assigned complaint themes account for most of the theme assignments in both datasets. Theme assignment is a categorisation result, not proof that every review describes only one issue.

### 4.2 Developer-response analysis

| Metric | Swiggy | Zomato |
|---|---:|---:|
| Total reviews | 200,771 | 264,764 |
| Reviews with developer responses | 197,229 | 99,107 |
| Reviews without developer responses | 3,542 | 165,657 |
| Developer-response rate | 98.24% | 37.43% |

Swiggy has a substantially higher recorded developer-response rate in this dataset. This measures the presence of a response in the dataset; it does not measure response quality, resolution, or customer satisfaction.

### 4.3 VADER sentiment analysis

| Sentiment | Swiggy reviews | Swiggy share | Zomato reviews | Zomato share |
|---|---:|---:|---:|---:|
| Positive | 93,975 | 46.81% | 141,894 | 53.59% |
| Negative | 84,114 | 41.90% | 98,815 | 37.32% |
| Neutral | 22,682 | 11.30% | 24,055 | 9.09% |

The sentiment categories were generated using VADER compound scores. They represent automated text-based classifications and should not be interpreted as verified customer sentiment labels.

### 4.4 Sentiment and star ratings

For both platforms, the percentage of positive VADER classifications generally increases as star ratings rise, while negative classifications generally decrease.

For example:

- Swiggy: negative sentiment accounts for 71.27% of 1-star reviews and positive sentiment accounts for 89.33% of 5-star reviews.
- Zomato: negative sentiment accounts for 72.49% of 1-star reviews and positive sentiment accounts for 89.74% of 5-star reviews.

Some reviews have sentiment classifications that do not align with their star ratings. These disagreements are useful cases for further inspection; they do not automatically mean either the rating or the sentiment classifier is incorrect.

## 5. NLP methodology

The NLP workflow included:

- Lowercase text normalisation.
- Expansion of common English contractions.
- URL removal and whitespace standardisation.
- Word tokenisation.
- Stopword filtering while preserving negation words.
- Word-frequency analysis.
- Bigram and trigram frequency analysis.
- VADER compound-score calculation and sentiment categorisation.

### Methodological limitations

- Lowercasing removes capitalisation cues that VADER can use when assessing emphasis.
- VADER is a lexicon- and rule-based sentiment tool; its output is not a manually validated ground-truth label.
- Informal language, spelling errors, sarcasm, mixed opinions, and context-specific expressions can affect classification.
- Complaint-theme categories should be interpreted according to the categorisation method and rules documented in the analysis.
- The dataset represents the collected reviews and should not be assumed to represent every customer or every transaction on either platform.

## 6. Repository structure

The project is organised into dataset, notebook, and report folders. The following is the intended structure; dashboard and asset folders are to be populated as those stages are completed.

```text
Feedback_Lens/
│
├── 01_notebooks/                # Data cleaning, EDA & NLP sentiment/theme modeling notebooks
│
├── 02_reports/                  # Analytical & technical documentation
│   ├── dataset_inspection.md
│   ├── swiggy_cleaning_report.md
│   ├── zomato_cleaning_report.md
│   ├── swiggy_eda_report.md
│   ├── zomato_eda_report.md
│   ├── swiggy_nlp_report.md
│   └── zomato_nlp_report.md
│
├── 03_powerbi/                  # Interactive Power BI executive report
│   └── Feedback Lens Dashboard.pbix
│
├── 04_web_app/                  # Interactive React + TypeScript product analytics web app
│   ├── public/                  # Static assets & icons
│   ├── src/                     # Dashboard views, CSV uploader, pain-point & opportunity modules
│   ├── supabase/migrations/     # Database schema migrations
│   ├── index.html
│   └── package.json
│
├── LICENSE
├── README.md
└── .gitignore

```

## 7. Tools and technologies

The project workflow has used:

* **Python** — analysis and data processing.
* **Pandas** — tabular data inspection and cleaning.
* **NumPy** — numerical operations.
* **Matplotlib / Seaborn** — exploratory visualisation.
* **NLTK** — tokenisation and stopword processing.
* **VADER Sentiment** — lexicon-based sentiment analysis.
* **Jupyter Notebook** — reproducible analysis workflow.
* **Visual Studio Code** — development environment.
* **Git and GitHub** — version control and project documentation.
* **Power BI Desktop** — interactive executive dashboard (`03_powerbi/`).
* **Bolt.new (React, TypeScript, Tailwind CSS)** — interactive product analytics web application (`04_web_app/`).

## 8. Completed deliverables

* A documented and reproducible Python NLP & EDA workflow (`01_notebooks/` and `02_reports/`).
* A comparative Swiggy and Zomato Power BI dashboard (`03_powerbi/Feedback Lens Dashboard.pbix`).
* A live interactive FeedbackLens web application MVP (`04_web_app/`): **[Launch Live Web App](https://feedbacklens-ai-plat-bqa0.bolt.host/overview)** 

## 9. Author and project status

FeedbackLens is an independent portfolio project developed to demonstrate practical skills in data analytics, exploratory analysis, natural language processing, and business-focused insight communication.

**Current status:** Completed end-to-end — Python data cleaning, EDA, and NLP sentiment/theme analysis (`01_notebooks/`, `02_reports/`), comparative Power BI dashboard (`03_powerbi/`), and live interactive web application MVP (`04_web_app/`).

---

*Disclaimer: Findings are based on the supplied review dataset and the project's reported analysis outputs. They do not represent official performance metrics published by Swiggy or Zomato. All third-party dataset rights remain subject to the original source licence and any other applicable rights.*
