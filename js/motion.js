// Remotoys V4.5. Animation is progressive enhancement: no commerce state is written here.
import { animate, stagger } from '../vendor/anime/anime.esm.min.js';
const media=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement;
const active=new Map(),seen=new WeakSet(),photoTokens=new WeakMap();
let observer;
const mobile=()=>matchMedia('(max-width:760px)').matches;
const allowed=()=>!media.matches&&!document.hidden;
const visible=el=>{const b=el.getBoundingClientRect();return b.width>0&&b.height>0&&b.bottom>0&&b.top<innerHeight+40&&b.right>0&&b.left<innerWidth};
const config={ease:'out(3)',micro:180,card:280,dialog:320,hero:520};
function stop(el){const rec=active.get(el);if(!rec)return;active.delete(el);try{rec.animation?.cancel()}finally{el.style.transform=rec.transform;el.style.opacity=rec.opacity}}
function run(el,props,duration=config.card,delay=0){
 if(!el?.isConnected||!allowed())return;
 stop(el);
 const rec={transform:el.style.transform,opacity:el.style.opacity,animation:null};active.set(el,rec);
 try{rec.animation=animate(el,{...props,duration,delay,ease:config.ease,onComplete:()=>queueMicrotask(()=>{if(active.get(el)===rec)stop(el)})})}catch{stop(el)}
}
function reveal(el,delay=0){run(el,{translateY:[mobile()?7:11,0],opacity:[0.88,1]},config.card,delay)}
function capture(container){
 if(!container||!allowed())return null;
 const map=new Map();
 for(const el of container.querySelectorAll('.product,.drawer-row')){
  stop(el);const key=el.querySelector('[data-add]')?.dataset.add||el.querySelector('[data-drawer-sku]')?.dataset.drawerSku;
  if(key&&visible(el))map.set(key,el.getBoundingClientRect());
 }
 return map;
}
function catalog(container,before){
 if(!container||!allowed())return;
 // Drawer controls must remain at fixed hit targets throughout opening and quantity updates.
 if(container.id==='drawer-items'){for(const el of [...active.keys()])if(!el.isConnected||container.contains(el))stop(el);return}
 // Cancel detached animations so frequent search edits never accumulate.
 for(const el of active.keys())if(!el.isConnected)stop(el);
 const els=[...container.querySelectorAll('.product,.drawer-row')].filter(visible).slice(0,12);
 const delay=stagger(mobile()?18:26,{start:0});
 els.forEach((el,i)=>{
  const key=el.querySelector('[data-add]')?.dataset.add||el.querySelector('[data-drawer-sku]')?.dataset.drawerSku;
  const old=before?.get(key),r=el.getBoundingClientRect();
  if(old){const x=Math.max(-130,Math.min(130,old.left-r.left)),y=Math.max(-90,Math.min(90,old.top-r.top));if(Math.abs(x)+Math.abs(y)>2)run(el,{translateX:[x,0],translateY:[y,0]},config.card)}
  else reveal(el,Math.min(120,Number(delay(el,i,els.length))||0));
 });
}
function page(name){
 if(!allowed())return;
 observer?.disconnect();
 for(const el of active.keys())if(!el.isConnected)stop(el);
 const hero=document.querySelector('.campaign-hero');
 if(name==='index'&&hero&&!seen.has(hero)){
  seen.add(hero);
  const copy=[...hero.querySelectorAll('.editorial-copy > *')];
  const delay=stagger(mobile()?36:48);
  copy.forEach((el,i)=>run(el,{translateY:[mobile()?6:12,0],opacity:[0.88,1]},config.hero,Math.min(190,Number(delay(el,i,copy.length))||0)));
  const art=hero.querySelector('.campaign-art img');if(art)run(art,{opacity:[0.92,1]},config.hero);
 }
 if(name==='catalogo'){catalog(document.querySelector('#results'),null);return}
 // One coordinated photographic reveal, never move interactive links.
 const collection=document.querySelector('.collection-gallery');
 if(name==='index'&&collection&&!seen.has(collection)&&'IntersectionObserver' in window){
  const collectionObserver=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return;
   collectionObserver.disconnect();if(!allowed()||!collection.isConnected||seen.has(collection))return;seen.add(collection);
   const images=[...collection.querySelectorAll('.collection-media img')];
   const timing=stagger(mobile()?38:65);
   images.forEach((img,i)=>run(img,{opacity:[0.78,1],translateX:[mobile()?4:8,0]},360,Math.min(130,Number(timing(img,i,images.length))||0)));
  },{threshold:0.18});
  collectionObserver.observe(collection);
 }
 // One product-photo moment on the home page.
 const moment=document.querySelector('.editorial-feature .feature-photo img');
 if(name==='index'&&moment&&!seen.has(moment)&&'IntersectionObserver' in window){
  observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);seen.add(entry.target);run(entry.target,{opacity:[0.9,1]},420)}},{threshold:0.3});
  observer.observe(moment);
 }
}
function photo(el){
 if(!el||!allowed())return;
 const token={};photoTokens.set(el,token);
 const play=()=>{if(photoTokens.get(el)===token&&el.isConnected)run(el,{opacity:[0.72,1]},220)};
 if(el.complete&&el.naturalWidth)play();else el.addEventListener('load',play,{once:true});
}
function dialog(el){
 if(!el?.open||!allowed())return;
 if(el.id==='cart-drawer')run(el,{opacity:[0.92,1]},180);
 else run(el,{translateY:[8,0],opacity:[0.88,1]},240);
}
function count(el){if(el)run(el,{scale:[1.13,1]},config.micro)}
function total(el){if(el)run(el,{opacity:[0.68,1]},config.micro)}
export function start(){
 const sync=()=>{root.dataset.motionEngine=media.matches?'reduced':'animejs';if(media.matches){observer?.disconnect();for(const el of [...active.keys()])stop(el)}};
 sync();media.addEventListener('change',sync);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const el of [...active.keys()])stop(el)});
 document.addEventListener('focusin',e=>{for(const el of [...active.keys()])if(el.contains(e.target))stop(el)});
 document.addEventListener('close',e=>stop(e.target),true);
 const arrowMotion=e=>{
  if(!allowed())return;
  const link=e.target.closest?.('[data-collection-cat]');
  if(!link||(e.relatedTarget instanceof Node&&link.contains(e.relatedTarget)))return;
  if(e.type==='pointerover'&&e.pointerType==='touch')return;
  const arrow=link.querySelector('.collection-arrow');
  if(arrow)run(arrow,{translateX:[0,4,0]},250);
 };
 document.addEventListener('pointerover',arrowMotion);
 document.addEventListener('focusin',arrowMotion);
 return {page,capture,catalog,photo,dialog,count,total};
}
