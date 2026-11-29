/* UI11 設備・改装 (ui_and_screen_flow.md: 設備能力と価格、空き枠、購入、配置、必要設備警告).
 * No registered mockup: same look as UI03/14/16 (manage.css). Numbers come from data/city_and_operations.json and the sim. */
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
  var EQ = { sel: "grill" };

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
    var S = sim(), st = S.state, JA = App.JA_EQ || {}, used = S.equipmentSlotsUsed(), max = S.EXPANSION_SLOTS, h = "";
    h += '<div class="mg-title abs" ' + box(24, 74, 420, 56) + ">設備・改装</div>";
    h += '<div class="mg-tile abs" ' + box(470, 74, 230, 60) + "><span>増設枠</span><b>" + used + " / " + max + "</b></div>";
    h += '<div class="mg-tile abs" ' + box(712, 74, 260, 60) + "><span>資金</span><b>¥" + Math.round(st.cash).toLocaleString("ja-JP") + "</b></div>";
    h += '<p class="mg-note abs" style="left:990px;top:76px;width:650px;bottom:auto;color:#f3e3c2;font-weight:700">小型店の固定レイアウトに増設枠が4つあります。設備を1台買うごとに1枠使います（研究R4の大容量化は枠を使いません）。設備は営業中も購入でき、その場で使えます。</p>';
    // table
    h += '<div class="mg-panel abs" ' + box(24, 146, 1090, 700) + '><div class="mg-hd">設備一覧（能力・価格・設置数）</div><div class="eq-list">';
    h += '<div class="eq-row eq-head"><span class="n">設備</span><span class="u">用途</span><span class="c">能力</span><span class="z">大きさ</span><span class="p">価格</span><span class="k">設置</span><span class="b"></span></div>';
    M.city.equipment.forEach(function (e) {
      var n = st.equipment[e.id] || 0, why = S.canBuyEquipment(e.id), need = usedBy(e.id).length;
      h += '<div class="eq-row' + (EQ.sel === e.id ? " on" : "") + (n ? "" : " none") + '" data-eq="' + e.id + '"><span class="n">' + esc(JA[e.id] || e.id) + '</span><span class="u">' + esc(USE_JA[e.id] || "") + '</span><span class="c">' + capacity(e) + '</span><span class="z">' + (SIZE[e.id] || "1×1") + '</span><span class="p">' + fmtYen(e.price_yen) + '</span><span class="k">' + (n ? n + "台" : "なし") + (need ? '<small>使用 ' + need + '品</small>' : "") + '</span><span class="b"><button class="mg-mini" data-buy="' + e.id + '"' + (why ? ' disabled title="' + esc(why) + '"' : "") + ">購入</button></span></div>";
    });
    h += "</div></div>";
    // detail + warnings
    var e = M.city.equipment.filter(function (x) { return x.id === EQ.sel; })[0], users = usedBy(EQ.sel), why = S.canBuyEquipment(EQ.sel);
    h += '<div class="mg-panel abs" ' + box(1130, 146, 518, 330) + '><div class="mg-hd">' + esc(JA[e.id] || e.id) + '</div><div class="eq-in">' +
      '<div class="mg-kv"><span>用途</span><b>' + esc(USE_JA[e.id] || "") + "</b></div>" +
      '<div class="mg-kv"><span>能力</span><b>' + capacity(e) + "</b></div>" +
      '<div class="mg-kv"><span>設置数</span><b>' + (st.equipment[e.id] || 0) + "台</b></div>" +
      '<div class="mg-kv"><span>使っている商品</span><b>' + (users.length ? esc(users.map(function (m) { return nameOf(m.id); }).slice(0, 3).join("・")) + (users.length > 3 ? " ほか" : "") : "なし") + "</b></div>" +
      '<p class="mg-note" style="position:static;margin-top:8px">' + (why ? "購入できません：" + esc(why) : "購入すると増設枠を1つ使い、すぐに使えます。") + "</p></div>" +
      '<div class="mg-acts"><button class="btn-red" data-buy="' + e.id + '"' + (why ? " disabled" : "") + ">" + fmtYen(e.price_yen) + " で購入</button></div></div>";
    var bl = blocked();
    h += '<div class="mg-panel abs" ' + box(1130, 490, 518, 356) + '><div class="mg-hd">必要設備の警告</div><div class="eq-in">';
    h += bl.length ? bl.map(function (x) { return '<div class="mg-kv warn"><span>⚠ ' + esc(nameOf(x.m.id)) + "</span><b>" + x.miss.map(function (k) { return JA[k] || k; }).join("・") + "がありません</b></div>"; }).join("")
      : '<p class="mg-note" style="position:static">メニューの商品はすべて今の設備で作れます。</p>';
    h += "</div></div>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(16, 862, 178, 56) + ' data-go="dashboard"><span style="font-size:32px">‹</span>戻る</button>';
    $("#view-equipment").innerHTML = h;
  }
  function buy(id) {
    var S = sim(), e = M.city.equipment.filter(function (x) { return x.id === id; })[0], JA = App.JA_EQ || {}, why = S.canBuyEquipment(id);
    if (why) return App.toast(why);
    App.confirm("設備の購入", (JA[id] || id) + "　" + fmtYen(e.price_yen) + "\n増設枠 " + S.equipmentSlotsUsed() + " → " + (S.equipmentSlotsUsed() + 1) + " / " + S.EXPANSION_SLOTS + "\n資金 " + fmtYen(S.state.cash) + " → " + fmtYen(S.state.cash - e.price_yen), "購入する", function () {
      if (S.buyEquipment(id)) App.toast((JA[id] || id) + "を設置しました"); else App.toast(S.canBuyEquipment(id) || "購入できませんでした");
      G.notify(); build();
    });
  }
  App.init.push(function () {
    var s = document.getElementById("view-equipment");
    if (!s) { s = document.createElement("section"); s.id = "view-equipment"; s.className = "screen view hidden mg-view"; s.dataset.chrome = "dark"; document.getElementById("toast").before(s); }
    s.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-buy]"); if (b) { if (!b.disabled) buy(b.dataset.buy); return; }
      var r = ev.target.closest("[data-eq]"); if (r) { EQ.sel = r.dataset.eq; build(); }
    });
    App.onShow.equipment = build;
  });
})();
