# Sources

Every quote's Latin is an excerpt from a text in the Perseus Digital Library's
[`canonical-latinLit`](https://github.com/PerseusDL/canonical-latinLit) repository.

| Author | Work | Perseus URN | Edition | License (from the TEI header) |
| --- | --- | --- | --- | --- |
| Julius Caesar | *Dē Bellō Gallicō* | `phi0448.phi001` | T. Rice Holmes (Oxford Classical Texts, Clarendon); digital text © Trustees of Tufts University, Perseus Project | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Cicero | *In Catilinam*, *Prō Archiā*, *Dē Senectūte*, *Dē Amīcitiā* | `phi0474.phi013`, `phi016`, `phi051`, `phi052` | Perseus digital text (Oxford Classical Texts editions) | CC BY-SA 4.0 (header or repository-level statement) |
| Sallust | *Bellum Catilinae* | `phi0631.phi001` | A. W. Ahlberg (Teubner); Perseus digital text | CC BY-SA 4.0 (repository-level statement) |
| Cornelius Nepos | *Vitae*: Miltiades, Themistocles, Aristides, Cimon | `phi0588.abo001`, `abo002`, `abo003`, `abo005` | A. Fleckeisen and K. Halm (Teubner); Perseus digital text | CC BY-SA 4.0 (repository-level statement) |
| Vergil | *Aeneid* books 1, 2, 4 and 6 | `phi0690.phi003` | J. B. Greenough; Perseus digital text | CC BY-SA 4.0 (repository-level statement) |
| Publilius Syrus | *Sententiae* | `la.wikisource:Sententiae_Publilius_Syrus` | Latin Wikisource, page "Sententiae (Publilius Syrus)" (edition and source listed there as unknown); copy kept in `sources/ws-Sententiae_Publilius_Syrus.txt` | Public-domain work; hosted by Wikisource under its policy (public domain or CC BY-SA 4.0). Confirmed by the project owner |
| Pseudo-Cato | *Disticha Catonis* (Breves sententiae and distichs) | `gh:disticha-catonis` | Text ed. Marcus Boas (1952), prepared by Fergus J. Walsh for the Greek Learner Texts Project, <https://github.com/FergusJPWalsh/disticha-catonis>; copy kept in `sources/disticha-catonis.txt` | The work is public domain; the repository states CC BY-SA 4.0 (its `LICENSE`). Confirmed by the project owner |

Caesar's file states its licence in its own TEI header. The other files have no `<availability>` statement, so they fall under the repository's README: "Unless otherwise indicated, all contents of this repository are licensed under a Creative Commons Attribution-ShareAlike 4.0 International License" (also `license.md` in that repository).

Checked with `node tools/quotes/licenses.js --perseus <clone> quotes/`, which refuses anything that is
not CC BY-SA 4.0 or public domain. Perseus's Latin has no macrons, so quotes are printed without them. Latin Wikisource prints consonantal v as u, and quotes print it as v (the validator treats u/v and i/j as the same letter).

**Open question for the owner:** the Boas (1952) edition of the *Disticha Catonis* is a modern critical text. The repository above says CC BY-SA 4.0, but we have not seen proof the repository's author holds the rights to that edition. The owner has decided to rely on the repository's statement.

## What we changed

- Excerpted single sentences from the text and cut them into pieces that can be left out ("shortening by omission").
- Added topic tags to each piece, and a short English rendering written for this project. The English is **not**
  taken from any published translation, including Perseus's.
- Added optional glosses for hard words.

## Not used

The Latin Library (no licence), PROIEL and the Perseus, ITTB and UDante UD treebanks (NonCommercial) are not used. The Clementine Vulgate is not used yet: its electronic text's licence is unverified.

## Attribution

Text from the Perseus Digital Library, Tufts University, <https://www.perseus.tufts.edu>, licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes are listed above. Verba does not
imply that Perseus or its editors endorse it. Verba's quotes are shared under the same license; see `LICENSE` here.

Also: Latin Wikisource (<https://la.wikisource.org>), page "Sententiae (Publilius Syrus)", and Fergus J. Walsh's *Disticha Catonis* text for the Greek Learner Texts Project, both CC BY-SA 4.0 or public domain as above.
