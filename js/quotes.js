/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* ---------- Quotes mode: real Latin quotations, shown only when the selected topics cover them ----------
   Inert unless SITE.quotes is true (site/config.js). The data is in quotes/ and has its own license (quotes/LICENSE).
   The pure logic here is tested by tools/test_quotes.js; the page wiring is at the bottom. */
const QUOTE_BASE=['nom','acc','d12']; // always counted as selected
const QUOTE_RATE=0.25; // chance a question is a quote when Allow is on and Only is off
const QUOTE_XP_MULT=1.25;
/* Only turns Allow on; turning Allow off turns both off */
function applyToggle(state,key,value){
  const s={allow:!!state.allow,only:!!state.only};
  if(key==='only'){s.only=!!value;if(value)s.allow=true}
  else{s.allow=!!value;if(!value)s.only=false}
  return s;
}
/* The pieces of a quote that may be shown with these allowed topics, or null when the quote doesn't fit.
   A piece marked omit is dropped when any of its topics is not allowed; any other piece outside them rules the quote out. */
function shownSegments(quote,allowed){
  const out=[];
  for(const s of quote.segments){
    const ok=s.tags.every(t=>allowed.has(t));
    if(ok){out.push(s);continue}
    if(!s.omit)return null;
  }
  return out.some(s=>!s.omit)?out:null;
}
function eligibleQuotes(quotes,selected,focus){
  const allowed=new Set([...QUOTE_BASE,...selected]),out=[];
  for(const quote of quotes){
    const segments=shownSegments(quote,allowed);
    if(!segments)continue;
    if(!segments.some(s=>s.tags.some(t=>selected.has(t))))continue;
    out.push({quote,segments});
  }
  if(focus&&focus.size){const f=out.filter(p=>p.segments.some(s=>s.tags.some(t=>focus.has(t))));if(f.length)return f}
  return out;
}
function pickQuote(quotes,selected,focus,rand=Math.random){
  const all=eligibleQuotes(quotes,selected,focus);
  return all.length?all[Math.floor(rand()*all.length)]:null;
}
function shouldUseQuote(state,haveEligible,rand=Math.random){
  if(!haveEligible||!state.allow)return false;
  return state.only?true:rand()<QUOTE_RATE;
}
if(typeof module!=='undefined')module.exports={QUOTE_BASE,QUOTE_RATE,QUOTE_XP_MULT,applyToggle,shownSegments,eligibleQuotes,pickQuote,shouldUseQuote};
