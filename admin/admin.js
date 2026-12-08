(()=>{'use strict';
const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n),norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/* V8 contextual financial help. Public-safe copy; no real cost data. */
const financialHelp = Object.freeze({
  "legacy_cost": [
    "Costo adquisición actual",
    "Campo histórico en CLP por unidad. Ingresa solo el costo respaldado; confirma si incluye flete, arancel e IVA antes de migrarlo a V8. No uses precio de catálogo ni el factor histórico como costo real. Vacío = sin informar; cero = confirmado."
  ],
  "sale_price": [
    "Precio venta CLP",
    "Precio final de venta al cliente, en pesos chilenos. No es el costo de adquisición. En V8 se distinguirán neto, IVA y precio por canal."
  ],
  "shipping_charged": [
    "Despacho cobrado al cliente",
    "Monto CLP que paga el cliente por despacho. No es lo que cobra el transportista a Remotoys. Ingresa 0 solo cuando sea gratuito o retiro; vacío si aún está por coordinar."
  ],
  "shipping_tariff": [
    "Tarifa de despacho",
    "Monto CLP que se cobrará al cliente para esta comuna y tramo de peso. Usa una tarifa aprobada; no confundir con el costo real del courier."
  ],
  "free_shipping": [
    "Envío gratis desde",
    "Subtotal de productos después de descuento desde el cual el cliente no paga despacho. El costo del courier sigue existiendo. Vacío si no hay umbral."
  ],
  "discount_value": [
    "Valor descuento",
    "Si el tipo es porcentaje, ingresa puntos porcentuales: 10 = 10%. Si es monto fijo, ingresa CLP. Se descuenta de la venta, no del costo de adquisición."
  ],
  "discount_min": [
    "Compra mínima",
    "Subtotal mínimo de productos requerido para aplicar el código. Ingresa CLP; cero si no existe mínimo."
  ],
  "weight_limit": [
    "Peso máximo del tramo",
    "Límite superior en kg facturables del tramo. Se usa el mayor entre peso real y volumétrico según regla vigente; no inventes cobertura."
  ],
  "exw_usd": [
    "Mercadería EXW USD",
    "Precio unitario en dólares en fábrica, según Commercial Invoice/cotización. No incluye traslado de origen ni flete internacional; evita volver a sumarlos si ya están incluidos en FOB."
  ],
  "fob_usd": [
    "Mercadería FOB USD",
    "Precio unitario hasta el punto FOB pactado. Consulta factura e Incoterm; no dupliques gastos de origen ya incluidos."
  ],
  "fx": [
    "Tipo de cambio CLP/USD",
    "Pesos por dólar aplicados a esta compra o cálculo. Usa tipo efectivo documentado para costo real; en simulación, indica fecha y supuesto."
  ],
  "landed_factor": [
    "Factor puesto Chile (estimado)",
    "Multiplicador de simulación sobre EXW × tipo de cambio. La plantilla anterior usaba 1,7 como supuesto editable, no como dato real. No sumes nuevamente los gastos incluidos en el factor."
  ],
  "origin": [
    "Gastos de origen",
    "Retiro, transporte y manejo en origen no incluidos en Incoterm. Registra importe documentado y prorratea entre SKU según criterio elegido."
  ],
  "international_freight": [
    "Flete internacional",
    "Costo de transporte internacional del lote. Distribuye por peso, volumen, valor u otro criterio documentado; no confundas con entrega al cliente."
  ],
  "insurance": [
    "Seguro internacional",
    "Prima de seguro de la carga según póliza/factura. No ingreses el valor asegurado de la mercadería."
  ],
  "cif": [
    "Valor CIF",
    "Base de mercadería, flete y seguro para el cálculo aduanero según documentación. Es una base calculada; no se suma como un costo adicional."
  ],
  "duty": [
    "Arancel / Ad Valorem",
    "Derecho aduanero efectivamente pagado según DIN, clasificación y origen. Usa el monto documentado; no asumas una tasa fija ni preferencia."
  ],
  "import_vat": [
    "IVA de importación",
    "IVA pagado en la importación según DIN. Regístralo separado; solo la parte no recuperable integra el costo económico."
  ],
  "customs_agent": [
    "Agente de aduana",
    "Honorarios y servicios del agente según factura. Separa neto e IVA y evita duplicar gastos de terceros incluidos."
  ],
  "handling": [
    "Manipuleo",
    "Cargos por manejo de carga según liquidación. Ingresa solo lo no incluido en otros servicios."
  ],
  "port": [
    "Gastos portuarios",
    "Servicios y cargos de puerto o terminal documentados, separados de flete y manipuleo si corresponden."
  ],
  "deconsolidation": [
    "Desconsolidación",
    "Costo de separar la carga de un contenedor consolidado. Registra el cargo real si aplica."
  ],
  "bl_fee": [
    "BL fee",
    "Cargo documental del Bill of Lading o conocimiento de embarque. No es el valor del flete."
  ],
  "opening": [
    "Apertura",
    "Cargo específico por apertura de carga o contenedor, si fue facturado."
  ],
  "local_freight": [
    "Transporte local de ingreso",
    "Transporte desde puerto/bodega a recepción Remotoys. No es el despacho de venta al cliente."
  ],
  "storage_extra": [
    "Aforo, bodegaje y sobreestadía",
    "Gastos excepcionales de importación, cuando estén documentados. No duplicar bodegaje ni registrar un gasto inexistente."
  ],
  "allocation": [
    "Prorrateo del lote",
    "Distribuye gastos compartidos por unidades, valor, peso o volumen según naturaleza. La suma asignada debe coincidir con el gasto del lote."
  ],
  "landed_cost": [
    "Costo unitario puesto Chile",
    "Costo de adquisición más gastos de importación y transporte asignados, incluyendo impuestos no recuperables. Calculado por SKU; no volver a sumar los componentes en rentabilidad."
  ],
  "vat_credit": [
    "IVA recuperable",
    "Parte del IVA soportado que corresponde a crédito fiscal según documentación y régimen. Valida con contador; no asumas automáticamente que todo IVA se recupera."
  ],
  "sale_net": [
    "Venta neta",
    "Precio de venta sin IVA, después de descuentos. No es efectivo recibido ni utilidad."
  ],
  "sale_gross": [
    "Venta bruta",
    "Precio final con impuestos aplicables. Si ingresas precio neto B2B, el sistema calcula el bruto con la tasa configurada."
  ],
  "channel_price": [
    "Precio por canal",
    "Precio de venta para Mercado Libre, B2B, B2C directo o web. Usa lista específica; no confundas con costo ni supongas igualdad de canales."
  ],
  "b2b_price": [
    "Precio negociado B2B",
    "Precio pactado con ese cliente/SKU y tramo de cantidad. Indica si es neto o bruto, vigencia y condiciones. No afecta otras cuentas."
  ],
  "commission_rate": [
    "Comisión variable",
    "Porcentaje vigente según contrato, categoría y modalidad de venta. Define base neta/bruta, con/sin envío e IVA del cargo. El 20% de la plantilla antigua era simulación."
  ],
  "commission_fixed": [
    "Cargo fijo",
    "Cargo de plataforma por unidad u orden, según liquidación o regla vigente. Indica base y evita duplicar cargos incluidos en comisión."
  ],
  "payment_fee": [
    "Comisión de pago",
    "Cargo por procesar el pago. Solo registra el cargo adicional real o estimado; si ya está incluido en comisión marketplace, no lo sumes dos veces."
  ],
  "shipping_cost": [
    "Costo real de despacho",
    "Monto que cobra el courier o marketplace por entregar el pedido, separado de lo cobrado al comprador. Usa factura/liquidación; distingue IVA recuperable."
  ],
  "packaging": [
    "Embalaje de venta",
    "Caja, bolsa, protección y etiqueta utilizadas para preparar la venta. Registra costo por unidad u orden; no dupliques empaque original incluido en adquisición."
  ],
  "ads": [
    "Publicidad atribuible",
    "Gasto publicitario asignado a una venta o campaña con criterio documentado. Publicidad general sin atribución va a gastos del período."
  ],
  "returns": [
    "Devoluciones y ajustes",
    "Reembolso, costo de devolución, comisión no recuperada u otro ajuste documentado. Vincula al pedido y evita descontar dos veces la nota de crédito."
  ],
  "warranty": [
    "Garantía / postventa",
    "Costo real de garantía o provisión estimada identificada como tal. No convertir una estimación en gasto conciliado."
  ],
  "other_variable": [
    "Otros costos variables",
    "Gasto directamente asociado a la operación, respaldado y no incluido en otra categoría. Detalla concepto y si es por unidad o pedido."
  ],
  "settlement": [
    "Liquidación recibida",
    "Monto efectivamente abonado por el canal según liquidación. Puede diferir de venta y margen por retenciones, plazos o ajustes."
  ],
  "gross_margin": [
    "Margen bruto",
    "(Venta neta − costo de mercadería) / venta neta. No descuenta comisiones, embalaje ni despacho."
  ],
  "contribution": [
    "Margen de contribución",
    "(Ingreso neto − costos variables económicos) / ingreso neto. No equivale a utilidad neta ni al dinero liquidado."
  ],
  "markup": [
    "Markup sobre costo",
    "(Venta neta − costo) / costo. No es margen sobre venta. La fórmula de la antigua planilla mayorista usaba este denominador."
  ],
  "target_margin": [
    "Margen objetivo",
    "Porcentaje deseado sobre ingreso neto para este canal. No es una tasa garantizada. Usa para simular precio mínimo."
  ],
  "minimum_price": [
    "Precio mínimo rentable",
    "Precio calculado para alcanzar el margen objetivo con los costos y reglas confirmados. Si faltan datos o no existe solución, mostrar pendiente."
  ],
  "fixed_period": [
    "Gastos fijos del período",
    "Bodega, software, contabilidad y otros gastos generales. Registra por período; no descontar arbitrariamente de cada SKU."
  ],
  "source": [
    "Fuente y estado",
    "Indica factura, DIN, contrato, liquidación o supuesto. Distingue pendiente, estimado y real; no reemplaces datos desconocidos por cero."
  ]
});
let financialHelpSerial=0;
function attachFinancialHelp(root){
 const legacy={cost:'legacy_cost',price:'sale_price',shipping:'shipping_charged',fee:'shipping_tariff',free:'free_shipping',max_kg:'weight_limit',value:'discount_value',min:'discount_min'};
 for(const input of root.querySelectorAll('label > input, label > select')){
  const label=input.parentElement;
  const key=input.dataset.financialHelp||legacy[input.name];
  if(!key||!financialHelp[key]||label.querySelector('.financial-help'))continue;
  // Existing forms use these names only for commercial fields; future forms use data-financial-help explicitly.
  if((input.name==='value'||input.name==='min')&&!input.closest('form')?.querySelector('[name="kind"]'))continue;
  const [title,tip]=financialHelp[key],id='financial-help-'+(++financialHelpSerial);
  const head=document.createElement('span'),caption=document.createElement('span'),control=document.createElement('span'),bubble=document.createElement('span');
  head.className='financial-help-head';caption.className='financial-help-caption';control.className='financial-help';bubble.className='financial-help-tip';
  // Keep the original wrapping label and input semantics. The help trigger has its own keyboard handling and never submits the form.
  for(const node of Array.from(label.childNodes)){if(node!==input)caption.append(node);}
  control.tabIndex=0;control.setAttribute('role','button');control.setAttribute('aria-label','Ayuda: '+title);control.setAttribute('aria-expanded','false');control.setAttribute('aria-controls',id);control.textContent='?';
  bubble.id=id;bubble.setAttribute('role','tooltip');bubble.textContent=tip;bubble.hidden=true;
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),id].filter(Boolean).join(' '));
  let pinned=false;const show=()=>{bubble.hidden=false;control.setAttribute('aria-expanded','true')};const hide=()=>{pinned=false;bubble.hidden=true;control.setAttribute('aria-expanded','false')};const toggle=()=>{if(pinned)hide();else{pinned=true;show()}};
  control.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show()});control.addEventListener('pointerleave',()=>{if(!pinned&&document.activeElement!==control)hide()});
  control.addEventListener('focus',show);control.addEventListener('blur',hide);control.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggle()});
  control.addEventListener('keydown',e=>{if(e.key==='Escape'&&!bubble.hidden){e.preventDefault();e.stopPropagation();hide()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}});
  head.append(caption,control,bubble);label.insertBefore(head,input);
 }
}

const titles={dashboard:'Resumen',products:'Productos',categories:'Categorías',home:'Diseño de tienda',media:'Multimedia',marketing:'Marketing y descuentos',shipping:'Despachos',inventory:'Inventario',orders:'Pedidos',requests:'Solicitudes web',customers:'Clientes',wholesale:'Mayoristas',payments:'Pagos',audit:'Historial',settings:'Configuración'};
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
function settings(){return '<h1>Configuración</h1><div class="panel settings-list"><div><strong>Base de datos</strong><p>'+ (session?'Sesión autorizada en Supabase.':'No hay sesión de base de datos activa.')+'</p></div><div><strong>Acceso</strong><p>'+(session?'Rol '+E(role)+'; '+(canWrite()?'edición habilitada mediante MFA.':'activa MFA para habilitar la edición.'):'Vista pública de información de catálogo; no es un acceso administrativo.')+'</p></div><div><strong>Pagos</strong><p>Mercado Pago sin configurar. No se realizan cobros.</p></div><div><strong>Publicación de catálogo</strong><p>La tienda consulta el catálogo activo de Supabase. El catálogo SEO estático se mantiene por separado.</p></div>'+(session&&['owner','admin'].includes(role)?'<div><strong>Doble factor</strong><p>'+(canWrite()?'Verificado en esta sesión.':'Configura o verifica tu aplicación de autenticación para habilitar cambios.')+'</p><button id="mfa-open">'+(canWrite()?'Agregar autenticador de respaldo':'Activar / verificar MFA')+'</button></div>':'')+'</div>'+(canOwn()?'<section class="panel"><h2>Equipo y permisos</h2><p>El propietario controla los accesos. Los administradores gestionan la operación comercial con MFA, sin acceso a la administración de usuarios ni al historial global.</p><div id="team-manager"></div></section><section class="panel"><h2>Respaldo y conservación</h2><p>Exportación operativa cifrada localmente, exclusiva del propietario. No incluye credenciales, archivos binarios ni una imagen completa de la base de datos.</p><button id="backup-open">Exportar / verificar respaldo cifrado</button><button id="purge-requests">Eliminar solicitudes de más de 30 días</button></section>':'')}
function render(){if(configured&&!session)return;$('#header-title').textContent=titles[view];document.querySelectorAll('[data-view]').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(view==='dashboard'){content.innerHTML=dashboard();if(canWrite())loadCommerceSummary();}else if(view==='products'||view==='inventory'){const inv=view==='inventory';content.innerHTML=catalog(inv);tableBody(inv);$('#search').addEventListener('input',e=>{query=e.target.value;tableBody(inv)});$('#category').addEventListener('change',e=>{category=e.target.value;tableBody(inv)});$('#reset').onclick=()=>{query='';category='';render()};if($('#export'))$('#export').onclick=csv;if($('#review-catalog'))$('#review-catalog').onclick=openCatalogReview;if($('#new-product'))$('#new-product').onclick=openDraft;if(inv&&canWrite())loadSkuLogistics();}else if(view==='categories'){loadCategoryManager();}else if(view==='home'){loadHomeEditor();}else if(view==='media'){loadMediaLibrary();}else if(view==='marketing'||view==='shipping'){loadCommercialRules(view);}else if(view==='wholesale'){loadWholesale();}else if(view==='customers'&&canWrite()){loadCustomers();}else if(view==='orders'&&canWrite()){loadOrders();}else if(view==='requests'){loadWebRequests();}else if(view==='audit'){content.innerHTML='<h1>Historial de modificaciones</h1><p>Registro de cambios en catálogo, inventario, clientes y pedidos. Requiere doble factor.</p><div id="audit-table"></div>';loadAudit();}else if(view==='settings'){content.innerHTML=settings();if($('#mfa-open'))$('#mfa-open').onclick=openMfa;if(canOwn()){loadTeam();$('#backup-open').onclick=openBackup;$('#purge-requests').onclick=purgeRequests;}}else content.innerHTML='<h1>'+E(titles[view])+'</h1><section class="empty"><h2>Módulo pendiente de habilitación</h2><p>No se han cargado registros comerciales. El modelo de datos está preparado, pero la gestión de este módulo aún no está implementada.</p></section>'}
async function loadSkuLogistics(){
 const current=session,target=document.createElement('section');target.className='panel sku-logistics';content.append(target);target.innerHTML='<h2>Datos logísticos por SKU</h2><p>El peso facturable es el mayor entre el peso real y el volumétrico (alto × ancho × largo / 4000). Usa medidas del embalaje.</p><p role="status">Cargando…</p>';
 try{
 const rows=await api('/rest/v1/rpc/rt_logistics_inventory','POST',{},current.access_token);if(session!==current||!target.isConnected)return;
 const fmt=n=>n==null?'—':Number(n).toLocaleString('es-CL',{maximumFractionDigits:3});
 target.innerHTML='<h2>Datos logísticos por SKU</h2><p>Peso real en kg; medidas del embalaje en cm. El mayor peso se utiliza para cotizar.</p><div class="toolbar"><button id="sku-template">Descargar plantilla CSV</button><button id="sku-bulk" class="primary">Carga masiva</button></div><p>'+rows.filter(r=>r.billable_kg!=null).length+' de '+rows.length+' SKU con medidas completas.</p><div class="table-wrap" tabindex="0"><table><thead><tr><th>Producto / SKU</th><th>Real kg</th><th>Alto × ancho × largo cm</th><th>Volumétrico kg</th><th>Facturable kg</th><th>Acción</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+E(r.name)+'<small>'+E(r.sku)+'</small></td><td>'+E(fmt(r.weight_kg))+'</td><td>'+[r.height_cm,r.width_cm,r.length_cm].map(n=>E(fmt(n))).join(' × ')+'</td><td>'+E(fmt(r.volumetric_kg))+'</td><td><strong>'+E(fmt(r.billable_kg))+'</strong></td><td><button data-log-edit="'+i+'">Editar medidas</button></td></tr>').join('')+'</tbody></table></div>';
 $('#sku-template').onclick=()=>{const url=URL.createObjectURL(new Blob([RTSkuImport.template(rows)],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='remotoys-carga-sku.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const alive=()=>session===current&&canWrite()&&dialog.open;
 async function commitBatch(payload,button){if(button.disabled||!alive())return;button.disabled=true;let saved=false;try{const n=await api('/rest/v1/rpc/rt_bulk_sku_update','POST',{p_rows:payload},current.access_token);if(n!==payload.length)throw Error('unexpected response');saved=true;if(!alive())return;const fresh=await getCatalog(current.access_token);if(!alive())return;products=fresh;dialog.close();render();msg(n+' SKU actualizados.')}catch{if(alive())$('#dialog-error').textContent=saved?'Cambios guardados. Recarga inventario.':'Carga rechazada: no se aplicaron cambios. Revisa datos, reservas y modificaciones concurrentes.'}finally{if(button.isConnected)button.disabled=saved}}
 target.onclick=e=>{const b=e.target.closest('[data-log-edit]');if(!b)return;const r=rows[Number(b.dataset.logEdit)];modal('Medidas · '+r.sku,'<form id="log-form"><p>Dimensiones del producto embalado. Completa los cuatro datos.</p>'+[['weight_kg','Peso real (kg)',1000],['height_cm','Alto (cm)',300],['width_cm','Ancho (cm)',300],['length_cm','Largo (cm)',300]].map(([k,label,max])=>'<label>'+label+'<input type="number" name="'+k+'" required min="0.001" max="'+max+'" step="0.001" value="'+E(r[k]??'')+'"></label>').join('')+'<p id="log-weight" role="status"></p><button class="primary">Guardar medidas</button></form>');const form=$('#log-form'),calc=()=>{const f=new FormData(form),v=['weight_kg','height_cm','width_cm','length_cm'].map(k=>Number(f.get(k)));$('#log-weight').textContent=v.every(x=>x>0)?'Peso volumétrico: '+fmt(v[1]*v[2]*v[3]/4000)+' kg · Facturable: '+fmt(Math.max(v[0],v[1]*v[2]*v[3]/4000))+' kg':''};form.oninput=calc;calc();form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),payload={sku:r.sku,logistics_version:r.logistics_version??null};for(const k of ['weight_kg','height_cm','width_cm','length_cm'])payload[k]=Number(f.get(k));commitBatch([payload],form.querySelector('button'))}};
 $('#sku-bulk').onclick=()=>{modal('Carga masiva por SKU','<p>Usa la plantilla CSV, compatible con Excel. Completa solo lo que deseas modificar: los campos vacíos no se cambian. Para medidas debes completar peso, alto, ancho y largo juntos. No se modifican reservas, imágenes, categorías ni datos de clientes.</p><label>Archivo CSV<input type="file" id="sku-file" accept=".csv,.tsv,text/csv,text/tab-separated-values"></label><button id="sku-preview" type="button">Validar y previsualizar</button><div id="sku-preview-result" role="status"></div>');const button=$('#sku-preview'),input=$('#sku-file'),result=$('#sku-preview-result');let batch=null;input.onchange=()=>{batch=null;result.replaceChildren()};button.onclick=async()=>{const file=input.files[0];if(!file||button.disabled||!alive())return;button.disabled=true;batch=null;result.textContent='Validando…';try{if(file.size>200000)throw Error('Máximo 200 KB.');const latest=await api('/rest/v1/rpc/rt_logistics_inventory','POST',{},current.access_token);const parsed=RTSkuImport.prepare(await file.text(),latest);if(!alive()||input.files[0]!==file)return;if(parsed.errors.length){result.innerHTML='<p>No se aplicará ningún cambio.</p><ul>'+parsed.errors.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>';return}if(!parsed.changes.length){result.textContent='No hay cambios para aplicar.';return}batch=parsed.changes.map(x=>x.payload);result.innerHTML='<p>'+batch.length+' SKU cambiarán. Revisa los valores antes de confirmar. Si cambian mientras tanto, la carga será rechazada completa.</p><div class="table-wrap"><table><thead><tr><th>SKU</th><th>Campo</th><th>Actual</th><th>Nuevo</th></tr></thead><tbody>'+parsed.changes.flatMap(r=>r.changes.map(c=>'<tr><td>'+E(r.sku)+'</td><td>'+E(c.field)+'</td><td>'+E(c.before??'Sin informar')+'</td><td>'+E(c.after)+'</td></tr>')).join('')+'</tbody></table></div><button class="primary" id="apply-sku-bulk">Confirmar carga</button>';$('#apply-sku-bulk').onclick=()=>{if(batch)commitBatch(batch,$('#apply-sku-bulk'))}}catch(e){if(alive())result.textContent=e.message||'No se pudo validar el archivo.'}finally{if(button.isConnected)button.disabled=false}}};
 }catch{if(target.isConnected)target.innerHTML='<h2>Datos logísticos</h2><p>No se pudieron consultar las medidas. Verifica tu sesión y la migración.</p>'}
}
async function loadCommercialRules(module){
 const current=session,isDiscount=module==='marketing';content.innerHTML='<h1>'+E(titles[module])+'</h1><p>'+(isDiscount?'Códigos promocionales y enlaces comerciales. El servidor valida los importes; no se instalan rastreadores.':'Configura cobros por comuna y tramo de peso facturable. Sin dimensiones o tarifa activa, el despacho queda por coordinar.')+'</p><section class="panel" id="rules-manager"></section>';const target=$('#rules-manager');
 if(!canWrite()){target.textContent='Se requiere acceso operativo y MFA.';return}
 target.textContent='Cargando…';
 try{
 const data=await api('/rest/v1/rpc/rt_commercial_rules','POST',{},current.access_token);if(session!==current||!target.isConnected)return;
 const rows=isDiscount?data.discounts:data.shipping;
 const report=isDiscount?await api('/rest/v1/rpc/rt_campaign_report','POST',{},current.access_token):[];if(session!==current||!target.isConnected)return;
 const dateField=x=>x?new Date(x).toISOString().slice(0,16):'';
 const fields=r=>isDiscount?'<label>Código<input name="code" required maxlength="32" pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,31}" value="'+E(r?.code||'')+'" '+(r?'readonly':'')+'></label><label>Tipo<select name="kind"><option value="percent" '+(r?.kind==='percent'?'selected':'')+'>Porcentaje</option><option value="fixed" '+(r?.kind==='fixed'?'selected':'')+'>Monto CLP</option></select></label><div class="field-pair"><label>Valor<input name="value" type="number" min="1" max="100000000" step="1" required value="'+E(r?.value??'')+'"></label><label>Compra mínima CLP<input name="min" type="number" min="0" step="1" required value="'+E(r?.min_clp??0)+'"></label></div><label>Inicio UTC (opcional)<input name="start" type="datetime-local" value="'+E(dateField(r?.starts_at))+'"></label><label>Vencimiento UTC (opcional)<input name="end" type="datetime-local" value="'+E(dateField(r?.ends_at))+'"></label><label>Nombre de campaña<input name="campaign" maxlength="80" value="'+E(r?.campaign||'')+'"></label>':'<label>Región<select name="region" required>'+['Arica y Parinacota','Tarapacá','Antofagasta','Atacama','Coquimbo','Valparaíso','Metropolitana','O’Higgins','Maule','Ñuble','Biobío','La Araucanía','Los Ríos','Los Lagos','Aysén','Magallanes'].map(x=>'<option value="'+E(x)+'" '+(norm(x).replace(/’/g,"'")===r?.region?'selected':'')+'>'+E(x)+'</option>').join('')+'</select></label><label>Comuna de destino<input name="commune" required maxlength="80" value="'+E(r?.commune||'')+'" '+(r?'readonly':'')+'></label><label>Peso máximo del tramo (kg)<input name="max_kg" type="number" min="0.001" max="100000" step="0.001" required value="'+E(r?.max_kg??'')+'" '+(r?'readonly':'')+'></label><label>Tarifa CLP<input type="number" name="fee" min="0" max="100000000" step="1" required value="'+E(r?.fee_clp??'')+'"></label><label>Envío gratis desde (subtotal después de descuento)<input type="number" name="free" min="1" step="1" value="'+E(r?.free_from_clp??'')+'"></label>';
 target.innerHTML='<button id="new-rule" class="primary">'+(isDiscount?'Nuevo código':'Nueva tarifa')+'</button><div class="table-wrap"><table><thead><tr><th>'+(isDiscount?'Código / campaña':'Zona')+'</th><th>Valor</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+E(isDiscount?r.code:r.region)+'<small>'+E(isDiscount?r.campaign:r.commune+' · hasta '+r.max_kg+' kg')+'</small></td><td>'+E(isDiscount?(r.kind==='percent'?r.value+'%':money(r.value)):money(r.fee_clp))+'</td><td>'+E(r.active?'Activo':'Inactivo')+'</td><td><button data-rule-edit="'+i+'">Editar</button>'+(isDiscount?'<button data-rule-link="'+i+'">Enlace campaña</button>':'')+'</td></tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p>No hay reglas configuradas.</p>')+(isDiscount?'<p>Los códigos son reutilizables mientras estén activos. No hay límites de uso ni atribución por píxel en esta versión.</p>':'<p>La tarifa se selecciona por comuna y el primer tramo que cubra el peso facturable. Remotoys define los valores; no son cotizaciones de un courier. Sin tarifa o medidas completas, despacho pendiente.</p>');
 if(isDiscount){target.insertAdjacentHTML('beforeend','<h2>Resultados por campaña</h2><p>Pedidos registrados con código; no representa visitas ni conversiones de anuncios.</p><div class="table-wrap"><table><thead><tr><th>Campaña / código</th><th>Pendientes</th><th>Confirmados</th><th>Entregados</th><th>Cancelados</th><th>Descuentos entregados</th><th>Venta neta productos entregados</th></tr></thead><tbody>'+report.map(r=>'<tr><td>'+E(r.campaign||'Sin campaña')+'<small>'+E(r.code)+'</small></td><td>'+E(r.pending)+'</td><td>'+E(r.confirmed)+'</td><td>'+E(r.fulfilled)+'</td><td>'+E(r.cancelled)+'</td><td>'+E(money(r.fulfilled_discount_clp))+'</td><td>'+E(money(r.fulfilled_net_products_clp))+'</td></tr>').join('')+'</tbody></table></div>'+(report.length?'':'<p>Aún no hay pedidos con descuento registrado.</p>'))}
 function edit(r){if(!canWrite()||session!==current)return;modal(isDiscount?'Código de descuento':'Tarifa de envío','<form id="rule-form">'+fields(r)+'<label class="check-field"><input type="checkbox" name="active" '+(r?.active?'checked':'')+'> Activo</label><button class="primary">Guardar</button></form>');const form=$('#rule-form');if(!isDiscount&&r)form.elements.region.disabled=true;form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current)return;const f=new FormData(form),date=k=>f.get(k)?new Date(String(f.get(k))+'Z').toISOString():null;let payload;
 if(isDiscount){payload={p_code:String(f.get('code')).trim().toUpperCase(),p_kind:f.get('kind'),p_value:Number(f.get('value')),p_min_clp:Number(f.get('min')),p_starts_at:date('start'),p_ends_at:date('end'),p_campaign:String(f.get('campaign')).trim(),p_active:f.has('active')};if(payload.p_kind==='percent'&&payload.p_value>100){$('#dialog-error').textContent='El porcentaje no puede superar 100.';return}}
 else payload={p_region:r?.region||f.get('region'),p_commune:String(f.get('commune')).trim(),p_max_kg:Number(f.get('max_kg')),p_fee_clp:Number(f.get('fee')),p_free_from_clp:f.get('free')===''?null:Number(f.get('free')),p_active:f.has('active')};
 btn.disabled=true;try{await api('/rest/v1/rpc/'+(isDiscount?'rt_save_discount':'rt_save_shipping_tier'),'POST',payload,current.access_token);if(session===current&&form.isConnected){dialog.close();loadCommercialRules(module)}}catch{if(form.isConnected)$('#dialog-error').textContent='No se guardó. Revisa valores, vigencia y permisos.'}finally{if(btn.isConnected)btn.disabled=false}};
 }
 $('#new-rule').onclick=()=>edit(null);target.onclick=e=>{const b=e.target.closest('[data-rule-edit],[data-rule-link]');if(!b)return;if(b.dataset.ruleEdit!==undefined)edit(rows[Number(b.dataset.ruleEdit)]);else{const row=rows[Number(b.dataset.ruleLink)];modal('Enlace de campaña','<form id="campaign-link"><label>Origen<select name="source"><option>instagram</option><option>facebook</option><option>whatsapp</option><option>email</option><option>otro</option></select></label><label>Medio<select name="medium"><option>organic</option><option>social</option><option>paid</option><option>referral</option></select></label><label>Enlace<input id="campaign-url" readonly></label><button type="button" id="copy-campaign">Copiar enlace</button></form><p id="copy-status" role="status"></p>');const form=$('#campaign-link'),update=()=>{const u=new URL('https://remotoys.cl/catalogo.html');u.search=new URLSearchParams({utm_source:form.elements.source.value,utm_medium:form.elements.medium.value,utm_campaign:row.campaign||row.code,coupon:row.code});$('#campaign-url').value=u.href};form.onchange=update;update();$('#copy-campaign').onclick=async()=>{try{await navigator.clipboard.writeText($('#campaign-url').value);$('#copy-status').textContent='Copiado'}catch{$('#campaign-url').select();$('#copy-status').textContent='Copia el enlace seleccionado.'}}}};
 }catch{if(target.isConnected)target.textContent='Módulo no disponible. Comprueba la migración y tu sesión.'}
}
const bannerKey=/^CB-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]webp$/;
async function bannerBlob(path,token){if(!bannerKey.test(path))throw Error('invalid banner');const r=await fetch(cfg.supabaseUrl+'/storage/v1/object/authenticated/rt-category-banners/'+encodeURIComponent(path),{headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('banner unavailable');const b=await r.blob();if(b.type!=='image/webp'||b.size>2097152)throw Error('invalid banner');return b}
async function uploadBanner(file,current){const blob=await prepareWebp(file),key='CB-'+crypto.randomUUID()+'.webp';if(session!==current||!canWrite())throw Error('session changed');const r=await fetch(cfg.supabaseUrl+'/storage/v1/object/rt-category-banners/'+key,{method:'POST',body:blob,headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+current.access_token,'Content-Type':'image/webp','x-upsert':'false'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('upload rejected');return key}
async function mediaRows(current){const rows=await api('/rest/v1/rpc/rt_media_library','POST',{},current.access_token);if(!Array.isArray(rows))throw Error('invalid media');return rows.filter(x=>bannerKey.test(x.path))}
function bannerOptions(rows,value){return '<option value="">Sin banner personalizado</option>'+rows.map((r,i)=>'<option value="'+E(r.path)+'" '+(r.path===value?'selected':'')+'>Imagen '+(i+1)+' · '+(r.public?'Publicada':'Privada')+' · '+E(r.path.slice(3,11))+'</option>').join('')}
async function loadMediaLibrary(){const current=session;content.innerHTML='<h1>Multimedia</h1><p>Biblioteca compartida de banners. Las imágenes no vinculadas a contenido publicado son privadas.</p><section class="panel" id="media-panel"></section>';const target=$('#media-panel');if(!canWrite()){target.textContent='Se requiere acceso operativo y MFA.';return}target.textContent='Cargando…';try{const rows=await mediaRows(current);if(session!==current||!target.isConnected)return;target.innerHTML='<p>'+rows.length+' / 60 imágenes (límite de almacenamiento)</p><form id="media-upload"><label>Subir imagen JPG, PNG o WebP<input type="file" name="file" required accept="image/jpeg,image/png,image/webp"></label><button class="primary">Subir a biblioteca</button></form><p id="media-status" role="status"></p><div class="media-grid">'+rows.map((r,i)=>'<article><img alt="Imagen '+(i+1)+'" data-banner-preview="'+E(r.path)+'"><strong>Imagen '+(i+1)+'</strong><small>'+E(r.path.slice(3,11))+' · '+(r.public?'Publicada':'Privada')+'</small><small>'+r.categories+' categorías'+(r.home_draft?' · Portada borrador':'')+'</small></article>').join('')+'</div>';const form=$('#media-upload');form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current)return;btn.disabled=true;try{await uploadBanner(form.elements.file.files[0],current);if(session===current&&target.isConnected)loadMediaLibrary()}catch{if(target.isConnected)$('#media-status').textContent='No se pudo subir. Verifica formato, tamaño y cuota.'}finally{btn.disabled=false}};
 for(const img of target.querySelectorAll('[data-banner-preview]')){try{const blob=await bannerBlob(img.dataset.bannerPreview,current.access_token);if(session!==current||!img.isConnected)break;const url=URL.createObjectURL(blob);img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url}catch{img.alt='Vista previa no disponible'}}
 }catch{if(target.isConnected)target.textContent='Biblioteca no disponible.'}}
async function loadHomeEditor(){
 const current=session;content.innerHTML='<h1>Diseño de tienda</h1><p>Edita la portada sin modificar el código. Guarda un borrador o publica explícitamente.</p><section class="panel" id="home-editor"></section>';
 const target=$('#home-editor');if(!canWrite()){target.textContent='Necesitas un rol operativo y doble factor.';return}
 target.textContent='Cargando contenido…';
 try{
  let state=await api('/rest/v1/rpc/rt_home_editor','POST',{},current.access_token);if(session!==current||!target.isConnected)return;
  const library=await mediaRows(current),history=await api('/rest/v1/rpc/rt_home_history','POST',{},current.access_token);if(session!==current||!target.isConnected)return;const draft=state.draft||{},active=products.filter(p=>p.active&&p.imagenes?.length),all=['categories','campaign','budget','featured','assistance'],labels={categories:'Categorías',campaign:'Modelo de campaña',budget:'Modelos por precio',featured:'Destacados',assistance:'Asesoría'};
  const defaults=['NO.16106','SG116PRO','BC1043','NO.C100S','G03063R','8054E','9502E','9002-1D'];
  const selected=Array.isArray(draft.featured_skus)?draft.featured_skus:defaults,sections=Array.isArray(draft.sections)?draft.sections:all,order=[...sections,...all.filter(k=>!sections.includes(k))],enabled=new Set(sections);
  const options=(val)=>'<option value="">Automático (actual)</option>'+active.map(p=>'<option value="'+E(p.sku)+'" '+(p.sku===val?'selected':'')+'>'+E(p.sku+' — '+p.nombre)+'</option>').join('');
  target.innerHTML='<form id="home-form"><h2>Banner principal</h2><label>Título<input name="title" maxlength="100" value="'+E(draft.title||'')+'" placeholder="Autos y maquinaria a control remoto."></label><label>Descripción<textarea name="lead" maxlength="400" placeholder="Texto comercial">'+E(draft.lead||'')+'</textarea></label><label>Texto del botón<input name="cta" maxlength="40" value="'+E(draft.cta||'')+'" placeholder="Ver catálogo"></label><label>Producto del banner<select name="hero_sku">'+options(draft.hero_sku)+'</select></label><label>Fotografía<select name="hero_photo"></select></label><label>Banner de biblioteca<select name="hero_banner">'+bannerOptions(library,draft.hero_banner)+'</select></label><label>Texto alternativo<input name="hero_banner_alt" maxlength="160" value="'+E(draft.hero_banner_alt||'')+'"></label><p>Sube nuevas imágenes en Multimedia. El banner seleccionado reemplaza la foto del producto.</p><div class="home-preview" id="home-preview"><div><strong id="home-preview-title"></strong><p id="home-preview-lead"></p><span id="home-preview-cta"></span></div><img id="home-preview-image" alt="Vista previa del banner"></div><h2>Campaña y destacados</h2><label>Modelo de campaña<select name="feature_sku">'+options(draft.feature_sku)+'</select></label><fieldset class="home-featured"><legend>Selecciona hasta 12 modelos destacados</legend>'+active.map(p=>'<label class="check-field"><input type="checkbox" name="featured" value="'+E(p.sku)+'" '+(selected.includes(p.sku)?'checked':'')+'>'+E(p.nombre)+' <small>'+E(p.sku)+'</small></label>').join('')+'</fieldset><h2>Orden y visibilidad de secciones</h2><p>El banner principal y la información de compra se mantienen.</p><div id="home-sections"></div><div class="toolbar"><button type="submit" class="primary" id="save-home">Guardar borrador</button><button type="button" id="publish-home">Publicar en tienda</button></div><p id="home-status" role="status"></p></form><section class="panel"><h2>Versiones publicadas</h2><p>Restaurar carga una versión como borrador, sin cambiar la tienda.</p><select id="home-revision">'+history.map(r=>'<option value="'+E(r.version)+'">'+(r.baseline?'Portada original':'Versión '+E(r.version)+' · '+E(r.title||'Sin título personalizado'))+'</option>').join('')+'</select><button id="restore-home" type="button">Restaurar como borrador</button></section>';
  const form=$('#home-form'),sectionBox=$('#home-sections'),status=$('#home-status'),photo=form.elements.hero_photo,hero=form.elements.hero_sku;
  let busy=false,previewUrl=null,previewSeq=0;
  const alive=()=>session===current&&target.isConnected;
  function currentProduct(){return active.find(x=>x.sku===hero.value)||active.find(x=>x.sku==='NO.16106')||active[0]}
  function drawPhotos(initial=false){const p=currentProduct(),n=p?.imagenes?.length||1;photo.innerHTML=Array.from({length:n},(_,i)=>'<option value="'+i+'">Foto '+(i+1)+'</option>').join('');if(initial&&Number.isInteger(draft.hero_photo)&&draft.hero_photo<n)photo.value=String(draft.hero_photo);else if(!hero.value&&p?.sku==='NO.16106'&&n>1)photo.value='1';preview()}
  async function preview(){const seq=++previewSeq,p=currentProduct(),path=p?.imagenes?.[Number(photo.value)||0],image=$('#home-preview-image');$('#home-preview-title').textContent=form.elements.title.value||'Autos y maquinaria a control remoto.';$('#home-preview-lead').textContent=form.elements.lead.value||'Buggies, autos y maquinaria RC.';$('#home-preview-cta').textContent=form.elements.cta.value||'Ver catálogo';if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}image.removeAttribute('src');if(form.elements.hero_banner.value){try{const blob=await bannerBlob(form.elements.hero_banner.value,current.access_token);if(alive()&&seq===previewSeq){previewUrl=URL.createObjectURL(blob);image.src=previewUrl}}catch{}return}if(!path)return;if(stagedImage.test(path)){try{const blob=await storageImage(path,current.access_token);if(alive()&&seq===previewSeq){previewUrl=URL.createObjectURL(blob);image.src=previewUrl}}catch{}}else image.src=safePhoto(path)}
  function drawSections(){sectionBox.innerHTML=order.map((key,i)=>'<div class="home-section-row"><label class="check-field"><input type="checkbox" data-home-section="'+key+'" '+(enabled.has(key)?'checked':'')+'>'+labels[key]+'</label><button type="button" data-home-move="'+i+'" data-delta="-1" aria-label="Subir '+labels[key]+'" '+(!i?'disabled':'')+'>↑</button><button type="button" data-home-move="'+i+'" data-delta="1" aria-label="Bajar '+labels[key]+'" '+(i===order.length-1?'disabled':'')+'>↓</button></div>').join('')}
  sectionBox.onchange=e=>{const k=e.target.dataset.homeSection;if(!k)return;e.target.checked?enabled.add(k):enabled.delete(k)};
  sectionBox.onclick=e=>{const b=e.target.closest('[data-home-move]');if(!b||b.disabled)return;const i=Number(b.dataset.homeMove),j=i+Number(b.dataset.delta);[order[i],order[j]]=[order[j],order[i]];drawSections()};
  hero.onchange=()=>drawPhotos();photo.onchange=preview;form.elements.hero_banner.onchange=preview;for(const k of ['title','lead','cta'])form.elements[k].oninput=()=>{ $('#home-preview-title').textContent=form.elements.title.value||'Autos y maquinaria a control remoto.';$('#home-preview-lead').textContent=form.elements.lead.value||'Buggies, autos y maquinaria RC.';$('#home-preview-cta').textContent=form.elements.cta.value||'Ver catálogo'};
  drawPhotos(true);drawSections();
  async function save(publish){if(busy||!alive()||!canWrite())return;const f=new FormData(form),featured=f.getAll('featured');if(f.get('hero_banner')&&!String(f.get('hero_banner_alt')).trim()){status.textContent='Agrega el texto alternativo del banner.';return}if(featured.length>12){status.textContent='Selecciona como máximo 12 destacados.';return}if(publish&&!window.confirm('¿Publicar estos cambios de portada en la tienda?'))return;const content={title:String(f.get('title')).trim(),lead:String(f.get('lead')).trim(),cta:String(f.get('cta')).trim(),hero_sku:String(f.get('hero_sku')),hero_photo:Number(f.get('hero_photo')),hero_banner:String(f.get('hero_banner')),hero_banner_alt:String(f.get('hero_banner_alt')).trim(),feature_sku:String(f.get('feature_sku')),featured_skus:featured,sections:order.filter(k=>enabled.has(k))};busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Guardando…';try{state=await api('/rest/v1/rpc/rt_save_home_content','POST',{p_expected:state.version,p_content:content,p_publish:publish},current.access_token);if(alive())status.textContent=publish?'Publicado. Recarga la tienda para ver el cambio.':'Borrador guardado. La tienda no ha cambiado.'}catch{if(alive())status.textContent='No se guardó. Comprueba permisos, productos activos y si otra persona modificó la portada.'}finally{busy=false;if(alive()){form.querySelectorAll('button').forEach(b=>b.disabled=false);drawSections()}}}
  form.onsubmit=e=>{e.preventDefault();save(false)};$('#publish-home').onclick=()=>save(true);$('#restore-home').onclick=async()=>{if(busy||!alive()||!canWrite()||!window.confirm('¿Reemplazar el borrador actual por la versión seleccionada?'))return;busy=true;try{await api('/rest/v1/rpc/rt_restore_home','POST',{p_expected:state.version,p_version:Number($('#home-revision').value)},current.access_token);if(alive())loadHomeEditor()}catch{if(alive())status.textContent='No se pudo restaurar. Comprueba la versión y los productos activos.'}finally{busy=false}};
 }catch{if(target.isConnected)target.textContent='Editor no disponible. Comprueba la migración y el acceso.'}
}
function openBackup(){if(!canOwn()||!window.RTBackup)return;const current=session;modal('Respaldo cifrado','<p>Contiene información comercial y datos de clientes. Guarda el archivo y la clave en lugares seguros separados. La clave no se recupera. No compartas el archivo por correo o GitHub.</p><form id="backup-form"><label>Frase de cifrado (mínimo 16 caracteres)<input name="secret" type="password" minlength="16" maxlength="256" required autocomplete="new-password"></label><label>Repetir frase<input name="confirm" type="password" minlength="16" maxlength="256" required autocomplete="new-password"></label><button class="primary">Generar archivo cifrado</button></form><hr><form id="verify-backup"><label>Archivo de respaldo<input name="file" type="file" accept=".json,application/json" required></label><label>Frase de cifrado<input name="secret" type="password" required minlength="16" maxlength="256" autocomplete="off"></label><button>Verificar localmente</button></form><p id="backup-status" role="status"></p><p>La verificación comprueba descifrado e integridad. No restaura los datos en producción.</p>');const f=$('#backup-form'),v=$('#verify-backup'),status=$('#backup-status');let busy=false;const alive=()=>session===current&&dialog.open&&f.isConnected&&canOwn();
 async function work(form,fn){if(busy||!alive())return;busy=true;dialog.querySelectorAll('button:not(#dialog-close)').forEach(b=>b.disabled=true);status.textContent='Procesando localmente…';try{await fn()}catch{if(alive())status.textContent='No se pudo completar. Revisa la frase, el archivo y la sesión.'}finally{for(const el of form.querySelectorAll('input[type=password]'))el.value='';busy=false;if(alive())dialog.querySelectorAll('button:not(#dialog-close)').forEach(b=>b.disabled=false)}}
 f.onsubmit=e=>{e.preventDefault();work(f,async()=>{const secret=f.elements.secret.value;if(secret!==f.elements.confirm.value)throw Error('mismatch');const snapshot=await api('/rest/v1/rpc/rt_operational_backup','POST',{},current.access_token);if(!alive())return;const encrypted=await window.RTBackup.encrypt(snapshot,secret);if(!alive())return;const verified=await window.RTBackup.decrypt(encrypted,secret);if(!alive())return;const url=URL.createObjectURL(new Blob([encrypted],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='remotoys-backup-'+new Date().toISOString().slice(0,10)+'.encrypted.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent='Archivo cifrado y verificado: '+verified.tables.products.length+' productos, '+verified.tables.orders.length+' pedidos. Conserva la frase por separado.'})};
 v.onsubmit=e=>{e.preventDefault();work(v,async()=>{const file=v.elements.file.files[0];if(!file||file.size>12*1024*1024)throw Error('file');const data=await window.RTBackup.decrypt(await file.text(),v.elements.secret.value);if(alive())status.textContent='Integridad correcta. Fecha: '+String(data.generated_at)+' · '+data.tables.products.length+' productos · '+data.tables.orders.length+' pedidos. Sin restauración en servidor.'})};
}
async function purgeRequests(){if(!canOwn()||!window.confirm('¿Eliminar definitivamente las solicitudes web de más de 30 días? Los pedidos creados se mantienen.'))return;const current=session;try{const n=await api('/rest/v1/rpc/rt_purge_expired_requests','POST',{},current.access_token);if(session===current)msg('Solicitudes antiguas eliminadas: '+n)}catch{if(session===current)msg('No se pudo completar la limpieza.')}}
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
function modal(title,body){dialog.replaceChildren();dialog.innerHTML='<div class="dialog-head"><h2>'+E(title)+'</h2><button type="button" id="dialog-close" aria-label="Cerrar">Cerrar</button></div>'+body+'<p id="dialog-error" role="alert"></p>';$('#dialog-close').onclick=()=>dialog.close();attachFinancialHelp(dialog);if(!dialog.open)dialog.showModal()}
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
 modal(creating?'Nueva categoría':deleting?'Eliminar categoría':'Editar categoría','<form id="category-form">'+(deleting?'<p>¿Eliminar <strong>'+E(row.name)+'</strong>? Solo es posible si no tiene productos asociados. No se elimina ninguna ficha.</p>':'<label>Nombre<input name="name" required maxlength="80" value="'+E(row?.name||'')+'"></label><label>Título comercial (opcional)<input name="display_title" maxlength="100" value="'+E(row?.display_title||'')+'"></label><label>Descripción de categoría<textarea name="description" maxlength="500">'+E(row?.description||'')+'</textarea></label><div class="field-pair"><label>Orden<input name="sort_order" type="number" min="0" max="9999" step="1" value="'+E(row?.sort_order??0)+'" required></label><label class="check-field"><input name="active" type="checkbox" '+(row?.active===true?'checked':'')+'> Visible en tienda</label></div><label>Reutilizar banner de biblioteca<select name="library_banner"><option value="">Conservar banner actual</option></select></label><label>Banner (JPG, PNG o WebP)<input name="banner" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Texto alternativo de banner<input name="banner_alt" maxlength="160" value="'+E(row?.banner_alt||'')+'"></label>'+(row?.banner_path?'<label class="check-field"><input name="remove_banner" type="checkbox">Quitar banner personalizado</label>':'')+'<p>Usa una fotografía horizontal. Si no subes un banner, la tienda utilizará una foto real de la categoría. Las categorías vacías no aparecen en la navegación.</p>')+'<button class="primary">'+(deleting?'Confirmar eliminación':creating?'Crear categoría':'Guardar cambios')+'</button></form>');
 const form=$('#category-form');let uploadedBanner=null,uploadedFile=null;if(!deleting)mediaRows(current).then(rows=>{if(session===current&&form.isConnected){form.elements.library_banner.innerHTML='<option value="">Conservar banner actual</option>'+bannerOptions(rows,row?.banner_path).replace('<option value="">Sin banner personalizado</option>','')}}).catch(()=>{});
 form.onsubmit=async e=>{
  e.preventDefault();const btn=form.querySelector('button');if(btn.disabled||session!==current||!canWrite())return;
  const f=new FormData(form),name=deleting?'':String(f.get('name')).trim();
  if(!deleting&&!/^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ -]{0,79}$/.test(name)){$('#dialog-error').textContent='Nombre inválido.';return}
  btn.disabled=true;let saved=false;
  try{
   const filter=creating?'':'?id=eq.'+encodeURIComponent(row.id)+'&updated_at=eq.'+encodeURIComponent(row.updated_at);
   let payload;
   if(!deleting){let banner=f.has('remove_banner')?null:String(f.get('library_banner')||'')||row?.banner_path||null;const file=form.elements.banner.files[0],alt=String(f.get('banner_alt')||'').trim(),order=Number(f.get('sort_order'));if(!Number.isInteger(order)||order<0||order>9999)throw Error('Orden inválido');if((file||banner)&&!alt)throw Error('Describe el banner para accesibilidad.');if(file){if(uploadedFile!==file){const blob=await prepareWebp(file),key='CB-'+crypto.randomUUID()+'.webp';const upload=await fetch(cfg.supabaseUrl+'/storage/v1/object/rt-category-banners/'+encodeURIComponent(key),{method:'POST',body:blob,headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+current.access_token,'Content-Type':'image/webp','x-upsert':'false'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});if(!upload.ok)throw Error('Carga rechazada');uploadedBanner=key;uploadedFile=file}banner=uploadedBanner}payload={name,display_title:String(f.get('display_title')||'').trim(),description:String(f.get('description')||'').trim(),sort_order:order,active:f.has('active'),banner_path:banner,banner_alt:banner?alt:''};}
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
const orderTotal=o=>(o.rt_order_items||[]).reduce((sum,i)=>sum+i.quantity*i.unit_price_clp,0)+(o.shipping_clp??0)-(o.discount_clp??0);
async function loadCommerceSummary(){
 const current=session,target=$('#commerce-summary');if(!target)return;
 target.textContent='Cargando indicadores comerciales…';
 try{const s=await api('/rest/v1/rpc/rt_commerce_summary','POST',{},current.access_token);if(session!==current||!target.isConnected)return;
 const metrics=content.querySelectorAll('.metric strong');if(metrics[3])metrics[3].textContent=Number(s.pending)+Number(s.confirmed)+Number(s.fulfilled)+Number(s.cancelled);
 target.innerHTML='<section class="panel"><h2>Operación comercial</h2><p>Valores de pedidos, no pagos recibidos ni ingresos contables.</p><div class="metrics">'+metric('Por confirmar',s.pending,'Pendientes de revisión')+metric('Confirmados',s.confirmed,money(s.confirmed_clp)+' en pedidos')+metric('Entregados',s.fulfilled,money(s.fulfilled_clp)+' valor entregado')+metric('Cancelados',s.cancelled,'Sin cobro en plataforma')+metric('Clientes activos',s.customers,'Registro administrativo')+metric('Unidades reservadas',s.reserved_units,'No disponibles para otros pedidos')+metric('SKU sin conteo',s.stock_unknown,'No equivalen a cero')+'</div><button data-go="orders" class="primary">Gestionar pedidos</button></section>';
 }catch{if(target.isConnected)target.textContent='Indicadores comerciales no disponibles: revisa la migración y tu sesión.'}
}

// B2B owner-only workspace. Data fetched through authenticated RPC; no wholesale values in JS.
async function loadWholesale(){
 const current=session;if(!canOwn()){content.innerHTML='<h1>Mayoristas</h1><p>La administración de listas y accesos requiere owner con doble factor.</p>';return;}
 content.innerHTML='<h1>Mayoristas</h1><p>Lista general con IVA incluido · mínimo 10 unidades combinables.</p><p id="b2b-admin-status" role="status">Cargando…</p>';
 const active=()=>session===current&&view==='wholesale'&&canOwn();
 const call=(name,body)=>api('/rest/v1/rpc/'+name,'POST',body,current.access_token);
 try{
 const state=await call('rt_b2b_admin_state',{});if(!active())return;
 const money=n=>n==null?'—':'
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
async function loadWebRequests(){
 const current=session;content.innerHTML='<h1>Solicitudes web</h1><p>Una solicitud no es una venta. Verifica que el cliente haya enviado el mensaje por WhatsApp antes de convertirla en pedido.</p><section class="panel" id="requests-panel"></section>';const target=$('#requests-panel');if(!canWrite()){target.textContent='Requiere acceso operativo y MFA.';return}target.textContent='Cargando…';
 try{const [data,customers]=await Promise.all([api('/rest/v1/rpc/rt_web_request_inbox','POST',{},current.access_token),request('/rest/v1/rt_customers?select=id,name&active=eq.true&order=name&limit=1000',{},current.access_token)]);if(session!==current||!target.isConnected)return;const rows=data.requests||[];
 target.innerHTML='<p>Captura: <strong>'+E(data.enabled?'Habilitada':'Deshabilitada')+'</strong> · Máximo 100 solicitudes diarias. Sin reservas ni datos de contacto.</p>'+(canOwn()?'<button id="toggle-intake">'+(data.enabled?'Deshabilitar':'Habilitar captura de solicitudes')+'</button>':'')+'<div class="metrics">'+metric('Recibidas últimos 7 días',data.received_7d,'Intentos registrados, no visitas')+metric('Convertidas últimos 7 días',data.converted_7d,'Pedidos creados, no necesariamente ventas')+'</div><div class="table-wrap"><table><thead><tr><th>Referencia / fecha</th><th>Destino</th><th>Valor productos</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><small>'+E(r.id)+'</small>'+E(dateCL(r.created_at))+'</td><td>'+E(r.region)+'<small>'+E(r.commune)+'</small></td><td>'+E(money(r.quote.subtotal-r.quote.discount))+'</td><td>'+E(r.order_id?'Convertida':r.discarded?'Descartada':'Por revisar')+'</td><td><button data-request="'+E(r.id)+'">Ver solicitud</button></td></tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p>Sin solicitudes registradas.</p>');
 const alive=()=>session===current&&target.isConnected;
 if($('#toggle-intake'))$('#toggle-intake').onclick=async()=>{if(!canOwn()||!window.confirm((data.enabled?'Deshabilitar':'Habilitar')+' la captura de solicitudes web?'))return;try{await api('/rest/v1/rpc/rt_set_web_intake','POST',{p_enabled:!data.enabled},current.access_token);if(alive())loadWebRequests()}catch{if(alive())msg('No se pudo cambiar la configuración.')}};
 target.onclick=e=>{const b=e.target.closest('[data-request]');if(!b||!alive())return;const r=rows.find(x=>x.id===b.dataset.request);if(!r)return;const done=r.order_id||r.discarded;modal('Solicitud web','<p>Referencia: '+E(r.id)+'</p><p>'+E(r.region)+' · '+E(r.commune)+' · '+E(r.mode==='delivery'?'Despacho':'Retiro')+'</p><ul>'+r.items.map(i=>'<li>'+E(i.sku)+' × '+E(i.quantity)+'</li>').join('')+'</ul><p>Subtotal '+E(money(r.quote.subtotal))+' · Descuento '+E(money(r.quote.discount))+' · Despacho '+E(r.quote.shipping===null?'Por coordinar':money(r.quote.shipping))+'</p>'+(done?'<p>'+E(r.order_id?'Pedido '+r.order_id:'Descartada')+'</p>':'<form id="convert-request"><label>Cliente confirmado por WhatsApp<select name="customer" required><option value="">Selecciona</option>'+customers.map(c=>'<option value="'+E(c.id)+'">'+E(c.name)+'</option>').join('')+'</select></label><p>El servidor vuelve a validar la cotización. El pedido creado queda pendiente y no reserva stock.</p><button class="primary" '+(!customers.length?'disabled':'')+'>Crear pedido pendiente</button><button type="button" id="discard-request">Descartar</button></form>'));
 if(done)return;const form=$('#convert-request');let busy=false;async function execute(action,payload){if(busy||!canWrite()||session!==current||!form.isConnected)return;busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);try{await api('/rest/v1/rpc/'+action,'POST',payload,current.access_token);if(alive()&&form.isConnected){dialog.close();loadWebRequests();msg('Solicitud actualizada.')}}catch{if(form.isConnected)$('#dialog-error').textContent='No se pudo aplicar. Comprueba cliente, precios, disponibilidad y vigencia. Si cambió la cotización, registra el pedido manualmente.'}finally{busy=false;if(form.isConnected)form.querySelectorAll('button').forEach(b=>b.disabled=false)}}
 form.onsubmit=e=>{e.preventDefault();if(window.confirm('¿Confirmaste el mensaje del cliente y deseas crear un pedido pendiente?'))execute('rt_convert_web_request',{p_id:r.id,p_customer_id:form.elements.customer.value})};$('#discard-request').onclick=()=>{if(window.confirm('¿Descartar esta solicitud?'))execute('rt_discard_web_request',{p_id:r.id})};};
 }catch{if(target.isConnected)target.textContent='Solicitudes no disponibles.'}
}
async function loadOrders(){
 const current=session;content.innerHTML='<h1>Pedidos</h1><p>Registra pedidos manuales o recibidos por WhatsApp. Confirmar reserva inventario; entregar descuenta el stock físico. Los pagos se gestionan fuera de la plataforma.</p><div id="order-manager"></div>';
 const target=$('#order-manager');target.textContent='Cargando…';
 try{const [rows,customers]=await Promise.all([request('/rest/v1/rt_orders?select=id,status,channel,created_at,updated_at,shipping_clp,discount_code,discount_clp,campaign,delivery_region,delivery_commune,rt_customers(name),rt_order_items(sku,name_snapshot,unit_price_clp,quantity)&order=created_at.desc&limit=100',{},current.access_token),request('/rest/v1/rt_customers?select=id,name&active=eq.true&order=name&limit=1000',{},current.access_token)]);
 if(session!==current||!target.isConnected)return;
 target.innerHTML='<button id="new-order" class="primary" '+(!customers.length||!products.some(p=>p.active===true)?'disabled':'')+'>Nuevo pedido</button>'+(!customers.length?'<p>Registra un cliente activo antes de crear pedidos.</p>':'')+'<p>Últimos 100 pedidos.</p><div class="table-wrap" tabindex="0"><table><thead><tr><th>Pedido / Fecha</th><th>Cliente</th><th>Estado</th><th>Valor CLP</th><th>Acciones</th></tr></thead><tbody>'+rows.map(o=>'<tr><td>'+E(o.id.slice(0,8))+'<small>'+E(dateCL(o.created_at))+'</small></td><td>'+E(o.rt_customers?.name||'Cliente')+'</td><td>'+E(orderStates[o.status]||o.status)+'</td><td>'+E(money(orderTotal(o)))+(o.shipping_clp===null?'<small>Sin despacho</small>':'')+'</td><td><button data-order="'+E(o.id)+'">Ver pedido</button></td></tr>').join('')+'</tbody></table></div>';
 $('#new-order').onclick=()=>openNewOrder(customers);target.onclick=e=>{const b=e.target.closest('[data-order]');if(b)openOrder(rows.find(o=>o.id===b.dataset.order))};
 }catch{if(target.isConnected)target.textContent='Pedidos no disponibles: verifica la migración y tu sesión.'}
}
function openNewOrder(customers){
 if(!canWrite())return;const current=session,active=products.filter(p=>p.active===true);if(!active.length||!customers.length)return;
 modal('Nuevo pedido','<form id="order-form"><label>Cliente<select name="customer" required>'+customers.map(r=>'<option value="'+E(r.id)+'">'+E(r.name)+'</option>').join('')+'</select></label><label>Canal<select name="channel"><option value="manual">Manual</option><option value="whatsapp">WhatsApp</option></select></label><h3>Productos</h3><div id="order-lines"></div><button type="button" id="add-line">Agregar producto</button><div class="field-pair"><label>Región<input name="region" maxlength="100"></label><label>Comuna<input name="commune" maxlength="100"></label></div><label>Despacho CLP (0 si no aplica)<input name="shipping" type="number" min="0" max="2147483647" step="1" placeholder="Pendiente de confirmar"></label><label>Código de descuento (opcional)<input name="discount" maxlength="32" autocomplete="off"></label><p id="order-estimate" role="status"></p><p>El servidor utiliza el precio vigente al registrar el pedido. Crear no reserva stock ni cobra dinero.</p><button class="primary" id="save-order">Crear pedido</button></form>');
 const form=$('#order-form'),lines=$('#order-lines'),add=$('#add-line');
 const options=active.map(p=>'<option value="'+E(p.sku)+'">'+E(p.sku+' · '+p.nombre+' · '+money(p.precio))+'</option>').join('');
 function estimate(){let total=0;for(const line of lines.children){const p=active.find(x=>x.sku===line.querySelector('select').value);total+=(p?.precio||0)*(Number(line.querySelector('input').value)||0)}total+=Number(form.elements.shipping.value)||0;$('#order-estimate').textContent='Valor estimado: '+money(total)+(form.elements.shipping.value===''?' · despacho pendiente':'')}
 function addLine(){if(lines.children.length>=20)return;const div=document.createElement('div');div.className='order-line';div.innerHTML='<label>Producto<select required>'+options+'</select></label><label>Unidades<input type="number" min="1" max="99" step="1" value="1" required></label><button type="button" class="remove-line">Quitar</button>';lines.append(div);div.querySelector('button').onclick=()=>{if(lines.children.length>1){div.remove();estimate()}};estimate()}
 add.onclick=addLine;form.oninput=estimate;addLine();
 form.onsubmit=async e=>{
 e.preventDefault();const btn=$('#save-order');if(btn.disabled||session!==current||!canWrite())return;const f=new FormData(form),items=[...lines.children].map(line=>({sku:line.querySelector('select').value,quantity:Number(line.querySelector('input').value)}));
 if(new Set(items.map(i=>i.sku)).size!==items.length){$('#dialog-error').textContent='Combina las unidades de un mismo SKU en una sola línea.';return}
 btn.disabled=true;let saved=false;
 try{const discount=String(f.get('discount')||'').trim().toUpperCase();const id=await api('/rest/v1/rpc/'+(discount?'rt_create_discounted_order':'rt_create_manual_order'),'POST',{...(discount?{p_discount_code:discount}:{}),p_customer_id:f.get('customer'),p_items:items,p_channel:f.get('channel'),p_region:String(f.get('region')).trim(),p_commune:String(f.get('commune')).trim(),p_shipping_clp:f.get('shipping')===''?null:Number(f.get('shipping'))},current.access_token);if(typeof id!=='string')throw Error('invalid response');saved=true;if(session!==current||!form.isConnected)return;dialog.close();render();msg('Pedido registrado. Confirma cuando el stock y despacho estén acordados.')}
 catch{if(form.isConnected)$('#dialog-error').textContent=saved?'Pedido registrado. Recarga el módulo.':'No se pudo registrar. Revisa cliente, productos y permisos. No vuelvas a enviar si el pedido aparece en la lista.'}finally{if(btn.isConnected)btn.disabled=saved}
 };
}
function openOrder(o){
 if(!canWrite()||!o)return;const current=session;
 const pending=o.status==='pending_confirmation',confirmed=o.status==='confirmed';
 modal('Pedido '+o.id.slice(0,8),'<p><strong>'+E(o.rt_customers?.name||'Cliente')+'</strong> · '+E(orderStates[o.status]||o.status)+' · '+E(orderChannels[o.channel]||o.channel)+'</p><p>'+E([o.delivery_region,o.delivery_commune].filter(Boolean).join(' · ')||'Despacho a coordinar')+'</p><div class="table-wrap"><table><thead><tr><th>SKU / Producto</th><th>Unidades</th><th>Precio unitario</th></tr></thead><tbody>'+(o.rt_order_items||[]).map(i=>'<tr><td>'+E(i.sku)+'<small>'+E(i.name_snapshot)+'</small></td><td>'+E(i.quantity)+'</td><td>'+E(money(i.unit_price_clp))+'</td></tr>').join('')+'</tbody></table></div><p>Despacho: '+E(o.shipping_clp===null?'Pendiente':money(o.shipping_clp))+'</p><p>Descuento: '+E(money(o.discount_clp||0))+(o.discount_code?' · '+E(o.discount_code):'')+'</p><h3>Valor del pedido: '+E(money(orderTotal(o)))+'</h3>'+(pending?'<form id="shipping-form"><label>Despacho CLP<input name="shipping" type="number" min="0" max="2147483647" step="1" required value="'+E(o.shipping_clp??'')+'"></label><button>Actualizar despacho</button></form>':'')+'<p>No hay cobro automático. El estado entregado registra salida física de inventario.</p><div class="actions">'+(pending?'<button class="primary" data-transition="confirmed" '+(o.shipping_clp===null?'disabled':'')+'>Confirmar y reservar</button>':confirmed?'<button class="primary" data-transition="fulfilled">Marcar entregado</button>':'')+(pending||confirmed?'<button data-transition="cancelled">Cancelar pedido</button>':'')+'</div><div id="transition-confirm"></div>');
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
})();+Number(n).toLocaleString('es-CL');
 const opts=state.customers.map(c=>'<option value="'+E(c.id)+'">'+E(c.name)+'</option>').join('');
 content.innerHTML='<h1>Mayoristas</h1><p>IVA incluido · mínimo 10 unidades combinables · lista v'+E(state.version)+'</p><p id="b2b-admin-status" role="status"></p><section class="b2b-admin-section"><h2>Acceso de clientes</h2><p>Vincula una cuenta Auth confirmada a un cliente existente. No se crean usuarios ni se envían invitaciones aquí.</p><form id="b2b-member-form" class="b2b-admin-form"><label>Cliente<select name="customer" required><option value="">Seleccionar</option>'+opts+'</select></label><label>Correo de cuenta confirmada<input name="email" type="email" maxlength="254" required></label><button class="primary" type="submit">Autorizar acceso</button></form><div class="table-scroll"><table><thead><tr><th>Cliente</th><th>Cuenta</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+state.members.map(m=>'<tr><td>'+E(m.customer_name)+'</td><td>'+E(m.email)+'</td><td>'+(m.active?'Activo':'Revocado')+'</td><td>'+(m.active?'<button type="button" data-b2b-revoke="'+E(m.user_id)+'">Revocar</button>':'—')+'</td></tr>').join('')+'</tbody></table></div></section><section class="b2b-admin-section"><h2>Lista mayorista general</h2><p>BM es referencia histórica interna, no se usa automáticamente. Un precio vacío deshabilita el SKU en el portal. Los cambios actualizan la versión y requieren nueva cotización.</p><div class="table-scroll"><table><thead><tr><th>SKU / Producto</th><th>Minorista</th><th>BM referencia</th><th>Mayorista IVA inc.</th><th>Acción</th></tr></thead><tbody>'+state.prices.map(p=>'<tr><td><strong>'+E(p.sku)+'</strong><br>'+E(p.name)+'</td><td>'+money(p.retail_clp)+'</td><td>'+money(p.bm_reference_clp)+'</td><td><input type="number" min="1" max="100000000" step="1" data-b2b-price-input="'+E(p.sku)+'" aria-label="Precio mayorista '+E(p.sku)+'" value="'+(p.gross_clp==null?'':E(p.gross_clp))+'" placeholder="Sin tarifa"></td><td><button type="button" data-b2b-save="'+E(p.sku)+'">Guardar</button></td></tr>').join('')+'</tbody></table></div></section>';
 let saving=false;
 async function mutate(fn){if(saving||!active())return;saving=true;const el=$('#b2b-admin-status');el.textContent='Guardando…';try{await fn();if(active())await loadWholesale()}catch{if(active())el.textContent='No se pudo guardar. Comprueba la cuenta, autorización o versión de la lista y recarga el módulo.'}finally{saving=false}}
 $('#b2b-member-form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.currentTarget);mutate(()=>call('rt_b2b_set_member',{p_email:data.get('email'),p_customer_id:data.get('customer')}))};
 content.querySelectorAll('[data-b2b-revoke]').forEach(b=>b.onclick=()=>{if(confirm('¿Revocar el acceso mayorista de esta cuenta?'))mutate(()=>call('rt_b2b_revoke_member',{p_user_id:b.dataset.b2bRevoke}))});
 content.querySelectorAll('[data-b2b-save]').forEach(b=>b.onclick=()=>{const sku=b.dataset.b2bSave,input=[...content.querySelectorAll('[data-b2b-price-input]')].find(x=>x.dataset.b2bPriceInput===sku);if(!input||!input.checkValidity()){input?.reportValidity();return}const value=input.value.trim()===''?null:Number(input.value);if(!confirm(value===null?'¿Retirar este SKU de la lista mayorista?':'¿Publicar este precio mayorista con IVA incluido?'))return;mutate(()=>call('rt_b2b_set_price',{p_sku:sku,p_gross_clp:value,p_expected_version:state.version}))});
 }catch{if(active())$('#b2b-admin-status').textContent='No se pudo consultar la lista. Verifica el doble factor y la disponibilidad del servicio.'}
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
async function loadWebRequests(){
 const current=session;content.innerHTML='<h1>Solicitudes web</h1><p>Una solicitud no es una venta. Verifica que el cliente haya enviado el mensaje por WhatsApp antes de convertirla en pedido.</p><section class="panel" id="requests-panel"></section>';const target=$('#requests-panel');if(!canWrite()){target.textContent='Requiere acceso operativo y MFA.';return}target.textContent='Cargando…';
 try{const [data,customers]=await Promise.all([api('/rest/v1/rpc/rt_web_request_inbox','POST',{},current.access_token),request('/rest/v1/rt_customers?select=id,name&active=eq.true&order=name&limit=1000',{},current.access_token)]);if(session!==current||!target.isConnected)return;const rows=data.requests||[];
 target.innerHTML='<p>Captura: <strong>'+E(data.enabled?'Habilitada':'Deshabilitada')+'</strong> · Máximo 100 solicitudes diarias. Sin reservas ni datos de contacto.</p>'+(canOwn()?'<button id="toggle-intake">'+(data.enabled?'Deshabilitar':'Habilitar captura de solicitudes')+'</button>':'')+'<div class="metrics">'+metric('Recibidas últimos 7 días',data.received_7d,'Intentos registrados, no visitas')+metric('Convertidas últimos 7 días',data.converted_7d,'Pedidos creados, no necesariamente ventas')+'</div><div class="table-wrap"><table><thead><tr><th>Referencia / fecha</th><th>Destino</th><th>Valor productos</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><small>'+E(r.id)+'</small>'+E(dateCL(r.created_at))+'</td><td>'+E(r.region)+'<small>'+E(r.commune)+'</small></td><td>'+E(money(r.quote.subtotal-r.quote.discount))+'</td><td>'+E(r.order_id?'Convertida':r.discarded?'Descartada':'Por revisar')+'</td><td><button data-request="'+E(r.id)+'">Ver solicitud</button></td></tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p>Sin solicitudes registradas.</p>');
 const alive=()=>session===current&&target.isConnected;
 if($('#toggle-intake'))$('#toggle-intake').onclick=async()=>{if(!canOwn()||!window.confirm((data.enabled?'Deshabilitar':'Habilitar')+' la captura de solicitudes web?'))return;try{await api('/rest/v1/rpc/rt_set_web_intake','POST',{p_enabled:!data.enabled},current.access_token);if(alive())loadWebRequests()}catch{if(alive())msg('No se pudo cambiar la configuración.')}};
 target.onclick=e=>{const b=e.target.closest('[data-request]');if(!b||!alive())return;const r=rows.find(x=>x.id===b.dataset.request);if(!r)return;const done=r.order_id||r.discarded;modal('Solicitud web','<p>Referencia: '+E(r.id)+'</p><p>'+E(r.region)+' · '+E(r.commune)+' · '+E(r.mode==='delivery'?'Despacho':'Retiro')+'</p><ul>'+r.items.map(i=>'<li>'+E(i.sku)+' × '+E(i.quantity)+'</li>').join('')+'</ul><p>Subtotal '+E(money(r.quote.subtotal))+' · Descuento '+E(money(r.quote.discount))+' · Despacho '+E(r.quote.shipping===null?'Por coordinar':money(r.quote.shipping))+'</p>'+(done?'<p>'+E(r.order_id?'Pedido '+r.order_id:'Descartada')+'</p>':'<form id="convert-request"><label>Cliente confirmado por WhatsApp<select name="customer" required><option value="">Selecciona</option>'+customers.map(c=>'<option value="'+E(c.id)+'">'+E(c.name)+'</option>').join('')+'</select></label><p>El servidor vuelve a validar la cotización. El pedido creado queda pendiente y no reserva stock.</p><button class="primary" '+(!customers.length?'disabled':'')+'>Crear pedido pendiente</button><button type="button" id="discard-request">Descartar</button></form>'));
 if(done)return;const form=$('#convert-request');let busy=false;async function execute(action,payload){if(busy||!canWrite()||session!==current||!form.isConnected)return;busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);try{await api('/rest/v1/rpc/'+action,'POST',payload,current.access_token);if(alive()&&form.isConnected){dialog.close();loadWebRequests();msg('Solicitud actualizada.')}}catch{if(form.isConnected)$('#dialog-error').textContent='No se pudo aplicar. Comprueba cliente, precios, disponibilidad y vigencia. Si cambió la cotización, registra el pedido manualmente.'}finally{busy=false;if(form.isConnected)form.querySelectorAll('button').forEach(b=>b.disabled=false)}}
 form.onsubmit=e=>{e.preventDefault();if(window.confirm('¿Confirmaste el mensaje del cliente y deseas crear un pedido pendiente?'))execute('rt_convert_web_request',{p_id:r.id,p_customer_id:form.elements.customer.value})};$('#discard-request').onclick=()=>{if(window.confirm('¿Descartar esta solicitud?'))execute('rt_discard_web_request',{p_id:r.id})};};
 }catch{if(target.isConnected)target.textContent='Solicitudes no disponibles.'}
}
async function loadOrders(){
 const current=session;content.innerHTML='<h1>Pedidos</h1><p>Registra pedidos manuales o recibidos por WhatsApp. Confirmar reserva inventario; entregar descuenta el stock físico. Los pagos se gestionan fuera de la plataforma.</p><div id="order-manager"></div>';
 const target=$('#order-manager');target.textContent='Cargando…';
 try{const [rows,customers]=await Promise.all([request('/rest/v1/rt_orders?select=id,status,channel,created_at,updated_at,shipping_clp,discount_code,discount_clp,campaign,delivery_region,delivery_commune,rt_customers(name),rt_order_items(sku,name_snapshot,unit_price_clp,quantity)&order=created_at.desc&limit=100',{},current.access_token),request('/rest/v1/rt_customers?select=id,name&active=eq.true&order=name&limit=1000',{},current.access_token)]);
 if(session!==current||!target.isConnected)return;
 target.innerHTML='<button id="new-order" class="primary" '+(!customers.length||!products.some(p=>p.active===true)?'disabled':'')+'>Nuevo pedido</button>'+(!customers.length?'<p>Registra un cliente activo antes de crear pedidos.</p>':'')+'<p>Últimos 100 pedidos.</p><div class="table-wrap" tabindex="0"><table><thead><tr><th>Pedido / Fecha</th><th>Cliente</th><th>Estado</th><th>Valor CLP</th><th>Acciones</th></tr></thead><tbody>'+rows.map(o=>'<tr><td>'+E(o.id.slice(0,8))+'<small>'+E(dateCL(o.created_at))+'</small></td><td>'+E(o.rt_customers?.name||'Cliente')+'</td><td>'+E(orderStates[o.status]||o.status)+'</td><td>'+E(money(orderTotal(o)))+(o.shipping_clp===null?'<small>Sin despacho</small>':'')+'</td><td><button data-order="'+E(o.id)+'">Ver pedido</button></td></tr>').join('')+'</tbody></table></div>';
 $('#new-order').onclick=()=>openNewOrder(customers);target.onclick=e=>{const b=e.target.closest('[data-order]');if(b)openOrder(rows.find(o=>o.id===b.dataset.order))};
 }catch{if(target.isConnected)target.textContent='Pedidos no disponibles: verifica la migración y tu sesión.'}
}
function openNewOrder(customers){
 if(!canWrite())return;const current=session,active=products.filter(p=>p.active===true);if(!active.length||!customers.length)return;
 modal('Nuevo pedido','<form id="order-form"><label>Cliente<select name="customer" required>'+customers.map(r=>'<option value="'+E(r.id)+'">'+E(r.name)+'</option>').join('')+'</select></label><label>Canal<select name="channel"><option value="manual">Manual</option><option value="whatsapp">WhatsApp</option></select></label><h3>Productos</h3><div id="order-lines"></div><button type="button" id="add-line">Agregar producto</button><div class="field-pair"><label>Región<input name="region" maxlength="100"></label><label>Comuna<input name="commune" maxlength="100"></label></div><label>Despacho CLP (0 si no aplica)<input name="shipping" type="number" min="0" max="2147483647" step="1" placeholder="Pendiente de confirmar"></label><label>Código de descuento (opcional)<input name="discount" maxlength="32" autocomplete="off"></label><p id="order-estimate" role="status"></p><p>El servidor utiliza el precio vigente al registrar el pedido. Crear no reserva stock ni cobra dinero.</p><button class="primary" id="save-order">Crear pedido</button></form>');
 const form=$('#order-form'),lines=$('#order-lines'),add=$('#add-line');
 const options=active.map(p=>'<option value="'+E(p.sku)+'">'+E(p.sku+' · '+p.nombre+' · '+money(p.precio))+'</option>').join('');
 function estimate(){let total=0;for(const line of lines.children){const p=active.find(x=>x.sku===line.querySelector('select').value);total+=(p?.precio||0)*(Number(line.querySelector('input').value)||0)}total+=Number(form.elements.shipping.value)||0;$('#order-estimate').textContent='Valor estimado: '+money(total)+(form.elements.shipping.value===''?' · despacho pendiente':'')}
 function addLine(){if(lines.children.length>=20)return;const div=document.createElement('div');div.className='order-line';div.innerHTML='<label>Producto<select required>'+options+'</select></label><label>Unidades<input type="number" min="1" max="99" step="1" value="1" required></label><button type="button" class="remove-line">Quitar</button>';lines.append(div);div.querySelector('button').onclick=()=>{if(lines.children.length>1){div.remove();estimate()}};estimate()}
 add.onclick=addLine;form.oninput=estimate;addLine();
 form.onsubmit=async e=>{
 e.preventDefault();const btn=$('#save-order');if(btn.disabled||session!==current||!canWrite())return;const f=new FormData(form),items=[...lines.children].map(line=>({sku:line.querySelector('select').value,quantity:Number(line.querySelector('input').value)}));
 if(new Set(items.map(i=>i.sku)).size!==items.length){$('#dialog-error').textContent='Combina las unidades de un mismo SKU en una sola línea.';return}
 btn.disabled=true;let saved=false;
 try{const discount=String(f.get('discount')||'').trim().toUpperCase();const id=await api('/rest/v1/rpc/'+(discount?'rt_create_discounted_order':'rt_create_manual_order'),'POST',{...(discount?{p_discount_code:discount}:{}),p_customer_id:f.get('customer'),p_items:items,p_channel:f.get('channel'),p_region:String(f.get('region')).trim(),p_commune:String(f.get('commune')).trim(),p_shipping_clp:f.get('shipping')===''?null:Number(f.get('shipping'))},current.access_token);if(typeof id!=='string')throw Error('invalid response');saved=true;if(session!==current||!form.isConnected)return;dialog.close();render();msg('Pedido registrado. Confirma cuando el stock y despacho estén acordados.')}
 catch{if(form.isConnected)$('#dialog-error').textContent=saved?'Pedido registrado. Recarga el módulo.':'No se pudo registrar. Revisa cliente, productos y permisos. No vuelvas a enviar si el pedido aparece en la lista.'}finally{if(btn.isConnected)btn.disabled=saved}
 };
}
function openOrder(o){
 if(!canWrite()||!o)return;const current=session;
 const pending=o.status==='pending_confirmation',confirmed=o.status==='confirmed';
 modal('Pedido '+o.id.slice(0,8),'<p><strong>'+E(o.rt_customers?.name||'Cliente')+'</strong> · '+E(orderStates[o.status]||o.status)+' · '+E(orderChannels[o.channel]||o.channel)+'</p><p>'+E([o.delivery_region,o.delivery_commune].filter(Boolean).join(' · ')||'Despacho a coordinar')+'</p><div class="table-wrap"><table><thead><tr><th>SKU / Producto</th><th>Unidades</th><th>Precio unitario</th></tr></thead><tbody>'+(o.rt_order_items||[]).map(i=>'<tr><td>'+E(i.sku)+'<small>'+E(i.name_snapshot)+'</small></td><td>'+E(i.quantity)+'</td><td>'+E(money(i.unit_price_clp))+'</td></tr>').join('')+'</tbody></table></div><p>Despacho: '+E(o.shipping_clp===null?'Pendiente':money(o.shipping_clp))+'</p><p>Descuento: '+E(money(o.discount_clp||0))+(o.discount_code?' · '+E(o.discount_code):'')+'</p><h3>Valor del pedido: '+E(money(orderTotal(o)))+'</h3>'+(pending?'<form id="shipping-form"><label>Despacho CLP<input name="shipping" type="number" min="0" max="2147483647" step="1" required value="'+E(o.shipping_clp??'')+'"></label><button>Actualizar despacho</button></form>':'')+'<p>No hay cobro automático. El estado entregado registra salida física de inventario.</p><div class="actions">'+(pending?'<button class="primary" data-transition="confirmed" '+(o.shipping_clp===null?'disabled':'')+'>Confirmar y reservar</button>':confirmed?'<button class="primary" data-transition="fulfilled">Marcar entregado</button>':'')+(pending||confirmed?'<button data-transition="cancelled">Cancelar pedido</button>':'')+'</div><div id="transition-confirm"></div>');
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