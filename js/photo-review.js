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
  // BEGIN GENERATED MEDIA
  const cardVariants=Object.freeze({"300-5D-01.webp":[440,367],"555-23-01.webp":[426,440],"555-46-01.webp":[440,440],"8054E-01.webp":[290,440],"878A-1-03.webp":[440,281],"9002-1D-01.webp":[391,440],"9006-2D-01.webp":[440,342],"9006-2D-02.webp":[440,184],"9006E-01.webp":[440,440],"9008D-01.webp":[440,428],"9008D-03.webp":[440,357],"BC1043-01.webp":[432,440],"G03063R-01.webp":[440,231],"LZQ12-15-10-02.webp":[372,440],"NO.16106-01.webp":[440,374],"NO.168-22-02.webp":[440,428],"NO.18101-G-01.webp":[440,431],"NO.18103-B-01.webp":[440,440],"NO.2093E-01.webp":[440,431],"NO.2127-01.webp":[440,244],"NO.278-04.webp":[440,190],"QH207-1D-01.webp":[440,366],"S1-02.webp":[440,331],"SY213KHK-11-01.webp":[440,403],"V555-06.webp":[440,324]});
  const galleryTiles=Object.freeze({"BC1043":["01","02","03","04","05"],"QH207-1D":["01","02","03","04"],"555-46":["01","02","03","04"],"555-23":["01","02","03","04"],"8054E":["01","02","03","04"],"9008D":["01","02","03","04"],"9006-2D":["01","02","03","04"],"9002-1D":["01","02","03","04"],"300-5D":["01","02","03"],"G03063R":["01","02","03","04"],"NO.2127":["01","02","03","04"],"NO.C100S":["01","02","03","04"],"NO.2093E":["01","02","03","04"],"9502E":["01","02","03","04"],"9006E":["01","02","03"],"NO.18103-B":["01","02","03","04"],"NO.18101-G":["01","02","03","04"],"NO.16106":["01","02","03","04"],"SY213KHK-11":["01","02","03","04"],"SG116PRO":["01","02","03","04","05","06","07"],"878A-1":["01","02","03","04","05","06","07"],"NO.278":["04","01","02","03","05","06"],"RC-18A":["01","02","03","04","05","06","07"],"GT-20A":["01","02","03","04","05","06","07"],"NO.2355-1A":["01","02","03","04","05","06"],"HD270":["01","02","03","04","05","06","07"],"NO.2093":["01","02","03","04","05","06","07"],"BC1045":["01","02","03","04","05","06"],"BC1047":["01","02","03"],"BC1057":["01","02"],"V555":["01","02","03","04","05","06","07"],"S1":["01","02","03","04","05","06"],"NO.168-22":["01","02","03","04","05","06","07"],"LZQ12-15-10":["01","02","03","04","05","06"]});
  // END GENERATED MEDIA
  const path=(sku,n)=>'assets/productos/'+sku+'-'+n+'.webp';
  // User-supplied catalogue media; only supplement an unchanged live gallery.
  // A CMS gallery change wins: do not resurrect removed/replaced product media.
  const supplement=Object.freeze({
    BC1043:{base:['01','02','03','04'],extra:['05'],source:'Catálogo BM'},
    BC1045:{base:['01','02'],extra:['03','04','05','06'],source:'Catálogo Yeshin'},
    BC1047:{base:['01','02'],extra:['03'],source:'Catálogo Yeshin'}
  });
  function mediaSource(p){
    const entry=Object.hasOwn(supplement,p.sku)?supplement[p.sku]:null;
    return entry&&entry.extra.some(n=>p.imagenes.includes(path(p.sku,n)))?entry.source:null;
  }
  function apply(p){
    if(!p||!Array.isArray(p.imagenes)||!p.imagenes.length)return p;
    const entry=Object.hasOwn(supplement,p.sku)?supplement[p.sku]:null;
    const base=entry?.base.map(n=>path(p.sku,n));
    const original=base&&p.imagenes.length===base.length&&base.every((src,i)=>p.imagenes[i]===src)?[...p.imagenes,...entry.extra.map(n=>path(p.sku,n))]:p.imagenes;
    const blocked=Object.hasOwn(exclusions,p.sku)?Object.keys(exclusions[p.sku]).map(n=>path(p.sku,n)):[];
    let images=original.filter(x=>!blocked.includes(x));
    if(!images.length)return p;
    const promotion=Object.hasOwn(promotions,p.sku)?promotions[p.sku]:null;
    if(promotion&&original[0]===path(p.sku,promotion[0])&&images.includes(path(p.sku,promotion[1]))){
      const selected=path(p.sku,promotion[1]);
      images=[selected,...images.filter(x=>x!==selected)];
    }
    return {...p,imagenes:images};
  }
  // Reviewed complementary media: second view, action or a visible detail of the same SKU.
  // No inferred feature labels and no use of previously excluded photos.
  const editorial=Object.freeze({
    'BC1043':'03','QH207-1D':'03','555-46':'02','555-23':'03','8054E':'02',
    '9008D':'01','9006-2D':'04','9002-1D':'03','300-5D':'03','G03063R':'03',
    'NO.2127':'02','NO.C100S':'04','NO.2093E':'02','9502E':'02','9006E':'02',
    'NO.18103-B':'02','NO.18101-G':'03','NO.16106':'02','SY213KHK-11':'03',
    'SG116PRO':'03','878A-1':'04','NO.278':'05','RC-18A':'02','GT-20A':'03',
    'NO.2355-1A':'04','HD270':'04','NO.2093':'03','BC1045':'03','BC1047':'03','BC1057':'02',
    'V555':'03','S1':'03','NO.168-22':'03','LZQ12-15-10':'06'
  });
  function story(p){
    const candidate=Object.hasOwn(editorial,p.sku)?path(p.sku,editorial[p.sku]):null;
    return candidate&&candidate!==p.imagenes[0]&&p.imagenes.includes(candidate)?candidate:p.imagenes[1];
  }
  function card(src){
    const name=src?.split('/').pop();
    return name&&src==='assets/productos/'+name&&Object.hasOwn(cardVariants,name)?'assets/productos/cards/'+name:src;
  }
  function tile(p,src){
    const ids=Object.hasOwn(galleryTiles,p.sku)?galleryTiles[p.sku]:null;
    const index=ids?ids.findIndex(n=>src===path(p.sku,n)):-1;
    return index>=0?{src:'assets/productos/gallery-strips/'+p.sku+'.webp',index,count:ids.length}:null;
  }
  return Object.freeze({apply,mediaSource,supplement,promotions,exclusions,editorial,story,card,tile,cardVariants,galleryTiles});
});
