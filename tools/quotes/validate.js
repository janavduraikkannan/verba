#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/validate.js quotes/ --perseus <perseus-dir>
   Checks every quote file (not index.json) against the topic list and the Perseus text it came from. Exit 1 on any problem. */
const fs=require('fs'),path=require('path'),{extract,extractWikisource,extractDisticha,validate}=require('./lib.js');
const args=process.argv.slice(2),pi=args.indexOf('--perseus'),dir=args[0],perseus=pi>=0?args[pi+1]:null;
if(!dir||!perseus){console.error('usage: validate.js <quotes-dir> --perseus <perseus-dir>');process.exit(2)}
const topicIds=new Set(require('../../site/engine.js').TOPICS.map(t=>t.id));
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='index.json');
let quotes=[];files.forEach(f=>{quotes=quotes.concat(JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')))});
const sources={};
for(const urn of new Set(quotes.map(q=>q.urn))){
  if(urn==='gh:disticha-catonis'){const f=path.join(dir,'sources','disticha-catonis.txt');if(fs.existsSync(f))extractDisticha(fs.readFileSync(f,'utf8')).forEach(p=>{sources[urn+':'+p.ref]=p.la});continue}
  if(/^la\.wikisource:/.test(urn)){const f=path.join(dir,'sources','ws-'+urn.split(':')[1]+'.txt');if(fs.existsSync(f))extractWikisource(fs.readFileSync(f,'utf8')).forEach(p=>{sources[urn+':'+p.ref]=p.la});continue}
  const [a,w]=String(urn).split('.'),folder=path.join(perseus,'data',a||'',w||'');
  const f=fs.existsSync(folder)&&fs.readdirSync(folder).find(x=>/-lat\d*\.xml$/.test(x));
  if(f)extract(path.join(folder,f)).forEach(p=>{const k=urn+':'+p.ref;sources[k]=sources[k]?sources[k]+' '+p.la:p.la}); /* a ref can repeat (Sallust prints some chapters in several paragraphs): join them */
}
const problems=validate(quotes,sources,topicIds);
problems.forEach(p=>console.log(p));
console.log(`${quotes.length} quotes in ${files.length} file(s), ${problems.length} problem(s)`);
process.exitCode=problems.length?1:0;
