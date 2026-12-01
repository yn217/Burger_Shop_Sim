/* UI11 設備・改装 (ui_and_screen_flow.md: 設備能力と価格、空き枠、購入、配置、必要設備警告) — 11_equipment_renovation.png.
 * The mockup is the plate (placeholder/plate_equipment.jpg: frames, title, tiles, panel headers, back button); values,
 * the list / layout toggle and every panel body are HTML on top. The mockup's rendered room is covered: the floor plan is
 * drawn from the sim (12×8, wider after 店舗拡張) with the delivered tile / equipment art, so bought, moved and sold units
 * are never doubled by baked ones (Codex 2026-12-01 19:50). Numbers come from data/city_and_operations.json and the sim. */
(function () {
  "use strict";
  var $ = App.$, esc = App.esc, box = App.box, fmtYen = App.fmtYen, G = App.game, M = window.BURGER_MASTER;
  function sim() { return G.sim; }
  var USE_JA = {
    register: "注文受付・会計", grill: "パティ・肉の加熱", fryer: "ポテト・カツ等の揚げ物", toaster: "バンズのトースト", worktop: "組み立て",
    fridge: "冷蔵食材の保管", freezer: "冷凍食材の保管", drink_machine: "ドリンク", blender: "シェイク・スムージー", soup_warmer: "スープの保温",
    oven: "パイ・焼き菓子", packaging: "包装・受け渡し", seats: "店内飲食の席"
  };
  // tile footprints from map_and_store_layout.md §3 (others 1×1)
  var SIZE = { grill: "2×1", fryer: "2×1", worktop: "2×1", seats: "2×2" };
  var EQ = { sel: "grill", view: "list", pick: null };

  /* ---------- 配置図: the small store's 12×8 tile layout (wider after 店舗拡張: S.layoutW columns) (map_and_store_layout.md §3) ----------
     2:1 isometric, tile(x,y) → screen((x−y)·W/2, (x+y)·H/2) with W:H = 2:1, scaled to the panel. Zones: kitchen y=0–2,
     staff aisle y=3, customer area y=4–7; entrance (0,4), register (4,4), pick-up (5,4). Units sit where the sim's layout
     says (S.layoutItems(), rules in sim.js layoutProblem). While planning, pick a unit and click a tile to move it there,
     turn it, or sell it. Bought units go to the first free spot. */
  var EQ_COLOR = { grill: "#6d6a68", fryer: "#8d8a86", toaster: "#b9a58a", worktop: "#c9c2b6", drink_machine: "#4f7fb0", fridge: "#d9e3ea", freezer: "#bcd3e6",
    packaging: "#d8b27a", register: "#c4301f", seats: "#a8743f", blender: "#e58fb0", soup_warmer: "#c9883a", oven: "#7a4a2a" };
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }); return "rgb(" + c.join(",") + ")"; }
  function expandInfo(S) {
    var nx = S.nextExpansion();
    return '<div class="mg-kv"><span>店の広さ</span><b>' + S.layoutW() + "×8タイル" + (S.rentAdd() ? "（賃料 +" + fmtYen(S.rentAdd()) + "/月）" : "") + "</b></div>" +
      (nx ? '<p class="mg-note" style="position:static;margin-top:6px">置き場所が足りないときは店を ' + nx.w + "列に広げられます（" + fmtYen(nx.cost_yen) + "・賃料 +" + fmtYen(nx.rent_add_yen_month) + "/月）。</p>" : '<p class="mg-note" style="position:static;margin-top:6px">これ以上は広げられません。</p>');
  }
  function expandButton(S) {
    var nx = S.nextExpansion(); if (!nx) return "";
    var why = S.canExpand();
    return '<div class="mg-acts"><button class="btn-red" data-eqact="expand"' + (why ? ' disabled title="' + esc(why) + '"' : "") + ">店舗を拡張（" + fmtYen(nx.cost_yen) + "）</button></div>";
  }
  function storeArtMissing() { // tiles / equipment / architecture still drawn as shapes
    var SA = M.storeArt || { tiles: {}, equipment: {}, architecture: {}, decor: {} }, out = [];
    ["kitchen", "aisle", "dining"].forEach(function (z) { if (!SA.tiles[z]) out.push("床（" + z + "）"); });
    M.city.equipment.forEach(function (e) { if (!SA.equipment[e.id]) out.push((App.JA_EQ || {})[e.id] || e.id); });
    ["wall_walnut_segment", "wall_forest_panel", "wall_corner_cap", "kitchen_dining_partition_segment"].forEach(function (id) { if (!SA.architecture || !SA.architecture[id]) out.push("内装（" + id + "）"); });
    ["wall_sconce", "entry_door", "entry_planter", "entry_mat"].forEach(function (id) { if (!SA.decor || !SA.decor[id]) out.push("内装（" + id + "）"); });
    return out;
  }
  function layoutSvg() {
    var GW = sim().layoutW(), W = 96, H = 48, ox = 8 * W / 2 + 40, oy = 90, JA = App.JA_EQ || {};
    function P(x, y) { return [ox + (x - y) * W / 2, oy + (x + y) * H / 2]; }
    function poly(pts, fill, extra) { return '<polygon points="' + pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ") + '" fill="' + fill + '"' + (extra || "") + "/>"; }
    function txt(pt, t, col) { return '<text x="' + pt[0].toFixed(1) + '" y="' + (pt[1] + 5).toFixed(1) + '" text-anchor="middle" font-size="15" font-weight="900" fill="' + col + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + esc(t) + "</text>"; }
    var g = "", wallH = 70, SA = M.storeArt || { tiles: {}, equipment: {}, architecture: {}, decor: {} };
    var arch = SA.architecture || {}, decor = SA.decor || {};
    function anchoredImage(a, p, flip) {
      if (!a) return "";
      var sc = a.scale || W / 128, ox = a.ox || 0, oy = a.oy || 0, w = a.w * sc, h = a.h * sc;
      if (flip) return '<g transform="translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ') scale(-1,1)"><image href="' + a.path + '" x="' + (-ox * sc).toFixed(1) + '" y="' + (-oy * sc).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" pointer-events="none"/></g>';
      return '<image href="' + a.path + '" x="' + (p[0] - ox * sc).toFixed(1) + '" y="' + (p[1] - oy * sc).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" pointer-events="none"/>';
    }
    var walnut = arch.wall_walnut_segment, forest = arch.wall_forest_panel;
    if (walnut) {
      for (var wx = 0; wx < GW; wx++) g += anchoredImage(walnut, P(wx, 0), false);
      for (var wy = 0; wy < 8; wy++) g += anchoredImage(walnut, P(0, wy), true);
      if (forest) [3, 8].forEach(function (x) { if (x < GW) g += anchoredImage(forest, P(x, 0), false); });
      if (arch.wall_corner_cap) g += anchoredImage(arch.wall_corner_cap, P(0, 0), false);
      var lamp = decor.wall_sconce;
      if (lamp) [1, 6, 10].forEach(function (x) {
        var p = P(x + 0.5, 0);
        g += anchoredImage(lamp, [p[0], p[1] - 10], false);
      });
    } else {
      var up = function (q, h) { return [q[0], q[1] - h]; }, wb = 26;
      g += poly([P(0, 0), P(GW, 0), up(P(GW, 0), wallH), up(P(0, 0), wallH)], "#3e5a3c", ' stroke="#2a3d28"');
      g += poly([P(0, 0), P(GW, 0), up(P(GW, 0), wb), up(P(0, 0), wb)], "#7a4a26", ' stroke="#4e2c14"');
      for (var lx = 1; lx < GW; lx += 2) { var lp = up(P(lx, 0), wallH - 14); g += '<circle cx="' + lp[0].toFixed(1) + '" cy="' + lp[1].toFixed(1) + '" r="4" fill="#ffd98a"/><circle cx="' + lp[0].toFixed(1) + '" cy="' + lp[1].toFixed(1) + '" r="11" fill="rgba(255,214,130,.25)"/>'; }
      g += poly([P(0, 0), P(0, 8), up(P(0, 8), wallH), up(P(0, 0), wallH)], "#8a5530", ' stroke="#4e2c14"');
      for (var sy = 0.25; sy < 8; sy += 0.25) { var s0 = P(0, sy), s1 = up(P(0, sy), wallH); g += '<line x1="' + s0[0].toFixed(1) + '" y1="' + s0[1].toFixed(1) + '" x2="' + s1[0].toFixed(1) + '" y2="' + s1[1].toFixed(1) + '" stroke="#6a3c1e" stroke-width="1"/>'; }
      g += '<polyline points="' + [up(P(0, 8), wallH), up(P(0, 0), wallH), up(P(GW, 0), wallH)].map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ") + '" fill="none" stroke="#4e2c14" stroke-width="7" stroke-linejoin="round"/>';
    }
    // Codex art (assets/asset_manifest.store.json) is 128×64 per tile; this panel draws tiles at W×H, so art scales by W/128.
    // Tiles are placed by tile_origin = P(x, y); equipment by foot_anchor = front floor vertex P(x+w, y+d).
    var k = W / 128;
    function img(a, px, py) { return '<image href="' + a.path + '" x="' + (px - a.ox * k).toFixed(1) + '" y="' + (py - a.oy * k).toFixed(1) + '" width="' + (a.w * k).toFixed(1) + '" height="' + (a.h * k).toFixed(1) + '"/>'; }
    for (var y = 0; y < 8; y++) for (var x = 0; x < GW; x++) {
      var zk = y <= 2 ? "kitchen" : y === 3 ? "aisle" : "dining", ta = SA.tiles[zk];
      if (ta) { var o = P(x, y); g += img(ta, o[0], o[1]); continue; }
      var zone = y <= 2 ? ((x + y) % 2 ? "#cfd3d6" : "#c2c7cb") : y === 3 ? "#e6dfd2" : ((x + y) % 2 ? "#d9a86c" : "#cf9c5f");
      g += poly([P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], zone, ' stroke="rgba(90,60,30,.25)" stroke-width="1"');
    }
    var partition = arch.kitchen_dining_partition_segment;
    if (partition) {
      var anchors = [9.5];
      for (var ax = 12; ax < GW; ax += 2.5) anchors.push(ax);
      if (anchors[anchors.length - 1] < GW) anchors.push(GW);
      anchors.forEach(function (x) { g += anchoredImage(partition, P(Math.min(x, GW), 4), false); });
    } else {
      var r0 = P(7, 4), r1 = P(GW, 4);
      g += '<line x1="' + r0[0].toFixed(1) + '" y1="' + (r0[1] - 22).toFixed(1) + '" x2="' + r1[0].toFixed(1) + '" y2="' + (r1[1] - 22).toFixed(1) + '" stroke="#c99a3a" stroke-width="4" stroke-linecap="round" pointer-events="none"/>';
      for (var rx = 7; rx <= GW; rx += 1) { var rp = P(rx, 4); g += '<line x1="' + rp[0].toFixed(1) + '" y1="' + rp[1].toFixed(1) + '" x2="' + rp[0].toFixed(1) + '" y2="' + (rp[1] - 22).toFixed(1) + '" stroke="#a87a2a" stroke-width="2.5" pointer-events="none"/>'; }
    }
    // Fixed entrance props are visual only. Keep them below tile hit targets and movable units.
    if (decor.entry_door) g += anchoredImage(decor.entry_door, P(0, 4), false);
    if (decor.entry_planter) g += anchoredImage(decor.entry_planter, P(0, 5.6), false);
    if (decor.entry_mat) g += anchoredImage(decor.entry_mat, P(1, 4), false);
    // while a unit is picked: tint the tiles it can move to (its footprint's back corner on that tile, current turn)
    var S = sim(), pick = EQ.pick && S.layoutItems().filter(function (q) { return q.uid === EQ.pick; })[0], planning = S.state.phase === "PLANNING";
    for (var ty = 0; ty < 8; ty++) for (var tx = 0; tx < GW; tx++) {
      var ok = pick && planning && !S.canPlace(pick.uid, tx, ty, pick.rot);
      g += poly([P(tx, ty), P(tx + 1, ty), P(tx + 1, ty + 1), P(tx, ty + 1)], ok ? "rgba(80,200,90,.38)" : "rgba(0,0,0,0)", ' data-tile="' + tx + "," + ty + '" style="cursor:' + (pick ? "pointer" : "default") + '"' + (ok ? ' stroke="#2f8f3a" stroke-width="1.5"' : ""));
    }
    var r0 = P(7, 4), r1 = P(GW, 4);
    g += '<line x1="' + r0[0].toFixed(1) + '" y1="' + (r0[1] - 22).toFixed(1) + '" x2="' + r1[0].toFixed(1) + '" y2="' + (r1[1] - 22).toFixed(1) + '" stroke="#c99a3a" stroke-width="4" stroke-linecap="round" pointer-events="none"/>';
    for (var rx = 7; rx <= GW; rx += 1) { var rp = P(rx, 4); g += '<line x1="' + rp[0].toFixed(1) + '" y1="' + rp[1].toFixed(1) + '" x2="' + rp[0].toFixed(1) + '" y2="' + (rp[1] - 22).toFixed(1) + '" stroke="#a87a2a" stroke-width="2.5" pointer-events="none"/>'; }
    function block(id, x, y, w, d, hgt, label, dashed) {
      var base = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], mid = P(x + w / 2, y + d / 2);
      if (dashed) return poly(base, "rgba(255,255,255,.35)", ' stroke="#c4301f" stroke-width="2.5" stroke-dasharray="8 6"') + txt(mid, label, "#c4301f");
      var ea = SA.equipment[id];
      if (ea && (ea.fp[0] !== w || ea.fp[1] !== d)) { // a larger unit in a 1×1 expansion slot (e.g. a 2×1 grill): shrunk to the
        // slot's projected width, centred on it, standing on its front vertex, so it does not cover the next slot
        var fit = (w + d) / (ea.fp[0] + ea.fp[1]), sw = ea.w * k * fit, sh = ea.h * k * fit, fb = P(x + w, y + d);
        return '<image href="' + ea.path + '" x="' + (mid[0] - sw / 2).toFixed(1) + '" y="' + (fb[1] - ea.fy * k * fit).toFixed(1) + '" width="' + sw.toFixed(1) + '" height="' + sh.toFixed(1) + '"/>' +
          txt([mid[0], fb[1] - ea.fy * k * fit + 8], label, "#1e140c");
      }
      if (ea) { // delivered art with the same footprint; label above its visible top
        var f = P(x + w, y + d);
        return img({ path: ea.path, w: ea.w, h: ea.h, ox: ea.fx, oy: ea.fy }, f[0], f[1]) + txt([mid[0], f[1] - ea.fy * k + (ea.h > 200 ? 84 : 8) * (ea.h > 200 ? k : 1)], label, "#1e140c"); // seats canvas has ~80px of empty top
      }
      var top = base.map(function (q) { return [q[0], q[1] - hgt]; }), c = EQ_COLOR[id] || "#9a8f80";
      return poly([base[3], base[2], top[2], top[3]], shade(c, .78), ' stroke="rgba(0,0,0,.35)"') +
        poly([base[1], base[2], top[2], top[1]], shade(c, .62), ' stroke="rgba(0,0,0,.35)"') +
        poly(top, shade(c, 1.08), ' stroke="rgba(0,0,0,.35)"') + txt([mid[0], mid[1] - hgt], label, "#1e140c");
    }
    var items = S.layoutItems().map(function (l) { var f = S.footprint(l.id, l.rot); return { uid: l.uid, id: l.id, x: l.x, y: l.y, w: f[0], d: f[1] }; });
    items.sort(function (a, b) { return (a.x + a.y + a.w + a.d) - (b.x + b.y + b.w + b.d); }); // back to front
    items.forEach(function (it) {
      var on = it.uid === EQ.pick;
      g += '<g data-uid="' + it.uid + '" style="cursor:pointer' + (on ? ";filter:drop-shadow(0 0 6px #ffd34a) drop-shadow(0 0 2px #c4301f)" : "") + '">' + block(it.id, it.x, it.y, it.w, it.d, it.id === "seats" ? 18 : it.id === "register" ? 34 : 30, (JA[it.id] || it.id).replace(/（.*/, "")) + "</g>";
    });
    g += txt(P(0.5, 4.5), "入口", "#2f6f2a") + txt(P(5.5, 4.5), "受取", "#3b2414") + txt(P(6, 3.5), "スタッフ通路", "#6b5a48");
    return '<svg class="eq-iso" viewBox="0 0 ' + Math.max(1060, Math.ceil(ox + GW * W / 2 + 40)) + ' 600" preserveAspectRatio="xMidYMin meet" aria-label="店内配置図">' + g + "</svg>";
  }

  function capacity(e) {
    if (e.storage_capacity_portions) return "保管 " + e.storage_capacity_portions + "食分";
    if (e.id === "seats") return e.slots + "席";
    return "同時 " + e.slots + "件" + (e.base_sec ? "・基本 " + e.base_sec + "秒" : "");
  }
  /* menu items that use this equipment, and menu items that cannot sell because something is missing */
  function usedBy(id) {
    var S = sim();
    return S.state.menu.filter(function (m) { return S.components(m.id).some(function (rid) { return S.requiredEquipment(rid).indexOf(id) >= 0; }); });
  }
  function blocked() {
    var S = sim();
    return S.state.menu.map(function (m) { return { m: m, miss: S.missingEquipment(m.id) }; }).filter(function (x) { return x.miss.length; });
  }
  function nameOf(id) { var r = sim().getRecipe(id) || sim().getSet(id); return r ? r.name_ja : id; }

  function build() {
    var S = sim(), st = S.state, JA = App.JA_EQ || {}, units = S.layoutItems().length, h = App.plate("equipment", 0);
    h += '<div class="mg-title abs" ' + box(24, 28, 424, 74) + ">設備・改装</div>";
    h += '<div class="mg-tile abs" ' + box(468, 30, 256, 72) + "><span>設置台数</span><b>" + units + " 台</b></div>";
    h += '<div class="mg-tile abs" ' + box(740, 30, 258, 72) + "><span>資金</span><b>¥" + Math.round(st.cash).toLocaleString("ja-JP") + "</b></div>";
    h += '<p class="mg-note abs eq-strip" style="left:1030px;top:40px;width:604px;height:56px;bottom:auto">購入・配置換え・売却は営業前だけ。買った設備は空いた場所に置かれ、配置図で設備を選んで緑のマスをクリックすると移動します。</p>';
    // table
    var tabs = '<span class="eq-tabs"><button data-eqview="list" class="' + (EQ.view === "list" ? "on" : "") + '">一覧</button><button data-eqview="layout" class="' + (EQ.view === "layout" ? "on" : "") + '">配置図</button></span>';
    if (EQ.view === "layout") {
      h += '<div class="mg-panel abs" ' + box(16, 125, 1106, 732) + '><div class="mg-hd">店内配置図（' + (S.state.expandStep ? "拡張 " : "") + S.layoutW() + "×8・" + units + "台）" + tabs + '</div><div class="eq-isowrap">' + layoutSvg() +
        '<p class="eq-legend"><i style="background:#c2c7cb"></i>厨房<i style="background:#e6dfd2"></i>スタッフ通路<i style="background:#cf9c5f"></i>客席エリア<i style="background:rgba(80,200,90,.6)"></i>選んだ設備を置けるマス' + (storeArtMissing().length ? '<span class="ph-tag static" title="正式な店舗タイル・設備画像が未納品のため、図形で仮表示しています：' + storeArtMissing().join("・") + '">仮画像（図形で表示）</span>' : "") + '</p></div></div>';
    } else {
    h += '<div class="mg-panel abs" ' + box(16, 125, 1106, 732) + '><div class="mg-hd">設備一覧（能力・価格・設置数）' + tabs + '</div><div class="eq-list">';
    h += '<div class="eq-row eq-head"><span class="n">設備</span><span class="u">用途</span><span class="c">能力</span><span class="z">大きさ</span><span class="p">価格</span><span class="k">設置</span><span class="b"></span></div>';
    M.city.equipment.forEach(function (e) {
      var n = st.equipment[e.id] || 0, why = S.canBuyEquipment(e.id), need = usedBy(e.id).length;
      h += '<div class="eq-row' + (EQ.sel === e.id ? " on" : "") + (n ? "" : " none") + '" data-eq="' + e.id + '"><span class="n">' + esc(JA[e.id] || e.id) + '</span><span class="u">' + esc(USE_JA[e.id] || "") + '</span><span class="c">' + capacity(e) + '</span><span class="z">' + (SIZE[e.id] || "1×1") + '</span><span class="p">' + fmtYen(e.price_yen) + '</span><span class="k">' + (n ? n + "台" : "なし") + (need ? '<small>使用 ' + need + '品</small>' : "") + '</span><span class="b"><button class="mg-mini" data-buy="' + e.id + '"' + (why ? ' disabled title="' + esc(why) + '"' : "") + ">購入</button></span></div>";
    });
    h += "</div></div>";
    }
    // detail + warnings (in the layout view a picked unit shows its move / turn / sell actions)
    var pk = EQ.view === "layout" && EQ.pick && S.layoutItems().filter(function (q) { return q.uid === EQ.pick; })[0];
    if (pk) EQ.sel = pk.id;
    var e = M.city.equipment.filter(function (x) { return x.id === EQ.sel; })[0], users = usedBy(EQ.sel), why = S.canBuyEquipment(EQ.sel);
    if (EQ.view === "layout") {
      var sw = pk ? S.canSellEquipment(pk.uid) : null, plan = st.phase === "PLANNING", fpk = pk ? S.footprint(pk.id, pk.rot) : null;
      h += '<div class="mg-panel abs" ' + box(1138, 125, 518, 357) + '><div class="mg-hd">' + (pk ? esc(JA[pk.id] || pk.id) + "（選択中）" : "配置換え") + '</div><div class="eq-in">' +
        (pk ? '<div class="mg-kv"><span>位置</span><b>(' + pk.x + ", " + pk.y + ")　" + fpk[0] + "×" + fpk[1] + (pk.rot ? "（回転）" : "") + "</b></div>" +
          '<div class="mg-kv"><span>能力</span><b>' + capacity(e) + "</b></div>" +
          '<p class="mg-note" style="position:static;margin-top:8px">' + (!plan ? "営業中は動かせません。閉店後の計画中に配置換えできます。" : pk.id === "register" ? "レジの位置は固定です。" : "緑のマスをクリックするとそこへ移動します。") + "</p>"
          : '<p class="mg-note" style="position:static">配置図の設備をクリックして選んでください。選ぶと置けるマスが緑になります。</p>' + expandInfo(S)) +
        "</div>" + (!pk ? expandButton(S) : "") + (pk ? '<div class="mg-acts"><button class="btn-cream" data-eqact="rot"' + (!plan || pk.id === "register" ? " disabled" : "") + '>回転</button><button class="btn-cream" data-eqact="sell"' + (sw ? ' disabled title="' + esc(sw) + '"' : "") + ">売却（" + fmtYen(Math.round(e.price_yen * S.LAYOUT.sell_refund)) + "）</button><button class=\"btn-cream\" data-eqact=\"none\">選択解除</button></div>" : "") + "</div>";
    } else {
    h += '<div class="mg-panel abs" ' + box(1138, 125, 518, 357) + '><div class="mg-hd">' + esc(JA[e.id] || e.id) + '</div><div class="eq-in">' +
      '<div class="mg-kv"><span>用途</span><b>' + esc(USE_JA[e.id] || "") + "</b></div>" +
      '<div class="mg-kv"><span>能力</span><b>' + capacity(e) + "</b></div>" +
      '<div class="mg-kv"><span>設置数</span><b>' + (st.equipment[e.id] || 0) + "台</b></div>" +
      '<div class="mg-kv"><span>使っている商品</span><b>' + (users.length ? esc(users.map(function (m) { return nameOf(m.id); }).slice(0, 3).join("・")) + (users.length > 3 ? " ほか" : "") : "なし") + "</b></div>" +
      '<p class="mg-note" style="position:static;margin-top:8px">' + (why ? "購入できません：" + esc(why) : "購入すると空いている場所に置かれ、その日から使えます。") + "</p></div>" +
      '<div class="mg-acts"><button class="btn-red" data-buy="' + e.id + '"' + (why ? " disabled" : "") + ">" + fmtYen(e.price_yen) + " で購入</button></div></div>";
    }
    var bl = blocked();
    h += '<div class="mg-panel abs" ' + box(1138, 500, 518, 357) + '><div class="mg-hd">必要設備の警告</div><div class="eq-in">';
    h += bl.length ? bl.map(function (x) { return '<div class="mg-kv warn"><span>⚠ ' + esc(nameOf(x.m.id)) + "</span><b>" + x.miss.map(function (k) { return JA[k] || k; }).join("・") + "がありません</b></div>"; }).join("")
      : '<p class="mg-note" style="position:static">メニューの商品はすべて今の設備で作れます。</p>';
    h += "</div></div>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(16, 875, 190, 50) + ' data-go="dashboard"><span style="font-size:32px">‹</span>戻る</button>';
    $("#view-equipment").innerHTML = h;
  }
  function buy(id) {
    var S = sim(), e = M.city.equipment.filter(function (x) { return x.id === id; })[0], JA = App.JA_EQ || {}, why = S.canBuyEquipment(id);
    if (why) return App.toast(why);
    App.confirm("設備の購入", (JA[id] || id) + "　" + fmtYen(e.price_yen) + "\n設置台数 " + S.layoutItems().length + " → " + (S.layoutItems().length + 1) + " 台\n資金 " + fmtYen(S.state.cash) + " → " + fmtYen(S.state.cash - e.price_yen), "購入する", function () {
      var uid = S.buyEquipment(id);
      if (uid) { App.toast((JA[id] || id) + "を設置しました（配置図で場所を変えられます）"); EQ.pick = uid; } else App.toast(S.canBuyEquipment(id) || "購入できませんでした");
      G.notify(); build();
    });
  }
  App.init.push(function () {
    var s = document.getElementById("view-equipment");
    if (!s) { s = document.createElement("section"); s.id = "view-equipment"; s.className = "screen view hidden mg-view eq-plate"; document.getElementById("toast").before(s); }
    s.addEventListener("click", function (ev) {
      var v = ev.target.closest("[data-eqview]"); if (v) { EQ.view = v.dataset.eqview; build(); return; }
      var b = ev.target.closest("[data-buy]"); if (b) { if (!b.disabled) buy(b.dataset.buy); return; }
      var r = ev.target.closest("[data-eq]"); if (r) { EQ.sel = r.dataset.eq; build(); return; }
      var S = sim(), u = ev.target.closest("[data-uid]"); if (u) { EQ.pick = EQ.pick === u.dataset.uid ? null : u.dataset.uid; build(); return; }
      var tl = ev.target.closest("[data-tile]");
      if (tl && EQ.pick) {
        var it = S.layoutItems().filter(function (q) { return q.uid === EQ.pick; })[0], xy = tl.dataset.tile.split(",").map(Number);
        var res = S.moveEquipment(EQ.pick, xy[0], xy[1], it.rot); if (!res.ok) App.toast(res.reason); else G.notify();
        build(); return;
      }
      var act = ev.target.closest("[data-eqact]");
      if (act && !act.disabled && act.dataset.eqact === "expand") {
        var nx = S.nextExpansion(); if (!nx) return;
        App.confirm("店舗の拡張", "店を " + S.layoutW() + "列 → " + nx.w + "列 に広げます（入口・レジ・受取口はそのまま）。\n費用 " + fmtYen(nx.cost_yen) + "\n賃料 +" + fmtYen(nx.rent_add_yen_month) + "/月（毎日の賃料に反映）", "拡張する", function () {
          var r = S.expandStore(); if (!r.ok) App.toast(r.reason); else { App.toast("店を " + r.w + "列に広げました"); G.notify(); } build();
        });
        return;
      }
      if (act && !act.disabled) {
        var pk = S.layoutItems().filter(function (q) { return q.uid === EQ.pick; })[0];
        if (act.dataset.eqact === "none" || !pk) { EQ.pick = null; build(); return; }
        if (act.dataset.eqact === "rot") { var rr = S.moveEquipment(pk.uid, pk.x, pk.y, pk.rot ? 0 : 1); if (!rr.ok) App.toast("回転できません：" + rr.reason); build(); return; }
        if (act.dataset.eqact === "sell") {
          var JA2 = App.JA_EQ || {}, eq = M.city.equipment.filter(function (x) { return x.id === pk.id; })[0], back = Math.round(eq.price_yen * S.LAYOUT.sell_refund);
          App.confirm("設備の売却", (JA2[pk.id] || pk.id) + " を売却します（" + fmtYen(back) + " 戻ります）。\nこの設備が必要な商品は売れなくなります。", "売却する", function () {
            if (S.sellEquipment(pk.uid) !== false) { App.toast((JA2[pk.id] || pk.id) + "を売却しました"); EQ.pick = null; G.notify(); } build();
          });
        }
      }
    });
    App.onShow.equipment = build;
  });
})();
