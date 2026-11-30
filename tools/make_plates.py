# Build "clean plates" from the approved mockups: the illustration stays, every text label,
# number, bar and button area listed below is painted out so the prototype can draw it in HTML.
# Plates are temporary placeholders until Codex delivers final art (prototype/assets/).
# Usage: python tools/make_plates.py [view ...]
import io, os, sys
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "prototype", "placeholder")

def ring_fill(im, box):
    """Fill box by interpolating, row by row, between the colours just left and right of it,
    blended with the colours just above/below. Works for flat and gradient panels."""
    x0, y0, x1, y1 = box
    px = im.load(); w, h = im.size
    xl, xr = max(0, x0 - 2), min(w - 1, x1 + 1)
    yt, yb = max(0, y0 - 2), min(h - 1, y1 + 1)
    for y in range(y0, y1):
        cl = px[xl, y]; cr = px[xr, y]
        for x in range(x0, x1):
            t = (x - x0) / max(1, x1 - x0 - 1)
            ct = px[x, yt]; cb = px[x, yb]
            s = (y - y0) / max(1, y1 - y0 - 1)
            hcol = [cl[i] * (1 - t) + cr[i] * t for i in range(3)]
            vcol = [ct[i] * (1 - s) + cb[i] * s for i in range(3)]
            # weight horizontal more for wide boxes, vertical more for tall ones
            wh = (x1 - x0) / ((x1 - x0) + (y1 - y0))
            px[x, y] = tuple(int(vcol[i] * wh + hcol[i] * (1 - wh)) for i in range(3))
    region = im.crop(box).filter(ImageFilter.GaussianBlur(1.2))
    im.paste(region, box)

def h_fill(im, box):
    """Row-wise interpolation between the left and right neighbours only."""
    x0, y0, x1, y1 = box
    px = im.load(); w = im.size[0]
    xl, xr = max(0, x0 - 2), min(w - 1, x1 + 1)
    for y in range(y0, y1):
        cl = px[xl, y]; cr = px[xr, y]
        for x in range(x0, x1):
            t = (x - x0) / max(1, x1 - x0 - 1)
            px[x, y] = tuple(int(cl[i] * (1 - t) + cr[i] * t) for i in range(3))
    im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(1.0)), box)

def blur_box(im, box, r=9):
    im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(r)), box)

def patch(im, box, src, sbox, r=5):
    """Paste a blurred region from another image (used where a mockup character is replaced)."""
    s = Image.open(os.path.join(ROOT, src)).convert("RGB").crop(sbox).resize((box[2] - box[0], box[3] - box[1]))
    im.paste(s.filter(ImageFilter.GaussianBlur(r)), box[:2])

def flat_fill(im, box, color=None):
    x0, y0, x1, y1 = box
    if color is None:
        px = im.load(); samples = []
        for x in range(x0, x1, 3):
            samples.append(px[x, max(0, y0 - 2)]); samples.append(px[x, min(im.size[1] - 1, y1 + 1)])
        samples.sort(key=sum); color = samples[len(samples) // 2]
    im.paste(color, box)

PLATES = {
  "dashboard": ("06_store_dashboard", 62, [
    # status row
    ("ring", (92, 78, 292, 122)), ("ring", (334, 85, 522, 117)), ("ring", (584, 84, 660, 117)), ("ring", (730, 84, 966, 117)),
    ("ring", (1032, 84, 1232, 117)), ("ring", (1298, 84, 1414, 117)), ("ring", (1486, 84, 1656, 117)),
    # menu panel
    ("ring", (66, 160, 236, 197)), ("ring", (238, 158, 324, 198)),
    ("ring", (100, 220, 324, 292)), ("ring", (100, 300, 324, 373)), ("ring", (100, 381, 324, 459)), ("ring", (100, 469, 324, 549)),
    ("ring", (100, 563, 324, 633)), ("ring", (100, 645, 324, 736)), ("ring", (36, 758, 302, 810)),
    # stock / staff / status panels
    ("ring", (412, 616, 560, 650)), ("ring", (622, 615, 738, 650)), ("ring", (418, 657, 738, 824)),
    ("ring", (812, 615, 1010, 650)), ("ring", (822, 657, 1068, 808)),
    ("ring", (1146, 615, 1246, 650)), ("ring", (1140, 660, 1322, 804)),
    # right column
    ("ring", (1404, 158, 1652, 194)), ("ring", (1358, 204, 1656, 386)),
    ("ring", (1404, 412, 1540, 447)), ("ring", (1362, 452, 1652, 650)),
    ("ring", (1406, 688, 1652, 822)),
    # bottom buttons
    ("ring", (0, 842, 1672, 941)),
  ]),
}

PLATES["report"] = ("07_daily_report", 54, [
    ("ring", (192, 74, 505, 152)), ("ring", (606, 88, 1082, 154)),
    ("ring", (146, 188, 328, 224)), ("ring", (356, 188, 664, 224)), ("ring", (746, 188, 862, 224)), ("ring", (926, 188, 1104, 224)),
    ("ring", (140, 260, 308, 300)), ("ring", (100, 318, 532, 364)), ("ring", (146, 384, 532, 597)), ("ring", (146, 620, 538, 674)),
    ("ring", (92, 711, 208, 781)), ("ring", (232, 711, 384, 781)), ("ring", (406, 711, 534, 781)),
    ("ring", (634, 258, 792, 300)), ("ring", (613, 376, 659, 418)), ("ring", (693, 356, 818, 447)), ("ring", (864, 312, 1132, 482)),
    ("ring", (634, 520, 838, 560)), ("ring", (588, 564, 1136, 806)),
    ("ring", (1226, 193, 1502, 230)), ("ring", (1318, 238, 1628, 502)),
    ("ring", (1226, 533, 1418, 570)), ("ring", (1272, 584, 1628, 776)),
    ("ring", (0, 850, 1672, 941)),
])

def _inventory_ops():
    ops = [("ring", (106, 68, 474, 127)), ("ring", (510, 68, 1000, 127)), ("ring", (32, 168, 184, 202))]
    for c in (242, 303, 362, 418, 475, 532, 588, 643, 697, 752):
        ops.append(("ring", (80, c - 18, 226, c + 18)))
    ops += [("ring", (348, 158, 474, 196)), ("ring", (558, 158, 692, 196)), ("ring", (773, 158, 898, 196)), ("ring", (993, 158, 1104, 196)),
            ("ring", (262, 212, 1128, 249))]
    for cx in (258, 483, 700, 917):
        for cy, low in ((265, 352), (478, 553), (672, 735)):
            ops.append(("ring", (cx + 8, cy + 5, cx + 74, cy + 27)))
            ops.append(("flat", (cx + 10, low, cx + 206, low + (110 if cy == 265 else 100)), (252, 242, 222)))
    ops += [("ring", (1212, 148, 1330, 182)), ("ring", (1166, 192, 1448, 247)), ("ring", (1502, 154, 1646, 249)),
            ("ring", (1218, 273, 1374, 307)), ("ring", (1254, 318, 1452, 467)), ("ring", (1454, 318, 1648, 467)),
            ("ring", (1220, 493, 1344, 530)), ("ring", (1476, 490, 1650, 530)), ("ring", (1204, 536, 1654, 716)),
            ("ring", (1183, 728, 1648, 772)), ("ring", (1222, 776, 1604, 807)), ("ring", (1183, 816, 1634, 896)),
            ("ring", (228, 848, 400, 880)), ("ring", (212, 880, 704, 932)), ("ring", (726, 858, 934, 928)), ("ring", (938, 858, 1144, 928)),
            ]  # bottom-left character stays (mockup character, user instruction 2026-11-29)
    return ops

PLATES["inventory"] = ("08_inventory", 54, _inventory_ops())

def _staff_ops():
    ops = [("ring", (116, 70, 424, 130)), ("ring", (462, 86, 900, 120)),
           ("ring", (93, 166, 236, 202)), ("ring", (343, 166, 462, 202)), ("ring", (563, 166, 676, 202)), ("ring", (780, 166, 838, 202)),
           ("ring", (26, 231, 232, 270)), ("ring", (264, 234, 398, 267))]
    for top, bot in ((287, 353), (360, 425), (430, 492), (498, 562), (568, 632), (636, 700), (703, 765), (770, 830)):
        ops.append(("ring", (108, top + 3, 396, bot - 3)))
    ops += [("ring", (620, 230, 892, 272)), ("ring", (622, 276, 822, 314)), ("ring", (628, 328, 888, 402)),
            ("ring", (420, 462, 628, 556)), ("ring", (648, 460, 892, 552)),
            ("ring", (430, 578, 620, 607)), ("ring", (462, 613, 748, 802)), ("ring", (776, 578, 826, 607)), ("ring", (764, 616, 892, 728)),
            ("ring", (983, 183, 1294, 224)), ("ring", (1386, 189, 1646, 219)),
            ("ring", (946, 236, 1066, 272)), ("ring", (1150, 238, 1404, 270)), ("ring", (1512, 236, 1632, 272)),
            ("ring", (976, 283, 1652, 313)), ("ring", (976, 318, 1652, 599)),
            ("ring", (928, 614, 1652, 652)), ("ring", (932, 686, 1220, 714)), ("ring", (940, 724, 1390, 806)), ("ring", (1414, 698, 1646, 802)),
            ("ring", (0, 850, 1672, 941))]
    return ops

PLATES["staff"] = ("09_staff_management", 54, _staff_ops())

PLATES["research"] = ("10_research_events", 54, [
    ("ring", (116, 68, 404, 132)), ("ring", (430, 86, 1174, 120)),
    ("ring", (72, 178, 198, 218)), ("ring", (72, 256, 180, 294)), ("ring", (72, 331, 198, 370)),
    ("ring", (233, 163, 452, 204)), ("ring", (528, 170, 590, 200)), ("ring", (618, 170, 666, 200)), ("ring", (696, 170, 756, 200)), ("ring", (790, 170, 834, 200)), ("ring", (872, 170, 920, 200)),
    ("ring", (250, 283, 302, 314)), ("ring", (250, 418, 302, 450)), ("ring", (250, 553, 302, 587)), ("ring", (250, 696, 302, 727)),
    ("ring", (460, 250, 570, 307)), ("ring", (733, 250, 842, 307)), ("ring", (390, 386, 497, 442)), ("ring", (600, 386, 727, 458)), ("ring", (806, 386, 927, 442)),
    ("ring", (400, 516, 512, 600)), ("ring", (596, 516, 722, 600)), ("ring", (810, 516, 932, 600)),
    ("ring", (390, 656, 517, 684)), ("ring", (343, 715, 517, 757)), ("ring", (590, 656, 727, 684)), ("ring", (543, 715, 727, 757)), ("ring", (803, 656, 932, 684)), ("ring", (763, 715, 907, 757)),
    ("ring", (352, 793, 608, 902)), ("ring", (628, 790, 932, 904)),
    ("ring", (1028, 163, 1258, 197)), ("ring", (983, 213, 1402, 247)), ("ring", (983, 260, 1407, 307)), ("ring", (1423, 178, 1502, 207)), ("ring", (1453, 208, 1647, 302)),
    ("ring", (1026, 341, 1212, 377)),
    ("ring", (1126, 393, 1422, 427)), ("ring", (1128, 430, 1422, 477)), ("ring", (1153, 486, 1422, 512)), ("ring", (1438, 390, 1542, 414)), ("ring", (1460, 418, 1647, 507)),
    ("ring", (1126, 543, 1422, 577)), ("ring", (1128, 580, 1422, 627)), ("ring", (1153, 636, 1422, 662)), ("ring", (1438, 540, 1542, 564)), ("ring", (1460, 568, 1647, 657)),
    ("ring", (1028, 706, 1132, 742)), ("ring", (1028, 763, 1197, 847)), ("ring", (1256, 763, 1422, 847)), ("ring", (1478, 763, 1652, 847)),
])

def _map_ops():
    ops = [("ring", (102, 70, 368, 124)), ("ring", (390, 68, 708, 120)), ("ring", (58, 143, 168, 180)), ("ring", (383, 148, 614, 192))]
    for c in (227, 296, 364, 432, 501, 570, 639, 708, 776):
        ops.append(("ring", (92, c - 28, 266, c + 28)))
    # pill labels on the map: (text box inside the pill)
    for b in ((416, 240, 506, 268), (886, 214, 1018, 244), (373, 382, 482, 411), (660, 389, 803, 421), (1040, 402, 1158, 433),
              (900, 552, 990, 581), (676, 631, 761, 659), (1043, 644, 1133, 674), (640, 741, 798, 771)):
        ops.append(("ring", b))
    ops += [("ring", (1246, 80, 1454, 117)), ("ring", (1210, 136, 1380, 161)), ("ring", (1206, 168, 1444, 207)),
            ("ring", (1246, 308, 1372, 502)), ("ring", (1388, 308, 1648, 502)),
            ("ring", (1246, 518, 1482, 552)), ("ring", (1207, 604, 1290, 654)), ("ring", (1297, 604, 1380, 654)), ("ring", (1387, 604, 1470, 654)), ("ring", (1477, 604, 1560, 654)), ("ring", (1567, 604, 1650, 654)),
            ("ring", (1246, 673, 1460, 702)), ("ring", (1214, 706, 1650, 822)),
            ("ring", (338, 708, 482, 826)),
            ("ring", (358, 858, 597, 924)), ("ring", (614, 858, 872, 924)), ("ring", (890, 858, 1160, 924)), ("ring", (1192, 846, 1652, 932))]
    return ops

PLATES["map"] = ("04_city_map", 54, _map_ops())

def _product_ops():
    ops = [("ring", (462, 33, 640, 84)), ("ring", (688, 33, 938, 88)), ("ring", (1222, 54, 1368, 87)), ("ring", (1432, 54, 1532, 87)),
           ("ring", (452, 120, 545, 160)), ("ring", (676, 120, 785, 160)), ("ring", (902, 120, 1020, 160)), ("ring", (1162, 120, 1250, 160)),
           ("ring", (203, 138, 348, 228)), ("ring", (243, 276, 358, 324))]
    for c in (357, 409, 457, 505, 553, 601, 649, 697, 745, 791):
        ops.append(("ring", (244, c - 17, 364, c + 17)))
    ops += [("ring", (432, 198, 604, 227)), ("blur", (383, 222, 706, 306), 14), ("ring", (508, 596, 672, 622)),
            ("ring", (952, 198, 1153, 232)), ("ring", (873, 248, 1003, 294)), ("ring", (1143, 248, 1218, 294)),
            ("ring", (833, 323, 943, 352)), ("ring", (833, 456, 943, 484)), ("ring", (833, 583, 902, 612)),
            ("ring", (843, 393, 952, 434)), ("ring", (843, 513, 962, 557)), ("ring", (843, 648, 947, 674)),
            ("ring", (1033, 313, 1127, 340))]
    for c in (368, 422, 482, 540, 598, 652):
        ops.append(("ring", (1056, c - 20, 1124, c + 20)))
        ops.append(("ring", (1150 if c >= 540 else 1188, c - 20, 1246, c + 21)))
    ops += [("ring", (1438, 183, 1558, 217)), ("ring", (1352, 238, 1462, 442)), ("ring", (1478, 238, 1642, 442)),
            ("ring", (1438, 473, 1582, 503))]
    for c in (555, 630, 705):
        ops.append(("ring", (1398, c - 26, 1652, c + 26)))
    ops += [("ring", (206, 826, 504, 894)), ("ring", (521, 826, 829, 894)), ("ring", (854, 824, 1159, 894)), ("ring", (1181, 824, 1519, 894)),
            ("ring", (26, 903, 664, 932)), ("ring", (1336, 903, 1652, 932))]
    return ops

PLATES["product"] = ("02_product_development", 0, _product_ops())

def _operation_ops():
    ops = [("ring", (248, 14, 422, 46)), ("ring", (482, 17, 512, 43)), ("ring", (518, 14, 600, 46)), ("ring", (658, 8, 788, 50)), ("ring", (834, 8, 958, 50)),
           ("ring", (1012, 8, 1138, 50)), ("ring", (1160, 8, 1408, 52)), ("ring", (116, 102, 252, 162)),
           ("ring", (1383, 101, 1504, 137)), ("ring", (1593, 101, 1652, 135))]
    for top in (150, 215, 282, 350):
        ops += [("ring", (1398, top + 2, 1562, top + 27)), ("ring", (1588, top + 8, 1660, top + 34)), ("ring", (1488, top + 35, 1657, top + 51))]
    ops += [("ring", (1383, 438, 1484, 472)), ("ring", (1488, 438, 1528, 472)), ("ring", (1383, 486, 1592, 514)),
            ("ring", (1404, 520, 1657, 552)), ("ring", (1404, 555, 1657, 587)), ("ring", (1383, 598, 1644, 647)), ("ring", (1383, 660, 1648, 710)),
            ("ring", (303, 650, 508, 680)), ("ring", (298, 688, 648, 810))]
    for x0, x1 in ((150, 268), (378, 508), (603, 715), (828, 938), (1058, 1163), (1288, 1391), (1513, 1618)):
        ops.append(("ring", (x0, 850, x1, 912)))
    return ops

PLATES["operation"] = ("03_store_operation", 0, _operation_ops())

# UI01: the mockup illustration as-is (character, burger, logo, mascot); only buttons and footer text are painted out.
PLATES["title"] = ("00_title", 0, [
    ("ring", (1124, 396, 1590, 506)), ("ring", (1154, 512, 1562, 598)), ("ring", (1154, 598, 1562, 684)), ("ring", (1154, 684, 1562, 772)),
    ("ring", (26, 892, 850, 930)), ("ring", (1226, 890, 1640, 932)),
])

# EVT01 イベント年間カレンダー (11): frame, header labels, left menu, ribbons, mascot and buttons stay;
# values, calendar cells, the featured fair (art + menu) and upcoming cards are drawn from data/events.json.
PLATES["events"] = ("events/11_event_festival_calendar", 0, [
    ("flat", (296, 16, 680, 80), (112, 68, 40)),
    ("flat", (704, 38, 910, 78), (86, 55, 35)), ("flat", (984, 34, 1136, 74), (90, 59, 38)), ("flat", (1212, 34, 1384, 80), (100, 62, 34)), ("ring", (1482, 8, 1518, 40)),
    ("ring", (856, 246, 890, 262)), ("flat", (236, 380, 516, 421), (251, 244, 236)),
    ("flat", (250, 262, 1648, 370), (247, 240, 232)),
    ("flat", (240, 421, 1246, 836), (251, 244, 236)), ("flat", (512, 392, 1244, 421), (251, 244, 236)),
    ("flat", (1272, 438, 1648, 552), (254, 253, 250)), ("flat", (1272, 568, 1648, 682), (254, 253, 250)), ("flat", (1272, 698, 1648, 812), (254, 253, 250)),
])

# EVT03 イベント結果レポート (13): character, frame, ribbons, labels and buttons stay; fair name/art, values,
# chart, ranking and the TOP3 cards are drawn from the finished fair (sim.state.events.history).
PLATES["event_result"] = ("events/13_event_result_report", 0, [
    ("flat", (334, 12, 538, 56), (250, 238, 240)), ("flat", (550, 14, 784, 53), (252, 246, 239)),
    ("flat", (960, 16, 1144, 52), (61, 54, 50)), ("flat", (1300, 16, 1440, 52), (61, 54, 50)), ("flat", (1580, 16, 1658, 52), (61, 54, 50)),
    ("ring", (284, 196, 512, 232)), ("flat", (366, 187, 978, 296), (252, 236, 228)), ("ring", (808, 158, 866, 188)),
    ("flat", (1082, 198, 1430, 228), (253, 247, 240)), ("flat", (996, 232, 1458, 292), (253, 247, 240)),
    ("flat", (466, 350, 814, 412), (253, 243, 236)), ("flat", (598, 426, 862, 566), (253, 243, 236)),
    ("flat", (884, 372, 1242, 572), (250, 244, 236)), ("flat", (1136, 338, 1246, 372), (250, 244, 236)),
    ("flat", (1284, 364, 1650, 512), (255, 251, 244)), ("ring", (1330, 528, 1616, 570)),
    ("flat", (329, 630, 773, 813), (252, 246, 236)), ("flat", (789, 630, 1177, 813), (252, 246, 236)), ("flat", (1194, 630, 1596, 813), (252, 246, 236)),
    ("flat", (24, 668, 296, 834), (255, 255, 255)), ("flat", (62, 646, 248, 668), (255, 255, 255)),
])

# EVT02 イベント発生告知 (12): only the modal panel (+ banner) is used, over the dimmed current screen.
# The character, frame, banner, labels and buttons stay; fair title, hero art, values and missions are drawn in HTML.
def build_reward_icons():
    # reward icons cut from the mockups (EVT02 reward pills, coin stack, header star): the background is removed by a
    # flood fill from the crop border over pixels close to the border colour (the icons have dark outlines).
    from collections import deque
    srcs = {"recipe": ("12_event_announcement_modal", (932, 598, 992, 647)), "decoration": ("12_event_announcement_modal", (922, 652, 992, 701)),
            "bonus": ("12_event_announcement_modal", (920, 708, 994, 758)), "cash": ("12_event_announcement_modal", (1136, 300, 1204, 362)),
            "reputation": ("12_event_announcement_modal", (1200, 8, 1238, 44))}
    for name, (mock, box) in srcs.items():
        im = Image.open(os.path.join(ROOT, "assets", "mockups", "events", mock + ".png")).convert("RGBA").crop(box)
        w, h = im.size; px = im.load(); seen = [[False] * h for _ in range(w)]; q = deque()
        for x in range(w):
            q.append((x, 0)); q.append((x, h - 1))
        for y in range(h):
            q.append((0, y)); q.append((w - 1, y))
        bg = [px[x, y] for x, y in q]
        def near(c): return min(sum(abs(c[i] - b[i]) for i in range(3)) for b in bg[::7]) < 60
        while q:
            x, y = q.popleft()
            if x < 0 or y < 0 or x >= w or y >= h or seen[x][y]: continue
            seen[x][y] = True
            if not near(px[x, y]): continue
            px[x, y] = (0, 0, 0, 0)
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        a = im.getchannel("A").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6)); im.putalpha(a)
        im.save(os.path.join(OUT, "rw_" + name + ".png"), optimize=True)
    print("reward icons")

def build_banners():
    # EVT02/EVT03 banners cut from mockups 12 / 13 (no text painted out): shown beside a fair's own detail screen
    # while its per-fair announce / result image is not delivered. 12: the red pill (rounded mask); 13: the ribbon
    # with laurels, keyed out of the sky by warmth (sky/water are bluish, ribbon and laurels are warm).
    from PIL import ImageDraw
    im = Image.open(os.path.join(ROOT, "assets", "mockups", "events", "12_event_announcement_modal.png")).convert("RGBA").crop((468, 52, 1198, 134))
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), 38, fill=255); im.putalpha(m)
    im.save(os.path.join(OUT, "banner_announce.png"), optimize=True)
    im = Image.open(os.path.join(ROOT, "assets", "mockups", "events", "13_event_result_report.png")).convert("RGBA").crop((470, 64, 1210, 170))
    from collections import deque
    px = im.load(); w, h = im.size; seen = set(); q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:  # flood from the border over bluish sky/water only, so white letter outlines inside the ribbon stay
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or (x, y) in seen: continue
        seen.add((x, y)); r, g, bb, _ = px[x, y]
        if bb <= r - 28: continue
        px[x, y] = (r, g, bb, 0); q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    a = im.getchannel("A").filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(.7)); im.putalpha(a)
    im.save(os.path.join(OUT, "banner_result.png"), optimize=True)
    print("banners")

def build_announce():
    from PIL import ImageDraw
    im = Image.open(os.path.join(ROOT, "assets", "mockups", "events", "12_event_announcement_modal.png")).convert("RGB")
    def feather_blur(b, r, f=28):
        from PIL import ImageDraw as D
        soft = im.filter(ImageFilter.GaussianBlur(r))
        m = Image.new("L", im.size, 0); D.Draw(m).rounded_rectangle(b, 40, fill=255)
        im.paste(soft, (0, 0), m.filter(ImageFilter.GaussianBlur(f)))
    # title + hero area (L-shape that keeps the character): filled from the surrounding scene by normalized blur
    # (blur(image outside) / blur(mask outside)), so no letter shapes of the mockup's own fair stay behind every
    # fair's title; a plain blur kept the 24_ fair name readable. Pasted with a short feather.
    def inpaint(boxes, k=8, iters=400):
        # membrane fill: on a 1/k image, hole pixels repeatedly take the mean of their 4 neighbours (outside pixels fixed)
        import numpy as np
        from PIL import ImageDraw as D
        hole = Image.new("L", im.size, 0); d = D.Draw(hole)
        for b in boxes: d.rounded_rectangle(b, 30, fill=255)
        sw, sh = im.size[0] // k, im.size[1] // k
        a = np.asarray(im.resize((sw, sh), Image.BOX), dtype=np.float32)
        hm = np.asarray(hole.resize((sw, sh), Image.BOX), dtype=np.float32) > 8
        a[hm] = a[~hm].mean(0)
        for _ in range(iters):
            p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
            avg = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
            a[hm] = avg[hm]
        fill = Image.fromarray(np.clip(a, 0, 255).astype("uint8")).resize(im.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(k))
        # the membrane mean of a busy scene is muddy: lift it toward the panel's warm cream so the title and art read on it
        fill = Image.blend(fill, Image.new("RGB", im.size, (253, 240, 222)), .62)
        im.paste(fill, (0, 0), hole.filter(ImageFilter.GaussianBlur(8)))
    inpaint([(400, 126, 1108, 320), (460, 296, 1108, 612)])
    for b, c in (((84, 282, 244, 454), (255, 255, 255)), ((1166, 192, 1526, 236), (253, 248, 240)), ((1206, 318, 1338, 370), (253, 245, 217)),
                 ((1424, 320, 1548, 364), (250, 245, 222)), ((1128, 424, 1572, 556), (253, 252, 245)),
                 ((546, 602, 842, 646), (248, 247, 246)), ((546, 654, 842, 698), (248, 247, 246)), ((546, 706, 842, 758), (250, 250, 247)),
                 ((1222, 634, 1550, 742), (251, 238, 222))):
        flat_fill(im, b, c)
    # reward pills: three separate rounded pills (the first with the gold "special" rim); only the inside
    # (icon, sparkles, text) is painted, the rims stay. Icons per reward type are drawn in HTML.
    for b, c in (((920, 600, 1178, 643), (254, 234, 215)), ((919, 655, 1178, 697), (253, 240, 212)), ((919, 707, 1178, 756), (254, 249, 235))):
        im.paste(c, b)
    build_reward_icons()
    x0, y0, x1, y1 = 70, 48, 1606, 892
    out = im.crop((x0, y0, x1, y1)).convert("RGBA")
    mask = Image.new("L", out.size, 0); d = ImageDraw.Draw(mask)
    d.rounded_rectangle((78 - x0, 92 - y0, 1598 - x0, 886 - y0), 24, fill=255)
    d.rounded_rectangle((468 - x0, 52 - y0, 1198 - x0, 134 - y0), 36, fill=255)
    out.putalpha(mask)
    out.save(os.path.join(OUT, "plate_event_announce.png"), optimize=True)
    print("plate event_announce")

# UI07 試食結果 (05): the mockup illustration as-is (character, burger, banner, laurels, frame, footer);
# rank letters and stars are painted out (drawn per result). Panel, bubble and buttons are covered by HTML.
def _tasting_ops():
    return [("ffill", (636, 212, 1044, 388), (255, 236, 170)), ("ring", (740, 392, 940, 420))]
PLATES["tasting"] = ("05_taste_result", 0, _tasting_ops())

# EVT04–09 イベント詳細 (14–19): boxes come from prototype/js/event_slots.js, shared with the overlay code.
def evt_slots():
    import json, re
    t = io.open(os.path.join(ROOT, "prototype", "js", "event_slots.js"), encoding="utf-8").read()
    t = re.sub(r"/\*.*?\*/", "", t, flags=re.S)
    return json.loads(t[t.index("{"):t.rindex("}") + 1])

def build_evt(fid):
    spec = evt_slots()[fid]
    im = Image.open(os.path.join(ROOT, "assets", "mockups", spec["src"] + ".png")).convert("RGB")
    for sl in spec["slots"]:
        if sl.get("keep"): continue
        box = tuple(sl["box"])
        if sl.get("fill") == "ring": ring_fill(im, box)
        elif sl.get("fill") == "copy":  # same-size strip from a clean spot of the mockup
            fx, fy = sl["from"]; im.paste(im.crop((fx, fy, fx + box[2] - box[0], fy + box[3] - box[1])), box[:2])
        else: flat_fill(im, box, tuple(sl["color"]) if sl.get("color") else None)
    im.save(os.path.join(OUT, "plate_evt_" + fid + ".jpg"), quality=90)
    print("plate evt", fid)

def build(view):
    src, top, ops = PLATES[view]
    im = Image.open(os.path.join(ROOT, "assets", "mockups", src + ".png")).convert("RGB")
    for op in ops:
        if op[0] == "ring": ring_fill(im, op[1])
        elif op[0] == "h": h_fill(im, op[1])
        elif op[0] == "blur": blur_box(im, op[1], op[2] if len(op) > 2 else 9)
        elif op[0] == "patch": patch(im, op[1], op[2], op[3])
        elif op[0] == "flat": flat_fill(im, op[1], op[2] if len(op) > 2 else None)
        elif op[0] == "feather":
            from PIL import ImageDraw as D
            soft = im.filter(ImageFilter.GaussianBlur(op[2])); m = Image.new("L", im.size, 0)
            D.Draw(m).rounded_rectangle(op[1], 50, fill=255); im.paste(soft, (0, 0), m.filter(ImageFilter.GaussianBlur(22)))
        elif op[0] == "ffill":  # soft-edged colour fill (glow areas)
            from PIL import ImageDraw as D
            m = Image.new("L", im.size, 0); D.Draw(m).rounded_rectangle(op[1], 60, fill=255)
            im.paste(Image.new("RGB", im.size, op[2]), (0, 0), m.filter(ImageFilter.GaussianBlur(18)))
    im.crop((0, top, im.size[0], im.size[1])).save(os.path.join(OUT, "plate_" + view + ".jpg"), quality=88)
    print("plate", view)

if __name__ == "__main__":
    for v in (sys.argv[1:] or list(PLATES) + ["event_announce"] + ["evt:" + k for k in evt_slots()]):
        if v == "banners": build_banners()
        elif v == "event_announce": build_announce()
        elif v.startswith("evt:"): build_evt(v[4:])
        else: build(v)
