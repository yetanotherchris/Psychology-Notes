# Machine learning predicts statistical power for dynamic structural models in seconds instead of hours

- **Date:** 10 Dec 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000883
- **Paper:** https://doi.org/10.1037/met0000883
- **Tags:** #methods #decision
- **Open science:** None reported

## Quick

A new machine learning app estimates sample size power for complex time-based models in seconds rather than hours.

- Trained on 5,331 simulated study conditions
- Random forest cuts runtime to near-instant
- Free DSEMpwr app simplifies sample planning

## Findings

Planning sample sizes for complex time-series models in psychology usually takes hours of slow computer simulations. Using thousands of simulated conditions, a random forest model learned to estimate statistical power almost instantly and is now available in the free DSEMpwr web app.

- Standard Monte Carlo power checks for dynamic structural equation modeling (DSEM) are technically hard and computationally slow.
- Researchers simulated 5,331 design conditions by combining 93 parameter setups with varied sample sizes and time-point counts.
- Six machine learning models were trained to predict power for four fixed effects and tested on seven extra scenarios.
- A random forest model delivered strong accuracy and stability while cutting runtime from hours to near-instant results.
- The model is built into DSEMpwr, a Shiny app that helps researchers plan study sizes without running heavy simulations.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Power prediction and sample size planning for dynamic structural equation modeling: A machine learning approach using the shiny app DSEMpwr.

The reproducibility crisis in psychological research underscores the imperative for studies to possess adequate statistical power. However, conducting power analysis for dynamic structural equation modeling (DSEM) remains methodologically challenging, because the standard approach of Monte Carlo simulation is hindered by DSEM's complex parameter structure, rendering it computationally expensive and technically demanding. To address this issue, we introduce a surrogate modeling framework that reformulates power analysis for DSEM into a machine learning prediction task. Under a bivariate DSEM specification, we constructed 93 parameter configurations by systematically varying the fixed effects of the random autoregressive, cross-lagged, and innovation-variance parameters. These configurations were then combined with different sample sizes and numbers of time points, yielding 5,331 data-generating conditions. For each condition, statistical power for four target fixed effects was estimated via Monte Carlo simulation. Six machine learning models were trained on this data set to map design configurations to statistical power, with the more accurate shortlisted and further validated on seven additional scenarios. Based on its high predictive accuracy and stability, the random forest model was selected as the final surrogate for DSEM power prediction, reducing computation time from hours to near-instantaneous. To improve accessibility, we implemented this framework in a Shiny application, DSEMpwr, enabling rapid power prediction for DSEM designs without requiring extensive simulations or advanced technical expertise. The proposed approach not only alleviates a key methodological bottleneck in DSEM research but also supports broader efforts within psychology to enhance methodological rigor and scientific reproducibility.

Permalink: https://instapsych.yetanotherchris.dev/#/p/machine-learning-predicts-statistical-power-for-dynamic-structural-model

