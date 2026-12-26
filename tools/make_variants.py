# Makes the extra flower colours and the wrap materials from the photos we already have.
# Needs Pillow. Run from the project folder: python tools/make_variants.py
import colorsys, random
from PIL import Image, ImageChops, ImageDraw, ImageFilter

# new art: (from art, hues that are petals, new hue, saturation x, brightness x). Degrees.
FLOWERS = {
    16: (0, (290, 30), 46, 1.7, 1.05),   # yellow tulip
    17: (0, (290, 30), 280, 1.25, 0.9),  # purple tulip
    18: (10, (185, 265), 335, 0.85, 1.0),
    19: (10, (185, 265), 275, 0.9, 0.95),
    20: (11, (350, 45), 335, 0.75, 1.0),
    21: (11, (350, 45), 48, 1.0, 1.05),
    22: (12, (290, 30), 355, 1.8, 0.82),
    23: (12, (290, 30), 285, 1.1, 0.9),
    24: (9, (190, 270), 278, 0.85, 1.0),
}

def recolour(source, hues, new, sat, val):
    im = Image.open(f'public/flowers/stem-{source}.webp').convert('RGBA')
    lo, hi = hues
    cache = {}
    def shift(p):
        r, g, b, a = p
        if not a:
            return p
        if p not in cache:
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            d = h * 360
            petal = (lo <= d <= hi) if lo < hi else (d >= lo or d <= hi)
            if petal and s > 0.08:
                rgb = colorsys.hsv_to_rgb(new / 360, min(1, s * sat), min(1, v * val))
                cache[p] = (*(round(c * 255) for c in rgb), a)
            else:
                cache[p] = p
        return cache[p]
    im.putdata([shift(p) for p in im.get_flattened_data()])
    return im

for art, spec in FLOWERS.items():
    recolour(*spec).save(f'public/flowers/stem-{art}.webp', quality=88)

# --- wraps
def wrap(name):
    return Image.open(f'public/wrap/{name}.webp').convert('RGBA')

red, navy = wrap('front-kraft-red'), wrap('front-kraft-navy')
# where the two differ is ribbon
ribbon_mask = ImageChops.difference(red.convert('RGB'), navy.convert('RGB')).convert('L').point(lambda v: 255 if v > 24 else 0)
ribbon_mask = ribbon_mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
ribbon_mask = ImageChops.multiply(ribbon_mask, red.getchannel('A'))

def tinted(im, colour, gain, mean=150):
    light = im.convert('L')
    bands = [light.point(lambda v, c=c: max(0, min(255, round(c + (v - mean) * gain)))) for c in colour]
    return Image.merge('RGBA', (*bands, im.getchannel('A')))

def texture(size, kind):
    random.seed(7)
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w, h = size
    if kind == 'gauze':
        for x in range(0, w, 7):
            d.line([(x, 0), (x, h)], fill=(150, 125, 95, 70), width=1)
        for y in range(0, h, 7):
            d.line([(0, y), (w, y)], fill=(150, 125, 95, 70), width=1)
    if kind == 'news':
        for column in range(0, w, 92):
            y = 8
            while y < h:
                if random.random() < 0.08:
                    d.rectangle([column + 6, y, column + 76, y + 9], fill=(45, 40, 36, 170))
                    y += 16
                else:
                    d.line([(column + 6, y), (column + random.randint(56, 82), y)], fill=(70, 62, 55, 120), width=2)
                    y += 7
        layer = layer.rotate(-9, resample=Image.BICUBIC)
    if kind == 'dots':
        for row, y in enumerate(range(10, h, 26)):
            for x in range(13 * (row % 2), w, 26):
                d.ellipse([x, y, x + 7, y + 7], fill=(255, 255, 255, 170))
    return layer

def paper(im, colour, gain, kind=None, alpha=1.0):
    out = tinted(im, colour, gain)
    a = out.getchannel('A')
    if kind:
        over = texture(out.size, kind)
        over.putalpha(ImageChops.multiply(over.getchannel('A'), a))
        out = Image.alpha_composite(out, over)
    out.putalpha(a.point(lambda v: round(v * alpha)))
    return out

# name: paper colour, shading strength, texture, opacity, ribbon name, ribbon colour
LOOKS = {
    'gauze': ((236, 226, 204), 0.55, 'gauze', 0.82, 'pink', (232, 150, 170)),
    'frosted': ((246, 205, 214), 0.45, None, 0.76, 'ivory', (246, 236, 214)),
    'newsprint': ((232, 228, 216), 0.75, 'news', 1.0, 'red', None),
    'dotted': ((150, 178, 148), 0.7, 'dots', 1.0, 'white', (250, 250, 246)),
}
for name, (colour, gain, kind, alpha, tie, tie_colour) in LOOKS.items():
    paper(wrap('back-kraft'), colour, gain, kind, alpha).save(f'public/wrap/back-{name}.webp', quality=88)
    front = paper(red, colour, gain, kind, alpha)
    band = red if tie_colour is None else tinted(red, tie_colour, 0.9, mean=75)
    front.paste(band, (0, 0), ribbon_mask)
    front.save(f'public/wrap/front-{name}-{tie}.webp', quality=88)
