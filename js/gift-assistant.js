'use strict';
(async()=>{
 const engine=window.RTGiftEngine,form=document.querySelector('#gift-form'),results=document.querySelector('#gift-results'),status=document.querySelector('#gift-status'),summary=document.querySelector('#gift-summary'),link=document.querySelector('#gift-cart');
 if(!engine||!form||!results||!status||!summary||!link)return;
 let rows=[],matches=[],selected=new Set(),live=false,loading=true;
 const known=new Set((window.PRODUCTOS||[]).map(p=>p.sku)),money=n=>'$'+n.toLocaleString('es-CL');
 const make=(tag,value,cls)=>{const x=document.createElement(tag);if(value!==undefined)x.textContent=value;if(cls)x.className=cls;return x};
 const productPath=p=>known.has(p.sku)?'p-'+encodeURIComponent(p.sku)+'.html':'producto.html?sku='+encodeURIComponent(p.sku);
 function safeImage(url){try{const u=new URL(url,location.href);if(u.origin===location.origin&&/^\/.*assets\/(?:productos\/[A-Za-z0-9._-]+\.webp|product-placeholder\.svg)$/.test(u.pathname))return u.href;if(u.origin==='https://coydlvqpjqoefzktuskj.supabase.co'&&/^\/storage\/v1\/object\/sign\/rt-catalog-drafts\/UP-[0-9a-f-]+\.webp$/.test(u.pathname)&&u.searchParams.has('token'))return u.href}catch{}return 'assets/product-placeholder.svg'}
 const budget=()=>Number(form.elements.budget.value);
 function updateSelection(){
  const chosen=matches.filter(p=>selected.has(p.sku)),sum=chosen.reduce((s,p)=>s+p.precio,0);
  summary.textContent=chosen.length+' seleccionado'+(chosen.length===1?'':'s')+' · '+money(sum)+' CLP, sin despacho';
  link.hidden=!live||!chosen.length||sum>budget();link.removeAttribute('href');
  if(!link.hidden)link.href='carrito.html?'+new URLSearchParams({items:chosen.map(p=>p.sku+':1').join(',')});
  for(const box of results.querySelectorAll('input[type=checkbox]')){const p=matches.find(p=>p.sku===box.value);box.disabled=!live||!p||(!selected.has(box.value)&&sum+p.precio>budget())}
 }
 function show(){
  if(loading)return;
  const criteria={budget:budget(),interest:form.elements.interest.value};selected=new Set();matches=engine.recommend(rows,criteria);results.replaceChildren();
  status.textContent=!live?'No pudimos verificar el catálogo vigente. Mostramos referencias sin opción de preparar pedido.':matches.length?matches.length+' alternativas dentro del presupuesto. Revisa la edad recomendada en la ficha o embalaje.':'No encontramos coincidencias. Cambia el presupuesto o el interés.';
  for(const p of matches){
   const card=make('article',undefined,'gift-result'),a=make('a',undefined,'gift-photo');a.href=productPath(p);const im=make('img');im.src=safeImage(p.imagenes[0]);im.alt=p.nombre;im.width=240;im.height=180;im.loading='lazy';a.append(im);
   const detail=make('div');const h=make('h3',p.nombre);const title=make('a',p.nombre);title.href=productPath(p);h.replaceChildren(title);detail.append(make('small','SKU '+p.sku),h,make('p',p.descripcion),make('strong',money(p.precio)+' CLP'+(live?'':' referencial')),make('p',p.disponibilidad==='available'&&live?'Disponible según catálogo':'Disponibilidad por confirmar','small muted'));
   const label=make('label',undefined,'gift-check'),box=make('input');box.type='checkbox';box.value=p.sku;box.disabled=!live;box.setAttribute('aria-label','Seleccionar '+p.nombre);box.addEventListener('change',()=>{if(box.checked)selected.add(p.sku);else selected.delete(p.sku);updateSelection()});label.append(box,document.createTextNode(' Seleccionar'));detail.append(label);card.append(a,detail);results.append(card);
  }
  updateSelection();
 }
 form.addEventListener('submit',e=>{e.preventDefault();const parsed=engine.parse(form.elements.query.value);if(parsed.budget)form.elements.budget.value=String(parsed.budget);if(parsed.interest)form.elements.interest.value=parsed.interest;document.querySelector('#gift-interpretation').textContent=(parsed.ambiguous?'Detectamos varios intereses; elige uno en el filtro. ': '')+(parsed.ageMention?'La edad de uso no está verificada para todos los SKU; consulta el embalaje antes de comprar. ':'')+'Presupuesto e interés aplicados: '+money(budget())+' · '+(engine.groups[form.elements.interest.value]||'Todos los intereses')+'.';show()});
 form.elements.budget.addEventListener('change',show);form.elements.interest.addEventListener('change',show);
 try{if(!window.RTLiveCatalog)throw Error('unavailable');rows=await window.RTLiveCatalog.load();live=true}catch{rows=(window.PRODUCTOS||[]).map(p=>({...p,disponibilidad:'unknown'}))}
 loading=false;show();
})();
