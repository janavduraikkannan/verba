/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Tests for implied possessives. Run from the verba folder: node tools/test_implied.js
   An English answer that adds your/his/her/... the Latin leaves unsaid stays correct and is flagged as implied;
   sentences that teach possessives are never flagged. */
const G=require('../site/engine.js');G.setEr(true);
let fails=0;const F=m=>{fails++;console.log('FAIL',m)};
const q={en:'Show the money from anger (to more than one person)!',alts:[]};
let w=G.addedPoss(q,'Show your (pl.) money from anger!');if(w.join()!=='your')F('your not flagged: '+w);
if(G.addedPoss(q,'Show the money from anger!').length)F('plain answer flagged');
if(G.addedPoss({en:'He loves his brother',alts:[]},'He loves his brother').length)F('model possessive flagged');
if(G.addedPoss({en:'The girl has her book',alts:[],posNeed:['her','suus']},'The girl has her book').length)F('possessive topic flagged');
if(G.addedPoss({en:'The boys love him',alts:[['him','her']]},'The boys love her').length)F('alt word flagged');
let seen=0,flagged=0;
for(const id of ['imp','gen','esse','d3']){for(let i=0;i<200;i++){const q2=G.makeQuestion(new Set([id]),false);
  const r=G.gradeEnglish(q2,q2.en);if(!r.ok)F('model answer refused: '+q2.en);if(r.implied)F('model answer flagged implied: '+q2.en);
  if(/\b(show|bring|give|see|hear|call|love)\b/i.test(q2.en)&&!q2.posNeed){seen++;const r2=G.gradeEnglish(q2,q2.en.replace(/^(\w+)/,'$1 your'));if(r2.ok&&r2.implied)flagged++;}}}
console.log('checked',seen,'sentences with "your" added;',flagged,'flagged implied');
/* ---- hope + present infinitive: "will" is implied and accepted ---- */
{let f2=0;const F2=m=>{f2++;console.log('FAIL',m)};let n=0;
 for(let i=0;i<6000&&n<20;i++){const q3=G.makeQuestion(new Set(['indst','fut']),false);if(!q3||!q3.enImpl)continue;n++;
  const lit=G.gradeEnglish(q3,q3.en);if(!lit.ok||lit.implied)F2('literal answer changed: '+q3.en);
  const im=G.gradeEnglish(q3,q3.enImpl[0]);if(!im.ok||!im.implied||im.implied.kind!=='tense')F2('will not accepted as implied: '+q3.enImpl[0]);
  const wrong=G.gradeEnglish(q3,q3.en.replace(/ that /,' that yesterday '));if(wrong.ok)F2('nonsense accepted: '+q3.en);}
 console.log('hope/implied checked on',n,'sentences;',f2?f2+' failure(s)':'ok');if(f2)process.exitCode=1}
/* ---- a stray -s after an explicit pronoun is a slip, but real differences are not ---- */
{let f3=0;const F3=m=>{f3++;console.log('FAIL',m)};const qs={en:'They see that the farmers are beautiful',alts:[]};
 const r1=G.gradeEnglish(qs,'They sees that the farmers are beautiful.');if(!r1.ok||!r1.implied||r1.implied.kind!=='typo')F3('They sees not accepted as a slip');
 if(G.gradeEnglish(qs,'They see that the farmers is beautiful.').ok)F3('farmers is accepted');
 if(G.gradeEnglish({en:'The girl sees the farmers',alts:[]},'The girl see the farmers').ok)F3('noun subject slip accepted without a pronoun');
 if(G.gradeEnglish({en:'He sees the farmers',alts:[]},'He see the farmers').ok)F3('he see accepted');
 if(G.gradeEnglish({en:'They see the farmers',alts:[]},'They saw the farmers').ok)F3('tense change accepted');
 if(!G.gradeEnglish(qs,'They see that the farmers are beautiful.').ok||G.gradeEnglish(qs,'They see that the farmers are beautiful.').implied)F3('literal answer changed');
 console.log('agreement slips:',f3?f3+' failure(s)':'ok');if(f3)process.exitCode=1}
/* ---- -ae genitive read as a dative after a verb of giving, and a one-letter slip inside a word ---- */
{let f4=0;const F4=m=>{f4++;console.log('FAIL',m)};
 const qd={en:'They were thinking that the boys of the daughter were giving back the wagons',enAlt:['They were thinking that the boys were giving back the wagons to the daughter'],alts:[]};
 let r=G.gradeEnglish(qd,'They were thinking that the boys were giving back the wagons to the daughter');if(!r.ok||r.implied)F4('dative reading not a plain correct');
 r=G.gradeEnglish(qd,'They were thinking that the bots were giving back the wagons to the daughter');if(!r.ok||!r.implied||r.implied.kind!=='typo')F4('bots + dative not accepted as a slip');
 r=G.gradeEnglish(qd,'They were thinking that the boys of the daughetr were giving back the wagons');if(!r.ok||!r.implied||r.implied.kind!=='typo')F4('transposed letters not a slip');
 if(G.gradeEnglish(qd,'They were thinking that the bosy of the daughter were giving back the wagons').ok)F4('swapped ending letters accepted');
 if(G.gradeEnglish(qd,'They were thinking that the toys were giving back the wagons to the daughter').ok)F4('first-letter change accepted');
 if(G.gradeEnglish(qd,'They were thinking that the boy were giving back the wagons to the daughter').ok)F4('number change accepted');
 if(G.gradeEnglish(qd,'They were thinking that the boys were giving back the wagons to the mother').ok)F4('wrong noun accepted');
 if(G.gradeEnglish({en:'He loved the farmer',alts:[]},'He loved the farmed').ok)F4('ending change accepted as a slip');
 let n=0;for(let i=0;i<6000&&n<25;i++){let q5;try{q5=G.makeBuilt(new Set(['is']),new Set(['genposs']),2,null)}catch(e){continue}
  const d=(q5.enAlt||[]).find(e=>/ to (the|a) \w+$/.test(e));if(!d)continue;n++;const g=G.gradeEnglish(q5,d);if(!g.ok||g.implied)F4('generated dative reading refused: '+d)}
 if(!n)F4('no generated dative readings found');
 console.log('dative/slip:',f4?f4+' failure(s)':'ok ('+n+' generated)');if(f4)process.exitCode=1}
console.log(fails?fails+' failure(s)':'all passed');process.exit(fails||process.exitCode?1:0);
