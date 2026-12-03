# "Report a problem" button — design

## Intent
The "Count my answer as correct" button on a wrong translation does almost nothing (it bumps an in-memory counter, gives no XP,
and isn't saved). Replace it with a **Report a problem with this question** button. When a student presses it and confirms, a
detailed record of that question goes to the site's owner, who can read the reports, find what's wrong (grading, vocabulary,
grammar) and fix it. The old "count it as correct" behavior is removed, not reimplemented.

## Goals
- Capture as much about the question as possible: the sentence and its tokens/vocab/topic, the student's answer, the model
  answer, the built-in grader's verdict, the AI grader's verdict, reason and raw reply (including `<think>` text when the
  provider sends it), the feedback shown, and an optional note from the student.
- Owner sees reports from every student, not only their own browser.
- Privacy stays honest: nothing is sent unless the student presses **Send report** in a confirmation that lists what is sent and where.
- A **Settings** dialog (gear icon in the top bar, no account needed) with a switch to hide the button. The setting is saved in the
  browser and in the account; when they differ, **the account wins** (the existing sync rule for every synced setting).
- Free to run: Cloudflare Workers + D1 free tiers.

## Non-goals / anti-goals
- No automatic or background reporting, ever. No analytics. No account key, username, AI key or IP address in a report.
- No new way to earn XP or streaks.
- Not a general bug-report system: the button appears where the old one did (a wrong whole-sentence translation).

## Constraints
- Verba is static; `js/`, `css/` and `index.html` are shared byte-for-byte with Palabras, Mots and Wörter (`tools/sync_shared.py`).
  So shared files must not assume Latin; per-language wording stays in `site/`.
- Firestore rules (linguae repo) only require `{data: string < 80 000, updated}`, so a new setting key syncs with no rule change.
- `PRIVACY.md` must say what is stored, that the feature is optional, and why it is on by default.

## Approaches
1. **New Worker + D1 in `reports/` (chosen).** Same shape as `stats/`: origin check, rate limit, token-protected dashboard, JSON export,
   daily cron that deletes reports older than 90 days. Keeps the visitor counter's "stores nothing about you" claim true.
2. Add a `/report` route to `verba-stats`: fewer deploys, but mixes answers into a database that promises to hold none.
3. Store in Firestore: rules live in another repo and cannot make the data readable only by the owner.

## Design
- **Setting.** Key `reports` (boolean, default `true`) added to `GLOBAL_KEYS`, so it is stored as `verba.reports`, synced to the
  account, shared by all four sites, and applied from the account on sign-in.
  Default-on is only so students *have* the choice; nothing is sent without a confirmation.
- **UI.** Gear button `#setbtn` in the top bar → `#settingsdlg` with one checkbox and a plain explanation. On a wrong answer
  `js/check.js` adds `#reportbtn` (shared code, so sister sites need no `site/language.js` change) → `#reportdlg`: what is sent, a
  collapsible exact preview of the data, an optional note (500 chars), **Send report** / **Cancel**. After sending the button reads "Reported".
- **Capture.** `js/report.js` builds a sanitized snapshot (plain JSON only, depth/size capped, no DOM nodes or cycles).
  `js/ai.js` keeps the last reply's raw text and model/provider; `js/tutor.js` attaches it to the question as `q.aiTrace`; `js/check.js`
  attaches the built-in verdict and the AI verdict/error as `q.rep`.
- **Worker.** `POST /report` (origin check, ≤ 32 KB, rate limit, validated site) → row in `reports`. `GET /` dashboard,
  `GET /api/reports`, `DELETE /api/reports/:id` (Bearer `DASH_TOKEN`). Cron deletes rows older than 90 days. IP is never stored.
- **Docs.** `PRIVACY.md` (new section + table row), `README.md`, `reports/README.md`.

## Left to the builder
Dashboard styling; exact snapshot field names; the gear icon artwork (hand-drawn SVG symbol, no new license).
