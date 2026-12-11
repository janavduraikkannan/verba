/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Shared helpers for the quote tools: reading Perseus TEI texts and checking quote files. */
const fs=require('fs');
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const decode=s=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,e)=>{
  if(e[0]==='#')return String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10));
  return ENT[e]!==undefined?ENT[e]:m});
const clean=s=>decode(s).replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').replace(/\s+([,.;:?!])/g,'$1').trim();
/* One entry per citable passage of a Perseus Latin edition: a prose paragraph (ref like 1.1.1), or a verse sentence
   (ref like 2.1-3, book.firstLine-lastLine) built from consecutive lines up to . ? ! or ; at a line end. */
function extract(xmlPath){
  const xml=fs.readFileSync(xmlPath,'utf8'),b=xml.search(/<body[\s>]/);
  const body=b<0?xml:xml.slice(b),out=[],divs=[];
  let p=null,line=null,verse=[],skip=0;
  const refBase=()=>divs.filter(d=>d!==null).join('.');
  const flushVerse=()=>{if(!verse.length)return;
    const a=verse[0].n,z=verse[verse.length-1].n,base=refBase();
    out.push({ref:(base?base+'.':'')+(a===z?a:a+'-'+z),la:clean(verse.map(v=>v.text).join(' '))});verse=[]};
  const re=/<(\/?)([A-Za-z][\w.:-]*)([^>]*?)(\/?)>|([^<]+)/g;let m;
  while((m=re.exec(body))){
    if(m[5]!==undefined){if(skip)continue;if(p!==null)p+=m[5];else if(line!==null)line.text+=m[5];continue}
    const close=m[1]==='/',name=m[2],attrs=m[3],self=m[4]==='/';
    if(name==='note'||name==='head'||name==='speaker'||name==='add'||name==='del'){if(!self)skip+=close?-1:1;if(skip<0)skip=0;continue}
    if(name==='div'){
      if(close){flushVerse();divs.pop()}
      else if(!self){const n=/\bn="([^"]*)"/.exec(attrs);divs.push(/type="textpart"/.test(attrs)&&n?n[1]:null)}
      continue}
    if(name==='p'){
      if(!close&&!self)p='';
      else if(close&&p!==null){const la=clean(p);if(la)out.push({ref:refBase(),la});p=null}
      continue}
    if(name==='l'){
      if(!close&&!self){const n=/\bn="([^"]*)"/.exec(attrs);line={n:n?n[1]:String(verse.length+1),text:''}}
      else if(close&&line){line.text=clean(line.text);verse.push(line);const t=line.text;line=null;if(/[.?!;]$/.test(t))flushVerse()}
      continue}
  }
  flushVerse();return out;
}
/* "A. b." -> ["A.","b."]: a split after . ? ! (some editions start sentences in lower case), except after an abbreviation such as Q. or Cn. */
const splitSentences=t=>t.split(/(?<=[.?!])\s+/).reduce((o,s)=>{if(o.length&&/(^|\s)[A-Z][a-z]{0,2}\.$/.test(o[o.length-1]))o[o.length-1]+=' '+s;else o.push(s);return o},[]).filter(Boolean);
/* lower case, no macrons, no punctuation, single spaces: how Latin is compared against its source */
const fold=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/v/g,'u').replace(/j/g,'i').replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
/* Problems found in quote files, as readable strings; [] means all clear.
   sources maps "<urn>:<ref>" to the passage text; topicIds is the set of valid topic ids. */
function validate(quotes,sources,topicIds){
  const out=[],ids=new Set();
  for(const q of quotes){
    const at=`${q.id||'(no id)'}: `;
    if(!q.id||ids.has(q.id))out.push(at+'duplicate or missing id');ids.add(q.id);
    for(const k of['author','work','urn','ref'])if(!q[k])out.push(at+'missing '+k);
    if(!Array.isArray(q.segments)||!q.segments.length){out.push(at+'no segments');continue}
    if(!q.segments.some(s=>!s.omit&&s.la&&s.la.trim()))out.push(at+'no required segment with Latin');
    const src=sources[q.urn+':'+q.ref];
    if(src===undefined)out.push(at+'unknown ref '+q.urn+':'+q.ref);
    let cursor=0;const fs_=src===undefined?null:fold(src);
    q.segments.forEach((s,i)=>{
      const tag=at+`segment ${i+1}: `;
      if(!s.la||!s.la.trim())out.push(tag+'empty Latin');
      if(!s.en||!s.en.trim())out.push(tag+'empty English');
      (s.tags||[]).forEach(t=>{if(!topicIds.has(t))out.push(tag+'unknown topic '+t)});
      if(!s.tags||!s.tags.length)out.push(tag+'no topic tags');
      if(fs_!==null&&s.la&&s.la.trim()){
        const f=fold(s.la),at2=fs_.indexOf(f,cursor);
        if(at2<0){out.push(fs_.includes(f)?tag+'out of order in the source':tag+'Latin not found in the source '+q.ref)}
        else cursor=at2+f.length}
    });
  }
  return out;
}
/* "A b, c d." -> ["A b,","c d."]: a sentence cut after commas and semicolons into pieces that can be shortened away */
const pieces=t=>t.split(/(?<=[,;:])\s+/).filter(Boolean);
/* topic ids per piece, from per-word tags ([{form, tags, upos}], punctuation allowed); null when words and tokens don't line up */
function pieceTags(ps,tokens){
  const words=ps.map(p=>p.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length),toks=tokens.filter(t=>t.upos!=='PUNCT');
  if(words.reduce((a,b)=>a+b,0)!==toks.length)return null;
  let at=0;return words.map(n=>{const set=new Set();toks.slice(at,at+n).forEach(t=>t.tags.forEach(x=>set.add(x)));at+=n;return[...set].sort()});
}
/* one quote file entry; authored = {en: [English per piece], omit: [bool per piece], gloss: [[latin, english]]} */
function buildQuote({id,urn,ref,author,work,pieces:ps,tags,authored}){
  return{id,author,work,urn,ref,verified:true,gloss:authored.gloss||[],
    segments:ps.map((la,i)=>{const seg={la,en:authored.en[i],tags:tags[i]};if(authored.omit&&authored.omit[i])seg.omit=true;return seg})};
}
/* <licence target="..."> from a Perseus TEI header, or null */
function readLicence(xml){const m=/<licence\b[^>]*\btarget="([^"]*)"[^>]*>([\s\S]*?)<\/licence>/.exec(xml);return m?{target:m[1],text:m[2].replace(/\s+/g,' ').trim()}:null}
/* CC BY-SA 4.0 or public domain only */
const licenceOk=l=>!!l&&(/^https?:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\/?$/.test(l.target)||/^https?:\/\/creativecommons\.org\/publicdomain\//.test(l.target));
/* the repository-level statement (README) as a licence: only CC BY-SA 4.0 counts; the NonCommercial variants do not */
function readRepoLicence(text){return /Unless otherwise indicated[\s\S]{0,120}licensed under a\s+Creative Commons Attribution-ShareAlike 4\.0 International License/i.test(text)?{target:'https://creativecommons.org/licenses/by-sa/4.0/',text:'repository-level statement: CC BY-SA 4.0 unless otherwise indicated'}:null}
/* Latin Wikisource page text ({{...}} header, ===Heading=== sections, lines inside <poem>) to [{ref:'A.3', la}] */
function extractWikisource(t){const out=[];let sec='',n=0,inPoem=false;
  for(const raw of t.split('\n')){const l=raw.trim(),h=/^===(.+?)===$/.exec(l);
    if(h){sec=h[1].trim();n=0;continue}
    if(/^<poem>/.test(l)){inPoem=true;continue}if(/^<\/poem>/.test(l)){inPoem=false;continue}
    if(inPoem&&l&&sec){n++;out.push({ref:sec+'.'+n,la:l})}}
  return out}
/* "<id> <text>" lines of the Disticha Catonis file (ids brev.N, ep.N, B.N.K); lines are sometimes glued to the next id.
   Returns each line, and after each couplet's last line a joined entry under the couplet id (1.5 for 1.5.1 + 1.5.2). Headings (id ending .0) are skipped. */
function extractDisticha(t){
  const ms=[...t.matchAll(/(?<![0-9A-Za-z])((?:brev|ep)\.\d+a?|\d+(?:\.[0-9a-z]+){1,2})(?=\s)/g)];
  const out=[],bits=[];
  ms.forEach((m,i)=>{const end=i+1<ms.length?ms[i+1].index:t.length+1;bits.push({id:m[1],la:t.slice(m.index+m[1].length,end).replace(/\s+/g,' ').trim()})});
  const by={};
  for(const b of bits){if(!b.la||/\.0$/.test(b.id))continue;out.push({ref:b.id,la:b.la});
    const m=/^(\d+\.[0-9a-z]+)\.(\d+)$/.exec(b.id);if(m){(by[m[1]]=by[m[1]]||[]).push(b.la);if(by[m[1]].length===2)out.push({ref:m[1],la:by[m[1]].join(' ')})}}
  return out}
module.exports={extractDisticha,extractWikisource,readRepoLicence,readLicence,licenceOk,extract,splitSentences,fold,validate,pieces,pieceTags,buildQuote};
