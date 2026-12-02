/* Remotoys static storefront compiler. No runtime dependencies. */
const VERSION='4.0',BASE='https://pacemazza-spec.github.io/remotoys2/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n).toLocaleString('es-CL');
const productFile=p=>'p-'+encodeURIComponent(p.sku)+'.html';
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0')}
function generate(products,retired,js,css,render){
 if(!Array.isArray(products)||!products.length)throw Error('Catálogo vacío');
 const seen=new Set();const blocked=new Set([...retired.map(p=>p.sku),'SCY-16303','NO.628E']);
 for(const p of products){if(seen.has(p.sku)||blocked.has(p.sku)||!/^[A-Za-z0-9.-]+$/.test(p.sku)||!Number.isInteger(p.precio)||p.precio<=0||!p.imagenes?.length||!p.imagenes.every(x=>/^assets\/productos\/[A-Za-z0-9.-]+\.webp$/.test(x)))throw Error('SKU inválido o retirado: '+p.sku);seen.add(p.sku)}
 const data='window.PRODUCTOS = '+JSON.stringify(products).replace(/</g,'\\u003c')+';\n';
 const v=VERSION+'-'+hash(js+css+data),out={'data/productos.js':data};
 const keys=['sku','nombre','descripcion','precio','categoria','destacado','caracteristicas','incluye','imagenes','fuente','paginas','precio_bm','observacion'];
 const cell=v=>{let s=Array.isArray(v)?v.join(' | '):String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 out['data/productos.csv']='\ufeff'+[keys.join(';'),...products.map(p=>keys.map(k=>cell(p[k])).join(';'))].join('\r\n')+'\r\n';
 const hero=products.find(p=>p.sku==='NO.16106')||products[0],heroImage=hero.imagenes[1]||hero.imagenes[0];
 const font='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&amp;display=swap">';
 const pageDefs={
 index:['Vehículos a control remoto | Remotoys Chile','Explora '+products.length+' modelos de autos RC, buggies, maquinaria y vehículos premium. Solicita tu pedido por WhatsApp.'],
 catalogo:['Catálogo de productos RC | Remotoys','Explora vehículos radiocontrolados por categoría, precio, escala y características.'],
 producto:['Ficha de producto | Remotoys','Consulta las fotografías, características y precio de los productos Remotoys.'],
 carrito:['Carrito de compras | Remotoys','Revisa los productos y cantidades de tu pedido.'],
 checkout:['Finaliza tu pedido por WhatsApp | Remotoys','Coordina tu pedido de productos Remotoys por WhatsApp.'],
 comparador:['Compara vehículos RC | Remotoys','Compara características y precios de hasta tres modelos de vehículos a control remoto.'],
 nosotros:['Sobre Remotoys | Vehículos a control remoto','Conoce el catálogo especializado de Remotoys.'],
 contacto:['Contacto Remotoys | Atención por WhatsApp','Consulta modelos, disponibilidad, despacho y formas de pago por WhatsApp.']
 };
 const noscript='<noscript><style>[data-add],[data-buy],[data-quick],[data-compare],[data-command],.menu,.filters,.catalog-toolbar{display:none!important}.nav{display:flex!important;position:static!important;flex-wrap:wrap}.head{flex-wrap:wrap}.nav a{padding:4px}</style><p class="wrap notice">Activa JavaScript para utilizar el carrito, buscar y comparar. Puedes consultar las fichas y contactar por WhatsApp sin JavaScript.</p></noscript>';
 function make(page,p){
  const file=p?productFile(p):page+'.html',url=BASE+(page==='index'?'':file),title=p?p.nombre+' | Remotoys':pageDefs[page][0],desc=p?p.descripcion:pageDefs[page][1],image=p?p.imagenes[0]:heroImage;
  const indexable=!!p||['index','catalogo','nosotros','contacto'].includes(page);
  const pre=(page==='index'||p)?'<link rel="preload" as="image" href="'+esc(image)+'" fetchpriority="high">':'';
  let schema='';
  if(p){const data={'@context':'https://schema.org','@graph':[{'@type':'Product',name:p.nombre,sku:p.sku,description:p.descripcion,category:p.categoria,image:p.imagenes.map(x=>BASE+x),url},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Inicio',item:BASE},{'@type':'ListItem',position:2,name:'Catálogo',item:BASE+'catalogo.html'},{'@type':'ListItem',position:3,name:p.nombre,item:url}]}]};schema='<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>'}
  const s=render(page,p?{sku:p.sku}:{});let main=s.main||'<div class="page-head"><h1>'+esc(pageDefs[page][0].split(' | ')[0])+'</h1><p>Activa JavaScript para utilizar esta sección.</p><a class="btn secondary" href="catalogo.html">Ir al catálogo</a></div>';
  const hydrate=page==='index'||!!p?' data-prerender="'+page+'"':'';
  out[file]='<!doctype html>\n<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#303030"><meta name="remotoys-version" content="'+VERSION+'"><title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'">'+(!indexable?'<meta name="robots" content="noindex,follow">':'')+'<meta property="og:type" content="website"><meta property="og:site_name" content="Remotoys"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:image" content="'+esc(BASE+image)+'"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="assets/logo.png">'+font+pre+'<link rel="stylesheet" href="css/site.css?v='+v+'">'+schema+'</head><body'+(p?' data-sku="'+esc(p.sku)+'" class="product-page"':'')+' data-page="'+page+'"><a class="skip" href="#main">Saltar al contenido</a><div id="header">'+s.header+'</div><main id="main" class="wrap" tabindex="-1"'+hydrate+'>'+main+'</main><div id="footer">'+s.footer+'</div><div id="toast" class="toast" role="status" hidden></div>'+noscript+'<script defer src="data/productos.js?v='+v+'"></script><script defer src="js/site.js?v='+v+'"></script></body></html>\n';
 }
 for(const page of Object.keys(pageDefs))make(page);
 for(const p of products)make('producto',p);
 for(const p of retired){if(!/^[A-Za-z0-9.-]+$/.test(p.sku))throw Error('SKU retirado inválido');out[productFile(p)]='<!doctype html>\n<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><meta name="remotoys-version" content="'+VERSION+'"><title>Producto no disponible | Remotoys</title>'+font+'<link rel="stylesheet" href="css/site.css?v='+v+'"></head><body><main class="wrap"><div class="page-head"><a href="index.html"><img src="assets/logo.png" width="190" alt="Remotoys"></a><h1>Producto no disponible</h1><p>Este modelo está temporalmente fuera del catálogo por falta de stock.</p><a class="btn" href="catalogo.html">Explorar otros productos →</a></div></main></body></html>\n'}
 out['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['','catalogo.html','nosotros.html','contacto.html',...products.map(productFile)].map(p=>'<url><loc>'+esc(BASE+p)+'</loc></url>').join('\n')+'\n</urlset>\n';
 out['Remotoys_Demo.html']='<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0; url=index.html?v='+VERSION+'"><title>Remotoys</title></head><body><a href="index.html">Ir a la tienda actualizada</a></body></html>\n';
 return out;
}
module.exports={generate};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const products=JSON.parse(read('data/productos.json')),retired=JSON.parse(read('data/productos-retirados.json')),js=read('js/site.js'),css=read('css/site.css');
 for(const p of products)for(const i of p.imagenes)if(!fs.existsSync(path.join(root,i)))throw Error('Imagen ausente '+i);
 const w={PRODUCTOS:products,RT_BUILD:true};vm.runInNewContext(js,{window:w,document:{addEventListener(){}},localStorage:{getItem(){return null}},URLSearchParams,console});
 const out=generate(products,retired,js,css,w.RT_RENDER),check=process.argv.includes('--check'),changed=[];
 for(const [file,content] of Object.entries(out)){let old;try{old=read(file)}catch{}if(old!==content){changed.push(file);if(!check)fs.writeFileSync(path.join(root,file),content,'utf8')}}
 for(const file of fs.readdirSync(root).filter(f=>/^p-.*\.html$/.test(f)&&!Object.hasOwn(out,f))){changed.push(file);if(!check)fs.unlinkSync(path.join(root,file))}
 if(check&&changed.length){console.error('Archivos desincronizados: '+changed.join(', '));process.exitCode=1}else console.log((check?'Verificado: ':'Generado: ')+products.length+' SKU activos, '+Object.keys(out).length+' archivos.');
}
