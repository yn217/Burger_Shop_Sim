/* UI05 サイド・ドリンク・デザート開発 — 02_product_development.png (plate + HTML).
   Options follow docs/side_menu_templates.md; cost/score come from scoring.js on the built recipe. */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate;
  var M = window.BURGER_MASTER, S = window.BurgerScoring;
  var eng = App.recipe.engine;
  var RECIPES = {}; M.recipes.recipes.forEach(function (r) { RECIPES[r.id] = r; });

  var TEMPLATES = {
    side: [["フライドポテト", "fries_v1"], ["ナゲット", "nuggets_v1"], ["サラダ", "salad_v1"], ["スープ", "corn_soup_v1"], ["ソーダ", "cola_v1"], ["コーヒー", "coffee_v1"], ["シェイク", "shake_v1"], ["サンデー", "sundae_v1"], ["ドーナツ", "donut_sweet_v1"], ["パイ", "strawberry_pie_v1"]]
  };
  /* 13 editing formats on the mockup's 10 rows (side_menu_templates.md §2, Codex 2026-12-01): clicking the selected row
     again switches to that row's next format. The first row keeps the mockup's fries＋shake combo as its first format. */
  var ROW_FORMATS = [["combo", "side_fries"], ["side_nuggets", "side_rings"], ["side_salad"], ["side_soup"], ["drink_soda", "drink_juice"], ["drink_coffee", "drink_milk"], ["drink_shake"], ["dessert_sundae"], ["dessert_donut"], ["dessert_pie"]];
  var EQ_OF = { toast: "toaster", griddle: "grill", fry: "fryer", pour: "drink_machine", blend: "blender", steam: "soup_warmer", bake: "oven", mix: "worktop", ready: "worktop", raw: "worktop" };
  var POOL = M.recipes.recipes.slice(); (M.extension_packs || []).forEach(function (x) { var rs = (x.recipes && x.recipes.recipes) || x.recipes || []; rs.forEach(function (r) { if (!RECIPES[r.id]) POOL.push(r); }); });
  var BYID = {}; POOL.forEach(function (r) { BYID[r.id] = r; });
  function sim() { return App.game.sim; }
  function fmt() { var f = ROW_FORMATS[P.tpl]; return f[(P.var || 0) % f.length]; }
  function isCombo() { return fmt() === "combo"; }
  function tpl() { return isCombo() ? null : sim().templateById(fmt()); }
  function t0w(c) { return ["サイド", "ドリンク", "デザート"][c].length * 30 + 100 - 70 - 6 - 30; } // right edge offset of a tab's text
  function fmtName(id) { return id === "combo" ? "ポテト＋シェイク" : sim().templateById(id).ja; }
  function ing(id) { return eng.ingredient(id); }
  function unitJa(id) { var u = ing(id).unit; return u === "piece" ? "個" : u === "ml" ? "ml" : "g"; }
  function slotById(T, id) { return T.slots.filter(function (s) { return s.id === id; })[0]; }
  /* editor state per format: main ingredient / quantity / method, picks per slot ([ingredient, quantity]), fries cut */
  var ED = {};
  var FRIES_PRESETS = [["定番", "fries_v1"], ["バケツ", "bucket_fries_v1"], ["チョコ", "choco_fries_v1"], ["かつめし", [["potato", 100], ["beef_cutlet", 1], ["demi", 20]]]];
  function loadParts(T, e, parts) {
    e.main = parts[0][0]; e.mq = parts[0][1]; e.mm = parts[0][2] && T.main.methods.indexOf(parts[0][2]) >= 0 ? parts[0][2] : T.main.methods[0];
    T.slots.forEach(function (s) { e.picks[s.id] = []; });
    parts.slice(1).forEach(function (p) { var s = T.slots.filter(function (s) { return s.ids.indexOf(p[0]) >= 0 && e.picks[s.id].length < s.max; })[0]; if (s) e.picks[s.id].push([p[0], p[1]]); });
  }
  function edInit(T) {
    var e = { main: T.main.ids[0], mq: T.main.start || T.main.min, mm: T.main.methods[0], picks: {}, cut: "thin" };
    T.slots.forEach(function (s) { e.picks[s.id] = []; });
    var b = T.base && RECIPES[T.base];
    if (b) loadParts(T, e, b.parts.map(function (x) { return [x.ingredient_id, x.quantity, x.method_id]; }));
    return e;
  }
  function ed() { var T = tpl(); return ED[T.id] || (ED[T.id] = edInit(T)); }
  function edRecipe(T, e) {
    var b = RECIPES[T.base] || { style: "drink", packaging_cost_yen: 10 };
    var parts = [{ ingredient_id: e.main, quantity: e.mq, method_id: e.mm }];
    T.slots.forEach(function (s) { e.picks[s.id].forEach(function (k) { parts.push({ ingredient_id: k[0], quantity: k[1], method_id: ing(k[0]).allowed_methods[0] }); }); });
    var r = { template_id: T.id, category: T.category, style: b.style, packaging_cost_yen: b.packaging_cost_yen, parts: parts };
    if (T.id === "side_fries") r.cut = e.cut;
    return r;
  }
  function sig(parts) { return parts.map(function (p) { return p.ingredient_id + ":" + p.quantity + ":" + p.method_id; }).sort().join("|"); }
  // a master/pack recipe with exactly these parts (its name, price and picture are used; fries recipes are thin cut)
  function edMatch(T, rec) {
    if (T.id === "side_fries" && rec.cut === "thick") return null;
    var s = sig(rec.parts), hit = POOL.filter(function (r) { return r.template_id === T.id && r.parts && sig(r.parts) === s; })[0];
    return hit ? hit.id : null;
  }
  var NOUN = { cola: "コーラ", melon_soda: "メロンソーダ", cabbage: "キャベツサラダ" };
  function edName(T, e, hit) {
    if (hit) return BYID[hit].name_ja;
    var picks = [];
    // required fillings name the product (イチゴパイ); the shake's required ice does not
    T.slots.forEach(function (s) { if (!s.required || T.category === "dessert") e.picks[s.id].forEach(function (k) { picks.push(ing(k[0]).name_ja); }); });
    var b = RECIPES[T.base], q0 = b && b.parts[0].ingredient_id === e.main ? b.parts[0].quantity : T.main.start || null;
    var noun = (T.id === "side_fries" && e.cut === "thick" ? "ウェッジ" : "") + (NOUN[e.main] && T.main.ids.length > 1 ? NOUN[e.main] : T.noun);
    return (picks.length ? picks.slice(0, 2).join("・") + (picks.length > 2 ? "ほか" : "") : "") + noun + (q0 != null && e.mq !== q0 ? "（" + e.mq + unitJa(e.main) + "）" : "");
  }
  // price: the base product's price plus 2.5× the cost difference, rounded to ¥10 (changeable later in メニュー・価格)
  function edPrice(T, rec, hit) {
    if (hit) return BYID[hit].price_yen;
    var b = RECIPES[T.base], bp = b ? b.price_yen : 200, bc = b ? eng.cost(b) : eng.cost(edRecipe(T, edInit(T)));
    return Math.max(10, Math.min(99990, Math.round((bp + (eng.cost(rec) - bc) * 2.5) / 10) * 10));
  }
  function edNeed(rec) { var a = []; rec.parts.forEach(function (p) { var q = EQ_OF[p.method_id]; if (q && a.indexOf(q) < 0) a.push(q); }); return a; }
  function tplId() { var T = tpl(); return T && T.base ? T.base : "fries_v1"; }
  /* Side (fries) options. Labels follow the mockup; each maps onto master ingredients. */
  var FRIES = {
    cut: [["ウェッジ", "(皮付き)", "thick"], ["細切り", "(ストレート)", "thin"]],
    season: [["スパイシー", "(チリ＆ガーリック)", [["salt", 1], ["hot_sauce", 5]]], ["しお", "(定番)", [["salt", 1]]], ["のり塩", "(研究R1)", [["nori_salt", 2]], "R1"], ["シュガー", "(甘い)", [["sugar", 5]]]],
    sauce: [["チーズソース", "", [["cheddar", 1]]], ["ケチャップ", "", [["ketchup", 10]]], ["BBQソース", "", [["bbq", 10]]], ["デミグラス", "", [["demi", 20]]], ["なし", "", []]]
  };
  var SHAKE = {
    fruit: [["いちご", [["strawberry", 30]]], ["パイン", [["pineapple", 30]]], ["なし", []]],
    cream: [["あり", [["whipped_cream", 30]]], ["なし", []]],
    ice: [["バニラ", 80], ["多め", 120], ["少なめ", 40]],
    sweet: [["やや甘め", 2, 5], ["ふつう", 1, 0], ["甘め", 3, 10], ["控えめ", 0, 0]],
    size: [["Mサイズ", "(420ml)", 200], ["Sサイズ", "(300ml)", 150], ["Lサイズ", "(560ml)", 280]],
    cup: [["クリアカップ", "(ロゴ入り)"], ["紙カップ", "(エコ)"]]
  };
  var P = { cat: 0, tpl: 0, sub: 0, fr: { cut: 0, season: 0, sauce: 0 }, sh: { fruit: 0, cream: 0, ice: 0, sweet: 0, size: 0, cup: 0 }, price: 480 };
  App.productState = P;

  function friesRecipe() {
    var parts = [{ ingredient_id: "potato", quantity: 100, method_id: "fry" }];
    FRIES.season[P.fr.season][2].concat(FRIES.sauce[P.fr.sauce][2]).forEach(function (p) { parts.push({ ingredient_id: p[0], quantity: p[1], method_id: eng.ingredient(p[0]).allowed_methods[0] }); });
    return { category: "side", style: "fried_side", packaging_cost_yen: 8, parts: parts };
  }
  function shakeRecipe() {
    var size = SHAKE.size[P.sh.size][2];
    var parts = [{ ingredient_id: "milk", quantity: size, method_id: "blend" }, { ingredient_id: "vanilla_ice", quantity: SHAKE.ice[P.sh.ice][1], method_id: "ready" }];
    SHAKE.fruit[P.sh.fruit][1].concat(SHAKE.cream[P.sh.cream][1]).forEach(function (p) { parts.push({ ingredient_id: p[0], quantity: p[1], method_id: eng.ingredient(p[0]).allowed_methods[0] }); });
    var sugar = SHAKE.sweet[P.sh.sweet][2]; if (sugar) parts.push({ ingredient_id: "sugar", quantity: sugar, method_id: "ready" });
    return { category: "drink", style: "drink", packaging_cost_yen: 10, parts: parts };
  }
  function current() {
    if (isCombo()) {
      var a = eng.evaluate(friesRecipe()), b = eng.evaluate(shakeRecipe());
      var defaultCombo = P.fr.cut === 0 && P.fr.season === 0 && P.fr.sauce === 0 && P.sh.fruit === 0 && P.sh.cream === 0 && P.sh.ice === 0 && P.sh.sweet === 0 && P.sh.size === 0 && P.sh.cup === 0;
      var shakeLabel = ["いちご", "パイン", "プレーン"][P.sh.fruit] + "シェイク" + (P.sh.cream === 0 ? "・ホイップ" : "");
      var fryLabel = ["スパイシー", "しお", "のり塩", "シュガー"][P.fr.season] + (P.fr.cut === 0 ? "ウェッジ" : "細切り");
      if (P.fr.sauce !== 4) fryLabel += "・" + FRIES.sauce[P.fr.sauce][0];
      return { name: defaultCombo ? "ストロベリーシェイク＆\nスパイシーウェッジポテト" : shakeLabel + "＆\n" + fryLabel + "ポテト", items: [a, b], cost: a.cost_yen + b.cost_yen, score: (a.score + b.score) / 2, combo: true };
    }
    var T = tpl(), e = ed(), rec = edRecipe(T, e), hit = edMatch(T, rec), r = eng.evaluate(rec);
    return { name: edName(T, e, hit), items: [r], cost: r.cost_yen, score: r.score, combo: false, price: edPrice(T, rec, hit), rec: rec, hit: hit, T: T, problems: sim().checkTemplate(rec), need: edNeed(rec) };
  }

  function build() {
    var h = plate("product", 0);
    // Replace the baked-in combo photo with recipe-state-matched transparent product art.
    h += '<div id="pd-hero" style="position:absolute;left:374px;top:207px;width:414px;height:437px;overflow:hidden;border:2px solid #e3bd70;border-radius:12px;background:linear-gradient(145deg,#fff9e9,#f5e5c3);box-shadow:inset 0 1px 5px rgba(119,69,18,.12)"><div id="pd-hero-art" style="position:absolute;left:6px;right:6px;top:112px;bottom:50px;display:flex;align-items:stretch;justify-content:center;gap:4px"></div></div>';
    h += '<img class="abs" ' + box(40, 12, 306, 114) + ' src="placeholder/cut_logo_corner.png" alt="Burger Shop Sim">';
    h += tx(464, 34, 176, 50, "商品開発", "", "font-size:42px;font-weight:900;color:#fff4dc;text-shadow:0 3px 0 #6a0d08");
    h += tx(690, 34, 248, 54, "サイド・ドリンク・デザートの<br>新メニューを開発しよう！", "col c", "font-size:19px;line-height:1.35;font-weight:900;color:#fff4dc;align-items:center;text-shadow:0 2px 0 #6a0d08");
    h += tx(1226, 54, 140, 33, '<span data-bind="cash">' + fmtYen(App.state.cash).replace("¥", "") + "</span>", "r w", "font-size:24px;font-weight:900");
    h += tx(1436, 54, 96, 33, "1,250", "r w", "font-size:24px;font-weight:900");
    h += '<button class="abs" ' + box(1590, 28, 72, 80) + ' data-pact="menu" aria-label="メニュー" style="border-radius:50%"></button>';
    [["サイド", 452], ["ドリンク", 676], ["デザート", 902], ["セット", 1162]].forEach(function (t, i) { h += '<button class="tx abs c" ' + bx(t[1] - 70, 116, t[0].length * 30 + 100, 46, "font-size:32px;font-weight:900;justify-content:flex-end;padding-right:6px;" + (i ? "color:#5a1f0e" : "color:#fff4dc;text-shadow:0 2px 0 #6a0d08")) + ' data-pcat="' + i + '">' + t[0] + "</button>"; });
    h += tx(206, 140, 140, 88, "サイド・ドリンク・<br>デザートの<br>メニューを<br>開発しよう！★", "col c", "font-size:14px;line-height:1.3;font-weight:900;align-items:center");
    h += tx(246, 278, 112, 46, 'テンプレート<small style="font-size:11.5px">(ベースメニュー)</small>', "col c w", "font-size:17px;font-weight:900;align-items:center;line-height:1.2");
    h += '<div id="pd-tpl"></div>';
    h += tx(436, 199, 168, 28, "開発中のメニュー", "w", "font-size:18px;font-weight:900;justify-content:center;align-items:center;background:linear-gradient(180deg,#df4a2e,#a8231a);border-radius:0 16px 16px 0;box-shadow:0 2px 0 #791b14;text-shadow:0 1px 1px #64170f");
    h += tx(384, 246, 322, 82, '<span id="pd-title" style="display:inline-block"></span>', "col", "font-size:31px;font-weight:900;color:#a8231a;line-height:1.08;white-space:pre;transform:rotate(-6deg);transform-origin:0 50%;-webkit-text-stroke:0;text-shadow:2px 2px 0 #fff,-2px -2px 0 #fff,2px -2px 0 #fff,-2px 2px 0 #fff,0 3px 0 #fff");
    h += tx(510, 596, 162, 26, '<span id="pd-badge">サイド＋ドリンク</span>', "c w", "font-size:15px;font-weight:900;background:linear-gradient(180deg,#df4a2e,#a8231a);border-radius:15px;justify-content:center;align-items:center;box-shadow:0 2px 0 #791b14;text-shadow:0 1px 1px #64170f");
    h += tx(954, 198, 200, 34, "レシピカスタマイズ", "w", "font-size:22px;font-weight:900");
    h += '<button class="tx abs col c" ' + bx(874, 248, 130, 46, "align-items:center;font-size:19px;font-weight:900;color:#fff4dc;line-height:1.1") + ' data-psub="0">フライドポテト<small style="font-size:13px">(サイド)</small></button>';
    h += '<button class="tx abs col c" ' + bx(1144, 248, 76, 46, "align-items:center;font-size:19px;font-weight:900;color:#a8231a;line-height:1.1") + ' data-psub="1">シェイク<small style="font-size:13px">(ドリンク)</small></button>';
    [["ポテトの種類", 323], ["シーズニング", 456], ["ソース", 583]].forEach(function (s) { h += tx(836, s[1], 110, 28, s[0], "", "font-size:17px;font-weight:900"); });
    h += tx(1036, 313, 94, 27, "トッピング", "w", "font-size:17px;font-weight:900");
    [["フルーツ", 368], ["ホイップ<br>クリーム", 422], ["アイス<br>クリーム", 482], ["甘さ", 540], ["サイズ", 598], ["容器", 652]].forEach(function (s) { h += tx(1058, s[1] - 20, 66, 40, s[0], "col", "font-size:16px;font-weight:900;line-height:1.1"); });
    h += '<div id="pd-opts"></div>';
    // arrows (click targets over the baked arrow buttons)
    [[806, 372, "cut"], [806, 498, "season"], [806, 625, "sauce"]].forEach(function (a) {
      h += '<button class="abs pd-arrow" ' + box(a[0], a[1], 30, 46) + ' data-popt="' + a[2] + '" data-dir="-1" aria-label="前へ"></button><button class="abs pd-arrow" ' + box(a[0] + 150, a[1], 30, 46) + ' data-popt="' + a[2] + '" data-dir="1" aria-label="次へ"></button>';
    });
    [["fruit", 368], ["cream", 422], ["ice", 482], ["sweet", 540], ["size", 598], ["cup", 652]].forEach(function (a) {
      h += '<button class="abs pd-arrow" ' + box(1126, a[1] - 18, 26, 36) + ' data-popt="' + a[0] + '" data-dir="-1" aria-label="前へ"></button><button class="abs pd-arrow" ' + box(1240, a[1] - 18, 26, 36) + ' data-popt="' + a[0] + '" data-dir="1" aria-label="次へ"></button>';
    });
    h += '<div id="pd-recipe" class="abs pd-recipe hidden" ' + box(796, 236, 486, 472) + '></div>';
    h += tx(1440, 183, 120, 34, "開発結果", "w", "font-size:26px;font-weight:900");
    h += '<div id="pd-result"></div>';
    h += tx(1440, 473, 144, 30, "おすすめ客層", "w", "font-size:24px;font-weight:900");
    h += '<div id="pd-seg"></div>';
    // carousel hit areas over the baked thumbnails
    [0, 1, 2, 3, 4, 5].forEach(function (k) { h += '<button class="abs pd-thumb' + (k === 0 ? " on" : "") + '" ' + box(424 + k * 136, 674, 124, 110) + ' data-pthumb="' + k + '" aria-label="候補' + (k + 1) + '"></button>'; });
    h += '<button class="abs pd-arrow" ' + box(380, 712, 36, 50) + ' data-pthumb="-1" aria-label="前へ"></button><button class="abs pd-arrow" ' + box(1234, 712, 36, 50) + ' data-pthumb="-2" aria-label="次へ"></button>';
    // bottom buttons
    h += '<button class="btn-cream abs" ' + bx(210, 830, 290, 60, "border-radius:30px;font-size:33px;gap:16px") + ' data-pact="preview">👁 プレビュー</button>';
    h += '<button class="btn-cream abs" ' + bx(526, 830, 300, 60, "border-radius:30px;font-size:33px;gap:12px") + ' data-pact="taste">🍴 試食<small style="font-size:18px">(テイストテスト)</small></button>';
    h += '<button class="btn-green abs" ' + bx(858, 828, 298, 62, "border-radius:31px;font-size:31px") + ' data-pact="register">＋ メニューに登録</button>';
    h += '<button class="abs pd-set" ' + bx(1184, 828, 332, 62, "") + ' data-pact="set">🍔 セットを作成</button>';
    h += '<div class="title-footer" style="top:900px;height:41px;background:none"><span class="copy" style="top:6px;color:#fff3df">© 2025 Burger Shop Sim Project / KAKOGAWA GAMES Co., Ltd.　All Rights Reserved.</span><span class="ver" style="left:1340px;top:6px">Ver. 1.0.0</span><span class="bar" style="left:1444px;top:2px;height:30px"></span><span class="key" style="left:1466px;top:2px"><i>A</i>決定</span><span class="key" style="left:1576px;top:2px"><i>B</i>戻る</span></div>';
    var view = App.$("#view-product"); view.innerHTML = h;
    render();
    view.addEventListener("click", function (e) {
      var fm = e.target.closest("[data-pfmt]"); if (fm) { P.var = Number(fm.dataset.pfmt); render(); return; }
      var t = e.target.closest("[data-pcat],[data-ptpl],[data-psub],[data-popt],[data-pthumb],[data-pact],[data-emain],[data-emq],[data-ech],[data-eq],[data-ecut],[data-epre]"); if (!t) return;
      var d = t.dataset;
      if (d.emain || d.emq || d.ech || d.eq || d.ecut || d.epre) return edAct(d);
      if (d.pcat) { var c = Number(d.pcat); if (c === 3) return act("set"); P.cat = c; P.tpl = [0, 4, 7][c]; P.var = 0; render(); }
      else if (d.ptpl) { var nt = Number(d.ptpl), fs = ROW_FORMATS[nt]; if (nt === P.tpl && fs.length > 1) { P.var = ((P.var || 0) + 1) % fs.length; App.toast("編集形式：" + fmtName(fs[P.var]) + "（" + (P.var + 1) + "/" + fs.length + "）"); } else if (nt !== P.tpl) P.var = 0; P.tpl = nt; P.cat = nt >= 7 ? 2 : nt >= 4 ? 1 : 0; render(); }
      else if (d.psub) { P.sub = Number(d.psub); render(); }
      else if (d.popt) { cycle(d.popt, Number(d.dir)); }
      else if (d.pthumb) { var k = Number(d.pthumb); var map = [0, 1, 1, 3, 7, 6]; if (k >= 0) { P.tpl = map[k]; P.var = 0; App.$all(".pd-thumb").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.pthumb) === k); }); render(); } else App.toast("候補リストを切り替えます"); }
      else act(d.pact);
    });
  }
  function cycle(key, dir) {
    var src = FRIES[key] ? FRIES : SHAKE, st = FRIES[key] ? P.fr : P.sh;
    if (!isCombo()) return App.toast("右のレシピ欄で編集してください");
    var n = src[key].length, next = (st[key] + dir + n) % n;
    if (src[key][next][3]) { App.toast(src[key][next][0] + "は研究" + src[key][next][3] + "で解放されます"); next = (next + dir + n) % n; }
    st[key] = next; render();
  }
  function edAct(d) {
    var T = tpl(), e = ed(), S = sim(), nm = function (id) { return ing(id).name_ja; };
    if (d.ecut) e.cut = d.ecut;
    else if (d.epre) { var pr = FRIES_PRESETS[Number(d.epre)][1]; loadParts(T, e, typeof pr === "string" ? RECIPES[pr].parts.map(function (x) { return [x.ingredient_id, x.quantity, x.method_id]; }) : pr); e.cut = "thin"; }
    else if (d.emain) { e.main = d.emain; Object.keys(e.picks).forEach(function (k) { e.picks[k] = e.picks[k].filter(function (x) { return x[0] !== d.emain; }); }); }
    else if (d.emq) {
      var n = e.mq + Number(d.emq) * T.main.step;
      if (n < T.main.min || n > T.main.max) return App.toast(nm(e.main) + "は" + T.main.min + "〜" + T.main.max + unitJa(e.main) + "の範囲です（" + (n > T.main.max ? "上限" : "下限") + "）");
      e.mq = n;
    } else if (d.ech) {
      var a = d.ech.split("|"), s = slotById(T, a[0]), list = e.picks[s.id], i = list.map(function (x) { return x[0]; }).indexOf(a[1]);
      if (i >= 0) list.splice(i, 1);
      else if (!S.isUnlocked(a[1])) return App.toast("🔒 " + nm(a[1]) + "は未解放です" + (ing(a[1]).unlock_id ? "（研究" + ing(a[1]).unlock_id + "で解放）" : ""));
      else if (a[1] === e.main) return App.toast(nm(a[1]) + "は主材で使っています（同じ食材は数量をまとめます）");
      else if (list.length >= s.max) return App.toast(s.ja + "は" + s.max + "種までです");
      else { var rg = S.slotRange(s, a[1]); list.push([a[1], Math.max(rg.min, Math.min(rg.max, ing(a[1]).portion_quantity))]); }
    } else if (d.eq) {
      var b = d.eq.split("|"), s2 = slotById(T, b[0]), pk = e.picks[s2.id].filter(function (x) { return x[0] === b[1]; })[0], r2 = S.slotRange(s2, b[1]);
      var q = Math.round((pk[1] + Number(b[2]) * r2.step) * 100) / 100;
      if (q < r2.min - 1e-9 || q > r2.max + 1e-9) return App.toast(nm(b[1]) + "は" + r2.min + "〜" + r2.max + unitJa(b[1]) + "の範囲です（" + (q > r2.max ? "上限" : "下限") + "）");
      pk[1] = q;
    }
    render();
  }
  function edPanel(cur) {
    var T = cur.T, e = ed(), S = sim(), f = ROW_FORMATS[P.tpl], k = (P.var || 0) % f.length;
    var q = function (id, n) { return (Math.round(n * 100) / 100) + unitJa(id); };
    // a row with two formats shows both as tabs (Codex UX review 2026-12-02: ミルク was only reachable by pressing コーヒー again)
    var h = f.length > 1 ? '<div class="pd-rhd pd-fmts">' + f.map(function (id, j) { return '<button class="pd-fmt' + (j === k ? " on" : "") + '" data-pfmt="' + j + '">' + esc(fmtName(id)) + "</button>"; }).join("") + "</div>"
      : '<div class="pd-rhd">' + esc(T.ja) + "<small>編集形式</small></div>";
    if (T.id === "side_fries") {
      h += '<div class="pd-erow"><b>プリセット<small>切り方</small></b><div class="pd-chips">' + FRIES_PRESETS.map(function (p, i) { return '<button class="pd-chip" data-epre="' + i + '">' + p[0] + "</button>"; }).join("") + '<span class="pd-sep"></span>' + [["細切り", "thin"], ["ウェッジ", "thick"]].map(function (c) { return '<button class="pd-chip' + (e.cut === c[1] ? " on" : "") + '" data-ecut="' + c[1] + '">' + c[0] + "</button>"; }).join("") + "</div></div>";
    }
    h += '<div class="pd-erow"><b>主材<small>必須</small></b><div class="pd-chips">' + (T.main.ids.length > 1 ? T.main.ids.map(function (id) {
      var lock = !S.isUnlocked(id);
      return id === e.main ? '<span class="pd-chip on">' + esc(ing(id).name_ja) + "</span>" : '<button class="pd-chip' + (lock ? " lock" : "") + '"' + (lock ? ' disabled title="未解放"' : ' data-emain="' + id + '"') + ">" + (lock ? "🔒" : "") + esc(ing(id).name_ja) + "</button>";
    }).join("") : '<span class="pd-chip on">' + esc(ing(e.main).name_ja) + "</span>") +
      '<span class="pd-step"><button data-emq="-1" aria-label="減らす">−</button><em>' + q(e.main, e.mq) + '</em><button data-emq="1" aria-label="増やす">＋</button></span><small class="pd-rg">' + T.main.min + "〜" + T.main.max + unitJa(e.main) + (drinkSize(T, cur.rec) ? "・" + drinkSize(T, cur.rec) + "サイズ" : "") + "</small></div></div>";
    T.slots.forEach(function (s) {
      h += '<div class="pd-erow"><b>' + esc(s.ja) + "<small>" + (s.required ? "必須" : "0〜" + s.max + "種") + '</small></b><div class="pd-chips">';
      s.ids.forEach(function (id) {
        var g = ing(id), lock = !S.isUnlocked(id), pk = e.picks[s.id].filter(function (x) { return x[0] === id; })[0];
        if (pk) h += '<span class="pd-chip on"><button data-ech="' + s.id + "|" + id + '" title="外す">' + esc(g.name_ja) + '</button><span class="pd-step"><button data-eq="' + s.id + "|" + id + '|-1" aria-label="減らす">−</button><em>' + q(id, pk[1]) + '</em><button data-eq="' + s.id + "|" + id + '|1" aria-label="増やす">＋</button></span></span>';
        else h += '<button class="pd-chip' + (lock ? " lock" : "") + (id === e.main ? " dis" : "") + '" data-ech="' + s.id + "|" + id + '">' + (lock ? "🔒" : "") + esc(g.name_ja) + "</button>";
      });
      h += "</div></div>";
    });
    h += '<div class="pd-eqrow"><b>必要設備</b>' + cur.need.map(function (x) { var ok = !!S.state.equipment[x]; return '<i class="' + (ok ? "" : "ng") + '">' + (App.JA_EQ[x] || x) + (ok ? "" : "（未設置）") + "</i>"; }).join("") + "</div>";
    var miss = cur.need.filter(function (x) { return !S.state.equipment[x]; });
    if (cur.problems.length || miss.length) h += '<ul class="pd-warn">' + cur.problems.map(function (p) { return "<li>⚠ " + esc(p.ja) + "</li>"; }).join("") + (miss.length ? "<li>⚠ 設備不足のため販売登録できません（" + miss.map(function (x) { return App.JA_EQ[x] || x; }).join("・") + "）</li>" : "") + "</ul>";
    else h += '<p class="pd-ok">✓ 試食・販売登録できます</p>';
    return h;
  }
  function act(k) {
    var cur = current();
    var blocking = cur.problems ? cur.problems.filter(function (p) { return p.code !== "locked"; }) : [];
    if (k === "taste") { if (blocking.length) return App.toast("必須の材料や分量の条件を満たしていないため試食できません"); App.tasting(cur.items[isCombo() ? P.sub : 0], cur.name.replace("\n", ""), "product"); }
    else if (k === "register" && !isCombo()) registerFormat(cur);
    else if (k === "register") {
      var sim = App.game.sim, recs = [];
      if (isCombo()) {
        var n = Object.keys(sim.state.extraRecipes).length + 1;
        var fr = friesRecipe(); recs.push(Object.assign({ id: "custom_" + n + "_v1", recipe_id: "custom_" + n, version: 1, name_ja: "スパイシーウェッジポテト", template_id: "side_fries", price_yen: 300 }, fr));
        var sh = shakeRecipe(); recs.push(Object.assign({ id: "custom_" + (n + 1) + "_v1", recipe_id: "custom_" + (n + 1), version: 1, name_ja: "ストロベリーシェイク", template_id: "drink_shake", price_yen: 380 }, sh));
      } else { var base = RECIPES[tplId()]; recs.push(base); }
      App.confirm("メニューに登録", recs.map(function (r) { return r.name_ja + "　" + fmtYen(r.price_yen) + "　原価 " + fmtYen(eng.cost(r)); }).join("\n"), "登録する", function () {
        var msg = recs.map(function (r) { var res = RECIPES[r.id] ? sim.addToMenu(r.id) : sim.registerRecipe(r); return r.name_ja + "：" + (res.ok ? "登録しました" : res.reason === "equipment" ? "設備不足（" + res.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") + "）" : "登録できません"); });
        App.game.notify(); App.modal("メニュー登録の結果", msg.join("\n"));
      });
    }
    else if (k === "set") App.show("set");
    else if (k === "preview") App.modal("プレビュー", "完成イメージ：" + cur.name.replace("\n", "") + "\n" + cur.items.map(function (r) { return "重量 " + Math.round(r.mass_g) + "g　評価 " + r.display_score + "点 " + r.rank; }).join("\n"));
    else if (k === "menu") App.settings();
  }
  /* save + register one product made in a format: the recipe version is stored with the game (extraRecipes) and goes on
     the menu; an unchanged master/pack recipe is put on the menu as itself */
  function registerFormat(cur) {
    var S = sim(), name = cur.name.replace("\n", "");
    if (cur.problems.length) return App.modal("登録できません", name + "\n" + cur.problems.map(function (p) { return "・" + p.ja; }).join("\n"));
    var miss = cur.need.filter(function (x) { return !S.state.equipment[x]; });
    App.confirm("メニューに登録", name + "　" + fmtYen(cur.price) + "　原価 " + fmtYen(cur.cost) + "\n編集形式：" + cur.T.ja + (miss.length ? "\n⚠ 設備不足：" + miss.map(function (x) { return App.JA_EQ[x] || x; }).join("・") : ""), "登録する", function () {
      var res;
      if (cur.hit && S.getRecipe(cur.hit)) res = S.state.menu.some(function (m) { return m.id === cur.hit; }) ? { ok: false, reason: "dup" } : S.addToMenu(cur.hit);
      else {
        var n = Object.keys(S.state.extraRecipes).length + 1; while (S.getRecipe("custom_" + n + "_v1")) n++;
        res = S.registerRecipe(Object.assign({ id: "custom_" + n + "_v1", recipe_id: "custom_" + n, version: 1, name_ja: name, price_yen: cur.price }, cur.rec));
      }
      App.game.notify();
      App.modal("メニュー登録の結果", name + "：" + (res.ok ? "レシピを保存してメニューに登録しました（販売価格はメニュー・価格画面で変更できます）" : res.reason === "dup" ? "すでにメニューにあります" :
        res.reason === "equipment" ? "設備不足で登録できません（" + res.missing.map(function (x) { return App.JA_EQ[x] || x; }).join("・") + "）" : res.reason === "locked" ? "未解放の食材があるため登録できません" :
        res.reason === "template" ? res.problems.map(function (p) { return p.ja; }).join("、") : "登録できません"));
    });
  }
  function stars(v) { var n = Math.round(v / 20 * 2) / 2; return "★★★★★".slice(0, Math.floor(n)) + (n % 1 ? "★" : "") + "☆☆☆☆☆".slice(0, 5 - Math.ceil(n)); }
  var ART = { fries_v1: "fries_classic.png", bucket_fries_v1: "fries_bucket.png", choco_fries_v1: "fries_chocolate.png", nuggets_v1: "nuggets_bbq.png", onion_rings_v1: "onion_rings.png", salad_v1: "salad_mayo.png", corn_soup_v1: "corn_soup.png",
    cola_v1: "cola.png", orange_v1: "orange_juice.png", melon_v1: "melon_soda.png", coffee_v1: "coffee.png", shake_v1: "shake_strawberry_plain.png", sundae_v1: "sundae.png", donut_sweet_v1: "donut_chocolate.png", strawberry_pie_v1: "strawberry_pie.png" };
  // a picture only when it shows exactly this recipe (Codex: no mismatched images); otherwise the 準備中 card
  function drinkSize(T, rec) {
    if (T.category !== "drink" || T.id === "drink_shake") return null;
    var r = rec.parts[0].quantity / ing(rec.parts[0].ingredient_id).portion_quantity;
    return r <= 0.8 ? "S" : r <= 1.4 ? "M" : "L";
  }
  function heroSrc(cur) {
    if (cur.hit) return ART[cur.hit] ? "assets/products/" + ART[cur.hit] : (M.productArt && M.productArt[cur.hit]) || null;
    var s = sig(cur.rec.parts), P2 = function (a) { return sig(a.map(function (x) { return { ingredient_id: x[0], quantity: x[1], method_id: x[2] }; })); };
    if (cur.T.id === "side_fries" && s === P2([["potato", 100, "fry"], ["salt", 1, "ready"], ["hot_sauce", 5, "ready"], ["cheddar", 1, "ready"]])) return "assets/products/" + (cur.rec.cut === "thick" ? "fries_wedges.png" : "fries_thin.png");
    // non-shake drinks (UI05 drink-art contract, Codex 19:31/20:04): S/M/L follow the main quantity against one standard
    // portion (≤0.8× S, ≤1.4× M, above L). Same recipe as a master drink except the volume → that drink's picture in its
    // own vessel, drawn smaller / larger with an S/M/L badge; anything else stays on the 準備中 card.
    var ds = drinkSize(cur.T, cur.rec);
    // plain milk (no master recipe): Codex's milk_plain_200ml.png for milk only, 200ml as drawn, other volumes scaled
    if (cur.T.id === "drink_milk" && cur.rec.parts.length === 1) return cur.rec.parts[0].quantity === 200 ? "assets/products/milk_plain_200ml.png" : { src: "assets/products/milk_plain_200ml.png", scale: { S: 0.82, M: 1, L: 1.14 }[ds], badge: ds };
    if (ds) {
      var b = POOL.filter(function (r) { return r.template_id === cur.T.id && r.parts[0].ingredient_id === cur.rec.parts[0].ingredient_id && sig([Object.assign({}, cur.rec.parts[0], { quantity: r.parts[0].quantity })].concat(cur.rec.parts.slice(1))) === sig(r.parts); })[0];
      var bsrc = b && (ART[b.id] ? "assets/products/" + ART[b.id] : M.productArt && M.productArt[b.id]);
      if (bsrc) return { src: bsrc, scale: { S: 0.82, M: 1, L: 1.14 }[ds], badge: ds };
    }
    if (cur.T.id === "drink_shake") { var hit = null; [[200, "shake_strawberry.png"], [150, "shake_strawberry_300ml_v3.png"], [280, "shake_strawberry_560ml_v2.png"]].forEach(function (z) { if (s === P2([["milk", z[0], "blend"], ["vanilla_ice", 80, "ready"], ["strawberry", 30, "raw"], ["whipped_cream", 30, "ready"]])) hit = "assets/products/" + z[1]; }); return hit; }
    return null;
  }
  function renderHero() {
    var host = App.$("#pd-hero-art");
    if (!host) return;
    var items = [];
    if (!isCombo()) {
      var cur = current(), hs = heroSrc(cur), src = hs && (hs.src || hs), T = cur.T;
      items.push({ src: src, scale: hs && hs.scale, badge: hs && hs.badge, alt: cur.name.replace("\n", ""), icon: ({ side: "🍟", drink: "🥤", dessert: "🍨" }[T.category]), label: src ? "" : "商品画像準備中" });
    } else {
      var friesReady = P.fr.season === 0 && P.fr.sauce === 0;
      var friesClassic = P.fr.season === 1 && P.fr.sauce === 4 && P.fr.cut === 1;
      var friesSrc = friesReady ? (P.fr.cut === 0 ? "assets/products/fries_wedges.png" : "assets/products/fries_thin.png") : friesClassic ? "assets/products/fries_classic.png" : null;
      var friesAlt = friesClassic ? "塩のみの細切りフライドポテト" : P.fr.cut === 0 ? "スパイシーウェッジポテト チーズソース" : "スパイシー細切りポテト チーズソース";
      items.push({ src: friesSrc, alt: friesAlt, icon: "🍟", label: "ポテト" });
      // strawberry + whip in the standard cup: one picture per size (SHAKE.size order M / S / L; Codex 13:58 — S v2 rejected)
      var shakeReady = P.sh.fruit === 0 && P.sh.cream === 0 && P.sh.cup === 0;
      var SHAKE_ART = ["shake_strawberry.png", "shake_strawberry_300ml_v3.png", "shake_strawberry_560ml_v2.png"];
      items.push({ src: shakeReady ? "assets/products/" + SHAKE_ART[P.sh.size] : null, alt: "ホイップクリーム入りストロベリーシェイク" + SHAKE.size[P.sh.size][1], icon: "🥤", label: "シェイク" });
    }
    host.innerHTML = items.map(function (it) {
      if (it.src) return '<div style="position:relative;flex:1;min-width:0;height:100%;display:flex;align-items:center;justify-content:center"><img src="' + it.src + '" alt="' + esc(it.alt) + '" style="display:block;width:100%;height:100%;object-fit:contain;padding:2px' + (it.scale && it.scale !== 1 ? ";transform:scale(" + it.scale + ");transform-origin:50% 100%" : "") + '">' +
        (it.badge ? '<b class="pd-size">' + it.badge + "</b>" : "") + "</div>";
      return '<div style="flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:10px;background:rgba(255,255,255,.44);color:#78532b"><span aria-hidden="true" style="font-size:58px;line-height:1">' + it.icon + '</span><small style="font-size:14px;font-weight:800;text-align:center">' + it.label + '</small></div>';
    }).join("");
  }
  function render() {
    var h = "", rows = [357, 409, 457, 505, 553, 601, 649, 697, 745, 791];
    TEMPLATES.side.forEach(function (t, i) {
      if (i === P.tpl && i !== 0) h += '<div class="abs pd-tplsel" ' + box(198, rows[i] - 22, 168, 44) + "></div>";
      var fsI = ROW_FORMATS[i], lab = i === P.tpl && fsI.length > 1 && (P.var || 0) % fsI.length ? fmtName(fmt()) : t[0];
      h += '<button class="tx abs" ' + bx(248, rows[i] - 17, 116, 34, "font-size:19px;font-weight:900;letter-spacing:-.5px" + (i === 0 ? ";color:#3b2414" : "")) + ' data-ptpl="' + i + '">' + esc(lab) + (fsI.length > 1 ? '<small class="pd-more">' + fsI.length + "形式</small>" : "") + "</button>";
    });
    if (P.cat) { var tabs = [452, 676, 902], w = ["ドリンク", "デザート"][P.cat - 1].length * 32; h += '<div class="abs pd-catmark" ' + box(tabs[P.cat] + 30 + (t0w(P.cat)) - w, 160, w, 6) + "></div>"; }
    App.$("#pd-tpl").innerHTML = h;
    var cur = current();
    // long generated names (set + side + drink) must stay inside the 322×82 hero title box (Codex 08:05)
    var tEl = App.$("#pd-title"), tBox = tEl.parentNode, fs = 31; tEl.textContent = cur.name; tBox.style.fontSize = fs + "px";
    while (fs > 15 && (tEl.offsetHeight > 82 || tEl.offsetWidth > 322)) { fs -= 1; tBox.style.fontSize = fs + "px"; }
    renderHero();
    App.$("#pd-badge").textContent = cur.combo ? "サイド＋ドリンク" : ({ side: "サイド", drink: "ドリンク", dessert: "デザート" }[cur.T.category]);
    App.$all("[data-pcat]").forEach(function (b, i) { b.style.color = i === 0 ? "#fff4dc" : "#5a1f0e"; });
    // options
    var o = "";
    var F = FRIES, fr = P.fr, sh = P.sh;
    o += tx(844, 394, 110, 40, F.cut[fr.cut][0] + '<small style="font-size:12.5px">' + F.cut[fr.cut][1] + "</small>", "col c", "font-size:17px;font-weight:900;align-items:center;line-height:1.1");
    o += tx(844, 514, 120, 44, F.season[fr.season][0] + '<small style="font-size:12px">' + F.season[fr.season][1] + "</small>", "col c", "font-size:18px;font-weight:900;align-items:center;line-height:1.15");
    o += tx(844, 648, 104, 26, F.sauce[fr.sauce][0], "c", "font-size:17px;font-weight:900");
    o += tx(1188, 352, 58, 32, SHAKE.fruit[sh.fruit][0], "c", "font-size:16px;font-weight:900") + tx(1188, 406, 58, 32, SHAKE.cream[sh.cream][0], "c", "font-size:16px;font-weight:900") + tx(1188, 466, 58, 32, SHAKE.ice[sh.ice][0], "c", "font-size:16px;font-weight:900");
    var sw = SHAKE.sweet[sh.sweet];
    o += tx(1152, 522, 94, 22, sw[0], "c", "font-size:15px;font-weight:900") + tx(1152, 544, 94, 18, [0, 1, 2, 3].map(function (k) { return '<i class="pd-dot' + (k < sw[1] ? " on" : "") + '"></i>'; }).join(""), "c", "gap:3px");
    o += tx(1152, 580, 94, 38, SHAKE.size[sh.size][0] + '<small style="font-size:12px">' + SHAKE.size[sh.size][1] + "</small>", "col c", "font-size:15.5px;font-weight:900;align-items:center;line-height:1.15");
    o += tx(1152, 634, 94, 38, SHAKE.cup[sh.cup][0] + '<small style="font-size:12px">' + SHAKE.cup[sh.cup][1] + "</small>", "col c", "font-size:15px;font-weight:900;align-items:center;line-height:1.15");
    App.$("#pd-opts").innerHTML = o;
    App.$("#pd-opts").style.opacity = isCombo() ? 1 : .45;
    // single-recipe templates: the fries/shake controls do not apply, so show what the selected recipe is made of (Codex 08:29)
    var rp = App.$("#pd-recipe");
    rp.classList.toggle("hidden", isCombo());
    if (!isCombo()) { var keep = rp.scrollTop; rp.innerHTML = edPanel(cur); rp.scrollTop = keep; }
    // results
    var price = cur.price || P.price, pop = Math.max(1, Math.min(5, cur.score / 20 + .45));
    var forecast = Math.round(price > 0 ? 40 + cur.score * 1.1 * Math.min(1.4, 600 / price) : 0);
    var r = "";
    [["原価", '<small style="font-size:12px">(1食あたり)</small>', fmtYen(cur.cost)], ["販売価格", "", fmtYen(price)], ["人気度", "", '<span style="color:#e5a00d">★</span> <b style="color:#c4301f;font-size:25px">' + pop.toFixed(1) + '</b><small style="font-size:16px"> / 5.0</small>'], ["販売見込み", '<small style="font-size:14px">(1日)</small>', '約 <b style="font-size:25px">' + forecast + "</b> 食"]].forEach(function (x, i) {
      var y = 240 + i * 41.5; r += tx(1356, y, 130, 30, x[0] + x[1], "", "font-size:18px;font-weight:900") + tx(1486, y, 152, 30, x[2], "r", "font-size:21px;font-weight:900");
    });
    r += tx(1356, 406, 100, 30, "カテゴリ", "", "font-size:18px;font-weight:900");
    var tags = cur.combo ? [["サイド", "#e8762a"], ["ドリンク", "#e8478a"]] : [[App.$("#pd-badge").textContent, "#e8762a"]];
    tags.forEach(function (t, i) { r += '<span class="abs pd-tag" ' + bx(1480 + i * 78, 408, 72, 26, "background:" + t[1]) + ">" + t[0] + "</span>"; });
    App.$("#pd-result").innerHTML = r;
    // segments: appeal from the scoring engine (family uses general weights in M2)
    var main = cur.items[0], segs = [["ファミリー", "general", "お子さまも喜ぶ、<br>定番の組み合わせ!"], ["学生", "student", "ボリュームと<br>満足感が◎!"], ["女性グループ", "general", "いちごの甘さと<br>見た目が大人気!"]];
    var s = "";
    segs.forEach(function (g, i) {
      var y = 555 + i * 75, v = eng.appeal(main, price, g[1]) + (i === 2 && cur.combo ? 6 : 0);
      s += tx(1400, y - 26, 122, 28, g[0], "", "font-size:" + (g[0].length > 4 ? 17 : 19) + "px;font-weight:900;color:#c4301f") + tx(1400, y, 122, 24, stars(v), "", "font-size:18px;color:#e5a00d;letter-spacing:1px");
      s += tx(1520, y - 24, 132, 48, g[2], "col", "font-size:14px;font-weight:900;line-height:1.45");
    });
    App.$("#pd-seg").innerHTML = s;
  }
  App.productRegister = function () { act("register"); };
  App.init.push(build);
})();
