# A new R package makes Bayesian model evaluation practical for latent variable models

- **Date:** 29 Jun 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000852
- **Paper:** https://doi.org/10.1037/met0000852
- **Tags:** #methods #cognition
- **Open science:** None reported

## Quick

A tutorial and new R package (bleval) show how to compute Bayesian information criteria and Bayes factors for latent variable models.

- Introduces the bleval R package
- Uses adaptive Gauss-Hermite quadrature
- Demonstrated on SEM, IRT, and multilevel models

## Findings

Comparing Bayesian latent variable models is often computationally difficult because researchers must integrate out unobserved variables to get marginal likelihoods. This tutorial introduces the R package bleval, walks through adaptive Gauss-Hermite quadrature approximations, and demonstrates its use on structural equation, item response, and multilevel models.

- Evaluating Bayesian latent variable models requires integrating out latent variables for information criteria and both latent variables and parameters for Bayes factors.
- The tutorial explains step-by-step how to approximate marginal likelihoods with adaptive Gauss-Hermite quadrature.
- It introduces the R package bleval, built specifically for information criteria and fully marginal likelihoods in Bayesian latent variable models.
- Empirical demonstrations cover structural equation, item response theory, multilevel, and Bayesian mixture models, examining quadrature node sensitivity and high-dimensional performance.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Not reported
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Bayesian evaluation for latent variable models: A tutorial on computing information criteria and bayes factors with the r package bleval.

Model evaluation is crucial in psychological methodology, particularly in the context of Bayesian latent variable models. Bayesian evaluation methods require integrating out latent variables to compute marginal likelihoods for information criteria and integrating both latent variables and model parameters to compute fully marginal likelihoods for Bayes factors. These processes can be computationally demanding, as likelihoods in many latent variable models are intractable. Moreover, the role of latent variables in model evaluation has been insufficiently addressed in applied research, likely due to a lack of practical guidance and user-friendly software. This tutorial fills these gaps by (a) offering step-by-step instructions for approximating marginal likelihoods using an efficient numerical method (i.e., adaptive Gauss-Hermite quadrature), (b) developing an R package, bleval, designed specifically for computing information criteria and fully marginal likelihoods in Bayesian latent variable models, and (c) demonstrating the application of this package to various empirical scenarios, including structural equation models, item response theory models, and multilevel models. The empirical examples also investigate practical issues such as the sensitivity of model evaluation results to the number of quadrature nodes, the performance of the numerical quadrature method in high-dimensional latent variable models, and the handling of latent class variables in Bayesian mixture models.

Permalink: https://instapsych.yetanotherchris.dev/#/p/a-new-r-package-makes-bayesian-model-evaluation-practical-for-latent-var

