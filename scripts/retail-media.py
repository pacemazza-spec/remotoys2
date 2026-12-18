"""Generate small exact-image presentation assets; no alteration of originals."""
from pathlib import Path
from PIL import Image
import json
import subprocess
ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets/productos"
products = json.loads((ROOT / "data/productos.json").read_text())
reviewed = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require('./data/productos.json').map(require('./js/photo-review.js').apply)))"], cwd=ROOT))
cards = {}
tiles = {}
source_total = card_total = thumb_total = original_thumb_total = 0
for item, rendered in zip(products, reviewed):
    # Only cards from an approved original lead (source and reviewed lead).
    for src in {item["imagenes"][0], rendered["imagenes"][0]}:
        f = ROOT / src
        with Image.open(f) as im:
            if max(im.size) < 430:
                continue
            variant = ASSETS / "cards" / f.name
            variant.parent.mkdir(exist_ok=True)
            thumb = im.convert("RGB")
            thumb.thumbnail((440, 440), Image.Resampling.LANCZOS)
            thumb.save(variant, "WEBP", quality=82, method=6)
            if variant.stat().st_size >= f.stat().st_size:
                variant.unlink()
                continue
            cards[f.name] = [thumb.width, thumb.height]
            source_total += f.stat().st_size
            card_total += variant.stat().st_size
    # One contact strip per SKU. Every tile has its own exact source position.
    files = item["imagenes"]
    sku = item["sku"]
    strip = Image.new("RGB", (128 * len(files), 128), "white")
    nums = []
    for i, src in enumerate(files):
        f = ROOT / src
        nums.append(f.stem.removeprefix(sku + "-"))
        with Image.open(f) as im:
            thumb = im.convert("RGB")
            thumb.thumbnail((120,120), Image.Resampling.LANCZOS)
            strip.paste(thumb,(128*i+(128-thumb.width)//2,(128-thumb.height)//2))
        original_thumb_total += f.stat().st_size
    dest = ASSETS / "gallery-strips" / (sku+".webp")
    dest.parent.mkdir(exist_ok=True)
    strip.save(dest,"WEBP",quality=80,method=6)
    tiles[sku] = nums
    thumb_total += dest.stat().st_size
# Generated JS is embedded in the existing photo-review module by a reproducible marker.
file = ROOT / "js/photo-review.js"
s = file.read_text()
start, end = "  // BEGIN GENERATED MEDIA\n", "  // END GENERATED MEDIA"
content = "  const cardVariants=Object.freeze("+json.dumps(dict(sorted(cards.items())),separators=(",",":"))+");\n"
content += "  const galleryTiles=Object.freeze("+json.dumps(tiles,separators=(",",":"))+");\n"
if start in s:
    s = s.split(start)[0]+start+content+end+s.split(end)[1]
else:
    s = s.replace("  const path=",start+content+end+"\n  const path=")
file.write_text(s)
print(json.dumps({"card_variants":len(cards),"card_source_bytes":source_total,"card_variant_bytes":card_total,"gallery_strips":len(tiles),"gallery_original_bytes":original_thumb_total,"gallery_strip_bytes":thumb_total}))
