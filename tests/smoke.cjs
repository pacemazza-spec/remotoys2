const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=process.cwd();
const products=JSON.parse(fs.readFileSync('data/productos.json','utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.xml':'application/xml'};
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://localhost');let file=path.join(root,decodeURIComponent(url.pathname.replace(/^\/remotoys2\//,''))||'index.html');if(!file.startsWith(root+path.sep))throw Error('outside root');if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end('not found')}});
(async()=>{let browser;try{
 assert.equal(products.length,34);assert.equal(new Set(products.map(p=>p.sku)).size,34);assert.equal(products.flatMap(p=>p.imagenes).length,160);
 for(const p of products){assert.ok(fs.existsSync('p-'+encodeURIComponent(p.sku)+'.html'));for(const im of p.imagenes)assert.ok(fs.existsSync(im),im)}
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/remotoys2/';
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
 await page.addInitScript(()=>{window.open=(url)=>{window.__lastOrder=url;return null}});
 await page.goto(base);await page.locator('.v3-hero').waitFor();assert.match(await page.locator('body').evaluate(e=>getComputedStyle(e).fontFamily),/Archivo/);assert.equal(await page.locator('.editorial-copy h1').evaluate(e=>getComputedStyle(e).fontWeight),'700');assert.equal(await page.locator('.editorial-copy h1').evaluate(e=>getComputedStyle(e).fontStyle),'italic');await page.locator('.campaign-art img').evaluate(img=>img.decode());assert.ok(await page.locator('.campaign-art img').evaluate(img=>img.naturalWidth===1056));assert.equal(await page.locator('.editorial-actions .btn').getAttribute('href'),'catalogo.html');assert.match(await page.locator('.editorial-actions .editorial-secondary').getAttribute('href'),/catalogo\.html\?cat=Premium\+RC/);assert.equal(await page.locator('.editorial-actions .btn').evaluate(e=>getComputedStyle(e).fontWeight),'500');assert.equal(await page.locator('.campaign').count(),3);
 await page.keyboard.press('Control+k');await page.locator('#command-dialog[open]').waitFor();await page.locator('#command-q').fill('excavdora');assert.ok(await page.locator('#command-results [role=option]').count()>0);await page.keyboard.press('Escape');await page.locator('#command-dialog').waitFor({state:'hidden'});
 await page.locator('[data-quick]').first().click();await page.locator('#quick-dialog[open]').waitFor();assert.ok(await page.locator('#quick-content h3').innerText());await page.keyboard.press('Escape');await page.locator('#quick-dialog').waitFor({state:'hidden'});
 await page.goto(base+'categoria-premium-rc.html');await page.locator('#results .product').first().waitFor();assert.equal(await page.locator('#results .product').count(),products.filter(p=>p.categoria==='Premium RC').length);assert.match(await page.locator('link[rel=canonical]').getAttribute('href'),/categoria-premium-rc\.html$/);await page.locator('#reset').click();assert.equal(await page.locator('#results .product').count(),34);
 await page.goto(base+'catalogo.html?q=excavdora');await page.locator('#results .product').first().waitFor();await page.goto(base);await page.locator('.v3-hero').waitFor();
 const retired=['SCY-16303','NO.628E'];
 for(const s of retired){assert.ok(!products.some(p=>p.sku===s));assert.ok(!fs.readFileSync('sitemap.xml','utf8').includes('/p-'+s+'.html'));assert.ok(!fs.readFileSync('index.html','utf8').includes('/p-'+s+'.html'));}
 await page.evaluate(()=>{localStorage.setItem('rt_cart_v1',JSON.stringify({'SCY-16303':2,'NO.628E':1,'toString':2}));localStorage.setItem('rt_compare_v1',JSON.stringify(['SCY-16303','NO.628E']))});
 await page.goto(base+'catalogo.html');await page.locator('#results .product').first().waitFor();assert.equal(await page.locator('#results .product').count(),34);assert.equal(await page.locator('#cart-count').innerText(),'0');assert.equal(await page.locator('#comp-count').innerText(),'0');
 for(const s of retired){await page.goto(base+'catalogo.html?q='+encodeURIComponent(s));await page.locator('#empty-reset').waitFor();assert.equal(await page.locator('#results .product').count(),0);await page.goto(base+'p-'+s+'.html');await page.getByRole('heading',{name:'Producto no disponible'}).waitFor();assert.equal(await page.locator('[data-add]').count(),0);}
 await page.goto(base);await page.locator('.v3-hero').waitFor();

 await page.locator('.budget-options a').first().click();await page.locator('#results .product').first().waitFor();
 assert.equal(await page.locator('#max').inputValue(),'20000');
 assert.equal(await page.locator('#results .product').count(),products.filter(p=>p.precio<=20000).length);
 await page.locator('#global-q').fill('BC1043');await page.locator('#global-search button[type=submit]').click();await page.locator('#results .product').first().waitFor();assert.equal(await page.locator('#results .product').count(),1);
 await page.locator('#results .product-pic').click();await page.locator('.detail-copy h1').waitFor();assert.ok(page.url().endsWith('/p-BC1043.html'));
 await page.locator('[data-zoom]').click();assert.equal(await page.locator('#photo-dialog').evaluate(x=>x.open),true);await page.locator('[data-photo-step="1"]').click();assert.match(await page.locator('#zoom-count').innerText(),/^2 \//);await page.keyboard.press('Escape');await page.locator('#photo-dialog').waitFor({state:'hidden'});
 await page.locator('#detail-qty').fill('2');await page.locator('.detail-copy .actions [data-add]').click();await page.locator('#cart-drawer[open]').waitFor();assert.match(await page.locator('#drawer-summary').innerText(),/65[.,]980/);
 await page.locator('[data-drawer-sku="BC1043"][data-delta="1"]').click();assert.match(await page.locator('#drawer-summary').innerText(),/98[.,]970/);
 await page.locator('[data-drawer-sku="BC1043"][data-delta="0"]').click();assert.match(await page.locator('#drawer-title').innerText(),/\(0\)/);await page.locator('#drawer-notice [data-undo]').click();assert.match(await page.locator('#drawer-summary').innerText(),/98[.,]970/);

 await page.locator('#drawer-summary a[href="checkout.html"]').click();await page.locator('#checkout-form').waitFor();
 await page.locator('[name=telefono]').fill('abc');await page.locator('[name=telefono]').blur();assert.equal(await page.locator('[name=telefono]').getAttribute('aria-invalid'),'true');await page.locator('[name=nombre]').fill('Cliente prueba');await page.locator('[name=telefono]').fill('+56912345678');await page.locator('[name=modalidad]').selectOption({label:'Despacho a coordinar'});await page.locator('[name=region]').selectOption({label:'Valparaíso'});await page.locator('[name=comuna]').fill('Viña del Mar');
 await page.locator('[data-open-cart]').click();await page.locator('[data-drawer-sku="BC1043"][data-delta="-1"]').click();await page.locator('[data-close-drawer]').first().click();assert.equal(await page.locator('[name=nombre]').inputValue(),'Cliente prueba');assert.match(await page.locator('.order-layout .totals').innerText(),/65[.,]980/);
 await page.locator('#checkout-form button[type=submit]').click();const url=await page.evaluate(()=>window.__lastOrder);assert.ok(url.startsWith('https://wa.me/56966573795?text='));assert.match(decodeURIComponent(url),/BC1043/);assert.match(decodeURIComponent(url),/65[.,]980/);assert.match(decodeURIComponent(url),/Cliente prueba/);assert.equal(await page.locator('#wa-fallback').getAttribute('href'),url);
 for(const p of products){await page.goto(base+'p-'+encodeURIComponent(p.sku)+'.html');await page.locator('.detail-copy h1').waitFor();assert.equal(await page.locator('.detail-copy h1').innerText(),p.nombre)}
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base);await mobile.locator('.campaign-hero').waitFor();assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));assert.ok(await mobile.locator('.editorial-actions .btn').isVisible());await mobile.locator('.editorial-actions .editorial-secondary').click();await mobile.locator('#results .product').first().waitFor();assert.ok(mobile.url().includes('Premium'));await mobile.goto(base+'p-BC1043.html');await mobile.locator('.mobile-buy').waitFor({state:'visible'});assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
 await mobile.locator('.mobile-buy [data-add]').click();await mobile.locator('#cart-drawer[open]').waitFor();assert.ok(await mobile.locator('#cart-drawer').isVisible());
 assert.deepEqual(errors,[]);console.log('PASS: 34 active product pages, 160 active photos, retired SKU checks, search, budget, gallery, drawer, checkout WhatsApp (intercepted), mobile.');
 }catch(error){console.error(error);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
