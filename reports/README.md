# Question reports (Cloudflare Worker + D1)

The inbox behind the **Report a problem with this question** button. When a student presses *Send report* in the confirmation window, one snapshot of that question is stored here, and the owner reads it on a private page and fixes what is wrong. Nothing is ever sent without that press.

Live at `https://verba-reports.janav-durai.workers.dev` (the dashboard is the page at `/`; it asks for the token).

## What it stores

One row per report in the D1 table `reports`: the time received, the site (`verba`, `mots`, `palabras`, `woerter`), the question mode and topic, the student's optional note, and the whole snapshot as JSON (the sentence and its words, vocabulary, the student's answer, the site's answer, the built-in and AI verdicts, the AI's raw reply, the feedback shown, the student's questions to the tutor). **No account key, username, AI key, profile or IP address**, and the rate limiter uses the IP only for a moment. Rows older than 90 days are deleted by a daily cron.

## How it works

- `js/report.js` (shared by all four sites) sends `POST /report {site, mode, topic, note, data}` only after the student confirms. The confirmation window shows the exact data first.
- `POST /report` accepts only the `https://janavduraikkannan.github.io` origin, validates the body (known site, `data` an object, snapshot under 28,000 characters, note cut at 500), and is rate limited (20 per minute per IP; a limited student gets a "try again in a minute" message).
- `GET /api/reports?site=&limit=&before=` and `DELETE /api/reports/:id` need `Authorization: Bearer <DASH_TOKEN>`. The dashboard at `/` uses them. Reports come from the public, so the dashboard only ever uses `textContent` on them (never `innerHTML`).

## Files

| File | What it is |
| --- | --- |
| `worker.js` | Routes, auth, CORS, the cron entry |
| `core.js` | Validation and SQL (pure, tested) |
| `page.js` | The dashboard page as one self-contained string |
| `schema.sql` | The one table |
| `test.mjs`, `testdb.mjs` | Tests, run against real SQLite: `node reports/test.mjs` (Node 22.5 or newer) |
| `wrangler.toml` | The same settings for `npx wrangler deploy` |

## Redeploying

`npx wrangler deploy` from this folder (put the real D1 id in `wrangler.toml` first), or upload the three `.js` files as modules in the Cloudflare dashboard. The only secret is `DASH_TOKEN`, the dashboard password, which lives only in Cloudflare (Workers & Pages, `verba-reports`, Settings, Variables and Secrets). To rotate it, set a new value and sign in again. The database is `verba-reports` (D1); to start it from scratch, run `schema.sql` against it.

## Reading and fixing reports

Open the dashboard, pick a report, and look at *Everything that was sent*. The AI's raw reply and the built-in verdict are under `grading`; the question itself, with every word's tags, is under `question`. Delete a report once it is dealt with.
