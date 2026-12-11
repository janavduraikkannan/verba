/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Maps a Universal Dependencies parse (CoNLL-U, from parse.py) to Verba topic ids.
   tagFor(conllu) -> [{id, tags, confidence, tokens}] one per sentence:
     tags        the topic ids the sentence uses
     confidence  0..1, the share of content words the rules could fully explain; 0 when the sentence has a construction
                 the rules deliberately leave alone (ut/ne clauses, gerunds, odd infinitives ...)
     tokens      [{form, tags}] per word, so a later step can tag a piece of the sentence
   Where a word could belong to several topics (a bare ablative: means, cause, respect ...) nothing is guessed: it counts as unexplained. */
const CONTENT=new Set(['NOUN','PROPN','VERB','AUX','ADJ','ADV','PRON','DET','NUM']);
const PARTITIVE=new Set(['pars','nihil','satis','plus','multum','paulum','quisque','nemo','nullus','quantum','tantum','aliquid']);
const CONJ={LatA:'pa1',LatE:'pa2',LatX:'pa3',LatI:'pa4',LatI2:'pa3i'};
const DECL={IndEurA:'d1',IndEurO:'d2',IndEurI:'d3',IndEurC:'d3',IndEurX:'d3',IndEurU:'d45',IndEurE:'d45'};
const feats=s=>{const o={};if(s&&s!=='_')s.split('|').forEach(p=>{const i=p.indexOf('=');if(i>0)o[p.slice(0,i).replace(/\[.*\]/,'')]=p.slice(i+1)});return o};
function parse(conllu){
  const out=[];let cur=null;
  for(const line of conllu.split(/\r?\n/)){
    if(!line.trim()){if(cur&&cur.toks.length)out.push(cur);cur=null;continue}
    if(line[0]==='#'){const m=/^# sent_id = (.*)$/.exec(line);if(!cur)cur={id:'',toks:[]};if(m)cur.id=m[1];continue}
    const c=line.split('\t');if(c.length<8||!/^\d+$/.test(c[0]))continue;
    if(!cur)cur={id:'',toks:[]};
    cur.toks.push({i:+c[0],form:c[1],lemma:c[2],upos:c[3],f:feats(c[5]),head:+c[6],rel:c[7]});
  }
  if(cur&&cur.toks.length)out.push(cur);
  return out;
}
function tagSentence(s){
  const T=s.toks,by=i=>T.find(t=>t.i===i),kids=t=>T.filter(k=>k.head===t.i);
  const res=T.map(t=>({form:t.form,tags:new Set(),ok:true}));let block=false;
  T.forEach((t,ix)=>{
    const r=res[ix],add=x=>r.tags.add(x),f=t.f,k=kids(t),head=by(t.head);
    const prep=k.find(x=>x.rel==='case'&&x.upos==='ADP');
    const mark=k.find(x=>x.rel==='mark');
    if(t.upos==='CCONJ'){if(t.lemma==='et'||t.lemma==='que'||/^-?que$/.test(t.form))add('conj');return}
    if(t.upos==='SCONJ'){if(t.lemma==='nisi')add('nisi');return}
    if(!CONTENT.has(t.upos))return;
    /* ---- verbs ---- */
    if(t.upos==='VERB'||t.upos==='AUX'){
      const vf=f.VerbForm,voice=f.Voice,tense=f.Tense,asp=f.Aspect,mood=f.Mood;
      if(vf==='Fin'){
        if(mood==='Imp'){add(t.lemma==='nolo'?'neg':'imp');return}
        if(mood==='Sub'){
          const m=mark&&mark.lemma;
          if(m==='cum')add('cumcl');
          else if(!m&&t.rel==='root')add('hort');
          else{block=true;r.ok=false}
          if(tense==='Pres')add('sjpres');else if(tense==='Past'&&asp==='Imp')add('sjimpf');else add('sjperf');
          if(m==='si'||m==='nisi')add('cond');
          return}
        if(mark&&(mark.lemma==='si'||mark.lemma==='nisi')){if(tense==='Pres')add('pcond');else if(tense==='Fut')add('fcond');else r.ok=false}
        if(t.lemma==='sum'){add('esse');return}
        if(t.lemma==='possum'){add('sum');return}
        if(voice==='Pass'){
          if(asp==='Perf'||tense==='Pqp')add('perfpas');
          else if(tense==='Pres')add('ppas');else if(tense==='Fut')add('fpas');else if(tense==='Past')add('ipas');else r.ok=false;
          return}
        if(tense==='Pqp'||(tense==='Fut'&&asp==='Perf')){add('plup');return}
        if(tense==='Past'&&asp==='Perf'){add('perf');return}
        if(tense==='Fut'){add('fut');return}
        if(tense==='Past'&&asp==='Imp'){add('impf');return}
        if(tense==='Pres'){const c=CONJ[f.InflClass];if(c)add(c);else r.ok=false;return}
        r.ok=false;return}
      if(vf==='Inf'){
        const h=t.rel==='cop'&&head?head:t,hr=h.rel,subjAcc=T.some(x=>x.head===h.i&&/^nsubj/.test(x.rel)&&x.f.Case==='Acc');
        if(hr==='xcomp'){add('inf');if(voice==='Pass')add('pinf');return}
        if(hr==='ccomp'&&subjAcc){
          add(t.lemma==='sum'?'indesse':'indst');
          if(asp==='Perf')add('indst2');if(tense==='Fut')add('indst3');return}
        block=true;r.ok=false;return}
      if(vf==='Part'){
        if(t.rel==='advcl:abs'){add('abs');return}
        if(t.rel==='advcl'||t.rel==='amod'||t.rel==='acl'||t.rel==='xcomp'){add('ppart');return}
        r.ok=false;return}
      /* gerunds, gerundives, supines: left alone */
      block=true;r.ok=false;return}
    /* ---- nouns, pronouns, adjectives, adverbs ---- */
    if(t.upos==='ADV'){add('adv');if(f.Degree==='Cmp')add('comp');if(f.Degree==='Sup')add('sup');return}
    if(t.upos==='NUM')return;
    const cs=f.Case,P=prep&&prep.lemma;
    if(f.Degree==='Cmp')add('comp');if(f.Degree==='Sup')add('sup');
    if(t.upos==='ADJ'||t.upos==='DET'){
      const d=DECL[f.InflClass];
      if(f.Poss==='Yes'){add('poss');return}
      if(t.upos==='DET'&&f.PronType==='Dem'){if(t.lemma==='hic'||t.lemma==='ille')add('demo');else r.ok=false;return}
      if(f.PronType==='Rel'){add('rel');return}
      if(f.PronType==='Int'){add('ques');return}
      if(d==='d3')add('adj3');else if(d==='d1'||d==='d2')add('adj12');
      else if(t.upos==='ADJ'&&!d)r.ok=false;
      if(t.upos==='ADJ'&&cs!=='Nom'&&cs!=='Acc'&&cs!=='Voc'&&cs!=='Gen'&&cs!=='Dat'&&cs!=='Abl')r.ok=false;
      if(t.upos==='DET'&&d===undefined)return;
      return}
    if(t.upos==='PRON'){
      if(f.PronType==='Rel'){add('rel');return}
      if(f.PronType==='Int'){add('ques');return}
      if(f.PronType==='Dem'){if(t.lemma==='hic'||t.lemma==='ille')add('demo');else r.ok=false;return}
      if(f.PronType==='Prs')add('pron');else r.ok=false;
    }
    if(t.upos==='NOUN'||t.upos==='PROPN'){const d=DECL[f.InflClass];if(d)add(d)}
    switch(cs){
      case'Nom':add('nom');break;
      case'Voc':add('voc');break;
      case'Acc':
        if(P==='ad'||P==='in')add('placeTo');else add('acc');break;
      case'Abl':
        if(/^nsubj/.test(t.rel)&&head&&head.rel==='advcl:abs'){add('abs');break}
        if(t.rel==='obl:agent'||(P&&(P==='a'||P==='ab')&&head&&head.f.Voice==='Pass')){add('agent');break}
        if(P==='a'||P==='ab'||P==='ex'||P==='e'||P==='de')add('placeFrom');
        else if(P==='in'||P==='sub')add('placeWhere');
        else r.ok=false;
        break;
      case'Gen':
        if(t.rel==='nmod'&&head&&(PARTITIVE.has(head.lemma)||head.upos==='NUM'))add('genpart');
        else if(t.rel==='nmod')add('gen');else r.ok=false;
        break;
      case'Dat':
        if(t.rel==='iobj')add('dat');
        else if(head&&head.lemma==='sum')add('datposs');
        else r.ok=false;
        break;
      default:if(t.upos!=='PRON')r.ok=false;
    }
    if(t.rel==='appos')add('appos');
  });
  const content=T.map((t,i)=>CONTENT.has(t.upos)?i:-1).filter(i=>i>=0);
  const good=content.filter(i=>res[i].ok).length;
  const tags=[...new Set(res.flatMap(r=>[...r.tags]))];
  return{id:s.id,tags,confidence:block||!content.length?0:good/content.length,tokens:res.map(r=>({form:r.form,tags:[...r.tags]}))};
}
const tagFor=conllu=>parse(conllu).map(tagSentence);
module.exports={tagFor,parse};
