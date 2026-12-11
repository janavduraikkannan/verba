/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Browser test for the Quotes menu on the mode squircle. Run from the verba folder: node tools/test_quotes_ui.js
   Needs Playwright (require('playwright')); without it the test says so and stops. */
let chromium;try{({chromium}=require('playwright'))}catch(e){console.log('SKIPPED: Playwright is not installed');process.exit(0)}
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const srv=http.createServer((req,res)=>{const f=path.join(root,decodeURIComponent(req.url.split('?')[0]).replace(/\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e){res.statusCode=404;return res.end()}res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(d)})});
let fails=0;const F=m=>{fails++;console.log('FAIL',m)};const eq=(a,b,m)=>{if(a!==b)F(`${m}: got ${a} wanted ${b}`)};
(async()=>{
  await new Promise(r=>srv.listen(0,r));const url=`http://localhost:${srv.address().port}/index.html`;
  const b=await chromium.launch();
  const open=async(site=true)=>{const ctx=await b.newContext({viewport:{width:1100,height:900}}),p=await ctx.newPage();
    await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
    if(!site)await p.route('**/site/config.js',async r=>{const t=(await (await r.fetch()).text()).replace('quotes:true,','');r.fulfill({body:t,contentType:'text/javascript'})});
    await p.addInitScript(()=>{localStorage.setItem('verba-onboarded','true')});await p.goto(url);await p.waitForTimeout(500);return p};
  const mode=(p,v)=>p.evaluate(v=>document.querySelector(`input[name=mode][value=${v}]`).click(),v);
  const st=p=>p.evaluate(()=>({a:localStorage.getItem('verba.quotesAllow'),o:localStorage.getItem('verba.quotesOnly')}));
  const checked=(p,id)=>p.getAttribute(id,'aria-checked');
  let p=await open();
  eq(await p.isVisible('#qmenubtn'),false,'menu button hidden in English to Latin');
  const w0=(await p.locator('.modesq').boundingBox()).width;
  await mode(p,'l2e');await p.waitForTimeout(450);
  eq(await p.isVisible('#qmenubtn'),true,'menu button visible in Latin to English');
  if(!((await p.locator('.modesq').boundingBox()).width>w0))F('squircle did not widen');
  await p.click('#qmenubtn');eq(await p.getAttribute('#qmenubtn','aria-expanded'),'true','expanded after click');eq(await p.isVisible('#qmenu'),true,'menu open');
  await p.click('#qOnly');eq(await checked(p,'#qOnly'),'true','only on');eq(await checked(p,'#qAllow'),'true','only turned allow on');
  await p.click('#qAllow');eq(await checked(p,'#qOnly'),'false','allow off turned only off');eq(await checked(p,'#qAllow'),'false','allow off');
  await p.click('#qAllow');await p.click('#qOnly');
  await p.keyboard.press('Escape');eq(await p.isVisible('#qmenu'),false,'Escape closes');eq(await p.evaluate(()=>document.activeElement.id),'qmenubtn','focus returns to button');
  await p.click('#qmenubtn');await p.mouse.click(5,5);eq(await p.isVisible('#qmenu'),false,'outside click closes');
  await p.reload();await p.waitForTimeout(500);await mode(p,'l2e');await p.waitForTimeout(450);await p.click('#qmenubtn');
  eq(await checked(p,'#qOnly'),'true','state saved: only');eq(await checked(p,'#qAllow'),'true','state saved: allow');
  await mode(p,'e2l');await p.waitForTimeout(450);eq(await p.isVisible('#qmenu'),false,'menu closes in English to Latin');eq(await p.isVisible('#qmenubtn'),false,'button hidden again');
  await p.context().close();
  p=await open(false);await mode(p,'l2e');eq(await p.locator('#qmenubtn').count(),0,'no menu without SITE.quotes');
  await b.close();srv.close();
  if(fails){console.log(fails+' failure(s)');process.exitCode=1}else console.log('quotes ui ok');
})();
