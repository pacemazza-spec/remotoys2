'use strict';
// Search/brand signals live in static HTML; never depend on JavaScript or live stock.
const fs=require('node:fs'),path=require('node:path');
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unescape=s=>String(s??'').replace(/&(amp|lt|gt|quot|#39);/g,(_m,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[k]));
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const icon='assets/brand/remotoys-icon-192.png';
const primaryByPage={
 'index.html':'assets/productos/G03063R-01.webp', // clean view of the reviewed hero model
 'catalogo.html':'assets/productos/QH207-1D-01.webp', // high-resolution, clean representative model
 'categoria-construccion-rc.html':'assets/productos/QH207-1D-01.webp',
 'categoria-autos-rc.html':'assets/productos/G03063R-01.webp',
 'categoria-camiones-rc.html':'assets/productos/9008D-03.webp',
 'categoria-premium-rc.html':'assets/productos/NO.16106-01.webp'
};
const productFile=p=>'p-'+encodeURIComponent(p.sku)+'.html';
const getMeta=(html,key)=>unescape(html.match(new RegExp('<meta '+key+' content="([^"]*)"(?:\\s*\\/?)>','i'))?.[1]||'');
function setMeta(html,key,value){
 const tag='<meta '+key+' content="'+escape(value)+'">',re=new RegExp('<meta '+key+'[^>]*>','gi');
 return re.test(html)?html.replace(re,()=>tag):html.replace('</head>',()=>tag+'</head>');
}
function applyIcons(html,relative){
 html=html.replace(/<link\b[^>]*rel="(?:shortcut icon|icon|apple-touch-icon)"[^>]*>/gi,'');
 return html.replace('</head>',()=>'<link rel="icon" type="image/png" sizes="192x192" href="'+relative+icon+'"><link rel="apple-touch-icon" sizes="180x180" href="'+relative+'assets/brand/apple-touch-icon.png"></head>');
}
function enhance({out,publicBase,indexable,products}){
 const sitemapFile=path.join(out,'sitemap.xml'),sitemap=fs.readFileSync(sitemapFile,'utf8');
 const entries=[...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><\/url>/g)].map(m=>unescape(m[1]));
 const orgId=publicBase+'#organization',siteId=publicBase+'#website';
 const productByFile=new Map(products.map(p=>[productFile(p),p]));
 const imageAssets=new Set(products.flatMap(p=>p.imagenes));
 const imagesByUrl=new Map();
 const org={ '@type':'Organization','@id':orgId,name:'Remotoys',legalName:'Inversiones Bravo Mazzari SpA',taxID:'77.807.613-6',email:'inversionesbravomazzari@gmail.com',address:{'@type':'PostalAddress',streetAddress:'Av. Providencia 2330, D21',addressLocality:'Providencia',addressRegion:'Región Metropolitana de Santiago',addressCountry:'CL'},alternateName:'Remotoys Chile',url:publicBase,description:'Tienda chilena de vehículos y juguetes a control remoto. Los pedidos se coordinan por WhatsApp.',logo:{'@type':'ImageObject',url:publicBase+icon,width:192,height:192},areaServed:{'@type':'Country',name:'Chile'},contactPoint:{'@type':'ContactPoint',contactType:'customer service',telephone:'+56966573795',email:'inversionesbravomazzari@gmail.com',availableLanguage:'es',url:publicBase+'contacto.html'}};
 const site={'@type':'WebSite','@id':siteId,name:'Remotoys',alternateName:['Remotoys Chile','remotoys.cl'],url:publicBase,inLanguage:'es-CL',publisher:{'@id':orgId}};
 for(const url of entries){
  if(!url.startsWith(publicBase))throw Error('Unexpected sitemap origin '+url);
  const rel=url.slice(publicBase.length),file=rel.endsWith('/')||!rel?rel+'index.html':rel;
  const f=path.join(out,file);if(!fs.existsSync(f))throw Error('Missing sitemap page '+file);
  let html=fs.readFileSync(f,'utf8');
  if(indexable&&/<meta name="robots" content="[^"\n]*noindex/i.test(html))throw Error('Noindex route present in production sitemap: '+file);
  if(!indexable&&!/<meta name="robots" content="[^"\n]*noindex/i.test(html))throw Error('Preview indexing gate missing: '+file);
  // Read the already-generated, canonical metadata. Product and category names remain authoritative.
  const title=unescape(html.match(/<title>([^<]*)<\/title>/i)?.[1]);
  const desc=getMeta(html,'name="description"');
  const existingImage=getMeta(html,'property="og:image"');
  const existing=existingImage.startsWith(publicBase)?existingImage.slice(publicBase.length):'';
  const product=productByFile.get(file);
  const preferred=primaryByPage[file];
  // A curated image must belong to an active product. Fall back to a reviewed original.
  const image=preferred&&imageAssets.has(preferred)?preferred:product?.imagenes[0]||(imageAssets.has(existing)?existing:null);
  const imageUrl=image?publicBase+image:null;
  html=applyIcons(html,file.includes('/')?'../':'');
  if(indexable)html=setMeta(html,'name="robots"','index,follow,max-image-preview:large');
  html=setMeta(html,'property="og:site_name"','Remotoys');
  html=setMeta(html,'property="og:title"',title);
  html=setMeta(html,'property="og:description"',desc);
  html=setMeta(html,'property="og:url"',url);
  if(!getMeta(html,'property="og:type"'))html=setMeta(html,'property="og:type"','website');
  html=setMeta(html,'name="twitter:title"',title);
  html=setMeta(html,'name="twitter:description"',desc);
  if(imageUrl){
   html=setMeta(html,'property="og:image"',imageUrl);
   const alt=products.find(p=>p.imagenes.includes(image))?.nombre||title;
   html=setMeta(html,'property="og:image:alt"',alt);
   html=setMeta(html,'name="twitter:card"','summary_large_image');
   html=setMeta(html,'name="twitter:image"',imageUrl);
   html=setMeta(html,'name="twitter:image:alt"',alt);
   imagesByUrl.set(url,product?product.imagenes:[image]);
  }
  const ldRegex=/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  const blocks=[...html.matchAll(ldRegex)];
  const nodes=blocks.flatMap(b=>{const d=JSON.parse(b[1]);return d['@graph']||[Object.fromEntries(Object.entries(d).filter(([k])=>k!=='@context'))]});
  // Keep the original graph and enrich the existing nodes, not competing Website declarations.
  let graph=nodes.map(n=>n['@type']==='Organization'?org:n['@type']==='WebSite'?site:n);
  if(file==='index.html'){
   if(!graph.some(n=>n['@type']==='Organization'))graph.push(org);
   if(!graph.some(n=>n['@type']==='WebSite'))graph.push(site);
  }
  const originalPage=graph.find(n=>['WebPage','CollectionPage','AboutPage','ContactPage'].includes(n['@type']));
  const prodNode=graph.find(n=>n['@type']==='Product');
  const pageType=file==='catalogo.html'?'CollectionPage':file==='nosotros.html'?'AboutPage':file==='contacto.html'?'ContactPage':'WebPage';
  const page=originalPage||{'@type':pageType};
  Object.assign(page,{'@id':url+'#page',url,name:title,description:desc,inLanguage:'es-CL',isPartOf:{'@id':siteId},publisher:{'@id':orgId}});
  if(imageUrl)page.primaryImageOfPage={'@type':'ImageObject','@id':url+'#primaryimage',url:imageUrl,contentUrl:imageUrl};
  if(prodNode){
   if(!product||prodNode.sku!==product.sku||!Number.isSafeInteger(product.precio)||product.precio<=0)throw Error('Invalid product snippet price '+file);
   // The offer equals the visible, published catalog price. Availability is independent:
   // the static catalog has no confirmed inventory, so never assert stock here.
   // The live storefront replaces the price after its catalog RPC succeeds.
   prodNode.offers={'@type':'Offer',url,priceCurrency:'CLP',price:product.precio};
   page.mainEntity={'@id':prodNode['@id']};prodNode.mainEntityOfPage={'@id':page['@id']};
  }
  if(file==='index.html')page.about={'@id':orgId};
  if(file==='catalogo.html')page.mainEntity={'@type':'ItemList',itemListElement:products.map((p,i)=>({'@type':'ListItem',position:i+1,url:publicBase+productFile(p)}))};
  if(!originalPage)graph.push(page);
  if(file==='catalogo.html'&&!graph.some(n=>n['@type']==='BreadcrumbList'))graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Inicio',item:publicBase},{'@type':'ListItem',position:2,name:'Catálogo',item:url}]});
  const ld='<script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':graph})+'</script>';
  html=html.replace(ldRegex,'').replace('</head>',()=>ld+'</head>');
  fs.writeFileSync(f,html);
 }
 // Crawlers receive direct, reviewed product image URLs (not thumbnails, private assets or invented variants).
 if(indexable){
  const withImages=sitemap.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">').replace(/<url><loc>([^<]+)<\/loc><\/url>/g,(_full,loc)=>'<url><loc>'+loc+'</loc>'+[...new Set(imagesByUrl.get(unescape(loc))||[])].map(im=>'<image:image><image:loc>'+escape(publicBase+im)+'</image:loc></image:image>').join('')+'</url>');
  fs.writeFileSync(sitemapFile,withImages);
 }
}
module.exports={enhance};
