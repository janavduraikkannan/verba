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
/* ---- the question ---- */
const cq={...quote,work:'Dē Bellō Gallicō',ref:'1.1.1',gloss:[['partēs','parts']]};
const p1=Q.quoteQuestion({quote:cq,segments:[cq.segments[0]]});
eq(p1.display,'Gallia est omnis dīvīsa …','trailing omission mark');
eq([p1.en,p1.enShown],['Gaul is all divided','Gaul is all divided …'],'english clean for grading, marked for display');
eq(p1.cite,'Caesar, Dē Bellō Gallicō 1.1.1','cite');
eq([p1.quote,p1.end,p1.alts,p1.enAlt],[true,'',[],[]],'flags');
eq(p1.tokens.length,4,'one token per Latin word');
const p2=Q.quoteQuestion({quote:cq,segments:cq.segments});
eq(p2.display,'Gallia est omnis dīvīsa in partēs trēs','no omission');
eq(p2.tokens.filter(t=>t.vocab).map(t=>t.vocab),['partēs : parts'],'gloss on matching token only');
const mid={...quote,segments:[{la:'a',en:'A',tags:['nom']},{la:'b',en:'B',tags:['means'],omit:true},{la:'c',en:'C',tags:['nom']}]};
const p3=Q.quoteQuestion({quote:mid,segments:[mid.segments[0],mid.segments[2]]});
eq([p3.display,p3.en,p3.enShown],['a … c','A C','A … C'],'middle omission has single spaces');
const lead={...quote,segments:[{la:'a',en:'A',tags:['means'],omit:true},{la:'c',en:'C',tags:['nom']}]};
eq(Q.quoteQuestion({quote:lead,segments:[lead.segments[1]]}).display,'… c','leading omission');
eq(Q.quoteQuestion({quote:cq,segments:cq.segments}).topic.level,'I','level from topics');
eq(Q.quoteQuestion({quote:{...cq,segments:[{la:'x',en:'x',tags:['sjpres']}]},segments:[{la:'x',en:'x',tags:['sjpres']}]}).topic.level,'III','harder topic raises level');
/* ---- grading and state (Task 3) ---- */
global.store={get:(k,d)=>d,set(){}};
eq(Q.quoteState(),{allow:false,only:false},'state defaults off');
const G=require('../site/engine.js');
for(const typed of['Gaul is all divided','  gaul   is all divided ','Gaul is all divided.'])
  if(!G.gradeEnglish(p1,typed).ok)F('typed answer refused: '+JSON.stringify(typed));
if(G.gradeEnglish(p1,'Gaul is all united').ok)F('wrong answer accepted');
if(p1.choice||p1.form)F('quote must not be a choice/form question');
/* ---- verified first (Task 7) ---- */
const ver={...quote,id:'v',verified:true},unv={...quote,id:'u',verified:false};
for(const r of[0,0.5,0.99])eq(Q.pickQuote([unv,ver,unv],new Set(['nom']),new Set(),()=>r).quote.id,'v','verified quote preferred (rand '+r+')');
eq(Q.pickQuote([unv],new Set(['nom']),new Set(),()=>0).quote.id,'u','unverified used when nothing verified');
if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('quotes logic ok');
