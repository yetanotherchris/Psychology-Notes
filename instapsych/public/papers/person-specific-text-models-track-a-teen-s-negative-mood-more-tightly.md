# Person-specific text models track a teen's negative mood more tightly

- **Date:** 9 Jul 2026
- **Journal:** Journal of Psychopathology and Clinical Science
- **DOI:** https://doi.org/10.1037/abn0001150
- **Paper:** https://doi.org/10.1037/abn0001150
- **Free copy:** https://doi.org/10.1037/abn0001150
- **Tags:** #emotion #language #mental health #methods #development #social
- **Open science:** Open access (hybrid)

## Quick

A teenager's own writing pins down that teenager's negative mood a bit more tightly than one model built for everyone.

- 97 teens and 7680 text check-ins
- Personal models cut within-person error
- The best model differed by teen

## Findings

Short diary texts from adolescents can be scored with language tools, including a large language model, to approximate how negative they said they felt. Models built for one teen explained about as much as a single group model or GPT-4o, but they erred less within that teen, and the winning setup differed from person to person.

- 97 adolescents ages 14 to 18, about 77 percent girls and 23 percent boys, contributed 7,680 momentary texts
- Features came from dictionaries, topic models, and emotion ratings from GPT-4o
- Random forest and elastic-net models predicted negative affect, with importance scored by SHAP values
- R-squared was about 0.06 to 0.11 for group models, 0.06 to 0.10 for person models, and 0.06 to 0.10 for GPT-4o, while person models had lower error
- Picking each teen's best model correlated with observed emotion for 90.7 to 94.8 percent of participants

## Study details

- **Approach:** Quantitative
- **Participants:** 97 participants
- **Design:** Not reported
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Using natural language processing to track negative emotions in the daily lives of adolescents.

Tracking emotion fluctuations in adolescents' daily lives is important for understanding mood dynamics and identifying early markers of affective disorders. This study examines whether natural language processing (NLP) methods, including large language models (LLMs), can approximate adolescents' concurrent self-reported negative affect from ecological momentary assessment narratives. We compared nomothetic (group-level) and idiographic (individualized) models as well as different NLP techniques for capturing within-person emotion fluctuations. Ecological momentary assessment text responses from 97 adolescents (ages 14-18, 77.3% female, 22.7% male, NEMA = 7,680) were analyzed. Text features were extracted using dictionary-based approaches, topic modeling, and emotion ratings derived from a LLM (GPT-4o). Random Forest and Elastic Net Regression models predicted negative affect from text features, and SHapley Additive exPlanations values were used to assess feature importance. Key findings, interactive visualizations, and model comparisons are available via the website: https://emotracknlp.streamlit.app/. Idiographic models combining text features from different NLP approaches performed comparably to nomothetic models and to Generative Pre-Trained Transformer 4 Omni (GPT-4o) alone in R² (nomothetic:.06-.11, idiographic:.06-.10, GPT-4o:.06-.10) but yielded lower root-mean-squared error (nomothetic:.52-.88, idiographic:.47-.76, GPT-4o:.85-1.36), improving within-person precision. Importantly, there were substantial between-person differences in model performance and predictive linguistic features. When selecting the best-performing model for each participant (e.g., nomothetic or idiographic), significant correlations between predicted and observed emotion scores were found for 90.7%-94.8% of participants. Findings suggest that although nomothetic models and LLMs offer scalability, idiographic models provide greater predictive precision with sufficient within-person data. A personalized approach selecting optimal models for each individual may enhance emotion monitoring and inform targeted interventions through contextual text insights.

Permalink: https://instapsych.yetanotherchris.dev/#/p/person-specific-text-models-track-a-teen-s-negative-mood-more-tightly

