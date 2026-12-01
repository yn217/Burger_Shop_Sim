/* UI05 サイド・ドリンク・デザート開発 — 02_product_development.png (plate + HTML).
   Options follow docs/side_menu_templates.md; cost/score come from scoring.js on the built recipe. */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate;
  var M = window.BURGER_MASTER, S = window.BurgerScoring;
  var eng = App.recipe.engine;
  var RECIPES = {}; M.recipes.recipes.forEach(function (r) { RECIPES[r.id] = r; });

  var TEMPLATES = {
    side: [["フライドポテト", "fries_v1"], ["ナゲット", "nuggets_v1", ["nuggets_v1", "onion_rings_v1", "bucket_fries_v1", "choco_fries_v1"]], ["サラダ", "salad_v1"], ["スープ", "corn_soup_v1"], ["ソーダ", "cola_v1", ["cola_v1", "orange_v1", "melon_v1"]], ["コーヒー", "coffee_v1"], ["シェイク", "shake_v1"], ["サンデー", "sundae_v1"], ["ドーナツ", "donut_sweet_v1"], ["パイ", "strawberry_pie_v1"]]
  };
  /* rows with variants (no extra rows in the mockup): clicking the selected row again cycles them */
  function tplId() { var t = TEMPLATES.side[P.tpl]; return t[2] ? t[2][(P.var || 0) % t[2].length] : t[1]; }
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
    var tpl = TEMPLATES.side[P.tpl];
    if (P.tpl === 0) {
      var a = eng.evaluate(friesRecipe()), b = eng.evaluate(shakeRecipe());
      var defaultCombo = P.fr.cut === 0 && P.fr.season === 0 && P.fr.sauce === 0 && P.sh.fruit === 0 && P.sh.cream === 0 && P.sh.ice === 0 && P.sh.sweet === 0 && P.sh.size === 0 && P.sh.cup === 0;
      var shakeLabel = ["いちご", "パイン", "プレーン"][P.sh.fruit] + "シェイク" + (P.sh.cream === 0 ? "・ホイップ" : "");
      var fryLabel = ["スパイシー", "しお", "のり塩", "シュガー"][P.fr.season] + (P.fr.cut === 0 ? "ウェッジ" : "細切り");
      if (P.fr.sauce !== 4) fryLabel += "・" + FRIES.sauce[P.fr.sauce][0];
      return { name: defaultCombo ? "ストロベリーシェイク＆\nスパイシーウェッジポテト" : shakeLabel + "＆\n" + fryLabel + "ポテト", items: [a, b], cost: a.cost_yen + b.cost_yen, score: (a.score + b.score) / 2, combo: true };
    }
    var rid = tplId(), r = eng.evaluate(RECIPES[rid]);
    return { name: RECIPES[rid].name_ja, items: [r], cost: r.cost_yen, score: r.score, combo: false, price: RECIPES[rid].price_yen };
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
      var t = e.target.closest("[data-pcat],[data-ptpl],[data-psub],[data-popt],[data-pthumb],[data-pact]"); if (!t) return;
      var d = t.dataset;
      if (d.pcat) { var c = Number(d.pcat); if (c === 3) return act("set"); P.cat = c; P.tpl = [0, 4, 7][c]; render(); }
      else if (d.ptpl) { var nt = Number(d.ptpl), vs = TEMPLATES.side[nt][2]; if (nt === P.tpl && vs) { P.var = ((P.var || 0) + 1) % vs.length; App.toast(RECIPES[tplId()].name_ja + "（" + (P.var + 1) + "/" + vs.length + "）"); } else P.var = 0; P.tpl = nt; P.cat = P.tpl >= 7 ? 2 : P.tpl >= 4 ? 1 : 0; render(); }
      else if (d.psub) { P.sub = Number(d.psub); render(); }
      else if (d.popt) { cycle(d.popt, Number(d.dir)); }
      else if (d.pthumb) { var k = Number(d.pthumb); var map = [0, 1, 1, 3, 7, 6]; if (k >= 0) { P.tpl = map[k]; App.$all(".pd-thumb").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.pthumb) === k); }); render(); } else App.toast("候補リストを切り替えます"); }
      else act(d.pact);
    });
  }
  function cycle(key, dir) {
    var src = FRIES[key] ? FRIES : SHAKE, st = FRIES[key] ? P.fr : P.sh;
    if (P.tpl !== 0) return App.toast("このテンプレートはテストキッチン準備中です（定番レシピで評価）");
    var n = src[key].length, next = (st[key] + dir + n) % n;
    if (src[key][next][3]) { App.toast(src[key][next][0] + "は研究" + src[key][next][3] + "で解放されます"); next = (next + dir + n) % n; }
    st[key] = next; render();
  }
  function act(k) {
    var cur = current();
    if (k === "taste") { App.tasting(cur.items[P.tpl === 0 ? P.sub : 0], cur.name.replace("\n", ""), "product"); }
    else if (k === "register") {
      var sim = App.game.sim, recs = [];
      if (P.tpl === 0) {
        var n = Object.keys(sim.state.extraRecipes).length + 1;
        var fr = friesRecipe(); recs.push(Object.assign({ id: "custom_" + n + "_v1", recipe_id: "custom_" + n, version: 1, name_ja: "スパイシーウェッジポテト", template_id: "side_fries", price_yen: 300 }, fr));
        var sh = shakeRecipe(); recs.push(Object.assign({ id: "custom_" + (n + 1) + "_v1", recipe_id: "custom_" + (n + 1), version: 1, name_ja: "ストロベリーシェイク", template_id: "drink_shake", price_yen: 380 }, sh));
      } else { var base = RECIPES[tplId()]; recs.push(base); }
      App.confirm("メニューに登録", recs.map(function (r) { return r.name_ja + "　" + fmtYen(r.price_yen) + "　原価 " + fmtYen(eng.cost(r)); }).join("\n"), "登録する", function () {
        var msg = recs.map(function (r) { var res = RECIPES[r.id] ? sim.addToMenu(r.id) : sim.registerRecipe(r); return r.name_ja + "：" + (res.ok ? "登録しました" : res.reason === "equipment" ? "設備不足（" + res.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") + "）" : "登録できません"); });
        App.game.notify(); App.modal("メニュー登録の結果", msg.join("\n"));
      });
    }
    else if (k === "set") App.modal("セットを作成", "バーガー1個＋サイド0〜2個＋ドリンク0〜1個で組み合わせます。\n例：ハンバーガーセット ¥700（単品合計 ¥830、原価 ¥202）");
    else if (k === "preview") App.modal("プレビュー", "完成イメージ：" + cur.name.replace("\n", "") + "\n" + cur.items.map(function (r) { return "重量 " + Math.round(r.mass_g) + "g　評価 " + r.display_score + "点 " + r.rank; }).join("\n"));
    else if (k === "menu") App.settings();
  }
  function stars(v) { var n = Math.round(v / 20 * 2) / 2; return "★★★★★".slice(0, Math.floor(n)) + (n % 1 ? "★" : "") + "☆☆☆☆☆".slice(0, 5 - Math.ceil(n)); }
  function renderHero() {
    var host = App.$("#pd-hero-art");
    if (!host) return;
    var items = [];
    if (P.tpl === 0) {
      var friesReady = P.fr.season === 0 && P.fr.sauce === 0;
      var friesClassic = P.fr.season === 1 && P.fr.sauce === 4 && P.fr.cut === 1;
      var friesSrc = friesReady ? (P.fr.cut === 0 ? "assets/products/fries_wedges.png" : "assets/products/fries_thin.png") : friesClassic ? "assets/products/fries_classic.png" : null;
      var friesAlt = friesClassic ? "塩のみの細切りフライドポテト" : P.fr.cut === 0 ? "スパイシーウェッジポテト チーズソース" : "スパイシー細切りポテト チーズソース";
      items.push({ src: friesSrc, alt: friesAlt, icon: "🍟", label: "ポテト" });
      // strawberry + whip in the standard cup: one picture per size (SHAKE.size order M / S / L; Codex 13:58 — S v2 rejected)
      var shakeReady = P.sh.fruit === 0 && P.sh.cream === 0 && P.sh.cup === 0;
      var SHAKE_ART = ["shake_strawberry.png", "shake_strawberry_300ml_v3.png", "shake_strawberry_560ml_v2.png"];
      items.push({ src: shakeReady ? "assets/products/" + SHAKE_ART[P.sh.size] : null, alt: "ホイップクリーム入りストロベリーシェイク" + SHAKE.size[P.sh.size][1], icon: "🥤", label: "シェイク" });
    } else if (P.tpl === 6) {
      // The base shake_v1 recipe has strawberry and vanilla ice, but no whipped cream.
      items.push({ src: "assets/products/shake_strawberry_plain.png", alt: "ホイップクリームなしのストロベリーシェイク", icon: "🥤", label: "シェイク" });
    } else if (P.tpl === 1) {
      items.push({ nuggets_v1: { src: "assets/products/nuggets_bbq.png", alt: "BBQディップ付きチキンナゲット5個", icon: "🍗", label: "ナゲット" },
        onion_rings_v1: { src: "assets/products/onion_rings.png", alt: "オニオンリング5個", icon: "🧅", label: "オニオンリング" },
        bucket_fries_v1: { src: "assets/products/fries_bucket.png", alt: "赤いバケツに入った大盛りフライドポテト", icon: "🍟", label: "バケツポテト" },
        choco_fries_v1: { src: "assets/products/fries_chocolate.png", alt: "チョコソースをかけたフライドポテト", icon: "🍟", label: "チョコポテト" } }[tplId()]);
    } else if (P.tpl === 2) {
      items.push({ src: "assets/products/salad_mayo.png", alt: "レタス、キャベツ、トマト、マヨネーズのサラダ", icon: "🥗", label: "サラダ" });
    } else if (P.tpl === 3) {
      items.push({ src: "assets/products/corn_soup.png", alt: "赤いマグに入った150mlコーンスープ", icon: "🥣", label: "コーンスープ" });
    } else if (P.tpl === 4) {
      items.push({ cola_v1: { src: "assets/products/cola.png", alt: "氷入りコーラ250ml", icon: "🥤", label: "コーラ" },
        orange_v1: { src: "assets/products/orange_juice.png", alt: "オレンジジュース250ml", icon: "🍊", label: "オレンジジュース" },
        melon_v1: { src: "assets/products/melon_soda.png", alt: "メロンソーダ250ml", icon: "🥤", label: "メロンソーダ" } }[tplId()]);
    } else if (P.tpl === 5) {
      items.push({ src: "assets/products/coffee.png", alt: "ブラックコーヒー200ml", icon: "☕", label: "コーヒー" });
    } else if (P.tpl === 7) {
      items.push({ src: "assets/products/sundae.png", alt: "チョコソースのバニラサンデー", icon: "🍨", label: "サンデー" });
    } else if (P.tpl === 8) {
      items.push({ src: "assets/products/donut_chocolate.png", alt: "チョコグレーズのドーナツ1個", icon: "🍩", label: "ドーナツ" });
    } else if (P.tpl === 9) {
      items.push({ src: "assets/products/strawberry_pie.png", alt: "いちご入りハンドパイ1個", icon: "🥧", label: "イチゴパイ" });
    } else {
      var rec = RECIPES[tplId()], cat = rec && rec.category;
      items.push({ src: null, alt: "", icon: ({ side: "🍗", drink: "🥤", dessert: "🍨" }[cat] || "🍽️"), label: "商品画像準備中" });
    }
    host.innerHTML = items.map(function (it) {
      if (it.src) return '<div style="flex:1;min-width:0;height:100%;display:flex;align-items:center;justify-content:center"><img src="' + it.src + '" alt="' + esc(it.alt) + '" style="display:block;width:100%;height:100%;object-fit:contain;padding:2px"></div>';
      return '<div style="flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:10px;background:rgba(255,255,255,.44);color:#78532b"><span aria-hidden="true" style="font-size:58px;line-height:1">' + it.icon + '</span><small style="font-size:14px;font-weight:800;text-align:center">' + it.label + '</small></div>';
    }).join("");
  }
  function render() {
    var h = "", rows = [357, 409, 457, 505, 553, 601, 649, 697, 745, 791];
    TEMPLATES.side.forEach(function (t, i) {
      if (i === P.tpl && i !== 0) h += '<div class="abs pd-tplsel" ' + box(198, rows[i] - 22, 168, 44) + "></div>";
      h += '<button class="tx abs" ' + bx(248, rows[i] - 17, 116, 34, "font-size:19px;font-weight:900;letter-spacing:-.5px" + (i === 0 ? ";color:#3b2414" : "")) + ' data-ptpl="' + i + '">' + t[0] + "</button>";
    });
    App.$("#pd-tpl").innerHTML = h;
    var cur = current();
    // long generated names (set + side + drink) must stay inside the 322×82 hero title box (Codex 08:05)
    var tEl = App.$("#pd-title"), tBox = tEl.parentNode, fs = 31; tEl.textContent = cur.name; tBox.style.fontSize = fs + "px";
    while (fs > 15 && (tEl.offsetHeight > 82 || tEl.offsetWidth > 322)) { fs -= 1; tBox.style.fontSize = fs + "px"; }
    renderHero();
    App.$("#pd-badge").textContent = cur.combo ? "サイド＋ドリンク" : ({ side: "サイド", drink: "ドリンク", dessert: "デザート" }[RECIPES[tplId()].category]);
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
    App.$("#pd-opts").style.opacity = P.tpl === 0 ? 1 : .45;
    // single-recipe templates: the fries/shake controls do not apply, so show what the selected recipe is made of (Codex 08:29)
    var rp = App.$("#pd-recipe");
    rp.classList.toggle("hidden", P.tpl === 0);
    if (P.tpl !== 0) {
      var rc = RECIPES[tplId()], vs = TEMPLATES.side[P.tpl][2];
      rp.innerHTML = '<div class="pd-rhd">' + esc(rc.name_ja) + '<small>のレシピ</small></div><ul>' + rc.parts.map(function (x) {
        var g = eng.ingredient(x.ingredient_id), m = (M.recipes.methods || []).filter(function (k) { return k.id === x.method_id; })[0];
        return "<li><span>" + esc(g ? g.name_ja : x.ingredient_id) + "</span><em>" + x.quantity + (g && g.unit === "piece" ? "個" : g && g.unit === "ml" ? "ml" : "g") + (m && m.name_ja ? "・" + esc(m.name_ja) : "") + "</em></li>";
      }).join("") + "</ul><p>" + (vs ? "左の「" + TEMPLATES.side[P.tpl][0] + "」をもう一度押すと " + vs.map(function (id) { return RECIPES[id].name_ja; }).join("／") + " を切り替えられます。<br>" : "") + "分量や具材の調整はテストキッチン準備中（定番レシピで評価します）。</p>";
    }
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
