# Two random forest imputation methods cut bias best in propensity score studies

- **Date:** 13 Jun 2024
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000676
- **Paper:** https://doi.org/10.1037/met0000676
- **Free copy:** https://osf.io/a47w6/download
- **Tags:** #methods #bias #development
- **Open science:** Open access (green)

## Quick

Filling missing study data with PI or missForest gives fairer results than other random forest tools. This held true for small and large samples alike.

- PI and missForest outperformed competing random forest tools
- Bias stayed lower across sample sizes and missing patterns
- Real kindergarten reading data illustrated all five approaches

## Findings

When observational studies have missing background details, filling in those gaps with proximity imputation or missForest leads to less biased treatment estimates than competing random forest approaches. This advantage held steady across different sample sizes and missing-data patterns in computer simulations.

- Observational studies often use propensity score analysis to reduce selection bias, which requires handling missing background variables.
- Computer simulations tested random forest gap-filling approaches, including Caliber, proximity imputation (PI), and missForest.
- PI and missForest produced less bias in estimating average treatment effects than the other methods, regardless of sample size or how data went missing.
- A real-world example applied five methods to Early Childhood Longitudinal Study data (2010-2011 kindergarten class) to examine center-based care and children's reading.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Longitudinal · Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** A comparison of random forest-based missing imputation methods for covariates in propensity score analysis.

Propensity score analysis (PSA) is a prominent method to alleviate selection bias in observational studies, but missing data in covariates is prevalent and must be dealt with during propensity score estimation. Through Monte Carlo simulations, this study evaluates the use of imputation methods based on multiple random forests algorithms to handle missing data in covariates: multivariate imputation by chained equations-random forest (Caliber), proximity imputation (PI), and missForest. The results indicated that PI and missForest outperformed other methods with respect to bias of average treatment effect regardless of sample size and missing mechanisms. A demonstration of these five methods with PSA to evaluate the effect of participation in center-based care on children's reading ability is provided using data from the Early Childhood Longitudinal Study, Kindergarten Class of 2010-2011.

Permalink: https://instapsych.yetanotherchris.dev/#/p/two-random-forest-imputation-methods-cut-bias-best-in-propensity-score-s

