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
for (const n of ['css/site.css','js/site.js','js/photo-review.js','js/live-catalog.js','js/motion.js','js/gift-engine.js','js/gift-assistant.js','vendor/anime/anime.esm.min.js','vendor/anime/LICENSE.md','assets/logo.png','assets/product-placeholder.svg','assets/logo-dark.png','assets/favicon-64.png','assets/campana/hero-remotoys.webp','assets/campana/hero-no16106-440.webp','assets/campana/hero-no16106-560.webp','assets/productos','data/productos.json','data/productos.js','admin/index.html','admin/admin.css','admin/admin.js','admin/catalog-review.js','admin/sku-import.js','admin/backup.js','admin/config.js','sitemap.xml','mayoristas/index.html','mayoristas/acceso.html','mayoristas/portal.js']) copy(n);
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
    content=content.replace(/<script src="js\/site\.js\?[^"]+"><\/script>/,m=>'<script src="js/storefront-config.js?v=7.9"></script><script src="js/live-catalog.js?v=7.9"></script>'+m.replace(/\?v=[^"]+/, '?v=11.7.0'));
  }
  if(n.endsWith('.html')&&content.includes('js/site.js?')){
    content=content.replace('<head>','<head><meta name="remotoys-guides" content="true">');
    content=content.replace('<script src="js/site.js?', '<script src="js/photo-review.js?v=11.7.0"></script><script src="js/site.js?');
    content=content.replace(/<link[^>]+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>/g,"");
  }
  if(n.endsWith('.html'))content=content.replace(/css\/site\.css\?v=[^"']+/g,'css/site.css?v=11.7.0');
  if (n === '404.html') content = content.replaceAll('/remotoys2/','/');
  if (n.endsWith('.html') && (!indexable || /^(?:carrito|checkout|comparador|producto|404)\.html$/.test(n))) {
    content = content.replace(/<meta name="robots"[^>]*>/gi,'');
    content = content.replace('<head>','<head><meta name="robots" content="noindex,nofollow">');
  }
  fs.writeFileSync(file,content);
}
fs.writeFileSync(path.join(out,'robots.txt'),indexable?'User-agent: *\nDisallow: /admin\nDisallow: /carrito.html\nDisallow: /checkout.html\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /admin\nDisallow: /carrito.html\nDisallow: /checkout.html\n\nSitemap: '+publicBase+'sitemap.xml\n':'User-agent: *\nDisallow: /\n');
const originalProducts = JSON.parse(fs.readFileSync(path.join(out,'data/productos.json'),'utf8'));
const review=require('../js/photo-review.js');
for(const p of originalProducts)for(const im of p.imagenes)if(!fs.existsSync(path.join(out,im)))throw Error('Missing original product asset '+im);
const products=originalProducts.map(review.apply);
fs.writeFileSync(path.join(out,'data/productos.json'),JSON.stringify(products,null,2)+'\n');
fs.writeFileSync(path.join(out,'data/productos.js'),'window.PRODUCTOS = '+JSON.stringify(products)+';\n');
if(products.some(p=>Object.hasOwn(p,'precio_bm')))throw Error('Reference price must not be published');

// Synchronize product HTML, SEO metadata and static catalog lists from the reviewed public snapshot.
// Live inventory, pricing and ordering continue to come from Supabase.
const escEditorial=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const editorialByPath=new Map(products.map(p=>['p-'+encodeURIComponent(p.sku)+'.html',p]));
function replaceRequired(html,pattern,value,label){
  if(!pattern.test(html))throw Error('Missing editorial template field: '+label);
  return html.replace(pattern,typeof value==='function'?value:()=>value);
}
for(const n of pages){
  const file=path.join(out,n);
  let html=fs.readFileSync(file,'utf8');
  html=html.replace(/data\/productos\.js\?v=[^"']+/g,'data/productos.js?v=11.7.0');
  html=html.replace(/(<meta name="remotoys-version" content=")[^"]+"/g,(_m,prefix)=>prefix+'11.7.0"');
  html=html.replace(/<a href="(p-[A-Za-z0-9.-]+\.html)"><b>[^<]*<\/b>/g,(full,url)=>{
    const p=editorialByPath.get(url);
    return p?'<a href="'+url+'"><b>'+escEditorial(p.nombre)+'</b>':full;
  });
  const p=editorialByPath.get(n);
  if(p){
    const name=escEditorial(p.nombre),desc=escEditorial(p.descripcion);
    const short=escEditorial(p.destacado+' Consulta precio, disponibilidad y despacho en Remotoys Chile.');
    html=replaceRequired(html,/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+short+'">',n+' description');
    html=replaceRequired(html,/<meta property="og:description" content="[^"]*">/,'<meta property="og:description" content="'+short+'">',n+' og description');
    html=replaceRequired(html,/<meta property="og:title" content="[^"]*">/,'<meta property="og:title" content="'+name+' | Remotoys">',n+' og title');
    html=replaceRequired(html,/<title>[^<]*<\/title>/,'<title>'+name+' | Remotoys</title>',n+' title');
    html=replaceRequired(html,/<h1>[^<]*<\/h1><p>[\s\S]*?<\/p>/,'<h1>'+name+'</h1><p>'+desc+'</p>',n+' product copy');
    html=replaceRequired(html,/<img width="480" src="[^"]+" alt="[^"]*"\s*\/?\s*>/,'<img width="480" src="'+escEditorial(p.imagenes[0])+'" alt="'+name+'">',n+' product image');
    html=replaceRequired(html,/<meta property="og:image" content="[^"]*">/,'<meta property="og:image" content="'+escEditorial(publicBase+p.imagenes[0])+'">',n+' OG image');
    html=replaceRequired(html,/<h2>Características<\/h2><ul>[\s\S]*?<\/ul>/,'<h2>Características</h2><ul>'+p.caracteristicas.map(x=>'<li>'+escEditorial(x)+'</li>').join('')+'</ul>',n+' specifications');
    html=replaceRequired(html,/<h2>Contenido de la caja<\/h2><ul>[\s\S]*?<\/ul>/,'<h2>Contenido de la caja</h2><ul>'+p.incluye.map(x=>'<li>'+escEditorial(x)+'</li>').join('')+'</ul>',n+' box contents');
    html=replaceRequired(html,/https:\/\/wa\.me\/56966573795\?text=[^"]+/,()=> 'https://wa.me/56966573795?text='+encodeURIComponent('Hola Remotoys, quisiera consultar por '+p.nombre+' (SKU '+p.sku+').'),n+' WhatsApp');
    html=replaceRequired(html,/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(_full,raw)=>{
      const ld=JSON.parse(raw);
      const product=ld['@graph'].find(x=>x['@type']==='Product'&&x.sku===p.sku);
      if(!product)throw Error('Missing structured product: '+p.sku);
      product.name=p.nombre;
      product.description=p.descripcion;
      product.image=p.imagenes.map(im=>publicBase+im);
      const breadcrumb=ld['@graph'].find(x=>x['@type']==='BreadcrumbList');
      if(breadcrumb?.itemListElement?.length)breadcrumb.itemListElement.at(-1).name=p.nombre;
      return '<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,'\\u003c')+'</script>';
    },n+' JSON-LD');
  }
  // Useful static navigation and product previews before the live API responds.
  // Cart and checkout intentionally keep their existing initialization.
  if(n!=='carrito.html'&&n!=='checkout.html'&&html.includes('js/site.js?')){
    html=html.replace('<div id="header"></div>','<div id="header"><div class="wrap retail-static-head"><a href="index.html" aria-label="Remotoys inicio"><img src="assets/logo.png" alt="Remotoys"></a><nav aria-label="Principal"><a href="catalogo.html">Productos</a><a href="contacto.html">Contacto</a><a href="carrito.html">Carrito</a></nav></div></div>');
    html=html.replace('<div id="footer"></div>','<div id="footer"><div class="wrap retail-static-footer"><a href="https://wa.me/56966573795">Atención por WhatsApp</a> · <a href="contacto.html">Despacho y pago</a></div></div>');
    if(liveStorefront)html=html.replace('<head>','<head><link rel="preconnect" href="https://coydlvqpjqoefzktuskj.supabase.co" crossorigin>');
    html=html.replace(/<div class="static-products">([\s\S]*?)<\/div>/g,(_all,links)=>{
      const items=[...links.matchAll(/<a href="(p-[A-Za-z0-9.-]+\.html)">[\s\S]*?<\/a>/g)].map(m=>editorialByPath.get(m[1])).filter(Boolean);
      if(!items.length)return _all;
      const cards=items.map(p=>'<a href="p-'+encodeURIComponent(p.sku)+'.html"><img src="'+escEditorial(p.imagenes[0])+'" alt="" loading="lazy" decoding="async"><b>'+escEditorial(p.nombre)+'</b></a>').join('');
      return '<p class="retail-static-note">Los precios y la disponibilidad se actualizan al cargar el catálogo.</p><div class="static-products retail-static-products">'+cards+'</div>';
    });
    if(p){
      html=html.replace('<img width="480"','<img class="retail-static-product-image" width="480"');
      html=html.replace(/<p class="price">[^<]*<\/p>/,'<p class="retail-static-note">Consultando precio y disponibilidad.</p>');
      html=html.replace('Precio de catálogo; disponibilidad, despacho y pago por confirmar.','Confirma el precio, el stock y el despacho antes de pagar.');
    }
    if(n==='contacto.html')html=html.replace('<main tabindex="-1" id="main" class="wrap"></main>','<main tabindex="-1" id="main" class="wrap"><h1>Contacto</h1><p>+56 9 6657 3795</p><a class="btn wa" href="https://wa.me/56966573795">Escríbenos por WhatsApp</a></main>');
  }
  fs.writeFileSync(file,html);
}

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
