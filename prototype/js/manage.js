/* UI03 商品一覧 / UI06 セット開発 / UI14 メニュー・価格 / UI16 経営分析 (ui_and_screen_flow.md §3, product_development.md §8).
 * No registered mockup for these four screens: they use the shared look of the other screens (cream panels, maroon ribbons,
 * dark chrome top bar). All numbers come from the simulation. */
(function () {
  "use strict";
  var $ = App.$, esc = App.esc, box = App.box, fmtYen = App.fmtYen, G = App.game, M = window.BURGER_MASTER;
  var Scoring = window.BurgerScoring;
  function sim() { return G.sim; }
  function yen(n) { return Math.round(n).toLocaleString("ja-JP"); }
  var CAT_JA = { burger: "バーガー", side: "サイド", drink: "ドリンク", dessert: "デザート", set: "セット" };
  var TABS = [["products", "商品一覧"], ["menu", "メニュー・価格"], ["set", "セット開発"], ["analysis", "経営分析"]];
  function art(id) {
    var S = sim(), r = S.getRecipe(id), st = S.getSet(id);
    return App.itemArt({ id: id, known: !!(r || st), category: st ? "set" : r ? r.category : null });
  }
  function nameOf(id) { var r = sim().getRecipe(id) || sim().getSet(id); return r ? r.name_ja : id; }
  function evalOf(id) { var S = sim(), r = S.getRecipe(id); return r ? S.engine.evaluate(r) : null; }
  function rankOf(id) {
    var S = sim(), st = S.getSet(id);
    if (st) return st.components.map(function (c) { var e = evalOf(c.recipe_version_id); return e ? e.rank : "—"; }).join("・");
    var e = evalOf(id); return e ? e.rank : "—";
  }
  function head(view, title) {
    var h = '<div class="mg-title abs" ' + box(24, 74, 340, 56) + ">" + title + "</div>";
    TABS.forEach(function (t, i) { h += '<button class="mg-tab abs' + (t[0] === view ? " on" : "") + '" ' + box(396 + i * 196, 80, 184, 48) + ' data-go="' + t[0] + '">' + t[1] + "</button>"; });
    return h;
  }
  function allProducts() {
    var S = sim(), ids = [];
    M.recipes.recipes.forEach(function (r) { if (r.id !== "empty_v1") ids.push(r.id); });
    Object.keys(S.state.extraRecipes).forEach(function (k) { ids.push(k); });
    M.recipes.sets.forEach(function (s) { ids.push(s.id); });
    Object.keys(S.state.extraSets).forEach(function (k) { ids.push(k); });
    return ids;
  }
  function status(id) {
    var S = sim(), m = S.state.menu.filter(function (x) { return x.id === id; })[0];
    if (m) return m.active ? "販売中" : "停止中";
    if (S.state.retired[id]) return "廃止";
    return "未登録";
  }
  function draftList() { try { return JSON.parse(localStorage.getItem("bss-recipes") || "[]"); } catch (e) { return []; } }
  function lastSold(id, days) {
    return sim().state.reports.slice(-days).reduce(function (s, r) { return s + (r.products[id] || 0); }, 0);
  }

  /* ---------- UI03 商品一覧 ---------- */
  var P = { cat: "all", sel: null };
  // open UI03 on one product (store screen menu rows, Codex UX review 2026-12-02: the row opened 開発 without the product)
  App.openProduct = function (id) { P.cat = "all"; P.sel = id; App.show("products"); };
  function buildProducts() {
    var S = sim(), h = head("products", "商品一覧");
    var cats = [["all", "すべて"], ["burger", "バーガー"], ["side", "サイド"], ["drink", "ドリンク"], ["dessert", "デザート"], ["set", "セット"], ["draft", "仮保存"]];
    cats.forEach(function (c, i) { h += '<button class="mg-chip abs' + (P.cat === c[0] ? " on" : "") + '" ' + box(36 + i * 132, 146, 122, 40) + ' data-pcat="' + c[0] + '">' + c[1] + "</button>"; });
    h += '<div class="mg-panel abs" ' + box(24, 196, 1130, 734) + '><div class="mg-grid">';
    if (P.cat === "draft") {
      var d = draftList();
      if (!d.length) h += '<p class="mg-empty">仮保存したレシピはありません（バーガー開発の「仮保存」）。</p>';
      d.slice().reverse().forEach(function (r, i) {
        h += '<button class="mg-card" data-draft="' + (d.length - 1 - i) + '">' + App.itemArt({ id: "draft", known: true, category: "burger" }) + "<b>" + esc(r.name) + "</b><em>¥" + yen(r.price) + "</em><small>仮保存・" + (r.score != null ? r.score + "点" : "未試食") + '</small><span class="st draft">仮保存</span></button>';
      });
    } else {
      allProducts().forEach(function (id) {
        var cat = S.itemCategory(id); if (P.cat !== "all" && P.cat !== cat) return;
        var st = status(id), m = S.state.menu.filter(function (x) { return x.id === id; })[0];
        var price = m ? m.price : (S.getRecipe(id) || S.getSet(id)).price_yen, cost = S.itemCost(id);
        h += '<button class="mg-card' + (P.sel === id ? " sel" : "") + '" data-pid="' + id + '">' + art(id) + "<b>" + esc(nameOf(id)) + "</b><em>¥" + yen(price) + "</em><small>粗利 ¥" + yen(price - cost) + "・" + rankOf(id) + '</small><span class="st s-' + st + '">' + st + "</span></button>";
      });
    }
    h += "</div></div>";
    h += '<div class="mg-panel abs" ' + box(1170, 146, 478, 784) + ">" + productDetail() + "</div>";
    $("#view-products").innerHTML = h;
  }
  function productDetail() {
    var S = sim(), id = P.sel;
    var h = '<div class="mg-hd">商品の詳細</div>';
    var acts = '<div class="mg-acts mg-new"><button class="btn-red" data-pa="new-burger">＋ 新規バーガー</button><button class="btn-cream" data-pa="new-side">＋ 新規サイド・ドリンク</button></div>';
    if (!id) return h + '<p class="mg-empty" style="top:90px">左の一覧から商品を選んでください。<br>販売中・停止中・未登録・廃止・仮保存を区別して表示します。</p>' + acts;
    var r = S.getRecipe(id), st = S.getSet(id), cat = S.itemCategory(id), m = S.state.menu.filter(function (x) { return x.id === id; })[0];
    var price = m ? m.price : (r || st).price_yen, cost = S.itemCost(id), e = r ? S.engine.evaluate(r) : null;
    h += '<div class="mg-big">' + art(id) + "</div>";
    h += '<div class="mg-kv"><span>商品名</span><b>' + esc(nameOf(id)) + "</b></div>";
    h += '<div class="mg-kv"><span>カテゴリ</span><b>' + CAT_JA[cat] + (r && r.version ? "（版" + r.version + "）" : "") + "</b></div>";
    h += '<div class="mg-kv"><span>販売価格／原価</span><b>¥' + yen(price) + " ／ ¥" + yen(cost) + "</b></div>";
    h += '<div class="mg-kv"><span>粗利（率）</span><b class="' + (price < cost ? "neg" : "") + '">¥' + yen(price - cost) + "（" + Math.round((price - cost) / price * 100) + "%）</b></div>";
    h += '<div class="mg-kv"><span>試食ランク</span><b>' + (e ? e.rank + "（" + e.display_score + "点）" : rankOf(id) + "（構成品）") + "</b></div>";
    h += '<div class="mg-kv"><span>販売店</span><b>' + (m ? esc(G.storeName()) + (m.active ? "" : "（停止中）") : "—") + "</b></div>";
    h += '<div class="mg-kv"><span>直近7日の販売</span><b>' + lastSold(id, 7) + " 個</b></div>";
    if (S.state.retired[id]) h += '<div class="mg-kv"><span>廃止</span><b>' + S.state.retired[id].day + "日目" + (S.state.retired[id].by ? "（" + esc(nameOf(S.state.retired[id].by)) + "に改版）" : "") + "</b></div>";
    var b = '<div class="mg-acts">';
    if (cat === "burger" && r) b += '<button class="btn-cream" data-pa="copy">複製</button><button class="btn-cream" data-pa="revise"' + (m ? "" : " disabled") + ">改版</button>";
    if (!m) b += '<button class="btn-red" data-pa="add">メニューに追加</button>';
    else b += '<button class="btn-cream" data-pa="retire">廃止</button><button class="btn-cream" data-go="menu">価格・公開</button>';
    return h + b + "</div>" + acts;
  }
  function productAction(a) {
    var S = sim(), id = P.sel;
    if (a === "new-burger") { App.show("recipe"); return; }
    if (a === "new-side") { App.show("product"); return; }
    if (a === "copy" || a === "revise") { App.recipe.load(S.getRecipe(id), a); return; }
    if (a === "add") {
      var r = S.addToMenu(id), cost = S.itemCost(id), price = (S.getRecipe(id) || S.getSet(id)).price_yen;
      if (!r.ok) { App.modal("登録できません", r.reason === "equipment" ? "必要な設備がありません：" + r.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") : r.reason === "locked" ? "未解放の食材を含みます（研究で解放）" : "このレシピは販売できません"); return; }
      App.toast(nameOf(id) + "をメニューに追加しました" + (price < cost ? "（⚠ 原価割れ）" : "")); G.notify(); buildProducts(); return;
    }
    if (a === "retire") {
      var using = S.setsUsing(id).filter(function (k) { return S.state.menu.some(function (x) { return x.id === k && x.active; }); });
      App.confirm("商品を廃止", nameOf(id) + "を販売メニューから外します。過去の売上・日報はそのまま残ります。" + (using.length ? "\nこの商品を含むセットも停止します：" + using.map(nameOf).join("・") : ""), "廃止する", function () {
        var res = S.retireItem(id); App.toast("廃止しました" + (res.stoppedSets.length ? "（セット " + res.stoppedSets.length + "件を停止）" : "")); G.notify(); buildProducts();
      });
    }
  }

  /* ---------- UI14 メニュー・価格 ---------- */
  /* With a second store open, a store dropdown (top right) shows one store's menu. A branch lists every item the main
     store has registered: 公開 puts it on that branch's menu (only items its opening equipment can make), the price is
     chain-wide (changed on the main store's view), 在庫 is how many the branch's own stock can make now. */
  var MN = { store: "main" };
  function liveStores() { var st = sim().state; return st.chain.branches.filter(function (b) { return !(b.closed_from <= st.day); }); }
  function jaEq(s) { return String(s || "").replace(/[a-z_]+/g, function (id) { return App.JA_EQ[id] || id; }); }
  function storeLabel(b) { return (sim().state.chain.branches.indexOf(b) + 2) + "号店"; }
  function storeSelect() {
    var live = liveStores(); if (!live.length) { MN.store = "main"; return ""; }
    if (MN.store !== "main" && !live.some(function (b) { return b.id === MN.store; })) MN.store = "main";
    return '<select class="abs mg-storesel" ' + box(1260, 82, 388, 44) + ' data-mstore aria-label="店舗"><option value="main">本店（' + esc(G.storeName()) + "）</option>" +
      live.map(function (b) { return '<option value="' + b.id + '"' + (b.id === MN.store ? " selected" : "") + ">" + storeLabel(b) + "のメニュー</option>"; }).join("") + "</select>";
  }
  function buildBranchMenu(b) {
    var S = sim(), on = S.branchMenu(b.id), last = b.last || { sold: {} }, h = head("menu", "メニュー・価格") + storeSelect();
    h += '<div class="mg-panel abs" ' + box(24, 146, 1624, 784) + ">";
    h += '<div class="mg-row mg-rowh"><span class="c-img"></span><span class="c-nm">商品（' + storeLabel(b) + "）</span><span class=\"c-cat\">種類</span><span class=\"c-pr\">販売価格</span><span class=\"c-n\">原価</span><span class=\"c-n\">粗利（率）</span><span class=\"c-n\">魅力</span><span class=\"c-n\">前日販売</span><span class=\"c-st\">在庫</span><span class=\"c-eq\">必要設備</span><span class=\"c-pub\">公開</span></div>";
    h += '<div class="mg-rows">';
    S.state.menu.forEach(function (m) {
      var cost = S.itemCost(m.id), gp = m.price - cost, why = S.branchCanSell(m.id), sel = on.indexOf(m.id) >= 0, n = S.branchMakeable(b.id, m.id);
      var eq = S.components(m.id).reduce(function (a, rid) { S.requiredEquipment(rid).forEach(function (e) { if (["worktop", "packaging", "register"].indexOf(e) < 0 && a.indexOf(e) < 0) a.push(e); }); return a; }, []);
      h += '<div class="mg-row' + (sel ? "" : " off") + '"><span class="c-img">' + art(m.id) + '</span><span class="c-nm">' + esc(nameOf(m.id)) + '</span><span class="c-cat">' + CAT_JA[S.itemCategory(m.id)] + "</span>" +
        '<span class="c-pr"><b title="価格はチェーン共通です（本店の画面で変更）">¥' + yen(m.price) + "</b></span>" +
        '<span class="c-n">¥' + yen(cost) + '</span><span class="c-n' + (gp < 0 ? " neg" : "") + '">¥' + yen(gp) + "<small>（" + Math.round(gp / m.price * 100) + "%）</small></span>" +
        '<span class="c-n">' + Math.round(S.appealOf(m, "general")) + '</span><span class="c-n">' + (last.sold[m.id] || 0) + "</span>" +
        '<span class="c-st ' + (n ? "ok" : "ng") + '">' + (n ? "あと" + n + "食" : "品切れ") + '</span><span class="c-eq">' + (eq.map(function (e) { return '<i class="' + (why && why.indexOf(e) >= 0 ? "ng" : "") + '">' + (App.JA_EQ[e] || e) + "</i>"; }).join("") || "—") + "</span>" +
        '<span class="c-pub"><button class="tg' + (sel ? " on" : "") + '" data-bt="' + m.id + '"' + (why && !sel ? ' disabled title="' + esc(jaEq(why)) + '"' : "") + ">" + (sel ? "販売中" : why ? "設備なし" : "停止") + "</button></span></div>";
    });
    h += "</div>";
    var bl = b.last ? "前日：注文 " + b.last.orders + "件・販売 " + (b.last.orders - b.last.stockout) + "件・欠品 " + b.last.stockout + "件・廃棄 ¥" + yen(b.last.waste) + "。" : "";
    h += '<p class="mg-note">' + bl + "支店は開店時の設備（本店の初期設備）で作れる商品だけ販売できます。価格はチェーン共通です。メニューの変更は営業開始前に行えます。食材は「仕入れ」画面で店舗を選んで発注します（自動発注は閉店後に翌日分）。</p></div>";
    $("#view-menu").innerHTML = h;
  }
  function buildMenu() {
    var bsel = MN.store !== "main" && liveStores().filter(function (b) { return b.id === MN.store; })[0];
    if (bsel) return buildBranchMenu(bsel);
    var S = sim(), h = head("menu", "メニュー・価格") + storeSelect();
    h += '<div class="mg-panel abs" ' + box(24, 146, 1624, 784) + ">";
    h += '<div class="mg-row mg-rowh"><span class="c-img"></span><span class="c-nm">商品（' + esc(G.storeName()) + "）</span><span class=\"c-cat\">種類</span><span class=\"c-pr\">販売価格</span><span class=\"c-n\">原価</span><span class=\"c-n\">粗利（率）</span><span class=\"c-n\">魅力</span><span class=\"c-n\">7日販売</span><span class=\"c-st\">在庫</span><span class=\"c-eq\">必要設備</span><span class=\"c-pub\">公開</span></div>";
    h += '<div class="mg-rows">';
    S.state.menu.forEach(function (m) {
      var cost = S.itemCost(m.id), gp = m.price - cost, can = S.canMake(m.id), miss = S.missingEquipment(m.id);
      var eq = S.components(m.id).reduce(function (a, rid) { S.requiredEquipment(rid).forEach(function (e) { if (["worktop", "packaging", "register"].indexOf(e) < 0 && a.indexOf(e) < 0) a.push(e); }); return a; }, []);
      h += '<div class="mg-row' + (m.active ? "" : " off") + '"><span class="c-img">' + art(m.id) + '</span><span class="c-nm">' + esc(nameOf(m.id)) + '</span><span class="c-cat">' + CAT_JA[S.itemCategory(m.id)] + "</span>" +
        '<span class="c-pr"><button data-mp="-50" data-id="' + m.id + '">−</button><input value="' + m.price + '" data-mpi="' + m.id + '" inputmode="numeric"><button data-mp="50" data-id="' + m.id + '">＋</button></span>' +
        '<span class="c-n">¥' + yen(cost) + '</span><span class="c-n' + (gp < 0 ? " neg" : "") + '">¥' + yen(gp) + "<small>（" + Math.round(gp / m.price * 100) + "%）</small></span>" +
        '<span class="c-n">' + Math.round(S.appealOf(m, "general")) + '</span><span class="c-n">' + lastSold(m.id, 7) + "</span>" +
        '<span class="c-st ' + (can ? "ok" : "ng") + '">' + (can ? "販売可" : "品切れ") + '</span><span class="c-eq">' + (eq.map(function (e) { return '<i class="' + (miss.indexOf(e) >= 0 ? "ng" : "") + '">' + (App.JA_EQ[e] || e) + "</i>"; }).join("") || "—") + "</span>" +
        '<span class="c-pub"><button class="tg' + (m.active ? " on" : "") + '" data-mt="' + m.id + '">' + (m.active ? "販売中" : "停止") + "</button></span></div>";
    });
    h += "</div>";
    h += '<p class="mg-note">価格の変更は次に来店するお客さんから反映されます（注文済みの価格は変わりません）。魅力は一般客・現在価格での値。停止した商品は注文候補から外れます。商品の追加は「商品一覧」から。</p></div>';
    $("#view-menu").innerHTML = h;
  }
  function changePrice(id, price) {
    var S = sim(), m = S.state.menu.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    var cost = S.itemCost(id);
    var apply = function () { S.setPrice(id, price); G.notify(); buildMenu(); };
    if (price < cost && m.price >= cost) App.confirm("原価割れの価格", nameOf(id) + "を ¥" + yen(Math.round(price / 10) * 10) + " にすると原価 ¥" + yen(cost) + " を下回ります。", "この価格にする", apply);
    else apply();
  }

  /* ---------- UI06 セット開発 ---------- */
  var SD = { main: null, sides: [], drink: null, price: null, name: "" };
  function setCandidates(cat) {
    var S = sim();
    return Object.keys(Object.assign({}, S.state.extraRecipes)).concat(M.recipes.recipes.map(function (r) { return r.id; })).filter(function (id, i, a) {
      var r = S.getRecipe(id); return a.indexOf(id) === i && r && id !== "empty_v1" && (cat === "side" ? (r.category === "side" || r.category === "dessert") : r.category === cat) && !S.state.retired[id];
    });
  }
  function setDraft() {
    var comps = [];
    if (SD.main) comps.push({ recipe_version_id: SD.main, count: 1 });
    SD.sides.forEach(function (id) { var c = comps.filter(function (x) { return x.recipe_version_id === id; })[0]; if (c) c.count++; else comps.push({ recipe_version_id: id, count: 1 }); });
    if (SD.drink) comps.push({ recipe_version_id: SD.drink, count: 1 });
    return comps;
  }
  function buildSet() {
    var S = sim(), h = head("set", "セット開発");
    function list(cat, label, top, hgt) {
      var out = '<div class="mg-sub">' + label + "</div><div class=\"mg-pick\" style=\"height:" + hgt + 'px">';
      setCandidates(cat).forEach(function (id) {
        var on = cat === "burger" ? SD.main === id : cat === "drink" ? SD.drink === id : SD.sides.indexOf(id) >= 0;
        var cnt = cat === "side" ? SD.sides.filter(function (x) { return x === id; }).length : 0;
        out += '<button class="' + (on ? "on" : "") + '" data-sp="' + cat + '" data-id="' + id + '">' + art(id) + "<span>" + esc(nameOf(id)) + "</span><em>¥" + yen(S.getRecipe(id).price_yen) + "</em>" + (cnt > 1 ? "<b>×" + cnt + "</b>" : "") + "</button>";
      });
      return out + "</div>";
    }
    h += '<div class="mg-panel abs" ' + box(24, 146, 560, 784) + ">" + list("burger", "メイン（1つ必須）", 0, 200) + list("side", "サイド・デザート（0〜2、同じもの2つも可）", 0, 250) + list("drink", "ドリンク（0〜1）", 0, 150) + "</div>";
    var comps = setDraft(), single = comps.reduce(function (s, c) { return s + S.getRecipe(c.recipe_version_id).price_yen * c.count; }, 0);
    var cost = comps.reduce(function (s, c) { return s + S.itemCost(c.recipe_version_id) * c.count; }, 0);
    if (SD.price == null || !comps.length) SD.price = Math.round(single * 0.9 / 10) * 10;
    var gp = SD.price - cost;
    h += '<div class="mg-panel abs mg-stage" ' + box(600, 146, 640, 784) + '><div class="mg-hd">セット内容</div><div class="mg-trio">';
    [SD.main].concat(SD.sides).concat([SD.drink]).forEach(function (id, i) { if (id) h += '<div class="it i' + i + '">' + art(id) + "<span>" + esc(nameOf(id)) + "</span></div>"; });
    if (!SD.main) h += '<p class="mg-empty" style="top:260px">左からメインのバーガーを選んでください</p>';
    h += "</div></div>";
    var appeal = null;
    if (SD.main && comps.length >= 2) {
      var tmp = { id: "__preview", components: comps, price_yen: SD.price, packaging_cost_delta_yen: 0, name_ja: "" };
      appeal = previewAppeal(tmp);
    }
    h += '<div class="mg-panel abs" ' + box(1256, 146, 392, 784) + '><div class="mg-hd">価格と粗利</div>' +
      '<label class="mg-in"><span>セット名</span><input id="set-name" value="' + esc(SD.name || (SD.main ? nameOf(SD.main) + "セット" : "")) + '"></label>' +
      '<div class="mg-kv"><span>単品合計</span><b>¥' + yen(single) + "</b></div>" +
      '<label class="mg-in"><span>セット価格</span><input id="set-price" value="' + SD.price + '" inputmode="numeric"></label>' +
      '<div class="mg-kv"><span>単品合計との差</span><b>' + (comps.length ? "−¥" + yen(single - SD.price) : "—") + "</b></div>" +
      '<div class="mg-kv"><span>原価</span><b>¥' + yen(cost) + "</b></div>" +
      '<div class="mg-kv"><span>粗利（率）</span><b class="' + (gp < 0 ? "neg" : "") + '">¥' + yen(gp) + (SD.price ? "（" + Math.round(gp / SD.price * 100) + "%）" : "") + "</b></div>" +
      '<div class="mg-kv"><span>セット魅力（一般）</span><b>' + (appeal == null ? "—" : Math.round(appeal)) + "</b></div>" +
      '<div class="mg-kv"><span>販売店舗</span><b>' + esc(G.storeName()) + "</b></div>" +
      upgradeBlock() +
      '<p class="mg-note" style="position:static;margin:14px 6px">注文時は全構成品をまとめて引当て、欠品時に一部だけ消費しません。単品とセットは同じ在庫を使います。</p>' +
      '<div class="mg-acts"><button class="btn-cream" data-sa="clear">クリア</button><button class="btn-red" data-sa="register"' + (SD.main && comps.length >= 2 ? "" : " disabled") + ">メニューに登録</button></div></div>";
    $("#view-set").innerHTML = h;
  }
  // set appeal with the same formula as the simulation (scoring contract §5): use appealOf on a temporary menu entry
  function previewAppeal(tmp) {
    return sim().previewSetAppeal(tmp, "general");
  }
  /* §3 version lock: sets keep the component versions they were built with; this lists sets whose components have a
     newer version and makes a new set version after showing the price / cost / equipment difference */
  function upgradeBlock() {
    var S = sim(), ids = S.outdatedSets(); if (!ids.length) return "";
    return '<div class="mg-sub" style="margin-top:10px">旧版の構成品を使うセット</div>' + ids.map(function (id) {
      return '<div class="mg-kv"><span>' + esc(nameOf(id)) + '</span><button class="btn-cream" style="height:30px;font-size:14px;padding:0 10px" data-sa="up" data-id="' + id + '">最新版に更新</button></div>';
    }).join("");
  }
  function upgradeSetUI(id) {
    var S = sim(), u = S.setUpgradeInfo(id); if (!u) return;
    var lines = u.changed.map(function (c) { return nameOf(c.from) + "（v" + ((S.getRecipe(c.from) || {}).version || 1) + "）→ " + nameOf(c.to) + "（v" + ((S.getRecipe(c.to) || {}).version || 1) + "）"; });
    lines.push("価格：¥" + yen(u.price) + "（変更なし）", "原価：¥" + yen(u.cost_before) + " → ¥" + yen(u.cost_after), "必要設備：" + (u.equipment_added.length ? "追加 " + u.equipment_added.map(function (e) { return App.JA_EQ[e] || e; }).join("・") : "変更なし") + (u.missing.length ? "（未設置：" + u.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") + "）" : ""));
    App.confirm("セットを最新版に更新", nameOf(id) + "\n" + lines.join("\n") + "\n新しいセット版を作り、旧版はメニューから外します。", "更新する", function () {
      var r = S.upgradeSet(id);
      if (!r.ok) return App.modal("更新できません", r.reason === "equipment" ? "必要な設備がありません：" + r.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") : r.reason === "latest" ? "すでに最新版です" : "更新できません（" + r.reason + "）");
      App.toast(nameOf(r.id) + "を最新版に更新しました"); G.notify(); buildSet();
    });
  }
  function registerSet() {
    var S = sim(), comps = setDraft(), name = ($("#set-name").value || "").trim() || "オリジナルセット";
    var n = Object.keys(S.state.extraSets).length + 1; while (S.getSet("pset_" + n + "_v1")) n++;
    var cost = comps.reduce(function (s, c) { return s + S.itemCost(c.recipe_version_id) * c.count; }, 0);
    var set = { id: "pset_" + n + "_v1", recipe_id: "pset_" + n, version: 1, name_ja: name, category: "set", price_yen: SD.price, packaging_cost_delta_yen: 0, components: comps };
    App.confirm("セットをメニューに登録", "対象店舗：" + G.storeName() + "\n" + name + "　¥" + yen(SD.price) + "（原価 ¥" + yen(cost) + "）" + (SD.price < cost ? "\n⚠ 原価割れです" : "") + (SD.price > comps.reduce(function (s, c) { return s + S.getRecipe(c.recipe_version_id).price_yen * c.count; }, 0) ? "\n⚠ 単品合計より割高です" : ""), "登録する", function () {
      var r = S.registerSet(set);
      if (!r.ok) { App.modal("登録できません", r.reason === "equipment" ? "必要な設備がありません：" + r.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") : r.reason === "main" ? "メインのバーガーが必要です" : "追加商品が最低1つ必要です"); return; }
      App.toast(name + "を登録しました"); SD = { main: null, sides: [], drink: null, price: null, name: "" }; G.notify(); buildSet();
    });
  }

  /* ---------- UI16 経営分析 ---------- */
  var AN = { days: 7 };
  function buildAnalysis() {
    var S = sim(), h = head("analysis", "経営分析"), reps = S.state.reports.slice(-AN.days);
    h += '<button class="mg-chip abs' + (AN.days === 7 ? " on" : "") + '" ' + box(36, 146, 120, 40) + ' data-an="7">7日</button><button class="mg-chip abs' + (AN.days === 30 ? " on" : "") + '" ' + box(166, 146, 120, 40) + ' data-an="30">30日</button>';
    var rev = 0, prof = 0, vis = 0, done = 0, win = 0;
    reps.forEach(function (r) { rev += r.revenue; prof += r.profit; vis += r.visitors; done += r.completed; if (r.profit > 0) win++; });
    var tiles = [["売上合計", "¥" + yen(rev), ""], ["営業損益（利益）", (prof < 0 ? "−¥" : "¥") + yen(Math.abs(prof)), prof < 0 ? "neg" : "pos"], ["現金残高（資金）", "¥" + yen(S.state.cash), ""], ["黒字日", win + " / " + reps.length + "日", ""], ["平均来店／完了", reps.length ? Math.round(vis / reps.length) + "人／" + Math.round(done / reps.length) + "件" : "—", ""], ["客単価", done ? "¥" + yen(rev / done) : "—", ""]];
    tiles.forEach(function (t, i) { h += '<div class="mg-tile abs" ' + box(310 + i * 223, 140, 213, 76) + "><span>" + t[0] + '</span><b class="' + t[2] + '">' + t[1] + "</b></div>"; });
    h += '<div class="mg-panel abs" ' + box(24, 228, 1050, 420) + '><div class="mg-hd">日別の売上と営業損益（直近' + AN.days + "日）</div>" + chart(reps) + "</div>";
    h += '<div class="mg-panel abs" ' + box(1090, 228, 558, 420) + '><div class="mg-hd">資金の推移（現金）</div>' + cashChart(reps) + '<p class="mg-note" style="position:absolute;left:16px;bottom:8px;right:16px">利益は日報の損益（仕入れは使った分だけ原価）、資金は実際の現金（仕入れ・設備の支払いで減る）。両者は一致しません。</p></div>';
    // product comparison
    var prod = {}; reps.forEach(function (r) { Object.keys(r.products).forEach(function (k) { prod[k] = (prod[k] || 0) + r.products[k]; }); });
    var ids = Object.keys(prod).sort(function (a, b) { return prod[b] - prod[a]; }), tot = ids.reduce(function (s, k) { return s + prod[k]; }, 0);
    h += '<div class="mg-panel abs" ' + box(24, 662, 1050, 268) + '><div class="mg-hd">商品比較（販売数・構成比・推定粗利）</div><div class="mg-bars">';
    ids.slice(0, 6).forEach(function (k) {
      var m = S.state.menu.filter(function (x) { return x.id === k; })[0], price = m ? m.price : 0, gp = (price - S.itemCost(k)) * prod[k];
      h += '<div class="b"><span class="nm">' + esc(nameOf(k)) + '</span><i style="width:' + (tot ? prod[k] / tot * 520 : 0) + 'px"></i><span class="v">' + prod[k] + "個（" + Math.round(prod[k] / tot * 100) + "%）</span><span class=\"g\">粗利 ¥" + yen(gp) + "</span></div>";
    });
    if (!ids.length) h += '<p class="mg-empty" style="top:90px">営業日報がまだありません。営業すると集計されます。</p>';
    h += "</div></div>";
    h += '<div class="mg-panel abs" ' + box(1090, 662, 558, 268) + '><div class="mg-hd">店舗比較' + shareText(S, reps) + '</div><div class="mg-store">' + storeRows(S, reps) + "</div></div>";
    $("#view-analysis").innerHTML = h;
  }
  /* store comparison (M3): own stores by revenue / profit, rivals by completed orders, over the same days */
  function money(v) { return (v < 0 ? "−¥" : "¥") + yen(Math.abs(v)); }
  function shareText(S, reps) {
    var days = {}; reps.forEach(function (r) { days[r.day] = 1; });
    var hs = S.state.chain.history.filter(function (x) { return days[x.day] && x.share != null; });
    return hs.length ? '<small style="margin-left:12px;font-size:15px">市場シェア ' + Math.round(hs.reduce(function (t, x) { return t + x.share; }, 0) / hs.length * 100) + "%</small>" : "";
  }
  function storeRows(S, reps) {
    var C = window.BURGER_MASTER.city, days = {}, dname = {}; reps.forEach(function (r) { days[r.day] = 1; }); C.districts.forEach(function (d) { dname[d.id] = d.name_ja.replace(/・.*/, ""); });
    function distOf(site) { return dname[C.sites.filter(function (x) { return x.id === site; })[0].district_id]; }
    var rev = 0, prof = 0; reps.forEach(function (r) { rev += r.revenue; prof += r.profit - (r.branchProfit || 0); });
    var rows = [[G.storeName(), "売上 ¥" + yen(rev), prof, "本店"]];
    S.state.chain.branches.forEach(function (b, i) {
      var ev = S.state.ledger.filter(function (e) { return e.ref === b.id && days[e.day]; });
      var r2 = ev.filter(function (e) { return e.type === "branch_sales"; }).reduce(function (t, e) { return t + e.cash; }, 0), p2 = ev.filter(function (e) { return e.type !== "store_open"; }).reduce(function (t, e) { return t + e.profit; }, 0);
      var tag = b.closed_from ? (b.closed_from <= S.state.day ? "閉店（" + b.closed_from + "日目）" : "明日閉店") : '<button class="mg-mini" data-staff-store="' + b.id + '">人員 ' + (b.staff || 2) + '人</button> <button class="mg-mini" data-close-store="' + b.id + '">閉店</button>';
      rows.push([(i + 2) + "号店 " + distOf(b.site_id), "売上 ¥" + yen(r2), p2, tag]);
    });
    var h = rows.map(function (r) { return '<div class="r"><b>' + esc(r[0]) + "</b><span>" + r[1] + '</span><span class="' + (r[2] < 0 ? "neg" : "pos") + '">損益 ' + money(r[2]) + '</span><small>' + r[3] + "</small></div>"; }).join("");
    var done = {}; S.state.chain.history.forEach(function (x) { if (days[x.day]) x.stores.forEach(function (p) { done[p[0]] = (done[p[0]] || 0) + p[1]; }); });
    h += S.state.chain.rivals.map(function (r) { return '<div class="r rv"><b>' + esc(r.name_ja) + "</b><span>" + distOf(r.site_id) + "・評判 " + Math.round(r.reputation) + "・価格 " + Math.round((r.priceIndex || 1) * 100) + "%</span><span>完了 " + yen(done[r.id] || 0) + "件</span><small>競合</small></div>"; }).join("");
    return h;
  }
  function chart(reps) {
    if (!reps.length) return '<p class="mg-empty" style="top:160px">営業日報がまだありません。</p>';
    var W = 980, H = 300, x0 = 60, y0 = 340, max = Math.max.apply(null, reps.map(function (r) { return Math.max(r.revenue, Math.abs(r.profit)); }).concat([1000]));
    var bw = (W - x0) / reps.length, sc = (H - 60) / max, s = '<svg class="mg-svg" viewBox="0 0 1040 380">';
    s += '<line x1="' + x0 + '" y1="' + (y0 - 120) + '" x2="' + W + '" y2="' + (y0 - 120) + '" stroke="#8a6a4a" stroke-width="1.5"/>';
    reps.forEach(function (r, i) {
      var x = x0 + i * bw, base = y0 - 120;
      s += '<rect x="' + (x + bw * .12) + '" y="' + (base - r.revenue * sc * .55) + '" width="' + bw * .36 + '" height="' + r.revenue * sc * .55 + '" fill="#e9b949"/>';
      var ph = Math.abs(r.profit) * sc * .55;
      s += '<rect x="' + (x + bw * .5) + '" y="' + (r.profit >= 0 ? base - ph : base) + '" width="' + bw * .36 + '" height="' + ph + '" fill="' + (r.profit >= 0 ? "#3f9a4a" : "#d0453a") + '"/>';
      if (reps.length <= 10 || i % 3 === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (y0 + 16) + '" font-size="14" text-anchor="middle" fill="#3b2414">' + r.day + "日目</text>";
    });
    s += '<text x="' + x0 + '" y="40" font-size="15" fill="#3b2414"><tspan fill="#c99a20">■</tspan> 売上　<tspan fill="#3f9a4a">■</tspan> 営業利益　<tspan fill="#d0453a">■</tspan> 営業損失</text>';
    return s + "</svg>";
  }
  function cashChart(reps) {
    if (!reps.length) return "";
    var vals = reps.map(function (r) { return r.cashEnd; }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = Math.max(1, mx - mn);
    var pts = vals.map(function (v, i) { return (40 + i * (440 / Math.max(1, vals.length - 1))) + "," + (250 - (v - mn) / rg * 180); }).join(" ");
    return '<svg class="mg-svg" viewBox="0 0 520 300" style="top:50px;height:280px"><polyline points="' + pts + '" fill="none" stroke="#2a6db0" stroke-width="4"/>' +
      '<text x="40" y="40" font-size="15" fill="#3b2414">最高 ¥' + yen(mx) + "</text><text x=\"40\" y=\"280\" font-size=\"15\" fill=\"#3b2414\">最低 ¥" + yen(mn) + "</text></svg>";
  }

  /* ---------- wiring ---------- */
  App.init.push(function () {
    ["products", "menu", "set", "analysis"].forEach(function (v) {
      var s = document.getElementById("view-" + v);
      if (!s) { s = document.createElement("section"); s.id = "view-" + v; s.className = "screen view hidden mg-view"; s.dataset.chrome = "dark"; document.getElementById("toast").before(s); }
    });
    $("#view-products").addEventListener("click", function (e) {
      var c = e.target.closest("[data-pcat]"); if (c) { P.cat = c.dataset.pcat; buildProducts(); return; }
      var p = e.target.closest("[data-pid]"); if (p) { P.sel = p.dataset.pid; buildProducts(); return; }
      var d = e.target.closest("[data-draft]"); if (d) { var r = draftList()[+d.dataset.draft]; App.recipe.load({ id: "draft", name_ja: r.name, price_yen: r.price, parts: r.parts }, "draft"); return; }
      var a = e.target.closest("[data-pa]"); if (a && !a.disabled) productAction(a.dataset.pa);
    });
    $("#view-menu").addEventListener("click", function (e) {
      var b = e.target.closest("[data-mp]"); if (b) { var m = sim().state.menu.filter(function (x) { return x.id === b.dataset.id; })[0]; changePrice(m.id, m.price + Number(b.dataset.mp)); return; }
      var bt = e.target.closest("[data-bt]"); if (bt && !bt.disabled) { var on = sim().branchMenu(MN.store).indexOf(bt.dataset.bt) < 0, r = sim().setBranchMenu(MN.store, bt.dataset.bt, on); if (!r.ok) App.toast(jaEq(r.reason)); G.notify(); buildMenu(); return; }
      var t = e.target.closest("[data-mt]"); if (t) { var mm = sim().state.menu.filter(function (x) { return x.id === t.dataset.mt; })[0]; sim().setActive(mm.id, !mm.active); G.notify(); buildMenu(); }
    });
    $("#view-menu").addEventListener("change", function (e) { var s = e.target.closest("[data-mstore]"); if (s) { MN.store = s.value; buildMenu(); return; } var i = e.target.closest("[data-mpi]"); if (i) changePrice(i.dataset.mpi, Number(i.value.replace(/[^\d]/g, "")) || 10); });
    $("#view-set").addEventListener("click", function (e) {
      var p = e.target.closest("[data-sp]");
      if (p) {
        var id = p.dataset.id, cat = p.dataset.sp;
        if (cat === "burger") SD.main = SD.main === id ? null : id;
        else if (cat === "drink") SD.drink = SD.drink === id ? null : id;
        else { var n = SD.sides.filter(function (x) { return x === id; }).length; if (SD.sides.length < 2) SD.sides.push(id); else if (n) SD.sides = SD.sides.filter(function (x) { return x !== id; }); else App.toast("サイドは2つまでです"); if (n === 2) SD.sides = SD.sides.filter(function (x) { return x !== id; }); }
        SD.price = null; buildSet(); return;
      }
      var a = e.target.closest("[data-sa]"); if (!a || a.disabled) return;
      if (a.dataset.sa === "up") return upgradeSetUI(a.dataset.id);
      if (a.dataset.sa === "clear") { SD = { main: null, sides: [], drink: null, price: null, name: "" }; buildSet(); }
      else registerSet();
    });
    $("#view-set").addEventListener("change", function (e) {
      if (e.target.id === "set-price") { SD.price = Math.min(99990, Math.max(10, Math.round((Number(e.target.value.replace(/[^\d]/g, "")) || 0) / 10) * 10)); SD.name = $("#set-name").value; buildSet(); }
      if (e.target.id === "set-name") SD.name = e.target.value;
    });
    $("#view-analysis").addEventListener("click", function (e) {
      var b = e.target.closest("[data-an]"); if (b) { AN.days = +b.dataset.an; buildAnalysis(); return; }
      var sb = e.target.closest("[data-staff-store]");
      if (sb) {
        var id = sb.dataset.staffStore;
        return App.modal("人員の変更", "2号店以降は1人あたり1日75件まで対応し、1人ごとに1日分の人件費（¥1,100×12時間）がかかります。\n営業開始前（計画中）に変更できます。", [["戻る", null, "btn-cream"]].concat([1, 2, 3, 4].map(function (n) {
          return [n + "人", function () { var r = sim().setBranchStaff(id, n); App.toast(r.ok ? "人員を" + r.staff + "人にしました" : r.reason); G.notify(); buildAnalysis(); }, "btn-red"];
        })));
      }
      var c = e.target.closest("[data-close-store]"); if (!c) return;
      App.confirm("閉店の確認", "この店舗を閉店します。翌日から営業せず、区画は空きに戻ります。\n開店費用は戻りません。", "閉店する", function () {
        var r = sim().closeStore(c.dataset.closeStore); App.toast(r.ok ? "閉店手続きをしました" : r.reason); G.notify(); buildAnalysis();
      });
    });
    App.onShow.products = buildProducts; App.onShow.menu = buildMenu; App.onShow.set = buildSet; App.onShow.analysis = buildAnalysis;
    G.on(function () { var v = App.state.view; if (v === "menu" && !document.activeElement.matches("input")) buildMenu(); if (v === "analysis") buildAnalysis(); });
  });
})();
