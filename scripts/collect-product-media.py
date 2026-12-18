#!/usr/bin/env python3
"""Collect unapproved public manufacturer media into a CI review artifact only."""
import concurrent.futures, hashlib, io, json, pathlib, re, urllib.parse, urllib.request
from PIL import Image, ImageOps, ImageDraw
ROOT=pathlib.Path(__file__).resolve().parent.parent
OUT=ROOT/'audit-results'/'media-review'
OUT.mkdir(parents=True,exist_ok=True)
ALLOWED={'yeshinrc.com','www.enoze.net','www.suchiyu.com','www.dilsontoy.com','image.made-in-china.com'}
LIMIT=8*1024*1024
Image.MAX_IMAGE_PIXELS=30_000_000
def valid(url):
    u=urllib.parse.urlsplit(url)
    return u.scheme=='https' and u.hostname in ALLOWED and not u.username and not u.password and u.port in (None,443)
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not valid(newurl): raise ValueError('redirect outside allowed manufacturer')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=urllib.request.build_opener(Redirect())
products={p['sku']:p for p in json.loads((ROOT/'data/productos.json').read_text())}
def dhash(im):
    im=ImageOps.grayscale(ImageOps.contain(im,(512,512))).resize((9,8))
    px=list(im.getdata())
    return sum((px[y*9+x]>px[y*9+x+1])<<(y*8+x) for y in range(8) for x in range(8))
known={}
for sku,p in products.items():
    known[sku]=[]
    for im in p['imagenes']:
        with Image.open(ROOT/im) as image:
            known[sku].append((im,dhash(image)))
def process(arg):
    i,e=arg; sku=e['sku'];url=e['url'];r=dict(e,index=i,downloaded=False)
    try:
        if sku not in products or not valid(url): raise ValueError('invalid source')
        req=urllib.request.Request(url,headers={'User-Agent':'Remotoys media review/1.0'})
        with opener.open(req,timeout=12) as f:
            if not valid(f.geturl()) or not f.headers.get_content_type().startswith('image/'): raise ValueError('not approved image response')
            data=f.read(LIMIT+1)
        if len(data)>LIMIT: raise ValueError('oversize')
        with Image.open(io.BytesIO(data)) as im:
            im.load()
            if min(im.size)<180: raise ValueError('low resolution')
            original=im.size;im=ImageOps.exif_transpose(im).convert('RGB')
            h=dhash(im);near=[{'file':p,'distance':(h^k).bit_count()} for p,k in known[sku] if (h^k).bit_count()<=7]
            im.thumbnail((1600,1600))
            folder=OUT/sku;folder.mkdir(exist_ok=True)
            target=folder/f'candidate-{i:03d}.webp';im.save(target,'WEBP',quality=84,method=4)
            r.update(downloaded=True,file=str(target.relative_to(OUT)),sha256=hashlib.sha256(data).hexdigest(),dimensions=list(original),near_duplicates=near,visual_approval=False)
    except Exception as exc:r['error']=str(exc)[:200]
    return r
manifest=json.loads((ROOT/'data/media-candidates.json').read_text())
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:results=list(ex.map(process,enumerate(manifest,1)))
for sku in sorted({e['sku'] for e in manifest}):
    existing=products[sku]['imagenes']
    downloaded=[r for r in results if r['sku']==sku and r['downloaded']]
    paths=[(ROOT/p,'CURRENT '+str(i+1)) for i,p in enumerate(existing)]+[(OUT/r['file'],'CANDIDATE '+str(r['index'])+(' SIMILAR' if r['near_duplicates'] else '')) for r in downloaded]
    sheet=Image.new('RGB',(1000,((len(paths)+3)//4)*225),'white');draw=ImageDraw.Draw(sheet)
    for i,(p,label) in enumerate(paths):
        with Image.open(p) as im:
            im=ImageOps.contain(im.convert('RGB'),(240,195))
            x=i%4*250;y=i//4*225;sheet.paste(im,(x+(250-im.width)//2,y));draw.text((x+5,y+198),label,fill='black')
    sheet.save(OUT/f'{sku}-review.jpg',quality=88)
(OUT/'report.json').write_text(json.dumps(results,indent=2))
print('Collected',sum(r['downloaded'] for r in results),'of',len(results),'candidates. No automatic publication.')
