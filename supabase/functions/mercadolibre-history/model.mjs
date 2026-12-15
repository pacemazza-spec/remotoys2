// Pure, dependency-free normalization and resumable pagination.
export const PAGE=50, WINDOW=7*86400000;
export function id(x){if(typeof x==='number'&&!Number.isSafeInteger(x))throw Error('ID fuera de precisión');if(!/^[0-9]{1,20}$/.test(String(x)))throw Error('ID inválido');return String(x)}
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const date=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Fecha inválida');return new Date(x).toISOString()};
const amount=x=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>=1e14)throw Error('Monto inválido');return x};
export function normalize(o,owner,seller){
 if(id(o.seller?.id)!==seller)throw Error('Vendedor no coincide');
 if(!/^[A-Z]{3}$/.test(o.currency_id)||!Array.isArray(o.order_items)||!o.order_items.length||o.order_items.length>200)throw Error('Orden inválida');
 return {owner_id:owner,seller_id:seller,order_id:id(o.id),created_at:date(o.date_created),source_updated_at:o.date_last_updated?date(o.date_last_updated):null,status:str(o.status,80),currency_id:o.currency_id,total_amount:amount(o.total_amount),paid_amount:o.paid_amount==null?null:amount(o.paid_amount),lines:o.order_items.map(l=>{
  if(!Number.isSafeInteger(l.quantity)||l.quantity<1||l.quantity>100000||!l.item||typeof l.item.id!=='string')throw Error('Línea inválida');
  return {item_id:str(l.item.id,80),title:str(l.item.title,400),sku:str(l.item.seller_sku||l.item.seller_custom_field,128)||null,quantity:l.quantity,unit_price:amount(l.unit_price),sale_fee:l.sale_fee==null?null:amount(l.sale_fee)};
 })};
}
export function newJob(months,now=new Date()){
 if(![1,3,6,12].includes(months))throw Error('Período inválido');
 const end=new Date(now);end.setUTCMinutes(0,0,0);end.setUTCHours(end.getUTCHours()+1);
 const cursor=new Date(now);cursor.setUTCDate(1);cursor.setUTCMonth(cursor.getUTCMonth()-months);cursor.setUTCDate(Math.min(now.getUTCDate(),new Date(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+1,0)).getUTCDate()));cursor.setUTCMinutes(0,0,0);
 return {status:'running',cursor:cursor.toISOString(),end:end.toISOString(),offset:0,processed:0};
}
export function windowEnd(j){return new Date(Math.min(Date.parse(j.end),Date.parse(j.cursor)+WINDOW)).toISOString()}
export function advance(j,count,total){
 if(!Number.isSafeInteger(count)||count<0||count>PAGE||!Number.isSafeInteger(total)||total<0||j.offset+count>total)throw Error('Paginación inconsistente');
 const n={...j,processed:j.processed+count};if(j.offset+count<total){if(!count||j.offset+count>=1000)throw Error('Ventana demasiado grande; requiere revisión');n.offset+=count;return n}
 n.cursor=windowEnd(j);n.offset=0;if(n.cursor>=j.end)n.status='complete';return n;
}
