# InstaPsych

A small static site of papers from twenty-eight leading psychology journals. The tagline is “The latest papers from psychology journals”. The public site is [https://instapsych.yetanotherchris.dev](https://instapsych.yetanotherchris.dev). That base URL lives in `config/site.json`.

Each paper is a card with three faces. Topic tags stay at the top. The journal and date sit in a footer.

1. **Quick.** The findings headline, one or two short sentences, and exactly three one-line points. This face is what you see first.
2. **Findings.** The same headline, a longer plain-English summary, and three to five key facts. The headline is not the paper’s title.
3. **Abstract.** The real paper title, the original abstract, the authors, the journal, the date, and a link to the paper. Use the tabs to switch faces. A sideways swipe does the same thing.

Sort, journal, topic, and open-science controls sit in a left drawer, with a search box above them. Sort by is Random unless the address has `?sort=latest`. An About note, with a link to this readme, is the last section in the drawer and starts collapsed. It says the feed is updated every Monday. Search covers the headline, quick points, findings, title, abstract, tags, and journal, and it combines with the filters. On a wide screen the drawer is open and stays put while the feed scrolls; the Filters button collapses it. On a small screen it stays closed until Filters is tapped, then slides in over a dimmed page. Press `/` to focus search. Open access, open data, and preregistration badges appear only when a record or the paper's own wording supports them. The feed loads 24 cards at a time and brings in the next 24 as you near the bottom. A “Load more” button does the same thing if the automatic loading does not. The feed stays a single column, about 580 pixels wide, centered beside the drawer. On a wide screen the site title starts at the drawer's right edge, in line with the feed.

Each paper has a stable slug. The card is at `/#/p/<slug>`, and a Markdown link on the Abstract face points at `/papers/<slug>.md`. `npm run build:instapsych` also writes `index.md`, `llms.txt`, `search.json`, and `sitemap.xml`.

## Run it

From the psychology-notes repository root (dependencies live in that package):

```bash
npm install
npm run dev:instapsych
```

Open http://127.0.0.1:5173. The feed file already has every paper the site has ever selected, with plain-English rewrites, so the site works before you fetch anything.

To build the static site:

```bash
npm run build:instapsych
```

`instapsych/dist/` is the static site. It includes `data/papers.json`, the markdown pages, `llms.txt`, `search.json`, and `sitemap.xml`. `wrangler.instapsych.jsonc` at the repository root publishes that directory to `instapsych.yetanotherchris.dev`.

```bash
npm run instapsych:validate
npm run test:instapsych
```

## Deployment (Cloudflare Workers Builds)

The `instapsych` Worker is connected to this repository through Cloudflare Workers Builds. Every push to `main` redeploys the site.

- Root directory: `/`
- Production branch: `main`
- Build watch path: `instapsych/*`
- Build command: `npm run build:instapsych`
- Deploy command: `npx wrangler deploy -c wrangler.instapsych.jsonc`
- Preview builds: off. If they are turned on, the non-production command is `npx wrangler versions upload -c wrangler.instapsych.jsonc`.

The site is live at [https://instapsych.yetanotherchris.dev](https://instapsych.yetanotherchris.dev). The custom domain is set in `wrangler.instapsych.jsonc`.

## Refresh the papers

```bash
npm run instapsych:fetch
```

That script reads [`config/journals.json`](config/journals.json), asks OpenAlex and Crossref for recent work, writes a card for each new paper, and adds it to `public/data/papers.json`. Papers already in the file stay. A saved card and its abstract win over the freshly fetched text. Citation counts may refresh.

A scheduled agent with no model key should not use that command. Follow [`BOT_INSTRUCTIONS.md`](BOT_INSTRUCTIONS.md): `npm run instapsych:queue` selects new candidates, the agent writes cards only for papers that are not already in the feed, and `npm run instapsych:merge` then `npm run instapsych:validate` update the feed. A run that finds no new papers does not commit. The weekly refresh never drops a paper that already has a saved card.

`npm run instapsych:fetch -- --from-cache` rebuilds the cards from the last download (`data/raw-works.json`, which is not committed) without calling the APIs again.

Set `OPENALEX_MAILTO` to your email so requests sit in the polite pool. A free `OPENALEX_API_KEY` gives the script its own daily budget. Without a key, OpenAlex shares a small budget across the network, which is enough for a normal refresh but can run out.

### Where the records come from

- **OpenAlex** is the main source. It has reconstructed abstracts and citation counts. Journals are matched by ISSN.
- **Crossref** is the same API behind public DOI tools such as [Academic Article Search](https://psychology-notes.yetanotherchris.dev/tools/academic-search/). The script calls `https://api.crossref.org/journals/{issn}/works` and, when the publisher deposited an abstract, prefers that text. Several APA journals deposit no abstracts to Crossref, so those cards stay on the OpenAlex text. Citation counts still come from OpenAlex when a work is listed there.

Papers with no abstract are skipped. Editorials, corrections, and retractions are skipped by title.

### Add or remove a journal

Edit the `journals` array in `config/journals.json`. Each entry needs an `id`, `name`, `shortName`, and at least one `issn`. `color` is the dot on the card. `perJournal` sets how many candidates to fetch from the last year and from one to five years ago. The weekly fetch does not request papers older than five years. Those counts limit the weekly fetch only. They are not a cap on the saved feed, which keeps every paper and only adds new ones. Papers older than five years stay in the file; the site and the agent files stop listing them. The last-year and one-to-five-year counts are spread across those windows: each fetched paper is the newest one in its own slice. A single newest-first page would fill a busy journal with one recent issue.

```json
{
  "id": "psychological-science",
  "name": "Psychological Science",
  "shortName": "Psych. Science",
  "issn": ["0956-7976", "1467-9280"],
  "color": "#6d9478"
}
```

Then run `npm run instapsych:fetch`.

## Automation

Grok Bot, the owner's AI assistant, does the scheduled work with Cursor cloud agents. Times are Europe/London. The schedule is configured in Grok Bot. This repository has no GitHub Actions workflow for it.

Monday runs in this order:

1. **Paper refresh, around 07:00.** Grok Bot follows [`BOT_INSTRUCTIONS.md`](BOT_INSTRUCTIONS.md): queue new papers from the configured journals, write the cards, merge, validate, and build. It pushes straight to `main` only when there are new papers, usually by about 08:00. The commit message looks like `InstaPsych weekly refresh: N new papers`.
2. **Gemini review, after the refresh.** The owner's Gemini review acts as an independent peer reviewer following [`REVIEW-AGENT.md`](REVIEW-AGENT.md) and opens GitHub issues about problems with the paper summaries.
3. **Review-issue fixes, around 12:00.** Grok Bot checks each claim against the paper. When the claim is right, it fixes the card data, validates, builds, pushes to `main` with `Fixes #N`, and closes the issue with a note. When it disagrees, it comments with the reasoning and leaves the issue open for the owner.

Grok Bot acts only on issues opened by yetanotherchris, or on issues that carry a maintainer-applied label such as `instapsych`. Issues from anyone else are left untouched. If Gemini opens issues from another account, label them `instapsych`.

## Auditing

Audits compare each paper's AI-generated **Quick** and **Findings** fields in `public/data/papers.json` against its source `title` and `abstract` for factual errors, invented claims, wrong numbers, reversed effects, or overstatements.

Full audit steps, review criteria, and verification rules live in [`REVIEW-AGENT.md`](REVIEW-AGENT.md). When opening a GitHub issue for problems found during an audit, use this template:

- **Title:** `InstaPsych: <brief summary of issues> (YYYY-MM-DD)` — always start with `InstaPsych: ` and put the audit date in brackets at the end.
- **Description:** Include the audit date near the top (e.g. `**Audit date:** YYYY-MM-DD`), followed by a brief summary and each flagged paper with its `id`/`slug`, the affected field (`headline`, `quickSummary`, `quickPoints`, `plainSummary`, or `bullets`), what conflicts with the abstract, and the relevant quote or correction.

## Plain-language cards

The committed seed is already rewritten: every paper has a findings headline, a one-to-two sentence summary, bullets, a shorter Quick overview with three points, and topic tags (`summaryMode` is `llm`). Those rewrites are stored in `public/data/papers.json`.

### `papers.json` card structure

`public/data/papers.json` holds top-level feed metadata (`generatedAt`, `asOf`, `shuffleSeed`, `journals`) and a `papers` array. Each paper entry maps to the three card faces:

- **Quick:** `headline`, `quickSummary`, `quickPoints` (3 one-line points)
- **Findings:** `headline`, `plainSummary` (also mirrored in `summary`), `bullets` (3–5 key facts)
- **Abstract:** `title`, `abstract`, `authors`, `journal`, `published`, `doi`, `url`, `studyDetails`, `openAccess`, `openPractices`

Full field rules live in [`BOT_INSTRUCTIONS.md`](BOT_INSTRUCTIONS.md).

A later fetch uses a chat model when a key is set. Copy `.env.example` to `.env` and set one key. The provider is chosen automatically from whichever key is present, or you can force it:

```bash
SUMMARY_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
# OPENAI_BASE_URL=https://api.openai.com/v1

SUMMARY_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-5

SUMMARY_PROVIDER=groq
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
```

`SUMMARY_PROVIDER=none` keeps the fallback even if a key is set. With no key, papers that already have a rewrite keep it. A paper that is new, or whose model reply is rejected, gets an extractive card: a shortened sentence from the abstract, a few bullets, and tags guessed from the wording.

Then run `npm run fetch` again.

## How the feed is ordered

The on-page feed has a **Sort by** control in the filter drawer. Both sorts use the same pool. The pool is papers published in the last two years of `papers.json` `asOf`. If the active filters and search leave fewer than 20 papers in that pool, it widens to the last five years. Papers older than five years are never shown. The page then shows that list 24 cards at a time, and each filter change starts again at the first 24.

- **Random** is selected by default, and it does not add a query parameter. The five-year pool is shuffled once when the page loads. The two-year view is that shuffle restricted to the active pool, so a filter that widens the pool keeps the relative order of papers that were already included. Changing a journal, topic, open-science filter, or the search keeps that same order for the visit. Reloading shuffles again. There is no date-window grouping.
- **Latest** (`?sort=latest`) lists the active pool newest publication date first. Headings are "This past year" and either "One to two years ago" or, when the pool has widened, "One to five years ago".

`index.md`, `llms.txt`, `search.json`, `sitemap.xml`, and the per-paper markdown pages list the five-year window only: last year newest first, then one to five years ago newest first. `papers.json` still keeps older papers, ordered after those two groups.

## Journals in the seed

Psychological Bulletin, Psychological Science, Annual Review of Psychology, Journal of Personality and Social Psychology, Trends in Cognitive Sciences, Psychological Review, Nature Human Behaviour, Clinical Psychological Science, Journal of Experimental Psychology: General, American Psychologist, Perspectives on Psychological Science, Psychological Methods, Cognition, Emotion, Developmental Science, Child Development, Journal of Psychopathology and Clinical Science, Psychological Medicine, Health Psychology, Journal of Applied Psychology, Journal of Child Psychology and Psychiatry, Autism Research, Journal of Attention Disorders, JAMA Psychiatry, American Journal of Psychiatry, Psychotherapy Research, Journal of Consulting and Clinical Psychology, and Journal of Personality Disorders.
