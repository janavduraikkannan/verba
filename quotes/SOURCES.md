# Sources

Every quote's Latin is an excerpt from a text in the Perseus Digital Library's
[`canonical-latinLit`](https://github.com/PerseusDL/canonical-latinLit) repository.

| Author | Work | Perseus URN | Edition | License (from the TEI header) |
| --- | --- | --- | --- | --- |
| Julius Caesar | *Dē Bellō Gallicō* | `phi0448.phi001` | T. Rice Holmes (Oxford Classical Texts, Clarendon); digital text © Trustees of Tufts University, Perseus Project | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Sallust | *Bellum Catilinae* | `phi0631.phi001` | A. W. Ahlberg (Teubner); Perseus digital text | CC BY-SA 4.0 (repository-level statement) |
| Cornelius Nepos | *Vitae*: Miltiades, Themistocles, Aristides, Cimon | `phi0588.abo001`, `abo002`, `abo003`, `abo005` | A. Fleckeisen and K. Halm (Teubner); Perseus digital text | CC BY-SA 4.0 (repository-level statement) |
| Vergil | *Aeneid* book 1 | `phi0690.phi003` | J. B. Greenough; Perseus digital text | CC BY-SA 4.0 (repository-level statement) |

Caesar's file states its licence in its own TEI header. The other files have no `<availability>` statement, so they fall under the repository's README: "Unless otherwise indicated, all contents of this repository are licensed under a Creative Commons Attribution-ShareAlike 4.0 International License" (also `license.md` in that repository).

Checked with `node tools/quotes/licenses.js --perseus <clone> quotes/`, which refuses anything that is
not CC BY-SA 4.0 or public domain. Perseus's Latin has no macrons, so quotes are printed without them.

## What we changed

- Excerpted single sentences from the text and cut them into pieces that can be left out ("shortening by omission").
- Added topic tags to each piece, and a short English rendering written for this project. The English is **not**
  taken from any published translation, including Perseus's.
- Added optional glosses for hard words.

## Attribution

Text from the Perseus Digital Library, Tufts University, <https://www.perseus.tufts.edu>, licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes are listed above. Verba does not
imply that Perseus or its editors endorse it. Verba's quotes are shared under the same license; see `LICENSE` here.
