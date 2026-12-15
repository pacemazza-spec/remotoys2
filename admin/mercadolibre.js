'use strict';
window.RTMLAdmin=Object.freeze({async render({content,cfg,token,allowed,alive}){
 content.innerHTML='<h1>Mercado Libre</h1><p>Importa las órdenes históricas directamente desde tu cuenta vendedora. No modifica publicaciones, precios ni inventario.</p><section class="panel" id="ml-panel"></section>';
 const panel=content.querySelector('#ml-panel');
 if(!allowed||!token){panel.textContent='Solo el propietario con MFA puede conectar la cuenta y consultar ventas.';return}
 const active=()=>panel.isConnected&&alive();let busy=false,stop=false;
 const call=async(action,data={})=>{
  const r=await fetch(cfg.supabaseUrl+'/functions/v1/mercadolibre-history',{method:'POST',headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,...data}),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(45000)});
  const b=await r.json().catch(()=>({}));if(!r.ok)throw Error(typeof b.error==='string'?b.error:'No se pudo consultar la integración.');return b;
 };
 panel.innerHTML='<p id="ml-status" role="status">Consultando conexión…</p><div id="ml-actions" hidden><button class="primary" id="ml-connect">Conectar Mercado Libre</button><label>Período histórico<select id="ml-period"><option value="12">Últimos 12 meses</option><option value="6">Últimos 6 meses</option><option value="3">Últimos 3 meses</option><option value="1">Último mes</option></select></label><button class="primary" id="ml-start">Importar historial</button> <button id="ml-resume">Continuar importación</button> <button id="ml-stop" hidden>Pausar después del lote</button><p>La API puede omitir cancelaciones. Los montos no representan liquidación neta ni margen.</p></div><div id="ml-results"></div>';
 const $=s=>panel.querySelector(s),status=$('#ml-status'),actions=$('#ml-actions');
 const set=(s)=>{if(active())status.textContent=s};
 function show(s){
  if(!active())return;actions.hidden=false;const connected=!!s.connected,j=s.job;
  $('#ml-connect').textContent=connected?'Volver a autorizar cuenta':'Conectar Mercado Libre';
  $('#ml-start').disabled=!connected||busy||j?.status==='running';$('#ml-resume').disabled=!connected||busy||j?.status!=='running';$('#ml-period').disabled=busy||j?.status==='running';$('#ml-connect').disabled=busy;
  set((connected?'Cuenta vinculada · vendedor '+s.seller_id:'Cuenta no vinculada')+(j?' · '+(j.status==='complete'?'Importación finalizada': 'Importación pendiente de completar')+' · '+j.processed+' registros procesados':''));
  const root=$('#ml-results');root.replaceChildren();const h=document.createElement('h2');h.textContent='Últimas órdenes importadas (hasta 50)';root.append(h);
  if(!Array.isArray(s.orders)||!s.orders.length){const p=document.createElement('p');p.textContent='Todavía no hay órdenes importadas.';root.append(p);return}
  const wrap=document.createElement('div');wrap.className='table-wrap';const table=document.createElement('table'),head=table.createTHead().insertRow();
  for(const name of ['Orden','Fecha','Estado','Productos / SKU','Total informado']){const th=document.createElement('th');th.textContent=name;head.append(th)}
  const body=table.createTBody();for(const order of s.orders){const row=body.insertRow();for(const value of [order.order_id,new Date(order.created_at).toLocaleDateString('es-CL'),order.status,(order.lines||[]).map(l=>l.quantity+' × '+l.title+(l.sku?' · '+l.sku:' · SKU sin informar')).join(' / '),Number(order.total_amount).toLocaleString('es-CL',{style:'currency',currency:order.currency_id})]){row.insertCell().textContent=String(value)}}wrap.append(table);root.append(wrap);
 }
 let state;
 const load=async()=>{state=await call('status');show(state)};
 $('#ml-connect').onclick=async()=>{if(busy)return;busy=true;try{const r=await call('connect');const u=new URL(r.url);if(u.origin!=='https://auth.mercadolibre.cl'||u.pathname!=='/authorization')throw Error('URL de autorización inválida');if(active())location.assign(u.href)}catch(e){set(e.message)}finally{busy=false}};
 async function run(start){
  if(busy)return;busy=true;stop=false;$('#ml-stop').hidden=false;if(state)show(state);
  try{if(start){await call('start',{months:Number($('#ml-period').value)});}
   while(active()&&!stop){const r=await call('step');set('Importando · '+r.job.processed+' registros procesados · '+r.job.cursor.slice(0,10));if(r.job.status==='complete')break;await new Promise(resolve=>setTimeout(resolve,250))}
   if(active())await load();
  }catch(e){set(e.message+' Puedes reintentar desde el último lote guardado.');}
  finally{busy=false;if(active()){$('#ml-stop').hidden=true;try{const previous=status.textContent;await load();if(stop||previous.includes('reintentar'))set(previous)}catch{}}}
 }
 $('#ml-start').onclick=()=>run(true);$('#ml-resume').onclick=()=>run(false);$('#ml-stop').onclick=()=>{stop=true;set('Pausando al terminar el lote…')};
 try{await load()}catch(e){set(e.message+' · La integración requiere habilitación del servidor.')}
}});
