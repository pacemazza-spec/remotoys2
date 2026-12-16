'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.cwd(),products=JSON.parse(fs.readFileSync('data/productos.json','utf8')),p=products[0];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep))throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';browser=await chromium.launch();
 fs.mkdirSync('audit-results/motion',{recursive:true});
 for(const width of [1440,1024,768,390,320]){
  const mobile=width<=390,ctx=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:width===320?'reduce':'no-preference'});
  const page=await ctx.newPage(),errors=[],requests=[];
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.addInitScript(()=>{window.open=u=>{window.__order=u;return null}});
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
  const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow at '+width+' '+page.url());
  await page.goto(base);await page.locator('.collection-index').waitFor();await overflow();
  assert.equal(await page.locator('.campaign-hero .editorial-copy').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','hero copy must inherit the light panel background');
  const contrast=await page.locator('.campaign-hero .editorial-copy h1').evaluate(el=>{
    const luminance=color=>{
      const channels=color.match(/[\d.]+/g).slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
      return channels.reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    };
    const fg=luminance(getComputedStyle(el).color);
    let parent=el;
    while(parent && getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)') parent=parent.parentElement;
    const bg=parent?luminance(getComputedStyle(parent).backgroundColor):1;
    return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
  });
  assert.ok(contrast>=4.5,'hero title contrast '+contrast);
  await page.screenshot({path:'audit-results/motion/home-'+width+'.png'});
  if(mobile){await page.locator('#menu').click();assert.equal(await page.locator('#menu').getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#menu').getAttribute('aria-label'),'Cerrar menú');await page.locator('#menu').click();assert.equal(await page.locator('#menu').getAttribute('aria-expanded'),'false')}
  await page.goto(base+'catalogo.html');await page.locator('#results .product').first().waitFor();
  await page.locator('#search').fill(p.sku);await page.waitForFunction(()=>document.querySelectorAll('#results .product').length===1);
  await page.locator('.rt-search-clear').click();assert.equal(await page.locator('#search').inputValue(),'');assert.equal(await page.locator('#results .product').count(),products.length);
  const cmp=page.locator('.product [data-compare]').first();await cmp.click();assert.equal(await cmp.getAttribute('aria-pressed'),'true');assert.match(await cmp.innerText(),/Comparando/);await cmp.click();assert.equal(await cmp.getAttribute('aria-pressed'),'false');
  await overflow();await page.screenshot({path:'audit-results/motion/catalog-'+width+'.png'});
  await page.goto(base+'p-'+encodeURIComponent(p.sku)+'.html');await page.locator('.detail-copy h1').waitFor();
  if(await page.locator('[data-thumb]').count()>1){await page.locator('[data-thumb]').nth(1).click();assert.match(await page.locator('#photo-count').innerText(),/^2\s*\//)}
  await overflow();await page.screenshot({path:'audit-results/motion/product-'+width+'.png'});
  await page.locator('#detail-qty').fill('2');await page.locator('.detail-copy .actions [data-add]').click();await page.locator('#cart-drawer[open]').waitFor();
  assert.equal(await page.locator('#cart-count').textContent(),'2');assert.equal(await page.locator('#drawer-notice .rt-toast-check').count(),1);
  await page.locator('[data-drawer-sku][data-delta="1"]').first().click();assert.equal(await page.locator('#cart-count').textContent(),'3');
  await page.locator('[data-drawer-sku][data-delta="0"]').first().click();assert.equal(await page.locator('#cart-count').textContent(),'0');
  await page.locator('#drawer-notice [data-undo]').click();assert.equal(await page.locator('#cart-count').textContent(),'3');
  await page.locator('#drawer-summary a[href="checkout.html"]').click();await page.locator('#checkout-form').waitFor();
  await page.locator('#checkout-form [type=submit]').click();assert.equal(await page.locator('[name=region]').getAttribute('aria-invalid'),'true');
  await page.locator('[name=region]').selectOption({label:'Valparaíso'});await page.locator('[name=comuna]').fill('Viña del Mar');await overflow();
  await page.screenshot({path:'audit-results/motion/checkout-'+width+'.png'});
  await page.locator('#checkout-form [type=submit]').click();const link=await page.evaluate(()=>window.__order);assert.ok(link.startsWith('https://wa.me/'));assert.ok(decodeURIComponent(link).includes(p.sku));assert.ok(decodeURIComponent(link).includes('Cant.: 3'));
  assert.equal(await page.locator('#wa-fallback').getAttribute('href'),link);
  assert.equal(requests.filter(x=>x.includes('/vendor/anime/')).length,0);assert.deepEqual(errors,[]);
  if(width===320)assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);
  console.log('PASS: '+width+'px motion, cart, undo, comparison, search, validation, WhatsApp intercepted and no overflow / Anime requests');
  await ctx.close();
 }
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();
