# A stepwise deletion method aims to pick regression predictors with a false-selection guarantee

- **Date:** 17 Dec 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000886
- **Paper:** https://doi.org/10.1037/met0000886
- **Tags:** #methods #decision
- **Open science:** None reported

## Quick

A new regression selector tries to keep real predictors while tightly limiting false ones.

- Predictors are deleted from weakest to strongest
- Calibration targets a family-wise error rate
- Simulations beat several common selectors

## Findings

The fusion cascade removes predictors one at a time and stops when the next one is too strongly supported to drop. Simulations found higher true-positive rates than Holm and lower false inclusions than several penalized methods, while holding the family-wise rate under the global null.

- The procedure deletes predictors starting from the smallest absolute t statistic.
- Critical values are Monte Carlo calibrated so an empty model is returned with probability at least 1 minus alpha when no predictor is relevant.
- A closed-form approximation of those values is accurate to within 3% on the reported grid.
- Under the pure global null, it and Holm were the only methods holding the family-wise selection rate at alpha.

## Study details

- **Approach:** Quantitative
- **Participants:** Not reported
- **Design:** Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** A fusion cascade for predictor selection in linear regression.

Variable selection in linear regression typically targets prediction or parsimony but rarely provides a calibrated family-wise guarantee against spurious selection while retaining power. We introduce the fusion cascade for regression, a sequentially rejective procedure that deletes predictors one at a time-starting from the smallest absolute t statistic-and halts at the first predictor too strongly supported to remove. Its critical values c(k;n,p) are Monte Carlo calibrated so that, when no predictor is relevant, the empty model is returned with probability at least 1-α. To avoid recalibration, we provide a closed-form 32-parameter approximation of these values, accurate to within 3% across the grid 50≤n≤10,000, 5≤p≤500 (with p<n). In simulations against Holm, Akaike-information-criterion- and Bayesian-information-criterion-based selection, LASSO, elastic net, relaxed LASSO, and smoothly clipped absolute deviation, the fusion cascade occupies a distinctive region of the operating space: higher true-positive rates than Holm, especially under collinearity; much lower false-inclusion rates than the penalized and information-criterion methods; and no competitor, that is, both more powerful and less error-prone. Under the pure global null, it is, with Holm, the only method holding the family-wise selection rate at α, unlike the Bayesian information criterion, the smoothly clipped absolute deviation, and the Akaike information criterion. Because α enters the calibration directly, the procedure is a one-parameter family, not a fixed operating point: Its realized global-null rate tracks the nominal level, and at α=.20, it dominates the cross-validated penalized methods. The fusion cascade thus offers a transparent, family-wise-calibrated route to parsimonious, interpretable models with explicit protection against spurious selection.

Permalink: https://instapsych.yetanotherchris.dev/#/p/a-stepwise-deletion-method-aims-to-pick-regression-predictors-with-a-fal

