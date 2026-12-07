# How often you measure beats the exact spacing of waves

- **Date:** 22 Oct 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000876
- **Paper:** https://doi.org/10.1037/met0000876
- **Free copy:** https://doi.org/10.31234/osf.io/b3qt9
- **Tags:** #methods #mental health #identity #depression #decision
- **Open science:** Open access (green)

## Quick

In simulated panels, sample size and wave count mattered more than when the waves fell.

- Wave count and sample size lead
- Cross-effects stay hard to recover
- A mix of short and long gaps is proposed

## Findings

A simulation asked how to time repeated surveys when the goal is to recover the way two variables tug on each other. The number of waves and the number of people did more to recover those estimates than the way gaps between waves were arranged.

- The analysis uses a continuous-time random-intercept cross-lagged panel model and a Monte Carlo simulation across many generating conditions.
- A short-and-long-lags schedule mixes close and wide gaps, needs no prior knowledge of the dynamics, and suits unequal intervals.
- Cross-effects were especially hard to recover, with low estimation efficiency and low statistical power even in the most favorable conditions.
- The paper offers planning advice and open-source R code for building those schedules and fitting the model.
- An example applies the model to panel data on self-esteem and depression.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Longitudinal · Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** How to design a panel study for investigating bivariate dynamics using continuous-time modeling.

Designing effective longitudinal panel studies to capture bivariate dynamics requires making informed decisions about how many measurements to collect and when to collect them. This study examines how sample size, number of repeated measures, and various aspects of the temporal sampling schedule influence the recovery of bivariate dynamic parameters in panel data analyzed using a continuous-time random-intercept cross-lagged panel model (CT-RI-CLPM). Through a Monte Carlo simulation, we tested a range of population generating conditions. We also proposed a novel approach for planning sampling schedules: the short-and-long-lags design (SHALL), which deliberately combines closely spaced and widely spaced intervals. SHALL schedules are simple to implement, require no prior knowledge of the system dynamics, and take advantage of the capacity of continuous-time models to accommodate unequal time intervals. Our findings indicate that the number of measurement occasions and sample size, rather than the temporal distribution of the measures, are the primary determinants of parameter recovery. Cross-effects proved particularly difficult to recover, exhibiting low estimation efficiency and statistical power even under the most favorable conditions. We provide actionable recommendations for researchers planning panel data studies, along with open-source R code to facilitate the design of SHALL sampling schedules and for fitting the CT-RI-CLPM to new data sets. An empirical example illustrates the application of such model to data from an empirical panel study relating self-esteem and depression.

Permalink: https://instapsych.yetanotherchris.dev/#/p/how-often-you-measure-beats-the-exact-spacing-of-waves

