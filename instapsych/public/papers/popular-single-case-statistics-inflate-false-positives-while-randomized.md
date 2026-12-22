# Popular single-case statistics inflate false positives, while randomized start timing enables valid tests

- **Date:** 29 Oct 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000879
- **Paper:** https://doi.org/10.1037/met0000879
- **Free copy:** https://doi.org/10.17605/osf.io/sez2t
- **Tags:** #methods #clinical
- **Open science:** Open access (green)

## Quick

Many standard tests for single-person studies give false alarms when data points depend on prior ones; randomizing treatment start enables a valid randomization test instead.

- Tested six methods across simulated short series
- Regression and overlap stats inflate false alarms
- Randomizing start timing preserves accuracy and power

## Findings

Short single-person time-series studies often suffer from linked measurements over time that skew common statistical tests. Simulations of six analysis methods found that regression, nonoverlap, and Hedges's g frequently produce false alarms or poor accuracy, whereas a randomization test with a randomized start point keeps error rates valid and stays competitive on power.

- Monte Carlo simulations tested six single-case analysis tools across series lengths of 15, 30, and 60, varying autocorrelation, baseline trends, and effect shapes.
- Regression-based models reached false-positive rates of 0.27 to 0.37 at high autocorrelation (0.6) with interval coverage dropping to 0.62.
- Nonoverlap of all pairs reached a 1.00 false-positive rate under baseline trends, while Hedges's g coverage fell from 0.95 to 0.69 (flat) and 0.00 (trending).
- Once false-positive rates were matched, randomization tests proved at least as powerful as regression in equal-allocation level-change setups with 30 or more points.
- Randomizing when the intervention begins restores valid significance levels and is recommended as the main safeguard.

## Study details

- **Approach:** Quantitative
- **Participants:** 15 participants
- **Design:** Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Evaluating statistical methods for single-case designs under serial dependence: Precision, validity, and sensitivity.

Single-case experimental designs involve short, serially dependent time series that complicate statistical inference. This Monte Carlo simulation evaluated six methods (nonoverlap of all pairs, Tau-U, Hedges's g, piecewise regression, randomization tests, and Bayesian generalized linear models) for Type I error, power, and interval coverage, each assessed for the methods that admit it, across series lengths (N = 15, 30, 60), autocorrelation (ρ = 0,.3,.6), baseline trend, and effect structure within an AB design. The two regression-based methods showed Type I error rates reaching.27-.37 at ρ =.6 and coverage as low as.62. The Type I error rate for nonoverlap of all pairs was inflated with autocorrelation and reached 1.00 under a baseline trend. Coverage for Hedges's g fell from.95 to.69 under a flat baseline and collapsed to.00 under a trending baseline. Because these methods did not control Type I error, their nominally higher power is not commensurable with that of a valid test: At a common calibrated Type I error rate, the randomization test was at least as powerful as either regression method in every equal-allocation level-change condition at N ≥ 30. The apparent validity-sensitivity trade-off is therefore largely an artifact of comparing tests that operate at different actual significance levels, compounded by applying a randomization test to a design containing no randomization. Randomizing the intervention start point restored the test to the largest significance level its discrete reference distribution admits. Type I error control is treated as a prerequisite, and design-level randomization is recommended as the principal remedy.

Permalink: https://instapsych.yetanotherchris.dev/#/p/popular-single-case-statistics-inflate-false-positives-while-randomized

