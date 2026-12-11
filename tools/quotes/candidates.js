#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/candidates.js sentences.json parsed.conllu [--min 0.9] > candidates.json
   Keeps sentences the parser mapping is confident about and cuts each into pieces with proposed topic tags per piece.
   Output: [{id, ref, la, pieces, tags, confidence}]. A person still reads every one before it ships (build.js). */
const fs=require('fs'),{pieces,pieceTags}=require('./lib.js'),{parse,tagFor}=require('./map.js');
const a=process.argv.slice(2),mi=a.indexOf('--min'),min=mi>=0?+a[mi+1]:0.9;
const sents=JSON.parse(fs.readFileSync(a[0],'utf8')),conllu=fs.readFileSync(a[1],'utf8');
const toks=new Map(parse(conllu).map(s=>[s.id,s.toks])),tagged=new Map(tagFor(conllu).map(s=>[s.id,s]));
const out=[];
for(const s of sents){
  const t=tagged.get(s.id);if(!t||t.confidence<min||!t.tags.length)continue;
  const ps=pieces(s.la),tt=t.tokens.map((x,i)=>({...x,upos:toks.get(s.id)[i].upos})),tg=pieceTags(ps,tt);
  if(!tg||tg.some(x=>!x.length))continue;
  out.push({id:s.id,ref:s.ref,la:s.la,pieces:ps,tags:tg,confidence:Math.round(t.confidence*100)/100});
}
console.log(JSON.stringify(out));
