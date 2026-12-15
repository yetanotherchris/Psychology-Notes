# A streamlined regression workflow in free R software simplifies causal tracking over time without heavy simulations

- **Date:** 27 Jul 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000844
- **Paper:** https://doi.org/10.1037/met0000844
- **Tags:** #methods #depression #social
- **Open science:** None reported

## Quick

A new guide runs a simpler causal method in free R software, avoiding heavy simulations when variables shift over time.

- Sequential regressions replace complex joint simulations
- Handles mixed confounders with doubly robust option
- Demonstrated in R using exclusion and depression

## Findings

Tracking cause and effect over time gets tricky when earlier treatments and changing background factors influence each other. A tutorial shows how the iterated conditional expectation variant of the parametric g-formula runs in the free R package lavaan using simple sequential regressions instead of complex simulations.

- Time-varying confounders that feed back into later treatments complicate causal inference in longitudinal psychology studies.
- Unlike Monte Carlo g-formula methods, the iterated conditional expectation (ICE) approach needs only sequential regressions for mean outcomes across time points.
- Skipping joint-distribution simulations makes ICE less vulnerable to model misspecification and works with continuous, binary, or categorical confounders, with an optional doubly robust safeguard.
- The tutorial demonstrates ICE in the free R package lavaan using a running example of social exclusion affecting depression plus real-world study data.

## Study details

- **Approach:** Quantitative
- **Participants:** Not reported
- **Design:** Longitudinal
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Leveraging lavaan for iterated conditional expectations: A streamlined parametric g-formula.

Longitudinal designs are widely used to assess causal effects that develop over time. But treatment-confounder causal feedback complicates adjusting for time-varying confounding. An established solution from the causal inference literature is parametric g-formula. In this tutorial, I introduce a streamlined variant: the iterated conditional expectation (ICE). Parametric g-formula using ICE requires only a sequence of regression models for the mean outcomes at consecutive time points. It is thus ideally suited for repeatedly measured outcomes, as frequently encountered in psychological research. Unlike conventional Monte Carlo parametric g-formula, ICE does not require modeling or simulating random draws from the joint distribution of time-varying confounders and outcomes. This makes ICE less susceptible to model misspecification biases and more versatile in handling continuous and noncontinuous (e.g., binary or categorical) time-varying confounders. A doubly robust version of ICE using correctly specified treatment models can further protect against biases from incorrectly specified outcome models. To make parametric g-formula with ICE accessible to a broad audience of applied researchers, I offer an implementation using lavaan, a popular, user-friendly, and free statistical modeling software in R. A running example of the causal effect of social exclusion on depression over time aids in perceiving the causal assumptions, interpreting the causal effect estimands, and following the estimation procedure. Finally, I illustrate how to apply ICE using data from a real-world study. Parametric g-formula using ICE is elegant, computationally efficient, and easy to apply in practice.

Permalink: https://instapsych.yetanotherchris.dev/#/p/a-streamlined-regression-workflow-in-free-r-software-simplifies-causal-t

