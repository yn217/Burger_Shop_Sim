"""Placeholder title lettering for the EVT02 announcement modal (one transparent PNG per fair).

Codex makes the real title art from the event mockups (prototype/assets/events/titles/<id>_title_wide.png; delivered so far:
spring_new_life, summer_burger_fair, katsumeshi_fes, egg_tomato_fair, meat_offal_fes). Until then this draws the fair name in the announcement style of mockup 21:
two lines (small lead + big main), red fill, thick white outline, yellow offset shadow, 3:1 canvas like the wide art.
Output: prototype/placeholder/titles/<id>.png. Usage: python tools/make_title_placeholders.py
"""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "prototype", "placeholder", "titles")
FONT = "C:/Windows/Fonts/YuGothB.ttc"
W, H = 2172, 724
# accent colour of the small lead line per fair theme (main line stays the mockup red)
LEAD = {"sakura": (214, 74, 120), "green": (46, 128, 60), "sky": (30, 110, 190), "night": (60, 50, 140), "fig": (120, 40, 100),
        "harvest": (176, 104, 20), "festival": (196, 60, 20), "berry": (210, 40, 70), "tomato": (214, 120, 20), "meat": (120, 30, 20)}
# lead / main split: a place name or season in front, the event itself big
SPLIT = {
    "river_marche": ("加古川河川敷", "マルシェ連動フェア"),
    "river_festival": ("加古川", "河川敷まつり"), "fig_fair": ("加古川 志方", "いちじく収穫祭"), "autumn_fair": ("加古川産", "新米フェア"),
    "strawberry_fair": ("加古川スイーツ&", "いちごフェア"), "spring_gourmet": ("加古川", "ご当地グルメフェア"),
}


def fit(text, max_w, size):
    while size > 20:
        f = ImageFont.truetype(FONT, size)
        if f.getlength(text) <= max_w:
            return f
        size -= 4
    return ImageFont.truetype(FONT, size)


def lettering(draw, xy, text, font, fill, stroke, shadow, sw):
    x, y = xy
    draw.text((x + sw * .5, y + sw * .9), text, font=font, fill=shadow, stroke_width=sw, stroke_fill=shadow, anchor="mm")
    draw.text((x, y), text, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor="mm")


def main():
    fairs = json.load(open(os.path.join(ROOT, "data", "events.json"), encoding="utf-8"))["fairs"]
    os.makedirs(OUT, exist_ok=True)
    for f in fairs:
        if f["id"] not in SPLIT:
            continue
        lead, main_t = SPLIT[f["id"]]
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        fl = fit(lead, W * .7, 200); fm = fit(main_t, W - 120, 380)
        lettering(d, (W / 2, 150), lead, fl, LEAD.get(f["theme"], (168, 22, 14)) + (255,), (255, 255, 255, 255), (246, 195, 74, 255), 18)
        lettering(d, (W / 2, 470), main_t, fm, (168, 22, 14, 255), (255, 255, 255, 255), (246, 195, 74, 255), 28)
        im = im.crop(im.getbbox())
        im.save(os.path.join(OUT, f["id"] + ".png"), optimize=True)
        print("wrote", f["id"], im.size)


if __name__ == "__main__":
    main()
