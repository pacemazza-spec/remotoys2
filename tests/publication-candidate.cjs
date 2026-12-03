'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict'),review=require('../admin/catalog-review.js');
const root=process.cwd(),raw=fs.readFileSync('data/productos.json','utf8'),base=JSON.parse(raw),sha=crypto.createHash('sha256').update(raw).digest('hex');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rt-candidate-')),dir=path.join(tmp,'repo'),branch='test-publication-'+process.pid,packet=path.join(tmp,'candidate.json');let added=false;
const git=(...a)=>cp.execFileSync('git',a,{cwd:root,stdio:'inherit'});
try{
 const removed=['NO.16106','9502E','BC1043'].filter(s=>base.some(p=>p.sku===s));let products=base.filter(p=>!removed.includes(p.sku)).map(p=>({...p,categoria:p.categoria==='Premium RC'?'Especiales RC':p.categoria}));
 if(!products.length)products=base.slice();const sample=products[0];if(!products.some(p=>p.sku==='TEST-CANDIDATE'))products.push({...sample,sku:'TEST-CANDIDATE',nombre:'Producto de prueba no publicar',precio:12345});
 const pack=review.makePublication(base,{products,inactive_skus:removed.filter(s=>!products.some(p=>p.sku===s))},sha);fs.writeFileSync(packet,JSON.stringify(pack));
 git('worktree','add','-b',branch,dir,'HEAD');added=true;
 const run=(script,...args)=>cp.execFileSync(process.execPath,[script,...args],{cwd:dir,stdio:'inherit',env:{...process.env,NODE_PATH:path.join(root,'node_modules')}});
 run('scripts/prepare-publication.cjs',packet);run('scripts/prepare-publication.cjs',packet,'--apply');
 for(const sku of pack.removed){const tombstone=fs.readFileSync(path.join(dir,'p-'+encodeURIComponent(sku)+'.html'),'utf8');assert.ok(tombstone.includes('noindex'));assert.ok(!tombstone.includes('data-add'));assert.ok(!fs.readFileSync(path.join(dir,'sitemap.xml'),'utf8').includes('/p-'+sku+'.html'))}
 run('scripts/sync-catalog.cjs','--check');run('scripts/build-vercel.cjs');run('tests/storefront-dynamic.cjs');
 console.log('PASS: candidate import, actual regenerated storefront, retirement, category rename and new fixture SKU without production changes.');
}finally{if(added){git('worktree','remove','--force',dir);git('branch','-D',branch)}fs.rmSync(tmp,{recursive:true,force:true})}
