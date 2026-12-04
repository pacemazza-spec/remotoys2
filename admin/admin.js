(()=>{'use strict';
const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n),norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const titles={dashboard:'Resumen',products:'Productos',categories:'Categorías',inventory:'Inventario',orders:'Pedidos',customers:'Clientes',payments:'Pagos',audit:'Historial',settings:'Configuración'};
const cfg=window.RT_ADMIN_CONFIG||{},configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.supabaseUrl||'')&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey||'');
let products=[],categories=[],session=null,role=null,view='dashboard',query='',category='',timer,loading=false;
const content=$('#content'),notice=$('#notice'),login=$('#login'),mode=$('#mode');
function msg(s){notice.textContent=s}
function authUI(){login.hidden=!configured||!!session;content.hidden=configured&&!session;$('#logout').hidden=!session;mode.textContent=session?'Conectado · '+role+' · '+(canWrite()?'MFA verificado':'Solo lectura'):configured?'Acceso requerido':'Vista de catálogo · Solo lectura';}
const canWrite=()=>!!session&&['owner','admin'].includes(role)&&session.aal==='aal2';
const canOwn=()=>canWrite()&&role==='owner';
function assurance(token){try{let p=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'='))).aal==='aal2'?'aal2':'aal1'}catch{return 'aal1'}}
function setSession(token,expires){clearTimeout(timer);session={access_token:token,aal:assurance(token)};timer=setTimeout(clearSession,Math.max(1000,(Number(expires)||300)*1000-5000))}
function stock(p){return Number.isInteger(p.stock)?p.stock:'Sin confirmar'}
function safePhoto(path){if(/^assets\/productos\/UP-[0-9a-f-]+\.webp$/.test(path||''))return '';return /^assets\/productos\/[A-Za-z0-9._-]+\.webp$/.test(path||'')?'../'+path:''}
function metric(label,value,desc){return '<div class="metric"><span>'+E(label)+'</span><strong>'+E(value)+'</strong><small>'+E(desc)+'</small></div>'}
function dashboard(){const active=products.filter(p=>p.active!==false),cats=[...new Set(active.map(p=>p.categoria))],known=active.filter(p=>Number.isInteger(p.stock)).length;return '<h1>Resumen de operación</h1><p>Catálogo y preparación de la operación comercial.</p><div class="metrics">'+metric('Productos activos',active.length,'Catálogo cargado')+metric('Categorías',cats.length,'Catálogo activo')+metric('Stock informado',known+' / '+active.length,'Solo cantidades confirmadas')+metric('Pedidos registrados','—','Consulta administrativa')+'</div><div id="commerce-summary"></div><section class="panel"><h2>Categorías del catálogo</h2><div class="category-counts">'+cats.map(c=>'<div><span>'+E(c)+'</span><strong>'+active.filter(p=>p.categoria===c).length+'</strong></div>').join('')+'</div></section><section class="panel"><h2>Próximas operaciones</h2><p>Edición de productos e inventario con doble factor. Los productos activos se sincronizan con la tienda pública; los borradores permanecen privados. Los pedidos se gestionan manualmente; no se integra una pasarela de pago.</p><button data-go="products" class="primary">Consultar productos</button></section>'}
function filtered(){return products.filter(p=>(!category||p.categoria===category)&&norm(p.nombre+' '+p.sku).includes(norm(query)))}
function tableBody(inventory){const rows=filtered();$('#results-count').textContent=rows.length+' productos';$('#rows').innerHTML=rows.map(p=>'<tr><td>'+(safePhoto(p.imagenes?.[0])?'<img loading="lazy" alt="" src="'+E(safePhoto(p.imagenes[0]))+'">':'')+'</td><td>'+(p.active===false?'<span class="row-link">'+E(p.nombre)+'</span>':'<a class="row-link" href="../producto.html?sku='+encodeURIComponent(p.sku)+'">'+E(p.nombre)+'</a>')+'<small>'+E(p.sku)+'</small></td><td>'+E(p.categoria)+'</td><td class="price">'+(inventory?E(stock(p)):E(money(p.precio)))+'</td>'+(inventory?'<td>'+E(Number.isInteger(p.stock)?p.reserved:'—')+'</td><td>'+E(Number.isInteger(p.stock)?p.stock-p.reserved:'—')+'</td>':'')+'<td><span class="unknown">'+(inventory?(Number.isInteger(p.stock)?'Confirmado':'Pendiente de conteo'):(p.active===false?'Borrador / inactivo':!p.imagenes?.length?'Activo sin fotos · oculto':'Activo'))+'</span></td>'+(canWrite()?'<td><button class="edit-row" data-edit="'+E(p.sku)+'">'+(inventory?'Contar stock':'Editar')+'</button>'+(inventory?'':' <button class="edit-row" data-images="'+E(p.sku)+'">Fotografías</button>')+'</td>':'')+'</tr>').join('')||'<tr><td colspan="6">No hay coincidencias.</td></tr>'}
function catalog(inventory=false){const cats=[...new Set(products.map(p=>p.categoria))];return '<h1>'+(inventory?'Inventario':'Productos')+'</h1><p>'+(inventory?'El stock desconocido no equivale a cero.':'Precios en CLP. Los productos activos con fotografías aparecen en la tienda al volver a cargar.')+'</p><div class="toolbar"><label>Buscar por nombre o SKU<input id="search" type="search" placeholder="Ej. BC1043" maxlength="120" value="'+E(query)+'"></label><label>Categoría<select id="category"><option value="">Todas</option>'+cats.map(c=>'<option '+(category===c?'selected':'')+' value="'+E(c)+'">'+E(c)+'</option>').join('')+'</select></label><button id="reset">Limpiar filtros</button>'+(!inventory?'<button id="export">Exportar CSV</button>'+(canWrite()?'<button id="new-product" class="primary">Nuevo producto</button>'+(canOwn()?'<button id="review-catalog">Revisar SEO estático</button>':''):''):'')+'</div><p id="results-count" aria-live="polite"></p><div class="table-wrap" tabindex="0" aria-label="Tabla de productos"><table><thead><tr><th scope="col">Foto</th><th scope="col">Producto / SKU</th><th scope="col">Categoría</th><th scope="col">'+(inventory?'Stock físico':'Precio CLP')+'</th>'+(inventory?'<th scope="col">Reservado</th><th scope="col">Disponible</th>':'')+'<th scope="col">Estado</th>'+(canWrite()?'<th scope="col">Acción</th>':'')+'</tr></thead><tbody id="rows"></tbody></table></div>'}
function csv(){const cell=s=>'"'+String(s??'').replace(/^[=+\-@\t\r\n]/,"'$&").replace(/"/g,'""')+'"';const data=[['SKU','Nombre','Categoría','Precio CLP'],...filtered().map(p=>[p.sku,p.nombre,p.categoria,p.precio])].map(r=>r.map(cell).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='remotoys-catalogo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function settings(){return '<h1>Configuración</h1><div class="panel settings-list"><div><strong>Base de datos</strong><p>'+ (session?'Sesión autorizada en Supabase.':'No hay sesión de base de datos activa.')+'</p></div><div><strong>Acceso</strong><p>'+(session?'Rol '+E(role)+'; '+(canWrite()?'edición habilitada mediante MFA.':'activa MFA para habilitar la edición.'):'Vista pública de información de catálogo; no es un acceso administrativo.')+'</p></div><div><strong>Pagos</strong><p>Mercado Pago sin configurar. No se realizan cobros.</p></div><div><strong>Publicación de catálogo</strong><p>La tienda consulta el catálogo activo de Supabase. El catálogo SEO estático se mantiene por separado.</p></div>'+(session&&['owner','admin'].includes(role)?'<div><strong>Doble factor</strong><p>'+(canWrite()?'Verificado en esta sesión.':'Configura o verifica tu aplicación de autenticación para habilitar cambios.')+'</p><button id="mfa-open">'+(canWrite()?'Agregar autenticador de respaldo':'Activar / verificar MFA')+'</button></div>':'')+'</div>'+(canOwn()?'<section class="panel"><h2>Equipo y permisos</h2><p>El propietario controla los accesos. Los administradores gestionan la operación comercial con MFA, sin acceso a la administración de usuarios ni al historial global.</p><div id="team-manager"></div></section>':'')}
function render(){if(configured&&!session)return;$('#header-title').textContent=titles[view];document.querySelectorAll('[data-view]').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(view==='dashboard'){content.innerHTML=dashboard();if(canWrite())loadCommerceSummary();}else if(view==='products'||view==='inventory'){const inv=view==='inventory';content.innerHTML=catalog(inv);tableBody(inv);$('#search').addEventListener('input',e=>{query=e.target.value;tableBody(inv)});$('#category').addEventListener('change',e=>{category=e.target.value;tableBody(inv)});$('#reset').onclick=()=>{query='';category='';render()};if($('#export'))$('#export').onclick=csv;if($('#review-catalog'))$('#review-catalog').onclick=openCatalogReview;if($('#new-product'))$('#new-product').onclick=openDraft;}else if(view==='categories'){loadCategoryManager();}else if(view==='customers'&&canWrite()){loadCustomers();}else if(view==='orders'&&canWrite()){loadOrders();}else if(view==='audit'){content.innerHTML='<h1>Historial de modificaciones</h1><p>Registro de cambios en catálogo, inventario, clientes y pedidos. Requiere doble factor.</p><div id="audit-table"></div>';loadAudit();}else if(view==='settings'){content.innerHTML=settings();if($('#mfa-open'))$('#mfa-open').onclick=openMfa;if(canOwn())loadTeam();}else content.innerHTML='<h1>'+E(titles[view])+'</h1><section class="empty"><h2>Módulo pendiente de habilitación</h2><p>No se han cargado registros comerciales. El modelo de datos está preparado, pero la gestión de este módulo aún no está implementada.</p></section>'}
async function loadTeam(){
 const current=session,target=$('#team-manager');if(!canOwn()||!target)return;target.textContent='Cargando equipo…';try{const rows=await api('/rest/v1/rpc/rt_team_list','POST',{},current.access_token);if(session!==current||!target.isConnected)return;target.innerHTML='<div class="table-wrap"><table><thead><tr><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+E(r.email)+'</td><td>'+E(r.role==='owner'?'Propietario':'Administrador')+'</td><td>'+E(r.confirmed?'Confirmado':'Invitado')+'</td><td>'+(r.role==='admin'?'<button data-team-revoke="'+E(r.id)+'">Revocar acceso</button>':'Protegido')+'</td></tr>').join('')+'</tbody></table></div><form id="team-grant"><label>Correo del usuario invitado o confirmado<input type="email" name="email" maxlength="254" required autocomplete="off"></label><button class="primary">Habilitar administrador</button></form><p>Primero invita o crea la cuenta en <a href="https://supabase.com/dashboard/project/coydlvqpjqoefzktuskj/auth/users" target="_blank" rel="noopener noreferrer">Supabase Authentication → Users</a>. Después habilita su correo aquí. Cada persona configura su propio acceso y autenticador.</p><p id="team-status" role="status"></p>';const form=$('#team-grant');form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current||!canOwn())return;btn.disabled=true;try{await api('/rest/v1/rpc/rt_team_grant_admin','POST',{p_email:String(new FormData(form).get('email')).trim()},current.access_token);if(session===current)loadTeam()}catch{if(target.isConnected)$('#team-status').textContent='No se pudo habilitar. Confirma que la cuenta exista y esté invitada o verificada.'}finally{btn.disabled=false}};target.onclick=e=>{const b=e.target.closest('[data-team-revoke]');if(!b||!canOwn())return;const row=rows.find(r=>r.id===b.dataset.teamRevoke&&r.role==='admin');if(!row)return;modal('Revocar acceso','<p>Quitar acceso administrativo a '+E(row.email)+'? La cuenta de autenticación no se elimina.</p><button class="primary" id="confirm-revoke">Revocar</button>');$('#confirm-revoke').onclick=async()=>{const btn=$('#confirm-revoke');if(btn.disabled||session!==current||!canOwn())return;btn.disabled=true;try{await api('/rest/v1/rpc/rt_team_revoke_admin','POST',{p_user_id:row.id},current.access_token);if(session===current){dialog.close();loadTeam()}}catch{if(dialog.open)$('#dialog-error').textContent='No se pudo revocar.';btn.disabled=false}}};}catch{if(target.isConnected)target.textContent='No se pudo cargar el equipo. Comprueba tu sesión y MFA.'}
}
function go(v){if(!titles[v]||(configured&&!session))return;view=v;query='';category='';render();$('#main').focus()}
async function request(path,options={},token=null){if(!configured)throw Error('No configurado');const res=await fetch(cfg.supabaseUrl+path,{...options,headers:{apikey:cfg.publishableKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Solicitud rechazada');return res.status===204?null:res.json()}
async function getCatalog(token,updateCategories=true){const [p,c,i,s]=await Promise.all(['rt_products?select=sku,name,description,highlight,price_clp,cost_clp,category_id,active,features,included,updated_at&order=sku','rt_categories?select=id,name','rt_product_images?select=sku,position,path&order=position','rt_inventory?select=sku,on_hand,reserved,updated_at'].map(x=>request('/rest/v1/'+x,{},token)));if(updateCategories)categories=c;const cat=new Map(c.map(x=>[x.id,x.name])),stocks=new Map(s.map(x=>[x.sku,x])),images=new Map();for(const row of i){if(!images.has(row.sku))images.set(row.sku,[]);images.get(row.sku).push(row.path)}return p.map(x=>({sku:x.sku,nombre:x.name,categoria:cat.get(x.category_id)||'',precio:x.price_clp,active:x.active,imagenes:images.get(x.sku)||[],stock:stocks.get(x.sku)?.on_hand,reserved:stocks.get(x.sku)?.reserved??0,stockVersion:stocks.get(x.sku)?.updated_at,version:x.updated_at,cost:x.cost_clp,categoryId:x.category_id,description:x.description,highlight:x.highlight,features:x.features,included:x.included}))}
function clearSession(){clearTimeout(timer);session=null;role=null;products=[];categories=[];$('#admin-dialog').close();$('#admin-dialog').replaceChildren();content.replaceChildren();authUI();msg('Sesión finalizada. Ingresa nuevamente.')}
async function logout(){const t=session?.access_token;clearSession();if(t)try{await request('/auth/v1/logout',{method:'POST'},t)}catch{/* local session still cleared */}}
$('#logout').onclick=logout;
$('#login-form').onsubmit=async e=>{e.preventDefault();if(!configured||loading||session)return;loading=true;const form=e.currentTarget,button=form.querySelector('button');button.disabled=true;$('#login-error').textContent='';let token;try{const f=new FormData(form);const auth=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.get('email'),password:f.get('password')})});token=auth.access_token;if(!token)throw Error('No session');const members=await request('/rest/v1/rt_admin_members?select=role',{},token);if(members.length!==1||!['owner','admin','viewer'].includes(members[0].role))throw Error('No membership');const data=await getCatalog(token);role=members[0].role;setSession(token,auth.expires_in);products=data;msg('Conectado a Supabase. Los cambios requieren doble factor.');authUI();render();if(['owner','admin'].includes(role)&&!canWrite())go('settings')}catch{if(token)try{await request('/auth/v1/logout',{method:'POST'},token)}catch{}$('#login-error').textContent='No se pudo acceder. Verifica tus credenciales y autorización administrativa.'}finally{form.reset();button.disabled=false;loading=false}};
const dialog=$('#admin-dialog');
function modal(title,body){dialog.replaceChildren();dialog.innerHTML='<div class="dialog-head"><h2>'+E(title)+'</h2><button type="button" id="dialog-close" aria-label="Cerrar">Cerrar</button></div>'+body+'<p id="dialog-error" role="alert"></p>';$('#dialog-close').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal()}
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
const api=(path,method,body,token,headers={})=>request(path,{method,body:body===undefined?undefined:JSON.stringify(body),headers},token);
async function openMfa(){
 if(!session||!['owner','admin'].includes(role)||loading)return;const current=session;loading=true;
 try{const user=await request('/auth/v1/user',{},current.access_token);if(session!==current)return;const factors=(user.factors||[]).filter(x=>x.factor_type==='totp'&&x.status==='verified');
 if(factors.length&&!canWrite()){modal('Verifica tu autenticador','<p>Ingresa el código de seis dígitos de tu aplicación de autenticación.</p><form id="factor-form"><label>Autenticador<select name="factor">'+factors.map(x=>'<option value="'+E(x.id)+'">'+E(x.friendly_name||'Autenticador')+'</option>').join('')+'</select></label><label>Código<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required maxlength="6"></label><button class="primary">Verificar</button></form>');bindFactor(current);return}
 modal('Configurar doble factor','<p>Abre Google Authenticator, Microsoft Authenticator o un autenticador compatible. Genera una nueva configuración solo si vas a registrarla.</p><button id="enroll-factor" class="primary">Generar configuración</button>');
 $('#enroll-factor').onclick=async()=>{const btn=$('#enroll-factor');btn.disabled=true;try{const factor=await api('/auth/v1/factors','POST',{factor_type:'totp',friendly_name:'Remotoys '+new Date().toISOString().slice(0,19)},current.access_token);if(session!==current||!dialog.open)return;const qr=factor.totp?.qr_code;const secret=factor.totp?.secret;if(!factor.id||!secret)throw Error();
 modal('Vincula tu autenticador','<p>Escanea el QR o añade manualmente la clave a tu autenticador. No compartas esta clave.</p><img id="mfa-qr" alt="QR privado de configuración MFA" width="220" height="220"><p id="qr-status" role="status">Preparando QR…</p><details><summary>Clave de configuración manual</summary><code class="mfa-secret">'+E(secret)+'</code></details><form id="factor-form"><input name="factor" type="hidden" value="'+E(factor.id)+'"><label>Código de seis dígitos<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="primary">Activar y verificar</button></form>');
 const im=$('#mfa-qr'),manual=dialog.querySelector('details');
 const fallback=()=>{im.hidden=true;manual.open=true;$('#qr-status').textContent='No se pudo mostrar el QR. Usa la clave manual que aparece abajo.'};
 im.addEventListener('error',fallback,{once:true});im.addEventListener('load',()=>{$('#qr-status').textContent='Escanea el código con tu autenticador.'},{once:true});
 try{
  if(typeof qr!=='string'||qr.length>2000000)throw Error('invalid QR');
  let source=qr.trim();
  if(/^data:image\/svg\+xml(?:;[^,]*)?,/i.test(source)){const comma=source.indexOf(',');const meta=source.slice(0,comma);source=/;base64$/i.test(meta)?atob(source.slice(comma+1)):decodeURIComponent(source.slice(comma+1))}
  // Supabase returns raw XML/SVG, including an XML declaration and possibly comments.
  const parsed=new DOMParser().parseFromString(source,'image/svg+xml'),svg=parsed.documentElement;
  if(parsed.querySelector('parsererror')||svg.localName!=='svg'||svg.namespaceURI!=='http://www.w3.org/2000/svg')throw Error('invalid SVG');
  // Keep the provider QR as an image (not inserted as executable DOM).
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
 }catch{fallback()}
 bindFactor(current);
 }catch{if(session===current&&dialog.open)$('#dialog-error').textContent='No se pudo configurar el autenticador. Revisa que TOTP esté habilitado en Supabase.';if(btn.isConnected)btn.disabled=false}};
 }catch{if(session===current)msg('No se pudo consultar la configuración MFA. Intenta nuevamente.')}finally{loading=false}
}
function bindFactor(current){$('#factor-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button');if(btn.disabled||session!==current)return;btn.disabled=true;const f=new FormData(form),factor=encodeURIComponent(f.get('factor')),code=String(f.get('code'));try{const challenge=await api('/auth/v1/factors/'+factor+'/challenge','POST',{},current.access_token);const verified=await api('/auth/v1/factors/'+factor+'/verify','POST',{challenge_id:challenge.id,code},current.access_token);if(session!==current)return;if(!verified.access_token||assurance(verified.access_token)!=='aal2')throw Error();const refreshed=await getCatalog(verified.access_token);if(session!==current)return;products=refreshed;setSession(verified.access_token,verified.expires_in);dialog.close();authUI();render();msg('Doble factor verificado. Edición de productos e inventario habilitada.')}catch{if(session===current&&dialog.open)$('#dialog-error').textContent='Código rechazado o vencido. Usa el código actual de tu autenticador.'}finally{form.reset();if(btn.isConnected)btn.disabled=false}}}
async function loadAudit(){const target=$('#audit-table'),current=session;if(!canOwn()){target.textContent='El historial global está reservado al propietario con doble factor.';return}target.textContent='Cargando historial…';try{const rows=await request('/rest/v1/rt_audit_log?select=action,entity,entity_id,created_at,before_data,after_data&order=created_at.desc&limit=100',{},current.access_token);if(session!==current||!target.isConnected)return;const label={name:'Nombre',description:'Descripción',highlight:'Destacado',price_clp:'Precio CLP',cost_clp:'Costo CLP',category_id:'Categoría',active:'Activo',features:'Características',included:'Contenido incluido',on_hand:'Stock físico',reserved:'Reservado',position:'Orden',path:'Fotografía',status:'Estado',channel:'Canal',shipping_clp:'Despacho CLP'};const show=x=>x===null||x===undefined?'Sin informar':typeof x==='boolean'?(x?'Sí':'No'):Array.isArray(x)?x.join(' · '):String(x);target.innerHTML=rows.length?'<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Registro</th><th>Área</th><th>Cambios</th></tr></thead><tbody>'+rows.map(r=>{const before=r.before_data||{},after=r.after_data||{},diff=Object.keys(label).filter(k=>(Object.hasOwn(after,k)||Object.hasOwn(before,k))&&JSON.stringify(before[k])!==JSON.stringify(after[k]));return '<tr><td>'+E(new Date(r.created_at).toLocaleString('es-CL',{timeZone:'America/Santiago'}))+'</td><td>'+E(r.entity_id)+'</td><td>'+E(r.entity==='rt_inventory'?'Inventario':r.entity==='rt_categories'?'Categorías':r.entity==='rt_product_images'?'Fotografías':r.entity==='rt_orders'?'Pedidos':r.entity==='rt_customers'?'Clientes':'Productos')+'</td><td>'+diff.map(k=>'<div><strong>'+E(label[k])+':</strong> '+E(show(before[k]))+' → '+E(show(after[k]))+'</div>').join('')+'</td></tr>'}).join('')+'</tbody></table></div><p>Últimos 100 registros.</p>':'<p>Aún no hay modificaciones registradas.</p>'}catch{if(target.isConnected)target.textContent='No fue posible consultar el historial.'}}
async function openCatalogReview(){
 if(!canOwn()||loading)return;
 const current=session;loading=true;
 modal('Revisión de catálogo SEO estático','<p id="publication-result" role="status">Comparando el catálogo del backoffice con la tienda…</p>');
 const target=$('#publication-result');
 try{
  const [raw,snapshot]=await Promise.all([fetch('../data/productos.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.text()}),api('/rest/v1/rpc/rt_catalog_publication_snapshot','POST',{},current.access_token)]);const published=JSON.parse(raw),db=window.RTReviewCatalog.snapshotRows(snapshot);
  if(session!==current||!dialog.open||!target.isConnected)return;
  const result=window.RTReviewCatalog(published,db);
  const price=n=>Number.isInteger(n)?money(n):'—';
  const report='<p>Catálogo público: '+E(result.publishedCount)+' SKU. Backoffice activo: '+E(result.activeCount)+' SKU. Diferencias: '+E(result.changes.length)+'.</p><p>Esta comparación es solo para regenerar fichas SEO estáticas. La tienda interactiva ya consulta Supabase directamente.</p>'+
  (result.issues.length?'<h3>Alertas a resolver ('+result.issues.length+')</h3><ul>'+result.issues.map(x=>'<li><strong>'+E(x.sku)+'</strong>: '+E(x.message)+'</li>').join('')+'</ul>':'<p>No se detectaron alertas de formato. La existencia de archivos, el stock y la generación SEO aún deben verificarse antes de publicar.</p>')+
  (result.changes.length?'<div class="table-wrap" tabindex="0"><table><thead><tr><th>SKU / Producto</th><th>Tipo</th><th>Campos</th><th>Precio público → backoffice</th></tr></thead><tbody>'+result.changes.map(x=>'<tr><td>'+E(x.sku)+'<small>'+E(x.name)+'</small></td><td>'+E(x.kind)+'</td><td>'+E(x.fields.join(', '))+'</td><td>'+E(price(x.beforePrice))+' → '+E(price(x.afterPrice))+'</td></tr>').join('')+'</tbody></table></div>':'<p>No hay diferencias en los campos públicos comparados.</p>');
  target.replaceWith(Object.assign(document.createElement('div'),{innerHTML:report+(result.issues.length?'':'<p><button id="export-publication" class="primary">Descargar paquete de publicación</button></p><p id="publication-status" role="status"></p>')}));
  if($('#export-publication'))$('#export-publication').onclick=async()=>{
   const btn=$('#export-publication'),status=$('#publication-status');if(btn.disabled||session!==current||!canWrite())return;btn.disabled=true;status.textContent='Preparando paquete sin datos privados…';
   try{
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
    const pack=window.RTReviewCatalog.makePublication(published,snapshot,hash);
    const known=new Set(published.flatMap(p=>p.imagenes)),required=[...new Set(pack.products.flatMap(p=>p.imagenes))].filter(path=>stagedImage.test(path)&&!known.has(path));
    let bytes=0;
    for(const path of required){
     if(session!==current||!dialog.open||!status.isConnected)return;
     const blob=await storageImage(path,current.access_token);bytes+=blob.size;if(bytes>20*1024*1024)throw Error('bundle limit');
     const encoded=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob)});
     pack.assets.push({path,base64:encoded});
    }
    if(session!==current||!dialog.open||!status.isConnected)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(pack,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='remotoys-publicacion.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Paquete descargado. Debe pasar la generación y las pruebas de GitHub antes de publicar.';
   }catch{if(status.isConnected)status.textContent='No se pudo exportar. Revisa los archivos, permisos y el límite de 20 MB por paquete.'}
   finally{if(btn.isConnected)btn.disabled=false}
  };
 }catch{if(session===current&&target.isConnected)target.textContent='No se pudo revisar el catálogo. No se ha publicado ningún cambio.'}finally{loading=false}
}
async function loadCategoryManager(){
 const current=session,editable=canWrite();
 content.innerHTML='<h1>Categorías</h1><p>Organiza el catálogo. Los cambios de categorías activas se reflejan en la tienda al volver a cargar.</p><div id="category-manager"></div>';
 const target=$('#category-manager');
 let rows=categories.length?categories:[...new Set(products.map(p=>p.categoria))].map(name=>({name}));
 if(editable){
  target.textContent='Cargando categorías…';
  try{rows=await request('/rest/v1/rt_categories?select=id,name,updated_at,active,sort_order,display_title,description,banner_path,banner_alt&order=sort_order.asc,name.asc',{},current.access_token)}
  catch{if(target.isConnected)target.textContent='Gestión no disponible: verifica la migración de categorías y tu sesión.';return}
  if(session!==current||!target.isConnected)return;
 }
 const count=row=>products.filter(p=>row.id!=null?p.categoryId===row.id:p.categoria===row.name).length;
 target.innerHTML=(editable?'<button id="new-category" class="primary">Nueva categoría</button>':'<p>Vista de solo lectura. Se requiere doble factor para modificar categorías.</p>')+'<div class="table-wrap" tabindex="0"><table><thead><tr><th>Categoría</th><th>Productos en catálogo cargado</th><th>Estado / banner</th>'+(editable?'<th>Acciones</th>':'')+'</tr></thead><tbody>'+rows.map(row=>'<tr><td>'+E(row.name)+'</td><td>'+count(row)+'</td><td>'+E(row.active===false?'Oculta':'Visible')+'<small>'+E(row.banner_path?'Banner personalizado':'Foto de producto automática')+'</small></td>'+(editable?'<td><button class="edit-row" data-cat-edit="'+E(row.id)+'">Editar</button> <button class="edit-row" data-cat-delete="'+E(row.id)+'" '+(count(row)>0?'disabled title="Categoría con productos asociados"':'')+'>Eliminar</button></td>':'')+'</tr>').join('')+'</tbody></table></div>';
 if(!editable)return;
 $('#new-category').onclick=()=>openCategoryForm('create',null);
 target.onclick=e=>{const btn=e.target.closest('[data-cat-edit],[data-cat-delete]');if(!btn||btn.disabled)return;const row=rows.find(x=>String(x.id)===(btn.dataset.catEdit||btn.dataset.catDelete));if(row)openCategoryForm(btn.dataset.catDelete?'delete':'edit',row)};
}
function openCategoryForm(action,row){
 if(!canWrite())return;
 const current=session,creating=action==='create',deleting=action==='delete';
 if(!creating&&!row?.updated_at){msg('No se pudo verificar la versión de la categoría. Recarga el módulo.');return}
 modal(creating?'Nueva categoría':deleting?'Eliminar categoría':'Editar categoría','<form id="category-form">'+(deleting?'<p>¿Eliminar <strong>'+E(row.name)+'</strong>? Solo es posible si no tiene productos asociados. No se elimina ninguna ficha.</p>':'<label>Nombre<input name="name" required maxlength="80" value="'+E(row?.name||'')+'"></label><label>Título comercial (opcional)<input name="display_title" maxlength="100" value="'+E(row?.display_title||'')+'"></label><label>Descripción de categoría<textarea name="description" maxlength="500">'+E(row?.description||'')+'</textarea></label><div class="field-pair"><label>Orden<input name="sort_order" type="number" min="0" max="9999" step="1" value="'+E(row?.sort_order??0)+'" required></label><label class="check-field"><input name="active" type="checkbox" '+(row?.active===true?'checked':'')+'> Visible en tienda</label></div><label>Banner (JPG, PNG o WebP)<input name="banner" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Texto alternativo de banner<input name="banner_alt" maxlength="160" value="'+E(row?.banner_alt||'')+'"></label>'+(row?.banner_path?'<label class="check-field"><input name="remove_banner" type="checkbox">Quitar banner personalizado</label>':'')+'<p>Usa una fotografía horizontal. Si no subes un banner, la tienda utilizará una foto real de la categoría. Las categorías vacías no aparecen en la navegación.</p>')+'<button class="primary">'+(deleting?'Confirmar eliminación':creating?'Crear categoría':'Guardar cambios')+'</button></form>');
 const form=$('#category-form');let uploadedBanner=null,uploadedFile=null;
 form.onsubmit=async e=>{
  e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current||!canWrite())return;
  const f=new FormData(form),name=deleting?'':String(f.get('name')).trim();
  if(!deleting&&!/^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ -]{0,79}$/.test(name)){$('#dialog-error').textContent='Nombre inválido.';return}
  btn.disabled=true;let saved=false;
  try{
   const filter=creating?'':'?id=eq.'+encodeURIComponent(row.id)+'&updated_at=eq.'+encodeURIComponent(row.updated_at);
   let payload;
   if(!deleting){let banner=f.has('remove_banner')?null:row?.banner_path||null;const file=form.elements.banner.files[0],alt=String(f.get('banner_alt')||'').trim(),order=Number(f.get('sort_order'));if(!Number.isInteger(order)||order<0||order>9999)throw Error('Orden inválido');if((file||banner)&&!alt)throw Error('Describe el banner para accesibilidad.');if(file){if(uploadedFile!==file){const blob=await prepareWebp(file),key='CB-'+crypto.randomUUID()+'.webp';const upload=await fetch(cfg.supabaseUrl+'/storage/v1/object/rt-category-banners/'+encodeURIComponent(key),{method:'POST',body:blob,headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+current.access_token,'Content-Type':'image/webp','x-upsert':'false'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});if(!upload.ok)throw Error('Carga rechazada');uploadedBanner=key;uploadedFile=file}banner=uploadedBanner}payload={name,display_title:String(f.get('display_title')||'').trim(),description:String(f.get('description')||'').trim(),sort_order:order,active:f.has('active'),banner_path:banner,banner_alt:banner?alt:''};}
   const rows=await api('/rest/v1/rt_categories'+filter,creating?'POST':deleting?'DELETE':'PATCH',payload,current.access_token,{Prefer:'return=representation'});
   if(!Array.isArray(rows)||rows.length!==1)throw Error('conflict');
   saved=true;if(session!==current)return;const next=await getCatalog(current.access_token);if(session!==current)return;products=next;dialog.close();render();msg('Categoría '+(deleting?'eliminada':creating?'creada':'actualizada')+' y auditada. La tienda se actualiza al volver a cargar.');
  }catch{if(session===current&&dialog.open)$('#dialog-error').textContent=saved?'Cambio guardado, pero no se pudo recargar. Ingresa nuevamente.':'No se guardó. Comprueba el nombre único, el orden, la imagen WebP y su texto alternativo, los productos asociados y la sesión MFA.'}
  finally{if(btn.isConnected)btn.disabled=saved}
 };
}
const stagedImage=/^assets\/productos\/UP-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
const imageKey=path=>path.slice('assets/productos/'.length);
async function storageImage(path,token,method='GET',body){
 if(!stagedImage.test(path))throw Error('invalid image');
 const endpoint=method==='GET'?'object/authenticated/':'object/';
 const res=await fetch(cfg.supabaseUrl+'/storage/v1/'+endpoint+'rt-catalog-drafts/'+encodeURIComponent(imageKey(path)),{method,body,headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+token,...(body?{'Content-Type':'image/webp','x-upsert':'false'}:{})},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('storage rejected');
 if(method==='GET'){const blob=await res.blob();if(blob.size>2097152||blob.type!=='image/webp')throw Error('invalid asset');return blob}
}
async function prepareWebp(file){
 if(!file||file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Selecciona JPG, PNG o WebP de hasta 10 MB.');
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>40000000)throw Error('Imagen demasiado grande.');
  const factor=Math.min(1,1400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.85));
  if(!blob||blob.type!=='image/webp'||blob.size>2097152)throw Error('No se pudo optimizar a WebP de hasta 2 MB.');
  return blob;
 }finally{bitmap.close()}
}
function openImages(sku){
 if(!canWrite())return;const p=products.find(x=>x.sku===sku);if(!p)return;
 const current=session,expected=[...(p.imagenes||[])],paths=[...expected],staged=new Map();
 let busy=false,closed=false;
 modal('Fotografías · '+sku,'<p>La primera fotografía será la principal. Las fotos de borradores permanecen privadas; al asociarlas a un producto activo pasan a estar disponibles en la tienda.</p><div id="image-list"></div><label>Agregar fotografía (JPG, PNG o WebP)<input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><p id="image-status" role="status"></p><button class="primary" id="save-images">Guardar galería</button>');
 const target=$('#image-list'),upload=$('#image-upload'),save=$('#save-images'),status=$('#image-status');
 const alive=()=>session===current&&dialog.open&&target.isConnected&&!closed;
 const cleanup=()=>{closed=true;for(const url of staged.values())URL.revokeObjectURL(url);staged.clear()};
 dialog.addEventListener('close',cleanup,{once:true});
 function lock(value){busy=value;upload.disabled=value;save.disabled=value;target.querySelectorAll('button').forEach(b=>b.disabled=value||b.dataset.boundary==='true')}
 async function preview(img,path){
  if(staged.has(path)){img.src=staged.get(path);return}
  if(!stagedImage.test(path)){img.src=safePhoto(path);return}
  try{const blob=await storageImage(path,current.access_token);if(!alive()||!img.isConnected)return;const url=URL.createObjectURL(blob);staged.set(path,url);img.src=url}
  catch{if(img.isConnected)img.alt='Vista previa no disponible'}
 }
 function draw(){
  target.innerHTML=paths.length?'<div class="table-wrap"><table><thead><tr><th>Foto</th><th>Orden</th><th>Acciones</th></tr></thead><tbody>'+paths.map((path,i)=>'<tr><td><img data-preview="'+i+'" width="64" height="64" alt="Fotografía '+(i+1)+'"></td><td>'+ (i===0?'Principal':'Foto '+(i+1))+'<small>'+E(imageKey(path))+'</small></td><td><button data-move="'+i+'" data-dir="-1" data-boundary="'+(i===0)+'" '+(i===0?'disabled':'')+'>Subir</button> <button data-move="'+i+'" data-dir="1" data-boundary="'+(i===paths.length-1)+'" '+(i===paths.length-1?'disabled':'')+'>Bajar</button> <button data-primary="'+i+'" data-boundary="'+(i===0)+'" '+(i===0?'disabled':'')+'>Principal</button> <button data-remove="'+i+'">Quitar</button></td></tr>').join('')+'</tbody></table></div>':'<p>Sin fotografías asociadas.</p>';
  target.querySelectorAll('[data-preview]').forEach(img=>preview(img,paths[Number(img.dataset.preview)]));
  lock(busy);
 }
 target.onclick=e=>{if(busy||!alive())return;const b=e.target.closest('button');if(!b||b.disabled)return;const i=Number(b.dataset.move??b.dataset.primary??b.dataset.remove);if(!Number.isInteger(i)||i<0||i>=paths.length)return;
  if(b.dataset.remove!==undefined)paths.splice(i,1);else if(b.dataset.primary!==undefined)paths.unshift(paths.splice(i,1)[0]);else{const j=i+Number(b.dataset.dir);if(j>=0&&j<paths.length)[paths[i],paths[j]]=[paths[j],paths[i]]}
  draw();status.textContent='Cambios sin guardar.';
 };
 upload.onchange=async()=>{
  const file=upload.files?.[0];if(!file||busy||!alive())return;if(paths.length>=12){status.textContent='Máximo 12 fotografías por producto.';upload.value='';return}
  lock(true);status.textContent='Optimizando y cargando…';
  try{const blob=await prepareWebp(file);if(!alive())return;const path='assets/productos/UP-'+crypto.randomUUID()+'.webp';await storageImage(path,current.access_token,'POST',blob);if(!alive())return;paths.push(path);staged.set(path,URL.createObjectURL(blob));draw();status.textContent='Archivo cargado. Guarda la galería para asociarlo al producto.'}
  catch{if(alive())status.textContent='No se pudo cargar la fotografía. Verifica formato, tamaño, permisos y conexión.'}
  finally{if(alive()){upload.value='';lock(false)}}
 };
 save.onclick=async()=>{
  if(busy||!alive())return;lock(true);let saved=false;
  try{await api('/rest/v1/rpc/rt_replace_product_images','POST',{p_sku:sku,p_expected:expected,p_paths:paths},current.access_token);saved=true;if(!alive())return;const next=await getCatalog(current.access_token);if(!alive())return;products=next;dialog.close();render();msg('Galería guardada y auditada. La tienda se actualiza al volver a cargar.')}
  catch{if(alive())status.textContent=saved?'Galería guardada, pero no se pudo recargar. Ingresa nuevamente.':'No se guardó la galería. Revisa el acceso o recarga si otra sesión hizo cambios.'}
  finally{if(alive()&&!saved)lock(false)}
 };
 draw();
}
const orderStates={pending_confirmation:'Por confirmar',confirmed:'Confirmado',cancelled:'Cancelado',fulfilled:'Entregado',draft:'Borrador'};
const orderChannels={manual:'Manual',whatsapp:'WhatsApp',web:'Web'};
const dateCL=s=>new Date(s).toLocaleString('es-CL',{timeZone:'America/Santiago'});
const orderTotal=o=>(o.rt_order_items||[]).reduce((sum,i)=>sum+i.quantity*i.unit_price_clp,0)+(o.shipping_clp??0);
async function loadCommerceSummary(){
 const current=session,target=$('#commerce-summary');if(!target)return;
 target.textContent='Cargando indicadores comerciales…';
 try{const s=await api('/rest/v1/rpc/rt_commerce_summary','POST',{},current.access_token);if(session!==current||!target.isConnected)return;
 const metrics=content.querySelectorAll('.metric strong');if(metrics[3])metrics[3].textContent=Number(s.pending)+Number(s.confirmed)+Number(s.fulfilled)+Number(s.cancelled);
 target.innerHTML='<section class="panel"><h2>Operación comercial</h2><p>Valores de pedidos, no pagos recibidos ni ingresos contables.</p><div class="metrics">'+metric('Por confirmar',s.pending,'Pendientes de revisión')+metric('Confirmados',s.confirmed,money(s.confirmed_clp)+' en pedidos')+metric('Entregados',s.fulfilled,money(s.fulfilled_clp)+' valor entregado')+metric('Cancelados',s.cancelled,'Sin cobro en plataforma')+metric('Clientes activos',s.customers,'Registro administrativo')+metric('Unidades reservadas',s.reserved_units,'No disponibles para otros pedidos')+metric('SKU sin conteo',s.stock_unknown,'No equivalen a cero')+'</div><button data-go="orders" class="primary">Gestionar pedidos</button></section>';
 }catch{if(target.isConnected)target.textContent='Indicadores comerciales no disponibles: revisa la migración y tu sesión.'}
}
async function loadCustomers(){
 const current=session;content.innerHTML='<h1>Clientes</h1><p>Registro privado, accesible solo con doble factor. No se publican datos personales.</p><div id="customer-manager"></div>';
 const target=$('#customer-manager');target.textContent='Cargando…';
 try{const rows=await request('/rest/v1/rt_customers?select=id,name,email,phone,active,updated_at&order=name&limit=100',{},current.access_token);
 if(session!==current||!target.isConnected)return;
 target.innerHTML='<button id="new-customer" class="primary">Nuevo cliente</button><p>Primeros 100 registros.</p><div class="table-wrap" tabindex="0"><table><thead><tr><th>Nombre</th><th>Contacto</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+E(r.name)+'</td><td>'+E(r.phone||'—')+'<small>'+E(r.email||'')+'</small></td><td>'+ (r.active?'Activo':'Archivado')+'</td><td><button data-customer="'+E(r.id)+'">Editar</button></td></tr>').join('')+'</tbody></table></div>';
 $('#new-customer').onclick=()=>openCustomer(null);target.onclick=e=>{const b=e.target.closest('[data-customer]');if(b)openCustomer(rows.find(r=>r.id===b.dataset.customer))};
 }catch{if(target.isConnected)target.textContent='Clientes no disponibles: verifica la migración y tu sesión.'}
}
function openCustomer(row){
 if(!canWrite())return;const current=session,creating=!row;
 modal(creating?'Nuevo cliente':'Editar cliente','<form id="customer-form"><label>Nombre<input name="name" required maxlength="160" value="'+E(row?.name||'')+'"></label><label>Teléfono<input name="phone" type="tel" maxlength="40" value="'+E(row?.phone||'')+'"></label><label>Correo electrónico<input name="email" type="email" maxlength="254" value="'+E(row?.email||'')+'"></label><label class="check-field"><input name="active" type="checkbox" '+(row?.active!==false?'checked':'')+'> Cliente activo</label><p>Archivar conserva los pedidos históricos y evita nuevos pedidos para este cliente.</p><button class="primary">Guardar cliente</button></form>');
 const form=$('#customer-form');form.onsubmit=async e=>{
 e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current||!canWrite())return;
 const f=new FormData(form),name=String(f.get('name')).trim();if(!name){$('#dialog-error').textContent='Ingresa un nombre.';return}
 btn.disabled=true;let saved=false;
 try{const filter=creating?'':'?id=eq.'+encodeURIComponent(row.id)+'&updated_at=eq.'+encodeURIComponent(row.updated_at);
 const out=await api('/rest/v1/rt_customers'+filter,creating?'POST':'PATCH',{name,phone:String(f.get('phone')).trim()||null,email:String(f.get('email')).trim()||null,active:f.has('active')},current.access_token,{Prefer:'return=representation'});
 if(!Array.isArray(out)||out.length!==1)throw Error('conflict');saved=true;if(session!==current||!form.isConnected)return;dialog.close();render();msg('Cliente guardado.');
 }catch{if(form.isConnected)$('#dialog-error').textContent=saved?'Guardado. Recarga el módulo.':'No se pudo guardar. Verifica los datos o actualiza la sesión.'}finally{if(btn.isConnected)btn.disabled=saved}
 };
}
async function loadOrders(){
 const current=session;content.innerHTML='<h1>Pedidos</h1><p>Registra pedidos manuales o recibidos por WhatsApp. Confirmar reserva inventario; entregar descuenta el stock físico. Los pagos se gestionan fuera de la plataforma.</p><div id="order-manager"></div>';
 const target=$('#order-manager');target.textContent='Cargando…';
 try{const [rows,customers]=await Promise.all([request('/rest/v1/rt_orders?select=id,status,channel,created_at,updated_at,shipping_clp,delivery_region,delivery_commune,rt_customers(name),rt_order_items(sku,name_snapshot,unit_price_clp,quantity)&order=created_at.desc&limit=100',{},current.access_token),request('/rest/v1/rt_customers?select=id,name&active=eq.true&order=name&limit=1000',{},current.access_token)]);
 if(session!==current||!target.isConnected)return;
 target.innerHTML='<button id="new-order" class="primary" '+(!customers.length||!products.some(p=>p.active===true)?'disabled':'')+'>Nuevo pedido</button>'+(!customers.length?'<p>Registra un cliente activo antes de crear pedidos.</p>':'')+'<p>Últimos 100 pedidos.</p><div class="table-wrap" tabindex="0"><table><thead><tr><th>Pedido / Fecha</th><th>Cliente</th><th>Estado</th><th>Valor CLP</th><th>Acciones</th></tr></thead><tbody>'+rows.map(o=>'<tr><td>'+E(o.id.slice(0,8))+'<small>'+E(dateCL(o.created_at))+'</small></td><td>'+E(o.rt_customers?.name||'Cliente')+'</td><td>'+E(orderStates[o.status]||o.status)+'</td><td>'+E(money(orderTotal(o)))+(o.shipping_clp===null?'<small>Sin despacho</small>':'')+'</td><td><button data-order="'+E(o.id)+'">Ver pedido</button></td></tr>').join('')+'</tbody></table></div>';
 $('#new-order').onclick=()=>openNewOrder(customers);target.onclick=e=>{const b=e.target.closest('[data-order]');if(b)openOrder(rows.find(o=>o.id===b.dataset.order))};
 }catch{if(target.isConnected)target.textContent='Pedidos no disponibles: verifica la migración y tu sesión.'}
}
function openNewOrder(customers){
 if(!canWrite())return;const current=session,active=products.filter(p=>p.active===true);if(!active.length||!customers.length)return;
 modal('Nuevo pedido','<form id="order-form"><label>Cliente<select name="customer" required>'+customers.map(r=>'<option value="'+E(r.id)+'">'+E(r.name)+'</option>').join('')+'</select></label><label>Canal<select name="channel"><option value="manual">Manual</option><option value="whatsapp">WhatsApp</option></select></label><h3>Productos</h3><div id="order-lines"></div><button type="button" id="add-line">Agregar producto</button><div class="field-pair"><label>Región<input name="region" maxlength="100"></label><label>Comuna<input name="commune" maxlength="100"></label></div><label>Despacho CLP (0 si no aplica)<input name="shipping" type="number" min="0" max="2147483647" step="1" placeholder="Pendiente de confirmar"></label><p id="order-estimate" role="status"></p><p>El servidor utiliza el precio vigente al registrar el pedido. Crear no reserva stock ni cobra dinero.</p><button class="primary" id="save-order">Crear pedido</button></form>');
 const form=$('#order-form'),lines=$('#order-lines'),add=$('#add-line');
 const options=active.map(p=>'<option value="'+E(p.sku)+'">'+E(p.sku+' · '+p.nombre+' · '+money(p.precio))+'</option>').join('');
 function estimate(){let total=0;for(const line of lines.children){const p=active.find(x=>x.sku===line.querySelector('select').value);total+=(p?.precio||0)*(Number(line.querySelector('input').value)||0)}total+=Number(form.elements.shipping.value)||0;$('#order-estimate').textContent='Valor estimado: '+money(total)+(form.elements.shipping.value===''?' · despacho pendiente':'')}
 function addLine(){if(lines.children.length>=20)return;const div=document.createElement('div');div.className='order-line';div.innerHTML='<label>Producto<select required>'+options+'</select></label><label>Unidades<input type="number" min="1" max="99" step="1" value="1" required></label><button type="button" class="remove-line">Quitar</button>';lines.append(div);div.querySelector('button').onclick=()=>{if(lines.children.length>1){div.remove();estimate()}};estimate()}
 add.onclick=addLine;form.oninput=estimate;addLine();
 form.onsubmit=async e=>{
 e.preventDefault();const btn=$('#save-order');if(btn.disabled||session!==current||!canWrite())return;const f=new FormData(form),items=[...lines.children].map(line=>({sku:line.querySelector('select').value,quantity:Number(line.querySelector('input').value)}));
 if(new Set(items.map(i=>i.sku)).size!==items.length){$('#dialog-error').textContent='Combina las unidades de un mismo SKU en una sola línea.';return}
 btn.disabled=true;let saved=false;
 try{const id=await api('/rest/v1/rpc/rt_create_manual_order','POST',{p_customer_id:f.get('customer'),p_items:items,p_channel:f.get('channel'),p_region:String(f.get('region')).trim(),p_commune:String(f.get('commune')).trim(),p_shipping_clp:f.get('shipping')===''?null:Number(f.get('shipping'))},current.access_token);if(typeof id!=='string')throw Error('invalid response');saved=true;if(session!==current||!form.isConnected)return;dialog.close();render();msg('Pedido registrado. Confirma cuando el stock y despacho estén acordados.')}
 catch{if(form.isConnected)$('#dialog-error').textContent=saved?'Pedido registrado. Recarga el módulo.':'No se pudo registrar. Revisa cliente, productos y permisos. No vuelvas a enviar si el pedido aparece en la lista.'}finally{if(btn.isConnected)btn.disabled=saved}
 };
}
function openOrder(o){
 if(!canWrite()||!o)return;const current=session;
 const pending=o.status==='pending_confirmation',confirmed=o.status==='confirmed';
 modal('Pedido '+o.id.slice(0,8),'<p><strong>'+E(o.rt_customers?.name||'Cliente')+'</strong> · '+E(orderStates[o.status]||o.status)+' · '+E(orderChannels[o.channel]||o.channel)+'</p><p>'+E([o.delivery_region,o.delivery_commune].filter(Boolean).join(' · ')||'Despacho a coordinar')+'</p><div class="table-wrap"><table><thead><tr><th>SKU / Producto</th><th>Unidades</th><th>Precio unitario</th></tr></thead><tbody>'+(o.rt_order_items||[]).map(i=>'<tr><td>'+E(i.sku)+'<small>'+E(i.name_snapshot)+'</small></td><td>'+E(i.quantity)+'</td><td>'+E(money(i.unit_price_clp))+'</td></tr>').join('')+'</tbody></table></div><p>Despacho: '+E(o.shipping_clp===null?'Pendiente':money(o.shipping_clp))+'</p><h3>Valor del pedido: '+E(money(orderTotal(o)))+'</h3>'+(pending?'<form id="shipping-form"><label>Despacho CLP<input name="shipping" type="number" min="0" max="2147483647" step="1" required value="'+E(o.shipping_clp??'')+'"></label><button>Actualizar despacho</button></form>':'')+'<p>No hay cobro automático. El estado entregado registra salida física de inventario.</p><div class="actions">'+(pending?'<button class="primary" data-transition="confirmed" '+(o.shipping_clp===null?'disabled':'')+'>Confirmar y reservar</button>':confirmed?'<button class="primary" data-transition="fulfilled">Marcar entregado</button>':'')+(pending||confirmed?'<button data-transition="cancelled">Cancelar pedido</button>':'')+'</div><div id="transition-confirm"></div>');
 const shipping=$('#shipping-form'),target=$('#transition-confirm');
 let busy=false;
 const alive=()=>session===current&&dialog.open&&target.isConnected;
 async function execute(fn,success){if(busy||!alive()||!canWrite())return;busy=true;dialog.querySelectorAll('button:not(#dialog-close)').forEach(b=>b.disabled=true);let saved=false;
 try{await fn();saved=true;if(!alive())return;const next=await getCatalog(current.access_token);if(!alive())return;products=next;dialog.close();render();msg(success)}
 catch{if(alive())$('#dialog-error').textContent=saved?'Cambio aplicado. Recarga el módulo.':'No se pudo aplicar. Verifica stock disponible, despacho y que el pedido no haya cambiado.'}
 finally{if(alive()&&!saved){busy=false;dialog.querySelectorAll('button:not(#dialog-close)').forEach(b=>b.disabled=b.dataset.transition==='confirmed'&&o.shipping_clp===null)}}
 }
 if(shipping)shipping.onsubmit=e=>{e.preventDefault();const amount=Number(new FormData(shipping).get('shipping'));execute(()=>api('/rest/v1/rpc/rt_set_manual_shipping','POST',{p_order_id:o.id,p_expected_updated_at:o.updated_at,p_shipping_clp:amount},current.access_token),'Despacho actualizado.')};
 dialog.querySelectorAll('[data-transition]').forEach(b=>b.onclick=()=>{
 if(busy)return;const next=b.dataset.transition;const copy={confirmed:'Confirmar reservará stock para este pedido.',cancelled:'Cancelar liberará cualquier reserva de este pedido.',fulfilled:'Entregar descontará el stock físico y cerrará el pedido.'};
 target.innerHTML='<p>'+E(copy[next])+'</p><button id="confirm-transition" class="primary">Confirmar acción</button> <button id="abort-transition">Volver</button>';
 $('#abort-transition').onclick=()=>target.replaceChildren();$('#confirm-transition').onclick=()=>execute(()=>api('/rest/v1/rpc/rt_transition_manual_order','POST',{p_order_id:o.id,p_expected_status:o.status,p_new_status:next},current.access_token),'Estado actualizado e inventario conciliado.');
 });
}
function openDraft(){
 if(!canWrite())return;
 const current=session;
 if(!categories.length){msg('Crea una categoría antes de agregar productos.');return}
 modal('Nuevo producto · Borrador','<p>El producto se guardará inactivo, sin stock ni fotografías. No aparecerá en la tienda hasta que esté activo y tenga fotografías.</p><form id="edit-form"><label>SKU único<input name="sku" required maxlength="64" autocomplete="off" placeholder="Ej. RC-100"></label><label>Nombre<input name="name" required maxlength="250"></label><label>Categoría<select name="category">'+categories.map(c=>'<option value="'+E(c.id)+'">'+E(c.name)+'</option>').join('')+'</select></label><div class="field-pair"><label>Precio venta CLP<input type="number" name="price" required min="1" max="2147483647" step="1"></label><label>Costo adquisición CLP<input type="number" name="cost" min="0" max="2147483647" step="1" placeholder="Sin informar"></label></div><label>Descripción<textarea name="description" required maxlength="4000"></textarea></label><label>Destacado<textarea name="highlight" maxlength="1000"></textarea></label><label>Características (una por línea)<textarea name="features" maxlength="8000"></textarea></label><label>Contenido incluido (uno por línea)<textarea name="included" maxlength="4000"></textarea></label><button class="primary">Crear borrador</button></form>');
 const form=$('#edit-form');
 form.onsubmit=async e=>{
  e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current||!canWrite())return;
  const f=new FormData(form),sku=String(f.get('sku')).trim().toUpperCase(),list=k=>String(f.get(k)).split('\n').map(x=>x.trim()).filter(Boolean);
  if(!/^[A-Z0-9][A-Z0-9._-]{0,63}$/.test(sku)||products.some(p=>p.sku.toUpperCase()===sku)){$('#dialog-error').textContent='SKU inválido o duplicado.';return}
  const name=String(f.get('name')).trim(),description=String(f.get('description')).trim();
  if(!name||!description){$('#dialog-error').textContent='Completa nombre y descripción.';return}
  btn.disabled=true;let saved=false;
  try{const rows=await api('/rest/v1/rt_products','POST',{sku,name,description,highlight:String(f.get('highlight')).trim(),price_clp:Number(f.get('price')),cost_clp:f.get('cost')===''?null:Number(f.get('cost')),category_id:Number(f.get('category')),active:false,features:list('features'),included:list('included')},current.access_token,{Prefer:'return=representation'});
   if(!Array.isArray(rows)||rows.length!==1||rows[0].sku!==sku)throw Error('unexpected response');
   saved=true;if(session!==current)return;const next=await getCatalog(current.access_token);if(session!==current)return;products=next;query='';category='';dialog.close();render();msg('Borrador creado y auditado. Agrega fotografías antes de publicar.');
  }catch{if(session===current&&dialog.open)$('#dialog-error').textContent=saved?'Borrador guardado, pero no se pudo recargar. Ingresa nuevamente.':'No se creó el borrador. Verifica SKU único, datos y MFA. Los SKU retirados no se pueden reutilizar.'}
  finally{if(btn.isConnected)btn.disabled=saved}
 };
}
function editProduct(sku){if(!canWrite())return;const p=products.find(x=>x.sku===sku);if(!p)return;const inv=view==='inventory',current=session;
 modal(inv?'Conteo de inventario':'Editar producto', '<p class="edit-sku">'+E(p.sku)+' · '+E(p.nombre)+'</p><form id="edit-form">'+(inv?'<p>Stock reservado: '+E(p.reserved)+' unidades. '+(Number.isInteger(p.stock)?'Conteo anterior: '+p.stock:'Primer conteo confirmado.')+'</p><label>Stock físico total<input name="stock" type="number" min="'+p.reserved+'" max="2147483647" step="1" required value="'+E(p.stock??'')+'"></label><p>El ajuste se registra en el historial. Stock disponible = físico − reservado.</p>':'<label>Nombre<input name="name" required maxlength="250" value="'+E(p.nombre)+'"></label><label>Categoría<select name="category">'+categories.map(c=>'<option value="'+E(c.id)+'" '+(c.id===p.categoryId?'selected':'')+'>'+E(c.name)+'</option>').join('')+'</select></label><div class="field-pair"><label>Precio venta CLP<input type="number" name="price" required min="1" max="2147483647" step="1" value="'+p.precio+'"></label><label>Costo adquisición CLP<input type="number" name="cost" min="0" max="2147483647" step="1" value="'+E(p.cost??'')+'" placeholder="Sin informar"></label></div><p id="margin-preview"></p><label>Descripción<textarea name="description" required maxlength="4000">'+E(p.description)+'</textarea></label><label>Destacado<textarea name="highlight" maxlength="1000">'+E(p.highlight)+'</textarea></label><label>Características (una por línea)<textarea name="features" maxlength="8000">'+E((p.features||[]).join('\n'))+'</textarea></label><label>Contenido incluido (uno por línea)<textarea name="included" maxlength="4000">'+E((p.included||[]).join('\n'))+'</textarea></label><label class="check-field"><input type="checkbox" name="active" '+(p.active?'checked':'')+'> Activo para la tienda (requiere fotografías)</label><p>Los cambios de productos activos se reflejan en la tienda al volver a cargar.</p>')+'<button class="primary">Guardar cambios</button></form>');
 const form=$('#edit-form');
 if(!inv){const updateMargin=()=>{const f=new FormData(form),v=Number(f.get('price')),c=f.get('cost');$('#margin-preview').textContent=c!==''&&v>0?'Diferencia referencial: '+money(v-Number(c))+' · '+((v-Number(c))/v*100).toFixed(1)+'% (sin ajuste IVA ni comisiones)':'Costo no informado'};form.addEventListener('input',updateMargin);updateMargin()}
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');if(button.disabled||session!==current||!canWrite())return;button.disabled=true;const f=new FormData(form);let saved=false;
 if(!inv&&f.has('active')&&!p.imagenes?.length){$('#dialog-error').textContent='Agrega al menos una fotografía antes de activar el producto.';button.disabled=false;return}
 try{const filter='?sku=eq.'+encodeURIComponent(p.sku),headers={Prefer:'return=representation'};let rows;
 if(inv){const amount=Number(f.get('stock'));if(!Number.isInteger(amount)||amount<p.reserved)throw Error();rows=Number.isInteger(p.stock)?await api('/rest/v1/rt_inventory'+filter+'&updated_at=eq.'+encodeURIComponent(p.stockVersion),'PATCH',{on_hand:amount},current.access_token,headers):await api('/rest/v1/rt_inventory','POST',{sku:p.sku,on_hand:amount},current.access_token,headers)}
 else{const list=n=>String(f.get(n)).split('\n').map(x=>x.trim()).filter(Boolean);rows=await api('/rest/v1/rt_products'+filter+'&updated_at=eq.'+encodeURIComponent(p.version),'PATCH',{name:String(f.get('name')).trim(),description:String(f.get('description')).trim(),highlight:String(f.get('highlight')).trim(),price_clp:Number(f.get('price')),cost_clp:f.get('cost')===''?null:Number(f.get('cost')),category_id:Number(f.get('category')),active:f.has('active'),features:list('features'),included:list('included')},current.access_token,headers)}
 if(!Array.isArray(rows)||rows.length!==1)throw Error('conflict');saved=true;if(session!==current)return;products=await getCatalog(current.access_token);if(session!==current)return;dialog.close();render();msg(inv?'Conteo guardado y auditado.':'Producto guardado. La tienda refleja el cambio al volver a cargar.');
 }catch{if(session===current&&dialog.open)$('#dialog-error').textContent=saved?'Cambio guardado, pero no se pudo recargar el catálogo. Cierra sesión e ingresa de nuevo.':'No se guardó. Verifica MFA y datos, o recarga si el registro fue modificado por otra sesión.'}finally{if(button.isConnected)button.disabled=saved}}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-view],[data-go],[data-edit],[data-images]');if(!b)return;if(b.dataset.images)openImages(b.dataset.images);else if(b.dataset.edit)editProduct(b.dataset.edit);else go(b.dataset.view||b.dataset.go)});
authUI();
if(configured){msg('Acceso restringido a usuarios autorizados.');}else{fetch('../data/productos.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(p=>{products=p.map(x=>({...x,active:true}));msg('Vista previa de solo lectura: usa los datos públicos de la tienda. Supabase no está conectado. No se registran pedidos ni modificaciones.');render()}).catch(()=>{msg('No fue posible cargar el catálogo.');content.innerHTML='<p>Intenta recargar la página.</p>'})}
})();