# AI models scoring open-ended mental health answers show little demographic bias, though errors grow with symptom severity

- **Date:** 9 Nov 2026
- **Journal:** Journal of Psychopathology and Clinical Science
- **DOI:** https://doi.org/10.1037/abn0001183
- **Paper:** https://doi.org/10.1037/abn0001183
- **Free copy:** https://doi.org/10.1037/abn0001183
- **Tags:** #clinical #language #depression #anxiety
- **Open science:** Open access (hybrid)

## Quick

AI tools rating open-ended mental health replies showed little demographic bias, and training adjustments fixed their larger errors on severe symptoms.

- Strong accuracy across 1,260 open-ended replies
- Minimal bias by age, gender, or income
- Downsampling removed severity-linked rating errors

## Findings

Language models predicted depression and anxiety scores from people's own open-ended descriptions with strong accuracy (r > .60) and minimal bias across age, gender, education, employment, or income. Prediction errors were larger for people with more severe symptoms, but downsampling the training data removed that severity bias.

- 1,260 participants wrote open-ended mental health descriptions alongside PHQ-9 depression and GAD-7 anxiety questionnaires.
- Ridge regression on LLM text embeddings predicted symptom severity at r > .60.
- Most sociodemographic and linguistic factors showed minimal links to absolute prediction errors.
- Higher depression (β = .193, p = .038) and anxiety (β = .252, p = .003) severity predicted larger errors, which downsampling eliminated.

## Study details

- **Approach:** Quantitative
- **Participants:** 1,260 participants
- **Design:** Not reported
- **Effect size:** Not reported
- **Significance:** p=.038

## Paper

**Title:** Evidence of limited biases in probed language-based assessments.

Large language models enable increasingly accurate language-based assessments (LBAs) of psychopathology. As these tools are more widely deployed in real-world settings, a critical question emerges: Do these tools work equally well for everyone? We examined whether probed LBAs, in which individuals respond to open-ended mental health questions in their own words, exhibit systematic biases that could undermine their clinical utility. We collected open-ended mental health descriptions from 1,260 participants alongside validated depression (Patient Health Questionnaire–9) and anxiety (Generalized Anxiety Disorder Scale–7) scores. We converted these descriptions to numeric representations using large-language-model-generated embeddings and applied ridge regression to predict symptom severity, achieving strong predictive accuracy (r >.60). We then examined whether assessment differences were systematically associated with sociodemographic factors (gender, age, education, employment, and income) or linguistic characteristics. Our analysis revealed limited evidence of demographic or linguistic bias: Most variables showed minimal association with assessment errors (i.e., the absolute differences between the LBAs and self-reports). However, higher depression and anxiety severity were associated with larger absolute assessment differences (standardized β =.193, p =.038; β =.252, p =.003). We explored mitigation strategies, finding that downsampling training data eliminated the bias for depression and anxiety. Our findings indicate that probed LBAs exhibit limited bias overall, particularly regarding sociodemographic equity. However, the observed severity-related pattern highlights a fundamental challenge. General Scientific Summary Artificial intelligence tools that analyze the answers to open-ended questions show promise for assessing how severely someone is experiencing depression or anxiety. This study finds that these tools perform reasonably well and show fewer demographic biases than might be expected, with only limited differences in accuracy across groups defined by age, gender, or other characteristics. Where such differences do emerge, simple adjustments to how the tools are developed can, in some cases, meaningfully reduce them, suggesting a path toward more equitable language-based mental health assessment.

Permalink: https://instapsych.yetanotherchris.dev/#/p/ai-models-scoring-open-ended-mental-health-answers-show-little-demograph

