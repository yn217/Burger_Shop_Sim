# Temporary art cropped from the approved mockups (assets/mockups/) until Codex delivers
# final assets under prototype/assets/. Text-free regions only. Usage: python tools/make_placeholders.py
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "prototype", "placeholder")
CROPS = {
  # name: (mockup, (x0, y0, x1, y1))
  "logo_small": ("01_burger_development", (22, 4, 234, 50)),
  "logo_dashboard": ("06_store_dashboard", (18, 2, 278, 60)),
  "tab_buns": ("01_burger_development", (36, 176, 90, 218)),
  "tab_patty": ("01_burger_development", (119, 178, 174, 216)),
  "tab_vegetable": ("01_burger_development", (196, 176, 254, 216)),
  "tab_topping": ("01_burger_development", (274, 178, 332, 218)),
  "tab_sauce": ("01_burger_development", (353, 178, 408, 218)),
  "tab_other": ("01_burger_development", (434, 176, 482, 218)),
  "thumb_bun_plain": ("01_burger_development", (36, 274, 124, 332)),
  "thumb_bun_wholewheat": ("01_burger_development", (36, 346, 124, 404)),
  "thumb_bun_brioche": ("01_burger_development", (36, 418, 124, 476)),
  "thumb_bun_sesame": ("01_burger_development", (36, 490, 124, 548)),
  "thumb_bun_cheese": ("01_burger_development", (36, 562, 124, 620)),
  "thumb_bun_basil": ("01_burger_development", (36, 634, 124, 692)),
  "thumb_bun_charcoal": ("01_burger_development", (36, 706, 124, 764)),
  "layer_bun_top": ("01_burger_development", (528, 734, 591, 782)),
  "layer_lettuce": ("01_burger_development", (594, 734, 653, 782)),
  "layer_tomato": ("01_burger_development", (657, 734, 717, 782)),
  "layer_onion": ("01_burger_development", (720, 734, 780, 782)),
  "layer_sauce": ("01_burger_development", (786, 734, 845, 782)),
  "layer_cheddar": ("01_burger_development", (850, 734, 912, 782)),
  "layer_beef_patty": ("01_burger_development", (918, 734, 980, 782)),
  "layer_beef_cutlet": ("01_burger_development", (988, 734, 1050, 782)),
  "layer_bun_bottom": ("01_burger_development", (1057, 734, 1117, 782)),
  "stage_katsumeshi": ("01_burger_development", (505, 212, 1145, 712)),
  "seg_student": ("01_burger_development", (1196, 690, 1240, 742)),
  "seg_family": ("01_burger_development", (1302, 690, 1372, 742)),
  "seg_worker": ("01_burger_development", (1432, 690, 1490, 742)),
  "seg_local": ("01_burger_development", (1556, 698, 1608, 740)),
  "staff_face_0": ("09_staff_management", (26, 289, 106, 351)),
  "staff_face_1": ("09_staff_management", (26, 362, 106, 423)),
  "staff_face_2": ("09_staff_management", (26, 432, 106, 490)),
  "staff_face_3": ("09_staff_management", (26, 500, 106, 560)),
  "staff_face_4": ("09_staff_management", (26, 570, 106, 630)),
  "staff_face_5": ("09_staff_management", (26, 638, 106, 698)),
  "staff_face_6": ("09_staff_management", (26, 705, 106, 763)),
  "staff_face_7": ("09_staff_management", (26, 772, 106, 828)),
  "db_burger": ("06_store_dashboard", (18, 222, 100, 288)),
  "db_fries": ("06_store_dashboard", (22, 566, 98, 630)),
  "db_set": ("06_store_dashboard", (16, 650, 100, 728)),
  "cut_logo_title": ("00_title", (626, 14, 1448, 350)),
  "cut_logo_corner": ("05_taste_result", (14, 10, 350, 132)),
  "cut_mascot": ("00_title", (1478, 718, 1654, 884)),
  "feather_title_food": ("00_title", (515, 395, 1225, 875)),
  "feather_taste_food": ("05_taste_result", (560, 460, 1185, 828)),
  "taste_crown": ("05_taste_result", (800, 124, 895, 172)),
}
def cutout(img, tol=38):
    """Flood-fill from the border, removing pixels close to the local border colour."""
    from collections import deque
    img = img.convert("RGBA"); w, h = img.size; px = img.load()
    seen = bytearray(w * h); q = deque()
    for x in range(w):
        q.append((x, 0, px[x, 0][:3])); q.append((x, h - 1, px[x, h - 1][:3]))
    for y in range(h):
        q.append((0, y, px[0, y][:3])); q.append((w - 1, y, px[w - 1, y][:3]))
    while q:
        x, y, ref = q.popleft()
        if seen[y * w + x]: continue
        r, g, b, a = px[x, y]
        if abs(r - ref[0]) + abs(g - ref[1]) + abs(b - ref[2]) > tol: continue
        seen[y * w + x] = 1
        px[x, y] = (r, g, b, 0)
        for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]: q.append((nx, ny, ref))
    return img

def largest_component(img, min_px=400):
    """Drop stray background fragments: keep connected opaque regions of at least min_px pixels."""
    from collections import deque
    w, h = img.size; px = img.load(); lab = [0] * (w * h); sizes = {}; cur = 0
    for y0 in range(h):
        for x0 in range(w):
            if lab[y0 * w + x0] or px[x0, y0][3] == 0: continue
            cur += 1; n = 0; q = deque([(x0, y0)]); lab[y0 * w + x0] = cur
            while q:
                x, y = q.popleft(); n += 1
                for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if 0 <= nx < w and 0 <= ny < h and not lab[ny * w + nx] and px[nx, ny][3]:
                        lab[ny * w + nx] = cur; q.append((nx, ny))
            sizes[cur] = n
    keep = {k for k, v in sizes.items() if v >= min_px}
    for y in range(h):
        for x in range(w):
            if lab[y * w + x] not in keep:
                r, g, b, a = px[x, y]; px[x, y] = (r, g, b, 0)
    return img

def feather(img, edge=0.16):
    """Soft elliptical alpha so a crop blends into a different background."""
    from PIL import ImageDraw, ImageFilter
    img = img.convert("RGBA"); w, h = img.size
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    d.ellipse((w * edge * .2, h * edge * .3, w * (1 - edge * .2), h * 1.25), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * edge * .5))
    img.putalpha(m); return img

os.makedirs(OUT, exist_ok=True)
cache = {}
manifest = []
for name, (src, box) in CROPS.items():
    if src not in cache:
        cache[src] = Image.open(os.path.join(ROOT, "assets", "mockups", src + ".png")).convert("RGB")
    img = cache[src].crop(box)
    kind = name.split("_")[0]
    if kind in ("thumb", "layer", "tab", "seg"):
        img = cutout(img)
    elif kind == "cut":
        img = largest_component(cutout(img, 70 if name == "cut_logo_title" else 36), 1500 if name == "cut_logo_title" else 300)
        if name == "cut_logo_title":   # stray tree leaves above the skyline
            from PIL import ImageDraw
            a = img.split()[3]; d = ImageDraw.Draw(a)
            d.rectangle((0, 0, 125, 62), fill=0); d.rectangle((760, 0, 822, 45), fill=0); d.rectangle((0, 260, 130, 336), fill=0); d.rectangle((470, 290, 600, 336), fill=0)
            img.putalpha(a)
    elif kind == "feather":
        img = feather(img)
        if name == "feather_title_food":   # hide the edges of the baked menu buttons
            from PIL import ImageDraw
            a = img.split()[3]; ImageDraw.Draw(a).rectangle((1118 - 515, 0, 710, 772 - 395), fill=0); img.putalpha(a)
    img.save(os.path.join(OUT, name + ".png"))
    manifest.append({"file": name + ".png", "source": "assets/mockups/" + src + ".png", "box": box, "status": "placeholder"})
with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump({"note": "Temporary crops from approved mockups; replace with Codex assets.", "items": manifest}, f, ensure_ascii=False, indent=1)
print(len(manifest), "crops")
