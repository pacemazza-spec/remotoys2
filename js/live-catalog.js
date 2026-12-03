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
  const res=await fetch(origin+path,{...options,headers:{...headers,...options.headers},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4500)});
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
 window.RTLiveCatalog=Object.freeze({load,validate});
})();
