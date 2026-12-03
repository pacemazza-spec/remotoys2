'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.cwd(),products=JSON.parse(fs.readFileSync('data/productos.json','utf8')),cats=[...new Set(products.map(p=>p.categoria))],retired=JSON.parse(fs.readFileSync('data/productos-retirados.json','utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.xml':'application/xml'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)&&f!==root)throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{let browser;try{
 assert.ok(products.length);assert.equal(new Set(products.map(p=>p.sku.toUpperCase())).size,products.length);assert.ok(retired.every(r=>!products.some(p=>p.sku===r.sku)));
 const sitemap=fs.readFileSync('sitemap.xml','utf8');for(const p of products){assert.ok(sitemap.includes('/p-'+encodeURIComponent(p.sku)+'.html'));assert.ok(fs.existsSync('p-'+encodeURIComponent(p.sku)+'.html'));for(const im of p.imagenes)assert.ok(fs.existsSync(im),im)}
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
 await page.addInitScript(()=>{window.open=url=>{window.__lastOrder=url;return null}});
 await page.goto(base);await page.locator('.collection-index').waitFor();assert.deepEqual((await page.locator('[data-collection-cat]').evaluateAll(xs=>xs.map(x=>x.dataset.collectionCat))).sort(),[...cats].sort());
 const hero=await page.locator('.campaign-credit').getAttribute('href');assert.ok(products.some(p=>hero==='p-'+encodeURIComponent(p.sku)+'.html'));
 for(const im of await page.locator('.campaign-art img,.collection-media img,.feature-photo img').all())await im.evaluate(async x=>{x.loading='eager';await x.decode()});
 await page.locator('.editorial-actions .btn').click();await page.locator('#results .product').first().waitFor();assert.equal(await page.locator('#results .product').count(),products.length);
 const sample=products[0];await page.goto(base+'p-'+encodeURIComponent(sample.sku)+'.html');await page.locator('.detail-copy h1').waitFor();assert.equal(await page.locator('.detail-copy h1').innerText(),sample.nombre);
 await page.locator('#detail-qty').fill('2');await page.locator('.detail-copy .actions [data-add]').click();await page.locator('#cart-drawer[open]').waitFor();await page.locator('#drawer-summary a[href="checkout.html"]').click();await page.locator('#checkout-form').waitFor();
 await page.locator('[name=nombre]').fill('Cliente fixture');await page.locator('[name=telefono]').fill('+56912345678');await page.locator('[name=modalidad]').selectOption({label:'Despacho a coordinar'});await page.locator('[name=region]').selectOption({label:'Valparaíso'});await page.locator('[name=comuna]').fill('Viña del Mar');await page.locator('#checkout-form button[type=submit]').click();
 const order=await page.evaluate(()=>window.__lastOrder);assert.ok(order.startsWith('https://wa.me/56966573795?text='));assert.ok(decodeURIComponent(order).includes(sample.sku));
 for(const p of products){await page.goto(base+'p-'+encodeURIComponent(p.sku)+'.html');await page.locator('.detail-copy h1').waitFor();assert.equal(await page.locator('.detail-copy h1').innerText(),p.nombre)}
 await page.setViewportSize({width:390,height:844});await page.goto(base);await page.locator('.collection-index').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
 console.log('PASS: dynamic catalog, valid hero and category fallbacks, images, SEO pages, mobile and WhatsApp checkout (intercepted).');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
