'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const products=JSON.parse(fs.readFileSync('data/productos.json','utf8'));
cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env:{...process.env,VERCEL_ENV:'preview'},stdio:'inherit'});
const root=path.resolve('dist'),html=route=>fs.readFileSync(path.join(root,route),'utf8');
const pageFile=sku=>'p-'+encodeURIComponent(sku)+'.html';
const curated=['NO.C100S','9008D','555-46','SY213KHK-11','QH207-1D','NO.18101-G','9002-1D','9006-2D'];
const initial=html('index.html'),initialSkus=[...initial.matchAll(/<article class="product" data-rt-key="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(initialSkus,curated);
assert.match(initial,/<a class="editorial-photo campaign-art catalog-photo merch-hero" href="p-G03063R.html"/);
assert.match(initial,/<link rel="preload" as="image" href="assets\/productos\/G03063R-01.webp"/);
assert.match(initial,/imagesrcset="assets\/productos\/cards\/G03063R-01.webp 440w, assets\/productos\/G03063R-01.webp 967w"/);
for(const sku of initialSkus)assert.ok(initial.includes('data-add="'+sku+'" aria-label=')&&new RegExp('data-add="'+sku+'"[^>]* disabled').test(initial),sku+' purchase pending');
for(const p of products){const source=html(pageFile(p.sku));assert.equal((source.match(/id="rt-related-title"/g)||[]).length,1,p.sku);assert.match(source,/También te podría gustar/);assert.match(source,/Confirmando disponibilidad de otros modelos/);assert.match(source,/<section class="section rt-related" aria-labelledby="rt-related-title"><div class="section-title"><h2[^>]*>[^<]+<\/h2><a[^>]+href="catalogo.html"/);}
if(process.argv.includes('--static-only')){console.log('PASS: curated HTML-first home, disabled pending purchase, recommendation section on all '+products.length+' static product pages.');process.exit(0)}
const {chromium}=require('playwright');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error('path');if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
const fixtureAvailable=new Set([...curated,'G03063R','9502E','V555','555-23','878A-1','NO.2127','BC1045','NO.18103-B','9006E','NO.2355-1A','NO.278']);
const fixture=products.map(p=>({...p,disponibilidad:fixtureAvailable.has(p.sku)?'available':['NO.2093','LZQ12-15-10'].includes(p.sku)?'unknown':'sold_out'}));
const categoryRows=[...new Set(products.map(p=>p.categoria))].map((name,i)=>({name,title:'',description:'',alt:'',sort:i,banner:null}));
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';browser=await chromium.launch();
 let rows=fixture,home={},offline=false;const errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://coydlvqpjqoefzktuskj.supabase.co/**',async r=>{const u=new URL(r.request().url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});const catalog=u.pathname.endsWith('/rt_storefront_catalog'),body=catalog?rows:u.pathname.endsWith('/rt_storefront_categories')?categoryRows:home;return r.fulfill({status:catalog&&offline?503:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const open=async(route,state='ready')=>{const res=await page.goto(base+route);assert.equal(res.status(),200);await page.locator('body[data-rt-state='+state+']').waitFor();};
 const keys=async selector=>page.locator(selector).evaluateAll(xs=>xs.map(x=>x.dataset.rtKey));
 const available=sku=>rows.some(p=>p.sku===sku&&p.disponibilidad==='available');
 const verifyHome=async()=>{const actual=await keys('.featured-products .product,.rt-more .product');assert.ok(actual.length>0);assert.equal(new Set(actual).size,actual.length);assert.ok(actual.every(available),actual.join(','));for(const a of await page.locator('.campaign-art[href],.editorial-feature .feature-photo').all()){const url=await a.getAttribute('href');assert.ok(rows.some(p=>pageFile(p.sku)===url&&available(p.sku)),url);}assert.equal(await page.locator('.featured-products .sold-out,.rt-more .sold-out').count(),0);};
 const verifyRelated=async(p)=>{const recs=await keys('.rt-related .product');assert.equal(await page.locator('#rt-related-title').innerText(),'También te podría gustar');assert.ok(recs.length>0&&recs.length<=4,p.sku);assert.equal(new Set(recs).size,recs.length);assert.ok(!recs.includes(p.sku)&&recs.every(available),p.sku+': '+recs.join(','));if(rows.some(x=>x.categoria===p.categoria&&x.sku!==p.sku&&available(x.sku)))assert.equal(rows.find(x=>x.sku===recs[0]).categoria,p.categoria,'category priority');assert.equal(await page.locator('.rt-related [data-add]:enabled').count(),recs.length);assert.equal(await page.locator('.rt-related .collection-all').getAttribute('href'),'catalogo.html?stock=available');};
 for(const width of [1440,1024,768,390,320]){
  await page.setViewportSize({width,height:900});await open('index.html');await verifyHome();assert.equal(await page.locator('.campaign-art').getAttribute('href'),'p-G03063R.html');await page.locator('.campaign-art img').evaluate(i=>i.decode());
  assert.equal(await page.locator('.collection-entry[data-collection-cat="Robots RC"] img').count(),0,'sold-out-only category has no model photo but its navigation remains');assert.equal(await page.locator('.collection-entry[data-collection-cat="Robots RC"] .collection-no-stock').innerText(),'Sin stock');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'home overflow '+width);
  for(const sku of ['BC1043','G03063R','S1','V555','LZQ12-15-10']){
   const p=products.find(x=>x.sku===sku);await open(pageFile(sku));await verifyRelated(p);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),sku+' overflow '+width);
  }
 }
 for(const p of products){await open(pageFile(p.sku));await verifyRelated(p);}
 await open(pageFile('BC1043'));assert.match(await page.locator('.detail-copy [data-availability]').innerText(),/Agotado/);assert.ok(await page.locator('.detail-primary [data-add]').isDisabled());
 const relatedSku=(await keys('.rt-related .product'))[0];await page.locator('.rt-related [data-add]').first().click();await page.locator('#cart-drawer[open]').waitFor();assert.equal(await page.evaluate(sku=>JSON.parse(localStorage.getItem('rt_cart_v1'))[sku],relatedSku),1);
 await page.locator('[data-close-drawer]').first().click();await page.locator('.rt-related .product-pic').first().click();await page.locator('body[data-rt-state=ready]').waitFor();assert.ok(page.url().endsWith(pageFile(relatedSku)));
 // A CMS selection is not authoritative stock, and a subsequent inventory change invalidates it.
 home={hero_sku:'BC1043',hero_photo:1,feature_sku:'SG116PRO',featured_skus:['BC1043','NO.16106','LZQ12-15-10','8054E']};
 await open('index.html');await verifyHome();assert.equal((await keys('.featured-products .product')).length,4);assert.notEqual(await page.locator('.campaign-art').getAttribute('href'),'p-BC1043.html');
 rows=fixture.map(x=>x.sku==='G03063R'||x.sku==='NO.C100S'?{...x,disponibilidad:'sold_out'}:x);
 await open('index.html');await verifyHome();assert.notEqual(await page.locator('.campaign-art').getAttribute('href'),'p-G03063R.html');assert.ok(!(await keys('.featured-products .product,.rt-more .product')).includes('NO.C100S'));
 await open('p-BC1043.html');assert.ok(!(await keys('.rt-related .product')).includes('NO.C100S'));
 await open('catalogo.html');assert.equal(await page.locator('#results .product').count(),products.length);assert.match(await page.locator('#results [data-rt-key="BC1043"]').innerText(),/Agotado/);
 // Zero available, unknown-only, and API failure never fall back to sold-out or unknown recommendations.
 home={};for(const status of ['sold_out','unknown']){rows=fixture.map(p=>({...p,disponibilidad:status}));await open('index.html');assert.equal(await page.locator('.campaign-art').getAttribute('href'),'catalogo.html');assert.equal(await page.locator('.featured-products .product,.rt-more .product,.editorial-feature').count(),0);await open('p-BC1043.html');assert.equal(await page.locator('.rt-related .product').count(),0);assert.match(await page.locator('.rt-related').innerText(),/no tenemos otros modelos con stock confirmado/);}
 rows=fixture;offline=true;await open('index.html','offline');assert.equal(await page.locator('.featured-products .product,.rt-more .product,.editorial-feature').count(),0);await open('p-BC1043.html','offline');assert.equal(await page.locator('.rt-related .product').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: live stock-only merchandising, CMS fallback, availability change, all '+products.length+' product recommendations, 5 responsive widths, cart/navigation, all-sold-out/unknown/offline.');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
