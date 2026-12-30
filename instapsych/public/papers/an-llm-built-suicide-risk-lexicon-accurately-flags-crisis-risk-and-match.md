# An LLM-built suicide risk lexicon accurately flags crisis risk and matches some deep learning models

- **Date:** 24 Sep 2026
- **Journal:** Journal of Psychopathology and Clinical Science
- **DOI:** https://doi.org/10.1037/abn0001152
- **Paper:** https://doi.org/10.1037/abn0001152
- **Free copy:** https://psycnet.apa.org/fulltext/2028-28243-001.pdf
- **Tags:** #clinical #language #methods #mental health
- **Open science:** Open access (hybrid)

## Quick

A GPT-4 Turbo-generated keyword list captured 49 suicide risk factors and flagged crisis chat risk as well as some deep learning models.

- Covers 49 known suicide risk factors
- Outperformed LIWC in crisis counseling chats
- Active ideation signaled imminent risk most strongly

## Findings

Using GPT-4 Turbo to automatically build a keyword list covering 49 known suicide risk factors produced an interpretable tool that accurately predicted risk in crisis counseling chats. Validated with clinician ratings, it modestly beat the standard LIWC lexicon and performed comparably to some black-box deep learning models.

- GPT-4 Turbo generated the Suicide Risk Lexicon spanning 49 established risk factors for suicidal thoughts and behaviors.
- After clinician validation, the lexicon predicted imminent risk in crisis counseling conversations.
- It modestly outperformed LIWC and matched some black-box deep learning models while remaining lightweight and interpretable.
- Active suicidal ideation and direct self-injury signaled imminent risk more strongly than passive ideation or depressed mood.
- The authors released a Python package called construct-tracker to help build lexicons in other domains.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Interviews
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Using large language models to create lexicons for interpretable text models with high content validity: The suicide risk lexicon.

Researchers often want to measure a variety of constructs such as anxiety, discrimination, or loneliness in text data from surveys, interviews, social media, and electronic health records. Using large language models (LLMs)-although optimal for text classification-remain infeasible for some researchers due to concerns around computational expertise, cost, privacy, and compute requirements. Therefore, some researchers prefer to use lightweight models for large data sets or interpretable models to avoid mistakes in high-stakes scenarios. Lexicons offer simple baselines to LLMs by searching for relevant phrases and can be used together with LLMs to guarantee capturing specific keywords. However, building new lexicons is resource intensive. In this study, we found that GPT-4 Turbo was able to automatically create a lexicon for 49 known risk factors for suicidal thoughts and behaviors, which we release as the Suicide Risk Lexicon. Generating a lexicon with LLMs quickly measures most constructs relevant for suicide risk detection, resulting in high content validity. This lexicon was able to accurately predict risk in crisis counseling conversations. After validating the lexicon with clinician ratings, the lexicon modestly outperformed the linguistic inquiry and word count lexicon, which has low content validity for mental illness, and performed similarly to some black-box deep learning models. We discovered that active suicidal ideation and direct self-injury were stronger indicators of imminent risk than passive suicidal ideation and depressed mood in this ecological setting of crisis counseling conversations. To simplify creating new lexicons for other research domains, we introduce a Python package, construct-tracker.

Permalink: https://instapsych.yetanotherchris.dev/#/p/an-llm-built-suicide-risk-lexicon-accurately-flags-crisis-risk-and-match

