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
  const all=eligibleQuotes(quotes,selected,focus),good=all.filter(p=>p.quote.verified!==false),pool=good.length?good:all;
  return pool.length?pool[Math.floor(rand()*pool.length)]:null;
}
function shouldUseQuote(state,haveEligible,rand=Math.random){
  if(!haveEligible||!state.allow)return false;
  return state.only?true:rand()<QUOTE_RATE;
}
/* A pick as the drill's question (Latin to English). "…" stands for each omitted run of pieces. */
const quoteFold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z]/g,'').toLowerCase();
function quoteLevel(tags){
  let T=[];try{T=typeof TOPICS!=='undefined'?TOPICS:require('../site/engine.js').TOPICS}catch(e){}
  const order=['I','II','III','AP'];let lv=0;
  tags.forEach(id=>{const t=T.find(x=>x.id===id);if(t&&order.indexOf(t.level)>lv)lv=order.indexOf(t.level)});
  return order[lv];
}
function quoteQuestion({quote,segments}){
  const shown=new Set(segments),la=[],en=[];let cut=false;
  quote.segments.forEach(s=>{
    if(shown.has(s)){la.push(s.la);en.push(s.en);cut=false}
    else if(!cut){la.push('…');en.push('…');cut=true}
  });
  const enClean=en.filter(w=>w!=='…').join(' ');
  const gloss=new Map((quote.gloss||[]).map(([l,e])=>[quoteFold(l),l+' : '+e]));
  const display=la.join(' ');
  const tokens=display.split(/\s+/).filter(w=>w&&w!=='…').map(w=>{const t={la:w,post:''},g=gloss.get(quoteFold(w));if(g)t.vocab=g;return t});
  return{quote:true,display,en:enClean,enShown:en.join(' '),enAlt:[],alts:[],end:'',tokens,
    cite:quote.author+', '+quote.work+' '+quote.ref,
    topic:{id:'quote',name:'Quote: '+quote.author+' '+quote.ref,level:quoteLevel(segments.flatMap(s=>s.tags))}};
}
/* ---------- page wiring (browser only) ---------- */
/* saved per language, so the choice follows the account */
const quoteState=()=>{const only=!!store.get('quotesOnly',false);return{allow:only||!!store.get('quotesAllow',false),only}};
if(typeof document!=='undefined'){
  let QUOTES=[],quotesState='idle'; // idle, loading, ready
  const quoteOn=()=>typeof SITE!=='undefined'&&SITE.quotes===true;
  /* quotes/index.json lists the data files; they are fetched once, when Allow is first needed */
  function loadQuotes(){
    if(quotesState!=='idle')return;quotesState='loading';
    fetch('quotes/index.json').then(r=>r.json()).then(ix=>Promise.all(ix.files.map(f=>fetch('quotes/'+f).then(r=>r.json()))))
      .then(all=>{QUOTES=all.flat()}).catch(()=>{QUOTES=[]}).finally(()=>{quotesState='ready';if(typeof sync==='function')sync()});
  }
  /* quotes appear only in Latin to English on the Topics tab */
  function quoteRun(){if(!quoteOn()||tab!=='topics'||modeSel()!=='l2e'||!quoteState().allow)return false;loadQuotes();return true}
  function nextQuote(){
    if(!quoteRun())return null;
    const pick=pickQuote(QUOTES,selected,tFocus);
    return shouldUseQuote(quoteState(),!!pick)?quoteQuestion(pick):null;
  }
  /* '' when practice may start; otherwise why it can't (only when Only Quotes is on) */
  function quoteBlock(){
    if(!quoteRun()||!quoteState().only)return'';
    if(quotesState!=='ready')return'Loading quotes…';
    return pickQuote(QUOTES,selected,tFocus)?'':'No quotes match these topics yet';
  }
  document.addEventListener('change',e=>{if(e.target&&e.target.name==='mode'&&typeof sync==='function')sync()});
  /* the three-line button on the mode squircle and its menu (two switches) */
  function initQuoteMenu(){
    const sq=document.querySelector('.modesq');if(!sq||document.getElementById('qmenubtn'))return;
    const wrap=document.createElement('span');wrap.className='qbtnw';
    wrap.innerHTML='<button type="button" class="qmenubtn" id="qmenubtn" aria-haspopup="true" aria-expanded="false" aria-controls="qmenu" aria-label="Quotes options" title="Quotes options"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg></button>';
    sq.appendChild(wrap);
    const menu=document.createElement('div');menu.id='qmenu';menu.className='qmenu';menu.setAttribute('role','menu');menu.hidden=true;
    menu.innerHTML=[['qAllow','Allow Quotes'],['qOnly','Only Quotes']].map(([id,t])=>`<button type="button" role="menuitemcheckbox" id="${id}" aria-checked="false"><span class="qsw" aria-hidden="true"></span>${t}</button>`).join('');
    document.body.appendChild(menu);
    const btn=document.getElementById('qmenubtn');
    const paint=()=>{const st=quoteState();document.getElementById('qAllow').setAttribute('aria-checked',st.allow);document.getElementById('qOnly').setAttribute('aria-checked',st.only)};
    const close=(refocus)=>{if(menu.hidden)return;menu.hidden=true;btn.setAttribute('aria-expanded','false');if(refocus)btn.focus()};
    const open=()=>{paint();menu.hidden=false;btn.setAttribute('aria-expanded','true');
      const r=btn.getBoundingClientRect(),w=menu.offsetWidth;menu.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';menu.style.bottom=(innerHeight-r.top+8)+'px';
      document.getElementById('qAllow').focus()};
    btn.addEventListener('click',()=>menu.hidden?open():close(true));
    menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      const key=b.id==='qOnly'?'only':'allow',s=applyToggle(quoteState(),key,b.getAttribute('aria-checked')!=='true');
      store.set('quotesAllow',s.allow);store.set('quotesOnly',s.only);paint();if(s.allow)loadQuotes();if(typeof sync==='function')sync()});
    menu.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const a=document.getElementById('qAllow'),o=document.getElementById('qOnly');(document.activeElement===a?o:a).focus()}});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.stopPropagation();close(true)}},true);
    document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!btn.contains(e.target))close(false)});
    document.addEventListener('change',e=>{if(e.target&&e.target.name==='mode'&&e.target.value!=='l2e')close(false)});
  }
  if(quoteOn())initQuoteMenu();
}
if(typeof module!=='undefined')module.exports={QUOTE_BASE,QUOTE_RATE,QUOTE_XP_MULT,applyToggle,shownSegments,eligibleQuotes,pickQuote,shouldUseQuote,quoteQuestion,quoteState};
