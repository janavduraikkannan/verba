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
/* ---- hope + present infinitive: "will" is implied, and the two settings gate not-literal answers ---- */
{let f2=0;const F2=m=>{f2++;console.log('FAIL',m)};let n=0;
 for(let i=0;i<6000&&n<20;i++){const q3=G.makeQuestion(new Set(['indst','fut']),false);if(!q3||!q3.enImpl)continue;n++;
  G.setAccept({implied:true});
  const lit=G.gradeEnglish(q3,q3.en);if(!lit.ok||lit.implied)F2('literal answer changed: '+q3.en);
  const on=G.gradeEnglish(q3,q3.enImpl[0]);if(!on.ok||!on.implied||on.implied.kind!=='tense')F2('will not accepted as implied: '+q3.enImpl[0]);
  G.setAccept({implied:false});
  const off=G.gradeEnglish(q3,q3.enImpl[0]);if(off.ok||!off.impliedOff)F2('implied-off still counted: '+q3.enImpl[0]);
  const lit2=G.gradeEnglish(q3,q3.en);if(!lit2.ok)F2('literal refused when implied off: '+q3.en);
  const wrong=G.gradeEnglish(q3,q3.en.replace(/ that /,' that yesterday '));if(wrong.ok)F2('nonsense accepted: '+q3.en);}
 G.setAccept({implied:false});const qp={en:'Show the money from anger!',alts:[]};if(G.gradeEnglish(qp,'Show your money from anger!').ok)F2('possessive counted while implied is off');
 G.setAccept({implied:true});if(!G.gradeEnglish(qp,'Show your money from anger!').ok)F2('possessive refused while implied is on');
 console.log('hope/implied checked on',n,'sentences;',f2?f2+' failure(s)':'ok');if(f2)process.exitCode=1}
console.log(fails?fails+' failure(s)':'all passed');process.exit(fails||process.exitCode?1:0);
