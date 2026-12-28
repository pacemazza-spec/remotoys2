'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env:{...process.env,VERCEL_ENV:'preview'},stdio:'inherit'});
const products=JSON.parse(fs.readFileSync('data/productos.json')),review=require('../js/photo-review.js'),read=sku=>fs.readFileSync(path.join('dist','p-'+sku+'.html'),'utf8'),escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const p of products){
 const h=read(p.sku),r=review.apply(p);
 for(const item of [p.descripcion,...p.incluye])assert.ok(h.includes(escape(item)),p.sku+' content missing');
 assert.ok(h.includes('class="rt-spec-table"')&&h.includes('class="rt-box-contents"'));
 const metrics=h.match(/<dl class="detail-metrics">(.*?)<\/dl>/)?.[1]||'', labels=[...metrics.matchAll(/<dt>(.*?)<\/dt>/g)].map(m=>m[1]);assert.equal(new Set(labels).size,labels.length,p.sku+' duplicate metric labels');
 const channels=metrics.match(/<dd>(\d+) canales<\/dd>/)?.[1];if(channels)assert.ok(!metrics.includes('<dd>'+channels+' funciones</dd>'),p.sku+' duplicate control values');
 assert.ok(h.includes('src="'+r.imagenes[0]+'"'),p.sku+' reviewed image retained');
 const story=h.match(/<div class="rt-story-photo"><img src="([^"]+)"/)?.[1];if(story)assert.ok(r.imagenes.includes(story)&&story!==r.imagenes[0],p.sku+' story photo must be same model and not first');assert.equal(story,review.story(r),p.sku+' curated photo');
 for(const src of r.imagenes){const tile=review.tile(r,src);assert.ok(tile&&fs.existsSync(path.join('dist',tile.src)));assert.equal(p.imagenes[tile.index],src);assert.ok(h.includes('--rt-tiles:'+tile.count+';--rt-tile:'+tile.index));}
 assert.ok(h.includes('data-detail-step="-1"')&&h.includes('data-detail-step="1"'));
 assert.match(h,/data-add="[^"]+" data-detail="1" disabled/,'pending state cannot buy');
}
for(const sku of ['BC1045','BC1057']){const m=read(sku).match(/<dl class="detail-metrics">(.*?)<\/dl>/)[1];assert.match(m,/<dd>9 canales<\/dd>/);assert.doesNotMatch(m,/<dd>9 funciones<\/dd>/);assert.match(m,/<dd>2,4 GHz<\/dd>/);}
assert.match(read('9008D'),/<dd>11 canales<\/dd>/);assert.doesNotMatch(read('9008D'),/<dd>24 canales<\/dd>/);
for(const sku of ['BC1043','BC1045','BC1047']){
 const p=products.find(x=>x.sku===sku),entry=review.supplement[sku],base=entry.base.map(n=>'assets/productos/'+sku+'-'+n+'.webp'),extra=entry.extra.map(n=>'assets/productos/'+sku+'-'+n+'.webp');
 assert.deepEqual(review.apply({...p,imagenes:base}).imagenes,review.apply(p).imagenes,'unchanged live gallery receives approved supplements');
 const changed={...p,imagenes:['https://example.invalid/custom.webp',...base.slice(1)]};assert.ok(extra.every(src=>!review.apply(changed).imagenes.includes(src)),'CMS replaces gallery without resurrecting supplemental media');
 assert.match(read(sku),/Fotos adicionales: Catálogo (BM|Yeshin)/);
}
const home=fs.readFileSync('dist/index.html','utf8'),thumbs=[...home.matchAll(/src="(assets\/productos\/thumbs\/[^"]+)"/g)].map(x=>x[1]);
assert.match(home,/data-add="NO.C100S" aria-label="[^"]+" disabled/,'pending card visibly reserves add without enabling it');
assert.match(home,/class="editorial-photo campaign-art catalog-photo merch-hero" href="p-G03063R.html"/);
assert.doesNotMatch(home,/<article class="product" data-rt-key="(?:BC1043|SG116PRO|NO.16106|8054E)"/,'old out-of-stock editorial defaults must not appear as cards');
assert.match(home,/max=25000[^>]*><span>Hasta<\/span> <strong>\$25\.000<\/strong>/);
assert.doesNotMatch(home,/class="btn product-view"[^>]*>Ver modelo/);
assert.equal(thumbs.length,5);assert.match(home,/assets\/productos\/cards\/G03063R-01.webp/);assert.match(home,/assets\/productos\/cards\/V555-06.webp/);for(const t of thumbs){assert.ok(fs.existsSync(path.join('dist',t)));assert.ok(fs.statSync(path.join('dist',t)).size<fs.statSync(path.join('dist',t.replace('/thumbs/','/'))).size);}
assert.ok(fs.statSync('dist/assets/logo-store.webp').size<fs.statSync('dist/assets/logo.png').size);
for(const [name] of Object.entries(review.cardVariants)){const source='assets/productos/'+name,variant=review.card(source);assert.notEqual(source,variant);assert.ok(fs.statSync('dist/'+variant).size<fs.statSync('dist/'+source).size)}
const galleryBytes=products.reduce((n,p)=>n+fs.statSync('dist/assets/productos/gallery-strips/'+p.sku+'.webp').size,0),originalBytes=products.reduce((n,p)=>n+p.imagenes.reduce((sum,img)=>sum+fs.statSync('dist/'+img).size,0),0);
assert.ok(galleryBytes<originalBytes*.2,'gallery tile byte budget');
assert.equal(review.card('https://example.invalid/BC1043-01.webp'),'https://example.invalid/BC1043-01.webp');
assert.equal(review.tile(products[0],'https://example.invalid/test.webp'),null);
assert.match(read('9008D'),/id="companion-title">Modelos a escala 1:24</);assert.match(read('9008D'),/class="rt-companion" href="p-BC1043.html"/);
assert.doesNotMatch(read('S1'),/id="companion-title"/);
console.log('PASS: curated media, '+Object.keys(review.cardVariants).length+' smaller cards, '+products.length+' exact gallery strips and matching-scale companions.');
console.log('PASS: '+products.length+' product stories, actual reviewed photos, box contents, quantity controls, pending order safety and 7 optimized collection images.');
