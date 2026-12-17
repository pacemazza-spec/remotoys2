'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const build=mode=>require('node:child_process').execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env:{...process.env,VERCEL_ENV:mode,REMOTOYS_SITE_URL:'https://remotoys.cl/'}});
const base='https://remotoys.cl/';
const products=require('../data/productos.json').map(x=>({...x,disponibilidad:'available'}));
(async()=>{
 build('preview');
 assert.ok(!fs.existsSync('dist/js/analytics.js'));
 build('production');
 for(const path of ['admin/index.html','mayoristas/index.html'])assert.doesNotMatch(fs.readFileSync('dist/'+path,'utf8'),/analytics\.js/);
 const browser=await chromium.launch();
 try{
 for(const width of [390,768,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:850}});
  page.setDefaultTimeout(6000);
  let tags=0;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.href.startsWith(base)){
    const path='dist'+u.pathname;
    return fs.existsSync(path)?r.fulfill({path}):r.abort();
   }
   if(u.hostname==='www.googletagmanager.com'){
    tags++;
    assert.equal(u.searchParams.get('id'),'G-FYJ1FYKW4J');
    assert.equal(u.searchParams.get('l'),'rtGoogle');
    return r.fulfill({contentType:'application/javascript',body:'/* intercepted */'});
   }
   if(u.hostname.endsWith('.supabase.co')){
    if(r.request().method()==='POST'&&u.pathname.endsWith('/rt_commercial_quote')){
     const subtotal=products.find(x=>x.sku==='BC1043').precio;
     return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{subtotal,discount:0,discount_status:'none',code:null,campaign:null,billable_kg:7.5,shipping_status:'quoted',shipping:3000,total:subtotal+3000}});
    }
    if(r.request().method()==='POST'&&u.pathname.endsWith('/rt_submit_web_request'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:r.request().postDataJSON().p_id});
    const data=u.pathname.endsWith('/rt_storefront_catalog')?products:[];
    return r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'},json:data});
   }
   return r.abort();
  });
  const go=async()=>{await page.goto(base+'p-BC1043.html?utm_content=PRIVATE');await page.waitForSelector('body[data-rt-state=ready]')};
  const events=()=>page.evaluate(()=>window.rtGoogle.filter(x=>x[0]==='event').map(x=>x[1]));
  await go();
  assert.equal(tags,0);
  assert.ok(await page.locator('.rt-measure').evaluate(x=>x.getBoundingClientRect().right<=innerWidth));
  if(width===768){
   await page.locator('.rt-measure').getByText('Rechazar').click();
   await go();assert.equal(tags,0);assert.equal(await page.locator('.rt-measure').count(),0);
   await page.goto(base+'privacidad.html');await page.getByText('Aceptar',{exact:true}).click();await go();
  }else await page.locator('.rt-measure').getByText('Aceptar').click();
  await page.waitForFunction(()=>window.rtGoogle?.length>2);
  assert.deepEqual(await events(),['view_item']);
  await page.locator('.detail-copy .actions [data-add]').click();
  await page.locator('#cart-drawer[open]').waitFor();
  assert.equal(tags,1);
  assert.deepEqual(await events(),['view_item','add_to_cart','view_cart']);
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(window.rtGoogle)),/PRIVATE/);
  await page.locator('#drawer-summary a[href="checkout.html"]').click();
  await page.locator('#checkout-form').waitFor();
  assert.deepEqual(await events(),['begin_checkout']);
  await page.locator('[name=modalidad]').selectOption({label:'Despacho a coordinar'});
  await page.locator('[name=region]').selectOption({label:'Valparaíso'});
  await page.locator('[name=comuna]').fill('Viña del Mar');
  await page.getByText("Cotización calculada.",{exact:true}).waitFor();
  await page.evaluate(()=>{window.open=()=>null});
  await page.locator('#checkout-form button[type=submit]').click();
  await page.locator('#wa-fallback').waitFor({state:'visible'});
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(window.rtGoogle)),/Viña del Mar|Valparaíso|wa.me|PRIVATE/);
  assert.deepEqual(await events(),['begin_checkout','whatsapp_order_request']);
  await page.goto(base+'privacidad.html');
  await page.getByText('Rechazar',{exact:true}).click();
  await go();assert.equal(tags,2);assert.deepEqual(errors,[]);
  await page.close();console.log('PASS consent, events, revocation',width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
