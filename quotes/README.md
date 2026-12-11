# Quotes

Latin quotations used by Verba's Quotes mode. Each file is a JSON array; `index.json` lists the files.

These files are **not** covered by Verba's own licenses. The Latin comes from the Perseus Digital
Library's `canonical-latinLit` (CC BY-SA 4.0 editions of public-domain authors) and keeps that license;
see `SOURCES.md`. The English renderings are original to this project.

Entry: `{id, author, work, urn, ref, verified, gloss, segments:[{la, en, tags, omit?}]}`. A segment
marked `omit` is dropped when any of its tags is outside the topics selected; `tags` are topic ids from
`site/engine.js`.
