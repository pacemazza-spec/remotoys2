"""Regenera el JS de datos, el CSV y el HTML autocontenido desde productos.json."""
from pathlib import Path
import json,csv,mimetypes,base64,re
r=Path(__file__).resolve().parent;d=r/'data';p=json.loads((d/'productos.json').read_text(encoding='utf-8'))
assert len({x['sku'] for x in p})==len(p),'SKU duplicados'
assert all(isinstance(x['precio'],int) and x['precio']>0 and x['imagenes'] and all((r/y).is_file() for y in x['imagenes']) for x in p),'Revisa precios o imágenes'
(d/'productos.js').write_text('window.PRODUCTOS = '+json.dumps(p,ensure_ascii=False)+';',encoding='utf-8')
keys=['sku','nombre','descripcion','precio','categoria','destacado','caracteristicas','incluye','imagenes','fuente','paginas','precio_bm','observacion']
with (d/'productos.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f,delimiter=';');w.writerow(keys);w.writerows([[' | '.join(x.get(k,[])) if isinstance(x.get(k),list) else x.get(k,'') for k in keys] for x in p])
def uri(path):return 'data:'+mimetypes.guess_type(str(path))[0]+';base64,'+base64.b64encode(path.read_bytes()).decode()
for x in p:x['imagenes']=[uri(r/im) for im in x['imagenes']]
h=(r/'index.html').read_text();h=re.sub(r'(css/site\.css|data/productos\.js|js/site\.js)\?v=[^"\']+',r'\1',h);h=h.replace('<link rel="stylesheet" href="css/site.css">','<style>'+ (r/'css/site.css').read_text()+'</style>');h=h.replace('<script src="data/productos.js"></script>','<script>window.RT_STANDALONE=true;window.RT_LOGO='+json.dumps(uri(r/'assets/logo.png'))+';window.RT_LOGO_DARK='+json.dumps(uri(r/'assets/logo-dark.png'))+';window.PRODUCTOS='+json.dumps(p,ensure_ascii=False).replace('</','<\\/')+';</script>');h=h.replace('<script src="js/site.js"></script>','<script>'+ (r/'js/site.js').read_text()+'</script>');h=h.replace('href="#main"','href="javascript:void(0)" onclick="document.getElementById(\'main\').focus()"').replace('<main id="main"','<main tabindex="-1" id="main"');(r/'Remotoys_Demo.html').write_text(h,encoding='utf-8');print('Actualizado',len(p),'productos')
