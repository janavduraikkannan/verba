# Quotes mode: design

Status: approved by the user, with quotes paying 1.25x XP. Date: 2026-12-11.

## Intent and why

Real Latin quotations are harder than Verba's built sentences: same grammar, but they mean something (or are poetic), so they are harder to translate. Quotes mode is **enrichment** for students who have the grammar. It is Latin to English only, and it respects the topics the student ticked: a quote appears only if every construction in it is covered by the selected topics (Latin I through AP Latin).

## Goals

- A **Quotes** option reachable from the bottom mode squircle, as specified below.
- A large database of real quotes, each tagged by the topics it uses, with parts that can be omitted so a long quote can be shortened to fit the student's topics.
- Credit the original work under every quote, on the website.
- Every quote is legal to use, and the database lives under its sources' license rather than Verba's own.

## Non-goals and anti-goals

- No English to Latin quotes. No quote in Identify mode, Tests or Lessons.
- Not a failure to show *fewer* quotes. It **is** a failure to show a quote containing grammar the student did not select, or one we may not legally use.
- No use of anyone's class notes or any text with unclear rights.
- No second copy of Perseus's English translations (we write our own, see below).

## Constraints

- Static site, no build step. Shared files (`index.html`, `css/`, `js/`) are the same on every language site (`tools/sync_shared.py`), so every change there is gated by `SITE.quotes` in `site/config.js` (true only for Verba).
- Code is AGPL-3.0-or-later and content is CC BY-SA 4.0 (`LICENSE`, `LICENSE-CONTENT`). The grading path today is `gradeEnglish` (exact forms), then the AI or the local model when code can't decide.
- This container reaches `raw.githubusercontent.com` (so the Perseus `canonical-latinLit` repo, already cloned in scratch) but not Perseus's site, Wikisource or the Latin Library.

## Approaches considered

1. **Hand-tag everything.** Most accurate; yields only hundreds. Rejected: not "a lot".
2. **Parser-tag everything.** Thousands, but parsers misread verse, which would break the topic rule. Rejected.
3. **Hybrid (chosen by the user).** A parser proposes topic tags; a confidence filter and validation script discard doubtful quotes; I read and correct a sample at every course level; each quote carries `verified`. 

## Decided design

### UI (user's spec)

- On the bottom mode squircle, selecting **Latin to English** widens that squircle and shows a three-line (hamburger) button next to "Latin". It is hidden when English to Latin is selected.
- The button opens a small menu with two switches: **Allow Quotes** and **Only Quotes**.
  - Turning on Only Quotes while Allow is off turns Allow on too.
  - Turning off Allow while Only is on turns both off.
  - Only Quotes on means every question is a quote; Allow alone mixes quotes into normal Latin to English questions.
- Both settings are saved per language (`quotesAllow`, `quotesOnly` added to `LANG_KEYS`, so they sync with the account). Keyboard operable, closes on Escape or outside click, `aria-expanded`.

### Data (`quotes/`)

- `quotes/<author>.json`, one file per author or work group; `quotes/SOURCES.md` (every source, its license, link, what we changed); `quotes/LICENSE` plus per-source license text. The README's "not covered by the licenses above" list gets an entry for `quotes/`.
- A quote: `{id, author, work, ref, verified, segments:[{la, en, tags:[topicIds], omit:bool}], gloss:[[word, meaning]]}`.
  - `la` is copied exactly from the source text; `ref` points to the passage (for example `Caes. B.G. 1.1.1`).
  - `en` is **our own** literal English for that segment. A segment marked `omit` may be left out and joined text must still read correctly.
  - Level is not stored: it comes from the topics' own level in `TOPICS`.

### Eligibility and shortening

Let S = selected topics plus the baseline (`nom`, `acc`, `d12`, which are always on). For a quote, drop every `omit` segment whose tags are not all in S. If the remaining segments' tags are all in S **and** at least one selected topic appears, the quote is eligible (shown with "…" where something was cut). Otherwise it is not shown. Focus items behave as in normal practice (prefer quotes that include a focus topic).

### Quote question

- Shows the Latin, then under it the credit (author, work, reference) and glosses for uncommon words; the practice charts are not shown.
- Graded by exact match against our English first, then by the AI or local model against our English as the reference (quotes need an AI available, as hard sentences already do). XP is **1.25x** an ordinary Latin to English question (the user's call), rounded to a whole number by the same rule the XP code already uses.
- Mixing: with Allow on, about 1 in 4 questions is a quote when eligible quotes exist. With Only on and no eligible quote, the count line says so and Start is disabled.

### Sources and licensing

- Latin from Perseus `canonical-latinLit` (CC BY-SA 4.0, ancient authors in the public domain). The credit for Perseus goes in the repo (`quotes/SOURCES.md` and README credits), **not** on the site, unless a source's license requires it on the site; the builder checks each source's header and flags any that does. `quotes/` keeps its source license and is excluded from Verba's own licenses in the README.
- Our English renderings are written by us and published under the same CC BY-SA 4.0 as the folder.

### Pipeline (`tools/quotes/`)

1. Extract passages with references from the cloned Perseus XML.
2. Parse and propose tags, mapping morphology to `TOPICS` ids; keep only confident quotes. If a parser model needs a host this container can't reach, request that host in the container's settings; if none works, fall back to rule-based tagging plus more hand review.
3. Write English, split segments, mark omissions; sample-check and flag `verified`.
4. `tools/quotes/validate.js`: schema, tag ids exist, Latin matches the source text exactly, no duplicates, every `omit` choice leaves a sensible quote.
5. Build the JSON files.

## Left to the builder

Authors and works per level (suggested: Caesar, Cicero, Vergil, Ovid, Catullus, Horace, Sallust, Nepos, Livy, Seneca, Pliny, Martial, Tacitus), the parser choice, exact segmenting, animation of the squircle, and test layout. Quotes without parsed tags never ship.

## My calls (please check)

- "Three vertical menu lines" is read as a hamburger icon (three stacked lines).
- 1 in 4 mixing rate; the quote database size target is "as many as can be validated", aiming for about 1,500 in the first release rather than a promised figure.
- Credit is shown under the Latin before answering.
- Glosses are shown for uncommon words, since real quotes use vocabulary the lessons haven't.
