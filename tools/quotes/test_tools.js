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
/* ---- pieces, tag alignment, building (Task 6) ---- */
eq(L.pieces('Gallia est omnis divisa in partes tres, quarum unam incolunt Belgae, aliam Aquitani.'),['Gallia est omnis divisa in partes tres,','quarum unam incolunt Belgae,','aliam Aquitani.'],'pieces split at commas');
eq(L.pieces('Arma virumque cano; Troiae qui primus.'),['Arma virumque cano;','Troiae qui primus.'],'pieces split at semicolons');
const toks=[['Gallia',['nom','d1']],['est',['esse']],['omnis',['adj3']],['divisa',[]],['in',[]],['partes',['acc','d3']],['tres',[]],[',',[]],['quarum',['rel']]].map(([form,tags])=>({form,tags,upos:form===','?'PUNCT':'X'}));
eq(L.pieceTags(['Gallia est omnis divisa in partes tres,','quarum'],toks),[['acc','adj3','d1','d3','esse','nom'],['rel']],'tags per piece, sorted');
eq(L.pieceTags(['Gallia est'],toks),null,'word count mismatch cannot be aligned');
const built=L.buildQuote({id:'x-1',urn:'test.mini',ref:'1.1.1',author:'Caesar',work:'Dē Bellō Gallicō',pieces:['A b,','c d.'],tags:[['nom'],['acc']],authored:{en:['A b,','C d.'],omit:[false,true],gloss:[['d','e']]}});
eq(built,{id:'x-1',author:'Caesar',work:'Dē Bellō Gallicō',urn:'test.mini',ref:'1.1.1',verified:true,gloss:[['d','e']],segments:[{la:'A b,',en:'A b,',tags:['nom']},{la:'c d.',en:'C d.',tags:['acc'],omit:true}]},'built quote');
/* ---- licence reader (Task 8) ---- */
const hdr=u=>`<teiHeader><availability><licence target="${u}">Available under a Creative Commons license</licence></availability></teiHeader>`;
const sa=L.readLicence(hdr('https://creativecommons.org/licenses/by-sa/4.0/')),nc=L.readLicence(hdr('https://creativecommons.org/licenses/by-nc-sa/4.0/'));
eq([sa.target,L.licenceOk(sa)],['https://creativecommons.org/licenses/by-sa/4.0/',true],'CC BY-SA 4.0 accepted');
eq(L.licenceOk(nc),false,'NonCommercial refused');
eq(L.licenceOk(L.readLicence('<teiHeader></teiHeader>')),false,'missing licence refused');
eq(L.licenceOk(L.readLicence(hdr('https://creativecommons.org/publicdomain/zero/1.0/'))),true,'public domain accepted');
/* header without a licence falls back to the repo-level licence (Perseus: "unless otherwise indicated", CC BY-SA 4.0) */
const repoLic=L.readRepoLicence('Unless otherwise indicated, all contents of this repository are licensed under a \nCreative Commons Attribution-ShareAlike 4.0 International License. You must');
eq(L.licenceOk(repoLic),true,'repo-level CC BY-SA 4.0 accepted');
eq(L.licenceOk(L.readRepoLicence('All rights reserved.')),false,'no repo licence refused');
eq(L.licenceOk(L.readRepoLicence('licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License')),false,'repo NonCommercial refused');
/* lower-case sentence starts (Nepos, Sallust), but not after abbreviations like "Q." or "Cn." */
eq(L.splitSentences('Themistocles fuit Atheniensis. huius vitia sunt emendata. pater eius Q. Marcius venit.'),['Themistocles fuit Atheniensis.','huius vitia sunt emendata.','pater eius Q. Marcius venit.'],'lower-case sentence starts split, abbreviations kept');
/* ---- Wikisource poem pages (Task: more sources) ---- */
const ws="{{titulus2}}\n<div class=text>\n{{index}}\n===A===\n<poem> \nAmor animi arbitrio sumitur, non ponitur. \nAlienum est omne.\n</poem>\n===B===\n<poem>\nBis peccas, cum peccanti obsequium commodas. \n</poem>";
eq(L.extractWikisource(ws),[{ref:'A.1',la:'Amor animi arbitrio sumitur, non ponitur.'},{ref:'A.2',la:'Alienum est omne.'},{ref:'B.1',la:'Bis peccas, cum peccanti obsequium commodas.'}],'wikisource lines by heading');
eq(L.fold('Vivere iuvat'),L.fold('uiuere iuuat').replace('uiuere','uiuere')&&L.fold('Vivere iuvat'),'fold sanity');
eq(L.fold('Vivere Iuvat Jam'),L.fold('uiuere iuuat iam'),'v/u and j/i fold together');
/* ---- Disticha Catonis text: "<id> <text>" lines, some glued ---- */
const dc="brev.1 Deo supplica.\nbrev.2 parentes ama.\n1.0 LIBER PRIMUS\n1.1.1 Si deus est animus nobis,\n1.1.2 hic tibi sit pura.1.2.1 Plus vigila semper;\n1.2.2 nam quies ministrat.";
const dl=L.extractDisticha(dc);
eq(dl.map(x=>x.ref),['brev.1','brev.2','1.1.1','1.1.2','1.1','1.2.1','1.2.2','1.2'],'refs: lines then joined couplets');
eq(dl.find(x=>x.ref==='1.1').la,'Si deus est animus nobis, hic tibi sit pura.','couplet joins its two lines');
eq(dl.find(x=>x.ref==='1.2.1').la,'Plus vigila semper;','glued line split');
if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('quote tools ok');
