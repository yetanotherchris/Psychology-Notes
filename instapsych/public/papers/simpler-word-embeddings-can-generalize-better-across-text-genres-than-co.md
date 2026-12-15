# Simpler word embeddings can generalize better across text genres than context-aware language models

- **Date:** 12 Jun 2025
- **Journal:** Psychological Methods
- **DOI:** https://doi.org/10.1037/met0000768
- **Paper:** https://doi.org/10.1037/met0000768
- **Free copy:** https://osf.io/j9g4a_v1/download
- **Tags:** #methods #language
- **Open science:** Open access (green)

## Quick

A guide to scoring text in psychology compares three embedding methods and notes simpler word vectors often cross genres best.

- Compares three vector methods for psychological text
- Simpler embeddings may generalize better across genres
- Method choice depends on prompts or labeled data

## Findings

Psychologists using vector embeddings to score traits or themes in text face trade-offs between context-aware language models and simpler word-based methods. Comparing word-list, questionnaire-based, and labeled-example techniques shows that simpler embeddings can travel better across varied writing styles, while each scoring approach suits different research tasks.

- The guide compares three ways to measure psychological concepts in embedding space: distributed dictionary representation, contextualized construct representation, and correlational anchored vectors.
- Although large language models capture context, decontextualized word embeddings may generalize better across diverse text genres under cosine or dot-product similarity.
- Word-list dictionary vectors are recommended for broad, abstract themes across varied genres, whereas questionnaire-based vectors fit texts closely aligned with a survey prompt.
- The new correlational anchored vectors method builds scores from labeled examples, so it depends on large, trustworthy training datasets.

## Study details

- **Approach:** Quantitative
- **Participants:** Not reported
- **Design:** Cross-sectional · Experiment
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Neural text embeddings in psychological research: A guide with examples in R.

In this guide, we review neural embedding models and compare three methods of quantifying psychological constructs for use with embeddings: distributed dictionary representation, contextualized construct representation, and a novel approach: correlational anchored vectors. We aim to cultivate an intuition for the geometric properties of neural embeddings and a sensitivity to methodological problems that can arise in their use. We argue that while large language model embeddings have the advantage of contextualization, decontextualized word embeddings may have more ability to generalize across text genres when using cosine or dot product similarity metrics. The three methods of operationalizing psychological constructs in vector space likewise each have their advantages in particular applications. We recommend distributed dictionary representation, which derives a vector representation from a word list, for quantifying abstract constructs relating to the overall feel of a text, especially when the research requires that these constructs generalize across multiple genres of text. We recommend contextualized construct representation, which derives a representation from a questionnaire, for cases in which texts are relatively similar in content to the embedded questionnaire, such as experiments in which participants are asked to respond to a related prompt. Correlational anchored vectors, which derives a representation from labeled examples, requires suitably large and reliable training data.

Permalink: https://instapsych.yetanotherchris.dev/#/p/simpler-word-embeddings-can-generalize-better-across-text-genres-than-co

