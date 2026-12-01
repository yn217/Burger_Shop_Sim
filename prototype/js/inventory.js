/* UI09 仕入れ・在庫管理 — 08_inventory.png (plate + HTML).
   Store selector (2026-12-01, 08_inventory_store_switch.png): a dropdown in the header's empty strip switches the cards,
   recommended order and 発注 to that store's own stock (sim.orderBranch, next-morning delivery). 自動発注の設定 turns the
   branch's after-close restock on or off. With only the main store the screen is the mockup as before. */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, SVG = App.SVG, bx = App.bx, plate = App.plate, bar = App.bar;
  var M = window.BURGER_MASTER;
  var INV = {
    cats: [["すべて", null], ["バンズ", ["bun_top", "bun_bottom"]], ["パティ（肉類）", ["protein"]], ["チーズ・乳製品", ["cheese"]], ["野菜", ["vegetable", "fruit"]], ["卵・加工品", ["special"]], ["ソース・調味料", ["sauce", "seasoning"]], ["揚げ物・サイド用", ["side_base", "soup_base"]], ["デザート素材", ["sweet", "dessert_base", "drink_base"]], ["その他", []]],
    cat: 0, supplier: 0,
    // Sample stock for the 12 cards shown under すべて (the stock simulation is not implemented yet).
    cards: [["バンズ", "プレーンバンズ", "320個", 7, "¥46/個"], ["バンズ", "ごまバンズ", "180個", 6, "¥48/個"], ["バンズ", "ブリオッシュバンズ", "96個", 4, "¥62/個"], ["バンズ", "全粒粉バンズ", "120個", 8, "¥54/個"],
      ["パティ", "ビーフパティ(100g)", "240枚", 5, "¥118/枚"], ["パティ", "チキンパティ", "160枚", 6, "¥86/枚"], ["パティ", "ポークパティ", "200枚", 5, "¥92/枚"], ["パティ", "白身魚フライ", "80枚", 3, "¥108/枚"],
      ["チーズ", "チェダーチーズ", "400枚", 14, "¥24/枚"], ["チーズ", "モッツァレラチーズ", "120枚", 10, "¥36/枚"], ["野菜", "レタス", "48玉", 5, "¥98/玉"], ["野菜", "トマト", "60個", 4, "¥72/個"]],
    suppliers: [["播磨フードサプライ", ["総合力◎", "価格◎", "鮮度○"]], ["兵庫青果", ["野菜◎", "価格○", "鮮度◎"]], ["播磨畜産センター", ["肉類◎", "価格○", "鮮度◎"]], ["播磨水産", ["魚介◎", "価格○", "鮮度○"]]],
    order: [], store: "main"
  };
  function br() { var s = App.game && App.game.sim; return s && INV.store !== "main" ? s.branchById(INV.store) : null; }
  function stockOf(sim, id) { var b = br(); return b ? sim.branchStock(b.id, id) : sim.available(id); }
  function lotsOf(sim, id) { var b = br(); return (b ? b.lots : sim.state.lots).filter(function (l) { return l.ingredient_id === id; }); }
  App.inventoryData = INV;
  // card → master ingredient (全粒粉バンズ is not in the master yet)
  var CARD_ID = ["bun_plain_top", "bun_sesame_top", "bun_brioche_top", null, "beef_patty", "chicken_patty", "pork_patty", "white_fish", "cheddar", "mozzarella", "lettuce", "tomato"];
  function unitJa(ing) { return { piece: "個", g: "g", ml: "ml" }[ing.unit] || ""; }
  var ROW_FALLBACK = { bun_top: "🍞", bun_bottom: "🍞", protein: "🍖", cheese: "🧀", vegetable: "🥬", fruit: "🍓", special: "⭐", sauce: "🥫", seasoning: "🧂", side_base: "🍟", soup_base: "🥣", sweet: "🍰", dessert_base: "🍨", drink_base: "🥤" };
  function rowThumb(ing) {
    var src = M.art && M.art[ing.id];
    return src ? '<img class="inv-row-art" src="' + esc(src) + '" alt="">' : '<span class="inv-row-art inv-row-fallback" aria-hidden="true">' + (ROW_FALLBACK[ing.category] || "🍽") + "</span>";
  }
  /* long regional names: break only at word boundaries (加古川産|イチゴ, not 加古川産イチ|ゴ) and shrink so the longest
     piece fits the ~103px title column */
  var NAME_BREAK = /(かつめし風|加古川産|加古川の|加古川沖の|加古川|志方米|志方牛|志方|紫黒米|デュラム|小麦|ライス|バンズ|味噌漬け|仕込み|ネギニラ風|いちじく風?|イチゴ|海苔|ブリオッシュ|オニオン|コーン|オレンジ|コーヒー|ブルー)/g; // word starts where a long name may wrap (Codex 12:36: no breaks inside a word)
  function titleFit(name) {
    if (name.length <= 5) return ">" + esc(name);
    var parts = name.replace(NAME_BREAK, "$1").split("").filter(Boolean);
    var longest = Math.max.apply(null, parts.map(function (x) { return x.length; }));
    return ' style="word-break:keep-all;font-size:' + Math.max(14, Math.min(20, Math.floor(104 / longest))) + 'px">' + parts.map(esc).join("<wbr>");
  }
  function liveCards() {
    var sim = App.game && App.game.sim; if (!sim) return;
    CARD_ID.forEach(function (id, i) {
      var c = INV.cards[i]; if (!id) { c[2] = "未登録"; c[3] = 0; return; }
      var ing = sim.engine.ingredient(id);
      if (App.locked(ing)) { c[2] = "研究" + ing.unlock_id; c[3] = 0; c[4] = App.fmtYen(ing.portion_cost_yen) + "/" + (ing.portion_quantity > 1 ? ing.portion_quantity + unitJa(ing) : unitJa(ing)); return; }
      var lots = lotsOf(sim, id), units = stockOf(sim, id);
      c[2] = (ing.unit === "piece" ? units : Math.floor(units / ing.portion_quantity)) + (ing.unit === "piece" ? "個" : "食");
      c[3] = lots.length ? Math.max(0, Math.min.apply(null, lots.map(function (l) { return l.expiry_day; })) - sim.state.day) : 0;
      c[4] = App.fmtYen(ing.portion_cost_yen) + "/" + (ing.portion_quantity > 1 ? ing.portion_quantity + unitJa(ing) : unitJa(ing));
    });
  }
  function recommendedList() {
    var sim = App.game.sim, need = {}, b = br();
    if (b) return sim.branchRecommended(b.id).map(function (r) { var ing = sim.engine.ingredient(r.ingredient_id); return [ing.name_ja, r.portions, "食", ing.portion_cost_yen, ing.id]; });
    sim.state.menu.forEach(function (m) { sim.components(m.id).forEach(function (rid) { sim.getRecipe(rid).parts.forEach(function (p) { need[p.ingredient_id] = 1; }); }); });
    var list = [];
    Object.keys(need).sort().forEach(function (id) {
      var ing = sim.engine.ingredient(id), n = sim.recommendedOrder(id);
      if (!sim.state.usage.length) n = Math.max(0, Math.ceil((ing.portion_quantity * 40 - sim.available(id)) / ing.portion_quantity));   // first day: 40 servings (spec §4)
      if (n > 0) list.push([ing.name_ja, n, "食", ing.portion_cost_yen, id]);
    });
    return list;
  }
  var CARD_X = [258, 483, 700, 917], CARD_Y = [265, 478, 672], LOW = [352, 553, 735];
  var CAT_Y = [242, 303, 362, 418, 475, 532, 588, 643, 697, 752];

  function build() {
    var h = plate("inventory", 54) + '<div id="inv-catsel" class="abs inv-catsel hidden"></div>';
    h += tx(108, 70, 370, 56, "仕入れ・在庫管理", "", "font-size:46px;font-weight:900;color:#fff4dc;text-shadow:0 3px 0 #5a0c06");
    h += tx(514, 70, 490, 56, "食材の仕入れと在庫の管理を行います。<br>価格・鮮度・在庫量を確認し、適切に発注しましょう。", "col w", "font-size:19px;line-height:1.5;font-weight:700;text-shadow:0 1px 2px #000");
    h += tx(36, 170, 150, 30, "食材カテゴリ", "", "font-size:23px;font-weight:900");
    INV.cats.forEach(function (c, i) { h += '<button class="tx abs" ' + bx(82, CAT_Y[i] - 18, 146, 36, "font-size:" + (c[0].length > 6 ? 19 : 21) + "px;font-weight:900;letter-spacing:-.5px") + ' data-invcat="' + i + '">' + c[0] + "</button>"; });
    ["在庫一覧", "仕入れ発注", "仕入れ履歴", "価格動向"].forEach(function (t, i) { h += '<button class="tx abs" ' + bx([350, 560, 776, 996][i], 158, 128, 38, "font-size:22px;font-weight:900;" + (i ? "color:#fff1d4" : "")) + ' data-invtab="' + i + '">' + t + "</button>"; });
    h += tx(276, 214, 60, 32, "表示：", "w", "font-size:18px");
    h += '<select class="abs inv-sel" ' + box(334, 215, 150, 30) + ' id="inv-filter" aria-label="表示"><option value="all">すべて</option><option value="stock">在庫あり</option><option value="low">残りわずか</option></select>';
    h += tx(522, 214, 90, 32, "並び替え：", "w", "font-size:18px");
    h += '<select class="abs inv-sel" ' + box(614, 215, 172, 30) + ' id="inv-sort" aria-label="並び替え"><option value="cat">カテゴリ順</option><option value="stock">在庫が少ない順</option><option value="fresh">鮮度順</option></select>';
    h += '<button class="abs inv-local" ' + box(796, 214, 104, 32) + ' data-invlocal="1" title="加古川のご当地食材だけを表示">ご当地</button>';
    h += '<select class="abs inv-sel hidden" ' + box(1003, 90, 164, 27) + ' id="inv-store" aria-label="店舗"></select>';
    h += tx(900, 214, 216, 32, '<span id="inv-count">全' + M.ingredients.ingredients.length + '種類中 44種類を表示</span>', "r w", "font-size:16px");
    h += '<div id="inv-cards"></div><div id="inv-list" class="abs hidden" ' + box(252, 256, 880, 586) + "></div>";
    h += tx(1214, 150, 120, 30, "倉庫の状況", "w", "font-size:21px;font-weight:900");
    h += '<div id="inv-storage"></div>'; // live: renderStorage()
    h += tx(1220, 274, 160, 32, "仕入れ先の選択", "w", "font-size:21px;font-weight:900");
    INV.suppliers.forEach(function (sp, i) {
      var y = 320 + i * 39.5;
      h += '<button class="abs inv-radio" ' + box(1170, y, 30, 30) + ' data-supplier="' + i + '" aria-label="' + sp[0] + '"></button>';
      h += tx(1258, y, 190, 30, sp[0], "", "font-size:19px;font-weight:900");
      sp[1].forEach(function (b, k) { h += '<span class="abs inv-badge' + (b.indexOf("◎") >= 0 ? " good" : "") + '" ' + box(1456 + k * 64, y + 4, 60, 22) + ">" + b + "</span>"; });
    });
    h += tx(1224, 494, 120, 34, "発注リスト", "w", "font-size:24px;font-weight:900");
    h += '<button class="pill-btn abs" ' + box(1480, 494, 168, 32) + ' data-inv="clear">🗑 リストをクリア</button>';
    [["食材", 1210], ["発注数", 1368], ["仕入単価", 1464], ["小計", 1568]].forEach(function (c) { h += tx(c[1], 538, 80, 20, c[0], "", "font-size:14px"); });
    h += '<div id="inv-order"></div>';
    h += tx(1188, 730, 160, 40, "発注合計金額", "", "font-size:22px;font-weight:900");
    h += tx(1420, 726, 224, 44, '<span id="inv-total"></span>', "r", "font-size:31px;font-weight:900;color:#c4301f");
    h += tx(1226, 778, 400, 28, '<span id="inv-due"></span>', "", "font-size:18px;font-weight:900");
    h += '<button class="btn-red abs" ' + bx(1190, 822, 438, 68, "border-radius:34px;font-size:31px") + ' data-inv="order">🛒 この内容で発注する</button>';
    h += tx(232, 850, 168, 28, "💡 仕入れのポイント", "", "font-size:18px;font-weight:900;color:#fff4dc");
    h += tx(218, 880, 486, 50, "食材は鮮度が下がると品質が落ち、商品の評価に影響します。<br>売上予測を見ながら、適切な量を仕入れましょう！", "col", "font-size:15.5px;line-height:1.5;font-weight:700");
    h += '<button class="btn-cream abs" ' + bx(732, 864, 198, 60, "border-radius:14px;font-size:21px;gap:8px") + ' data-inv="forecast">' + SVG.chart.replace("<svg", '<svg width="28" height="28"') + "売上予測を確認</button>";
    h += '<button class="btn-cream abs" ' + bx(944, 864, 196, 60, "border-radius:14px;font-size:21px;gap:8px") + ' data-inv="auto">' + SVG.cal.replace("<svg", '<svg width="28" height="28"') + "自動発注の設定</button>";
    var view = App.$("#view-inventory");
    view.innerHTML = h;
    INV.order = recommendedList(); liveCards();
    renderStore(); renderCards(); renderOrder(); renderSuppliers(); renderCats();
    App.$("#inv-store").addEventListener("change", function (e) { INV.store = e.target.value; INV.order = recommendedList(); renderStorage(); liveCards(); renderCards(); renderOrder(); });
    App.onShow.inventory = function () { if (App.invRecommend) { App.invRecommend = false; INV.store = "main"; INV.order = []; } renderStore(); renderStorage(); liveCards(); if (!INV.order.length) INV.order = recommendedList(); renderCards(); renderOrder(); };
    ["inv-filter", "inv-sort"].forEach(function (id) { App.$("#" + id).addEventListener("change", function (e) { INV[id === "inv-filter" ? "filter" : "sort"] = e.target.value; renderCards(); App.$("#inv-list").scrollTop = 0; }); });
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-invlocal],[data-invcat],[data-invtab],[data-supplier],[data-inv],[data-step],[data-del],[data-add]"); if (!t) return;
      var d = t.dataset;
      if (d.invcat) { INV.cat = Number(d.invcat); renderCats(); renderCards(); App.$("#inv-list").scrollTop = 0; }
      else if (d.invtab) { var k = Number(d.invtab); if (k) App.modal(["", "仕入れ発注", "仕入れ履歴", "価格動向"][k], ["", "発注リストを編集して「この内容で発注する」で確定します。", "直近の発注：4/11 ¥48,200 ／ 4/10 ¥51,900 ／ 4/9 ¥39,600", "レタス +8%（天候）、ビーフパティ ±0%、チーズ −3%"][k]); }
      else if (d.invlocal) { INV.local = !INV.local; renderCards(); }
      else if (d.supplier) { INV.supplier = Number(d.supplier); renderSuppliers(); }
      else if (d.step) { var o = INV.order[Number(d.i)]; o[1] = Math.max(0, o[1] + Number(d.step) * 5); renderOrder(); }
      else if (d.del) { INV.order.splice(Number(d.del), 1); renderOrder(); }
      else if (d.add) addToOrder(d.add);
      else if (d.inv === "clear") { INV.order = []; renderOrder(); }
      else if (d.inv === "order") {
        var tot = total(); if (!tot) return App.toast("発注リストが空です");
        var sim = App.game.sim, open = App.game.isRunning(), b = br();
        if (b) return App.confirm("発注の確認（" + storeName(b) + "）", "仕入れ先：" + INV.suppliers[INV.supplier][0] + "\n合計：" + fmtYen(tot) + "\n納品：翌朝（" + storeName(b) + "）", "発注する", function () {
          var paid = 0, failed = [];
          INV.order.forEach(function (o) { if (!(o[1] > 0)) return; var r = o[4] ? sim.orderBranch(b.id, o[4], o[1]) : { ok: false, reason: "unknown" }; if (r.ok) paid += r.cost; else failed.push(o[0] + "（" + ({ cash: "資金不足", locked: "未解放" }[r.reason] || r.reason) + "）"); });
          INV.order = []; renderOrder(); App.game.notify();
          App.toast(storeName(b) + "に発注しました（" + fmtYen(paid) + "）" + (failed.length ? "　未発注：" + failed.join("、") : ""));
        });
        App.confirm(open ? "緊急発注の確認" : "発注の確認", "仕入れ先：" + INV.suppliers[INV.supplier][0] + "\n合計：" + fmtYen(open ? Math.round(tot * 1.25) : tot) + (open ? "（営業中の緊急発注：単価1.25倍・1時間後入荷（閉店に間に合わない分は閉店時）・1日2回まで）" : "\n納品：翌朝") + overflowNote(sim), "発注する", function () {
          var paid = 0, failed = [];
          INV.order.forEach(function (o) { if (!(o[1] > 0)) return; if (!o[4]) { failed.push(o[0]); return; } var r = sim.placePurchase(o[4], o[1], open); if (r.ok) paid += r.cost; else failed.push(o[0] + "（" + { cash: "資金不足", locked: "未解放", emergency_limit: "緊急発注の上限", season: "季節外" }[r.reason] + "）"); });
          INV.order = []; renderOrder(); App.game.notify();
          App.toast("発注しました（" + fmtYen(paid) + "）" + (failed.length ? "　未発注：" + failed.join("、") : ""));
        });
      }
      else if (d.inv === "forecast") { var sim2 = App.game.sim, last = sim2.state.reports[sim2.state.reports.length - 1]; App.modal("売上予測と推奨発注", "地区の基礎需要 " + sim2.district.base_daily_demand + "人 × 来店率0.85 ≒ " + Math.round(sim2.district.base_daily_demand * 0.85) + "人/日" + (last ? "\n前日：来店 " + last.visitors + "人・完了 " + last.completed + "件・欠品 " + last.stockout + "件" : "") + "\n\n推奨発注（直近3日平均×1.2−在庫−入荷予定）：\n" + recommendedList().map(function (o) { return o[0] + " " + o[1] + "食"; }).join("、")); INV.order = recommendedList(); renderOrder(); }
      else if (d.inv === "auto" && br()) { var bb = br(); App.confirm("自動発注の設定（" + storeName(bb) + "）", "閉店後に翌日の予想注文×1.1から在庫と入荷予定を引いた分を自動で発注します。\n現在：" + (bb.auto ? "オン" : "オフ"), bb.auto ? "オフにする" : "オンにする", function () { App.game.sim.setBranchAuto(bb.id, !bb.auto); App.toast(storeName(bb) + "の自動発注を" + (bb.auto ? "オン" : "オフ") + "にしました"); }); }
      else if (d.inv === "auto") App.modal("自動発注の設定", "在庫が「1.5日分」を下回ったら推奨量を発注リストに自動で追加します（試作）。");
    });
  }
  /* 倉庫の状況 (store_operations_and_economy.md): fridge / freezer 300 portions per unit, ambient unlimited in M2; deliveries
     that don't fit are refused and refunded. Branch stock has no storage model (shown without a limit). */
  function renderStorage() {
    var el = App.$("#inv-storage"), sim = App.game && App.game.sim; if (!el || !sim) return;
    var b = br(), h = "", rows;
    if (b) {
      var by = { chilled: 0, frozen: 0, ambient: 0 };
      b.lots.forEach(function (l) { var ing = sim.engine.ingredient(l.ingredient_id); by[ing.storage] = (by[ing.storage] || 0) + l.qty / ing.portion_quantity; });
      h += tx(1170, 192, 290, 30, '使用量 <b style="font-size:23px;margin-left:12px">' + Math.round(by.chilled + by.frozen + by.ambient).toLocaleString("ja-JP") + " 人前</b>", "", "font-size:17px");
      h += tx(1172, 216, 270, 30, "支店の倉庫は上限なし（試作）", "", "font-size:15px");
      rows = [["保管上限", "なし"], ["常温", Math.round(by.ambient)], ["冷蔵", Math.round(by.chilled)], ["冷凍", Math.round(by.frozen)]];
    } else {
      // fridge + freezer totals (sim.js storageInfo); ambient is unlimited
      var info = sim.storageInfo(), f = info[0], z = info[1], used = f.used + z.used, cap = f.cap + z.cap, pct = cap ? Math.round(used / cap * 100) : 0;
      h += tx(1170, 192, 290, 30, '使用容量 <b style="font-size:23px;margin-left:12px">' + used.toLocaleString("ja-JP") + " / " + cap.toLocaleString("ja-JP") + "</b>", "", "font-size:17px");
      h += bar(1172, 225, 218, 16, Math.min(100, pct), "y") + tx(1394, 216, 50, 30, pct + "%", "r", "font-size:19px" + (pct > 100 ? ";color:#c4301f" : ""));
      rows = [["保管上限", cap.toLocaleString("ja-JP")], ["常温", "無制限"], ["冷蔵", f.used + "/" + f.cap], ["冷凍", z.used + "/" + z.cap]];
    }
    rows.forEach(function (r, i) { h += tx(1504, 156 + i * 23, 70, 22, r[0], "", "font-size:15px") + tx(1574, 156 + i * 23, 72, 22, String(r[1]), "r", "font-size:15px"); });
    el.innerHTML = h;
  }
  // portions of this order that won't fit the fridge / freezer on delivery (main store only)
  function overflowNote(sim) { // (deliveries are received in list order; this sums per fridge / freezer)
    var info = {}; sim.storageInfo().forEach(function (x) { info[x.id] = x; });
    var add = { fridge: 0, freezer: 0 };
    INV.order.forEach(function (o) { var eq = o[4] && o[1] > 0 && sim.storageOf(o[4]); if (eq) add[eq] += o[1]; });
    var lines = [];
    [["fridge", "冷蔵庫"], ["freezer", "冷凍庫"]].forEach(function (k) { var x = info[k[0]], room = Math.max(0, x.cap - x.used), over = add[k[0]] - room; if (add[k[0]] && over > 0) lines.push(k[1] + "の空き " + room + "食（" + over + "食は納品時に受け取れず返金。冷蔵庫・冷凍庫は設備画面で増設できます）"); });
    return lines.length ? "\n\n⚠ " + lines.join("\n⚠ ") : "";
  }
  function storeName(b) { var i = App.game.sim.state.chain.branches.indexOf(b); return (i + 2) + "号店"; }
  function renderStore() {
    var sel = App.$("#inv-store"), sim = App.game && App.game.sim; if (!sel || !sim) return;
    var live = sim.state.chain.branches.filter(function (b) { return !(b.closed_from <= sim.state.day); });
    if (INV.store !== "main" && !live.some(function (b) { return b.id === INV.store; })) { INV.store = "main"; INV.order = recommendedList(); }
    sel.classList.remove("hidden"); // always shown, as in 08_inventory_store_switch.png (only 本店の在庫 until a 2号店 opens)
    sel.innerHTML = '<option value="main">本店の在庫</option>' + live.map(function (b) { return '<option value="' + b.id + '"' + (b.id === INV.store ? " selected" : "") + ">" + storeName(b) + "の在庫</option>"; }).join("");
  }
  function renderCats() {
    App.$all("[data-invcat]").forEach(function (b) { b.style.color = ""; });
    var sel = App.$("#inv-catsel");
    sel.setAttribute("style", "--x:18;--y:" + (CAT_Y[INV.cat] - 26) + ";--w:210;--h:52");
    sel.classList.toggle("hidden", INV.cat === 0);
  }
  function renderCards() {
    var wrap = App.$("#inv-cards"), list = App.$("#inv-list");
    var lb = App.$("[data-invlocal]"); if (lb) lb.classList.toggle("on", !!INV.local);
    if (INV.cat === 0 && !INV.local && (INV.filter || "all") === "all" && (INV.sort || "cat") === "cat") {
      list.classList.add("hidden");
      var h = "";
      INV.cards.forEach(function (c, i) {
        var x = CARD_X[i % 4], r = Math.floor(i / 4), y = CARD_Y[r], low = LOW[r];
        h += tx(x + 8, y + 5, 66, 22, c[0], "c", "font-size:16px;font-weight:900;color:#fff");
        h += tx(x + 10, low + 2, 196, 30, c[1], "c", "font-size:" + (c[1].length > 8 ? 18 : 20) + "px;font-weight:900;letter-spacing:-.5px");
        h += tx(x + 16, low + 32, 40, 22, "在庫", "", "font-size:14px") + tx(x + 110, low + 30, 96, 26, c[2], "r", "font-size:21px;font-weight:900");
        h += tx(x + 16, low + 55, 40, 22, "鮮度", "", "font-size:14px") + bar(x + 62, low + 61, 72, 11, Math.min(100, c[3] / 14 * 100 + 40), c[3] <= 4 ? "y" : "") + tx(x + 136, low + 55, 70, 22, "(残り " + c[3] + "日)", "r", "font-size:12.5px");
        h += tx(x + 16, low + 80, 70, 22, "仕入単価", "", "font-size:14px") + tx(x + 100, low + 78, 106, 26, c[4], "r", "font-size:18px;font-weight:900");
        h += '<button class="abs inv-add" ' + box(x + 4, y + 4, 204, low - y + 108) + ' data-add="' + esc(c[1]) + '" title="クリックで発注リストに追加" aria-label="' + esc(c[1]) + 'を発注リストに追加"></button>';
      });
      wrap.innerHTML = h;
      App.$("#inv-count").textContent = "全" + M.ingredients.ingredients.length + "種類中 44種類を表示";
    } else {
      wrap.innerHTML = "";
      var cats = INV.cats[INV.cat][1];
      // 表示 / 並び替え work on live stock (Codex UX review 2026-12-02): stock in portions, days to the earliest expiry
      var sim0 = App.game.sim, info = {};
      M.ingredients.ingredients.forEach(function (i) { var lots = lotsOf(sim0, i.id); info[i.id] = { n: Math.floor(stockOf(sim0, i.id) / i.portion_quantity), d: lots.length ? Math.max(0, Math.min.apply(null, lots.map(function (l) { return l.expiry_day; })) - sim0.state.day) : 99 }; });
      var items = M.ingredients.ingredients.filter(function (i) { return (!cats || cats.indexOf(i.category) >= 0) && (!INV.local || i.origin_type); });
      if (INV.filter === "stock") items = items.filter(function (i) { return info[i.id].n > 0; });
      else if (INV.filter === "low") items = items.filter(function (i) { return info[i.id].n > 0 && (info[i.id].n < 15 || info[i.id].d <= 1); });
      if (INV.sort === "stock") items = items.slice().sort(function (a, b) { return info[a.id].n - info[b.id].n; });
      else if (INV.sort === "fresh") items = items.slice().sort(function (a, b) { return info[a.id].d - info[b.id].d; });
      list.classList.remove("hidden");
      list.innerHTML = items.map(function (ing) {
        var locked = App.locked(ing), sim = App.game.sim, off = !locked && !sim.inSeason(ing.id), sea = sim.seasonLabel(ing.id), sup = sim.supplierOf(ing.id);
        var prep = ing.category === "side_base" && (ing.allowed_methods || []).indexOf("fry") >= 0 ? "未調理・冷凍" : ing.category === "soup_base" && (ing.allowed_methods || []).indexOf("steam") >= 0 ? "加熱前・冷蔵" : (({ ambient: "常温", chilled: "冷蔵", frozen: "冷凍" }[ing.storage] || ing.storage) + "・期限" + ing.expiry_days + "日");
        var titleClass = ing.id === "onion_ring" ? " inv-row-title-tight" : ing.id === "corn_soup" ? " inv-row-title-soup" : "";
        var fsp = sea && !off ? sim.fairSpecial(ing.id, sim.state.day) : null;
        if (ing.origin_type) prep = (sup ? sup.name_ja : "地域の仕入れ先") + (sea ? "・" + sea + "のみ" : "") + (fsp ? "（" + fsp.short_ja.replace(/\n/g, "") + "の特別入荷）" : "");
        var tip = ing.origin_type ? ' title="ご当地食材' + (sup ? "&#10;仕入れ先：" + esc(sup.name_ja) + "（架空・納期" + sup.lead_days + "日）" : "") + (sea ? "&#10;季節：" + sea + "（季節外は仕入れ不可。在庫は期限内なら使えます）" : "") + '"' : "";
        return '<button class="inv-row' + (locked || off ? " locked" : "") + (ing.origin_type ? " local" : "") + '" data-add="' + esc(ing.name_ja) + '"' + tip + '>' + rowThumb(ing) + '<b class="inv-row-title' + titleClass + '"' + titleFit(ing.name_ja) + "</b><span>" + ing.portion_quantity + ({ piece: "個", g: "g", ml: "ml" }[ing.unit] || "") + "あたり " + fmtYen(ing.portion_cost_yen) + "・在庫 " + info[ing.id].n + "食" + (info[ing.id].n && info[ing.id].d < 99 ? "（残り" + info[ing.id].d + "日）" : "") + "</span><span>" + prep + "</span><em>" + (locked ? "🔒 研究" + ing.unlock_id : off ? "季節外" : "＋ 発注") + "</em></button>";
      }).join("") || '<p class="inv-empty">このカテゴリの食材はありません</p>';
      App.$("#inv-count").textContent = "全" + M.ingredients.ingredients.length + "種類中 " + items.length + "種類を表示";
    }
  }
  function addToOrder(name) {
    var idx = INV.cards.map(function (c) { return c[1]; }).indexOf(name);
    var ing = idx >= 0 && CARD_ID[idx] ? M.ingredients.ingredients.filter(function (i) { return i.id === CARD_ID[idx]; })[0] : M.ingredients.ingredients.filter(function (i) { return i.name_ja === name; })[0];
    if (!ing) return App.toast(name + "は食材マスタ未登録のため発注できません");
    name = ing.name_ja;
    if (ing && App.locked(ing)) return App.toast(name + "は研究" + ing.unlock_id + "で解放されます");
    if (ing && !App.game.sim.inSeason(ing.id)) return App.toast(name + "は" + App.game.sim.seasonLabel(ing.id) + "だけ仕入れられます");
    var o = INV.order.filter(function (r) { return r[0] === name; })[0];
    if (o) o[1] += 10;
    else INV.order.push([name, 10, "食", ing.portion_cost_yen, ing.id]);
    renderOrder(); App.toast(name + "を発注リストに追加しました");
  }
  function total() { return INV.order.reduce(function (s, o) { return s + o[1] * o[3]; }, 0); }
  function renderOrder() {
    // every line, scrollable inside the mockup's 4-row box (Codex UX review 2026-12-02: 5件目以降が「ほか○件」だけだった)
    var h = '<div class="abs inv-olist" ' + box(1200, 562, 456, 158) + ">";
    INV.order.forEach(function (o, i) {
      var y = 6 + i * 38.5;
      h += tx(6, y, 128, 28, esc(o[0]), "", "font-size:" + (o[0].length > 8 ? 13.5 : 15.5) + "px;letter-spacing:-.5px");
      h += '<span class="abs inv-qty" ' + box(134, y + 1, 140, 26) + '><button data-step="-1" data-i="' + i + '" aria-label="減らす">−</button><b>' + o[1] + "</b><i>" + o[2] + '</i><button data-step="1" data-i="' + i + '" aria-label="増やす">＋</button></span>';
      h += tx(276, y, 50, 28, fmtYen(o[3]), "r", "font-size:15px") + tx(328, y, 92, 28, fmtYen(o[1] * o[3]), "r", "font-size:16px");
      h += '<button class="abs inv-del" ' + box(424, y + 5, 20, 20) + ' data-del="' + i + '" aria-label="削除">×</button>';
    });
    h += "</div>";
    App.$("#inv-order").innerHTML = h;
    var G = App.game, open = G && G.isRunning && G.isRunning(), due = App.$("#inv-due");
    if (due && G && G.sim) due.textContent = br() ? "納品予定：" + G.shortDate(G.sim.state.day + 1) + "　朝（" + storeName(br()) + "・翌朝納品）" : open ? "納品予定：本日 約1時間後（緊急発注・単価1.25倍）" : "納品予定：" + G.shortDate(G.sim.state.day + 1) + "　朝（翌日納品）";
    App.$("#inv-total").textContent = fmtYen(total());
  }
  function renderSuppliers() { App.$all("[data-supplier]").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.supplier) === INV.supplier); }); }
  App.init.push(build);
})();
