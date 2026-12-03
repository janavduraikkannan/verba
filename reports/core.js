/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* "Report a problem" inbox: pure logic and SQL. No Request/Response here, so it can be tested against real SQLite. */
export const SITES = ["verba", "mots", "palabras", "woerter"];
export const MAX_NOTE = 500;
export const MAX_DATA = 28000;   // characters of JSON in one report's snapshot
export const KEEP_DAYS = 90;     // reports older than this are deleted every day
const short = (s, n) => (typeof s === "string" ? s.slice(0, n) : "");

/* body: { site, mode?, topic?, note?, data: {...} }  ->  the row to store, or null if it is not a report */
export function validReport(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const { site, data } = b;
  if (typeof site !== "string" || !SITES.includes(site)) return null;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  if (b.note !== undefined && b.note !== null && typeof b.note !== "string") return null;
  let json; try { json = JSON.stringify(data); } catch (e) { return null; }
  if (json.length > MAX_DATA) return null;
  return { site, mode: short(b.mode, 24), topic: short(b.topic, 120), note: short(b.note, MAX_NOTE).trim(), data: json };
}

export async function addReport(db, r, now) {
  const res = await db.prepare("INSERT INTO reports (at, site, mode, topic, note, data) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(now.toISOString(), r.site, r.mode, r.topic, r.note, r.data).run();
  return res;
}

const parse = row => { let data = null; try { data = JSON.parse(row.data); } catch (e) { data = { unreadable: row.data }; } return { ...row, data }; };

/* Newest first. before: only reports with an id below this (for "load more"). */
export async function listReports(db, { site = "all", limit = 25, before = 0 } = {}) {
  const lim = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
  const where = [], args = [];
  if (site !== "all") { where.push("site = ?"); args.push(site); }
  if (before > 0) { where.push("id < ?"); args.push(before); }
  const sql = "SELECT id, at, site, mode, topic, note, data FROM reports" + (where.length ? " WHERE " + where.join(" AND ") : "") + " ORDER BY id DESC LIMIT ?";
  const rows = (await db.prepare(sql).bind(...args, lim).all()).results.map(parse);
  const total = (await db.prepare("SELECT COUNT(*) AS n FROM reports" + (site !== "all" ? " WHERE site = ?" : "")).bind(...(site !== "all" ? [site] : [])).first()).n;
  return { total, reports: rows };
}

export async function deleteReport(db, id) {
  const r = await db.prepare("DELETE FROM reports WHERE id = ?").bind(id).run();
  return r.meta.changes;
}

export async function purgeOld(db, now, days = KEEP_DAYS) {
  const cutoff = new Date(now.getTime() - days * 864e5).toISOString();
  const r = await db.prepare("DELETE FROM reports WHERE at < ?").bind(cutoff).run();
  return r.meta.changes;
}
