/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Smoke test for the later Lesson 10 topics: ablative of respect, nisi, the historical present, and the idioms iter facere / in animō habēre.
   Run from the verba folder: node tools/test_lesson10_extra.js
   Generates many sentences for each topic and checks each grades correctly with its own model answer. */
const G=require('../site/engine.js');
let fails=0;const F=m=>{if(fails++<40)console.log('FAIL',m)};
const IDS=['resp','nisi','histpres','idiom'],lat=q=>G.latinOf(q.tokens,{ne:q.ne}).replace(/[.!?,]/g,'');
for(const limit of [false,true])for(const er of [false,true]){
  G.setLimit(limit);G.setEr(er);
  for(const id of IDS){
    const t=G.TOPICS.find(x=>x.id===id);if(!t||t.level!=='I'){F('missing Latin I topic '+id);continue}
    const seen=new Set();
    for(let i=0;i<500;i++){
      let q;try{q=G.makeQuestion(new Set([id]),false)}catch(e){F(`${id} threw ${e.stack}`);break}
      const la=lat(q);seen.add(la);
      if(/undefined|NaN|\[object/.test(la+q.en))F(`${id} bad text: ${la} | ${q.en}`);
      if(!q.tokens.some(x=>x.blank&&x.cids&&x.cids.includes(id)))F(`${id} has no blank for its own topic: ${la}`);
      if(!G.gradeLatin(q,la).ok)F(`${id} Latin refused: ${la}`);
      const ns=la.replace(/[̄]/g,'');if(G.gradeLatin(q,ns).ok===false)F(`${id} Latin without macrons refused: ${la}`);
      if(!G.gradeEnglish(q,q.en).ok)F(`${id} English refused: ${q.en}`);
      if(G.gradeEnglish(q,'a totally wrong answer').ok)F(`${id} wrong English accepted`);
      if(G.gradeLatin(q,'xyz abc').ok)F(`${id} wrong Latin accepted`);
      if(id==='resp'){if(!q.tokens.some(x=>(x.cids||[])[0]==='resp'&&/ablative singular/.test(x.concept)))F('resp: no ablative '+la);if(!/ in (courage|number|boldness|wisdom)$/.test(q.en))F('resp English: '+q.en);
        if(limit&&/virtūt/.test(la))F('resp used a 3rd declension noun with the limit on: '+la);
        if(!G.gradeEnglish(q,q.en.replace(/ in (\w+)$/,' with respect to $1')).ok)F('resp: "with respect to" refused: '+q.en)}
      if(id==='nisi'){if(!/\bnisi\b/.test(la))F('nisi missing: '+la);
        if(/except in/.test(q.en)){if(!G.gradeEnglish(q,q.en.replace('except in','unless in')).ok)F('nisi: "unless in" refused: '+q.en);if(!/ nōn pos|nōn pot/.test(la))F('nisi except without posse: '+la)}
        else{if(!/^Unless /.test(q.en))F('nisi English: '+q.en);if(!G.gradeEnglish(q,q.en.replace(/^Unless (\S+(?: \(pl\.\))?|the \w+(?: \w+)?) (\w+)/,(m,a,b)=>`If ${a} ${/ies$|[^s]s$|es$/.test(b)?'does':'do'} not ${b.replace(/ies$/,'y').replace(/(sh|ch|x|ss)es$/,'$1').replace(/([^s])s$/,'$1')}`)).ok&&/^Unless (I|you|we) /.test(q.en))F('nisi: "if ... not" refused: '+q.en)}}
      if(id==='histpres'){
        if(!q.tokens.some(x=>(x.cids||[]).includes('histpres')))F('histpres: no tagged verb');
        /* a present answer and a past answer must both be accepted */
        const alts=(q.alts||[]).find(g=>g.length===4&&/^is \S+ing/.test(g[1])&&q.en.includes(g[0]));
        if(!alts||alts.length<3)F('histpres: no present/past alternatives: '+q.en);
        else{for(const a of alts)if(!G.gradeEnglish(q,q.en.replace(alts[0],a)).ok)F(`histpres: "${a}" refused in ${q.en}`);
          if(alts[2]===alts[0]||!/^was /.test(alts[3]))F('histpres: no past form among '+alts.join('|'))}}
      if(id==='idiom'){if(!/in animō habe|iter facere|iter fac/.test(la)&&!/ in animō hab/.test(la))F('idiom shape: '+la);
        if(/iter facere/.test(la)&&!/\b(intend|plan|in mind)/.test(q.en))F('idiom English: '+q.en);
        if(/ intend/.test(q.en)){for(const alt of [q.en.replace(/intends? to/,m=>/s /.test(m)?'plans to':'plan to')])if(!G.gradeEnglish(q,alt).ok)F('idiom: "plan to" refused: '+alt)}}
    }
    if(!limit&&!er)console.log(id,seen.size,'different sentences');
  }
}
/* the examples from the class notes grade exactly as written */
const mk=(tokens,en)=>({tokens:tokens.map(la=>({la})),en,alts:[]});
if(!G.gradeLatin(mk(['Helvētiī','reliquōs','Gallōs','virtūte','praecēdunt'],'x'),'Helvetii reliquos Gallos virtute praecedunt').ok)F('class example 1');
G.setLimit(false);G.setEr(false);
console.log(fails?fails+' failures':'ok');process.exit(fails?1:0);
