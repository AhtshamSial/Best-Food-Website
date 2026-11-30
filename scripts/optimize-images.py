"""
Converts the original project photos (about 51 MB) into small WebP files.

    pip install pillow
    python scripts/optimize-images.py <folder-with-original-images>

Output goes to client/public/images/. The optimized files are already included,
so you only need this script if you want to add more photos.
"""
import glob, os, sys
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1] if len(sys.argv) > 1 else 'legacy/images'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'public', 'images')
CARD_BG = (245, 241, 234)   # warm off-white used behind cut-out dishes


def save(src, dest, max_side, quality=80, flatten=False, alpha=False):
    matches = glob.glob(os.path.join(SRC, src))      # allows patterns like DALL*.webp
    im = Image.open(matches[0] if matches else os.path.join(SRC, src))
    if alpha and im.mode == 'RGBA':
        im = im.convert('RGBA')
    elif flatten and im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, CARD_BG)
        bg.paste(im, mask=im.getchannel('A'))
        im = bg
    else:
        im = im.convert('RGB')
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    path = os.path.join(OUT, dest)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=quality, method=6)
    return os.path.getsize(path) / 1024


JOBS = [
    # dish photos (cards)
    ('pizza.jpg',      'dishes/pizza.webp', 800, {}),
    ('salad.jpg',      'dishes/salad.webp', 800, {}),
    ('img4.jpg',       'dishes/chicken-broast.webp', 800, {}),
    ('img3.jpg',       'dishes/red-berry-smoothie.webp', 800, {}),
    ('img8.jpg',       'dishes/chocolate-cake.webp', 800, {}),
    ('img7.jpg',       'dishes/fried-rice.webp', 800, {}),
    ('img5.jpg',       'dishes/pancakes.webp', 800, {}),
    ('img6.jpg',       'dishes/meat-salad.webp', 800, {}),
    ('img9.jpg',       'dishes/rind-snacks.webp', 800, {}),
    ('pasta.png',      'dishes/creamy-pasta.webp', 800, {'flatten': True}),
    ('dessert.png',    'dishes/chocolate-mousse.webp', 800, {'flatten': True}),
    # transparent cut-outs for the menu spotlight carousel
    ('salad.png',      'spotlight/salad.webp', 900, {'alpha': True, 'quality': 85}),
    ('pasta.png',      'spotlight/pasta.webp', 900, {'alpha': True, 'quality': 85}),
    ('dessert.png',    'spotlight/dessert.webp', 900, {'alpha': True, 'quality': 85}),
    # banners: a large and a phone-sized version
    ('Hero-section.jpg', 'hero/home-1600.webp', 1600, {'quality': 78}),
    ('Hero-section.jpg', 'hero/home-800.webp', 800, {'quality': 78}),
    ('services.jpg',   'hero/services-1600.webp', 1600, {'quality': 76}),
    ('services.jpg',   'hero/services-800.webp', 800, {'quality': 76}),
    ('s-service.jpg',  'hero/service-page-1600.webp', 1600, {'quality': 76}),
    ('s-service.jpg',  'hero/service-page-800.webp', 800, {'quality': 76}),
    ('chef.jpg',       'hero/chef-1280.webp', 1280, {'quality': 78}),
    ('chef.jpg',       'hero/chef-640.webp', 640, {'quality': 78}),
    # about page
    ('DALL*.webp',     'about/story.webp', 1280, {}),
    ('phiplosophy.png', 'about/philosophy.webp', 912, {}),
    ('team.png',       'about/team.webp', 912, {}),
    ('menu-2.png',     'about/menu.webp', 912, {}),
    ('resturent-exterior.jpg', 'about/exterior.webp', 1280, {}),
    ('restaurant-interior.webp', 'about/interior.webp', 1280, {}),
    ('restaurant-decor-ideas.jpeg', 'about/decor.webp', 1280, {}),
]

if __name__ == '__main__':
    total = 0
    for src, dest, side, opts in JOBS:
        kb = save(src, dest, side, **opts)
        total += kb
        print(f'{kb:7.0f} KB  {dest}')
    print(f'\nTotal: {total / 1024:.1f} MB')
