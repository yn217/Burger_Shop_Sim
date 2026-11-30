"""Placeholder stack sprites for the Kakogawa regional ingredients (UI04 center stack).

Codex owns the real art (prototype/assets/**). Until it exists, this recolours an existing base layer sprite with the
same angle, width and anchors (bun_plain_top_layer.png etc.) so the stack keeps the mockup's look:
luminance is kept for the shading and mapped onto a dark → mid → light palette for the regional ingredient.
Output: prototype/placeholder/layers/<id>_layer.png (512 wide, alpha kept). Usage: python tools/make_layer_variants.py
"""
import os
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "prototype", "assets", "ingredients")
OUT = os.path.join(ROOT, "prototype", "placeholder", "layers")

# id: (source sprite, dark, mid, light)
VARIANTS = {
    "local_durum_top": ("bun_plain_top", (92, 52, 18), (214, 160, 78), (255, 236, 186)),
    "local_durum_bottom": ("bun_plain_bottom", (92, 52, 18), (214, 160, 78), (255, 236, 186)),
    "shikata_rice_top": ("bun_plain_top", (120, 104, 84), (226, 214, 190), (255, 252, 244)),
    "shikata_rice_bottom": ("bun_plain_bottom", (120, 104, 84), (226, 214, 190), (255, 252, 244)),
    "local_blackrice_top": ("bun_plain_top", (24, 8, 22), (92, 40, 84), (196, 150, 186)),
    "local_blackrice_bottom": ("bun_plain_bottom", (24, 8, 22), (92, 40, 84), (196, 150, 186)),
    "local_miso_beef": ("beef_patty", (40, 14, 6), (142, 62, 30), (228, 150, 96)),
    "local_beef_hormone": ("beef_patty", (70, 34, 26), (196, 128, 104), (250, 214, 190)),
    "local_wagyu_steak": ("beef_patty", (46, 16, 10), (150, 66, 44), (238, 176, 150)),
    "local_leaf_arugula": ("lettuce", (10, 40, 10), (56, 120, 40), (170, 220, 120)),
    "local_leaf_mizuna": ("lettuce", (20, 60, 16), (96, 170, 70), (220, 250, 190)),
    "local_nori": ("cheddar", (6, 12, 8), (24, 46, 30), (80, 110, 84)),
    "local_miso": ("demi", (60, 34, 10), (170, 112, 50), (236, 196, 130)),
    "local_neginira": ("demi", (14, 40, 10), (70, 130, 40), (180, 220, 120)),
    "shikata_fig": ("tomato", (50, 10, 40), (150, 50, 110), (246, 190, 200)),
    "local_strawberry": ("tomato", (90, 0, 10), (220, 30, 50), (255, 190, 190)),
    "shikata_fig_jam": ("ketchup", (40, 6, 30), (120, 30, 80), (220, 140, 170)),
    "local_strawberry_jam": ("ketchup", (90, 0, 10), (200, 20, 40), (255, 150, 160)),
    # base ingredients that have no sprite yet either
    "bun_brioche_top": ("bun_plain_top", (70, 30, 6), (196, 112, 30), (255, 214, 140)),
    "bun_brioche_bottom": ("bun_plain_bottom", (70, 30, 6), (196, 112, 30), (255, 214, 140)),
    "bun_rice_top": ("bun_plain_top", (120, 104, 84), (226, 214, 190), (255, 252, 244)),
    "bun_rice_bottom": ("bun_plain_bottom", (120, 104, 84), (226, 214, 190), (255, 252, 244)),
    "chicken_patty": ("beef_cutlet", (90, 50, 10), (210, 150, 60), (255, 226, 160)),
    "pork_patty": ("beef_patty", (70, 36, 20), (176, 110, 70), (240, 196, 160)),
    "wagyu": ("beef_patty", (46, 16, 10), (150, 66, 44), (238, 176, 150)),
    "chicken_cutlet": ("beef_cutlet", (90, 50, 10), (214, 156, 64), (255, 230, 170)),
    "egg": ("cheddar", (170, 150, 110), (250, 246, 236), (255, 255, 255)),
    "mozzarella": ("cheddar", (170, 160, 140), (246, 242, 230), (255, 255, 255)),
    "bun_donut_top": ("bun_plain_top", (60, 26, 10), (170, 90, 40), (250, 200, 150)),
    "bun_donut_bottom": ("bun_plain_bottom", (60, 26, 10), (170, 90, 40), (250, 200, 150)),
    "bacon": ("beef_cutlet", (70, 10, 6), (176, 60, 40), (250, 190, 160)),
    "bbq": ("demi", (30, 8, 4), (100, 30, 14), (190, 100, 60)),
    "hot_sauce": ("ketchup", (90, 0, 0), (210, 30, 10), (255, 140, 80)),
    "teriyaki": ("demi", (40, 18, 4), (120, 64, 20), (210, 150, 80)),
    "chocolate": ("demi", (20, 8, 4), (70, 34, 18), (150, 90, 60)),
    "whipped_cream": ("mayo", (190, 180, 170), (250, 248, 244), (255, 255, 255)),
    "strawberry": ("tomato", (90, 0, 10), (220, 30, 50), (255, 190, 190)),
    "local_egg": ("cheddar", (170, 150, 110), (250, 246, 236), (255, 255, 255)),
    "local_pasta": ("onion", (150, 110, 40), (240, 210, 140), (255, 246, 210)),
    "local_corn": ("cheddar", (120, 80, 0), (240, 190, 30), (255, 240, 150)),
    "local_watermelon": ("tomato", (40, 70, 20), (230, 50, 70), (255, 170, 170)),
    "local_summer_veg": ("onion", (30, 70, 20), (110, 160, 50), (240, 200, 80)),
    "local_katsumeshi_sauce": ("demi", (30, 10, 2), (96, 44, 16), (180, 110, 60)),
    "local_marche_sauce": ("ketchup", (90, 20, 0), (200, 70, 30), (255, 170, 110)),
}


def recolour(src, dark, mid, light):
    im = Image.open(src).convert("RGBA")
    alpha = im.getchannel("A")
    lum = ImageOps.autocontrast(im.convert("L"), cutoff=1)
    out = ImageOps.colorize(lum, black=dark, white=light, mid=mid).convert("RGBA")
    out.putalpha(alpha)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for vid, (base, dark, mid, light) in VARIANTS.items():
        recolour(os.path.join(SRC, base + "_layer.png"), dark, mid, light).save(os.path.join(OUT, vid + "_layer.png"), optimize=True)
        print("wrote", vid)


if __name__ == "__main__":
    main()
