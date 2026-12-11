#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage (add --format disticha for the Disticha Catonis file): node tools/quotes/build_ws.js <wikisource-text> <authored.json> --author A --work W --urn la.wikisource:Page --slug s > quotes/x.json
   For pages of one sentence per line (Publilius Syrus). authored.json: {"A.5": {pieces:[...], en:[...], tags:[[...]], omit?:[...], gloss?:[...]}}
   Each authored line's pieces must rebuild the source line exactly. */
const fs=require('fs'),{extractWikisource,extractDisticha,buildQuote}=require('./lib.js');
const a=process.argv.slice(2),opt=n=>{const i=a.indexOf('--'+n);return i>=0?a[i+1]:''};
const lines=Object.fromEntries((opt('format')==='disticha'?extractDisticha:extractWikisource)(fs.readFileSync(a[0],'utf8')).map(l=>[l.ref,l.la])),auth=JSON.parse(fs.readFileSync(a[1],'utf8')),out=[];
const norm=t=>require('./lib.js').fold(t); /* u/v and i/j are folded: pieces may print consonantal v, which the page prints as u */
for(const [ref,x] of Object.entries(auth)){
  const src=lines[ref];if(src===undefined){console.error('no such line: '+ref);process.exit(1)}
  const ps=x.pieces||[src];
  if(norm(ps.join(' '))!==norm(src)){console.error('pieces do not rebuild line '+ref+': '+src);process.exit(1)}
  if(x.en.length!==ps.length||x.tags.length!==ps.length){console.error('piece count mismatch: '+ref);process.exit(1)}
  out.push(buildQuote({id:`${opt('slug')}-${ref}`,urn:opt('urn'),ref,author:opt('author'),work:opt('work'),pieces:ps,tags:x.tags,authored:x}));
}
console.log(JSON.stringify(out,null,1));
