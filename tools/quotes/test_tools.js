/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Tests for the quote tools. Run from the verba folder: node tools/quotes/test_tools.js */
const path=require('path'),fs=require('fs');
const L=require('./lib.js');
let fails=0;const F=m=>{fails++;console.log('FAIL',m)};
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))F(m+': got '+JSON.stringify(a)+' wanted '+JSON.stringify(b))};
const fx=f=>path.join(__dirname,'fixtures',f);
/* ---- extract ---- */
const ex=L.extract(fx('mini.xml'));
eq(ex.map(p=>p.ref),['1.1.1','1.1.2','2.1-3','2.4'],'refs');
eq(ex[0].la,'Gallia est omnis divisa in partes tres, quarum unam incolunt Belgae. Hi omnes lingua differunt.','prose text normalized (note, brackets, spaces dropped)');
eq(ex[1].la,'Horum omnium fortissimi sunt Belgae & Galli.','entities decoded');
eq(ex[2].la,'Arma virumque cano, Troiae qui primus ab oris Italiam, fato profugus, Laviniaque venit litora.','verse lines joined to a sentence');
eq(L.splitSentences(ex[0].la),['Gallia est omnis divisa in partes tres, quarum unam incolunt Belgae.','Hi omnes lingua differunt.'],'sentence split');
/* ---- validate ---- */
const quotes=JSON.parse(fs.readFileSync(fx('mini-quotes.json'),'utf8'));
const sources={};ex.forEach(p=>sources['test.mini:'+p.ref]=p.la);
const topics=new Set(['nom','acc']);
eq(L.validate(quotes,sources,topics),[],'clean fixture has no problems');
const bad=(mut,re,m)=>{const q=JSON.parse(JSON.stringify(quotes));mut(q);const out=L.validate(q,sources,topics);
  if(!out.some(x=>re.test(x)))F(m+': problems were '+JSON.stringify(out))};
bad(q=>q[0].segments[0].tags=['zzz'],/unknown topic/i,'unknown tag');
bad(q=>q[0].segments[0].la='',/empty/i,'empty la');
bad(q=>q[0].segments[0].la='Gallia est omnis unita',/not found/i,'la not in source');
bad(q=>q[1].id='m1',/duplicate/i,'duplicate id');
bad(q=>q[0].segments.forEach(s=>s.omit=true),/required/i,'no required segment');
bad(q=>q[0].ref='9.9.9',/unknown ref/i,'unknown ref');
bad(q=>{q[0].segments[1].la='Gallia';},/order/i,'segments out of order');
bad(q=>q[0].segments[0].en='',/english/i,'empty english');
if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('quote tools ok');
