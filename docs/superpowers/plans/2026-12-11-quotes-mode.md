# Quotes Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Latin-to-English "Quotes" mode to Verba, backed by a large Perseus-sourced, topic-tagged quote database whose pieces can be omitted to fit the student's selected topics.

**Architecture:** One shared, gated script `js/quotes.js` holds the pure logic (toggle rules, eligibility/shortening, question building) and the mode-menu wiring; it only activates when `SITE.quotes` is true. The existing drill, grader (`aiGrade` / `gradeEnglish`) and `award()` are reused. Data lives in `quotes/*.json`, produced by scripts in `tools/quotes/` (extract from Perseus, parser proposes tags, hand-written English, validate).

**Tech Stack:** Plain browser JS (no build step), Node for tests (`node tools/test_quotes.js`, same style as `tools/test_implied.js`), Python only for the parser run in Task 5.

**Spec:** `docs/superpowers/specs/2026-12-11-quotes-mode-design.md`

## Global Constraints

- Quotes mode is Latin to English only; never in English to Latin, Identify, Lessons or Tests.
- XP for a quote is **1.25x** a normal question: `award(1.25)` (`js/progress.js` rounds with `Math.round`).
- Mixing rate with Allow on and Only off: **0.25** chance per question when an eligible quote exists.
- Baseline topics always counted as selected: `nom`, `acc`, `d12`.
- Shared files (`index.html`, `css/`, `js/`) are copied to sister sites by `tools/sync_shared.py`: everything added there must be inert unless `SITE.quotes` is true (set only in Verba's `site/config.js`). Do not run the sync tool; tell the user it is needed.
- Latin text is copied exactly from Perseus `canonical-latinLit` (CC BY-SA 4.0); English renderings are our own and are never copied from Perseus's translations. No teacher notes or other unlicensed text.
- `quotes/` keeps its source license (own `quotes/LICENSE`, listed under "not covered" in the README). Credit for Perseus goes in the repo (`quotes/SOURCES.md`, README), not on the site, unless a source file's license header requires it (Task 8 checks).
- Source files carry SPDX headers like the rest of the repo: code `AGPL-3.0-or-later`, data files CC-BY-SA-4.0.
- Commits end with the two attribution lines from the session's system reminder (`Co-Authored-By: ...` and `Claude-Session: ...`). Work on branch `claude/confident-hopper-xmmayu`.

## Review Focus

1. Only Quotes on but no quote fits the selected topics: Start is disabled with an explanatory count line; with Allow only, normal questions continue.
2. A quote whose omittable pieces are all dropped, or that has no required piece left: never shown.
3. A saved `quotesOnly` / `quotesAllow` while English to Latin, Identify, Lessons or Tests is active: quotes never appear there.
4. The mode menu: keyboard (Enter/Space opens, Escape closes), click outside closes, menu closes and button hides when switching to English to Latin, `aria-expanded` correct.
5. Quote Latin with punctuation, capitals or macrons: shown exactly, `…` placed where pieces were omitted, no doubled spaces; typed English with stray spaces still graded.

---

### Task 1: Quote logic module

**Files:**
- Create: `js/quotes.js` (pure logic section, `module.exports` guarded like `site/engine.js`)
- Create: `tools/test_quotes.js`

**Interfaces:**
- Produces (all exported, none touch the DOM):
  - `QUOTE_BASE: string[]` = `['nom','acc','d12']`, `QUOTE_RATE = 0.25`, `QUOTE_XP_MULT = 1.25`
  - `applyToggle(state: {allow:boolean, only:boolean}, key: 'allow'|'only', value: boolean): {allow:boolean, only:boolean}`
  - `shownSegments(quote: Quote, allowed: Set<string>): Segment[] | null` (null = ineligible)
  - `eligibleQuotes(quotes: Quote[], selected: Set<string>, focus: Set<string>): Array<{quote: Quote, segments: Segment[]}>`
  - `pickQuote(quotes, selected, focus, rand = Math.random): {quote, segments} | null`
  - `shouldUseQuote(state, haveEligible: boolean, rand = Math.random): boolean`
  - `quoteQuestion(pick: {quote, segments}): Question` (shape in Task 3)
- Types: `Quote = {id, author, work, ref, verified:boolean, segments: Segment[], gloss: [string,string][]}`, `Segment = {la, en, tags: string[], omit?: boolean}`.

- [ ] **Step 1: Write failing tests in `tools/test_quotes.js`** covering, with exact values: `applyToggle({allow:false,only:false},'only',true)` → `{allow:true,only:true}`; `applyToggle({allow:true,only:true},'allow',false)` → `{allow:false,only:false}`; `applyToggle({allow:true,only:false},'only',false)` leaves `allow:true`. For a quote with segments `[{la:'Gallia est omnis dīvīsa',en:'Gaul is all divided',tags:['nom']},{la:'in partēs trēs',en:'into three parts',tags:['placeTo'],omit:true}]`: `shownSegments` with allowed `{nom,acc,d12}` returns only the first; with `placeTo` added returns both; a quote whose required segment needs an unselected tag returns `null`; a quote with only omittable segments returns `null`; a quote whose shown tags contain no *selected* topic (selected `{pa1}`, shown tags `{nom}`) is not in `eligibleQuotes`; focus `{placeTo}` narrows `eligibleQuotes` to those showing it when any do, else leaves the list unchanged. `shouldUseQuote({allow:true,only:true},true)` is true, `({allow:true,only:true},false)` is false, `({allow:false,only:false},true)` is false, `({allow:true,only:false},true,()=>0.1)` true and with `()=>0.9` false.
- [ ] **Step 2: Run** `node tools/test_quotes.js`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the functions above in `js/quotes.js`. Allowed set = selected ∪ `QUOTE_BASE`; an omittable segment is dropped when any of its tags is outside the allowed set; a required segment outside it makes the quote ineligible; "has a selected topic" means the union of shown tags intersects `selected` itself (not the baseline). Test files go through `if(typeof module!=='undefined')module.exports={...}`.
- [ ] **Step 4: Run** `node tools/test_quotes.js`. Expected: PASS with no FAIL lines.
- [ ] **Step 5: Commit** `js/quotes.js tools/test_quotes.js` — "Add quote eligibility and toggle logic".

### Task 2: Question builder and shortening text

**Files:**
- Modify: `js/quotes.js` (add `quoteQuestion`)
- Modify: `tools/test_quotes.js`

**Interfaces:**
- Consumes: Task 1 types.
- Produces: `quoteQuestion(pick): Question` where `Question` has: `quote:true`, `mode:'l2e'` (set later by `prep`, keep absent here), `display: string` (Latin of the shown segments joined by one space, with `…` standing for each omitted run, including leading/trailing), `en: string` (English joined the same way, `…` for omitted runs), `enAlt: []`, `alts: []`, `end: ''`, `tokens: Array<{la: string, post: '', vocab?: string}>` (one token per space-separated Latin word of `display`, `…` tokens excluded; `vocab` is `"latin : english"` taken from `quote.gloss` when its Latin word matches after stripping macrons and punctuation), `topic: {id:'quote', name: 'Quote: ' + author + ' ' + ref, level: <lowest level covering the shown tags>}`, `cite: string` = `author, work ref`.

- [ ] **Step 1: Write failing tests**: for the Task 1 sample with `placeTo` dropped, `display === 'Gallia est omnis dīvīsa …'`, `en === 'Gaul is all divided …'`; with an omitted *middle* segment the `…` sits between neighbors with single spaces; `tokens.length` equals the Latin word count; a gloss `['partēs','parts']` yields `vocab: 'partēs : parts'` on the matching token only; `cite === 'Caesar, Dē Bellō Gallicō 1.1.1'` for the sample's fields.
- [ ] **Step 2: Run** `node tools/test_quotes.js`. Expected: FAIL (`quoteQuestion` undefined).
- [ ] **Step 3: Implement `quoteQuestion`**. Level comes from `TOPICS` (`site/engine.js`, entries are `[id, level, group, name, fn]`); in Node, `require('../site/engine.js').TOPICS`, in the browser the global; fall back to `'I'` when unknown.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** — "Build quote questions with omission marks".

### Task 3: Drill integration, grading and XP

**Files:**
- Modify: `js/drill.js` (`makeNext`, `next()`, `start()`), `js/check.js` (`checkT`), `js/topics.js` (`sync()` count line / start button), `js/core.js:11` (add `'quotesAllow','quotesOnly'` to `LANG_KEYS`), `site/config.js` (add `quotes:true` to `SITE`), `index.html` (script tag for `js/quotes.js` after `js/topics.js`)
- Create: `quotes/seed-test.json` (3 hand-written quotes used by tests, removed in Task 6)
- Modify: `tools/test_quotes.js`

**Interfaces:**
- Consumes: Task 1–2 exports; existing `award(mult)`, `aiGrade(q, answer)`, `gradeEnglish(q, input)`, `store.get/set`, `selected`, `tFocus`, `tab`, `modeSel()`.
- Produces: in `js/quotes.js`, browser-only: `QUOTES: Quote[]` (module-level), `loadQuotes(): Promise<Quote[]>` (fetches `quotes/index.json` → `{files: string[]}`, then each file's array; cached), `quoteState(): {allow,only}` (reads store), `quoteRun(): boolean` (true when `SITE.quotes`, `tab==='topics'`, `modeSel()==='l2e'` and `quoteState().allow`), `nextQuote(): Question|null` (null when none eligible or the rate roll says no and Only is off).

- [ ] **Step 1: Write failing tests** (Node, with a fake `store` and fixtures from `seed-test.json`): `gradeEnglish(quoteQuestion(pick), pick-en)` returns `{ok:true}` for the exact English and for the same with extra spaces; nothing in `quoteQuestion` output has `choice` or `form`; `quoteState` defaults to `{allow:false,only:false}`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement the wiring.** `makeNext` returns `nextQuote()` when `quoteRun()` and `shouldUseQuote(state, haveEligible)`, else its current behavior. In `next()`: for `q.quote`, show the Latin line with a `<p class="cite">` under it containing `q.cite`; hide `#macrons`/`#machint` (already hidden for `l2e`), show the glossed words in `#vlist` via existing `vocabLi`; set `#concept` text to `q.topic.name`. In `checkT`, call `award(QUOTE_XP_MULT)` instead of `award()` when `q.quote`, and skip `addXC()` and `showTopic()` for quotes. The reference answer for the AI is `q.en` (already what `ctxOf` uses). In `sync()`, when `quoteRun()` and `quoteState().only`: if no quote is eligible for `selected`, disable `#startbtn` and set `#count` to `No quotes match these topics yet`.
- [ ] **Step 4: Run** `node tools/test_quotes.js` and `node tools/test_implied.js`. Expected: PASS, no regressions.
- [ ] **Step 5: Browser check.** Serve the repo (`python3 -m http.server`), open it with Playwright, in Latin to English with Allow and Only on and topic `Nominative` ticked, start practice, confirm a quote and its credit line appear, type its English, and confirm XP rises by 13 for the first correct answer (10 at streak 1 × 1.25, rounded) versus 10 for a normal sentence. Screenshot kept in the scratchpad.
- [ ] **Step 6: Commit** — "Quotes: drill integration, grading and 1.25x XP".

### Task 4: Mode squircle menu (UI)

**Files:**
- Modify: `index.html` (inside `.modesq`, after the `l2e` label), `css/main.css` (near `.modesq`, ~line 543–563), `js/quotes.js` (browser section: `initQuoteMenu()`), `tools/test_quotes.js`

**Interfaces:**
- Consumes: `applyToggle`, `quoteState`, `store`, `sync()`.
- Produces: DOM ids `#qmenubtn` (button, three-line icon, `aria-haspopup="true"`, `aria-expanded`, `aria-controls="qmenu"`), `#qmenu` (`role="menu"` popover with two `role="menuitemcheckbox"` buttons `#qAllow` "Allow Quotes" and `#qOnly` "Only Quotes"), `initQuoteMenu(): void` called once from `buildStart()`.

- [ ] **Step 1: Write failing UI test** `tools/test_quotes_ui.js` (Playwright via `require('playwright')`, skip with a clear message when it is missing, like `tools/test_lessons_page.js`): menu button hidden when English to Latin is selected, visible and the squircle wider when Latin to English is selected; clicking `#qOnly` with Allow off leaves both checked; unchecking `#qAllow` unchecks both; Escape and an outside click close the menu; reload keeps the saved state; `#qmenubtn` is not rendered when `SITE.quotes` is false (set via `page.addInitScript`).
- [ ] **Step 2: Run** `node tools/test_quotes_ui.js`. Expected: FAIL.
- [ ] **Step 3: Implement** markup, CSS and `initQuoteMenu`. Button sits inside `.modesq` right after the `l2e` label and shows only while `input[value=l2e]` is checked (CSS `:has()` or a class set on change); the squircle widens with a short `width`-free transition (padding grows) honoring `prefers-reduced-motion`; follow existing squircle styling (`corner-shape`, `--accent2`). Entire block is created only when `SITE.quotes`.
- [ ] **Step 4: Run** `node tools/test_quotes_ui.js`. Expected: PASS. Take a desktop and a 390px-wide screenshot into the scratchpad and check nothing overflows.
- [ ] **Step 5: Commit** — "Quotes: Latin to English menu with Allow and Only switches".

### Task 5: Extraction and validation tools

**Files:**
- Create: `tools/quotes/extract.js`, `tools/quotes/validate.js`, `tools/quotes/lib.js`, `tools/quotes/test_tools.js`, `tools/quotes/fixtures/mini.xml`, `tools/quotes/fixtures/mini-quotes.json`

**Interfaces:**
- Produces:
  - `extract(xmlPath: string): Array<{ref: string, la: string}>` in `lib.js` (reads a Perseus TEI `*-lat*.xml`, returns one entry per citable passage, with the CTS reference built from the file's `<div>` levels, text normalized to single spaces, no editorial brackets)
  - CLI `node tools/quotes/extract.js <perseus-dir> <work-id> > out.json` (`work-id` like `phi0448.phi001`)
  - `validate(quotes: Quote[], sources: {[ref: string]: string}, topicIds: Set<string>): string[]` (list of problems, empty = ok) and CLI `node tools/quotes/validate.js quotes/` that also loads sources from a local Perseus clone given by `--perseus <dir>`.

- [ ] **Step 1: Write failing tests** in `tools/quotes/test_tools.js`: `extract` on the fixture returns the exact refs and normalized text; `validate` reports each of: unknown tag id, empty `la`, `la` not found in its source passage (after macron-insensitive, whitespace-normalized comparison against the passage), duplicate `id`, quote with no required segment, segments whose joined required `la` is empty; and returns `[]` for the clean fixture.
- [ ] **Step 2: Run** `node tools/quotes/test_tools.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `lib.js` (XML via a small tolerant regex/DOM-free parser or `fast-xml-parser`-free approach; no new dependencies), the two CLIs. Clone for real use: `git clone --depth 1 https://github.com/PerseusDL/canonical-latinLit` into a fresh scratchpad directory (already reachable from this container).
- [ ] **Step 4: Run** the tests. Expected: PASS. Then run `extract` on `phi0448.phi001` from the real clone; expected: ≥ 1,000 passages, refs like `1.1.1`.
- [ ] **Step 5: Commit** — "Add quote extraction and validation tools".

### Task 6: Parser tagging and the seed database

**Files:**
- Create: `tools/quotes/parse.py` (runs the parser, writes CoNLL-U), `tools/quotes/map.js`, `tools/quotes/test_map.js`, `tools/quotes/README.md`
- Create: `quotes/index.json`, `quotes/caesar.json` (first seed, ~150 quotes), `quotes/README.md`
- Delete: `quotes/seed-test.json` (replace test fixtures with a small file under `tools/quotes/fixtures/`)

**Interfaces:**
- Produces: `tagFor(conllu: string): {tags: string[], confidence: number}[]` in `map.js` — maps Universal Dependencies morphology/relations of one parsed sentence to Verba `TOPICS` ids (case/use topics such as `placeFrom`, `means`, `genpart`; tenses `pa1…`, `fut`, `impf`, passives; constructions `indst`, `pcond`, `fcond`, `hort`, `gap`…), with `confidence` in 0..1 as the share of tokens it could fully explain; sentences containing any construction it cannot map get `confidence` 0.

- [ ] **Step 1: Spike the parser** (time-box one step): in a scratchpad venv, `pip install stanza`, then try `stanza.download('la')` (and the `perseus`/`ittb` treebank models). If the model host is blocked by the container's network policy, request it with `mcp__claude-code-remote__update_environment` (exact host named by the proxy error, e.g. a Hugging Face host) and wait for the user's approval; if the user declines or no parser works, switch to the fallback: hand-tag from the extracted passages and say so in `tools/quotes/README.md`.
- [ ] **Step 2: Write failing tests** in `test_map.js` with hand-written CoNLL-U fixtures (one per construction: ablative of means, ablative of place from which, accusative of place to which, present passive, imperfect, future, indirect statement, partitive genitive, open condition, and one unmappable) asserting exact tag sets and `confidence === 0` for the unmappable one.
- [ ] **Step 3: Run** `node tools/quotes/test_map.js`. Expected: FAIL.
- [ ] **Step 4: Implement `map.js`** to the signature above; keep one rule table (UD feature pattern → topic id) so rules are reviewable; ids must exist in `TOPICS`.
- [ ] **Step 5: Seed.** Extract Caesar *Dē Bellō Gallicō* Book 1 passages, keep those with `confidence ≥ 0.9` and ≤ 35 words, split each into segments (mark clauses that can stand alone or be cut as `omit`, with each segment's own tags), write our own English for each segment, assign `gloss` for words outside the lesson vocabulary, set `verified:true` only after reading each one. Aim for ~150, covering Latin I topics through AP topics.
- [ ] **Step 6: Validate and check.** `node tools/quotes/validate.js quotes/ --perseus <clone>` Expected: no problems. Re-run Task 3's browser check against the real `quotes/index.json`.
- [ ] **Step 7: Commit** — "Quotes: parser tag mapping and Caesar seed".

### Task 7: Scale the database

**Files:**
- Create: `quotes/<author>.json` per author (suggested: `cicero`, `vergil`, `ovid`, `catullus`, `horace`, `sallust`, `nepos`, `livy`, `seneca`, `pliny`, `martial`, `tacitus`), update `quotes/index.json`

**Procedure per author batch** (repeat; commit each batch): extract → parse + `tagFor` filter (`confidence ≥ 0.9`) → write English, segments and glosses → read every quote for a `verified` flag (sample at least 20% per course level; unverified quotes carry `verified:false`, and `eligibleQuotes` still shows them only after verified ones are exhausted, a rule added in Task 1's `pickQuote` by preferring `verified`) → `validate` clean → commit "Quotes: <author> batch".

- [ ] **Step 1: Add to `tools/test_quotes.js`** a failing test that `pickQuote` prefers verified quotes when both are eligible; implement in `pickQuote`; run; expected PASS.
- [ ] **Step 2: Run the per-author procedure** until ≥ 1,500 validated quotes exist, with at least 100 at each of Latin I, II, III and AP by their lowest covering topic level, or report the shortfall per level to the user.
- [ ] **Step 3: Size check.** Total `quotes/` bytes ≤ 5 MB; if larger, fetch files lazily by the selected topics' level (note this in the final report rather than redesigning).

### Task 8: Licensing, credits and docs

**Files:**
- Create: `quotes/SOURCES.md`, `quotes/LICENSE`, `tools/quotes/licenses.js`
- Modify: `README.md` (features list, Credits, and the "not covered by the licenses above" list), `docs/superpowers/specs/2026-12-11-quotes-mode-design.md` (only if a license check changes a stated call)

**Interfaces:**
- Produces: `node tools/quotes/licenses.js --perseus <clone> quotes/` prints, for every work used, its source file, the `<licence>` target found in its header, and any attribution wording the header asks for; exits 1 when a file's license is not CC BY-SA 4.0 or public domain.

- [ ] **Step 1: Write a failing test** in `tools/quotes/test_tools.js` for the license reader on two fixture headers (one CC BY-SA 4.0, one NonCommercial), expecting pass and exit 1.
- [ ] **Step 2: Implement** `licenses.js`; run it on the real data. Expected: all CC BY-SA 4.0.
- [ ] **Step 3: Write** `quotes/SOURCES.md` (each work: author, Perseus URN, URL, license, what we changed: excerpted, segmented, English added) and `quotes/LICENSE` (CC BY-SA 4.0 text reference to `../LICENSE-CONTENT` is not enough; include the link and full notice per source). In `README.md` add a "Quotes" bullet to *What it does*, credits for Perseus, and the `quotes/` entry under "not covered" with its own license.
- [ ] **Step 4: Decide the on-site credit.** Read the CC BY-SA 4.0 attribution clause against the Perseus header text found in Step 2. If any header requires attribution on the site itself, add a one-line credit to the footer (`site/config.js` credits) and tell the user; otherwise leave the site unchanged and say that in the final report.
- [ ] **Step 5: Final verification.** Run `node tools/test_quotes.js`, `node tools/test_quotes_ui.js`, `node tools/quotes/test_tools.js`, `node tools/quotes/validate.js quotes/ --perseus <clone>`, and the existing `node tools/test_implied.js`; all must pass. Remind the user that `python3 tools/sync_shared.py` still has to be run for the sister sites.
- [ ] **Step 6: Commit** — "Quotes: sources, licenses and README".

---

## Self-review notes

- Spec coverage: UI (Task 4), data and omission (Tasks 1, 2, 6, 7), eligibility rule (Task 1), credit under the quote (Task 3), 1.25x XP and rate (Tasks 1, 3), license/credits (Task 8), pipeline (Tasks 5, 6). The "Only with no eligible quote disables Start" requirement is in Task 3.
- Interface names are used consistently: `applyToggle`, `shownSegments`, `eligibleQuotes`, `pickQuote`, `shouldUseQuote`, `quoteQuestion`, `quoteState`, `quoteRun`, `nextQuote`.
