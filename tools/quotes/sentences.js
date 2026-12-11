#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/extract.js <perseus> <work-id> | node tools/quotes/sentences.js <work-id> [--min 4] [--max 30] > sentences.json
   Splits passages into sentences of a length good for practice; ids look like <work-id>:<ref>#<n>. */
const fs=require('fs'),{splitSentences}=require('./lib.js');
const a=process.argv.slice(2),work=a[0],opt=n=>{const i=a.indexOf('--'+n);return i>=0?+a[i+1]:null};
const min=opt('min')??4,max=opt('max')??30,out=[];
JSON.parse(fs.readFileSync(0,'utf8')).forEach(p=>splitSentences(p.la).forEach((la,i)=>{
  const n=la.split(/\s+/).length;if(n>=min&&n<=max&&!/[\[\]<>{}()]/.test(la))out.push({id:`${work}:${p.ref}#${i+1}`,ref:p.ref,la})}));
console.log(JSON.stringify(out));
