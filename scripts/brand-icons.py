"""Recreate stable browser/search icons from the original Remotoys mark (no new artwork)."""
from pathlib import Path
from PIL import Image, ImageOps
root = Path(__file__).resolve().parent.parent
original = Image.open(root / 'assets/logo.png').convert('RGB')
# The original 981x231 lock-up contains the joystick symbol between REM and TOYS.
assert original.size == (981, 231)
mark = original.crop((341, 0, 535, 220))
brand = root / 'assets/brand'
brand.mkdir(exist_ok=True)
def make(size):
    canvas = Image.new('RGB', (size, size), 'white')
    icon = ImageOps.contain(mark, (round(size*.86), round(size*.86)), Image.Resampling.LANCZOS)
    canvas.paste(icon, ((size-icon.width)//2, (size-icon.height)//2))
    return canvas
make(192).save(brand/'remotoys-icon-192.png', optimize=True)
make(180).save(brand/'apple-touch-icon.png', optimize=True)
make(192).save(root/'favicon.ico', sizes=[(16,16),(32,32),(48,48),(64,64)])
