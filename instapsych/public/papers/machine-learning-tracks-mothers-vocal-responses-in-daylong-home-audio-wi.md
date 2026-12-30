# Machine learning tracks mothers' vocal responses in daylong home audio, with key sampling caveats

- **Date:** 12 Aug 2026
- **Journal:** Developmental Science
- **DOI:** https://doi.org/10.1111/desc.70251
- **Paper:** https://doi.org/10.1111/desc.70251
- **Free copy:** https://doi.org/10.1111/desc.70251
- **Tags:** #development #language #methods #relationships
- **Open science:** Open access (hybrid)

## Quick

An AI audio tagger closely matched human coding of mothers' home vocal responses, though sampling only chatty segments shifted contingency estimates.

- Validated wav2vec2 across two infant samples
- AI estimates tracked humans with slight upward bias
- Response rates rose sharpest between 1 and 2 seconds

## Findings

An audio-tagging algorithm reliably detected baby vocalizations and caregiver speech in daylong home recordings, closely matching human-coded maternal response rates even though the model scored slightly higher overall. How researchers sample the day matters: picking only the 20 chattiest segments inflated raw response rates while lowering base-rate-adjusted contingency estimates.

- Study 1 (61 infants, 1–18 months) validated a wav2vec2 audio-tagging model against human annotations for infant distress, nondistress, and caregiver vocalizations.
- Study 2 (56 infants, 1–10 months) applied the model to daylong home recordings and found strong agreement with human-coded maternal response rates, alongside a consistent upward bias.
- Analyzing only the 20 most talkative segments yielded higher raw response rates than using all segments, but lower base-rate-adjusted contingency.
- Maternal response rates rose as the response window lengthened, jumping most sharply between 1 and 2 seconds before leveling off.

## Study details

- **Approach:** Not reported
- **Participants:** 2 samples: 61 and 56 participants
- **Design:** Not reported
- **Effect size:** Not reported
- **Significance:** Not reported

## Paper

**Title:** Bridging Machine Learning and Event‐Based Analyses to Assess Maternal Contingent Responses to Infant Nondistress and Distress Vocalizations From Home Audio Recordings

Caregiver-infant vocal interactions are foundational for early development, yet most evidence is derived from brief laboratory or home-visit observations and assessing caregiver-infant vocal contingency in everyday settings requires scalable methods. To this end, we integrated machine learning (ML) with traditional event-based analyses to measure maternal contingent vocal responsiveness assessed from daylong audio recordings in the home. In Study 1 (N = 61 infants; 1-18 months, Mage = 9.43 months), we evaluated a wav2vec2-based audio tagging algorithm to detect infant nondistress and distress vocalizations and caregiver vocalizations. Performance was high when tested against human annotations. In Study 2 (N = 56 infants; 1-10 months; Mage = 6.61 months), we applied the algorithm to daylong home audio recordings. Maternal response rates based on ML-generated labels showed strong correspondence with those based on human-annotated labels, although a consistent positive bias was observed (ML > human). Response-rate distributions tended toward higher values in the 20 most voluble segments relative to all available mother-infant interaction segments. Additionally, on average, the 20 most voluble segments (vs all available segments) produced higher maternal response rates but lower base-rate-adjusted estimates of contingency. Response rates increased with lag window, and in most cases, the sharpest increase was observed between 1 and 2 s, with diminishing returns thereafter. Together, these findings support ML-derived vocalization labels for scalable contingency estimation and underscore analytic decisions regarding sampling and lag window when estimating maternal contingent responsiveness from daylong home recordings.

Permalink: https://instapsych.yetanotherchris.dev/#/p/machine-learning-tracks-mothers-vocal-responses-in-daylong-home-audio-wi

