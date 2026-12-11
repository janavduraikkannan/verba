#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/licenses.js --perseus <perseus-dir> quotes/
   For every work used by a quote file, prints its source file, the licence target in its TEI header and the wording it gives.
   A file whose header has no <availability> statement at all falls back to the repository's README statement (Perseus: CC BY-SA 4.0 unless otherwise indicated).
   Exit 1 when any work's licence is not CC BY-SA 4.0 or public domain (or cannot be found). */
const fs=require('fs'),path=require('path'),{readLicence,readRepoLicence,licenceOk}=require('./lib.js');
const args=process.argv.slice(2),pi=args.indexOf('--perseus'),perseus=pi>=0?args[pi+1]:null,dir=args.find((a,i)=>i!==pi&&i!==pi+1);
if(!dir||!perseus){console.error('usage: licenses.js --perseus <perseus-dir> <quotes-dir>');process.exit(2)}
const urns=new Set();
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='index.json'))for(const q of JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')))urns.add(q.urn);
let bad=0;const readme=fs.existsSync(path.join(perseus,'README.md'))?fs.readFileSync(path.join(perseus,'README.md'),'utf8'):'';
for(const urn of [...urns].sort()){
  if(urn==='gh:disticha-catonis'){console.log(`${urn}  quotes/sources/disticha-catonis.txt  CC BY-SA 4.0 stated by the text's repository (FergusJPWalsh/disticha-catonis); the work is public domain  ok`);continue}
  if(/^la\.wikisource:/.test(urn)){console.log(`${urn}  (Latin Wikisource, ${urn.split(':')[1]})  owner-confirmed: public-domain work, hosted under Wikisource policy (public domain or CC BY-SA 4.0); see quotes/SOURCES.md  ok`);continue}
  const [a,w]=urn.split('.'),folder=path.join(perseus,'data',a||'',w||''),f=fs.existsSync(folder)&&fs.readdirSync(folder).find(x=>/-lat\d*\.xml$/.test(x));
  const xml=f?fs.readFileSync(path.join(folder,f),'utf8'):'',l=f?(readLicence(xml)||(/<availability\b/.test(xml)?null:readRepoLicence(readme))):null,ok=licenceOk(l);
  console.log(`${urn}  ${f||'(no file)'}  ${l?l.target:'(no licence)'}  "${l?l.text:''}"  ${ok?'ok':'NOT ALLOWED'}`);
  if(!ok)bad++;
}
process.exitCode=bad?1:0;
