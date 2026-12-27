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
// Google Search Console ownership file for https://remotoys.cl/ only.
if (indexable) {
  const verificationFile = 'google1c9122cf8c4f069e.html';
  fs.writeFileSync(path.join(out, verificationFile), 'google-site-verification: ' + verificationFile);
}
const copy = (name) => {
  const src = path.join(root, name), dest = path.join(out, name);
  if (!fs.existsSync(src)) throw new Error('Missing required public file: ' + name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
};
const pages = fs.readdirSync(root).filter(n => /^(?:index|catalogo|producto|carrito|checkout|comparador|nosotros|contacto|privacidad|terminos|cambios-devoluciones|despachos|404|p-[A-Za-z0-9.-]+|categoria-[a-z0-9-]+)\.html$/.test(n));
for (const n of pages) copy(n);
if(indexable)for(const asset of ["js/analytics.js","css/analytics.css"])copy(asset);
for (const n of ['css/site.css','css/home.css','js/site.js','js/photo-review.js','js/live-catalog.js','js/motion.js','js/gift-engine.js','js/gift-assistant.js','vendor/anime/anime.esm.min.js','vendor/anime/LICENSE.md','assets/logo.png','assets/logo-store.webp','assets/fonts','assets/product-placeholder.svg','assets/logo-dark.png','assets/favicon-64.png','assets/brand','favicon.ico','assets/campana/hero-remotoys.webp','assets/campana/hero-no16106-440.webp','assets/campana/hero-no16106-560.webp','assets/productos','data/productos.json','data/productos.js','admin/index.html','admin/admin.css','admin/admin.js','admin/catalog-review.js','admin/sku-import.js','admin/backup.js','admin/config.js','sitemap.xml','mayoristas/index.html','mayoristas/acceso.html','mayoristas/portal.js']) copy(n);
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
    content=content.replace(/<script src="js\/site\.js\?[^"]+"><\/script>/,m=>'<script src="js/storefront-config.js?v=7.9"></script><script src="js/live-catalog.js?v=12.0.0"></script>'+m.replace(/\?v=[^"]+/, '?v=13.3.0'));
  }
  if(n.endsWith('.html')&&content.includes('js/site.js?')){
    content=content.replace('<head>','<head><meta name="remotoys-guides" content="true">');
    content=content.replace('<script src="js/site.js?', '<script src="js/photo-review.js?v=13.2.0"></script><script src="js/site.js?');
    content=content.replace(/<link[^>]+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>/g,"");
  }
  if(indexable&&(content.includes('js/site.js?')||n==='privacidad.html')){
    content=content.replace('</head>','<link rel="stylesheet" href="css/analytics.css?v=1"></head>');
    if(n==='privacidad.html'){
      content=content.replace('</body>','<script defer src="js/analytics.js?v=1"></script></body>')
        .replace('<h2>Navegación y almacenamiento local</h2>','<section id="medicion"><h2>Medición opcional</h2><p>Si aceptas, Google Analytics utiliza cookies para medir visitas, productos vistos, uso del carrito e intentos de pedir por WhatsApp. Google recibe datos de navegación y del dispositivo. Puedes cambiar tu elección en este navegador en cualquier momento. Al rechazarla se detiene la medición futura.</p><p id="rt-preference" aria-live="polite"></p></section><h2>Navegación y almacenamiento local</h2>');
    }else{
      const endpoints=' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com';
      content=content.replace('script-src &#39;self&#39;;','script-src &#39;self&#39; https://www.googletagmanager.com;')
        .replace(/((?:img|connect)-src &#39;self&#39;[^;]*);/g,'$1'+endpoints+';')
        .replace('<script src="js/site.js?', '<script src="js/analytics.js?v=1"></script><script src="js/site.js?');
    }
  }
  if(n.endsWith('.html'))content=content.replace(/css\/site\.css\?v=[^"']+/g,'css/site.css?v=13.3.0');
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
// Queries served by existing canonical pages. Keep generated and shared titles aligned.
const searchCopy=new Map([
 ['index.html',['Remotoys Chile | Autos y maquinaria a control remoto','Tienda chilena de radiocontrol: autos RC, drift, camiones, excavadoras y lanchas. Compara modelos, precios y características. Coordina tu pedido por WhatsApp.']],
 ['catalogo.html',['Catálogo RC: autos, camiones y maquinaria','Explora autos a control remoto, drift, camiones, excavadoras y lanchas RC. Filtra por precio y funciones; consulta tu modelo por WhatsApp.']],
 ['categoria-autos-rc.html',['Autos a control remoto y drift en Chile','Compara autos de drift, modelos acrobáticos y deportivos RC. Revisa la escala, las funciones del control y el precio de cada auto.']],
 ['categoria-camiones-rc.html',['Camiones a control remoto en Chile','Elige entre camiones tolva, transportadores y carros de bomberos a control remoto. Revisa escalas, accesorios y precios.']],
 ['categoria-construccion-rc.html',['Maquinaria a control remoto y grúas RC','Compara excavadoras, grúas y cargadores frontales. Revisa qué partes se mueven, cuántos canales tiene cada control y cuánto cuesta cada modelo.']],
 ['categoria-premium-rc.html',['Autos RC 4×4, buggies y monster trucks','Explora vehículos a control remoto para tierra y pista. Compara tracción, suspensión y escala antes de elegir tu modelo RC.']],
 ['categoria-lanchas-rc.html',['Lanchas a control remoto en Chile','Compara lanchas deportivas a control remoto. Revisa el largo del casco, las características del motor y los accesorios de cada modelo.']],
 ['categoria-robots-rc.html',['Perros robot y juguetes interactivos RC','Conoce el perro robot a control remoto. Revisa sus movimientos, luces, sonidos y lo que incluye la caja.']],
 ['categoria-tablets-lcd.html',['Pizarras LCD para dibujar con lápiz','Revisa las fotos, el tamaño de pantalla y los accesorios de la pizarra LCD para dibujar y borrar sin usar papel.']]
]);
for(const n of pages){
  const file=path.join(out,n);
  let html=fs.readFileSync(file,'utf8');
  html=html.replace(/data\/productos\.js\?v=[^"']+/g,'data/productos.js?v=12.0.0');
  html=html.replace(/(<meta name="remotoys-version" content=")[^"]+"/g,(_m,prefix)=>prefix+'13.3.0"');
  html=html.replace(/<a href="(p-[A-Za-z0-9.-]+\.html)"><b>[^<]*<\/b>/g,(full,url)=>{
    const p=editorialByPath.get(url);
    return p?'<a href="'+url+'"><b>'+escEditorial(p.nombre)+'</b>':full;
  });
  // Retired categories keep their noindex placeholder after a catalog rename.
  if(searchCopy.has(n)&&html.includes('js/site.js?')){
    const [title,description]=searchCopy.get(n);
    const heading=escEditorial(n==='index.html'?title:title+' | Remotoys');
    html=replaceRequired(html,/<title>[^<]*<\/title>/,'<title>'+heading+'</title>',n);
    for(const [key,value] of [['property="og:title"',heading],['property="og:description"',escEditorial(description)],['name="description"',escEditorial(description)]]){
      html=replaceRequired(html,new RegExp('<meta '+key+' content="[^"]*">'),'<meta '+key+' content="'+value+'">',n);
    }
  }
  const p=editorialByPath.get(n);
  if(p){
    const name=escEditorial(p.nombre),desc=escEditorial(p.descripcion);
    const searchTitle=escEditorial(p.nombre+' · '+p.sku+' | Remotoys');
    const short=escEditorial(p.nombre+'. '+p.destacado);
    html=replaceRequired(html,/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+short+'">',n+' description');
    html=replaceRequired(html,/<meta property="og:description" content="[^"]*">/,'<meta property="og:description" content="'+short+'">',n+' og description');
    html=replaceRequired(html,/<meta property="og:title" content="[^"]*">/,'<meta property="og:title" content="'+searchTitle+'">',n+' og title');
    html=replaceRequired(html,/<title>[^<]*<\/title>/,'<title>'+searchTitle+'</title>',n+' title');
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
  // Render the final storefront template after the SEO snapshot and discovery build.
  if(liveStorefront&&html.includes('js/site.js?'))html=html.replace('<head>','<head><link rel="preconnect" href="https://coydlvqpjqoefzktuskj.supabase.co" crossorigin>');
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
require('./search-presence.cjs').enhance({out,publicBase,indexable,products});
require('./prerender-storefront.cjs').prerender(out,pages,products).then(()=>console.log('Vercel output: '+pages.length+' storefront pages, '+products.length+' products, admin shell. Indexable: '+indexable)).catch(e=>{console.error(e);process.exitCode=1});
