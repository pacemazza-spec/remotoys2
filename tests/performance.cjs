'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const roots={before:path.resolve(process.argv[2]),after:process.cwd()};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),m=u.pathname.match(/^\/(before|after)\/remotoys2\/(.*)$/);if(!m)throw Error('route');const root=roots[m[1]],file=path.resolve(root,decodeURIComponent(m[2])||'index.html');if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error('path');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end('Not found')}});
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch();const port=server.address().port,results={method:'Three cold Chromium runs per version and device; local HTTP, cache disabled, external fonts blocked equally, CPU 4x/mobile and 1x/desktop, CDP network 150ms/1.6Mbps mobile; synthetic, not real-user data',before:{},after:{}};
for(const [device,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
 const runs={before:[],after:[]};
 for(let i=0;i<3;i++)for(const version of ['before','after']){
  const ctx=await browser.newContext({viewport,isMobile:device==='mobile',hasTouch:device==='mobile',reducedMotion:'no-preference'});
  const page=await ctx.newPage();await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.addInitScript(()=>{window.__perf={lcp:0,cls:0,lcpElement:''};try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__perf.lcp=e.startTime;window.__perf.lcpElement=e.element?.tagName+' '+(e.element?.className||'')}}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__perf.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}});
  const session=await ctx.newCDPSession(page);await session.send('Network.enable');await session.send('Network.setCacheDisabled',{cacheDisabled:true});if(device==='mobile'){await session.send('Emulation.setCPUThrottlingRate',{rate:4});await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000})}
  const requests=[];page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:'))requests.push(r.url())});
  await page.goto('http://127.0.0.1:'+port+'/'+version+'/remotoys2/',{waitUntil:'domcontentloaded',timeout:60000});await page.locator('.collection-index').waitFor();await page.locator('.campaign-art img').evaluate(i=>i.decode());const ready=await page.evaluate(()=>Math.round(performance.now()));
  await page.waitForTimeout(1200);
  const result=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin));return {dcl:Math.round(n.domContentLoadedEventEnd),lcp:Math.round(window.__perf.lcp),cls:Number(window.__perf.cls.toFixed(4)),bytes:(n.encodedBodySize||0)+r.reduce((sum,x)=>sum+x.encodedBodySize,0),completedRequests:r.length+1}});
  result.ready=ready;console.log(device,version,'LCP element',await page.evaluate(()=>window.__perf.lcpElement));result.requests=requests.length;result.animeRequests=requests.filter(x=>x.includes('/vendor/anime/')).length;runs[version].push(result);if(version==='after')assert.equal(result.animeRequests,0);await ctx.close();
 }
 for(const version of ['before','after']){results[version][device]={runs:runs[version],median:Object.fromEntries(Object.keys(runs[version][0]).map(k=>[k,median(runs[version].map(x=>x[k]))]))}}
}
fs.mkdirSync('audit-results/v451',{recursive:true});fs.writeFileSync('audit-results/v451/performance.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
if(process.argv.includes('--gate'))for(const d of ['mobile','desktop']){
 const b=results.before[d].median,a=results.after[d].median;
 assert.ok(a.lcp<=b.lcp+Math.max(100,b.lcp*.05),d+' LCP regression '+b.lcp+' → '+a.lcp);
 assert.ok(a.ready<=b.ready+Math.max(100,b.ready*.05),d+' startup regression '+b.ready+' → '+a.ready);
 assert.ok(a.cls<=Math.max(.1,b.cls),d+' layout shift regression '+b.cls+' → '+a.cls);
}
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();