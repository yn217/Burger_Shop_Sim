/* UI04 バーガー開発: data-driven editor (data/ingredients.json + scoring.js). */
(function () {
  "use strict";
  var M = window.BURGER_MASTER;
  var S = window.BurgerScoring;
  var eng = S.createEngine(M);
  var $ = App.$, el = App.el, esc = App.esc, fmtYen = App.fmtYen;

  /* UI labels/art. Labels follow the mockup where it names the item; otherwise the master name. */
  var LABEL = { bun_plain_top: "バンズ(上)", bun_plain_bottom: "バンズ(下)", bun_sesame_top: "ごまバンズ(上)", bun_sesame_bottom: "ごまバンズ(下)", bun_brioche_top: "ブリオッシュ(上)", bun_brioche_bottom: "ブリオッシュ(下)", bun_donut_top: "ドーナツ(上)", bun_donut_bottom: "ドーナツ(下)", bun_rice_top: "ライス(上)", bun_rice_bottom: "ライス(下)", onion: "赤たまねぎ", demi: "かつめし\nソース", cheddar: "チェダー\nチーズ", beef_patty: "ビーフパティ" };
  var LIST_NAME = { beef_patty: "ビーフパティ", chicken_patty: "チキンパティ", pork_patty: "ポークパティ", wagyu: "和牛パティ", cheddar: "チェダーチーズ", mozzarella: "モッツァレラ", blue_cheese: "ブルーチーズ", onion: "赤たまねぎ", demi: "デミグラスソース", teriyaki: "照り焼きソース", mayo: "マヨネーズ", egg: "目玉焼き", whipped_cream: "ホイップクリーム", chocolate: "チョコソース" };
  /* Temporary ingredient-list/strip art from the mockup; the center stack uses LAYER_ART side sprites below. */
  var ART = { bun_plain_top: "layer_bun_top", bun_plain_bottom: "layer_bun_bottom", bun_sesame_top: "layer_bun_top", bun_sesame_bottom: "layer_bun_bottom", lettuce: "layer_lettuce", cabbage: "layer_lettuce", tomato: "layer_tomato", onion: "layer_onion", demi: "layer_sauce", teriyaki: "layer_sauce", bbq: "layer_sauce", cheddar: "layer_cheddar", beef_patty: "layer_beef_patty", wagyu: "layer_beef_patty", pork_patty: "layer_beef_patty", beef_cutlet: "layer_beef_cutlet", chicken_cutlet: "layer_beef_cutlet", shrimp_cutlet: "layer_beef_cutlet" };
  /* Side-view stack sprites and contact anchors from assets/asset_manifest.layers.json. */
  var LAYER_ART = {
    bun_plain_top: { file: "bun_plain_top_layer.png", h: 166, top: 18, bottom: 148 },
    bun_plain_bottom: { file: "bun_plain_bottom_layer.png", h: 106, top: 24, bottom: 98 },
    beef_patty: { file: "beef_patty_layer.png", h: 89, top: 24, bottom: 65 },
    beef_cutlet: { file: "beef_cutlet_layer.png", h: 96, top: 20, bottom: 76 },
    cheddar: { file: "cheddar_layer.png", h: 42, top: 17, bottom: 25 },
    lettuce: { file: "lettuce_layer.png", h: 53, top: 20, bottom: 33 },
    tomato: { file: "tomato_layer.png", h: 46, top: 16, bottom: 30 },
    onion: { file: "onion_layer.png", h: 63, top: 25, bottom: 38 },
    cabbage: { file: "cabbage_layer.png", h: 48, top: 17, bottom: 31 },
    demi: { file: "demi_layer.png", h: 53, top: 21, bottom: 32, drips: { file: "demi_drips.png", h: 66, top: 8 } },
    pickle: { file: "pickle_layer.png", h: 63, top: 26, bottom: 39 },
    ketchup: { file: "ketchup_layer.png", h: 66, top: 29, bottom: 36 },
    mayo: { file: "mayo_layer.png", h: 66, top: 29, bottom: 36 }
  };
  // every sprite in Codex's ledger uses its own height / anchors (a delivered variant must not borrow the base layer's)
  Object.keys(M.layerAnchors || {}).forEach(function (id) { var a = M.layerAnchors[id], keep = LAYER_ART[id]; LAYER_ART[id] = { file: a.file, h: a.h, top: a.top, bottom: a.bottom, alts: a.alts, poses: a.poses }; if (keep && keep.drips) LAYER_ART[id].drips = keep.drips; });
  // regional stack sprites: placeholder recolours of the base sprite with the same anchors (tools/make_layer_variants.py)
  var LAYER_VARIANT = { local_durum_top: "bun_plain_top", local_durum_bottom: "bun_plain_bottom", shikata_rice_top: "bun_plain_top", shikata_rice_bottom: "bun_plain_bottom", local_blackrice_top: "bun_plain_top", local_blackrice_bottom: "bun_plain_bottom", local_miso_beef: "beef_patty", local_beef_hormone: "beef_patty", local_wagyu_steak: "beef_patty", local_leaf_arugula: "lettuce", local_leaf_mizuna: "lettuce", local_nori: "cheddar", local_miso: "demi", local_neginira: "demi", shikata_fig: "tomato", local_strawberry: "tomato", shikata_fig_jam: "ketchup", local_strawberry_jam: "ketchup",
    bun_brioche_top: "bun_plain_top", bun_brioche_bottom: "bun_plain_bottom", bun_rice_top: "bun_plain_top", bun_rice_bottom: "bun_plain_bottom", chicken_patty: "beef_cutlet", pork_patty: "beef_patty", wagyu: "beef_patty", chicken_cutlet: "beef_cutlet", egg: "cheddar", mozzarella: "cheddar",
    bun_donut_top: "bun_plain_top", bun_donut_bottom: "bun_plain_bottom", bacon: "beef_cutlet", bbq: "demi", hot_sauce: "ketchup", teriyaki: "demi", chocolate: "demi", whipped_cream: "mayo", strawberry: "tomato", local_egg: "cheddar", local_pasta: "onion", local_corn: "cheddar", local_watermelon: "tomato", local_summer_veg: "onion", local_katsumeshi_sauce: "demi", local_marche_sauce: "ketchup" };
  // sesame buns: same shape and colour as the plain bun at stack size, so they share its sprite
  ["top", "bottom"].forEach(function (k) { if (!LAYER_ART["bun_sesame_" + k]) LAYER_ART["bun_sesame_" + k] = LAYER_ART["bun_plain_" + k]; });
  Object.keys(LAYER_VARIANT).forEach(function (id) { var b = LAYER_ART[LAYER_VARIANT[id]]; var real = (M.layerArt || []).indexOf(id) >= 0; if (b && !LAYER_ART[id]) LAYER_ART[id] = { file: id + "_layer.png", dir: real ? null : "placeholder/layers/", h: b.h, top: b.top, bottom: b.bottom }; });
  // regional items that look like a base item reuse its stack sprite until Codex delivers their own (kakogawa_local_foods.md §5)
  [["local_katsumeshi_demi", "demi"], ["local_oval_tomato", "tomato"], ["shikata_beef_cutlet", "beef_cutlet"], ["local_wagyu_patty", "beef_patty"]].forEach(function (a) { if (!LAYER_ART[a[0]]) LAYER_ART[a[0]] = LAYER_ART[a[1]]; });
  /* stage fit (01_burger_development.png): the classic bun is ~435px wide, the whole burger ~418px tall,
     bottom of the bun at y≈438 of the 640×500 stage. Sprites have an 8px transparent margin; bun body = 360 of 512px. */
  // bunW ≈ the mockup's burger width (~500px); fillings nest a little (squash) so the stack stays as flat as the mockup
  var STAGE_FIT = { bunW: 500, maxH: 430, bottom: 448, margin: 8, bunPx: 360, squash: .68, lidDrop: 18 }; // lidDrop: sprite px the open top bun sits lower (25 screen px at full scale, Codex 07:29)
  var EMOJI = { protein: "🍖", cheese: "🧀", vegetable: "🥬", fruit: "🍓", sweet: "🍫", special: "⭐", sauce: "🥫", seasoning: "🧂", bun_top: "🍔", bun_bottom: "🍔" };
  var SPECIFIC_EMOJI = { chicken_patty: "🍗", bacon: "🥓", egg: "🍳", white_fish: "🐟", shrimp_cutlet: "🍤", pickle: "🥒", avocado: "🥑", pineapple: "🍍", strawberry: "🍓", anko: "🫘", whipped_cream: "🍦", chocolate: "🍫", natto: "🫘", takoyaki: "🐙", ketchup: "🍅", mayo: "🥚", tartar: "🥚", hot_sauce: "🌶", salt: "🧂", nori_salt: "🧂", mozzarella: "🧀", blue_cheese: "🧀" };
  var UNLOCK_JA = { R1: "研究R1で解放", R2: "研究R2で解放", R3: "研究R3で解放", R4: "研究R4で解放", R5: "研究R5で解放" };

  var BUNS = [
    { key: "plain", name: "プレーンバンズ" },
    { key: "sesame", name: "ごまバンズ" },
    { key: "brioche", name: "ブリオッシュバンズ" },
    { key: "donut", name: "ドーナツバンズ", emoji: "🍩" },
    { key: "rice", name: "ライスバンズ", emoji: "🍙" },
    // Kakogawa extension buns (kakogawa_local_foods.md §2): separate top / bottom IDs
    { key: "local_durum", name: "デュラム小麦バンズ", emoji: "🍞", top: "local_durum_top", bottom: "local_durum_bottom" },
    { key: "shikata_rice", name: "志方米ライスバンズ", emoji: "🍙", top: "shikata_rice_top", bottom: "shikata_rice_bottom" },
    { key: "local_blackrice", name: "紫黒米ライスバンズ", emoji: "🍙", top: "local_blackrice_top", bottom: "local_blackrice_bottom" }
  ].filter(function (b) { return !b.top || M.ingredients.ingredients.some(function (i) { return i.id === b.top; }); });
  function bunTop(b) { return b.top || "bun_" + b.key + "_top"; }
  function bunBottom(b) { return b.bottom || "bun_" + b.key + "_bottom"; }
  function bunByKey(k) { return BUNS.filter(function (b) { return b.key === k; })[0]; }
  /* ご当地 filter + labels (kakogawa_local_foods.md §5: 食材一覧に「ご当地」フィルタ、由来、季節、仕入れ先、原価) */
  var ORIGIN_JA = { city_production: "市内の生産", city_brand: "市の地域ブランド", city_processing: "市内の加工文化", food_culture: "郷土の食文化", fictional_derivative: "地域食材のゲーム用加工品" };
  function isLocalIng(ing) { return !!ing.origin_type; }
  function localNote(ing) {
    var S = App.game && App.game.sim, sup = S && S.supplierOf(ing.id), sea = S && S.seasonLabel(ing.id);
    return "ご当地：" + (ORIGIN_JA[ing.origin_type] || "") + (ing.origin_note ? "（" + ing.origin_note + "）" : "") + (sea ? "\n季節：" + sea + "のみ仕入れ可" : "") + (sup ? "\n仕入れ先：" + sup.name_ja + "（架空）" : "") + "\n原価：¥" + ing.portion_cost_yen;
  }
  var TABS = [
    { key: "bun", label: "バンズ", art: "tab_buns" },
    { key: "patty", label: "パティ", art: "tab_patty", cats: ["protein"] },
    { key: "veg", label: "野菜", art: "tab_vegetable", cats: ["vegetable", "fruit"] },
    { key: "top", label: "トッピング", art: "tab_topping", cats: ["cheese"] },
    { key: "sauce", label: "ソース", art: "tab_sauce", cats: ["sauce", "seasoning"] },
    { key: "other", label: "その他", art: "tab_other", cats: ["sweet", "special"] }
  ];
  var MAX_FILLINGS = 24;

  /* Default cooking method per ingredient: as used in the reference recipes, else the first allowed. */
  var defaultMethod = {};
  M.recipes.recipes.forEach(function (r) { r.parts.forEach(function (p) { if (!defaultMethod[p.ingredient_id]) defaultMethod[p.ingredient_id] = p.method_id; }); });
  function methodFor(id) { return defaultMethod[id] || eng.ingredient(id).allowed_methods[0]; }
  function part(id, qty) { var ing = eng.ingredient(id); return { ingredient_id: id, quantity: qty || ing.portion_quantity, method_id: methodFor(id) }; }

  /* layers are top → bottom, as the strip shows them. */
  var INITIAL = ["bun_plain_top", "lettuce", "tomato", "onion", "demi", "cheddar", "beef_patty", "beef_cutlet", "bun_plain_bottom"];
  var R = {
    layers: INITIAL.map(function (id) { return part(id); }),
    tab: "bun", info: "product", selected: -1, undo: [], redo: [], price: 740, photo: true, result: null
  };
  var initialSig = JSON.stringify(R.layers);

  function bunFamily() { var id = R.layers[0].ingredient_id, b = BUNS.filter(function (x) { return bunTop(x) === id; })[0]; return b ? b.key : id.replace(/^bun_/, "").replace(/_top$/, ""); }
  function fillings() { return R.layers.length - 2; }
  function recipe() {
    return { category: "burger", style: hasSweetStyle() ? "sweet_burger" : "savory_burger", packaging_cost_yen: 10, parts: R.layers.slice().reverse() };
  }
  function hasSweetStyle() {
    var sweet = 0, savory = 0;
    R.layers.forEach(function (p) { var c = eng.ingredient(p.ingredient_id).category; if (c === "sweet" || c === "fruit") sweet++; if (c === "protein" || c === "cheese") savory++; });
    return sweet > 0 && savory === 0;
  }

  function snapshot() { R.undo.push(JSON.stringify(R.layers)); if (R.undo.length > 50) R.undo.shift(); R.redo = []; }
  function restore(json) { R.layers = JSON.parse(json); R.selected = -1; render(); }
  function undo() { if (!R.undo.length) return App.toast("これ以上戻せません"); R.redo.push(JSON.stringify(R.layers)); restore(R.undo.pop()); }
  function redo() { if (!R.redo.length) return App.toast("やり直す内容がありません"); R.undo.push(JSON.stringify(R.layers)); restore(R.redo.pop()); }

  function addIngredient(id) {
    var ing = eng.ingredient(id);
    if (App.locked(ing)) return App.toast("「" + ing.name_ja + "」は" + UNLOCK_JA[ing.unlock_id] + "されます");
    if (fillings() >= MAX_FILLINGS) return App.toast("具材は24層までです。どれかを外してください");
    snapshot();
    R.layers.splice(1, 0, part(id));   // directly under the top bun (spec §4)
    R.selected = 1;
    render();
  }
  function setBun(fam) {
    var bb = bunByKey(fam), top = bunTop(bb), bottom = bunBottom(bb);
    var ing = eng.ingredient(top);
    if (App.locked(ing)) return App.toast(bb.name + "は" + UNLOCK_JA[ing.unlock_id] + "されます");
    if (bunFamily() === fam) return;
    snapshot();
    R.layers[0] = part(top); R.layers[R.layers.length - 1] = part(bottom);
    render();
  }
  function isBunIndex(i) { return i === 0 || i === R.layers.length - 1; }
  function move(i, d) {
    var j = i + d;
    if (isBunIndex(i) || j <= 0 || j >= R.layers.length - 1) return;
    snapshot();
    var t = R.layers[i]; R.layers[i] = R.layers[j]; R.layers[j] = t; R.selected = j; render();
  }
  function moveTo(from, to) {   // to = insert-before index
    if (isBunIndex(from)) return;
    to = Math.max(1, Math.min(R.layers.length - 1, to));
    if (to === from || to === from + 1) return;
    snapshot();
    var item = R.layers.splice(from, 1)[0];
    if (to > from) to--;
    R.layers.splice(to, 0, item); R.selected = to; render();
  }
  function remove(i) {
    if (isBunIndex(i)) return App.toast("上下のバンズは外せません（種類の変更はバンズタブから）");
    snapshot(); R.layers.splice(i, 1); R.selected = -1; render();
  }
  function duplicate(i) {
    if (isBunIndex(i)) return;
    if (fillings() >= MAX_FILLINGS) return App.toast("具材は24層までです");
    snapshot(); R.layers.splice(i, 0, JSON.parse(JSON.stringify(R.layers[i]))); R.selected = i + 1; render();
  }
  /* 0.5 / 1 / 1.5 / 2 servings for gram/ml items; piece items stay whole (master spec §1). */
  function cycleQty(i) {
    var p = R.layers[i], ing = eng.ingredient(p.ingredient_id);
    if (ing.unit === "piece") return App.toast("個数単位の食材は1個ずつ追加します（複製を使ってください）");
    var steps = ing.category === "sauce" ? [0.5, 1, 2] : [0.5, 1, 1.5, 2];
    var cur = p.quantity / ing.portion_quantity, k = 0;
    for (var s = 0; s < steps.length; s++) if (Math.abs(steps[s] - cur) < 0.01) k = s;
    var next = steps[(k + 1) % steps.length];
    snapshot();
    p.quantity = Math.max(1, Math.floor(ing.portion_quantity * next + 0.5));
    render();
  }
  function servings(p) { var ing = eng.ingredient(p.ingredient_id); var r = p.quantity / ing.portion_quantity; return (Math.round(r * 10) / 10) + "人前"; }

  function art(id) { return (M.art && M.art[id]) || (ART[id] ? "placeholder/" + ART[id] + ".png" : null); }
  var SLAB = { brown: "linear-gradient(180deg,#a8683a,#6e3c1c)", yellow: "linear-gradient(180deg,#ffd75a,#e8a92a)", white: "linear-gradient(180deg,#fffaf0,#e6dccb)", green: "linear-gradient(180deg,#8fd16a,#4f9a35)", red: "linear-gradient(180deg,#ef5a43,#b52a1d)", orange: "linear-gradient(180deg,#ffa64d,#d9711f)", cream: "linear-gradient(180deg,#f6e2b8,#d9b47a)", purple: "linear-gradient(180deg,#7a4a7e,#3f2140)", dark_green: "linear-gradient(180deg,#3d6b3a,#1f3d1d)" };
  function emoji(id) { var ing = eng.ingredient(id); return SPECIFIC_EMOJI[id] || EMOJI[ing.category] || "🍽"; }
  function pic(id, cls) { var a = art(id); return a ? '<img src="' + a + '" alt="">' : '<span class="emoji ' + (cls || "") + '">' + emoji(id) + "</span>"; }

  /* ---------- render ---------- */
  function renderTabs() {
    var box = $("#ing-tabs"); box.innerHTML = "";
    TABS.forEach(function (t) {
      var b = el("button", "ing-tab" + (t.key === R.tab ? " selected" : ""), '<img src="assets/ui/' + t.art + '.png" alt="">' + esc(t.label));
      b.addEventListener("click", function () { R.tab = t.key; renderTabs(); renderList(); });
      box.appendChild(b);
    });
  }
  function renderList() {
    var list = $("#ing-list"); list.innerHTML = "";
    var present = {}; R.layers.forEach(function (p) { present[p.ingredient_id] = true; });
    var tabIngs = R.tab === "bun" ? BUNS.map(function (b) { return eng.ingredient(bunTop(b)); }) : M.ingredients.ingredients.filter(function (i) { var t = TABS.filter(function (x) { return x.key === R.tab; })[0]; return t.cats.indexOf(i.category) >= 0; });
    var nLocal = tabIngs.filter(isLocalIng).length;
    if (nLocal) {
      var f = el("button", "ing-filter" + (R.localOnly ? " on" : ""), '<span class="box">' + (R.localOnly ? "✓" : "") + '</span>ご当地のみ表示<small>加古川の食材 ' + nLocal + "種</small>");
      f.addEventListener("click", function () { R.localOnly = !R.localOnly; renderList(); list.scrollTop = 0; });
      list.appendChild(f);
    }
    if (R.tab === "bun") {
      var base = eng.ingredient("bun_plain_top").portion_cost_yen + eng.ingredient("bun_plain_bottom").portion_cost_yen;
      BUNS.forEach(function (b) {
        var top = eng.ingredient(bunTop(b)), bot = eng.ingredient(bunBottom(b));
        if (R.localOnly && !isLocalIng(top)) return;
        var diff = top.portion_cost_yen + bot.portion_cost_yen - base;
        var sel = bunFamily() === b.key, locked = App.locked(top);
        var row = el("button", "ing-row" + (sel ? " selected" : "") + (locked ? " locked" : ""));
        var bart = art(bunTop(b));
        row.innerHTML = (bart ? '<img src="' + bart + '" alt="">' : '<span class="emoji">' + b.emoji + "</span>") +
          '<span class="name">' + esc(b.name) + "</span>" +
          (isLocalIng(top) ? '<i class="loc">ご当地</i>' : "") +
          (sel ? '<span class="check">✓</span>' : '<span class="price">' + (locked ? "🔒 " + UNLOCK_JA[top.unlock_id] : diff > 0 ? "+¥" + diff : "±¥0") + "</span>");
        if (isLocalIng(top)) row.title = localNote(top);
        row.addEventListener("click", function () { setBun(b.key); });
        list.appendChild(row);
      });
    } else {
      var tab = TABS.filter(function (t) { return t.key === R.tab; })[0];
      tabIngs.filter(function (i) { return !R.localOnly || isLocalIng(i); }).forEach(function (ing) {
        var locked = App.locked(ing), sel = present[ing.id];
        var row = el("button", "ing-row" + (sel ? " selected" : "") + (locked ? " locked" : ""));
        row.innerHTML = pic(ing.id) + '<span class="name">' + esc(LIST_NAME[ing.id] || ing.name_ja) + "</span>" +
          (isLocalIng(ing) ? '<i class="loc">ご当地</i>' : "") +
          '<span class="price">' + (locked ? "🔒 " + UNLOCK_JA[ing.unlock_id] : "+¥" + ing.portion_cost_yen) + "</span>";
        row.title = (locked ? UNLOCK_JA[ing.unlock_id] : "クリックで上バンズの下に追加") + (isLocalIng(ing) ? "\n" + localNote(ing) : "");
        row.addEventListener("click", function () { addIngredient(ing.id); });
        list.appendChild(row);
      });
    }
    updateScrollThumb();
  }
  function updateScrollThumb() {
    var list = $("#ing-list"), th = $("#ing-thumb");
    var ratio = Math.min(1, list.clientHeight / Math.max(1, list.scrollHeight));
    th.style.height = Math.max(40, 540 * ratio) + "px";
    th.style.top = (540 - Math.max(40, 540 * ratio)) * (list.scrollTop / Math.max(1, list.scrollHeight - list.clientHeight)) + "px";
  }

  var dragFrom = -1;
  function renderStrip() {
    var strip = $("#layer-strip"); strip.innerHTML = "";
    R.layers.forEach(function (p, i) {
      var c = el("div", "layer-cell" + (i === R.selected ? " selected" : ""));
      var label = LABEL[p.ingredient_id] || eng.ingredient(p.ingredient_id).name_ja;
      c.innerHTML = '<div class="ph">' + pic(p.ingredient_id) + '</div><div class="lbl">' + esc(label) + "</div>";
      c.title = eng.ingredient(p.ingredient_id).name_ja + "　" + servings(p) + "（ドラッグで並べ替え）";
      c.draggable = !isBunIndex(i);
      c.addEventListener("click", function (e) { e.stopPropagation(); R.selected = R.selected === i ? -1 : i; renderStrip(); });
      c.addEventListener("dragstart", function (e) { dragFrom = i; c.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); });
      c.addEventListener("dragend", function () { dragFrom = -1; c.classList.remove("dragging"); clearDrop(); });
      c.addEventListener("dragover", function (e) {
        if (dragFrom < 0) return; e.preventDefault(); clearDrop();
        var rect = c.getBoundingClientRect(); var before = e.clientX < rect.left + rect.width / 2;
        var target = before ? i : i + 1;
        var cells = strip.children; if (cells[target]) cells[target].classList.add("drop-before");
        strip.dataset.target = target;
      });
      c.addEventListener("drop", function (e) { e.preventDefault(); var t = Number(strip.dataset.target); clearDrop(); if (dragFrom >= 0) moveTo(dragFrom, t); });
      strip.appendChild(c);
    });
    positionTools();
  }
  function clearDrop() { App.$all(".drop-before").forEach(function (n) { n.classList.remove("drop-before"); }); }
  function positionTools() {
    var tools = $("#layer-tools");
    if (R.selected < 0 || !$("#layer-strip").children[R.selected]) { tools.classList.add("hidden"); return; }
    var cell = $("#layer-strip").children[R.selected];
    var stageRect = $("#stage").getBoundingClientRect(), scale = stageRect.width / 1672;
    var r = cell.getBoundingClientRect();
    var x = (r.left - stageRect.left) / scale + 30, y = (r.top - stageRect.top) / scale - 52;
    tools.classList.remove("hidden");
    tools.style.left = Math.max(520, Math.min(1130 - 260, x - 130)) + "px";
    tools.style.top = y + "px";
    var bun = isBunIndex(R.selected), p = R.layers[R.selected];
    tools.querySelector('[data-tool="up"]').disabled = bun || R.selected <= 1;
    tools.querySelector('[data-tool="down"]').disabled = bun || R.selected >= R.layers.length - 2;
    tools.querySelector('[data-tool="dup"]').disabled = bun;
    tools.querySelector('[data-tool="del"]').disabled = bun;
    var q = tools.querySelector('[data-tool="qty"]'); q.textContent = servings(p); q.disabled = bun;
  }

  var BARS = [ // label, axis index, colour, icon bg
    ["うま味", 0, "linear-gradient(90deg,#c9332a,#e0533d)", "#d2402f", "★"],
    ["コク", 2, "linear-gradient(90deg,#f2a52b,#f7c04a)", "#f0a52c", "♦"],
    ["食べ応え", 1, "linear-gradient(90deg,#d8c62b,#ead93f)", "#c9a52a", "●"],
    ["バランス", 6, "linear-gradient(90deg,#5ba83a,#7dc451)", "#4f9b2f", "✿"]
  ];
  var RADAR = [["ボリューム", 4], ["個性", 3], ["ヘルシー", 5], ["話題性", 7], ["満足感", -1]];

  function renderScore() {
    var res;
    try { res = eng.evaluate(recipe()); } catch (err) { res = null; }
    R.result = res;
    if (!res) { $("#rank-letter").textContent = "—"; $("#rank-score").textContent = "--"; return; }
    $("#rank-letter").textContent = res.rank;
    $("#rank-score").textContent = res.display_score;
    var box = $("#stat-box"); box.innerHTML = "";
    BARS.forEach(function (b, k) {
      var v = S.displayInt(res.axes[b[1]]);
      var row = el("div", "stat-row", '<span class="ic" style="background:' + b[3] + '">' + b[4] + '</span><span class="lb">' + b[0] + '</span><span class="bar"><i style="width:' + v + "%;background:" + b[2] + '"></i></span><span class="v">' + v + "</span>");
      row.style.top = (12 + k * 34.5) + "px";
      row.title = S.AXIS_JA[S.AXES[b[1]]] + " " + res.axes[b[1]].toFixed(1);
      box.appendChild(row);
    });
    // economics
    var cost = res.cost_yen, price = R.price, margin = price - cost;
    $("#recipe-cost").textContent = fmtYen(cost);
    $("#recipe-margin").textContent = fmtYen(margin) + " (" + (price ? (Math.round(margin / price * 1000) / 10).toFixed(1) : "0.0") + "%)";
    $("#recipe-margin").style.color = margin < 0 ? "#b3231c" : "";
    renderRadar(res);
    renderSegments(res);
    renderInfo(res);
  }
  function renderRadar(res) {
    var cx = 122, cy = 96, rad = 57, svg = $("#radar");
    var pts = [], grid = [], h = "";
    RADAR.forEach(function (r, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / 5;
      var v = r[1] < 0 ? res.score : res.axes[r[1]];
      pts.push([cx + Math.cos(a) * rad * v / 100, cy + Math.sin(a) * rad * v / 100]);
      grid.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, a]);
    });
    [1, .66, .33].forEach(function (k) { h += '<polygon points="' + grid.map(function (g) { return (cx + (g[0] - cx) * k) + "," + (cy + (g[1] - cy) * k); }).join(" ") + '" fill="' + (k === 1 ? "#fbf3df" : "none") + '" stroke="#d9c39a" stroke-width="1"/>'; });
    grid.forEach(function (g) { h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + g[0] + '" y2="' + g[1] + '" stroke="#e2cfa8"/>'; });
    h += '<polygon points="' + pts.map(function (p) { return p.join(","); }).join(" ") + '" fill="rgba(247,201,74,.85)" stroke="#e1a11f" stroke-width="2.5"/>';
    grid.forEach(function (g) { h += '<circle cx="' + g[0] + '" cy="' + g[1] + '" r="3.4" fill="#5a3a1e"/>'; });
    var lab = [[122, 26, "middle"], [188, 84, "start"], [178, 182, "middle"], [66, 182, "middle"], [56, 84, "end"]];
    RADAR.forEach(function (r, i) { h += '<text x="' + lab[i][0] + '" y="' + lab[i][1] + '" text-anchor="' + lab[i][2] + '">' + r[0] + "</text>"; });
    svg.innerHTML = h;
  }
  var SEGS = [["student", "学生", "seg_student"], ["family", "ファミリー", "seg_family"], ["worker", "会社員", "seg_worker"], ["local_fan", "ご当地好き", "seg_local"]];
  function segAppeal(res, key) { return eng.appeal(res, R.price, key === "family" ? "general" : key); }
  function renderSegments(res) {
    var row = $("#seg-row"); row.innerHTML = "";
    var vals = SEGS.map(function (s) { return segAppeal(res, s[0]); });
    var best = vals.indexOf(Math.max.apply(null, vals));
    SEGS.forEach(function (s, i) {
      var v = vals[i];
      var mark = v >= 80 ? "◎" : v >= 65 ? "○" : v >= 50 ? "△" : "×";
      var c = el("div", "seg-col" + (i === best && v >= 65 ? " best" : ""), '<img src="placeholder/' + s[2] + '.png" alt=""><div class="nm">' + s[1] + '</div><div class="mk">' + mark + "</div>");
      c.style.left = (i * 122) + "px"; c.title = s[1] + " 魅力 " + v.toFixed(1);
      row.appendChild(c);
      if (i) { var sep = el("div", "seg-sep"); sep.style.left = (i * 122) + "px"; row.appendChild(sep); }
    });
  }
  function renderInfo(res) {
    var box = $("#desc-box");
    if (R.info === "product") {
      var text;
      if (res.tags.indexOf("local") >= 0) text = "加古川名物「かつめし」をイメージした、\nビーフカツと特製デミソースのご当地バーガー。";
      else {
        var main = R.layers.filter(function (p) { var c = eng.ingredient(p.ingredient_id).category; return c === "protein" || c === "cheese"; }).map(function (p) { return eng.ingredient(p.ingredient_id).name_ja; });
        text = (main.length ? main.slice(0, 3).join("・") + "を使った" : "具材を選んで作る") + "オリジナルバーガー。\n" + (res.tags.length ? "特徴：" + res.tags.map(function (t) { return S.TAG_JA[t]; }).join("・") : "具材 " + res.fillings + " 層・高さ " + Math.round(res.height_mm) + "mm");
      }
      box.style.whiteSpace = "pre-line"; box.textContent = text;
    } else if (R.info === "synergy") {
      box.style.whiteSpace = "normal";
      box.innerHTML = res.synergy_hits.length ? res.synergy_hits.map(function (s) { return (s.delta > 0 ? "◎ " : "✕ ") + esc(eng.ingredient(s.a.filter(function (id) { return R.layers.some(function (p) { return p.ingredient_id === id; }); })[0]).name_ja) + "＋" + esc(eng.ingredient(s.b[0]).name_ja) + "　味 " + (s.delta > 0 ? "+" : "") + s.delta; }).join("　") : "相性ボーナスのある組み合わせはまだありません。";
    } else {
      box.style.whiteSpace = "normal";
      box.textContent = SEGS.map(function (s) { return s[1] + " " + Math.round(segAppeal(res, s[0])); }).join("　／　") + "（販売価格 " + fmtYen(R.price) + " 時の魅力）";
    }
  }
  /* a portion that repeats (1.5人前 lettuce = two sheets) should not show the same picture twice: the n-th copy uses the
     layer's alternate sprites (manifest variant "layer_alt") in turn; without one it is drawn mirrored */
  /* filling pose by height in the whole stack (Codex 21:21, user spec): buns excluded; ranks counted from the bottom over
     every filling sheet (a repeated portion counts each sheet). 1 sheet side; otherwise t = rank/(n−1): t ≤ .25 front_down,
     t ≥ .75 front_up, else side — 5 sheets give down, down, side, up, up; 4 give down, side, side, up. A layer without the
     pose sprite keeps its normal (side) look; alt sprites for repeats stay a separate thing. */
  function poseOf(rank, n) { if (n <= 1) return "side"; var t = rank / (n - 1); return t <= 0.25 ? "front_down" : t >= 0.75 ? "front_up" : "side"; }
  function applyPoses(list) { // list is top→bottom, items {art, ing}
    var fill = list.filter(function (x) { return !/^bun_(top|bottom)$/.test(x.ing.category); }), n = fill.length;
    fill.forEach(function (x, k) {
      var pose = poseOf(n - 1 - k, n), base = LAYER_ART[x.ing.id];
      x.pose = pose;
      if (pose !== "side" && base && base.poses && base.poses[pose]) x.art = Object.assign({}, base.poses[pose], { dir: null, alts: null, poses: null, drips: base.drips });
    });
    return list;
  }
  /* paint order: bottom bun, then the top bun, then the fillings bottom-up, so the fillings show in front of the lid's
     rim (Codex 21:02, user screenshot: the top bun hid the lettuce). Returns indexes into the top→bottom list. */
  function paintOrder(list) {
    var idx = []; for (var j = list.length - 1; j >= 0; j--) idx.push(j);
    if (list.length > 2 && list[0].ing.category === "bun_top" && list[list.length - 1].ing.category === "bun_bottom") idx = [list.length - 1, 0].concat(idx.slice(1, -1));
    return idx;
  }
  function repeatLook(art, n) {
    if (!n || !art) return { art: art, flip: false };
    var alts = art.alts || [];
    var looks = [art].concat(alts), selected = looks[n % looks.length];
    return { art: Object.assign({}, selected, { dir: null, alts: null }), flip: Math.floor(n / looks.length) % 2 === 1 };
  }
  function renderStage() {
    var same = JSON.stringify(R.layers) === initialSig;
    var allLayered = R.layers.every(function (p) { return !!LAYER_ART[p.ingredient_id]; });
    $("#stage-photo").classList.toggle("hidden", allLayered || !same);
    var stack = $("#stage-stack"); stack.classList.toggle("hidden", !allLayered && same);
    if (allLayered || !same) {
      stack.innerHTML = '<div class="stage-plate"></div>';
      var expanded = [], occurrenceById = {};
      R.layers.forEach(function (p) {
        var ing = eng.ingredient(p.ingredient_id), count = Math.max(1, Math.round(p.quantity / ing.portion_quantity));
        var id = p.ingredient_id, first = occurrenceById[id] || 0;
        for (var n = 0; n < count; n++) { var lk = repeatLook(LAYER_ART[id] || null, first + n); expanded.push({ id: id, art: lk.art, flip: lk.flip, ing: ing }); }
        occurrenceById[id] = first + count;
      });
      applyPoses(expanded);
      // fillings sit pressed into each other (contact overlap); the buns keep their full height. No sprite: about 5 px/mm (buns), 3 px/mm (fillings)
      function step(x, i) {
        var h = x.art ? Math.max(1, x.art.bottom - x.art.top) : Math.max(10, x.ing.thickness_mm * (/^bun_/.test(x.ing.category) ? 5 : 3));
        var stepPx = i === 0 || i === expanded.length - 1 ? h : h * STAGE_FIT.squash;
        // Thin repeated slices need a little breathing room so two cheeses/pickles do not collapse into one edge.
        if (i + 1 < expanded.length && expanded[i + 1].id === x.id && h <= 16) {
          stepPx += x.id === "cheddar" ? 20 : x.id === "pickle" ? 16 : 12;
        }
        return stepPx;
      }
      var rawHeight = expanded.reduce(function (sum, x, i) { return sum + step(x, i); }, 0);
      var head = expanded[0].art ? expanded[0].art.top - STAGE_FIT.margin : 0; // visible part of the top bun above its anchor
      var scale = Math.min(STAGE_FIT.bunW / STAGE_FIT.bunPx, STAGE_FIT.maxH / (rawHeight + head)), canvasW = 512 * scale, currentAnchor = 0;
      expanded.forEach(function (x, i) {
        // The open-lid upper-bun pose drops the bun toward the filling so its underside meets the back edge of lettuce.
        // Keep the stack anchors unchanged: only the visible top-bun sprite moves, as in the approved UI04 fit preview.
        var lidDrop = i === 0 && x.ing.category === "bun_top" && expanded.length > 1 ? STAGE_FIT.lidDrop * scale : 0; // scales with the stack
        x.top = currentAnchor - (x.art ? x.art.top : 0) * scale + lidDrop;
        currentAnchor += step(x, i) * scale;
      });
      var yOffset = STAGE_FIT.bottom - currentAnchor, xOffset = (640 - canvasW) / 2;
      // Paint the bottom bun, the top bun, then the fillings upward (paintOrder) so each filling shows over the lid's rim.
      paintOrder(expanded).forEach(function (j) {
        var layer = expanded[j], node;
        if (layer.art) {
          node = el("img", "stk"); node.src = (layer.art.dir || "assets/ingredients/") + layer.art.file; node.alt = eng.ingredient(layer.id).name_ja;
          node.style.width = canvasW + "px"; node.style.height = layer.art.h * scale + "px";
          node.style.left = xOffset + "px"; node.style.top = (yOffset + layer.top) + "px"; node.style.position = "absolute"; node.style.objectFit = "contain"; node.style.marginTop = "0px";
          if (layer.flip) node.style.transform = "scaleX(-1)";
          stack.appendChild(node);
          if (layer.art.drips) {
            var drips = el("img", "stk"); drips.src = "assets/ingredients/" + layer.art.drips.file; drips.alt = "";
            drips.style.width = canvasW + "px"; drips.style.height = layer.art.drips.h * scale + "px";
            drips.style.left = xOffset + "px"; drips.style.top = (yOffset + layer.top + (layer.art.top - layer.art.drips.top) * scale) + "px";
            drips.style.position = "absolute"; drips.style.objectFit = "contain"; drips.style.marginTop = "0px"; drips.style.pointerEvents = "none";
            stack.appendChild(drips);
          }
        } else {
          // no stack sprite yet: a coloured slab in the ingredient's colour (bun dome / flat bottom), sized like the sprites
          var cat = layer.ing.category, isTop = cat === "bun_top", isBot = cat === "bun_bottom", hh = Math.max(14, step(layer, j) * scale + (isTop || isBot ? 0 : 6 * scale));
          var ww = canvasW * (isTop || isBot ? STAGE_FIT.bunPx / 512 : .74);
          node = el("div", "stk slab slab-" + (isTop ? "top" : isBot ? "bottom" : "fill"));
          node.style.position = "absolute"; node.style.left = (xOffset + (canvasW - ww) / 2) + "px"; node.style.top = (yOffset + layer.top) + "px";
          node.style.width = ww + "px"; node.style.height = hh + "px"; node.style.marginTop = "0px"; node.style.background = SLAB[layer.ing.color_tag] || SLAB.cream;
          node.title = layer.ing.name_ja;
          stack.appendChild(node);
        }
      });
      // data_and_persistence_contract.md §2: missing art is shown as an explicit placeholder
      var ph = {}; expanded.forEach(function (x) { if (!x.art || x.art.dir) ph[x.id] = eng.ingredient(x.id).name_ja; });
      var phn = Object.keys(ph).map(function (k) { return ph[k]; });
      if (phn.length) { var tag = el("div", "ph-tag", "仮画像：" + esc(phn.slice(0, 3).join("・")) + (phn.length > 3 ? " ほか" + (phn.length - 3) : "")); tag.title = "正式な積層画像が未納品のため仮表示しています：" + phn.join("・"); stack.appendChild(tag); }
    }
  }
  function render() { renderList(); renderStrip(); renderScore(); renderStage(); }

  /* ---------- actions ---------- */
  function saveRecipe(silent) {
    var data = { name: $("#recipe-name").value, price: R.price, parts: recipe().parts, score: R.result && R.result.display_score, saved_at: new Date().toISOString() };
    try {
      var all = JSON.parse(localStorage.getItem("bss-recipes") || "[]");
      all = all.filter(function (r) { return r.name !== data.name; }); all.push(data);
      localStorage.setItem("bss-recipes", JSON.stringify(all));
    } catch (e) { /* storage unavailable */ }
    if (!silent) App.toast("「" + data.name + "」を仮保存しました");
  }
  function register() {
    var res = R.result; if (!res) return;
    var warn = R.price < res.cost_yen ? "\n⚠ 販売価格が原価（" + fmtYen(res.cost_yen) + "）を下回っています。" : "";
    var sim = App.game.sim, n = Object.keys(sim.state.extraRecipes).length + 1;
    while (sim.getRecipe("custom_" + n + "_v1")) n++;
    var rv = R.revise, ver = rv ? rv.version + 1 : 1, rid = rv ? rv.recipe_id : "custom_" + n;
    while (rv && sim.getRecipe(rid + "_v" + ver)) ver++;
    var rec = { id: rid + "_v" + ver, recipe_id: rid, version: ver, name_ja: $("#recipe-name").value, category: "burger", style: recipe().style, template_id: null, price_yen: R.price, packaging_cost_yen: 10, parts: recipe().parts };
    var hitSets = rv ? sim.setsUsing(rv.id).filter(function (k) { return sim.state.menu.some(function (m) { return m.id === k && m.active; }); }) : [];
    if (hitSets.length) warn += "\n⚠ 旧版を含むセットは販売停止になります：" + hitSets.map(function (k) { return sim.getSet(k).name_ja; }).join("・") + "（新しい版でセットを作り直してください）";
    App.confirm(rv ? "改版して販売" : "販売メニューに登録", (rv ? "「" + rv.name + "」（版" + rv.version + "）を版" + ver + "に置き換えます。過去の売上履歴は残ります。\n" : "") + "対象店舗：" + App.game.storeName() + "\n販売価格：" + fmtYen(R.price) + "　原価：" + fmtYen(res.cost_yen) + warn, "登録する", function () {
      saveRecipe(true);
      var r = sim.registerRecipe(rec, rv ? rv.id : null);
      if (r.ok) R.revise = null;
      if (!r.ok) return App.toast(r.reason === "locked" ? "未解放の食材を含むため販売できません" : "必要な設備がありません：" + (r.missing || []).map(function (e) { return App.JA_EQ[e] || e; }).join("、"));
      App.game.notify();
      App.toast("「" + rec.name_ja + "」を販売メニューに登録しました（明日の営業から反映）" + (r.stoppedSets && r.stoppedSets.length ? "／セット " + r.stoppedSets.length + "件を停止" : ""));
    });
  }
  function compare() {
    var all = []; try { all = JSON.parse(localStorage.getItem("bss-recipes") || "[]"); } catch (e) { }
    var res = R.result;
    var refs = M.recipes.recipes.filter(function (r) { return r.category === "burger"; }).map(function (r) { var x = eng.evaluate(r); return r.name_ja + "　" + x.display_score + "点 " + x.rank + "　原価" + fmtYen(x.cost_yen); });
    App.modal("レシピ比較", "いまのレシピ：" + (res ? res.display_score + "点 " + res.rank + "　原価" + fmtYen(res.cost_yen) : "—") + "\n\n" + (all.length ? "保存済み：\n" + all.slice(-3).map(function (r) { return r.name + "　" + (r.score != null ? r.score + "点" : ""); }).join("\n") + "\n\n" : "") + "定番レシピ：\n" + refs.slice(0, 5).join("\n"));
  }

  App.init.push(function () {
    renderTabs(); render();
    $("#ing-list").addEventListener("scroll", updateScrollThumb);
    $("#recipe-price").addEventListener("change", function () {
      var v = Math.round((Number(this.value.replace(/[^\d]/g, "")) || 0) / 10) * 10;
      v = Math.max(10, Math.min(99990, v)); R.price = v; this.value = v; renderScore();
    });
    $("#recipe-name").addEventListener("change", function () { if (!this.value.trim()) this.value = "新作バーガー"; });
    App.$all("[data-info]").forEach(function (b) {
      b.addEventListener("click", function () { R.info = b.dataset.info; App.$all("[data-info]").forEach(function (x) { x.classList.toggle("selected", x === b); }); renderInfo(R.result); });
    });
    $("#layer-tools").addEventListener("click", function (e) {
      var t = e.target.closest("[data-tool]"); if (!t || t.disabled) return; e.stopPropagation();
      var i = R.selected;
      ({ up: function () { move(i, -1); }, down: function () { move(i, 1); }, dup: function () { duplicate(i); }, del: function () { remove(i); }, qty: function () { cycleQty(i); } })[t.dataset.tool]();
    });
    document.addEventListener("click", function (e) {
      if (App.state.view !== "recipe") return;
      if (!e.target.closest("#layer-strip,#layer-tools") && R.selected >= 0) { R.selected = -1; renderStrip(); }
      var a = e.target.closest("[data-action]"); if (!a) return;
      var act = a.dataset.action;
      if (act === "taste") { var gotRp = App.game.sim.recordTasting(recipe().parts); App.tasting(R.result, $("#recipe-name").value, "recipe"); if (gotRp) setTimeout(function () { App.toast("新しい組み合わせを試食：研究ポイント +1"); }, 600); }
      else if (act === "save-recipe") saveRecipe();
      else if (act === "register-recipe") register();
      else if (act === "compare-recipe") compare();
      else if (act === "stage-prev" || act === "stage-next") App.toast("表示を切り替えました（固定視点）");
    });
    document.addEventListener("keydown", function (e) {
      if (App.state.view !== "recipe" || !App.$("#modal").classList.contains("hidden")) return;
      if (e.target.tagName === "INPUT") return;
      var k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); redo(); }
      else if ((k === "delete" || k === "backspace") && R.selected >= 0) { e.preventDefault(); remove(R.selected); }
      else if (k === "escape" && R.selected >= 0) { R.selected = -1; renderStrip(); }
      else if (k === "arrowleft" && R.selected >= 0 && e.altKey) move(R.selected, -1);
      else if (k === "arrowright" && R.selected >= 0 && e.altKey) move(R.selected, 1);
    });
  });
  App.onShow.recipe = function () { renderStrip(); };
  /* UI03 複製・改版: load an existing recipe into the editor (mode "copy" | "revise") */
  function load(rec, mode) {
    R.layers = rec.parts.slice().reverse().map(function (p) { return JSON.parse(JSON.stringify(p)); });
    R.undo = []; R.redo = []; R.selected = -1;
    R.revise = mode === "revise" ? { id: rec.id, recipe_id: rec.recipe_id || rec.id.replace(/_v\d+$/, ""), version: rec.version || 1, name: rec.name_ja } : null;
    $("#recipe-name").value = mode === "copy" ? rec.name_ja + "（コピー）" : rec.name_ja; // "draft": reopen a 仮保存 recipe as is
    R.price = rec.price_yen; $("#recipe-price").value = rec.price_yen;
    render(); App.show("recipe");
    App.toast(mode === "revise" ? "「" + rec.name_ja + "」を改版します（販売登録で新しい版に置き換え）" : mode === "draft" ? "仮保存の「" + rec.name_ja + "」を開きました" : "「" + rec.name_ja + "」を複製しました");
  }
  /* A burger drawn from its stack sprites as one SVG (same anchors / squash as the UI04 stage), for screens that need a
     product picture but have no finished-product photo (regional recipes in the event screens). Bottom-up paint order.
     Returns null when a layer has no sprite. The svg scales to its container (viewBox, meet). */
  function stackSvg(parts) {
    var ex = [], occurrenceById = {};
    for (var i = parts.length - 1; i >= 0; i--) { // parts are bottom→top; the stage list is top→bottom
      var p = parts[i], ing = eng.ingredient(p.ingredient_id), art = LAYER_ART[p.ingredient_id];
      if (!art) return null;
      var c = Math.max(1, Math.round(p.quantity / ing.portion_quantity)), first = occurrenceById[p.ingredient_id] || 0;
      for (var n = 0; n < c; n++) { var lk = repeatLook(art, first + n); ex.push({ art: lk.art, flip: lk.flip, ing: ing }); }
      occurrenceById[p.ingredient_id] = first + c;
    }
    applyPoses(ex);
    function step(x, i) {
      var h = Math.max(1, x.art.bottom - x.art.top), stepPx = i === 0 || i === ex.length - 1 ? h : h * STAGE_FIT.squash;
      if (i + 1 < ex.length && ex[i + 1].ing.id === x.ing.id && h <= 16) {
        stepPx += x.ing.id === "cheddar" ? 20 : x.ing.id === "pickle" ? 16 : 12;
      }
      return stepPx;
    }
    var anchor = 0, minTop = 1e9;
    ex.forEach(function (x, i) { x.top = anchor - x.art.top + (i === 0 && x.ing.category === "bun_top" && ex.length > 1 ? STAGE_FIT.lidDrop : 0); minTop = Math.min(minTop, x.top); anchor += step(x, i); });
    var g = "", bottom = 0;
    paintOrder(ex).forEach(function (j) {
      var x = ex[j], src = (x.art.dir || "assets/ingredients/") + x.art.file;
      g += '<image href="' + src + '" x="0" y="' + (x.top - minTop).toFixed(1) + '" width="512" height="' + x.art.h + '"' + (x.flip ? ' transform="matrix(-1 0 0 1 512 0)"' : "") + "/>";
      bottom = Math.max(bottom, x.top - minTop + x.art.h);
      if (x.art.drips) g += '<image href="assets/ingredients/' + x.art.drips.file + '" x="0" y="' + (x.top - minTop + x.art.top - x.art.drips.top).toFixed(1) + '" width="512" height="' + x.art.drips.h + '"/>';
    });
    var ph = ex.some(function (x) { return x.art.dir; });
    return '<svg class="stack-svg" viewBox="40 0 432 ' + Math.ceil(bottom) + '" preserveAspectRatio="xMidYMid meet"' + (ph ? ' data-ph="1"' : "") + ">" + g + "</svg>";
  }
  App.stackSvg = function (recipeId) { var r = App.game.sim.getRecipe(recipeId); return r && r.category === "burger" ? stackSvg(r.parts) : null; };
  App.recipe = { state: R, recipe: recipe, engine: eng, render: render, saveRecipe: saveRecipe, register: register, load: load, poseOf: poseOf };
})();
