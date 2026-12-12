// Build only public storefront assets for Vercel; do not expose repo internals.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const oldBase = 'https://pacemazza-spec.github.io/remotoys2/';
const configured = process.env.REMOTOYS_SITE_URL?.trim();
let publicBase = process.env.VERCEL_ENV === 'production' ? 'https://remotoys.cl/' : oldBase;
if (configured) {
  const url = new URL(configured);
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('REMOTOYS_SITE_URL must be an HTTPS origin');
  }
  publicBase = url.origin + '/';
}
const indexable = process.env.VERCEL_ENV === 'production' && publicBase === 'https://remotoys.cl/';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const copy = (name) => {
  const src = path.join(root, name), dest = path.join(out, name);
  if (!fs.existsSync(src)) throw new Error('Missing required public file: ' + name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
};
const pages = fs.readdirSync(root).filter(n => /^(?:index|catalogo|producto|carrito|checkout|comparador|nosotros|contacto|privacidad|404|p-[A-Za-z0-9.-]+|categoria-[a-z0-9-]+)\.html$/.test(n));
for (const n of pages) copy(n);
for (const n of ['css/site.css','js/site.js','js/live-catalog.js','js/motion.js','js/gift-engine.js','js/gift-assistant.js','vendor/anime/anime.esm.min.js','vendor/anime/LICENSE.md','assets/logo.png','assets/product-placeholder.svg','assets/logo-dark.png','assets/favicon-64.png','assets/campana/hero-remotoys.webp','assets/productos','data/productos.json','data/productos.js','admin/index.html','admin/admin.css','admin/admin.js','admin/catalog-review.js','admin/sku-import.js','admin/backup.js','admin/config.js','sitemap.xml','mayoristas/index.html','mayoristas/acceso.html','mayoristas/portal.js']) copy(n);
// Vercel may serve the directory index at /admin without a trailing slash.
// Anchor same-origin admin dependencies to the deployment root. The source
// HTML stays portable for GitHub Pages and local development.
const adminFile=path.join(out,'admin/index.html');
let adminHtml=fs.readFileSync(adminFile,'utf8');
for(const asset of ['admin.css','config.js','catalog-review.js','sku-import.js','backup.js','admin.js']){
 const attribute=asset.endsWith('.css')?'href':'src';
 const prefix=attribute+'="'+asset+'?';
 if(!adminHtml.includes(prefix))throw Error('Admin dependency missing: '+asset);
 adminHtml=adminHtml.replace(prefix,attribute+'="/admin/'+asset+'?');
}
fs.writeFileSync(adminFile,adminHtml);
// Hosted administrative access: public identifiers only, never privileged API keys.
fs.writeFileSync(path.join(out,'admin/config.js'),"// Remotoys hosted backoffice — public API identifiers only.\nwindow.RT_ADMIN_CONFIG = Object.freeze({\"supabaseUrl\":\"https://coydlvqpjqoefzktuskj.supabase.co\",\"publishableKey\":\"sb_publishable_GUmJDtzNk2B_gY9nIeYqPw_eciA-azQ\"});\n");
// Live catalog only on hosted deployments; repository and offline regression remain portable.
const liveStorefront=Boolean(process.env.VERCEL_ENV==='production'||process.env.VERCEL_ENV==='preview');
if(liveStorefront){
 const config=fs.readFileSync(path.join(out,'admin/config.js'),'utf8').replace('RT_ADMIN_CONFIG','RT_STOREFRONT_CONFIG');
 fs.writeFileSync(path.join(out,'js/storefront-config.js'),config);
}
for (const n of [...pages,'js/site.js','sitemap.xml']) {
  const file = path.join(out,n);
  let content = fs.readFileSync(file,'utf8').split(oldBase).join(publicBase);
  if(n.endsWith('.html')&&liveStorefront&&content.includes('js/site.js?')){
    content=content.replace('<head>','<head><meta name="remotoys-live-catalog" content="true">');
    content=content.replace('connect-src &#39;self&#39;;','connect-src &#39;self&#39; https://coydlvqpjqoefzktuskj.supabase.co;').replace('img-src &#39;self&#39; data:;','img-src &#39;self&#39; data: https://coydlvqpjqoefzktuskj.supabase.co;');
    content=content.replace(/<script src="js\/site\.js\?[^"]+"><\/script>/,m=>'<script src="js/storefront-config.js?v=7.9"></script><script src="js/live-catalog.js?v=7.9"></script>'+m.replace(/\?v=[^"]+/, '?v=10.0.0'));
  }
  if(n.endsWith('.html')&&content.includes('js/site.js?')){
    content=content.replace('<head>','<head><meta name="remotoys-guides" content="true">');
    content=content.replace("family=Archivo:ital,wght@0,400;0,500;0,600;0,700;1,700&amp;display=swap","family=Archivo:ital,wght@0,400;0,500;0,600;0,700;1,700&amp;family=Barlow+Condensed:wght@600;700;800&amp;display=swap");
  }
  if(n.endsWith('.html'))content=content.replace(/css\/site\.css\?v=[^"']+/g,'css/site.css?v=10.0.0');
  if (n === '404.html') content = content.replaceAll('/remotoys2/','/');
  if (n.endsWith('.html') && (!indexable || /^(?:carrito|checkout|comparador|producto|404)\.html$/.test(n))) {
    content = content.replace(/<meta name="robots"[^>]*>/gi,'');
    content = content.replace('<head>','<head><meta name="robots" content="noindex,nofollow">');
  }
  fs.writeFileSync(file,content);
}
fs.writeFileSync(path.join(out,'robots.txt'),indexable?'User-agent: *\nDisallow: /admin\nDisallow: /carrito.html\nDisallow: /checkout.html\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /admin\nDisallow: /carrito.html\nDisallow: /checkout.html\n\nSitemap: '+publicBase+'sitemap.xml\n':'User-agent: *\nDisallow: /\n');
const products = JSON.parse(fs.readFileSync(path.join(out,'data/productos.json'),'utf8'));
if(products.some(p=>Object.hasOwn(p,'precio_bm')))throw Error('Reference price must not be published');
for (const p of products) {
  if (!fs.existsSync(path.join(out,'p-'+encodeURIComponent(p.sku)+'.html'))) throw new Error('Missing product page '+p.sku);
  for (const im of p.imagenes) if (!fs.existsSync(path.join(out,im))) throw new Error('Missing product asset '+im);
}
require('./build-discovery.cjs').writeDiscovery({out,publicBase,indexable,products});
require('./build-agent-discovery.cjs').writeAgentDiscovery({out,publicBase,indexable,products,liveStorefront});
const landing=path.join(out,'mayoristas/index.html');
let wholesale=fs.readFileSync(landing,'utf8').replace('https://remotoys.cl/mayoristas/',publicBase+'mayoristas/');
if(!indexable)wholesale=wholesale.replace('<head>','<head><meta name="robots" content="noindex,nofollow">');
fs.writeFileSync(landing,wholesale);
const mapFile=path.join(out,'sitemap.xml');
fs.writeFileSync(mapFile,fs.readFileSync(mapFile,'utf8').replace('</urlset>','<url><loc>'+publicBase+'mayoristas/</loc></url>\n</urlset>'));
if(indexable)fs.appendFileSync(path.join(out,'llms.txt'),'\n## Venta mayorista\n- [Mayoristas]('+publicBase+'mayoristas/): acceso comercial aprobado; lista privada, 10 unidades combinables, IVA incluido.\n');
const homeFile=path.join(out,'index.html');
fs.writeFileSync(homeFile,fs.readFileSync(homeFile,'utf8').replace('</main>','<p class="b2b-public-link"><a href="mayoristas/">¿Compras para tu negocio? Venta mayorista →</a></p></main>'));
console.log('Vercel output: '+pages.length+' storefront pages, '+products.length+' products, admin shell. Indexable: '+indexable);
