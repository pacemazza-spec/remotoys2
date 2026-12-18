'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.cwd(),products=JSON.parse(fs.readFileSync('data/productos.json','utf8')),a=products[0].sku,b=products[1].sku;
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rt_cart_v1')||'{}'));
 const link=s=>base+'carrito.html?items='+encodeURIComponent(s);
 await page.goto(link(a+':2,'+b+':3'));await page.locator('.cart-row').first().waitFor();assert.deepEqual(await read(),{[a]:2,[b]:3});assert.equal(await page.locator('.cart-row').count(),2);assert.equal(await page.locator('[data-qty="'+a+'"]').inputValue(),'2');assert.equal(await page.locator('[data-qty="'+b+'"]').inputValue(),'3');assert.ok(!page.url().includes('items='));await page.reload();await page.locator('.cart-row').first().waitFor();assert.deepEqual(await read(),{[a]:2,[b]:3});
 for(const invalid of [a+':0',a+':100',a+':2,'+a+':1','__proto__:1','NOT-A-REAL-SKU:1',a+':1:1']){await page.goto(link(invalid));await page.getByText('No se pudo cargar el carrito compartido.',{exact:false}).waitFor();assert.deepEqual(await read(),{[a]:2,[b]:3})}
 page.once('dialog',d=>d.dismiss());await page.goto(link(a+':1'));await page.getByText('Se conservó tu carrito anterior.').waitFor();assert.deepEqual(await read(),{[a]:2,[b]:3});
 page.once('dialog',d=>d.accept());await page.goto(link(b+':4'));await page.getByText('Carrito compartido cargado.',{exact:false}).waitFor();assert.deepEqual(await read(),{[b]:4});
 await page.locator('.totals a[href="checkout.html"]').click();await page.locator('#checkout-form').waitFor();assert.equal(await page.locator('.checkout-products').evaluate(e=>e.open),false);await page.locator('.checkout-products summary').click();assert.match(await page.locator('.totals').innerText(),new RegExp(b.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')));assert.deepEqual(errors,[]);
 console.log('PASS: share link, validation, duplicate and malformed input rejection, preserve/replace, persistence and checkout.');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
