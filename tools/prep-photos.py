"""Prepare a photo for the site: crop, sharpen lightly, save WebP at full size and 800 px wide.

python3 tools/prep-photos.py SOURCE NAME [--crop L,T,R,B] [--credit "Photo: ..."] [--pos "50% 40%"]

Writes src/assets/img/photos/NAME.webp and NAME-800.webp and records size and credit in
src/assets/img/photos/photos.json, which build.mjs reads for srcset, credit and focus point.
Needs Pillow (pip install pillow).
"""
import argparse, json, os
from PIL import Image, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'src', 'assets', 'img', 'photos')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source'); ap.add_argument('name')
    ap.add_argument('--crop'); ap.add_argument('--credit', default=''); ap.add_argument('--pos', default='')
    ap.add_argument('--max', type=int, default=1800)
    a = ap.parse_args()
    im = ImageOps.exif_transpose(Image.open(a.source)).convert('RGB')
    if a.crop:
        im = im.crop(tuple(int(x) for x in a.crop.split(',')))
    if im.width > a.max:
        im = im.resize((a.max, round(im.height * a.max / im.width)), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, a.name + '.webp'), 'WEBP', quality=84, method=6)
    small = None
    if im.width > 900:
        small = im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS)
        small.save(os.path.join(OUT, a.name + '-800.webp'), 'WEBP', quality=80, method=6)
    meta_path = os.path.join(OUT, 'photos.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    meta[a.name] = {k: v for k, v in {'w': im.width, 'h': im.height, 'small': 800 if small else 0,
                                      'credit': a.credit, 'pos': a.pos}.items() if v}
    json.dump(dict(sorted(meta.items())), open(meta_path, 'w'), indent=2)
    print(a.name, im.size, 'with 800 px copy' if small else '')

if __name__ == '__main__':
    main()
