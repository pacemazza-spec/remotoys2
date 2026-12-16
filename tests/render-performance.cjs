'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const old=path.resolve(process.argv[2]),current=process.cwd(),env={...process.env,VERCEL_ENV:'preview'};
for(const cwd of [old,current])cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{cwd,env,stdio:'inherit'});
const roots={before:path.join(old,'dist'),after:path.join(current,'dist')},rows=JSON.parse(fs.readFileSync('data/productos.json')).map(p=>({...p,disponibilidad:'unknown'})),cats=[...new Set(rows.map(p=>p.categoria))].map((name,i)=>({name,sort:10*(i+1),title:'',description:'',alt:'',banner:null}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),m=u.pathname.match(/^\/(before|after)\/(.*)$/);if(!m)throw Error();const root=roots[m[1]],f=path.resolve(root,decodeURIComponent(m[2])||'index.html');if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
const routes={'index.html':'.collection-index','catalogo.html':'.catalog-layout #results .product','categoria-construccion-rc.html':'.category-head','p-BC1043.html':'.gallery-main'};
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch();const base='http://127.0.0.1:'+server.address().port+'/',report={method:'Built Vercel preview, same real catalog snapshot/unknown availability fixture, 650 ms catalog response delay; 2 cold interleaved runs, desktop and mobile (CPU 4x, 150 ms, 1.6 Mbps), synthetic not field data',results:[]};
 for(const width of [390,1440])for(const [route,selector] of Object.entries(routes)){
  const runs={before:[],after:[]};
  for(let i=0;i<2;i++)for(const version of ['before','after']){
   const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'}),page=await ctx.newPage();
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());
   await page.route('https://coydlvqpjqoefzktuskj.supabase.co/**',async r=>{const u=new URL(r.request().url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});let data={};if(u.pathname.endsWith('/rt_storefront_catalog')){await new Promise(r=>setTimeout(r,650));data=rows}else if(u.pathname.endsWith('/rt_storefront_categories'))data=cats;return r.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(data)})});
   await page.addInitScript(()=>{window.__perf={lcp:0,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__perf.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}});
   const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});if(width===390){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000})}
   await page.goto(base+version+'/'+route,{waitUntil:'commit',timeout:60000});await page.locator(selector).first().waitFor({state:'visible',timeout:60000});
   const shell=await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()))))));
   if(version==='after')await page.locator('body[data-rt-state=ready]').waitFor({state:'attached'});
   const ready=await page.evaluate(()=>Math.round(performance.now()));await page.waitForTimeout(900);
   const metrics=await page.evaluate(()=>({lcp:Math.round(window.__perf.lcp),cls:Number(window.__perf.cls.toFixed(4)),bytes:performance.getEntriesByType('navigation')[0].encodedBodySize+performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)).reduce((sum,x)=>sum+x.encodedBodySize,0)}));
   runs[version].push({shell,ready,...metrics});await ctx.close();
  }
  const result={width,route,before:Object.fromEntries(Object.keys(runs.before[0]).map(k=>[k,median(runs.before.map(x=>x[k]))])),after:Object.fromEntries(Object.keys(runs.after[0]).map(k=>[k,median(runs.after.map(x=>x[k]))])),runs};report.results.push(result);console.log(JSON.stringify(result));
 }
 fs.mkdirSync('audit-results/prerender',{recursive:true});fs.writeFileSync('audit-results/prerender/performance.json',JSON.stringify(report,null,2));
 for(const {width,route,before:b,after:a} of report.results){const label=width+' '+route;assert.ok(a.shell<=b.shell+Math.max(150,b.shell*.05),label+' final layout slower '+b.shell+' → '+a.shell);assert.ok(a.ready<=b.ready+Math.max(250,b.ready*.1),label+' live ready slower '+b.ready+' → '+a.ready);assert.ok(a.lcp<=b.lcp+Math.max(200,b.lcp*.12),label+' LCP slower '+b.lcp+' → '+a.lcp);assert.ok(a.cls<=.1,label+' CLS '+a.cls);}
 console.log('PASS: built HTML and live readiness budgets, 4 routes × 2 widths.');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
