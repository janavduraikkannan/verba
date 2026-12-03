/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
import { makeDb } from "./testdb.mjs";
import * as core from "./core.js";
import worker from "./worker.js";
import { PAGE } from "./page.js";
const { SITES, validReport, addReport, listReports, deleteReport, purgeOld, MAX_NOTE, MAX_DATA } = core;
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log("ok  ", name); } catch (e) { fail++; console.log("FAIL", name, "-", e.message); } };
const eq = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
const D = s => new Date(s);
const good = (extra = {}) => ({ site: "verba", mode: "e2l", topic: "Ablative of means", note: "I think this is right", data: { answer: { submitted: "x" } }, ...extra });

await t("SITES lists the four sites", () => eq(SITES, ["verba", "mots", "palabras", "woerter"]));
await t("validReport accepts a good report and stores data as JSON text", () => {
  const r = validReport(good());
  eq([r.site, r.mode, r.topic, r.note, r.data], ["verba", "e2l", "Ablative of means", "I think this is right", '{"answer":{"submitted":"x"}}']);
});
await t("validReport rejects non-objects, unknown sites, missing or non-object data, non-string notes", () => {
  eq(validReport(null), null); eq(validReport("x"), null); eq(validReport([]), null);
  eq(validReport(good({ site: "latin" })), null, "site");
  eq(validReport(good({ data: undefined })), null, "no data");
  eq(validReport(good({ data: [1] })), null, "array data");
  eq(validReport(good({ data: "str" })), null, "string data");
  eq(validReport(good({ note: 5 })), null, "note number");
});
await t("validReport trims the note, cuts it at 500, and works without a note, mode or topic", () => {
  eq(validReport(good({ note: "  hi  " })).note, "hi");
  eq(validReport(good({ note: "a".repeat(900) })).note.length, MAX_NOTE);
  const r = validReport({ site: "mots", data: {} }); eq([r.mode, r.topic, r.note], ["", "", ""]);
});
await t("validReport rejects a snapshot over the size limit", () => {
  eq(validReport(good({ data: { big: "z".repeat(MAX_DATA) } })), null);
  if (!validReport(good({ data: { ok: "z".repeat(MAX_DATA - 100) } }))) throw new Error("rejected a snapshot under the limit");
});
await t("add, list newest first, filter by site, paginate with before", async () => {
  const db = makeDb();
  for (let i = 1; i <= 5; i++) await addReport(db, validReport(good({ site: i % 2 ? "verba" : "mots", note: "n" + i })), D(`2026-12-0${i}T10:00:00Z`));
  let r = await listReports(db, {}); eq([r.total, r.reports.map(x => x.note)], [5, ["n5", "n4", "n3", "n2", "n1"]]);
  r = await listReports(db, { site: "mots" }); eq([r.total, r.reports.map(x => x.note)], [2, ["n4", "n2"]]);
  r = await listReports(db, { limit: 2 }); eq(r.reports.map(x => x.note), ["n5", "n4"]);
  r = await listReports(db, { limit: 2, before: r.reports[1].id }); eq(r.reports.map(x => x.note), ["n3", "n2"]);
  eq(typeof r.reports[0].data, "object", "data parsed");
});
await t("deleteReport removes one report; an unknown id changes nothing", async () => {
  const db = makeDb(); await addReport(db, validReport(good()), D("2026-12-01T00:00:00Z"));
  eq(await deleteReport(db, 999), 0); eq(await deleteReport(db, 1), 1); eq((await listReports(db, {})).total, 0);
});
await t("purgeOld deletes reports older than 90 days and keeps newer ones", async () => {
  const db = makeDb();
  await addReport(db, validReport(good({ note: "old" })), D("2026-08-01T00:00:00Z"));
  await addReport(db, validReport(good({ note: "new" })), D("2026-11-20T00:00:00Z"));
  eq(await purgeOld(db, D("2026-12-03T00:00:00Z")), 1);
  eq((await listReports(db, {})).reports.map(x => x.note), ["new"]);
});
await t("the table has no column for an IP address, account key or username", () => {
  const cols = makeDb().raw.prepare("PRAGMA table_info(reports)").all().map(c => c.name);
  eq(cols, ["id", "at", "site", "mode", "topic", "note", "data"]);
});

/* ---- the Worker, with a fake rate limiter ---- */
const ORIGIN = "https://janavduraikkannan.github.io";
const mkEnv = (over = {}) => ({ DB: makeDb(), DASH_TOKEN: "secret", LIMITER: { limit: async () => ({ success: true }) }, ...over });
const post = (body, headers = {}) => new Request("https://x/report", { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "text/plain;charset=UTF-8", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const auth = (path, method = "GET", token = "secret") => new Request("https://x" + path, { method, headers: token ? { Authorization: "Bearer " + token } : {} });

await t("POST /report stores a report from the practice site and answers 204 with CORS", async () => {
  const env = mkEnv(), r = await worker.fetch(post(good()), env);
  eq(r.status, 204); eq(r.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  eq((await listReports(env.DB, {})).total, 1);
});
await t("POST /report refuses another origin or none (403), bad JSON and bad reports (400), GET (405)", async () => {
  const env = mkEnv();
  eq((await worker.fetch(post(good(), { Origin: "https://evil.example" }), env)).status, 403);
  eq((await worker.fetch(new Request("https://x/report", { method: "POST", body: "{}" }), env)).status, 403);
  eq((await worker.fetch(post("not json"), env)).status, 400);
  eq((await worker.fetch(post({ site: "nope", data: {} }), env)).status, 400);
  eq((await worker.fetch(new Request("https://x/report", { headers: { Origin: ORIGIN } }), env)).status, 405);
  eq((await listReports(env.DB, {})).total, 0);
});
await t("POST /report answers the CORS preflight, 413 for a huge body, 429 when rate limited", async () => {
  const env = mkEnv();
  eq((await worker.fetch(new Request("https://x/report", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env)).status, 204);
  eq((await worker.fetch(post("x".repeat(50000)), env)).status, 413);
  eq((await worker.fetch(post(good()), mkEnv({ LIMITER: { limit: async () => ({ success: false }) } }))).status, 429);
});
await t("the API needs the token: 401 without or with a wrong one, data with the right one", async () => {
  const env = mkEnv(); await worker.fetch(post(good()), env);
  eq((await worker.fetch(auth("/api/reports", "GET", ""), env)).status, 401);
  eq((await worker.fetch(auth("/api/reports", "GET", "wrong"), env)).status, 401);
  eq((await worker.fetch(auth("/api/reports", "GET", "secret"), mkEnv({ DASH_TOKEN: undefined }))).status, 401, "no secret set");
  const j = await (await worker.fetch(auth("/api/reports"), env)).json(); eq([j.total, j.reports[0].site], [1, "verba"]);
  eq((await worker.fetch(auth("/api/reports?site=zzz"), env)).status, 400);
});
await t("DELETE /api/reports/:id needs the token and deletes", async () => {
  const env = mkEnv(); await worker.fetch(post(good()), env);
  eq((await worker.fetch(auth("/api/reports/1", "DELETE", "wrong"), env)).status, 401);
  eq((await worker.fetch(auth("/api/reports/abc", "DELETE"), env)).status, 404);
  eq((await (await worker.fetch(auth("/api/reports/1", "DELETE"), env)).json()).deleted, 1);
  eq((await listReports(env.DB, {})).total, 0);
});
await t("the cron handler purges old reports", async () => {
  const env = mkEnv(); await addReport(env.DB, validReport(good()), D("2020-01-01T00:00:00Z"));
  await worker.scheduled({}, env); eq((await listReports(env.DB, {})).total, 0);
});
await t("the dashboard page is served with a strict CSP and contains no data", async () => {
  const r = await worker.fetch(new Request("https://x/"), mkEnv());
  eq(r.status, 200); if (!/default-src 'none'/.test(r.headers.get("Content-Security-Policy"))) throw new Error("CSP");
  if (/innerHTML/.test(PAGE)) throw new Error("the dashboard must never use innerHTML on report data");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
