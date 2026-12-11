/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Tests for Quotes mode logic. Run from the verba folder: node tools/test_quotes.js */
const Q=require('../js/quotes.js');
let fails=0;const F=m=>{fails++;console.log('FAIL',m)};
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))F(m+': got '+JSON.stringify(a)+' wanted '+JSON.stringify(b))};
/* ---- toggles ---- */
eq(Q.applyToggle({allow:false,only:false},'only',true),{allow:true,only:true},'only on turns allow on');
eq(Q.applyToggle({allow:true,only:true},'allow',false),{allow:false,only:false},'allow off turns both off');
eq(Q.applyToggle({allow:true,only:false},'only',false),{allow:true,only:false},'only off keeps allow');
eq(Q.applyToggle({allow:false,only:false},'allow',true),{allow:true,only:false},'allow on alone');
/* ---- shortening ---- */
const quote={id:'t1',author:'Caesar',work:'Dē Bellō Gallicō',ref:'1.1.1',verified:true,gloss:[],segments:[
  {la:'Gallia est omnis dīvīsa',en:'Gaul is all divided',tags:['nom']},
  {la:'in partēs trēs',en:'into three parts',tags:['placeTo'],omit:true}]};
const base=new Set(Q.QUOTE_BASE);
eq(Q.shownSegments(quote,base).map(s=>s.la),['Gallia est omnis dīvīsa'],'omit piece dropped');
eq(Q.shownSegments(quote,new Set([...base,'placeTo'])).length,2,'both pieces shown');
const need={...quote,segments:[{la:'x',en:'x',tags:['means']}]};
eq(Q.shownSegments(need,base),null,'required piece outside allowed');
const onlyOmit={...quote,segments:[{la:'x',en:'x',tags:['nom'],omit:true}]};
eq(Q.shownSegments(onlyOmit,base),null,'no required piece');
/* ---- eligibility ---- */
eq(Q.eligibleQuotes([quote],new Set(['pa1']),new Set()).length,0,'no selected topic shown');
eq(Q.eligibleQuotes([quote],new Set(['nom']),new Set()).length,1,'nom selected shows quote');
const q2={...quote,id:'t2',segments:[{la:'a',en:'a',tags:['nom']},{la:'b',en:'b',tags:['placeTo'],omit:true}]};
const sel=new Set(['nom','placeTo']);
eq(Q.eligibleQuotes([quote,q2],sel,new Set(['placeTo'])).length,2,'focus keeps those showing it');
const q3={...quote,id:'t3',segments:[{la:'c',en:'c',tags:['nom']}]};
eq(Q.eligibleQuotes([q3,quote],sel,new Set(['placeTo'])).map(x=>x.quote.id),['t1'],'focus narrows');
eq(Q.eligibleQuotes([q3],sel,new Set(['placeTo'])).length,1,'focus with none showing leaves list');
/* ---- picking ---- */
eq(Q.pickQuote([],sel,new Set(),()=>0),null,'pick from nothing');
eq(Q.pickQuote([quote],sel,new Set(),()=>0).quote.id,'t1','pick one');
/* ---- when to use a quote ---- */
eq(Q.shouldUseQuote({allow:true,only:true},true),true,'only uses quote');
eq(Q.shouldUseQuote({allow:true,only:true},false),false,'only without eligible');
eq(Q.shouldUseQuote({allow:false,only:false},true),false,'off');
eq(Q.shouldUseQuote({allow:true,only:false},true,()=>0.1),true,'allow low roll');
eq(Q.shouldUseQuote({allow:true,only:false},true,()=>0.9),false,'allow high roll');
eq([Q.QUOTE_RATE,Q.QUOTE_XP_MULT],[0.25,1.25],'constants');
if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('quotes logic ok');
