'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),cp=require('node:child_process');
const {chromium}=require('playwright');
const env={...process.env};delete env.VERCEL_ENV;delete env.REMOTOYS_SITE_URL;
cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env,stdio:'inherit'});
const root=path.resolve('dist'),pages=['nosotros.html','contacto.html','terminos.html','cambios-devoluciones.html','despachos.html','privacidad.html'];
const legal=['terminos.html','cambios-devoluciones.html','despachos.html','privacidad.html'];
const company='Inversiones Bravo Mazzari SpA',rut='77.807.613-6';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{const file=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))throw Error('path');const actual=fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;res.writeHead(200,{'Content-Type':types[path.extname(actual)]||'application/octet-stream'});fs.createReadStream(actual).pipe(res)}catch{res.writeHead(404);res.end('not found')}});
(async()=>{let browser;try{
 for(const route of pages){const h=fs.readFileSync(path.join(root,route),'utf8');assert.ok(h.includes(company)&&h.includes(rut),route+' seller identity');assert.ok(h.includes('rel="canonical"'));assert.match(h,/noindex,nofollow/);}
 for(const route of legal){const h=fs.readFileSync(path.join(root,route),'utf8');assert.match(h,/<main id="main"/);assert.ok(h.includes('wa.me/56966573795'));assert.ok(!h.includes('js/site.js?'),route+' must work without JS/catalog');for(const target of pages)assert.ok(h.includes('href="'+target+'"'),route+' missing '+target);}
 for(const route of ['nosotros.html','contacto.html','terminos.html','privacidad.html']){const h=fs.readFileSync(path.join(root,route),'utf8');assert.ok(h.includes('Av. Providencia 2330, D21, Providencia, Santiago, Chile'),route+' tax address');assert.ok(h.includes('mailto:inversionesbravomazzari@gmail.com'),route+' official email');}
 assert.match(fs.readFileSync(path.join(root,'despachos.html'),'utf8'),/domicilio tributario no es una dirección de entrega o retiro/);
 const warranty=fs.readFileSync(path.join(root,'cambios-devoluciones.html'),'utf8');assert.match(warranty,/seis meses/);assert.match(warranty,/10 días desde la recepción/);assert.match(warranty,/90 días/);assert.match(warranty,/45 días/);
 if(process.argv.includes("--static-only")){console.log("PASS: legal routes, company identification, navigation and statutory warranty/retract text in built HTML.");return;}
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch();
 for(const width of [1440,1024,768,390,320]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const route of pages){const response=await page.goto(base+route);assert.equal(response.status(),200,route);await page.locator('main h1').waitFor();await page.evaluate(()=>document.fonts.ready);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),route+' overflow at '+width);assert.match(await page.locator('main').innerText(),route==='despachos.html'||route==='cambios-devoluciones.html'?/WhatsApp/:route==='nosotros.html'||route==='contacto.html'||route==='terminos.html'||route==='privacidad.html'?new RegExp(company):/./);assert.ok(await page.locator('a[href="terminos.html"]').count());}
   await page.addInitScript(()=>localStorage.setItem('rt_cart_v1',JSON.stringify({'9008D':1})));
   await page.goto(base+'checkout.html');await page.locator('#checkout-form').waitFor();
   for(const target of legal)assert.ok(await page.locator('#checkout-form a[href="'+target+'"]').isVisible(),target+' unavailable before request');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'checkout overflow at '+width);
   assert.equal(errors.length,0,errors.join('\n'));
   await page.close();
 }
 const nojs=await browser.newContext({javaScriptEnabled:false});const page=await nojs.newPage();for(const target of legal){await page.goto(base+target);assert.ok(await page.locator('main h1').isVisible());assert.ok(await page.locator('main a[href="contacto.html"]').count());}
 await nojs.close();
 console.log('PASS: seller identity, all 6 informational routes, checkout legal links, no-JS policies, 1440/1024/768/390/320 responsive layout.');
 }catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
