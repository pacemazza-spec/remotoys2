'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const run=(mode,url)=>{const env={...process.env,VERCEL_ENV:mode};delete env.REMOTOYS_SITE_URL;if(url)env.REMOTOYS_SITE_URL=url;cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env,stdio:'inherit'});};
const read=p=>fs.readFileSync('dist/'+p,'utf8');
const verificationFile='google1c9122cf8c4f069e.html';
try{run('preview','https://remotoys.cl/');assert.match(read('robots.txt'),/Disallow: \//);assert.match(read('index.html'),/noindex,nofollow/);
assert.ok(!fs.existsSync('dist/'+verificationFile));
run('production');assert.match(read('robots.txt'),/Sitemap: https:\/\/remotoys\.cl\/sitemap\.xml/);assert.match(read('index.html'),/rel="canonical" href="https:\/\/remotoys\.cl\/"/);assert.doesNotMatch(read('index.html'),/name="robots" content="noindex/);assert.doesNotMatch(read('p-BC1043.html'),/name="robots" content="noindex/);for(const p of ['admin/index.html','checkout.html','carrito.html','comparador.html','producto.html','404.html'])assert.match(read(p),/noindex,nofollow/);
assert.equal(read(verificationFile),'google-site-verification: '+verificationFile);assert.ok(!read('sitemap.xml').includes(verificationFile));
const source=JSON.parse(fs.readFileSync('data/productos.json','utf8')),review=require('../js/photo-review.js'),published=JSON.parse(read('data/productos.json'));assert.deepEqual(published,source.map(review.apply));for(const p of published){const original=source.find(x=>x.sku===p.sku);assert.deepEqual({...p,imagenes:original.imagenes},original);assert.ok(p.imagenes.every(im=>original.imagenes.includes(im)&&fs.existsSync('dist/'+im)));assert.deepEqual(review.apply(p),p)}assert.ok(JSON.parse(read('data/productos.json')).every(p=>!Object.hasOwn(p,'precio_bm')));assert.ok(!read('data/productos.js').includes('"precio_bm"'));
run('production','https://example.invalid/');assert.match(read('index.html'),/noindex,nofollow/);console.log('PASS: canonical indexing gate, private/transactional routes excluded, publication baseline intact');
}finally{run('preview')}