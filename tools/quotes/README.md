# Quote tooling

Pipeline for building `quotes/*.json` from the Perseus `canonical-latinLit` texts
(CC BY-SA 4.0 / public-domain authors; see `quotes/SOURCES.md`).

1. `extract.js` – TEI XML to passages (`ref`, Latin).
2. `sentences.js` – passages to sentences of a chosen length.
3. `parse.py` – Stanza (Latin) to CoNLL-U. `map.js` maps the parse to Verba topic ids.
4. `candidates.js` – keeps sentences whose words the mapper can explain (confidence filter).
5. A person writes the English, cuts the sentence into omittable pieces and corrects every tag
   (the parser is noisy), in an authored file keyed `<ref>#<n>`.
6. `build.js` merges candidates and the authored file into a quote file.
7. `validate.js quotes/ --perseus <clone>` checks schema, topic ids and that every Latin segment is
   found, in order, in the source text.

English renderings are written fresh, never copied from a published translation.

`authored/` holds content (Latin excerpts under CC BY-SA 4.0, plus the English): it falls under `quotes/LICENSE`, not the AGPL. `parse.py` uses Stanza Latin models only to propose tags; nothing from the models is published.
