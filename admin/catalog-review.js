'use strict';
function reviewCatalog(published,backoffice){
  if(!Array.isArray(published)||!Array.isArray(backoffice))throw Error("Catálogo inválido");
  const index=(rows)=>{const result=new Map();for(const row of rows){if(typeof row.sku!=="string"||!row.sku.trim()||result.has(row.sku))throw Error("SKU inválido o duplicado");result.set(row.sku,row)}return result};
  const original=index(published),current=index(backoffice),changes=[],issues=[];
  const fields=[["nombre","nombre","Nombre"],["descripcion","description","Descripción"],["destacado","highlight","Destacado"],["precio","precio","Precio"],["categoria","categoria","Categoría"],["caracteristicas","features","Características"],["incluye","included","Contenido"],["imagenes","imagenes","Fotografías"]];
  const categorySlug=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const slugs=new Map();
  const list=x=>Array.isArray(x)&&x.every(y=>typeof y==="string");
  for(const [sku,p] of current){
    const old=original.get(sku);
    if(p.active!==true&&p.active!==false){issues.push({sku,message:"Estado desconocido."});continue}
    if(!p.active){if(old)changes.push({sku,kind:"Retiro propuesto",name:p.nombre,fields:["Estado"],beforePrice:old.precio,afterPrice:null});continue}
    if(!/^[A-Za-z0-9._-]+$/.test(sku)||!String(p.nombre??"").trim()||!String(p.description??"").trim()||!Number.isInteger(p.precio)||p.precio<=0||!list(p.features)||!list(p.included))issues.push({sku,message:"Datos obligatorios o formatos inválidos."});
    if(!list(p.imagenes)||p.imagenes.length===0||new Set(p.imagenes).size!==p.imagenes.length||!p.imagenes.every(x=>/^assets\/productos\/[A-Za-z0-9._-]+\.webp$/.test(x)))issues.push({sku,message:"Fotografías faltantes, repetidas o incompatibles con la tienda estática."});
    const slug=categorySlug(p.categoria??"");
    if(!slug)issues.push({sku,message:"Categoría inválida."});
    else if(slugs.has(slug)&&slugs.get(slug)!==p.categoria)issues.push({sku,message:"Colisión de URL de categoría."});
    else slugs.set(slug,p.categoria);
    if(!old){changes.push({sku,kind:"Alta propuesta",name:p.nombre,fields:["Nuevo SKU"],beforePrice:null,afterPrice:p.precio});continue}
    const diff=fields.filter(([a,b])=>JSON.stringify(old[a]??null)!==JSON.stringify(p[b]??null)).map(x=>x[2]);
    if(diff.length)changes.push({sku,kind:"Modificación",name:p.nombre,fields:diff,beforePrice:old.precio,afterPrice:p.precio});
  }
  for(const [sku,p] of original)if(!current.has(sku)){changes.push({sku,kind:"Ausente en backoffice",name:p.nombre,fields:["Revisar origen"],beforePrice:p.precio,afterPrice:null});issues.push({sku,message:"SKU público ausente en backoffice; no interpretar como retiro."})}
  if(!backoffice.some(p=>p.active===true))issues.push({sku:"Catálogo",message:"No hay productos activos."});
  return {changes,issues,publishedCount:published.length,activeCount:backoffice.filter(p=>p.active===true).length};
}
function snapshotRows(snapshot){
 if(!snapshot||!Array.isArray(snapshot.products)||!Array.isArray(snapshot.inactive_skus))throw Error('Instantánea inválida');
 return [...snapshot.products.map(p=>({sku:p.sku,nombre:p.nombre,description:p.descripcion,highlight:p.destacado,precio:p.precio,categoria:p.categoria,features:p.caracteristicas,included:p.incluye,imagenes:p.imagenes,active:true})),...snapshot.inactive_skus.map(sku=>({sku,active:false}))];
}
function makePublication(published,snapshot,baseSha){
 if(!/^[a-f0-9]{64}$/.test(baseSha))throw Error('Base de publicación inválida');
 const result=reviewCatalog(published,snapshotRows(snapshot));
 if(result.issues.length)throw Error('Resuelve las alertas del catálogo antes de exportar.');
 const previous=new Map(published.map(p=>[p.sku,p]));
 const fields=['sku','nombre','descripcion','destacado','precio','categoria','caracteristicas','incluye','imagenes'];
 const sourceFields=['fuente','paginas','precio_bm','observacion'];
 const products=snapshot.products.map(p=>{
  const row=Object.fromEntries(fields.map(k=>[k,p[k]]));
  for(const k of sourceFields)if(previous.has(p.sku)&&Object.hasOwn(previous.get(p.sku),k))row[k]=previous.get(p.sku)[k];
  return row;
 });
 // Preserve the approved ordering for existing products; add new SKUs deterministically.
 const ranks=new Map(published.map((p,i)=>[p.sku,i]));
 products.sort((a,b)=>(ranks.get(a.sku)??Infinity)-(ranks.get(b.sku)??Infinity)||a.sku.localeCompare(b.sku,'en'));
 const removed=published.filter(p=>snapshot.inactive_skus.includes(p.sku)).map(p=>p.sku);
 return {schema:'remotoys-publication-v1',base_sha256:baseSha,products,removed,assets:[]};
}
reviewCatalog.snapshotRows=snapshotRows;
reviewCatalog.makePublication=makePublication;
if(typeof module!=='undefined'&&module.exports)module.exports=reviewCatalog;
else window.RTReviewCatalog=reviewCatalog;
