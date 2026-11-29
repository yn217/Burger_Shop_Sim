/* UI09 仕入れ・在庫管理 — 08_inventory.png (plate + HTML). */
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
    order: [["プレーンバンズ", 200, "個", 46], ["ビーフパティ (100g)", 300, "枚", 118], ["チェダーチーズ", 300, "枚", 24], ["レタス", 30, "玉", 98]]
  };
  App.inventoryData = INV;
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
    h += '<select class="abs inv-sel" ' + box(334, 215, 150, 30) + ' id="inv-filter" aria-label="表示"><option>在庫あり</option><option>すべて</option><option>残りわずか</option></select>';
    h += tx(522, 214, 90, 32, "並び替え：", "w", "font-size:18px");
    h += '<select class="abs inv-sel" ' + box(614, 215, 172, 30) + ' aria-label="並び替え"><option>カテゴリ順</option><option>在庫が少ない順</option><option>鮮度順</option></select>';
    h += tx(900, 214, 216, 32, '<span id="inv-count">全58種類中 44種類を表示</span>', "r w", "font-size:16px");
    h += '<div id="inv-cards"></div><div id="inv-list" class="abs hidden" ' + box(252, 256, 880, 586) + "></div>";
    h += tx(1214, 150, 120, 30, "倉庫の状況", "w", "font-size:21px;font-weight:900");
    h += tx(1170, 192, 290, 30, '使用容量 <b style="font-size:23px;margin-left:12px">1,820 / 2,400</b>', "", "font-size:17px");
    h += bar(1172, 225, 218, 16, 75, "y") + tx(1394, 216, 50, 30, "75%", "r", "font-size:19px");
    [["保管上限", "2,400"], ["常温", "1,200"], ["冷蔵", "800"], ["冷凍", "400"]].forEach(function (r, i) { h += tx(1504, 156 + i * 23, 70, 22, r[0], "", "font-size:15px") + tx(1580, 156 + i * 23, 64, 22, r[1], "r", "font-size:16px"); });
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
    h += tx(1226, 778, 380, 28, "納品予定：　4月13日（土）　朝（翌日納品）", "", "font-size:18px;font-weight:900");
    h += '<button class="btn-red abs" ' + bx(1190, 822, 438, 68, "border-radius:34px;font-size:31px") + ' data-inv="order">🛒 この内容で発注する</button>';
    h += '<img class="abs" ' + bx(-10, 800, 210, 330, "object-fit:cover;object-position:50% 0") + ' src="assets/character/koharu_rikka_staff_cutout.png" alt="店長 小春六花">';
    h += tx(232, 850, 168, 28, "💡 仕入れのポイント", "", "font-size:18px;font-weight:900;color:#fff4dc");
    h += tx(218, 880, 486, 50, "食材は鮮度が下がると品質が落ち、商品の評価に影響します。<br>売上予測を見ながら、適切な量を仕入れましょう！", "col", "font-size:15.5px;line-height:1.5;font-weight:700");
    h += '<button class="btn-cream abs" ' + bx(732, 864, 198, 60, "border-radius:14px;font-size:21px;gap:8px") + ' data-inv="forecast">' + SVG.chart.replace("<svg", '<svg width="28" height="28"') + "売上予測を確認</button>";
    h += '<button class="btn-cream abs" ' + bx(944, 864, 196, 60, "border-radius:14px;font-size:21px;gap:8px") + ' data-inv="auto">' + SVG.cal.replace("<svg", '<svg width="28" height="28"') + "自動発注の設定</button>";
    var view = App.$("#view-inventory");
    view.innerHTML = h;
    renderCards(); renderOrder(); renderSuppliers(); renderCats();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-invcat],[data-invtab],[data-supplier],[data-inv],[data-step],[data-del],[data-add]"); if (!t) return;
      var d = t.dataset;
      if (d.invcat) { INV.cat = Number(d.invcat); renderCats(); renderCards(); }
      else if (d.invtab) { var k = Number(d.invtab); if (k) App.modal(["", "仕入れ発注", "仕入れ履歴", "価格動向"][k], ["", "発注リストを編集して「この内容で発注する」で確定します。", "直近の発注：4/11 ¥48,200 ／ 4/10 ¥51,900 ／ 4/9 ¥39,600", "レタス +8%（天候）、ビーフパティ ±0%、チーズ −3%"][k]); }
      else if (d.supplier) { INV.supplier = Number(d.supplier); renderSuppliers(); }
      else if (d.step) { var o = INV.order[Number(d.i)]; o[1] = Math.max(0, o[1] + Number(d.step) * (o[1] > 100 ? 50 : 10)); renderOrder(); }
      else if (d.del) { INV.order.splice(Number(d.del), 1); renderOrder(); }
      else if (d.add) addToOrder(d.add);
      else if (d.inv === "clear") { INV.order = []; renderOrder(); }
      else if (d.inv === "order") {
        var tot = total(); if (!tot) return App.toast("発注リストが空です");
        App.confirm("発注の確認", "仕入れ先：" + INV.suppliers[INV.supplier][0] + "\n合計：" + fmtYen(tot) + "\n納品：4月13日（土）朝", "発注する", function () {
          App.state.cash -= tot; App.$all('[data-bind="cash"]').forEach(function (n) { n.textContent = fmtYen(App.state.cash); });
          INV.order = []; renderOrder(); App.toast("発注しました（" + fmtYen(tot) + "）");
        });
      }
      else if (d.inv === "forecast") App.modal("売上予測", "明日（土）の来店予測：約380人（+7%）\n推奨発注：バンズ 420個、ビーフパティ 300枚、レタス 6玉");
      else if (d.inv === "auto") App.modal("自動発注の設定", "在庫が「1.5日分」を下回ったら推奨量を発注リストに自動で追加します（試作）。");
    });
  }
  function renderCats() {
    App.$all("[data-invcat]").forEach(function (b) { b.style.color = ""; });
    var sel = App.$("#inv-catsel");
    sel.setAttribute("style", "--x:18;--y:" + (CAT_Y[INV.cat] - 26) + ";--w:210;--h:52");
    sel.classList.toggle("hidden", INV.cat === 0);
  }
  function renderCards() {
    var wrap = App.$("#inv-cards"), list = App.$("#inv-list");
    if (INV.cat === 0) {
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
      App.$("#inv-count").textContent = "全58種類中 44種類を表示";
    } else {
      wrap.innerHTML = "";
      var cats = INV.cats[INV.cat][1];
      var items = M.ingredients.ingredients.filter(function (i) { return cats.indexOf(i.category) >= 0; });
      list.classList.remove("hidden");
      list.innerHTML = items.map(function (ing) {
        var locked = !!ing.unlock_id;
        return '<button class="inv-row' + (locked ? " locked" : "") + '" data-add="' + esc(ing.name_ja) + '"><b>' + esc(ing.name_ja) + "</b><span>" + ing.portion_quantity + ({ piece: "個", g: "g", ml: "ml" }[ing.unit] || "") + "あたり " + fmtYen(ing.portion_cost_yen) + "</span><span>" + ({ ambient: "常温", chilled: "冷蔵", frozen: "冷凍" }[ing.storage] || ing.storage) + "・期限" + ing.expiry_days + "日</span><em>" + (locked ? "🔒 研究" + ing.unlock_id : "＋ 発注") + "</em></button>";
      }).join("") || '<p class="inv-empty">このカテゴリの食材はありません</p>';
      App.$("#inv-count").textContent = "全58種類中 " + items.length + "種類を表示";
    }
  }
  function addToOrder(name) {
    var ing = M.ingredients.ingredients.filter(function (i) { return i.name_ja === name; })[0];
    if (ing && ing.unlock_id) return App.toast(name + "は研究" + ing.unlock_id + "で解放されます");
    var o = INV.order.filter(function (r) { return r[0] === name; })[0];
    if (o) o[1] += o[1] >= 100 ? 50 : 10;
    else {
      var c = INV.cards.filter(function (r) { return r[1] === name; })[0];
      INV.order.push([name, 50, c ? c[2].replace(/[\d,]/g, "") : ({ piece: "個", g: "g", ml: "ml" }[ing && ing.unit] || "個"), c ? Number(c[4].replace(/[^\d]/g, "")) : (ing ? ing.portion_cost_yen : 50)]);
    }
    renderOrder(); App.toast(name + "を発注リストに追加しました");
  }
  function total() { return INV.order.reduce(function (s, o) { return s + o[1] * o[3]; }, 0); }
  function renderOrder() {
    var h = "";
    INV.order.slice(0, 4).forEach(function (o, i) {
      var y = 568 + i * 38.5;
      h += tx(1206, y, 130, 28, esc(o[0]), "", "font-size:" + (o[0].length > 8 ? 13.5 : 15.5) + "px;letter-spacing:-.5px");
      h += '<span class="abs inv-qty" ' + box(1340, y + 1, 118, 26) + '><button data-step="-1" data-i="' + i + '" aria-label="減らす">−</button><b>' + o[1] + "</b><i>" + o[2] + "</i></span>";
      h += tx(1462, y, 62, 28, fmtYen(o[3]), "r", "font-size:16px") + tx(1528, y, 96, 28, fmtYen(o[1] * o[3]), "r", "font-size:16px");
      h += '<button class="abs inv-del" ' + box(1628, y + 5, 20, 20) + ' data-del="' + i + '" aria-label="削除">×</button>';
    });
    if (INV.order.length > 4) h += tx(1206, 712, 300, 18, "ほか " + (INV.order.length - 4) + " 件", "", "font-size:13px");
    App.$("#inv-order").innerHTML = h;
    App.$("#inv-total").textContent = fmtYen(total());
  }
  function renderSuppliers() { App.$all("[data-supplier]").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.supplier) === INV.supplier); }); }
  App.init.push(build);
})();
