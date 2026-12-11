#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/build.js candidates.json authored.json --author "Caesar" --work "Dē Bellō Gallicō" --urn phi0448.phi001 --slug caes-bg > quotes/caesar.json
   authored.json maps "<ref>#<n>" to {en: [English per piece], tags: [[ids] per piece], omit: [true/false per piece], gloss: [[latin, english]], pieces?: [Latin per piece]}
   Every shipped quote carries a person's tags (the parser only proposes). pieces, when given, re-cuts the sentence (its words must equal the candidate's). Candidates without an entry are left out. */
const fs=require('fs'),{buildQuote}=require('./lib.js');
const a=process.argv.slice(2),opt=n=>{const i=a.indexOf('--'+n);return i>=0?a[i+1]:''};
const cands=JSON.parse(fs.readFileSync(a[0],'utf8')),auth=JSON.parse(fs.readFileSync(a[1],'utf8')),out=[];
for(const c of cands){
  const key=c.id.split(':')[1],x=auth[key];if(!x)continue;
  if(x.start&&!c.la.toLowerCase().startsWith(x.start.toLowerCase()))continue; /* ids repeat when a source prints the same ref twice: start picks the right sentence */
  const norm=t=>t.replace(/\s+/g,' ').trim(),ps=x.pieces||c.pieces;
  if(x.pieces&&norm(x.pieces.join(' '))!==norm(c.pieces.join(' '))){console.error('pieces do not rebuild the sentence: '+key);process.exit(1)}
  if(!x.en||x.en.length!==ps.length||!x.tags||x.tags.length!==ps.length){console.error('en/tags piece count mismatch: '+key);process.exit(1)}
  let id=`${opt('slug')}-${c.ref}-${c.id.split('#')[1]}`;while(out.some(q=>q.id===id))id+='b';
  out.push(buildQuote({id,urn:opt('urn'),ref:c.ref,author:opt('author'),work:opt('work'),pieces:ps,tags:x.tags,authored:x}));
}
console.log(JSON.stringify(out,null,1));
