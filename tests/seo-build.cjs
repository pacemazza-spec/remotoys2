'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const run=(mode,url)=>{const env={...process.env,VERCEL_ENV:mode};delete env.REMOTOYS_SITE_URL;if(url)env.REMOTOYS_SITE_URL=url;cp.execFileSync(process.execPath,['scripts/build-vercel.cjs'],{env,stdio:'inherit'});};
const read=p=>fs.readFileSync('dist/'+p,'utf8');
try{run('preview','https://remotoys.cl/');assert.match(read('robots.txt'),/Disallow: \//);assert.match(read('index.html'),/noindex,nofollow/);
run('production');assert.match(read('robots.txt'),/Sitemap: https:\/\/remotoys\.cl\/sitemap\.xml/);assert.match(read('index.html'),/rel="canonical" href="https:\/\/remotoys\.cl\/"/);assert.doesNotMatch(read('index.html'),/name="robots" content="noindex/);assert.doesNotMatch(read('p-BC1043.html'),/name="robots" content="noindex/);for(const p of ['admin/index.html','checkout.html','carrito.html','comparador.html','producto.html','404.html'])assert.match(read(p),/noindex,nofollow/);
assert.equal(read('data/productos.json'),fs.readFileSync('data/productos.json','utf8'));assert.ok(JSON.parse(read('data/productos.json')).every(p=>!Object.hasOwn(p,'precio_bm')));assert.ok(!read('data/productos.js').includes('"precio_bm"'));
run('production','https://example.invalid/');assert.match(read('index.html'),/noindex,nofollow/);console.log('PASS: canonical indexing gate, private/transactional routes excluded, publication baseline intact');
}finally{run('preview')}