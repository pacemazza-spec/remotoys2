(()=>{
 'use strict';
 if(location.origin!=='https://remotoys.cl'||window.rtGAReady)return;
 window.rtGAReady=true;
 const id='G-FYJ1FYKW4J',key='rt.analytics.v1';
 const read=()=>{try{return localStorage.getItem(key)}catch{return null}};
 const privacy=document.getElementById('rt-preference');
 function choose(value){
  try{localStorage.setItem(key,value)}catch{}
  if(value==='no'){
   window['ga-disable-'+id]=true;
   for(const cookie of ['_ga','_ga_FYJ1FYKW4J']){
    for(const domain of ['','; Domain=remotoys.cl'])document.cookie=cookie+'=; Max-Age=0; Path=/'+domain;
   }
  }
  if(privacy)privacy.textContent=value==='yes'?'Medición permitida':'Medición rechazada';
  else {notice.remove();if(value==='yes')start()}
 }
 function controls(root){
  for(const [value,label] of [['no','Rechazar'],['yes','Aceptar']]){
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   button.addEventListener('click',()=>choose(value));root.append(button);
  }
 }
 if(privacy){
  privacy.textContent=({yes:'Medición permitida',no:'Medición rechazada'})[read()]||'Sin elegir';
  controls(privacy.parentElement);return;
 }
 const notice=document.createElement('aside');
 let started=false;
 function start(){
  if(started)return;
  started=true;
  // Separate command queue from the local storefront events.
  window.rtGoogle=[];
  function send(){window.rtGoogle.push(arguments)}
  send('js',new Date());
  let referrer='';
  try{referrer=new URL(document.referrer).origin}catch{}
  send('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,
   page_location:location.origin+location.pathname,page_referrer:referrer});
  const allowed=new Set(['view_item','add_to_cart','view_cart','begin_checkout','whatsapp_order_request']);
  function forward({event,ecommerce}){
   if(allowed.has(event)&&ecommerce)send('event',event,{...ecommerce,send_to:id});
  }
  window.addEventListener('remotoys:event',e=>forward(e.detail));
  // On first consent only count the product still on screen.
  const product=window.dataLayer?.findLast?.(x=>x.event==='view_item');
  if(product)forward(product);
  const script=document.createElement('script');
  script.async=true;script.referrerPolicy='no-referrer';
  script.src='https://www.googletagmanager.com/gtag/js?id='+id+'&l=rtGoogle';
  document.head.append(script);
 }
 addEventListener('storage',e=>{if(e.key===key||e.key===null)window['ga-disable-'+id]=read()!=='yes'});
 addEventListener('pageshow',e=>{if(e.persisted&&read()!=='yes')window['ga-disable-'+id]=true});
 if(read()==='yes')start();
 else if(read()!=='no'){
  notice.className='rt-measure';notice.setAttribute('aria-label','Preferencias de medición');
  const copy=document.createElement('p');
  copy.textContent='¿Aceptas cookies de Google Analytics para medir visitas y uso del carrito? ';
  const link=document.createElement('a');link.href='privacidad.html#medicion';link.textContent='Privacidad';
  copy.append(link);notice.append(copy);controls(notice);document.body.append(notice);
 }
})();
