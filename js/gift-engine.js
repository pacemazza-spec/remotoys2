'use strict';
(function(root){
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const groups={
  construction:{label:'Maquinaria y construcción',match:p=>/construccion|camiones rc/.test(norm(p.categoria))},
  cars:{label:'Autos y conducción',match:p=>/autos rc|premium rc/.test(norm(p.categoria))},
  camera:{label:'Cámara y tecnología',match:p=>/\bcamara\b/.test(norm([p.nombre,p.descripcion,...(p.caracteristicas||[])].join(' ')))},
  speed:{label:'Velocidad y drift',match:p=>/\b(?:38|40)\s*km\s*\/\s*h|\bdrift\b/.test(norm([p.nombre,...(p.caracteristicas||[])].join(' ')))},
  water:{label:'Lanchas',match:p=>/lanchas rc/.test(norm(p.categoria))},
  robots:{label:'Robots y transformación',match:p=>/robots rc/.test(norm(p.categoria))||/transformer/.test(norm(p.nombre))}
 };
 function parse(text){
  const q=norm(text).slice(0,240);let budget=null;
  const m=q.match(/(?:\$\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{1,7})(?:\s*(mil|lucas))?(?!\d)/g)||[];
  for(const token of m){const n=token.match(/^(\$\s*)?(\d[\d.,]*)(?:\s*(mil|lucas))?$/);if(!n)continue;
   const value=Number(n[2].replace(/[.,]/g,''))*(n[3]?1000:1);
   if((n[1]||n[3]||value>=1000)&&Number.isSafeInteger(value)&&value>=1000&&value<=10000000){budget=value;break}
  }
  const interests=[];
  if(/excavador|maquinaria|construccion|camion|grua|montacarga|bulldozer/.test(q))interests.push('construction');
  if(/camara|pantalla|wifi|wi-fi/.test(q))interests.push('camera');
  if(/veloc|rapid|drift|carrera|4x4|4wd/.test(q))interests.push('speed');
  if(/lancha|barco|bote/.test(q))interests.push('water');
  if(/robot|transformer/.test(q))interests.push('robots');
  if(!interests.length&&/auto|carro|buggy|crawler/.test(q))interests.push('cars');
  return {budget,interest:interests.length===1?interests[0]:null,ambiguous:interests.length>1,ageMention:/\b(?:nino|nina|menor|anos|edad|bebe|infantil)\b/.test(q)};
 }
 function recommend(rows,criteria){
  const budget=Number(criteria.budget),interest=criteria.interest;
  if(!Number.isSafeInteger(budget)||budget<1000||budget>10000000||(!Object.hasOwn(groups,interest)&&interest!=='any'))return [];
  return rows.filter(p=>p&&typeof p.sku==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(p.sku)&&!['SCY-16303','NO.628E'].includes(p.sku)&&Number.isSafeInteger(p.precio)&&p.precio>0&&p.precio<=budget&&['available','unknown'].includes(p.disponibilidad)&&(interest==='any'||groups[interest].match(p))).sort((a,b)=>(a.disponibilidad==='available'?0:1)-(b.disponibilidad==='available'?0:1)||a.precio-b.precio||a.sku.localeCompare(b.sku)).slice(0,12);
 }
 const api=Object.freeze({parse,recommend,groups:Object.freeze(Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.label])))});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RTGiftEngine=api;
})(typeof window!=='undefined'?window:globalThis);
