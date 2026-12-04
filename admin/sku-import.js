'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RTSkuImport=api})(typeof window==='undefined'?globalThis:window,()=>{
 const columns=['sku','peso_kg','alto_cm','ancho_cm','largo_cm','stock_fisico','precio_clp','costo_clp'];
 const dims=['weight_kg','height_cm','width_cm','length_cm'],fields=[...dims,'stock','price_clp','cost_clp'];
 function parseCSV(text){
  text=String(text).replace(/^\uFEFF/,'');if(text.length>200000)throw Error('Archivo superior a 200 KB.');
  const header=text.split(/\r?\n/,1)[0],sep=header.includes(';')?';':header.includes('\t')?'\t':',';
  const rows=[];let row=[],value='',quoted=false,closed=false;
  function cell(){row.push(value.trim());value='';closed=false}
  function line(){cell();if(row.some(Boolean))rows.push(row);row=[]}
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++}else{quoted=false;closed=true}}else value+=c;continue}
   if(c===sep){cell();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue}
   if(c==='"'&&!value&&!closed){quoted=true;continue}if(closed||c==='"')throw Error('Comillas inválidas.');value+=c
  }
  if(quoted)throw Error('Comillas sin cerrar.');if(value||row.length)line();return rows;
 }
 function number(raw,decimal,min,max){
  const val=String(raw).trim();if(!val)return undefined;
  if(!(decimal?/^\d+(?:[.,]\d{1,3})?$/:/^\d{1,10}$/).test(val))throw Error('Número inválido: '+val);
  const n=Number(val.replace(',','.'));if(!Number.isFinite(n)||n<min||n>max)throw Error('Valor fuera de rango: '+val);return n
 }
 function prepare(text,inventory){
  const rows=parseCSV(text),header=rows.shift()||[];if(header.length!==columns.length||header.some((c,i)=>c.toLowerCase()!==columns[i]))throw Error('Usa la plantilla CSV original, con las ocho columnas en el mismo orden.');
  if(rows.length>500)throw Error('Máximo 500 filas por carga.');
  const index=new Map(inventory.map(r=>[r.sku.toUpperCase(),r])),seen=new Set(),changes=[],errors=[];
  rows.forEach((r,i)=>{try{
   if(r.length!==columns.length)throw Error('Número de columnas incorrecto.');
   const current=index.get(r[0].toUpperCase());if(!current)throw Error('SKU desconocido: '+r[0]);if(seen.has(current.sku))throw Error('SKU duplicado: '+current.sku);seen.add(current.sku);
   const payload={sku:current.sku},diff=[];
   const v=r.slice(1).map((x,j)=>number(x,j<4,j<4?0.001:j===5?1:0,j===0?1000:j<4?300:2147483647));
   if(v.slice(0,4).some(x=>x!==undefined)){
    if(v.slice(0,4).some(x=>x===undefined))throw Error('Completa los cuatro datos del embalaje.');
    if(dims.some((k,j)=>Number(current[k])!==v[j])){dims.forEach((k,j)=>{payload[k]=v[j];if(Number(current[k])!==v[j])diff.push({field:columns[j+1],before:current[k],after:v[j]})});payload.logistics_version=current.logistics_version??null}
   }
   if(v[4]!==undefined&&v[4]<(current.reserved||0))throw Error('Stock inferior al reservado.');
   for(let j=4;j<7;j++){if(v[j]!==undefined&&current[fields[j]]!==v[j]){payload[fields[j]]=v[j];diff.push({field:columns[j+1],before:current[fields[j]],after:v[j]});if(j===4)payload.stock_version=current.stock_version??null;else payload.product_version=current.product_version}}
   if(diff.length)changes.push({sku:current.sku,changes:diff,payload});
  }catch(e){errors.push('Fila '+(i+2)+': '+e.message)}});
  return {changes,errors};
 }
 const template=rows=>'\uFEFF'+columns.join(';')+'\r\n'+rows.map(r=>[r.sku,'','','','','','',''].join(';')).join('\r\n')+'\r\n';
 return Object.freeze({columns,prepare,template});
});
