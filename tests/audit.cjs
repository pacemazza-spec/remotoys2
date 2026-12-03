'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),axe=require('axe-core');
const roots={before:path.resolve(process.argv[2]),after:process.cwd()},dir=path.resolve('audit-results');
fs.mkdirSync(dir,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.xml':'application/xml','.json':'application/json'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),m=u.pathname.match(/^\/(before|after)\/remotoys2\/(.*)$/);if(!m)throw Error('route');const root=roots[m[1]],file=path.resolve(root,decodeURIComponent(m[2])||'index.html');if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error('path');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end('Not found')}});
const screens={desktop:{width:1440,height:900},tablet1024:{width:1024,height:768},tablet768:{width:768,height:1024},mobile:{width:390,height:844}};
const routes={home:'index.html',catalog:'catalogo.html',product:'p-BC1043.html',checkout:'checkout.html'};
const ready={home:'.campaign-hero',catalog:'#results .product',product:'.detail-copy h1',checkout:'#checkout-form'};
function localLinks(root){const files=fs.readdirSync(root).filter(n=>n.endsWith('.html')),missing=[];let checked=0;for(const name of files){const h=fs.readFileSync(path.join(root,name),'utf8');for(const m of h.matchAll(/\b(?:href|src)="([^"]+)"/g)){let val=m[1].replace(/&amp;/g,'&');if(/^(?:https?:|data:|mailto:|tel:|javascript:|#)/i.test(val))continue;let u=new URL(val,'https://local/remotoys2/'+name);if(!u.pathname.startsWith('/remotoys2/'))continue;const rel=decodeURIComponent(u.pathname.slice('/remotoys2/'.length))||'index.html';checked++;if(!fs.existsSync(path.join(root,rel)))missing.push({page:name,link:val});}}return{pages:files.length,linksChecked:checked,missing}}
(async()=>{let browser;const results={method:'Chromium, one cold navigation per page/viewport, same runner; local resource bytes, synthetic LCP/CLS; not field CWV nor Lighthouse score',before:{},after:{}};try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;
 browser=await chromium.launch({headless:true});
 for(const version of ['before','after']){
  results[version].links=localLinks(roots[version]);
  for(const [device,viewport] of Object.entries(screens))for(const [name,file] of Object.entries(routes)){
   const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:device==='mobile',hasTouch:device==='mobile',reducedMotion:'reduce'});
   await context.addInitScript(({checkout})=>{window.__audit={lcp:null,cls:0,policy:[]};try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__audit.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__audit.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}document.addEventListener('securitypolicyviolation',e=>window.__audit.policy.push({directive:e.violatedDirective,blocked:e.blockedURI}));if(checkout)try{localStorage.setItem('rt_cart_v1',JSON.stringify({BC1043:2}))}catch{}},{checkout:name==='checkout'});
   const page=await context.newPage(),errors=[],bad=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:'+port)&&r.status()>=400)bad.push(r.status()+' '+r.url())});
   await page.goto('http://127.0.0.1:'+port+'/'+version+'/remotoys2/'+file,{waitUntil:'domcontentloaded',timeout:30000});await page.locator(ready[name]).first().waitFor();
   await page.evaluate(async()=>{await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);let img=document.querySelector('.campaign-art img,#main-img');if(img)await Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))])});
   await page.waitForTimeout(700);
   const metrics=await page.evaluate(()=>{const nav=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource'),local=resources.filter(r=>r.name.startsWith(location.origin));return{dclMs:Math.round(nav.domContentLoadedEventEnd),lcpMs:window.__audit.lcp===null?null:Math.round(window.__audit.lcp),cls:Number(window.__audit.cls.toFixed(4)),localRequests:local.length+1,localEncodedBytes:(nav.encodedBodySize||0)+local.reduce((s,r)=>s+(r.encodedBodySize||0),0),overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),fontLoaded:document.fonts.check('500 16px Archivo'),policy:window.__audit.policy.slice(),title:document.title}});
   await page.screenshot({path:path.join(dir,version+'-'+device+'-'+name+'.png'),fullPage:false,animations:'disabled'});
   // Axe executes via DevTools evaluation; no production dependency or changes to CSP.
   await page.evaluate(axe.source);const ax=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,targets:v.nodes.slice(0,5).map(n=>n.target)}))});
   results[version][device+'-'+name]={...metrics,errors,bad,axe:ax};console.log('AUDIT '+version+' '+device+' '+name+' '+JSON.stringify(results[version][device+'-'+name]));
   await context.close();
  }
 }
 fs.writeFileSync(path.join(dir,'comparison.json'),JSON.stringify(results,null,2));
 const rows=['| Page | Device | DCL before/after (ms) | LCP before/after (ms) | CLS before/after | Local bytes before/after | Axe violations before/after |','|---|---|---:|---:|---:|---:|---:|'];
 for(const device of Object.keys(screens))for(const name of Object.keys(routes)){const k=device+'-'+name,b=results.before[k],a=results.after[k];rows.push('| '+name+' | '+device+' | '+b.dclMs+' / '+a.dclMs+' | '+b.lcpMs+' / '+a.lcpMs+' | '+b.cls+' / '+a.cls+' | '+b.localEncodedBytes+' / '+a.localEncodedBytes+' | '+b.axe.length+' / '+a.axe.length+' |');}
 const summary='# Remotoys audit comparison\n\n'+results.method+'\n\n'+rows.join('\n')+'\n\nStatic links: '+results.before.links.linksChecked+' → '+results.after.links.linksChecked+'; broken: '+results.before.links.missing.length+' → '+results.after.links.missing.length+'.\n\nAxe is not manual accessibility certification. Screenshots are viewport captures, not a pixel-diff approval. Font/network variance can affect timings.\n';
 fs.writeFileSync(path.join(dir,'summary.md'),summary);console.log(summary);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
 assert.deepEqual(results.after.links.missing,[],'Broken local HTML links');
 for(const device of Object.keys(screens))for(const name of Object.keys(routes)){const k=device+'-'+name,a=results.after[k];assert.ok(a.overflow<=2,k+' horizontal overflow');assert.deepEqual(a.errors,[],k+' page errors');assert.deepEqual(a.bad,[],k+' failed assets');assert.deepEqual(a.policy,[],k+' CSP violation');}
 }catch(e){console.error(e);fs.writeFileSync(path.join(dir,'comparison.json'),JSON.stringify(results,null,2));process.exitCode=1}finally{if(browser)await browser.close();server.close()}
})();
