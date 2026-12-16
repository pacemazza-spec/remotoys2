'use strict';
// Deferred scripts intentionally keep WebKit document.fonts.ready pending; capture the actual first painted state.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{stdio:'inherit',env:{...process.env,VERCEL_ENV:'preview'}});
const root=path.resolve('dist'),config=JSON.parse(fs.readFileSync('vercel.json')),products=JSON.parse(fs.readFileSync('data/productos.json','utf8')),rows=products.map(p=>({...p,disponibilidad:'unknown'})),cats=[...new Set(products.map(p=>p.categoria))].map((name,i)=>({name,title:'',description:'',alt:'',sort:(i+1)*10,banner:null}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const destination=url=>{if(url.pathname==='/producto.html'){const sku=url.searchParams.get('sku');if(sku!==null){const rule=config.redirects.find(r=>r.source===url.pathname&&r.has?.some(h=>h.type==='query'&&h.key==='sku'&&new RegExp('^(?:'+h.value+')$').test(sku)));if(rule)return rule.destination}}return url.pathname};
assert.equal(config.redirects.filter(r=>r.has?.length).length,products.length,'All static SKUs have legacy query redirects');for(const p of products)assert.equal(destination(new URL('http://local/producto.html?sku='+encodeURIComponent(p.sku))),'/p-'+p.sku+'.html');
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://local');if(url.pathname==='/producto.html'&&!url.searchParams.has('sku')){const r=config.redirects.find(r=>r.source===url.pathname&&r.missing?.some(h=>h.type==='query'&&h.key==='sku'));res.writeHead(307,{Location:r.destination});res.end();return}
const dest=destination(url);if(dest!==url.pathname){res.writeHead(307,{Location:dest+url.search});res.end();return}let f=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep))throw Error();res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
const allHtml=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?allHtml(path.join(dir,e.name)):e.name.endsWith('.html')?[path.relative(root,path.join(dir,e.name)).split(path.sep).join('/')]:[]);
const stableSelector=name=>name==='index.html'?'.campaign-hero,.campaign-hero img,.collection-index':name.startsWith('categoria-')?'.category-head,.category-banner-image,.catalog-toolbar,#results .product:first-child .product-pic':name==='catalogo.html'?'.page-head,.catalog-toolbar,#results .product:first-child .product-pic':name.startsWith('p-')?'.detail,.gallery-main,#main-img,.detail-copy h1':name==='nosotros.html'||name==='contacto.html'?'.page-head,.content-page':null;
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';const safari=process.argv.includes('--webkit');browser=await (safari?webkit:chromium).launch();fs.mkdirSync('audit-results/prerender',{recursive:true});const results=[];
 const pages=allHtml(root).sort(),routes=safari?['index.html','catalogo.html','categoria-construccion-rc.html','p-BC1043.html','producto.html?sku=BC1043','carrito.html','checkout.html','comparador.html']:pages.concat(['producto.html?sku=BC1043','catalogo.html?q=BC1043','carrito.html?items=BC1043%3A2']);
 for(const width of (safari?[390]:[390,1440])){
  const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'}),page=await ctx.newPage();
  await page.addInitScript(()=>{window.__shifts=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__shifts+=e.value}).observe({type:'layout-shift',buffered:true})}catch{};localStorage.setItem('rt_cart_v1','{"BC1043":2}');localStorage.setItem('rt_compare_v1','["BC1043"]');window.confirm=()=>true;window.open=()=>null});
  let scriptGate,scriptStarted,apiGate,apiStarted;const failures=[];
  page.on('pageerror',e=>failures.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)failures.push(r.url()+':'+r.status())});
  await page.route('**/js/site.js?*',async r=>{if(scriptGate){scriptStarted.resolve();await scriptGate.promise;}await r.continue()});
  await page.route('https://coydlvqpjqoefzktuskj.supabase.co/**',async r=>{
   const u=new URL(r.request().url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type,authorization','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(u.pathname.endsWith('/rt_storefront_catalog')){if(apiStarted)apiStarted.resolve();if(apiGate)await apiGate.promise;return r.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(rows)})}
   if(u.pathname.endsWith('/rt_storefront_categories'))return r.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(cats)});
   if(u.pathname.endsWith('/rt_storefront_home'))return r.fulfill({status:200,contentType:'application/json',headers,body:'{}'});
   return r.fulfill({status:403,headers,body:'{}'});
  });
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  for(const url of routes){
   const actual=new URL(url,base),name=actual.pathname==='/producto.html'&&!actual.searchParams.has('sku')?'catalogo.html':destination(actual).slice(1),html=fs.readFileSync(path.join(root,name),'utf8'),app=html.includes('js/site.js?'),selector=app&&(!url.includes('?')||name.startsWith('p-'))?stableSelector(name):null;
   const beforeErrors=failures.length;scriptGate=app?deferred():null;scriptStarted=app?deferred():null;apiGate=app?deferred():null;apiStarted=app?deferred():null;
   const response=await page.goto(base+url,{waitUntil:app?'commit':'domcontentloaded'});assert.equal(response.status(),200,url);
   if(app){
    await page.locator('body[data-rt-state=pending]').waitFor({state:'attached'});
    await page.locator('#header .header').waitFor({state:'visible'});await page.locator('#main').waitFor({state:'visible'});
    await Promise.race([scriptStarted.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error(url+' script gate not intercepted')),10000))]);assert.equal(await page.locator('#cart-drawer').count(),0,url+' script already executed');
    // Wait for styles, but not for the deferred script or API. This is the actual HTML-first paint.
    await page.waitForFunction(()=>document.readyState!=='loading'&&document.styleSheets.length>0&&getComputedStyle(document.querySelector('#main')).display!=='none');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await page.locator('.retail-static-head,.static-products').count(),0,url+' legacy layout visible');
    const initial=await page.evaluate(sel=>{const nodes=[...document.querySelectorAll('.header'+(sel?','+sel:''))];window.__initialNodes=nodes;return nodes.map(n=>{const b=n.getBoundingClientRect();return {label:n.tagName+'.'+n.className,x:b.x,y:b.y,width:b.width,height:b.height}})},selector);
    assert.ok(initial.length>=1,url);
    if(selector){for(const k of selector.split(','))assert.ok(await page.locator(k).count(),url+' missing initial '+k)}
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),url+' initial overflow '+width);
    if(selector&&['index.html','categoria-construccion-rc.html','p-BC1043.html','catalogo.html'].includes(name))await page.screenshot({path:'audit-results/prerender/'+name.replace('.html','')+'-'+width+'-html.png',timeout:10000});
    scriptGate.resolve();await Promise.race([apiStarted.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error(url+' API not requested')),10000))]);
    // No purchase control can act on the unconfirmed snapshot.
    assert.equal(await page.locator('#main [data-add]:enabled,#main [data-buy]:enabled,#checkout-form button[type=submit]:enabled').count(),0,url+' pending order enabled');
    // Keep the API pending long enough to paint the static state, including missing data cases.
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    if(selector){assert.ok(await page.evaluate(()=>window.__initialNodes.every(n=>n.isConnected)),url+' replaced nodes before API')}
    apiGate.resolve();await page.locator('body[data-rt-state=ready]').waitFor({state:'attached',timeout:12000});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const after=await page.evaluate(()=>({connected:window.__initialNodes.every(n=>n.isConnected),rects:window.__initialNodes.map(n=>{const b=n.getBoundingClientRect();return {label:n.tagName+'.'+n.className,x:b.x,y:b.y,width:b.width,height:b.height}}),cls:window.__shifts}));
    if(selector){assert.ok(after.connected,url+' initial stable nodes replaced');for(let i=0;i<initial.length;i++){for(const field of ['x','y','width'])assert.ok(Math.abs(initial[i][field]-after.rects[i][field])<=4,url+' '+width+' '+initial[i].label+' '+field+' moved '+initial[i][field]+' → '+after.rects[i][field]);}}assert.ok(after.cls<=.1,url+' CLS '+after.cls);
    if(selector&&['index.html','categoria-construccion-rc.html','p-BC1043.html','catalogo.html'].includes(name))await page.screenshot({path:'audit-results/prerender/'+name.replace('.html','')+'-'+width+'-ready.png',timeout:10000});
    results.push({engine:safari?'webkit':'chromium',url,width,stable:!!selector,cls:Number(after.cls.toFixed(4))});
   }else{await page.locator('body').waitFor();results.push({url,width,static:true})}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),url+' final overflow '+width);
   assert.deepEqual(failures.slice(beforeErrors),[],url+' runtime/local request failures');
   console.log('PASS',width,url,app?'HTML → pending → ready':'static/auth shell');
  }
  await ctx.close();
 }
 fs.writeFileSync('audit-results/prerender/'+(safari?'webkit-routes.json':'routes.json'),JSON.stringify(results,null,2));console.log('PASS: '+results.length+' page/viewport loads, '+results.filter(x=>x.stable).length+' stable HTML node/geometry checks, delayed catalog fixture.');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
