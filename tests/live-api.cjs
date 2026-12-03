'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{const context={window:{}};vm.runInNewContext(fs.readFileSync('dist/js/storefront-config.js','utf8'),context);
 const c=context.window.RT_STOREFRONT_CONFIG,headers={apikey:c.publishableKey};
 const result=await fetch(c.supabaseUrl+'/rest/v1/rpc/rt_storefront_catalog',{headers,signal:AbortSignal.timeout(15000)});assert.equal(result.status,200);
 const rows=await result.json();assert.ok(Array.isArray(rows));for(const p of rows){assert.deepEqual(Object.keys(p).sort(),['sku','nombre','descripcion','destacado','precio','categoria','caracteristicas','incluye','imagenes','disponibilidad'].sort());assert.ok(['available','sold_out','unknown'].includes(p.disponibilidad));}
 for(const table of ['rt_customers','rt_orders','rt_products','rt_inventory']){const r=await fetch(c.supabaseUrl+'/rest/v1/'+table+'?limit=1',{headers,signal:AbortSignal.timeout(15000)});assert.ok(!r.ok||JSON.stringify(await r.json())==='[]','private table readable: '+table)}
 console.log('PASS: hosted anonymous HTTP catalog and private tables denied.');
})().catch(e=>{console.error(e);process.exitCode=1});
