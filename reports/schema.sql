-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 janavduraikkannan and Linguae contributors
-- One row per report a student chose to send. No account key, username, AI key or IP address is ever stored.
CREATE TABLE IF NOT EXISTS reports (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  at    TEXT NOT NULL,   -- UTC time received, ISO 8601
  site  TEXT NOT NULL,   -- verba | mots | palabras | woerter
  mode  TEXT,            -- e2l | l2e | ... (how the question was asked)
  topic TEXT,            -- the topic's name, for filtering
  note  TEXT,            -- the optional note the student typed
  data  TEXT NOT NULL    -- the whole snapshot, as JSON
);
CREATE INDEX IF NOT EXISTS reports_at ON reports (at);
