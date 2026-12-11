/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Tests for the parse-to-topic mapping. Run from the verba folder: node tools/quotes/test_map.js
   Each sentence is a hand-checked parse (word, lemma, part of speech, features, head, relation), shaped like Stanza's Latin output. */
const {tagFor}=require('./map.js');
const TOPICS=new Set(require('../../site/engine.js').TOPICS.map(t=>t.id));
let fails=0;const F=m=>{fails++;console.log('FAIL',m)};
const S=(id,rows)=>`# sent_id = ${id}\n`+rows.map((r,i)=>[i+1,r[0],r[1],r[2],'_',r[3]||'_',r[4],r[5],'_','_'].join('\t')).join('\n')+'\n\n';
const N='Case=Nom|Gender=Masc|Number=Sing|InflClass=IndEurO',NA='Case=Nom|Gender=Fem|Number=Sing|InflClass=IndEurA';
const fin=(t,c,extra='')=>`Mood=Ind|Number=Sing|Person=3|Tense=${t}|VerbForm=Fin|Voice=Act|InflClass=${c}${extra}`;
const cases=[
 ['passive + agent',S('a',[['Puella','puella','NOUN',NA,4,'nsubj:pass'],['a','ab','ADP',null,3,'case'],['puero','puer','NOUN','Case=Abl|Gender=Masc|Number=Sing|InflClass=IndEurO',4,'obl:agent'],['laudatur','laudo','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Pass|InflClass=LatA',0,'root'],['.','.','PUNCT',null,4,'punct']]),'agent,d1,d2,nom,ppas'],
 ['imperfect',S('b',[['Puella','puella','NOUN',NA,2,'nsubj'],['cantabat','canto','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act|InflClass=LatA',0,'root']]),'d1,impf,nom'],
 ['future',S('c',[['Puer','puer','NOUN',N,2,'nsubj'],['ridebit','rideo','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Fut|VerbForm=Fin|Voice=Act|InflClass=LatE',0,'root']]),'d2,fut,nom'],
 ['indirect statement with esse',S('d',[['Puer','puer','NOUN',N,2,'nsubj'],['dicit','dico','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatX',0,'root'],['puellam','puella','NOUN','Case=Acc|Gender=Fem|Number=Sing|InflClass=IndEurA',5,'nsubj'],['esse','sum','AUX','Aspect=Imp|VerbForm=Inf',5,'cop'],['bonam','bonus','ADJ','Case=Acc|Gender=Fem|Number=Sing|InflClass=IndEurA',2,'ccomp']]),'acc,adj12,d1,d2,indesse,nom,pa3'],
 ['partitive genitive',S('e',[['Pars','pars','NOUN','Case=Nom|Gender=Fem|Number=Sing|InflClass=IndEurI',3,'nsubj'],['militum','miles','NOUN','Case=Gen|Gender=Masc|Number=Plur|InflClass=IndEurI',1,'nmod'],['venit','venio','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatI',0,'root']]),'d3,genpart,nom,pa4'],
 ['ablative absolute',S('f',[['Urbe','urbs','NOUN','Case=Abl|Gender=Fem|Number=Sing|InflClass=IndEurI',2,'nsubj:pass'],['capta','capio','VERB','Aspect=Perf|Case=Nom|Gender=Fem|Number=Sing|VerbForm=Part|Voice=Pass',5,'advcl:abs'],['milites','miles','NOUN','Case=Nom|Gender=Masc|Number=Plur|InflClass=IndEurI',5,'nsubj'],['discesserunt','discedo','VERB','Aspect=Perf|Mood=Ind|Number=Plur|Person=3|Tense=Past|VerbForm=Fin|Voice=Act|InflClass=LatX',0,'root']]),'abs,d3,nom,perf'],
 ['cum + imperfect subjunctive',S('g',[['Cum','cum','SCONJ',null,2,'mark'],['veniret','venio','VERB','Aspect=Imp|Mood=Sub|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act|InflClass=LatI',4,'advcl'],['puella','puella','NOUN',NA,4,'nsubj'],['cantabat','canto','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act|InflClass=LatA',0,'root']]),'cumcl,d1,impf,nom,sjimpf'],
 ['complementary infinitive',S('h',[['Puer','puer','NOUN',N,3,'nsubj'],['venire','venio','VERB','Aspect=Imp|VerbForm=Inf|Voice=Act',3,'xcomp'],['potest','possum','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatAnom',0,'root']]),'d2,inf,nom,sum'],
 ['place from which',S('i',[['Ex','ex','ADP',null,2,'case'],['urbe','urbs','NOUN','Case=Abl|Gender=Fem|Number=Sing|InflClass=IndEurI',3,'obl'],['venit','venio','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatI',0,'root']]),'d3,pa4,placeFrom'],
 ['open condition, present',S('j',[['Si','si','SCONJ',null,2,'mark'],['venis','venio','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatI',4,'advcl'],['gaudeo','gaudeo','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatE',0,'root']]),'pa2,pa4,pcond'],
];
for(const [name,conllu,want] of cases){
  const r=tagFor(conllu)[0];
  if(!r){F(name+': no sentence returned');continue}
  const got=[...r.tags].sort().join(',');
  if(got!==want)F(`${name}: tags ${got} wanted ${want}`);
  if(r.confidence<0.9)F(`${name}: confidence ${r.confidence} too low`);
  r.tags.forEach(t=>{if(!TOPICS.has(t))F(`${name}: ${t} is not a Verba topic id`)});
}
/* constructions it cannot map get confidence 0 */
const un=tagFor(S('k',[['Ut','ut','SCONJ',null,2,'mark'],['veniat','venio','VERB','Aspect=Imp|Mood=Sub|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatI',4,'advcl'],['puer','puer','NOUN',N,4,'nsubj'],['cantat','canto','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatA',0,'root']]))[0];
if(un.confidence!==0)F('ut + subjunctive should be unmappable, got '+un.confidence);
/* a bare ablative could be means, cause, respect...: not guessed */
const ab=tagFor(S('l',[['Gladio','gladius','NOUN','Case=Abl|Gender=Masc|Number=Sing|InflClass=IndEurO',2,'obl'],['pugnat','pugno','VERB','Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act|InflClass=LatA',0,'root']]))[0];
if(ab.confidence>=0.9||ab.tags.includes('means'))F('bare ablative must not be guessed: '+JSON.stringify(ab));
/* several sentences in one file */
if(tagFor(cases[0][1]+cases[1][1]).length!==2)F('two sentences expected');
if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('map ok');
