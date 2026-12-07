# Simulations can test when a phone should nudge about drinking

- **Date:** 16 Feb 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000810
- **Paper:** https://doi.org/10.1037/met0000810
- **Tags:** #mental-health #clinical #decision #methods
- **Open science:** None reported

## Quick

Rules that time a drinking nudge can be compared in simulation before anyone builds the app study.

- Rules decide when a nudge goes out
- Adaptive and fixed cutoffs were compared
- Code is shared for the dry run

## Findings

Phone programs that step in just before a drink depend on rules for when to act, and those rules are rarely checked before a study launches. Using records of craving and alcohol use plus simulated data, this work shows how to compare adaptive rules and fixed cutoffs ahead of a real smartphone trial.

- Rules included previous-day mean craving, online logistic regression, and fixed thresholds such as a craving score larger than 1 on a 7-point scale.
- Each rule was scored with a confusion matrix on accuracy, specificity, sensitivity, and how many interventions were sent before drinking.
- The checks were repeated on simulated data sets with different underlying distributions.
- A multilevel logistic regression looked for the strongest link between predictor and outcome across time lags.
- A tutorial and analysis code are provided for running these checks before a smartphone study.

## Study details

- **Approach:** Quantitative
- **Participants:** Not reported
- **Design:** Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Timing of a just-in-time intervention to reduce alcohol consumption: A simulation approach to optimize decision rules.

The effectiveness of a just-in-time adaptive intervention relies on accurate algorithms (i.e., decision rules), that determine when and how interventions should be administered. Yet, so far, there is a lack of empirical investigations that evaluate the performance of decision rules. Simulation can be a useful tool to evaluate and refine a range of decision rules prior to implementing just-in-time adaptive interventions in real-world settings. In this study, we evaluate the performance of various decision rules using both an existing data set and a simulated data set that includes measures of craving and alcohol consumption. The tested decision rules consist of adaptive algorithms, like previous-day mean craving and online logistic regression, as well as fixed thresholds (e.g., a craving score larger than 1 on a 7-point Likert scale). For each decision rule, we generated confusion matrices and compared them across performance metrics, including accuracy, specificity, and sensitivity, as well as the number of interventions sent prior to drinking. To assess the robustness of our findings, we simulated a range of data sets with varying underlying distributions and tested the decision rule performance across these conditions. In addition, we conducted a multilevel logistic regression to identify the strongest association between the predictor and outcome variable across time lags. The presented method illustrates an approach to test and refine one's decision rules prior to launching a time-intensive, smartphone-based real-time intervention. A tutorial for conducting such simulations, as well as analysis codes, is provided online and in supplementary materials.

Permalink: https://instapsych.yetanotherchris.dev/#/p/simulations-can-test-when-a-phone-should-nudge-about-drinking

