# InstaPsych Review Agent Instructions

This document is the runbook for auditing the AI-generated paper summaries in [`public/data/papers.json`](public/data/papers.json) and filing a GitHub issue for any problems found.

**Role:** Independent peer reviewer. Do **not** edit `public/data/papers.json` during a review — only inspect the feed, verify findings, and open a GitHub issue so Grok Bot or the maintainer can review and apply fixes.

---

## 1. Pre-flight Checks

1. **Ensure the repo is up to date with `origin/main`** before auditing (`git status` / `git pull`, or check with the user if local uncommitted changes exist). Auditing a stale feed produces outdated issues.
2. **Inspect the current feed size** (`instapsych/public/data/papers.json`) to confirm the total number of papers and journals (e.g., 316 papers across 20 journals; this grows as journals are added).
3. **Read previous `InstaPsych:` issues** (`gh issue list --state all --search "in:title InstaPsych:" --limit 20` — all InstaPsych review issues start with `InstaPsych: `) before auditing:
   - Avoid re-reporting problems that are already tracked in an open issue or were previously reviewed and intentionally left as-is (e.g., where Grok Bot or the maintainer commented with reasoning).
   - Note the date/scope of the most recent completed audit so you can prioritize **new or modified papers since that audit** (for example by checking `git log -- instapsych/public/data/papers.json`) instead of needlessly re-auditing unchanged papers that already passed—unless the user explicitly asks for a full feed re-audit.

---

## 2. `papers.json` Card Structure

`instapsych/public/data/papers.json` contains top-level metadata (`generatedAt`, `asOf`, `shuffleSeed`, `journals`) and a `papers` array. Each paper maps to three card faces:

- **Quick face (AI-generated):** `headline`, `quickSummary`, `quickPoints` (3 one-line points)
- **Findings face (AI-generated):** `headline`, `plainSummary` (also mirrored in `summary`), `bullets` (3–5 key facts)
- **Abstract / source face:** `title`, `abstract`, `id`, `slug`, `doi`, `url`, `authors`, `journal`, `published`, `studyDetails`, `openAccess`, `openPractices`

For full card-generation rules, see [`BOT_INSTRUCTIONS.md`](BOT_INSTRUCTIONS.md).

---

## 3. Running the Audit at Scale

To avoid context-window degradation across hundreds of papers:

1. **Select the papers to audit:** By default, audit papers added or modified since the last completed audit issue (plus any previously flagged papers whose fixes should be spot-checked). If this is a full re-audit (or no prior audit covers the current feed), include all papers in `papers.json`.
2. **Split the selected papers into batches** of ~20–32 papers in a temporary/scratch directory (never commit batch files to the repo). Include only the fields needed for review: `index`, `id`, `slug`, `doi`, `journal`, `published`, `title`, `abstract`, `headline`, `quickSummary`, `quickPoints`, `plainSummary`, `bullets`.
3. **Run parallel read-only audit subagents** (one per batch) so every selected paper is checked against its own `title` and `abstract`.
4. **Confirm 100% coverage:** Verify that the sum of audited papers across all batches equals the exact count selected for review.

---

## 4. Review Criteria

Compare **every paper's** Quick face (`headline`, `quickSummary`, `quickPoints`) and Findings face (`headline`, `plainSummary`, `bullets`) against its `title` and `abstract`.

### Flag — High Severity
- **Mismatched source abstract:** `abstract` belongs to a different paper than `title`/`doi`, causing the summaries to describe the wrong study.
- **Factual errors or contradictions:** Reversed direction of effect, wrong group/condition, wrong anatomical/network target (e.g., connectivity *within* a region vs. *between* regions), misidentifying what a variable moderated/mediated, or turning a weak/null *statistical effect* into the absence of a feeling/trait.
- **Wrong numbers or timelines:** Mismatched `N`, `k`, percentages, ages, or follow-up durations (e.g., "three years later" after 8 months vs. "at age three" / 36 months).
- **Invented claims:** Findings, mechanisms, or directions of effect not present in the title or abstract.

### Flag — Medium Severity
- **Misleading framing or overstatement:**
  - Presenting a theoretical model's presumptions or an autobiographical topic list as established empirical findings.
  - Turning an illustrative example (`e.g.`) into a superlative claim.
  - Adding temporal precedence (`"preceded"`, `"after"`) to concurrent within-family wave changes.
  - Narrowing a broader concept inaccurately (e.g., `"perceptual"` → `"seeing"`, `"environment-based"` → `"room-based"`, `"foreigner-directed"` → `"outsiders"`).
  - Conflating being *instructed* to do something with *adhering* to it.
- **Dropped crucial caveats:** Omitting a key subgroup/context restriction, a co-equal explanation (e.g., response bias alongside a perceptual window), or an `"in-group"` / `"own"` qualifier when it materially changes the Quick or Findings takeaway.
- **Stale metadata mismatch:** e.g., a `slug` left over from a previous mismatched abstract after the summary text was fixed.

### Do NOT Flag
- Harmless plain-English simplification or reasonable paraphrasing that preserves accuracy.
- Valid non-English abstracts (e.g., Spanish or French) that genuinely match the paper's `title` and are accurately summarized in English.
- Truncated OpenAlex abstracts where the summary accurately flags the fragment without fabricating missing results.

---

## 5. Direct Verification (Required Before Filing)

Before creating the GitHub issue, inspect every flagged paper **directly** in `instapsych/public/data/papers.json` to confirm:
- Exact `id`, `slug`, `title`, and affected field name(s).
- Exact verbatim quotes from the summary and from the `title`/`abstract`.
- No false positives (for example, check whether the caveat is only missing on the Quick face while accurate on Findings, and state that clearly).

---

## 6. Creating the GitHub Issue

If **zero** genuine High or Medium issues are found, report that to the user and do **not** open an empty issue.

Otherwise, open a single GitHub issue using this template:

- **Title:** `InstaPsych: <brief summary of issues> (YYYY-MM-DD)`
  - **Required prefix:** Every issue title must start with `InstaPsych: ` (so future reviews can reliably find prior issues by title) and end with the audit date in brackets `(YYYY-MM-DD)`.
  - Example: `InstaPsych: Audit of 316-paper feed Quick and Findings summaries (2026-12-06)`
- **Description:**
  - Near the very top, include:
    - `**Audit date:** YYYY-MM-DD`
    - `**Scope:**` total papers, journals, and faces checked
    - `**Result:**` counts of High, Medium, and passed papers
  - Group flagged papers under `## High Severity (N)` and `## Medium Severity (N)`.
  - For each flagged paper include:
    - Paper `id` and short problem headline
    - `slug` and `title`
    - Affected field(s) (`headline`, `quickSummary`, `quickPoints[i]`, `plainSummary`, `bullets[i]`, `slug`, or `abstract`)
    - Exact quote(s) from the summary
    - Exact quote(s) from the `abstract`/`title`
    - 1–2 sentence explanation of the inaccuracy
    - Concise **Suggested fix**

### CLI & Automation Notes
- Write the issue body to a temporary markdown file and run `gh issue create --title "..." --body-file "..."` to avoid shell quoting problems.
- Per [`README.md`](README.md), Grok Bot acts only on issues opened by `yetanotherchris` or carrying a maintainer-applied label such as `instapsych`. If the issue is opened from another account, add the `instapsych` label.
