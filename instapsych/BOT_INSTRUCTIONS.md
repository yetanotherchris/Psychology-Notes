# Refresh the InstaPsych feed

You are a scheduled agent. You refresh the InstaPsych feed in the `instapsych/` directory of this repository. Run every npm script from the repository root. You do not call an external LLM API. You write the plain-English cards yourself, then merge, validate, test, commit, and push. Do not change the notes site, `wrangler.jsonc`, `src/worker.mjs`, or `scripts/build.mjs`.

Do the steps in order. Stop at the first hard failure. Do not invent a workaround that writes a thinner feed, skips tests, or force-pushes.

## 1. Purpose and journals

The site lists recent papers from twenty-eight psychology journals. Each paper is a card: a findings headline, a short plain-English summary, and key facts, plus a second face with the real title and the original abstract.

`instapsych/config/journals.json` is the source of truth for which journals are included and how many papers each one contributes. Do not hard-code a different list. Today that file names:

| id | Journal |
| --- | --- |
| `psychological-bulletin` | Psychological Bulletin |
| `psychological-science` | Psychological Science |
| `annual-review-psychology` | Annual Review of Psychology |
| `jpsp` | Journal of Personality and Social Psychology |
| `trends-cognitive-sciences` | Trends in Cognitive Sciences |
| `psychological-review` | Psychological Review |
| `nature-human-behaviour` | Nature Human Behaviour |
| `clinical-psychological-science` | Clinical Psychological Science |
| `jep-general` | Journal of Experimental Psychology: General |
| `american-psychologist` | American Psychologist |
| `perspectives` | Perspectives on Psychological Science |
| `psychological-methods` | Psychological Methods |
| `cognition` | Cognition |
| `emotion` | Emotion |
| `developmental-science` | Developmental Science |
| `child-development` | Child Development |
| `psychopathology` | Journal of Psychopathology and Clinical Science |
| `psychological-medicine` | Psychological Medicine |
| `health-psychology` | Health Psychology |
| `applied-psychology` | Journal of Applied Psychology |
| `jcpp` | Journal of Child Psychology and Psychiatry |
| `autism-research` | Autism Research |
| `attention-disorders` | Journal of Attention Disorders |
| `jama-psychiatry` | JAMA Psychiatry |
| `american-journal-of-psychiatry` | American Journal of Psychiatry |
| `psychotherapy-research` | Psychotherapy Research |
| `jccp` | Journal of Consulting and Clinical Psychology |
| `jpd` | Journal of Personality Disorders |

`perJournal` in the same file is how many candidates one refresh fetches from each journal. It is not a cap on the saved feed:

- `lastYear`: 8
- `oneToFiveYears`: 8

That is 16 candidates per journal while those numbers stay as they are. The weekly fetch does not request a classics bucket older than five years. The feed is cumulative. Merge keeps every paper that already has a saved card and appends papers that are new this week. A paper that falls out of the window stays in `papers.json`. The site and the agent files hide it once it is older than five years. Dedupe is by OpenAlex id, DOI, and normalized title. An existing card and its saved abstract win over freshly fetched text, so the abstract-language check cannot drop or overwrite a paper already in the feed. Citation counts may refresh when that paper is selected again. Journal of Psychopathology and Clinical Science took its current name in 2022, and OpenAlex files the current ISSN from that year, so the one-to-five-year window can be short and that journal can contribute fewer than 16 candidates. The feed still refuses a journal under 8 papers or a total under 100, and merge refuses a result with fewer papers than the feed already has. If someone edits `instapsych/config/journals.json`, follow the file, not this table.

The feed the site serves is `instapsych/public/data/papers.json`.

## 2. Setup

Requirements:

- Git
- Node.js 22 or newer (`node -v` must print `v22` or a higher major)
- Network access to `api.openalex.org` and `api.crossref.org`

```bash
git clone <the repository url>
cd <the repository directory>
git status
git branch --show-current
node -v
npm ci
```

Stay on the branch you were told to update. If nobody named one, stay on the branch the clone checked out. If `git status` says detached HEAD, stop and report that. Do not create a branch of your own unless the operator's prompt told you to.

Environment variables, in a `.env` file at the repo root (this file is gitignored; do not commit it):

```bash
OPENALEX_MAILTO=you@example.com
```

`OPENALEX_MAILTO` puts OpenAlex requests in the polite pool. Set it to a real address the operator gave you. If they did not, leave it unset. The script then sends `common-language@example.com`.

Optional:

```bash
OPENALEX_API_KEY=
```

A free OpenAlex key gives this run its own daily budget. Without it, OpenAlex shares a small budget across the network. The refresh still works until that budget runs out.

Do not set `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, or `SUMMARY_PROVIDER`. You write the rewrites. Do not run `npm run instapsych:fetch`. That command calls a chat model when a key exists, and otherwise fills new cards with sentences copied from the abstract. The scheduled path is `npm run instapsych:queue`.

## 3. Fetch

Select the current window. This does not edit `instapsych/public/data/papers.json` and does not call a model.

```bash
npm run instapsych:queue
```

That runs `node scripts/fetch-papers.mjs --queue`.

What it does:

1. Reads `instapsych/config/journals.json`.
2. Resolves each ISSN to one OpenAlex source.
3. For each journal, asks OpenAlex for works with an abstract (`has_abstract:true`, type article or review), in two windows, using today's UTC date as `asOf`. It does not ask for papers older than five years.
   - Published in the last year (`from_publication_date` = asOf minus 1 year). The year is split into `lastYear` equal slices. Each slice is queried newest-first, and the newest paper in that slice is kept. Empty slices are filled from other papers in the year, still newest first, until `lastYear` is reached. A single newest-first page is not enough: it only returns the latest issue.
   - Published from 5 years before asOf through the day before the last-year window. Split into `oneToFiveYears` equal slices the same way, so that slot is not filled only by the newest weeks before the last-year cutoff.
4. Asks Crossref (`https://api.crossref.org/journals/{issn}/works?filter=has-abstract:true`) for publisher abstracts. When a Crossref abstract is at least 80 characters and at least 70% as long as the OpenAlex abstract, the Crossref text replaces it. Citation counts still come from OpenAlex.
5. Drops a work when any of these is true:
   - OpenAlex has no abstract (the query already requires one).
   - The reconstructed or Crossref abstract is under 80 characters.
   - The title is under 12 characters.
   - The title starts with editorial, correction, erratum, corrigendum, retraction, expression of concern, in memoriam, acknowledgement, acknowledgment, or letter to the editor.
   - The title is exactly "Introduction", or it starts with "In This Issue".
   - The abstract starts with "This issue of the Journal", "In this issue", "This issue", or "In this month's issue". These are journal issue overviews, not studies.
   - The abstract contains "previous page | next page", or it names an outgoing editorial team or "this editorial".
   - The OpenAlex or Crossref type is editorial, erratum, or paratext. The OpenAlex query already asks only for articles and reviews.
   - There is no DOI and no landing-page URL.
6. Dedupes inside a window by DOI, then by normalized title. The same paper is not kept twice.
7. Compares the selection with `instapsych/public/data/papers.json`. A selected paper is already in the feed when any identity matches:
   - OpenAlex id, the `id` field (`W7212225072`). A Crossref-only record uses `doi:<doi>` until OpenAlex supplies a `W` id.
   - DOI, compared case-insensitively with `https://doi.org/` stripped. `10.1000/ABC` and `https://doi.org/10.1000/abc` are the same paper even if the ids differ.
   - Normalized title (lowercase, punctuation collapsed to spaces).
   A paper already in the feed with a saved card stays even when this week's selection does not include it. Absence from the window is not a removal.
8. Writes three gitignored files:
   - `instapsych/data/pending/selection.json` — the full window (metadata and abstracts, no card copy).
   - `instapsych/data/pending/needs-rewrite.json` — papers that are not already in the feed, or that match a row with no saved card. This is the list you rewrite.
   - `instapsych/data/pending/report.json` — counts.
9. Prints the same summary to stdout, then one status line.

Status line:

| Line | Meaning |
| --- | --- |
| `NO_CHANGES` | The set of papers is the same. Stop. Do not merge, commit, or push. |
| `NEEDS_REWRITE <n>` | `<n>` papers need a card you write. Continue at section 4. |
| `READY_TO_MERGE` | Nothing new needs a card, but a paper with no saved card fell out. Skip section 4 and run section 5. A saved paper missing from this week's window is not a change. |
| `THIN_SELECTION ...` (exit code 1) | A journal has fewer than 8 papers, or the total is under 100. Stop. Do not commit. Do not lower the caps. |

`instapsych/data/raw-works.json` is a gitignored cache of this fetch. Do not commit it. Do not pass `--from-cache` on a scheduled run. That flag skips the network and reuses the last cache.

### Ordering and the shuffle seed

The JSON file is not the on-screen order. Both sorts show papers published within the last 2 years of `papers.json` `asOf`. If the active journal, topic, open-science, and search filters leave fewer than 20 papers in that 2-year pool, the page uses the last 5 years instead. Papers older than 5 years stay in the file and are never shown. There is no classics heading and no filter for them.

- **Random** (default, no query parameter). A fresh uniform shuffle of the 5-year pool, generated once per page load. The 2-year view is that same shuffle restricted to the active pool, so widening the pool keeps the relative order of papers that were already included. Changing journal, topic, open-science, or search filters keeps that order. Reloading shuffles again. The page does not group the shuffle by date window.
- **Latest** (`?sort=latest`). The active pool, newest publication date first. Headings use `papers.json` `asOf`: "This past year", then "One to two years ago" when the pool is 2 years, or "One to five years ago" when it has widened to 5.

`orderPapers` in `src/order.js` orders the generated agent files (`index.md`, `llms.txt`, `search.json`, sitemap, and the per-paper markdown pages), not the page. Those files list only papers in the 5-year window:

1. Last year, newest publication date first.
2. One to five years ago, newest first.

`asOf` stored in `papers.json` is the UTC date of the selection. Tests and the agent files use that stored date.

`npm run instapsych:merge` keeps the existing `shuffleSeed`. It does not roll a new one. It also rebuilds the static agent files: `instapsych/public/papers/<slug>.md`, `instapsych/public/index.md`, `instapsych/public/llms.txt`, `instapsych/public/search.json`, and `instapsych/public/sitemap.xml`. A markdown page for a paper older than five years is removed. Links in those files use the site base URL in `instapsych/config/site.json`. A refresh commits when the set of papers changes (an id, DOI, or title was added) or when those generated files change. The commit includes the generated files, not only `papers.json`. A saved paper is not removed from `papers.json`. A change in citation count alone is not a new paper and must not be a commit.

`perJournal` summed is how many candidates are fetched per journal (16 with the current file). It is not a maximum on the feed. Merge does not refuse a journal for being over that number. The file stays ordered by journal, then by this past year (newest first), one to five years ago (newest first), and any older papers kept from earlier refreshes (higher citation count first).

## 4. Rewrite

Read `instapsych/data/pending/needs-rewrite.json`. It is an array of papers. For each object, write a card from that paper's `title` and `abstract` only. Do not look up the paper elsewhere and add findings that are not in the abstract.

Write one JSON array to `instapsych/data/rewrites/batch-00.json`. If you split the work, use `batch-01.json`, `batch-02.json`, and so on. Every `instapsych/data/rewrites/*.json` file is either one card object or an array of card objects. These files are gitignored. Do not commit them.

Each object:

```json
{
  "id": "W7212225072",
  "headline": "Baby talk shifts pitch, pace, and vowels; pet talk mostly just gets higher",
  "plainSummary": "A review of 152 studies found that adults reshape their voices differently depending on who is listening. Speech to infants changed pitch, timing, and vowels together, speech to people treated as non-native speakers mainly became clearer and slower, and speech to pets mostly just rose in pitch.",
  "bullets": [
    "The synthesis covered 152 studies and 17,543 people, spanning 51 countries and over 40 languages, and it produced 1,385 effect sizes.",
    "Compared with talk between adults, speech to infants raised average pitch, widened the pitch range, lengthened sounds, spread vowel sounds out, and slowed the rate.",
    "Speech to listeners treated as non-native speakers mainly changed how clear the speech was: vowel spread, sound length, and speaking rate.",
    "Speech to pets mainly raised average pitch, with little change in the other sound features.",
    "How large the changes were depended on the language, the speaker's gender, the setting, the speaking task, and whether recordings came earlier or later."
  ],
  "quickSummary": "Grown-ups change their voices differently for babies, non-native speakers, and pets.",
  "quickPoints": [
    "Infant speech shifts pitch, timing, and vowels",
    "Speech to non-native speakers gets clearer and slower",
    "Talk to pets mainly climbs in pitch"
  ],
  "tags": ["language", "social", "development", "culture"]
}
```

`id` must be exactly the `id` from `needs-rewrite.json`.

Rules:

- `headline` is a finding, not the paper title. 12 to 140 characters. No trailing period or other final punctuation. Do not start with "This paper", "The authors", or "Researchers".
- `plainSummary` is 1 or 2 sentences in everyday words. At least 40 characters. Do not start with those same openers. Do not copy the first 80 characters of the summary from the abstract. Do not reuse 8 or more words in a row from the abstract.
- `bullets` is 3 to 5 factual points drawn from the abstract (sample, method, main result, why it matters). Each bullet is at least 8 characters. Never invent a result, a sample size, or a limitation.
- `quickSummary` is the Quick tab: 1 or 2 sentences, at least 20 characters, in plainer and shorter words than `plainSummary`. It must not be the same text as `plainSummary`, and it must not reuse 8 or more words in a row from `plainSummary`.
- `quickPoints` is exactly 3 points. Each point is one line, 2 to 12 words, with no trailing period. A point must not match a bullet once punctuation is ignored, and the point text must not appear inside the findings summary or bullets. Do not copy the Findings sentences. Write a shorter version of the same facts.
- `tags` is 2 to 6 ids from the controlled list. No duplicates.
- `studyDetails` is extracted, not written from memory. See section 4a. Do not put guessed numbers in the Quick or Findings text either.
- `openAccess` and `openPractices` come from OpenAlex and from explicit statements. See section 4a. Do not invent a badge.

The tag list lives in `src/tags.js` (`TAGS`). Use these ids and no others:

`attachment`, `loneliness`, `development`, `clinical`, `cognition`, `social`, `wellbeing`, `emotion`, `memory`, `personality`, `relationships`, `neuroscience`, `methods`, `culture`, `decision`, `learning`, `mental-health`, `autism`, `adhd`, `psychiatry`, `therapy`, `personality-disorders`, `psychosis`, `depression`, `anxiety`, `perception`, `language`, `motivation`, `health`, `stress`, `bias`, `identity`

Display on the site is `#` plus the id, with hyphens shown as spaces (`#mental health`, `#personality disorders`, `#social`). Do not invent `#socialpsych` or other labels.

Do not include `summary`, `summaryMode`, or `summaryProvider` in the batch. Merge sets `summary` to `plainSummary`, `summaryMode` to `llm`, and `summaryProvider` to `agent`. Merge keeps `openAccess`, `openPractices`, and `studyDetails` from the card when the card has them, otherwise from the saved paper.

## 4a. Study details and open science

Add these objects on every paper. Never guess a number, a p value, an effect size, or a badge. If you cannot point at the words, leave the field unset.

`studyDetails` has `approach`, `participants`, `design`, `effectSize`, and `significance`. Each field has `source`: `abstract`, `full text`, or `not reported`. A number is allowed only when that exact number is printed in the evidence snippet, and the snippet is copied from the source. Read the abstract first. For an open-access paper, also try the free full text from OpenAlex `open_access.oa_url` or `best_oa_location`, and from PubMed Central when a PMC id exists. Record `source` `full text` only for a fact you actually read there. If the fetch fails, keep the abstract result and do not fill the gap.

`approach` is one of `quantitative`, `qualitative`, `mixed`, `review-meta-analysis`, `theoretical`, and only when the abstract or full text uses those words (meta-analysis, systematic review, mixed methods, qualitative, theoretical, commentary, experiment, N=, and so on). Otherwise `label` is `Not reported`.

`participants.label` is the printed sample, such as `N=1,717` or `k=152 · N=17,543`. When several participant counts are printed, keep every `N=` in the label and do not add the sample sizes together into `n`. Set `participants.sampleUnit` only when the abstract itself uses one numbered phrase for a single kind of group: `two panels`, `three experiments`, `six studies`, or `two samples`. The value is the plural word `panels`, `experiments`, `studies`, or `samples`, and `sampleUnitEvidence` is that phrase copied from the abstract. If the abstract names more than one of those words, or none of them, set `sampleUnit` to `null` and omit `sampleUnitEvidence`. Do not guess a unit from the design. Skip `studies` when the label already has a `k=` count, because those studies are the meta-analysis, not the participant groups. The chip then reads `2 panels: 16,732 and 12,167 participants`, or `2 samples: …` when `sampleUnit` is null. A list of four or more, or a long list of three, uses the total: `6 studies: 551,213 participants total`.

`design.label` is a printed design, such as `Longitudinal` or `Meta-analysis`. Do not repeat a chip. If the design label is the same word as the approach label (for example both `Theoretical`), leave design as `N/A` on a review or theoretical paper and `Not reported` otherwise, so the card shows that word once. The same rule applies to a repeated design segment and to tags: no duplicate tag ids. `npm run instapsych:validate` rejects duplicate chip text and duplicate tags.

`effectSize` is a printed statistic such as `d=0.32` or `r=.21`. `significance` is a printed p value such as `p<.001`, or `not significant` when that phrase is printed. Do not turn the word "significant" into `p<.05`.

When the paper is a review, meta-analysis, or theoretical piece, set approach and design from that wording. Sample size, effect size, and significance that the text does not report are `N/A`, not `Not reported`. For every other paper, a missing field is `Not reported`.

`openAccess` is copied from OpenAlex, not inferred:

```json
{ "isOa": true, "status": "hybrid", "freeUrl": "https://example.org/paper.pdf", "source": "openalex" }
```

`status` is `gold`, `green`, `hybrid`, `bronze`, `diamond`, or `closed`. `freeUrl` is `best_oa_location.pdf_url`, then the landing page, then `oa_url`, and only when `is_oa` is true. The Read the paper button uses `freeUrl` when it exists. The DOI line stays `doi:10.xxxx/yyy` and still links to `https://doi.org/...`.

`openPractices` is `{ "openData": null, "openMaterials": null, "preregistered": null }` unless the abstract or the open full text states the practice. A badge object is `{ "evidence": "the sentence", "url": null, "source": "abstract" }`. `evidence` must be a substring of that source. Count a preregistration when the text says preregistered, pre-registered, AsPredicted, or ClinicalTrials.gov. Count open data when the text says the authors' data or dataset is open, public, deposited, or available, or a repository link sits in a sentence about data. "Using publicly available data" is not open data. Count open materials when the text says materials, code, or scripts are available. A bare OSF, Zenodo, or GitHub link with no such sentence is not a badge. No evidence means no badge. Do not add an empty badge.

The site shows an Open access pill only when `isOa` is true, with the status in the tooltip. Open data, Open materials, and Preregistered pills appear only for badges you stored. The left drawer filters Open access, Open data, and Preregistered together with the journal and topic filters.

### Examples from the current feed

These are already shipped. Match their shape. The title is shown so you can see that the headline is not the title. Do not put the title in the JSON.

Title: "Decoding speech modulation across registers: A Bayesian network meta-analysis of acoustic patterns in infant-, foreigner-, and pet-directed speech."

```json
{
  "id": "W7212225072",
  "headline": "Baby talk shifts pitch, pace, and vowels; pet talk mostly just gets higher",
  "plainSummary": "A review of 152 studies found that adults reshape their voices differently depending on who is listening. Speech to infants changed pitch, timing, and vowels together, speech to people treated as non-native speakers mainly became clearer and slower, and speech to pets mostly just rose in pitch.",
  "bullets": [
    "The synthesis covered 152 studies and 17,543 people, spanning 51 countries and over 40 languages, and it produced 1,385 effect sizes.",
    "Compared with talk between adults, speech to infants raised average pitch, widened the pitch range, lengthened sounds, spread vowel sounds out, and slowed the rate.",
    "Speech to listeners treated as non-native speakers mainly changed how clear the speech was: vowel spread, sound length, and speaking rate.",
    "Speech to pets mainly raised average pitch, with little change in the other sound features.",
    "How large the changes were depended on the language, the speaker's gender, the setting, the speaking task, and whether recordings came earlier or later."
  ],
  "quickSummary": "Grown-ups change their voices differently for babies, non-native speakers, and pets.",
  "quickPoints": [
    "Infant speech shifts pitch, timing, and vowels",
    "Speech to non-native speakers gets clearer and slower",
    "Talk to pets mainly climbs in pitch"
  ],
  "tags": ["language", "social", "development", "culture"]
}
```

Title: "Human Rationality"

```json
{
  "id": "W4415333196",
  "headline": "Describing how people think still needs a rule for good thinking",
  "plainSummary": "A wide review, not a new experiment, argues that even a plain account of judgment, reasoning, choice, and argument depends on a standard for what people ought to do. It sets out those standards, the findings they help interpret, and the further problems of group reasoning and of carrying lab results into everyday life.",
  "bullets": [
    "An overview of rationality research across psychology and neighboring fields such as economics, education, and philosophy.",
    "Describing what people actually do still requires norms for what they should do, or the results are hard to interpret.",
    "The survey covers judging probabilities, reasoning, making decisions, and arguing.",
    "Closing sections contrast one person's rationality with a group's, and lab findings with real-world problems."
  ],
  "quickSummary": "Standards for good judgment are doing real work in this survey, including for groups and for life outside the lab.",
  "quickPoints": [
    "The piece surveys the field rather than testing it",
    "Judgment and choice need a ought-to rule",
    "Group reasoning and real life add further problems"
  ],
  "tags": ["cognition", "decision", "social"]
}
```

Title: "Childhood Violence Exposure and Social Information Processing in Young Adults: Does Relationship With the Perpetrator Matter?"

```json
{
  "id": "W4416302603",
  "headline": "Outsider harm in childhood goes with stronger later favoritism for one's group",
  "plainSummary": "Among 455 young adults ages 18 to 25, people hurt in childhood by someone outside their group later showed a stronger automatic preference for brand-new groups than people hurt by an insider or with no such violence. An automatic lean toward outsiders also went along with more alcohol use.",
  "bullets": [
    "455 adults ages 18 to 25 did a made-up group task and a test of automatic bias",
    "Childhood violence was split by whether the person who caused it was inside or outside the participant's group",
    "Violence from an outsider was tied to stronger automatic favoritism for new own-groups than insider violence or no violence",
    "An automatic preference for outsiders was tied to greater alcohol use",
    "Who caused the early harm may leave a lasting mark on group bias and mental health"
  ],
  "quickSummary": "Among 455 young adults, harm from an outsider later lined up with stronger favoritism for a new group.",
  "quickPoints": [
    "455 young adults did a new-group task",
    "Outsider harm beat insider harm for later bias",
    "A lean toward outsiders went with more drinking"
  ],
  "tags": ["bias", "development", "mental-health", "social"]
}
```

When every id in `needs-rewrite.json` has a card, merge:

```bash
npm run instapsych:merge
```

That runs `node scripts/merge-rewrites.mjs`.

- Exit 0 and `NO_CHANGES`: `papers.json` was not replaced. Generated agent files are rewritten from the current feed. If those files changed, stage and commit them as in section 6. If they did not change, do not commit.
- Exit 0 and `WROTE <n> papers`: `instapsych/public/data/papers.json` was replaced. The previous `shuffleSeed` is kept. New cards are `summaryMode` `llm`.
- Exit 1: a card is missing or invalid, or the dataset is thin. `papers.json` is not modified. Fix `instapsych/data/rewrites/` and run `npm run instapsych:merge` again. Do not re-run `npm run instapsych:queue` unless the selection file is gone.

Papers that already had a card keep that card and that abstract. A newly fetched abstract does not replace a saved one, including when the fresh abstract fails the language check. Citation counts on a paper that was selected again may change. You only write rewrites for `needs-rewrite.json`.

## 5. Validation

All three commands must exit 0 before a commit. Run them from the repo root:

```bash
npm run instapsych:validate
npm run test:instapsych
npm run build:instapsych
```

`npm run instapsych:validate` is `node instapsych/scripts/validate-feed.mjs`. It checks every paper in `papers.json`, including papers older than five years that the site no longer shows: unique OpenAlex id, unique DOI, abstract at least 80 characters, headline 12–140 characters and not the title, summary of 1 or 2 sentences that does not copy its first 80 characters from the abstract, 3–5 bullets, a Quick overview of 1 or 2 sentences that is not a copy of the findings summary, exactly 3 Quick points of 2–12 words that are not copied from the findings text, study details whose numbers appear in the cited evidence, `sampleUnit` only when its evidence is in the abstract, no duplicate chip text and no duplicate tags, an OpenAlex open-access record, open-practice badges only when the evidence is in the abstract, 2–4 tags from `src/tags.js`, a stable slug, `summaryMode` `llm`, `summary` equal to `plainSummary`, at least 8 papers in every configured journal, and at least 100 papers. The file may still order as year, then recent, then older papers. A paper in the five-year window needs a markdown page, an `index.md` link, an `llms.txt` link, a sitemap link, and a `search.json` row. A paper older than five years must not have those. There is no per-journal maximum. `perJournal` only limits how many candidates the fetch asks for. It prints `OK` and a per-journal count, or `INVALID` and one line per problem.

`npm run test:instapsych` is `node --test instapsych/tests/*.test.js`. The dataset test covers the same feed rules and the shuffle.

`npm run build:instapsych` builds `instapsych/dist`. It must finish without an error. Do not commit `instapsych/dist/`.

If validate or tests fail because of a card you just wrote, fix that card and run `npm run instapsych:merge` again, then repeat this section. Do not delete or weaken a test to make it pass. If the failure is an API or config problem you cannot fix inside the card rules, stop and report it. Do not commit.

## 6. Commit and push

If section 3 printed `NO_CHANGES`, stop. Do not merge, commit, or push. Use the report in section 7 with commit `none`.

If section 4's merge printed `NO_CHANGES`, commit only when the generated agent files changed. If they did not, stop and use commit `none`.

Stage the feed and the generated agent files together. A refresh that changes `papers.json` also rewrites those files, and they must be in the same commit. A paper that ages past five years loses its markdown page and its links in `index.md`, `llms.txt`, `search.json`, and `sitemap.xml`; that deletion is part of the commit. The paper stays in `papers.json`.

```bash
git add -- \
  instapsych/public/data/papers.json \
  instapsych/public/index.md \
  instapsych/public/llms.txt \
  instapsych/public/search.json \
  instapsych/public/sitemap.xml \
  instapsych/public/papers
git diff --cached --quiet && echo NO_COMMIT
git diff --cached --stat
```

`NO_COMMIT` means the staged diff is empty. Stop. A clean re-run is not a commit.

The cached diff may list `instapsych/public/data/papers.json` and the generated agent files only: `instapsych/public/index.md`, `instapsych/public/llms.txt`, `instapsych/public/search.json`, `instapsych/public/sitemap.xml`, and paths under `instapsych/public/papers/`. Do not stage `.env`, `instapsych/data/`, `node_modules/`, or `instapsych/dist/`.

Do not change git config. If the commit fails because the author identity is missing, stop and report that. Do not invent an identity.

Commit message, subject line exactly `Refresh the paper feed`, body listing what changed:

```bash
git commit -m "$(cat <<'EOF'
Refresh the paper feed

Added 2 papers, removed 1.
psychological-science: +1
jpsp: +1 / -1
EOF
)"
```

Use the real counts from `instapsych/data/pending/report.json`. Removed is 0 when every existing paper has a saved card. If the only change is a paper with no saved card falling out, say so and leave out the "Added" line.

Push the current branch. Never force-push. Do not add `--force` or `--force-with-lease`.

```bash
git push origin HEAD
git rev-parse HEAD
git status --short
```

If the push fails, stop. Do not amend the commit, do not push a different branch to get around the rejection, and do not force-push. Report the local commit SHA and the push error verbatim. One retry is allowed only when the error is a network timeout or a connection reset. An authentication failure is not retried.

Do not open a pull request unless the operator asked for one.

## 7. Report

Return this block after every run, including a run that does nothing:

```text
branch: <git branch --show-current>
asOf: <from instapsych/data/pending/report.json, or the papers.json asOf if queue did not run>
status: NO_CHANGES | WROTE | STOPPED
new papers: <count>
removed papers: <count>
needs rewrite: <count>
per journal:
  psychological-bulletin: selected <n>, added <n>, removed <n>
  psychological-science: selected <n>, added <n>, removed <n>
  annual-review-psychology: selected <n>, added <n>, removed <n>
  jpsp: selected <n>, added <n>, removed <n>
  trends-cognitive-sciences: selected <n>, added <n>, removed <n>
  psychological-review: selected <n>, added <n>, removed <n>
  nature-human-behaviour: selected <n>, added <n>, removed <n>
  clinical-psychological-science: selected <n>, added <n>, removed <n>
  jep-general: selected <n>, added <n>, removed <n>
  american-psychologist: selected <n>, added <n>, removed <n>
  perspectives: selected <n>, added <n>, removed <n>
  psychological-methods: selected <n>, added <n>, removed <n>
  cognition: selected <n>, added <n>, removed <n>
  emotion: selected <n>, added <n>, removed <n>
  developmental-science: selected <n>, added <n>, removed <n>
  child-development: selected <n>, added <n>, removed <n>
  psychopathology: selected <n>, added <n>, removed <n>
  psychological-medicine: selected <n>, added <n>, removed <n>
  health-psychology: selected <n>, added <n>, removed <n>
  applied-psychology: selected <n>, added <n>, removed <n>
  jcpp: selected <n>, added <n>, removed <n>
  autism-research: selected <n>, added <n>, removed <n>
  attention-disorders: selected <n>, added <n>, removed <n>
  jama-psychiatry: selected <n>, added <n>, removed <n>
  american-journal-of-psychiatry: selected <n>, added <n>, removed <n>
  psychotherapy-research: selected <n>, added <n>, removed <n>
skipped: <works dropped for no abstract, short abstract, or editorial title; "not counted" if the fetch log did not list them>
validate: pass | fail | not run
test: pass | fail | not run
build: pass | fail | not run
commit: <full SHA> | none
push: ok | failed: <error> | not run
```

On `NO_CHANGES`, validate, test, and build are `not run`, and commit and push are `none` and `not run`.

## 8. Failures and idempotency

- Re-running when every selected paper is already in the feed prints `NO_CHANGES` and must not commit, even if some saved papers are absent from this week's window. Citation counts may move. That is still no commit.
- Re-running merge after a successful merge, with no new selection, prints `NO_CHANGES` and does not rewrite `papers.json`. It does rewrite the generated agent files from the current feed. If that rewrite changes them, stage and commit those files. If the staged diff is empty, do not commit.
- A crash while you are still writing `instapsych/data/rewrites/` does not change the site. Run `npm run instapsych:merge` only after the batch files are complete. If merge fails, `papers.json` is unchanged; fix the batch and merge again.
- `THIN_SELECTION`, a failed validate, a failed test, or a failed build means do not commit.
- Do not delete papers. The feed only grows. Do not add papers that lack an abstract.
- Do not commit `instapsych/data/pending/`, `instapsych/data/rewrites/`, or `instapsych/data/raw-works.json`.
- If `npm run instapsych:queue` throws before it writes `instapsych/data/pending/report.json` (network, HTTP error, OpenAlex budget, two OpenAlex sources for one ISSN), stop and report the error. Leave `papers.json` as it was.
- If the push fails, the commit may exist locally. Report its SHA. Do not force-push it.
