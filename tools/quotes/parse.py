# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 janavduraikkannan and Linguae contributors
"""Parses Latin sentences with Stanza and writes CoNLL-U.

  python3 tools/quotes/parse.py < sentences.json > parsed.conllu

Input: JSON list of {"id": "...", "la": "one sentence"}. Output: one CoNLL-U sentence per entry with "# sent_id = <id>".
Needs `pip install stanza` and the Latin models (stanza.download('la')); see tools/quotes/README.md.
The parse is only used to propose topic tags (map.js); nothing from the models is published.
"""
import json, sys
import stanza

def main():
    items = json.load(sys.stdin)
    nlp = stanza.Pipeline('la', processors='tokenize,pos,lemma,depparse', tokenize_no_ssplit=True, verbose=False)
    docs = nlp.bulk_process([stanza.Document([], text=i['la']) for i in items])
    out = []
    for item, doc in zip(items, docs):
        for sent in doc.sentences:
            out.append('# sent_id = %s' % item['id'])
            out.append('# text = %s' % item['la'])
            for w in sent.words:
                out.append('\t'.join([str(w.id), w.text, w.lemma or '_', w.upos or '_', w.xpos or '_', w.feats or '_',
                                      str(w.head), w.deprel or '_', '_', '_']))
            out.append('')
    sys.stdout.write('\n'.join(out) + '\n')

if __name__ == '__main__':
    main()
