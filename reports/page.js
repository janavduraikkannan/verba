/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* The private inbox page. One self-contained page: no external requests, no data inside it.
   Reports come from the public, so the script only ever uses textContent (never innerHTML) on what they contain.
   The script must not use backticks or ${ } because the whole page is a String.raw template. */
export const PAGE = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Question Reports</title>
<style>
:root{--bg:#f6f7f9;--card:#ffffff;--ink:#1b2430;--muted:#5b6675;--line:#dfe3e9;--acc:#2f6fed;--bad:#b3261e;--ok:#1e7a46;--btn:#1b2430;--btnink:#ffffff;--code:#eef1f5}
@media (prefers-color-scheme: dark){:root{--bg:#12161c;--card:#1b212a;--ink:#e8ecf1;--muted:#9aa5b4;--line:#2d3642;--acc:#7aa7ff;--bad:#ff8a80;--ok:#7bd89f;--btn:#e8ecf1;--btnink:#12161c;--code:#232b36}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:980px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:1.5rem;margin:0 0 4px}
.sub{color:var(--muted);margin:0 0 20px;font-size:.95rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:12px}
.login{max-width:420px}
label{display:block;font-weight:600;margin-bottom:6px}
input[type=password]{width:100%;padding:10px 12px;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px}
select{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:7px 10px}
button{font:inherit;cursor:pointer;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:7px 12px}
button.primary{background:var(--btn);color:var(--btnink);border-color:var(--btn);margin-top:10px}
button.danger{color:var(--bad)}
button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.err{color:var(--bad);margin:10px 0 0;min-height:1.4em}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 14px}
.bar .grow{flex:1}
.meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:.85rem;margin:0 0 8px}
.meta b{color:var(--ink)}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:8px 0}
.pair div{background:var(--code);border-radius:8px;padding:8px 10px;min-width:0}
.pair small{display:block;color:var(--muted);font-size:.75rem;text-transform:uppercase;letter-spacing:.04em}
.pair p{margin:2px 0 0;overflow-wrap:anywhere}
.note{border-left:3px solid var(--acc);padding:4px 10px;margin:8px 0;overflow-wrap:anywhere}
.why{color:var(--muted);font-size:.9rem;overflow-wrap:anywhere;margin:4px 0}
details{margin-top:8px}
summary{cursor:pointer;color:var(--acc)}
pre{background:var(--code);border-radius:8px;padding:10px;overflow:auto;max-height:420px;font-size:.8rem;margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.acts{display:flex;gap:8px;margin-top:10px}
[hidden]{display:none!important}
</style>
</head>
<body>
<div class="wrap">
<h1>Question Reports</h1>
<p class="sub">Reports students chose to send. Newest first. Delete one when you have dealt with it; reports delete themselves after 90 days.</p>
<div class="card login" id="login">
  <label for="tok">Dashboard password</label>
  <input type="password" id="tok" autocomplete="current-password">
  <button class="primary" id="go" type="button">Open</button>
  <p class="err" id="lerr" role="alert"></p>
</div>
<div id="app" hidden>
  <div class="bar">
    <label for="site" style="margin:0">Site</label>
    <select id="site"><option value="all">All sites</option><option value="verba">Verba</option><option value="palabras">Palabras</option><option value="mots">Mots</option><option value="woerter">Wörter</option></select>
    <span class="grow"></span>
    <span id="count" class="sub" style="margin:0"></span>
    <button id="refresh" type="button">Refresh</button>
  </div>
  <div id="list"></div>
  <button id="more" type="button" hidden>Load older reports</button>
  <p class="err" id="err" role="alert"></p>
</div>
</div>
<script>
(function(){
var token="",last=0,$=function(i){return document.getElementById(i)};
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=String(text);return e}
function get(path){return fetch(path,{headers:{Authorization:"Bearer "+token},cache:"no-store"}).then(function(r){if(r.status===401)throw new Error("Wrong password.");if(!r.ok)throw new Error("The server returned error "+r.status+".");return r.json()})}
function pick(o,keys){var v=o;for(var i=0;i<keys.length;i++){if(v===null||typeof v!=="object")return"";v=v[keys[i]]}return v===undefined||v===null?"":v}
function box(label,text){var d=el("div");d.appendChild(el("small","",label));d.appendChild(el("p","",text||"(none)"));return d}
function card(r){
  var d=r.data||{},c=el("div","card");c.id="r"+r.id;
  var m=el("div","meta");
  [["#"+r.id],[new Date(r.at).toLocaleString()],[r.site],[r.mode||""],[r.topic||""]].forEach(function(x){if(x[0])m.appendChild(el("span","",x[0]))});
  c.appendChild(m);
  if(r.note){var n=el("div","note",r.note);c.appendChild(n)}
  var p=el("div","pair");
  p.appendChild(box("Sentence shown",pick(d,["question","shown"])));
  p.appendChild(box("Student's answer",pick(d,["answer","submitted"])));
  p.appendChild(box("Site's answer",pick(d,["question","modelAnswer"])));
  c.appendChild(p);
  var v=pick(d,["grading","summary"]);if(v)c.appendChild(el("p","why",v));
  var det=el("details"),sum=el("summary","","Everything that was sent");det.appendChild(sum);
  det.appendChild(el("pre","",JSON.stringify(d,null,2)));c.appendChild(det);
  var a=el("div","acts"),cp=el("button","","Copy JSON"),dl=el("button","danger","Delete (dealt with)");cp.type=dl.type="button";
  cp.onclick=function(){var t=JSON.stringify(r,null,2);if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){cp.textContent="Copied"},function(){cp.textContent="Copy failed"})};
  dl.onclick=function(){if(!confirm("Delete report #"+r.id+"? This cannot be undone."))return;
    fetch("/api/reports/"+r.id,{method:"DELETE",headers:{Authorization:"Bearer "+token}}).then(function(x){if(!x.ok)throw new Error("Error "+x.status);c.remove();load(true)}).catch(function(e){$("err").textContent="Could not delete: "+e.message})};
  a.appendChild(cp);a.appendChild(dl);c.appendChild(a);return c}
function load(reset){
  $("err").textContent="";
  var q="/api/reports?limit=25&site="+encodeURIComponent($("site").value)+(reset?"":"&before="+last);
  get(q).then(function(j){
    if(reset){$("list").textContent="";}
    j.reports.forEach(function(r){$("list").appendChild(card(r));last=r.id});
    $("count").textContent=j.total+(j.total===1?" report":" reports");
    $("more").hidden=j.reports.length<25;
    if(reset&&!j.reports.length)$("list").appendChild(el("p","sub","No reports yet."));
  }).catch(function(e){$("err").textContent=e.message})}
function open(){
  token=$("tok").value;$("lerr").textContent="";
  get("/api/reports?limit=1").then(function(){$("login").hidden=true;$("app").hidden=false;load(true)}).catch(function(e){$("lerr").textContent=e.message})}
$("go").onclick=open;$("tok").addEventListener("keydown",function(e){if(e.key==="Enter")open()});
$("site").onchange=function(){load(true)};$("refresh").onclick=function(){load(true)};$("more").onclick=function(){load(false)};
})();
</script>
</body>
</html>`;
