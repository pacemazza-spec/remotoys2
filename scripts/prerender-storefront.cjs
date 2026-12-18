'use strict';
// Reuse only the trusted local storefront template code at build time. No network, browser,
// user storage or remote credentials; HTML is rendered from the reviewed public snapshot.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
async function prerender(out,pages,products){
 const source=fs.readFileSync(path.join(out,'js/site.js'),'utf8'),script=new vm.Script(source,{filename:'site.js'});
 const snapshot=JSON.stringify(products);
 let total=0;
 for(const name of pages){
  const file=path.join(out,name);let html=fs.readFileSync(file,'utf8');
  if(!html.includes('js/site.js?'))continue;
  const body=html.match(/<body\b[^>]*>/)?.[0];if(!body)throw Error('Missing body '+name);
  const dataset={};for(const key of ['sku','category']){const m=body.match(new RegExp('data-'+key+'="([^"]*)"'));if(m)dataset[key]=m[1].replace(/&amp;/g,'&')}
  const location=new URL('https://remotoys.invalid/'+name),document={currentScript:null,body:{dataset},querySelector:q=>q.includes('remotoys-guides')?{}:null,addEventListener(){}};
  const window={PRODUCTOS:JSON.parse(snapshot),RT_PRERENDER:true,RTPhotoReview:require(path.join(out,'js/photo-review.js')),addEventListener(){}};
  const context=vm.createContext({window,document,location,URL,URLSearchParams,matchMedia:()=>({matches:false,addEventListener(){}}),localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null,setItem(){}},console});
  await script.runInContext(context,{timeout:1000});
  const r=window.RT_PRERENDER_RESULT;if(!r?.header||!r.main||!r.footer)throw Error('Missing initial layout '+name);
  const cls=['rt-storefront',...({index:['home-page'],producto:['product-page'],carrito:['cart-page'],checkout:['checkout-page']}[r.page]||[])].join(' ');
  html=html.replace(body,body.replace(/ class="[^"]*"/,'').replace(/>$/,' class="'+cls+'" data-rt-state="pending" data-rt-ssr="true">'));
  html=html.replace(/<div id="header">[\s\S]*?<\/div>(?=<main)/,()=>'<div id="header">'+r.header+'</div>');
  html=html.replace(/<main\b[^>]*id="main"[^>]*>[\s\S]*?<\/main>/,()=>'<main tabindex="-1" id="main" class="wrap">'+r.main+'</main>');
  html=html.replace(/<div id="footer">[\s\S]*?<\/div>(?=<div id="toast")/,()=>'<div id="footer">'+r.footer+'</div>');
  if(!html.includes('data-rt-state="pending"')||!html.includes(r.main))throw Error('Prerender substitution failed '+name);
  // Discover critical scripts and the actual first image during HTML transfer. Ordered defer
  // preserves the existing dependency order without blocking the first paint.
  const scripts=[];html=html.replace(/<script src="([^"]+)"><\/script>/g,(_m,src)=>{scripts.push('<script defer src="'+src+'"></script>');return ''});
  const firstImage=r.page==='producto'?r.main.match(/<img id="main-img"[^>]*src="([^"]+)"/):r.page==='catalogo'?(r.main.match(/<div class="category-banner-image"><img src="([^"]+)"/)||r.main.match(/<a class="product-pic"[^>]*><img[^>]*src="([^"]+)"/)):null;
  let preload=firstImage?'<link rel="preload" as="image" href="'+firstImage[1]+'" fetchpriority="high">':'';
  if(name==='catalogo.html'){const second=[...r.main.matchAll(/<a class="product-pic"[^>]*><img[^>]*src="([^"]+)"/g)][1];if(second)preload+='<link rel="preload" as="image" href="'+second[1]+'" fetchpriority="high">'}
  html=html.replace('</head>',()=>preload+scripts.join('')+'</head>');
  fs.writeFileSync(file,html);total++;
 }
 console.log('Prerender: '+total+' routes using the final retail templates.');
}
module.exports={prerender};
