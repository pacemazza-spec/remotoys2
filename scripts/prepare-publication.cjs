'use strict';
// Validate before changing files. Run from a clean development branch, never main.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const review=require('../admin/catalog-review.js');
function validate(pack,raw,retired,exists){
 const base=JSON.parse(raw),hash=crypto.createHash('sha256').update(raw).digest('hex');
 if(!pack||pack.schema!=='remotoys-publication-v1'||pack.base_sha256!==hash||!Array.isArray(pack.products)||!Array.isArray(pack.removed)||!Array.isArray(pack.assets))throw Error('Paquete inválido o catálogo base desactualizado');
 const canonical=review.makePublication(base,{products:pack.products,inactive_skus:pack.removed},hash);
 if(JSON.stringify(pack.products)!==JSON.stringify(canonical.products)||JSON.stringify(pack.removed)!==JSON.stringify(canonical.removed))throw Error('Paquete contiene campos no autorizados o retiros no reconocidos');
 if(pack.products.some(p=>retired.some(r=>String(r.sku).toUpperCase()===p.sku.toUpperCase())))throw Error('SKU retirado permanentemente');
 const used=new Set(pack.products.flatMap(p=>p.imagenes)),assetMap=new Map();let bytes=0;
 for(const asset of pack.assets){
  if(!asset||!/^assets\/productos\/UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(asset.path)||!used.has(asset.path)||assetMap.has(asset.path)||typeof asset.base64!=='string'||asset.base64.length>2796204)throw Error('Archivo inválido o innecesario');
  const b=Buffer.from(asset.base64,'base64');if(b.toString('base64')!==asset.base64||b.length<12||b.length>2097152||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.readUInt32LE(4)+8!==b.length)throw Error('WebP inválido');
  bytes+=b.length;if(bytes>20*1024*1024)throw Error('Paquete supera 20 MB');assetMap.set(asset.path,b);
 }
 for(const p of used)if(!exists(p)&&!assetMap.has(p))throw Error('Archivo faltante: '+p);
 // Existing artwork and editorial home need an explicit redesign before removing their curated SKUs.
 const pinned=['NO.16106','9502E','NO.18101-G','RC-18A','QH207-1D','BC1043'];
 if(pinned.some(s=>base.some(p=>p.sku===s)&&!pack.products.some(p=>p.sku===s)))throw Error('La portada y las pruebas actuales requieren revisar un SKU destacado antes de retirarlo');
 for(const cat of ['Premium RC','Autos RC','Construcción RC'])if(base.some(p=>p.categoria===cat)&&!pack.products.some(p=>p.categoria===cat))throw Error('La portada requiere revisar la categoría destacada: '+cat);
 return {products:canonical.products,removed:canonical.removed,assets:assetMap};
}
if(require.main===module){
 try{
  const filename=process.argv[2];if(!filename||filename.startsWith('--'))throw Error('Uso: node scripts/prepare-publication.cjs paquete.json [--apply]');
  if(fs.statSync(filename).size>30*1024*1024)throw Error('Paquete demasiado grande');
  const plan=validate(JSON.parse(fs.readFileSync(filename,'utf8')),read('data/productos.json'),JSON.parse(read('data/productos-retirados.json')),p=>fs.existsSync(path.join(root,p)));
  console.log(JSON.stringify({active:plan.products.length,removed:plan.removed,newImages:plan.assets.size},null,2));
  if(!process.argv.includes('--apply')){console.log('Validación de paquete completada. No se modificaron archivos.');process.exit(0)}
  const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  const branch=git('branch','--show-current');if(!branch||['main','master','production'].includes(branch)||git('status','--porcelain'))throw Error('Usa una rama de desarrollo limpia');
  const old=JSON.parse(read('data/productos.json'));
  for(const [p,b] of plan.assets){const dest=path.join(root,p);if(fs.existsSync(dest)&&!fs.readFileSync(dest).equals(b))throw Error('Conflicto de imagen: '+p)}
  for(const [p,b] of plan.assets){const dest=path.join(root,p);if(!fs.existsSync(dest))fs.writeFileSync(dest,b,{flag:'wx'})}
  fs.writeFileSync(path.join(root,'data/productos.json'),JSON.stringify(plan.products,null,2)+'\n');
  cp.execFileSync(process.execPath,['scripts/sync-catalog.cjs'],{cwd:root,stdio:'inherit'});
  // Retired temporarily: prevent outdated prices or order CTAs from remaining accessible.
  const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const tombstone='<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>Catálogo actualizado | Remotoys</title><link rel="stylesheet" href="css/site.css"></head><body><main class="wrap"><h1>Producto o categoría no disponible</h1><p>Consulta el catálogo vigente.</p><a href="catalogo.html">Ver catálogo</a></main></body></html>\n';
  for(const sku of plan.removed)fs.writeFileSync(path.join(root,'p-'+encodeURIComponent(sku)+'.html'),tombstone);
  const cats=new Set(plan.products.map(p=>slug(p.categoria)));
  for(const cat of new Set(old.map(p=>slug(p.categoria))))if(!cats.has(cat))fs.writeFileSync(path.join(root,'categoria-'+cat+'.html'),tombstone);
  cp.execFileSync(process.execPath,['scripts/sync-catalog.cjs','--check'],{cwd:root,stdio:'inherit'});
  console.log('Candidato preparado localmente. Revisa git diff y ejecuta CI antes de cualquier despliegue. No se realizó push.');
 }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports=validate;
