'use strict';
(()=>{
 const cfg=window.RT_STOREFRONT_CONFIG;if(!cfg)return;
 const origin=cfg.supabaseUrl,headers={apikey:cfg.publishableKey},staged=/^assets\/productos\/UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$/,asset=/^assets\/productos\/[A-Za-z0-9._-]+[.]webp$/;
 const arr=x=>Array.isArray(x)&&x.every(y=>typeof y==='string');
 function validate(rows){
  if(!Array.isArray(rows)||rows.length>1000)throw Error('invalid catalog');
  const seen=new Set();
  return rows.map(p=>{
   if(!p||typeof p.sku!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(p.sku)||seen.has(p.sku.toUpperCase())||!Number.isInteger(p.precio)||p.precio<=0||!['available','sold_out','unknown'].includes(p.disponibilidad)||!['nombre','descripcion','destacado','categoria'].every(k=>typeof p[k]==='string')||!arr(p.caracteristicas)||!arr(p.incluye)||!arr(p.imagenes)||p.imagenes.length<1||p.imagenes.length>12||!p.imagenes.every(x=>asset.test(x)))throw Error('invalid product');
   seen.add(p.sku.toUpperCase());return Object.fromEntries(['sku','nombre','descripcion','destacado','precio','categoria','caracteristicas','incluye','imagenes','disponibilidad'].map(k=>[k,p[k]]));
  });
 }
 async function json(path,options={}){
  const res=await fetch(origin+path,{...options,headers:{...headers,...options.headers},cache:'no-store',credentials:'omit',redirect:'error',signal:options.signal||AbortSignal.timeout(4500)});
  if(!res.ok)throw Error('catalog unavailable');return res.json();
 }
 async function load({images=true}={}){
  const rows=validate(await json('/rest/v1/rpc/rt_storefront_catalog'));
  if(!images)return rows;
  const names=[...new Set(rows.flatMap(p=>p.imagenes).filter(x=>staged.test(x)).map(x=>x.slice(17)))],urls=new Map();
  if(names.length)try{
   const result=await json('/storage/v1/object/sign/rt-catalog-drafts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({paths:names,expiresIn:3600})});
   for(const entry of Array.isArray(result)?result:[]){
    const signed=entry.signedURL||entry.signedUrl;if(!names.includes(entry.path)||typeof signed!=='string')continue;
    const expected='/storage/v1/object/sign/rt-catalog-drafts/'+entry.path;
    const url=new URL(signed.startsWith('/object/sign/')?'/storage/v1'+signed:signed,origin);
    if(url.origin===origin&&url.pathname===expected&&url.searchParams.has('token'))urls.set(entry.path,url.href);
   }
  }catch{}
  return rows.map(p=>({...p,imagenes:p.imagenes.map(x=>staged.test(x)?urls.get(x.slice(17))||'assets/product-placeholder.svg':x)}));
 }
 async function loadCategories(){
  const rows=await json('/rest/v1/rpc/rt_storefront_categories',{signal:AbortSignal.timeout(1800)});
  const pattern=/^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$/;
  if(!Array.isArray(rows)||rows.length>300)throw Error('invalid categories');
  const cats=rows.map(r=>{if(!r||!['name','title','description','alt'].every(k=>typeof r[k]==='string')||!Number.isInteger(r.sort)||(r.banner!==null&&!pattern.test(r.banner)))throw Error('invalid category');return {name:r.name,title:r.title,description:r.description,alt:r.alt,sort:r.sort,banner:r.banner}});
  const paths=[...new Set(cats.map(c=>c.banner).filter(Boolean))],urls=new Map();
  if(paths.length)try{
   const result=await json('/storage/v1/object/sign/rt-category-banners',{signal:AbortSignal.timeout(1800),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({paths,expiresIn:3600})});
   for(const e of Array.isArray(result)?result:[]){const signed=e.signedURL||e.signedUrl;if(!paths.includes(e.path)||typeof signed!=='string')continue;const u=new URL(signed.startsWith('/object/sign/')?'/storage/v1'+signed:signed,origin);if(u.origin===origin&&u.pathname==='/storage/v1/object/sign/rt-category-banners/'+e.path&&u.searchParams.has('token'))urls.set(e.path,u.href)}
  }catch{}
  return cats.map(c=>({...c,banner:urls.get(c.banner)||null}));
 }
 async function loadHome(){
 const v=await json('/rest/v1/rpc/rt_storefront_home',{signal:AbortSignal.timeout(1400)});
 if(!v||typeof v!=='object'||Array.isArray(v))return {};
 const out={};for(const key of ['title','lead','cta','hero_sku','feature_sku'])if(typeof v[key]==='string'&&v[key].length<=400)out[key]=v[key];
 if(Number.isInteger(v.hero_photo)&&v.hero_photo>=0&&v.hero_photo<12)out.hero_photo=v.hero_photo;
 if(Array.isArray(v.featured_skus)&&v.featured_skus.length<=12&&v.featured_skus.every(x=>typeof x==='string'&&x.length<=64))out.featured_skus=v.featured_skus;
 if(Array.isArray(v.sections)&&v.sections.length<=5&&new Set(v.sections).size===v.sections.length&&v.sections.every(x=>['categories','campaign','budget','featured','assistance'].includes(x)))out.sections=v.sections;
 if(typeof v.hero_banner==='string'&&/^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$/.test(v.hero_banner)&&typeof v.hero_banner_alt==='string'&&v.hero_banner_alt.length<=160){try{const result=await json('/storage/v1/object/sign/rt-category-banners',{signal:AbortSignal.timeout(1400),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({paths:[v.hero_banner],expiresIn:3600})});const e=result.find(x=>x.path===v.hero_banner),signed=e?.signedURL||e?.signedUrl;if(typeof signed==='string'){const u=new URL(signed.startsWith('/object/sign/')?'/storage/v1'+signed:signed,origin);if(u.origin===origin&&u.pathname==='/storage/v1/object/sign/rt-category-banners/'+v.hero_banner&&u.searchParams.has('token')){out.hero_banner_url=u.href;out.hero_banner_alt=v.hero_banner_alt}}}catch{}}
 return out;
 }
 async function quote(params){
 const q=await json('/rest/v1/rpc/rt_commercial_quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
 if(!q||!Number.isSafeInteger(q.subtotal)||q.subtotal<=0||!Number.isSafeInteger(q.discount)||q.discount<0||q.discount>q.subtotal||!['none','applied','invalid'].includes(q.discount_status)||(q.shipping!==null&&(!Number.isSafeInteger(q.shipping)||q.shipping<0))||(q.shipping===null?q.total!==null:q.total!==q.subtotal-q.discount+q.shipping))throw Error('invalid quote');
 if(q.billable_kg!==undefined&&q.billable_kg!==null&&(!Number.isFinite(q.billable_kg)||q.billable_kg<=0))throw Error('invalid weight');
 return q;
 }
 async function submitRequest(params){const r=await json('/rest/v1/rpc/rt_submit_web_request',{signal:AbortSignal.timeout(1600),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});return r===params.p_id?r:null}
 // Fetch the initial snapshot while the deferred storefront bundle is still downloading.
 // Other consumers (including the gift assistant) keep their on-demand load.
 const initial=document.body?.dataset.rtSsr==='true'
   ? load().then(rows=>({rows}),error=>({error})) : null;
 window.RTLiveCatalog=Object.freeze({initial,load,validate,loadCategories,loadHome,quote,submitRequest});
})();
