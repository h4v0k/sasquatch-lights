# Builds the Interior (ambient) glow layers for the car preview:
#   python3 tools/interior_layer.py assets/car/layers-src assets/car/layers
# Placeholder geometry until the real ambient kit is installed: a soft cabin glow seen from the rear
# (top down, cabin visible) and a faint glow through the side windows. Kept on the car's own alpha.
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
SRC, OUT = sys.argv[1], sys.argv[2]

def layer(view, polys, blur, strength, lines=(), fade=0):
    car = Image.open(f'{SRC}/{view}-car.webp').convert('RGBA')
    w, h = car.size
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=255)
    soft = m.filter(ImageFilter.GaussianBlur(w * blur))
    # brighter strip lines (dash / door accents), sharp core + halo
    s = Image.new('L', (w, h), 0)
    ds = ImageDraw.Draw(s)
    for ln, wd in lines: ds.line(ln, fill=255, width=wd)
    strips = ImageChops.lighter(s.filter(ImageFilter.GaussianBlur(1.2)), s.filter(ImageFilter.GaussianBlur(w * 0.012)))
    a = ImageChops.lighter(soft.point(lambda v: int(v * strength)), strips)
    if fade:  # fade toward the top of the cabin (light pools low: footwells, door panels, seat bases)
        g = Image.linear_gradient('L').resize((w, h)).point(lambda v: min(255, int(70 + v * fade)))
        a = ImageChops.multiply(a, g)
    a = ImageChops.multiply(a, car.split()[3])
    out = Image.new('RGBA', (w, h), (255, 255, 255, 0)); out.putalpha(a)
    out.save(f'{OUT}/{view}-interior.png', optimize=True)

# Rear view: cabin opening above the tonneau cover.
layer('rear',
      [[(125, 0), (535, 0), (565, 108), (95, 108)]],
      blur=0.025, strength=0.42, fade=6,
      lines=[([(114, 40), (106, 104)], 3), ([(546, 40), (556, 104)], 3),  # door panel strips
             ([(185, 108), (475, 108)], 3)])                                # glow along the seat backs
# Side view: faint glow through the windows (top up).
layer('side',
      [[(218, 42), (265, 34), (410, 30), (465, 40), (540, 74), (285, 80), (212, 78)]],
      blur=0.012, strength=0.32)
