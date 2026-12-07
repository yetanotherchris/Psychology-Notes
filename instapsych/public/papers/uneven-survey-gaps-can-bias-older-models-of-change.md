# Uneven survey gaps can bias older models of change

- **Date:** 5 Jun 2025
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000766
- **Paper:** https://doi.org/10.1037/met0000766
- **Free copy:** https://osf.io/4enj3_v1/download
- **Tags:** #methods #development #health #social
- **Open science:** Open access (green)

## Quick

A software mix lets forest models of change handle survey dates that are not evenly spaced.

- Equal spacing was the old default
- Earlier continuous-time trees were too slow
- Checked in simulation and European survey data

## Findings

Forest tools that hunt for group differences in a structural model have mostly assumed equal time gaps, which can skew estimates when surveys are irregular. A new continuous-time version joins existing software so those forests are practical, then checks them in a simulation and on a European survey of health, ageing, and retirement.

- Until recently the semtree package fit only discrete-time models, which can bias results when intervals are uneven.
- An earlier continuous-time tree update still produced biased results and was too slow for forests.
- Score-guided algorithms made continuous-time forests feasible.
- The new build links ctsemOMX, semtree's splitting tools, and strucchange's score-guided tests.
- Performance is examined in a Monte Carlo study and illustrated with the Survey of Health, Ageing, and Retirement in Europe.

## Study details

- **Approach:** Quantitative
- **Participants:** Not reported
- **Design:** Longitudinal
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Continuous-time structural equation model forests.

Structural equation model (SEM) trees and forests are valuable tools for exploring predictors of group differences in SEM parameters. In longitudinal studies, in particular, they hold significant potential for investigating heterogeneity in change and dynamics. In past research, longitudinal SEM trees and forests have been predominantly estimated with the R package semtree, which, until recently, only allowed the estimation of discrete-time models. The problem of discrete-time models is that they may lead to biased estimates when measurement intervals are unevenly spaced, which is frequent in longitudinal studies. As a solution to this problem, recent updates in the semtree package included SEM trees based on continuous-time (CT) models, which do not require constant intervals and can easily adapt to irregular sampling schemes. This implementation, however, yielded biased results and involved a computational burden that was prohibitive for forests. Only very recent work on score-guided algorithms, along with corresponding software implementations, have made CT-SEM forests feasible for empirical practice. In this article, we present a novel implementation of CT-SEM forests that combines the ctsemOMX package for CT modeling, the recursive partitioning infrastructure of the semtree package, and the score-guided covariate testing procedures of the strucchange package. Next, we systematically examine the performance of CT-SEM forests through a Monte Carlo study and illustrate the approach on empirical data from the Survey of Health, Ageing, and Retirement in Europe. Finally, we explore various alternatives for using the information provided by CT-SEM forests and discuss the benefits and limitations of the approach.

Permalink: https://instapsych.yetanotherchris.dev/#/p/uneven-survey-gaps-can-bias-older-models-of-change

