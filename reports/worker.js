/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/**
 * "Report a problem" inbox (Cloudflare Worker + D1)
 *
 * A student who presses "Send report" on a question sends one snapshot of that question. Nothing is sent otherwise.
 * No IP address, account key, username or AI key is stored. Reports older than 90 days are deleted every day.
 *
 *   POST   /report            { site, mode, topic, note, data }   from the practice sites only (Origin check)
 *   GET    /                  the private dashboard page (needs the token to load any data)
 *   GET    /api/reports       JSON list, newest first (?site=&limit=&before=)     (Authorization: Bearer <DASH_TOKEN>)
 *   DELETE /api/reports/:id   delete one report once it is dealt with             (same token)
 *   cron daily                deletes reports older than 90 days
 */
import { SITES, validReport, addReport, listReports, deleteReport, purgeOld } from "./core.js";
import { PAGE } from "./page.js";

const ORIGIN = "https://janavduraikkannan.github.io";
const CORS = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
const MAX_BODY = 40000;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const plain = (status, headers) => new Response(null, { status, headers });

async function digest(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
async function authorized(request, env) {
  const m = /^Bearer (.+)$/.exec(request.headers.get("Authorization") || "");
  if (!m || !env.DASH_TOKEN) return false;
  const a = await digest(m[1]), b = await digest(env.DASH_TOKEN);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function handleReport(request, env) {
  if (request.headers.get("Origin") !== ORIGIN) return plain(403);
  if (request.method === "OPTIONS") return plain(204, CORS);
  if (request.method !== "POST") return plain(405, CORS);
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) return plain(413, CORS);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) return plain(413, CORS);
  let body; try { body = JSON.parse(text); } catch (e) { return plain(400, CORS); }
  const report = validReport(body);
  if (!report) return plain(400, CORS);
  if (env.LIMITER) { // 429: the page tells the student to try again a little later
    const r = await env.LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
    if (!r.success) return plain(429, CORS);
  }
  await addReport(env.DB, report, new Date());
  return plain(204, CORS);
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/report") return await handleReport(request, env);
      if (url.pathname === "/" && request.method === "GET") {
        return new Response(PAGE, { headers: {
          "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'" } });
      }
      if (url.pathname === "/api/reports" && request.method === "GET") {
        if (!(await authorized(request, env))) return plain(401);
        const site = url.searchParams.get("site") || "all";
        if (site !== "all" && !SITES.includes(site)) return json({ error: "site" }, 400);
        return json(await listReports(env.DB, { site, limit: url.searchParams.get("limit"), before: parseInt(url.searchParams.get("before") || "0", 10) || 0 }));
      }
      const del = /^\/api\/reports\/(\d{1,12})$/.exec(url.pathname);
      if (del && request.method === "DELETE") {
        if (!(await authorized(request, env))) return plain(401);
        return json({ deleted: await deleteReport(env.DB, Number(del[1])) });
      }
      return plain(404);
    } catch (e) {
      console.error("reports error");
      return json({ error: "server" }, 500);
    }
  },
  async scheduled(event, env) { await purgeOld(env.DB, new Date()); },
};
