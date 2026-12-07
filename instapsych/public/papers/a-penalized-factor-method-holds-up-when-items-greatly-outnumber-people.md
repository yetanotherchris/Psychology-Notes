# A penalized factor method holds up when items greatly outnumber people

- **Date:** 5 Oct 2026
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000874
- **Paper:** https://doi.org/10.1037/met0000874
- **Free copy:** https://psycnet.apa.org/fulltext/2028-37004-001.pdf
- **Tags:** #methods #cognition #social
- **Open science:** Open access (hybrid)

## Quick

This factor tool is meant for very wide data. It can show what groups share and where they differ, provided the factors stay uncorrelated.

- Built for high-dimensional item sets
- Penalties favor simple shared loadings
- Only uncorrelated factors for now

## Findings

Usual multigroup factor models get unstable or slow once a questionnaire has far more items than respondents. A regularized approach that zeros out weak loadings, and that draws groups toward similar loadings when the data allow it, recovered the loading pattern and the group differences more cleanly than older rotation and penalty techniques, even in small samples.

- The method is built for multigroup exploratory factor analysis when the variable count is large relative to sample size.
- A zero-inducing constraint and a fusion penalty encourage simple structure and cross-group similarity when the data support it.
- For now it is limited to orthogonal factors and to comparisons of correlation patterns.
- In simulations based on common designs, it recovered loading structure and invariance better than rotation-based and penalized alternatives.
- Empirical examples include a setting with tens of thousands of variables, showing both shared and group-specific structure.

## Study details

- **Approach:** Not reported
- **Participants:** Not reported
- **Design:** Computational
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Regularized multigroup exploratory approximate factor analysis with orthogonal factors.

Exploring similarities and differences in measurement models across groups is a central task in the behavioral and social sciences. Multigroup exploratory factor analysis is often used for this purpose, yet existing approaches face challenges when the number of variables is large relative to the sample size. Such high-dimensional settings are increasingly common as a result of digitalization and technological advances in measurement. In this article, we propose a multigroup regularized exploratory approximate factor analysis method that addresses these challenges. The method combines a zero-inducing constraint with a fusion penalty to obtain solutions that exhibit simple structure and similarity of factor loadings across groups when supported by the data. The method is applicable in settings where traditional approaches become unstable or computationally demanding. An important limitation is that the method is currently restricted to orthogonal factors and focuses on the comparison of correlation patterns between groups. In a simulation study based on commonly used multigroup factor analysis designs and including conditions with small sample sizes relative to the number of variables, the proposed method shows substantially improved recovery of both factor loading structure and (non)invariance of factor loadings compared with existing rotation-based and penalized approaches. Applications to empirical data, including a truly high-dimensional setting with tens of thousands of variables, illustrate that the method scales to large data and can reveal both shared and group-specific aspects of measurement models.

Permalink: https://instapsych.yetanotherchris.dev/#/p/a-penalized-factor-method-holds-up-when-items-greatly-outnumber-people

