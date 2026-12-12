/* Reviewed presentation rules for existing catalogue photos.
   Only promote a reviewed alternative when the original default remains first.
   Keep originals in storage; exclusions are display-only pending verification. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RTPhotoReview=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  const promotions=Object.freeze({
    'BC1043':['01','02'],'9008D':['01','03'],'9006-2D':['01','02'],
    '878A-1':['01','03'],'NO.168-22':['01','02'],'LZQ12-15-10':['01','02'],
    'S1':['01','02'],'V555':['01','06']
  });
  const exclusions=Object.freeze({
    'SG116PRO':{'06':'Packaging identifies SG116-MAX, not PRO'},
    'GT-20A':{'02':'Image declares 1:24; product specification says 1:20'},
    'NO.278':{'06':'Contradictory battery and dimension information'},
    'NO.2093':{'04':'Water-use illustration without verified water resistance'},
    '9008D':{'02':'Repeated composition of image 01'}
  });
  const path=(sku,n)=>'assets/productos/'+sku+'-'+n+'.webp';
  function apply(p){
    if(!p||!Array.isArray(p.imagenes)||!p.imagenes.length)return p;
    const original=p.imagenes;
    const blocked=Object.hasOwn(exclusions,p.sku)?Object.keys(exclusions[p.sku]).map(n=>path(p.sku,n)):[];
    let images=original.filter(x=>!blocked.includes(x));
    if(!images.length)return p;
    const entry=Object.hasOwn(promotions,p.sku)?promotions[p.sku]:null;
    if(entry&&original[0]===path(p.sku,entry[0])&&images.includes(path(p.sku,entry[1]))){
      const selected=path(p.sku,entry[1]);
      images=[selected,...images.filter(x=>x!==selected)];
    }
    return {...p,imagenes:images};
  }
  return Object.freeze({apply,promotions,exclusions});
});
