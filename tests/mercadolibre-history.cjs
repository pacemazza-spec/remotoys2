'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {id,normalize,newJob,advance,windowEnd}=await import('../supabase/functions/mercadolibre-history/model.mjs');
 assert.throws(()=>id(9007199254740992));assert.equal(id('9007199254740992'),'9007199254740992');
 const sample={id:'2000000000000001',seller:{id:123},date_created:'2026-12-01T13:00:00Z',status:'paid',currency_id:'CLP',total_amount:10000,paid_amount:10000,buyer:{email:'private@example.test'},order_items:[{item:{id:'MLC123',title:'Auto RC',seller_sku:'SKU1'},quantity:2,unit_price:5000,sale_fee:600}]};
 const o=normalize(sample,'owner','123');assert.equal(o.lines[0].sku,'SKU1');assert.equal(o.lines[0].sale_fee,600);assert.ok(!JSON.stringify(o).includes('private@example.test'));assert.throws(()=>normalize(sample,'owner','456'));
 const j=newJob(12,new Date('2026-12-15T17:30:00Z'));assert.equal(j.cursor,'2025-12-15T17:00:00.000Z');assert.equal(advance(j,50,51).offset,50);assert.equal(advance(advance(j,50,51),1,51).cursor,windowEnd(j));assert.throws(()=>advance(j,0,1));assert.throws(()=>advance({...j,offset:950},50,1001));assert.throws(()=>newJob(24));assert.equal(advance({...j,end:windowEnd(j)},0,0).status,'complete');
 console.log('PASS: normalization, seller ownership, numeric IDs, no buyer PII, period limits, cursor, pagination overflow guard');
})().catch(e=>{console.error(e);process.exitCode=1});
