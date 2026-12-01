/*
 * Burger Shop Sim — M2 single-store operating simulation.
 * Spec: docs/store_operations_and_economy.md, docs/data_and_persistence_contract.md §3–4,
 *       docs/balance_and_playtest.md, docs/scoring_and_identity_contract.md §5.
 * Deterministic: fixed 5 s game ticks, PCG32 with independent streams, stable ID order.
 * Works in the browser (window.BurgerSim) and Node (module.exports). Needs scoring.js.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./scoring.js"));
  else root.BurgerSim = factory(root.BurgerScoring);
})(typeof self !== "undefined" ? self : this, function (Scoring) {
  "use strict";

  /* ---------- PCG32 (O'Neill, XSH-RR 64/32) ---------- */
  var M64 = (1n << 64n) - 1n, MUL = 6364136223846793005n;
  function pcgNew(seed, seq) {
    var s = { state: 0n, inc: ((BigInt(seq) << 1n) | 1n) & M64 };
    pcgNext(s); s.state = (s.state + BigInt(seed)) & M64; pcgNext(s);
    return s;
  }
  function pcgNext(s) {
    var old = s.state;
    s.state = (old * MUL + s.inc) & M64;
    var xorshifted = Number((((old >> 18n) ^ old) >> 27n) & 0xffffffffn);
    var rot = Number(old >> 59n);
    return ((xorshifted >>> rot) | (xorshifted << ((-rot) & 31))) >>> 0;
  }
  function rngFloat(s) { return pcgNext(s) / 4294967296; }
  function rngInt(s, n) { return Math.floor(rngFloat(s) * n); }
  function rngSave(s) { return { state: s.state.toString(), inc: s.inc.toString() }; }
  function rngLoad(o) { return { state: BigInt(o.state), inc: BigInt(o.inc) }; }

  /* ---------- SHA-256 + canonical JSON (save checksum) ---------- */
  function canonical(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canonical(v[k]); }).join(",") + "}";
  }
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8(str) { var out = []; for (var i = 0; i < str.length; i++) { var c = str.codePointAt(i); if (c > 0xffff) i++; if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | c >> 6, 0x80 | c & 63); else if (c < 0x10000) out.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63); else out.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63); } return out; }
  function sha256(str) {
    var b = utf8(str), l = b.length * 8;
    b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (var i = 7; i >= 0; i--) b.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], W = new Array(64);
    for (var o = 0; o < b.length; o += 64) {
      for (var t = 0; t < 16; t++) W[t] = (b[o + t * 4] << 24) | (b[o + t * 4 + 1] << 16) | (b[o + t * 4 + 2] << 8) | b[o + t * 4 + 3];
      for (t = 16; t < 64; t++) { var x = W[t - 15], y = W[t - 2]; W[t] = (((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + W[t - 16] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10)) + W[t - 7]) | 0; }
      var a = H[0], c1 = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var T1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0;
        var T2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & c1) ^ (a & c) ^ (c1 & c))) | 0;
        h = g; g = f; f = e; e = (d + T1) | 0; d = c; c = c1; c1 = a; a = (T1 + T2) | 0;
      }
      H = [H[0] + a, H[1] + c1, H[2] + c, H[3] + d, H[4] + e, H[5] + f, H[6] + g, H[7] + h].map(function (v) { return v | 0; });
    }
    return H.map(function (v) { return ("00000000" + (v >>> 0).toString(16)).slice(-8); }).join("");
  }

  /* ---------- constants from the spec ---------- */
  var TICK = 5;
  var SEGMENTS = { // wait, after-order patience (s), dine-in rate
    commuter: [180, 300, .20], student: [360, 600, .55], family: [420, 720, .75], general: [300, 480, .50],
    factory: [240, 360, .40], senior: [360, 600, .70], driver: [240, 360, .10]
  };
  var BASE_W = { taste: .30, texture: .10, aroma: .05, appearance: .05, volume: .10, health: .05, ease: .10, novelty: .05, price: .20 };
  var DELTA = {
    student: { volume: .10, novelty: .05, price: .05, taste: -.10, health: -.05, ease: -.05 },
    big_eater: { volume: .30, ease: -.10, price: -.10, taste: -.10 },
    commuter: { ease: .15, novelty: -.05, volume: -.05, appearance: -.05 },
    driver: { ease: .15, novelty: -.05, volume: -.05, appearance: -.05 },
    health: { health: .25, volume: -.10, novelty: -.05, taste: -.10 },
    premium: { taste: .10, appearance: .10, price: -.15, volume: -.05 },
    trend: { novelty: .20, appearance: .05, price: -.10, taste: -.10, ease: -.05 }
  };
  var AXES = Scoring.AXES;
  function segWeights(seg) { var w = {}, d = DELTA[seg] || {}; Object.keys(BASE_W).forEach(function (k) { w[k] = Math.max(0, BASE_W[k] + (d[k] || 0)); }); return w; }
  function budget(seg, category) {
    if (category === "burger") return seg === "student" ? 450 : seg === "premium" ? 1000 : 650;
    return { side: 300, drink: 250, dessert: 400, set: 1000 }[category] || 650;
  }
  var METHOD_EQUIP = { toast: "toaster", griddle: "grill", fry: "fryer", pour: "drink_machine", blend: "blender", steam: "soup_warmer", bake: "oven" };
  var PRODUCT_LEVEL = { pour: 1, blend: 1, steam: 1, bake: 1 };
  /* UI05 editing formats (side_menu_templates.md §2): 13 templates — side 5, drink 5, dessert 3. main = the one required
     base ingredient (one of ids, quantity min–max in its unit, method from methods). Each slot takes 0–max kinds from
     ids; qmin/qmax per kind default to 0.5–2 portions (whole pieces for piece units); required slots need one kind.
     Slot ingredients use their own first allowed method (meat/egg toppings therefore add their own heating step and
     equipment). Gap filled: the shake gets a sugar slot (0–20g) because the UI05 mockup has a 甘さ control and §1 says
     sweetness changes the sugar slot. base = the master recipe the editor starts from. */
  var SAUCES = ["ketchup", "mayo", "bbq", "demi", "hot_sauce", "chocolate"], SEASON = ["salt", "nori_salt", "sugar"], FRUIT = ["strawberry", "pineapple"];
  var SIDE_TEMPLATES = [
    { id: "side_fries", ja: "フライドポテト", noun: "ポテト", category: "side", base: "fries_v1", main: { ids: ["potato"], min: 50, max: 500, step: 50, methods: ["fry"] },
      slots: [{ id: "seasoning", ja: "シーズニング", ids: SEASON, max: 2 }, { id: "sauce", ja: "ソース", ids: SAUCES, max: 2 }, { id: "topping", ja: "トッピング", ids: ["beef_cutlet", "cheddar"], max: 2 }] },
    { id: "side_nuggets", ja: "ナゲット", noun: "ナゲット", category: "side", base: "nuggets_v1", main: { ids: ["nugget"], min: 1, max: 20, step: 1, methods: ["fry"] },
      slots: [{ id: "sauce", ja: "ソース", ids: SAUCES, max: 2 }, { id: "seasoning", ja: "シーズニング", ids: SEASON, max: 2 }] },
    { id: "side_rings", ja: "オニオンリング", noun: "オニオンリング", category: "side", base: "onion_rings_v1", main: { ids: ["onion_ring"], min: 1, max: 20, step: 1, methods: ["fry"] },
      slots: [{ id: "sauce", ja: "ソース", ids: SAUCES, max: 2 }, { id: "seasoning", ja: "シーズニング", ids: SEASON, max: 2 }] },
    { id: "side_salad", ja: "サラダ", noun: "サラダ", category: "side", base: "salad_v1", main: { ids: ["lettuce", "cabbage"], min: 10, max: 150, step: 5, methods: ["raw", "mix"] },
      slots: [{ id: "vegetable", ja: "野菜", ids: ["lettuce", "tomato", "onion", "cabbage", "avocado"], max: 4 }, { id: "protein", ja: "たんぱく質", ids: ["beef_cutlet", "chicken_cutlet", "egg"], max: 2 }, { id: "sauce", ja: "ドレッシング", ids: ["mayo", "tartar"], max: 2 }] },
    { id: "side_soup", ja: "スープ", noun: "コーンスープ", category: "side", base: "corn_soup_v1", main: { ids: ["corn_soup"], min: 100, max: 500, step: 50, methods: ["steam"] },
      slots: [{ id: "vegetable", ja: "野菜", ids: ["onion", "cabbage"], max: 2 }, { id: "seasoning", ja: "シーズニング", ids: ["salt"], max: 1 }] },
    { id: "drink_soda", ja: "ソーダ", noun: "ソーダ", category: "drink", base: "cola_v1", main: { ids: ["cola", "melon_soda"], min: 100, max: 600, step: 50, methods: ["pour"] },
      slots: [{ id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1 }, { id: "fruit", ja: "フルーツ", ids: ["pineapple", "strawberry"], max: 1 }] },
    { id: "drink_juice", ja: "ジュース", noun: "オレンジジュース", category: "drink", base: "orange_v1", main: { ids: ["orange_juice"], min: 100, max: 600, step: 50, methods: ["pour"] },
      slots: [{ id: "fruit", ja: "フルーツ", ids: ["pineapple", "strawberry"], max: 2 }, { id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1 }] },
    { id: "drink_coffee", ja: "コーヒー", noun: "コーヒー", category: "drink", base: "coffee_v1", main: { ids: ["coffee"], min: 100, max: 500, step: 50, methods: ["pour"] },
      slots: [{ id: "milk", ja: "ミルク", ids: ["milk"], max: 1, qmin: 10, qmax: 100, step: 10 }, { id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1, qmin: 1, qmax: 20, step: 1 }] },
    { id: "drink_milk", ja: "ミルク", noun: "ミルク", category: "drink", base: null, main: { ids: ["milk"], min: 100, max: 500, step: 50, methods: ["pour"], start: 200 },
      slots: [{ id: "chocolate", ja: "チョコ", ids: ["chocolate"], max: 1, qmin: 5, qmax: 30, step: 5 }, { id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1, qmin: 1, qmax: 20, step: 1 }] },
    { id: "drink_shake", ja: "シェイク", noun: "シェイク", category: "drink", base: "shake_v1", main: { ids: ["milk"], min: 100, max: 400, step: 50, methods: ["blend"] },
      slots: [{ id: "ice", ja: "アイス", ids: ["vanilla_ice"], max: 1, required: true, qmin: 40, qmax: 160, step: 20 }, { id: "fruit", ja: "フルーツ", ids: FRUIT, max: 2 },
        { id: "chocolate", ja: "チョコ", ids: ["chocolate"], max: 1 }, { id: "cream", ja: "ホイップ", ids: ["whipped_cream"], max: 1 }, { id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1, qmin: 1, qmax: 20, step: 1 }] },
    { id: "dessert_sundae", ja: "サンデー", noun: "サンデー", category: "dessert", base: "sundae_v1", main: { ids: ["vanilla_ice"], min: 40, max: 400, step: 20, methods: ["ready"] },
      slots: [{ id: "fruit", ja: "フルーツ", ids: FRUIT, max: 2 }, { id: "chocolate", ja: "チョコ", ids: ["chocolate"], max: 1 }, { id: "cream", ja: "ホイップ", ids: ["whipped_cream"], max: 1 }] },
    { id: "dessert_donut", ja: "ドーナツ", noun: "ドーナツ", category: "dessert", base: "donut_sweet_v1", main: { ids: ["donut"], min: 1, max: 6, step: 1, methods: ["ready"] },
      slots: [{ id: "chocolate", ja: "チョコ", ids: ["chocolate"], max: 1 }, { id: "cream", ja: "ホイップ", ids: ["whipped_cream"], max: 1 }, { id: "strawberry", ja: "いちご", ids: ["strawberry"], max: 1 }] },
    { id: "dessert_pie", ja: "パイ", noun: "パイ", category: "dessert", base: "strawberry_pie_v1", main: { ids: ["pie_shell"], min: 1, max: 4, step: 1, methods: ["bake"] },
      slots: [{ id: "filling", ja: "いちご", ids: ["strawberry"], max: 1, required: true, qmin: 10, qmax: 100, step: 10 }, { id: "sugar", ja: "砂糖", ids: ["sugar"], max: 1, qmin: 1, qmax: 20, step: 1 }] }
  ];
  var WEEKEND = { station: .8, coast: .5, east: 1.25, noguchi: 1.25, befu: 1.25, west: 1.25, onoe: 1.25 };
  var DAYPART = [[36000, 43200], [43200, 50400], [50400, 61200], [61200, 72000], [72000, 79200]];

  /* ---------- master extension packs (docs/kakogawa_local_foods.md §6) ----------
     An extension (data/kakogawa_local_foods.json) adds ingredients, reference recipes, suppliers and season rules to the
     base master without changing it. It is enabled explicitly at load and validated first; any error rejects the whole
     pack (the caller then runs on the base master and does not show the regional features). */
  var RESEARCH_IDS = ["R1", "R2", "R3", "R4", "R5"], GAME_SEASONS = ["spring", "summer", "autumn", "winter"];
  function validateExtension(master, ext) {
    var errs = [], ing = {}, rec = {}, meth = {}, dist = {}, sup = {}, eq = {};
    master.ingredients.ingredients.forEach(function (i) { ing[i.id] = i; });
    master.recipes.recipes.forEach(function (r) { rec[r.id] = r; });
    master.recipes.methods.forEach(function (m) { meth[m.id] = m; });
    master.city.districts.forEach(function (d) { dist[d.id] = d; });
    master.city.equipment.forEach(function (e) { eq[e.id] = e; });
    if (ext.master_version !== master.ingredients.master_version) errs.push("master_version " + ext.master_version + " ≠ " + master.ingredients.master_version);
    (ext.suppliers || []).forEach(function (s) {
      if (sup[s.id]) errs.push("duplicate supplier " + s.id);
      sup[s.id] = s;
      if (!dist[s.district_id]) errs.push("supplier " + s.id + ": unknown district " + s.district_id);
    });
    (ext.ingredients || []).forEach(function (i) {
      if (ing[i.id]) errs.push("duplicate ingredient " + i.id);
      if (i.unlock_id != null && RESEARCH_IDS.indexOf(i.unlock_id) < 0) errs.push(i.id + ": unknown research " + i.unlock_id);
      if (i.supplier_id && !sup[i.supplier_id]) errs.push(i.id + ": unknown supplier " + i.supplier_id);
      (i.source_ids || []).forEach(function (k) { if (!ext.sources || !ext.sources[k]) errs.push(i.id + ": unknown source " + k); });
      (i.allowed_methods || []).forEach(function (m) { if (!meth[m]) errs.push(i.id + ": unknown method " + m); });
      ing[i.id] = i;
    });
    (ext.recipes || []).forEach(function (r) {
      if (rec[r.id]) errs.push("duplicate recipe " + r.id);
      rec[r.id] = r;
      (r.parts || []).forEach(function (p) {
        var i = ing[p.ingredient_id];
        if (!i) errs.push(r.id + ": unknown ingredient " + p.ingredient_id);
        else if ((i.allowed_methods || []).indexOf(p.method_id) < 0) errs.push(r.id + ": " + p.ingredient_id + " cannot use " + p.method_id);
      });
    });
    (ext.seasonal_rules || []).forEach(function (s) {
      s.ingredient_ids.forEach(function (id) { if (!ing[id]) errs.push("season rule: unknown ingredient " + id); });
      s.game_seasons.forEach(function (x) { if (GAME_SEASONS.indexOf(x) < 0) errs.push("season rule: unknown season " + x); });
    });
    (ext.template_extensions || []).forEach(function (t) {
      Object.keys(t.allow_add || {}).forEach(function (k) { t.allow_add[k].forEach(function (id) { if (!ing[id]) errs.push(t.template_id + ": unknown ingredient " + id); }); });
      (t.add_slots || []).forEach(function (sl) { sl.allowed_ingredient_ids.forEach(function (id) { if (!ing[id]) errs.push(t.template_id + "." + sl.id + ": unknown ingredient " + id); }); });
    });
    (ext.new_templates || []).forEach(function (t) {
      (t.required_equipment || []).forEach(function (e) { if (!eq[e]) errs.push(t.id + ": unknown equipment " + e); });
      (t.slots || []).forEach(function (sl) { sl.allowed_ingredient_ids.forEach(function (id) { if (!ing[id]) errs.push(t.id + "." + sl.id + ": unknown ingredient " + id); }); });
    });
    (ext.sets || []).forEach(function (st) { // a pack may add sets of its own recipes (EVT08 限定コンボ)
      if (master.recipes.sets.some(function (x) { return x.id === st.id; })) errs.push("duplicate set " + st.id);
      (st.components || []).forEach(function (c) { if (!rec[c.recipe_version_id]) errs.push(st.id + ": unknown recipe " + c.recipe_version_id); });
    });
    (ext.initial_menu_add || []).forEach(function (id) { if (!rec[id]) errs.push("initial_menu_add: unknown recipe " + id); });
    return errs;
  }
  function applyExtension(master, ext) {
    var errs = validateExtension(master, ext);
    if (errs.length) { var e = new Error("extension " + ext.extension_id + ": " + errs.join("; ")); e.errors = errs; throw e; }
    var m = JSON.parse(JSON.stringify(master)), x = JSON.parse(JSON.stringify(ext));
    m.ingredients.ingredients = m.ingredients.ingredients.concat(x.ingredients);
    m.recipes.recipes = m.recipes.recipes.concat(x.recipes);
    m.recipes.sets = m.recipes.sets.concat(x.sets || []);
    m.recipes.initial_menu = m.recipes.initial_menu.concat(x.initial_menu_add || []);
    m.extensions = (m.extensions || []).concat([{ id: x.extension_id, suppliers: x.suppliers || [], seasonal_rules: x.seasonal_rules || [], template_extensions: x.template_extensions || [], new_templates: x.new_templates || [], sources: x.sources || {} }]);
    return m;
  }
  /* browser bundle: master_data.js carries the packs raw in extension_packs; this applies them (invalid ones are skipped) */
  function applyExtensionPacks(master) {
    var m = master, errors = [];
    (master.extension_packs || []).forEach(function (ext) { try { m = applyExtension(m, ext); } catch (e) { errors.push(e.message); } });
    if (m === master) { m = JSON.parse(JSON.stringify(master)); }
    delete m.extension_packs; m.extension_errors = errors;
    return m;
  }

  function createSim(master, opts) {
    opts = opts || {};
    var eng = Scoring.createEngine(master);
    var C = master.city, recipes = {}, sets = {};
    master.recipes.recipes.forEach(function (r) { recipes[r.id] = r; });
    master.recipes.sets.forEach(function (s) { sets[s.id] = s; });
    var methods = eng.methods;
    var store0 = C.initial_store, site0 = C.sites.filter(function (s) { return s.id === store0.site_id; })[0];
    var district = C.districts.filter(function (d) { return d.id === site0.district_id; })[0];
    var evalCache = {};

    function evalRecipe(r) { if (!evalCache[r.id]) evalCache[r.id] = eng.evaluate(r); return evalCache[r.id]; }

    /* ---------- state (everything here is saved) ---------- */
    var seed = opts.seed == null ? 1 : opts.seed;
    /* difficulty: cash / rival appeal / demand (progression_and_events.md). Chosen at new game only. */
    var DIFFICULTY = { easy: { ja: "やさしい", cash: 4500000, rivalAppeal: .8, demand: 1.15 }, normal: { ja: "ふつう", cash: store0.cash_yen, rivalAppeal: 1, demand: 1 }, hard: { ja: "むずかしい", cash: 2000000, rivalAppeal: 1.2, demand: .9 } };
    var diffKey = DIFFICULTY[opts.difficulty] ? opts.difficulty : "normal";
    var S = {
      seed: seed, day: 1, sec: store0.open_sec - 3600, tick: 0, phase: "PLANNING",
      cash: DIFFICULTY[diffKey].cash, difficulty: diffKey, debt: 0, reputation: C.economy.initial_reputation, cleanliness: 100,
      staff: [], equipment: {}, extraRecipes: {}, extraSets: {}, retired: {}, menu: [], lots: [], purchases: [], emergencyToday: 0,
      customers: [], orders: [], jobs: [], ledger: [], reports: [], usage: [], schedule: [], dayStats: null,
      next: { customer: 1, order: 1, job: 1, event: 1, lot: 1 },
      rng: { demand: rngSave(pcgNew(seed, 1)), choice: rngSave(pcgNew(seed, 2)), customer: rngSave(pcgNew(seed, 3)), weather: rngSave(pcgNew(seed, 4)), events: rngSave(pcgNew(seed, 5)) },
      weather: "晴れ", appliedEvents: {}, events: newEventsState(), chain: null, research: null, ads: [],
      // shop name and tutorial progress (ui_and_screen_flow.md: 新規開始で店名・チュートリアル選択). tutorial: null = off/finished, {step} = guiding
      shopName: String(opts.shopName || "バーガーショップ加古川").slice(0, 16), tutorial: opts.tutorial ? { step: 0 } : null
    };
    var R = {}; // live rng objects
    function syncRngIn() { Object.keys(S.rng).forEach(function (k) { R[k] = rngLoad(S.rng[k]); }); }
    function syncRngOut() { Object.keys(R).forEach(function (k) { S.rng[k] = rngSave(R[k]); }); }
    syncRngIn();

    for (var i = 0; i < (opts.staff || store0.staff_count); i++) S.staff.push(newStaff(i));
    Object.keys(store0.equipment).forEach(function (k) { S.equipment[k] = store0.equipment[k]; });
    function newStaff(i) { return { id: "staff_" + (i + 1), skill: store0.skill, wage: store0.hourly_wage_yen, busyUntil: 0, task: null, shifts: ["通", "通", "通", "通", "通", "通", "通"] }; }
    /* weekly shifts (UI10): one code per weekday (0 = Mon). Hours follow the store's opening hours (store_operations §staff). */
    var SHIFTS = (function () {
      var o = store0.open_sec, c = store0.close_sec, h = 3600;
      return { 早: [o, o + 6 * h], 中: [o + 3 * h, o + 9 * h], 遅: [c - 6 * h, c], 通: [o, c], 休: null };
    })();
    function shiftOf(st, day) { return SHIFTS[(st.shifts || [])[calendar(day == null ? S.day : day).weekday] || "通"]; }
    function onShift(st) {
      var r = shiftOf(st); if (!r) return false;
      var end = r[1] >= store0.close_sec ? store0.hard_close_sec : r[1]; // closing staff stay until the last order is handed over
      return S.sec >= r[0] && S.sec < end;
    }
    function shiftHours(st, day) { var r = shiftOf(st, day); return r ? (r[1] - r[0]) / 3600 : 0; }
    function setShift(i, weekday, code) {
      var st = S.staff[i]; if (!st || !(code in SHIFTS) || weekday < 0 || weekday > 6) return false;
      if (weekday === calendar(S.day).weekday && S.phase !== "PLANNING") return false; // today's shift is fixed once the store opens
      st.shifts = st.shifts || ["通", "通", "通", "通", "通", "通", "通"]; st.shifts[weekday] = code; return true;
    }

    /* ---------- recipes / menu ---------- */
    function getRecipe(id) { return recipes[id] || S.extraRecipes[id]; }
    function itemCategory(id) { return sets[id] ? "set" : getRecipe(id).category; }
    function components(id) { return sets[id] ? sets[id].components.reduce(function (a, c) { for (var k = 0; k < c.count; k++) a.push(c.recipe_version_id); return a; }, []) : [id]; }
    function itemCost(id) { return components(id).reduce(function (s, rid) { return s + eng.cost(getRecipe(rid)); }, 0) + (sets[id] ? sets[id].packaging_cost_delta_yen : 0); }
    function requiredEquipment(rid) {
      var r = getRecipe(rid), need = {};
      r.parts.forEach(function (p) { var e = METHOD_EQUIP[p.method_id]; if (e) need[e] = true; });
      need.worktop = true; need.packaging = true; need.register = true;
      return Object.keys(need);
    }
    function missingEquipment(id) {
      var miss = [];
      components(id).forEach(function (rid) { requiredEquipment(rid).forEach(function (e) { if (!S.equipment[e] && miss.indexOf(e) < 0) miss.push(e); }); });
      return miss;
    }
    function addToMenu(id, price) {
      if (missingEquipment(id).length) return { ok: false, reason: "equipment", missing: missingEquipment(id) };
      var r = sets[id] || getRecipe(id);
      if (!r) return { ok: false, reason: "unknown" };
      var parts = sets[id] ? [] : r.parts;
      if (parts.some(function (p) { return !isUnlocked(p.ingredient_id); })) return { ok: false, reason: "locked" };
      S.menu = S.menu.filter(function (m) { return m.id !== id; });
      S.menu.push({ id: id, price: price || r.price_yen, active: true, sold: 0 });
      return { ok: true };
    }
    /* UI05 template check (side_menu_templates.md §1–§2). Returns a list of problems, empty when the recipe fits its
       template: main (missing / not allowed / wrong method), quantity (outside the range), count (too many kinds in a
       slot), ingredient (not allowed in this template), method (not an allowed method for that ingredient), required
       (a required slot is empty), duplicate (the same ingredient twice — kinds must be merged), locked (not researched). */
    function ingOf(id) { try { return eng.ingredient(id); } catch (e) { return null; } }
    /* enabled packs widen the formats (template_extensions): allow_add puts ingredients into a slot ("main" = the main
       ingredient), add_slots adds optional slots. Packs' new_templates (local pasta etc.) are separate formats, not here. */
    var TEMPLATES = SIDE_TEMPLATES.map(function (T) {
      var c = JSON.parse(JSON.stringify(T));
      (master.extensions || []).forEach(function (x) {
        (x.template_extensions || []).forEach(function (te) {
          if (te.template_id !== c.id) return;
          Object.keys(te.allow_add || {}).forEach(function (k) {
            var tgt = k === "main" ? c.main : c.slots.filter(function (s) { return s.id === k; })[0];
            if (tgt) te.allow_add[k].forEach(function (id) { if (tgt.ids.indexOf(id) < 0) tgt.ids.push(id); });
          });
          (te.add_slots || []).forEach(function (sl) {
            var have = c.slots.filter(function (s) { return s.id === sl.id; })[0];
            if (have) sl.allowed_ingredient_ids.forEach(function (id) { if (have.ids.indexOf(id) < 0) have.ids.push(id); });
            else c.slots.push({ id: sl.id, ja: { fruit: "フルーツ", sauce: "ソース", chestnut: "くり" }[sl.id] || sl.id, ids: sl.allowed_ingredient_ids.slice(), max: sl.max_count, pack: x.id });
          });
        });
      });
      return c;
    });
    function templateById(id) { return TEMPLATES.filter(function (x) { return x.id === id; })[0] || null; }
    function slotRange(sl, ingId) {
      var g = ingOf(ingId) || { unit: "g", portion_quantity: 1 }, piece = g.unit === "piece", pq = g.portion_quantity;
      var lo = sl.qmin != null ? sl.qmin : piece ? Math.max(1, Math.ceil(pq * 0.5)) : pq * 0.5, hi = sl.qmax != null ? sl.qmax : piece ? Math.max(1, Math.floor(pq * 2)) : pq * 2;
      return { min: lo, max: hi, step: sl.step || (piece ? 1 : lo) };
    }
    function checkTemplate(recipe) {
      var T = templateById(recipe.template_id), out = [];
      if (!T) return [{ code: "template", ja: "編集形式がありません" }];
      var name = function (id) { var g = ingOf(id); return g ? g.name_ja : id; };
      var parts = recipe.parts || [], seen = {};
      parts.forEach(function (p) { if (seen[p.ingredient_id]) out.push({ code: "duplicate", ja: name(p.ingredient_id) + "が重複しています（数量をまとめてください）", ingredient_id: p.ingredient_id }); seen[p.ingredient_id] = true; });
      var m = parts[0];
      if (!m || T.main.ids.indexOf(m.ingredient_id) < 0) out.push({ code: "main", ja: "主材（" + T.main.ids.map(name).join("／") + "）が必要です" });
      else {
        if (!(m.quantity >= T.main.min && m.quantity <= T.main.max)) out.push({ code: "quantity", ja: name(m.ingredient_id) + "は" + T.main.min + "〜" + T.main.max + "の範囲です", ingredient_id: m.ingredient_id });
        if (T.main.methods.indexOf(m.method_id) < 0) out.push({ code: "method", ja: name(m.ingredient_id) + "の調理方法が違います（" + T.main.methods.join("/") + "）", ingredient_id: m.ingredient_id });
      }
      var used = {};
      parts.slice(m && T.main.ids.indexOf(m.ingredient_id) >= 0 ? 1 : 0).forEach(function (p) {
        var g = ingOf(p.ingredient_id);
        var sl = T.slots.filter(function (s) { return s.ids.indexOf(p.ingredient_id) >= 0 && (used[s.id] || 0) < s.max; })[0];
        if (!sl) {
          var full = T.slots.filter(function (s) { return s.ids.indexOf(p.ingredient_id) >= 0; })[0];
          out.push(full ? { code: "count", ja: full.ja + "は" + full.max + "種までです", slot: full.id } : { code: "ingredient", ja: name(p.ingredient_id) + "はこの形式では使えません", ingredient_id: p.ingredient_id });
          return;
        }
        used[sl.id] = (used[sl.id] || 0) + 1;
        var rg = slotRange(sl, p.ingredient_id);
        if (!(p.quantity >= rg.min && p.quantity <= rg.max)) out.push({ code: "quantity", ja: name(p.ingredient_id) + "は" + rg.min + "〜" + rg.max + "の範囲です", ingredient_id: p.ingredient_id });
        if (!g || g.allowed_methods.indexOf(p.method_id) < 0) out.push({ code: "method", ja: name(p.ingredient_id) + "の調理方法が違います", ingredient_id: p.ingredient_id });
      });
      T.slots.forEach(function (s) { if (s.required && !used[s.id]) out.push({ code: "required", ja: s.ja + "（" + s.ids.map(name).join("／") + "）は必須です", slot: s.id }); });
      // piece units take whole numbers only (PRD-04: 個単位の不正小数拒否)
      parts.forEach(function (p) { var g = ingOf(p.ingredient_id); if (g && g.unit === "piece" && Math.round(p.quantity) !== p.quantity) out.push({ code: "quantity", ja: name(p.ingredient_id) + "は個数（整数）で指定します", ingredient_id: p.ingredient_id }); });
      parts.forEach(function (p) { if (ingOf(p.ingredient_id) && !isUnlocked(p.ingredient_id)) out.push({ code: "locked", ja: name(p.ingredient_id) + "は未解放です", ingredient_id: p.ingredient_id }); });
      return out;
    }
    function registerRecipe(recipe, replaces) {
      // a recipe made in a UI05 editing format must fit it; locked ingredients and missing equipment are reported by addToMenu
      if (recipe.template_id && templateById(recipe.template_id)) {
        var bad = checkTemplate(recipe).filter(function (x) { return x.code !== "locked"; });
        if (bad.length) return { ok: false, reason: "template", problems: bad };
      }
      S.extraRecipes[recipe.id] = recipe; delete evalCache[recipe.id];
      var r = addToMenu(recipe.id, recipe.price_yen);
      if (r.ok && replaces && replaces !== recipe.id) r.stoppedSets = retireItem(replaces, recipe.id).stoppedSets; // 改版: old version leaves the menu, history stays; sets keep their component version and stop
      return r;
    }
    /* UI14 / UI03 / UI06: price, publish/stop, retire, player sets (product_development.md §8) */
    function getSet(id) { return sets[id] || null; }
    function setPrice(id, price) { var m = S.menu.filter(function (x) { return x.id === id; })[0]; if (!m) return false; m.price = Math.max(10, Math.min(99990, Math.round(price / 10) * 10)); return true; }
    function setActive(id, on) { var m = S.menu.filter(function (x) { return x.id === id; })[0]; if (!m) return false; m.active = !!on; return true; }
    function setsUsing(id) { return Object.keys(sets).filter(function (k) { return sets[k].components.some(function (c) { return c.recipe_version_id === id; }); }); }
    function retireItem(id, by) {
      S.menu = S.menu.filter(function (x) { return x.id !== id; });
      S.retired[id] = { day: S.day, by: by || null };
      // sets built on the retired item stop selling (they keep their history); the caller reports them
      var hit = setsUsing(id).filter(function (k) { return S.menu.some(function (x) { return x.id === k && x.active; }); });
      hit.forEach(function (k) { setActive(k, false); });
      // branches: a revised item is replaced by its new version where the branch can make it; stopped sets leave their menus
      ((S.chain && S.chain.branches) || []).forEach(function (b) {
        if (!b.menu) return;
        b.menu = b.menu.map(function (x) { return x === id && by && !branchCanSell(by) ? by : x; }).filter(function (x, i, a) { return x !== id && hit.indexOf(x) < 0 && a.indexOf(x) === i; });
      });
      return { ok: true, stoppedSets: hit };
    }
    function registerSet(set) {
      if (!set.components.some(function (c) { var r = getRecipe(c.recipe_version_id); return r && r.category === "burger"; })) return { ok: false, reason: "main" };
      if (set.components.length < 2) return { ok: false, reason: "extra" };
      S.extraSets[set.id] = set; sets[set.id] = set;
      return addToMenu(set.id, set.price_yen);
    }
    /* sets are version-locked (side_menu_templates.md §3): a set keeps the component versions it was built with.
       setUpgradeInfo shows what the latest versions would change (price stays, cost / equipment differ); upgradeSet makes
       a new set version with them, puts it on the menu at the old price and retires the old version. */
    function latestOf(id) { var seen = {}; while (S.retired[id] && S.retired[id].by && !seen[id]) { seen[id] = true; id = S.retired[id].by; } return id; }
    function setUpgradeInfo(setId) {
      var st = sets[setId]; if (!st) return null;
      var comps = st.components.map(function (c) { return { recipe_version_id: latestOf(c.recipe_version_id), count: c.count }; });
      var changed = [];
      comps.forEach(function (c, i) { var was = st.components[i].recipe_version_id; if (c.recipe_version_id !== was) changed.push({ from: was, to: c.recipe_version_id }); });
      var cost = function (cs) { return cs.reduce(function (s, c) { return s + eng.cost(getRecipe(c.recipe_version_id)) * c.count; }, 0) + (st.packaging_cost_delta_yen || 0); };
      var eq = function (cs) { var a = []; cs.forEach(function (c) { requiredEquipment(c.recipe_version_id).forEach(function (e) { if (a.indexOf(e) < 0) a.push(e); }); }); return a; };
      var m = S.menu.filter(function (x) { return x.id === setId; })[0], newEq = eq(comps);
      return { id: setId, changed: changed, components: comps, price: m ? m.price : st.price_yen, cost_before: cost(st.components), cost_after: cost(comps),
        equipment_added: newEq.filter(function (e) { return eq(st.components).indexOf(e) < 0; }), missing: newEq.filter(function (e) { return !S.equipment[e]; }) };
    }
    function upgradeSet(setId) {
      var info = setUpgradeInfo(setId); if (!info) return { ok: false, reason: "unknown" };
      if (!info.changed.length) return { ok: false, reason: "latest" };
      var st = sets[setId], v = (st.version || 1) + 1, rid = st.recipe_id || setId.replace(/_v\d+$/, "");
      while (sets[rid + "_v" + v]) v++;
      var nv = Object.assign({}, st, { id: rid + "_v" + v, recipe_id: rid, version: v, price_yen: info.price, components: info.components });
      var r = registerSet(nv);
      if (!r.ok) { delete S.extraSets[nv.id]; delete sets[nv.id]; return r; }
      retireItem(setId, nv.id);
      return { ok: true, id: nv.id };
    }
    function outdatedSets() { return S.menu.filter(function (m) { return sets[m.id] && setUpgradeInfo(m.id).changed.length; }).map(function (m) { return m.id; }); }
    // appeal of an unregistered set (set builder preview); does not change state
    function previewSetAppeal(set, seg) {
      var had = sets[set.id]; sets[set.id] = set;
      try { return appealOf({ id: set.id, price: set.price_yen }, seg || "general"); } finally { if (had) sets[set.id] = had; else delete sets[set.id]; }
    }
    master.recipes.initial_menu.forEach(function (id) { addToMenu(id); });

    /* appeal of a menu item for a segment (sets: scoring contract §5 / side_menu_templates §3) */
    /* regional preference (kakogawa_local_foods.md §4): a product with the "local" tag gets +5 appeal from residents
       (every segment except passing drivers) and +5 more while a regional fair runs (a fair listing a local product).
       Capped at +10 and 0–100. Tasting scores are not changed. */
    var LOCAL = { resident: 5, regionalEvent: 5, cap: 10, nonResident: ["driver"] };
    function isLocalItem(id) { return components(id).some(function (rid) { return evalRecipe(getRecipe(rid)).tags.indexOf("local") >= 0; }); }
    function regionalFairActive() { return S.events.active.some(function (a) { var d = eventDef(a.id); return d && d.items.some(function (id) { return knownItem(id) && isLocalItem(id); }); }); }
    function localBonus(id, seg) {
      if (!isLocalItem(id)) return 0;
      var b = (LOCAL.nonResident.indexOf(seg) < 0 ? LOCAL.resident : 0) + (regionalFairActive() ? LOCAL.regionalEvent : 0);
      return Math.min(LOCAL.cap, b);
    }
    function appealOf(m, seg) { return Math.max(0, Math.min(100, baseAppeal(m, seg) + localBonus(m.id, seg))); }
    function baseAppeal(m, seg) {
      var w = segWeights(seg), wsum = 0;
      Object.keys(w).forEach(function (k) { wsum += w[k]; });
      function noPrice(res) { var v = 0, ws = 0; AXES.forEach(function (k, i) { v += res.axes[i] * w[k]; ws += w[k]; }); return v / ws; }
      function priceSat(price, cat) { return Math.max(0, Math.min(100, 100 - 50 * Math.max(0, price / budget(seg, cat) - 1))); }
      if (!sets[m.id]) {
        var res = evalRecipe(getRecipe(m.id)), v = 0;
        AXES.forEach(function (k, i) { v += res.axes[i] * w[k]; });
        return (v + priceSat(m.price, getRecipe(m.id).category) * w.price) / wsum;
      }
      var comps = components(m.id).map(getRecipe), main = [], side = [], drink = [];
      comps.forEach(function (r) { (r.category === "burger" ? main : r.category === "drink" ? drink : side).push(noPrice(evalRecipe(r))); });
      var parts = [[main, .6], [side, .2], [drink, .2]].filter(function (p) { return p[0].length; });
      var tw = parts.reduce(function (s, p) { return s + p[1]; }, 0);
      var comp = parts.reduce(function (s, p) { return s + p[1] / tw * (p[0].reduce(function (a, b) { return a + b; }, 0) / p[0].length); }, 0);
      return comp * .8 + priceSat(m.price, "set") * .2;
    }


    /* ---------- calendar & events (progression_and_events.md §3–4, data/events.json) ---------- */
    // 1 year = 120 days (4 seasons x 30). Shown as 12 months x 10 days starting in April; day 1 = Monday.
    var EV = master.events || { fairs: [], incidents: [], announce: { cost_yen: 0, visitors: 0 } };
    var YEAR = 120, MONTH_DAYS = 10, SEASONS = ["春", "夏", "秋", "冬"], WEEK = "月火水木金土日";
    function newEventsState() { return { active: [], history: [], last: {}, fired: {}, log: [], decorations: [], notices: [], announced: {}, cancelled: {}, queueSince: null }; }
    function calendar(day) {
      var d0 = day - 1, doy = ((d0 % YEAR) + YEAR) % YEAR, mi = Math.floor(doy / MONTH_DAYS);
      return { year: Math.floor(d0 / YEAR) + 1, month: (mi + 3) % 12 + 1, monthIndex: mi, dom: doy % MONTH_DAYS + 1, season: SEASONS[Math.floor(doy / 30)], weekday: ((d0 % 7) + 7) % 7, weekdayJa: WEEK[((d0 % 7) + 7) % 7], doy: doy };
    }
    function dayOf(year, month, dom) { return (year - 1) * YEAR + ((month + 8) % 12) * MONTH_DAYS + dom; }
    function eventDef(id) { return EV.fairs.filter(function (f) { return f.id === id; })[0] || EV.incidents.filter(function (f) { return f.id === id; })[0] || null; }
    function ingredientByName(name) {
      var norm = function (x) { return String(x).replace(/[と・\s]/g, ""); };
      return master.ingredients.ingredients.filter(function (i) { return norm(i.name_ja) === norm(name); })[0] || null;
    }
    function recipeByName(name) {
      var norm = function (x) { return String(x).replace(/[と・\s]/g, ""); }, hit = null;
      Object.keys(recipes).forEach(function (k) { if (!hit && norm(recipes[k].name_ja) === norm(name)) hit = recipes[k]; });
      return hit;
    }
    function knownItem(id) { return !!(recipes[id] || sets[id] || S.extraRecipes[id]); }
    function fairItems(def) {
      return def.items.map(function (id) {
        var r = sets[id] || getRecipe(id), m = S.menu.filter(function (x) { return x.id === id; })[0];
        return { id: id, known: !!r, name: r ? r.name_ja : null, price: m ? m.price : r ? r.price_yen : null, onMenu: !!m, category: r ? (sets[id] ? "set" : r.category) : null };
      });
    }
    function fairAvailable(def) { return def.items.some(knownItem); }
    function fairKey(def, year) { return def.id + "@" + year; }
    function fairSchedule(year) {
      return EV.fairs.map(function (def) {
        var c = def.trigger.calendar, start = dayOf(year, c.month, c.day), end = start + c.days - 1;
        var act = S.events.active.filter(function (a) { return a.id === def.id && a.start === start; })[0];
        var done = S.events.history.filter(function (h) { return h.id === def.id && h.start === start; })[0];
        var key = fairKey(def, year), status = act ? "active" : done ? (done.cancelled ? "cancelled" : "done") : S.events.cancelled[key] ? "cancelled" : !fairAvailable(def) ? "pending_master" : S.day > end ? "missed" : "upcoming";
        return { def: def, start: start, end: end, year: year, key: key, status: status, announced: !!S.events.announced[key], live: act || null, result: done || null };
      }).sort(function (a, b) { return a.start - b.start; });
    }
    function targets(def, menuId) {
      if (def.items.indexOf(menuId) >= 0) return true;
      return !!sets[menuId] && components(menuId).some(function (rid) { return def.items.indexOf(rid) >= 0; });
    }
    function activeDefs() { return S.events.active.map(function (a) { return eventDef(a.id); }); }
    function itemBonus(menuId) { return activeDefs().reduce(function (s, d) { return targets(d, menuId) ? s + (d.effect.item_bonus || 0) : s; }, 0); }
    function itemHype(menuId) { return activeDefs().reduce(function (s, d) { return targets(d, menuId) ? s + (d.effect.hype || 0) : s; }, 0); }
    function eventVisitorMult() {
      return S.events.active.reduce(function (m, a) { var d = eventDef(a.id); return m * (1 + (d.effect.visitors || 0) + (S.events.announced[a.key] ? EV.announce.visitors : 0)); }, 1);
    }
    function logEvent(kind, id, extra) { var e = { day: S.day, sec: S.sec, kind: kind, id: id }; if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; }); S.events.log.push(e); if (S.events.log.length > 200) S.events.log.shift(); }
    function eventsOnStart() {
      var cal = calendar(S.day);
      EV.fairs.slice().sort(function (a, b) { return b.priority - a.priority || (a.id < b.id ? -1 : 1); }).forEach(function (def) {
        var c = def.trigger.calendar, start = dayOf(cal.year, c.month, c.day), key = fairKey(def, cal.year);
        if (start !== S.day || !fairAvailable(def) || S.events.cancelled[key]) return;
        if (S.events.active.some(function (a) { return a.id === def.id; })) return;
        var last = S.events.last[def.id]; if (last != null && S.day - last < (def.cooldown_days || 0)) return;
        if (def.once && S.events.fired[def.id]) return;
        var prev = S.reports.slice(-7), base = prev.length ? { revenue: prev.reduce(function (s, r) { return s + r.revenue; }, 0) / prev.length, visitors: prev.reduce(function (s, r) { return s + r.visitors; }, 0) / prev.length, days: prev.length } : null;
        S.events.active.push({ id: def.id, key: key, start: start, end: start + c.days - 1, baseline: base, sold: 0, soldBy: {}, revenue: 0, visitors: 0, byDay: [], missions: {}, bought: {}, boughtTimes: {} });
        S.events.last[def.id] = S.day; S.events.fired[def.id] = true;
        S.events.notices.push({ type: "announce", id: def.id, start: start });
        logEvent("fair_start", def.id);
      });
      fireIncidents(["first_open"]);
    }
    function grant(a, mis, book) {
      book = book || a.missions;
      if (book[mis.id]) return; // rewards are paid once, also across reloads
      book[mis.id] = S.day;
      var r = mis.reward || {};
      if (r.equipment) S.equipment[r.equipment] = (S.equipment[r.equipment] || 0) + 1; // pt-track prize printed as equipment (炊飯器 → one more toaster slot)
      if (r.ingredient_id && eng.ingredient(r.ingredient_id)) { S.research.rewardUnlocks = S.research.rewardUnlocks || {}; S.research.rewardUnlocks[r.ingredient_id] = S.day; }
      if (r.equipment || r.ingredient_id) S.events.notices.push({ type: "reward", id: a.id, day: S.day, message_ja: (r.label_ja || r.equipment || r.ingredient_id) + " を獲得しました" + (r.ingredient_id ? "（研究前でも仕入れられます）" : "") });
      if (r.cash) post("event_reward", r.cash, r.cash, a.id + ":" + mis.id);
      if (r.reputation) S.reputation = Math.min(100, S.reputation + r.reputation);
      if (r.rp) S.research.rp += r.rp; // research points (EVT07 reward)
      if (r.decoration && S.events.decorations.indexOf(r.decoration) < 0) S.events.decorations.push(r.decoration);
      if (r.recipe_ja) { // learn a reference recipe: its research-locked ingredients become buyable before the research
        var rr = recipeByName(r.recipe_ja);
        if (rr) { S.research.rewardUnlocks = S.research.rewardUnlocks || {}; rr.parts.forEach(function (p) { if (eng.ingredient(p.ingredient_id).unlock_id) S.research.rewardUnlocks[p.ingredient_id] = S.day; }); }
        // a sauce recipe (かつめしソース / マルシェ野菜ソース) names an ingredient: learning it makes that ingredient buyable
        var ri = rr ? null : ingredientByName(r.recipe_ja);
        if (ri && ri.unlock_id) { S.research.rewardUnlocks = S.research.rewardUnlocks || {}; S.research.rewardUnlocks[ri.id] = S.day; }
        S.events.notices.push({ type: "reward", id: a.id, day: S.day, message_ja: "レシピ「" + (rr ? rr.name_ja : r.recipe_ja) + "」を習得しました" + (rr ? "（必要な食材を研究前でも仕入れられます）" : ri ? "（食材「" + ri.name_ja + "」を研究前でも仕入れられます）" : "") });
      }
      logEvent(book === a.missions ? "mission" : "pt_reward", a.id, { mission: mis.id });
    }
    // event Pt (fairs whose screen prints a Pt reward track): charged prices of the fair's items ÷ yen_per_pt, marks paid once at day close
    function eventPt(a, def) { var tr = def.pt_track; if (!tr) return null; var y = 0, by = a.yenBy || {}; Object.keys(by).forEach(function (k) { y += by[k]; }); return Math.floor(y / (tr.yen_per_pt || 10)); }
    function missionProgress(a, mis, final) {
      if (mis.type === "sell") {
        var n = mis.items ? mis.items.reduce(function (s, id) { return s + (a.soldBy[id] || 0); }, 0) : a.sold;
        return { value: n, goal: mis.count, done: n >= mis.count };
      }
      if (mis.type === "sell_kinds") { var k = Object.keys(a.soldBy).filter(function (id) { return a.soldBy[id] > 0; }).length; return { value: k, goal: mis.count, done: k >= mis.count }; }
      if (mis.type === "purchase") { // ingredient bought while the fair runs: portions, or number of orders ("times")
        var b = (mis.unit === "times" ? a.boughtTimes : a.bought) || {}, q = b[mis.ingredient_id] || 0;
        return { value: q, goal: mis.count, done: q >= mis.count };
      }
      if (mis.type === "revenue") return { value: a.revenue, goal: mis.count, done: a.revenue >= mis.count };
      if (mis.type === "research") return { value: a.researched ? 1 : 0, goal: 1, done: !!a.researched }; // a new composition with the fair's ingredient tasted during the fair
      if (mis.type === "visitors") return { value: a.visitors, goal: mis.count, done: a.visitors >= mis.count };
      if (mis.type === "satisfaction") { // average customer satisfaction (0–100) over the fair's days, judged when it ends
        var sv = a.satN ? Math.round(a.satSum / a.satN) : null;
        return { value: sv, goal: mis.count, done: !!final && sv != null && sv >= mis.count };
      }
      if (mis.type === "revenue_ratio") {
        var days = a.byDay.length, avg = days ? a.revenue / days : 0, ratio = a.baseline && a.baseline.revenue > 0 ? avg / a.baseline.revenue : null;
        return { value: ratio, goal: mis.ratio, done: !!final && ratio != null && ratio >= mis.ratio, noBaseline: ratio == null };
      }
      return { value: 0, goal: 0, done: false };
    }
    function dayRevenue() {
      return S.ledger.reduce(function (s, e) { if (e.day !== S.day || e.type !== "sale") return s; var o = orderById(e.ref); return s + (o ? o.price : 0); }, 0);
    }
    function finishFair(a, cancelled) {
      var def = eventDef(a.id), res = JSON.parse(JSON.stringify(a));
      res.cancelled = !!cancelled; res.endedDay = S.day;
      res.missionResults = def.missions.map(function (m) { var p = missionProgress(a, m, true); return { id: m.id, done: !!a.missions[m.id], value: p.value, goal: p.goal }; });
      S.events.history.push(res);
      S.events.active = S.events.active.filter(function (x) { return x !== a; });
      S.events.notices.push({ type: "result", id: a.id, start: a.start });
      logEvent(cancelled ? "fair_cancel" : "fair_end", a.id);
    }
    function eventsOnClose() {
      var rev = dayRevenue();
      S.events.active.slice().forEach(function (a) {
        var def = eventDef(a.id), daySold = a.byDay.reduce(function (s, d) { return s - d.sold; }, a.sold);
        a.visitors += S.dayStats.arrivals; a.revenue += rev;
        S.dayStats.satisfaction.forEach(function (v) { a.satSum = (a.satSum || 0) + v; a.satN = (a.satN || 0) + 1; });
        a.byDay.push({ day: S.day, revenue: rev, visitors: S.dayStats.arrivals, sold: daySold });
        var final = S.day >= a.end;
        def.missions.forEach(function (m) { if (missionProgress(a, m, final).done) grant(a, m); });
        if (def.pt_track) { var pt = eventPt(a, def); a.ptMarks = a.ptMarks || {}; def.pt_track.marks.forEach(function (mk) { if (pt >= mk.pt) grant(a, { id: "pt" + mk.pt, reward: mk.reward }, a.ptMarks); }); }
        if (final) finishFair(a, false);
      });
    }
    /* candidates are ids or { id, key (cooldown key, e.g. per item), message_ja, apply() }; at most 2 a day by priority, then id */
    function fireIncidents(cands) {
      var today = S.events.log.filter(function (e) { return e.kind === "incident" && e.day === S.day; }).length;
      cands.map(function (c) { var o = typeof c === "string" ? { id: c } : c; o.def = eventDef(o.id); o.key = o.key || o.id; return o; }).filter(function (o) {
        var d = o.def; if (!d) return false;
        if (d.once && S.events.fired[o.key]) return false;
        var last = S.events.last[o.key]; return !(last != null && S.day - last < (d.cooldown_days || 1));
      }).sort(function (a, b) { return b.def.priority - a.def.priority || (a.key < b.key ? -1 : 1); }).forEach(function (o) {
        if (today >= 2) return; today++;
        S.events.fired[o.key] = true; S.events.last[o.key] = S.day;
        if (o.apply) o.apply(o.def);
        S.events.notices.push({ type: "incident", id: o.id, day: S.day, message_ja: o.message_ja || null });
        logEvent("incident", o.id, o.key !== o.id ? { key: o.key } : null);
      });
    }
    /* incident effects: visitor boosts (viral / tv) and an ingredient price rise announced a day ahead */
    function boostMult(day) { return (S.events.boosts || []).reduce(function (m, b) { return day >= b.from && day <= b.to ? m * (1 + b.visitors) : m; }, 1); }
    function priceRise(ingId, day) { var p = S.events.priceUp; return p && p.ingredient_id === ingId && day >= p.from && day <= p.to ? p.cost : 0; }
    function addBoost(id, def) { S.events.boosts = (S.events.boosts || []).filter(function (b) { return b.to >= S.day; }); S.events.boosts.push({ id: id, from: S.day + 1, to: S.day + def.effect.days, visitors: def.effect.visitors }); }
    function soldToday(rep) { return rep.products || {}; }
    function incidentChecks(rep) {
      var c = [], sold = soldToday(rep), stores = 1 + liveBranches().length;
      Object.keys(sold).forEach(function (id) {
        if (sets[id] || sold[id] < 20) return;
        var r = getRecipe(id); if (!r) return;
        var res = evalRecipe(r), name = r.name_ja || id;
        if (S.extraRecipes[id] && res.axes[7] >= 75) c.push({ id: "viral", key: "viral:" + id, message_ja: "「" + name + "」がSNSで話題に！明日から3日間、来店が増えます。", apply: function (d) { addBoost("viral:" + id, d); } });
        if (["B", "C", "F"].indexOf(res.rank) >= 0) {
          var seg = Object.keys(rep.segments || {}).sort(function (a, b) { return rep.segments[b] - rep.segments[a]; }).slice(0, 2).join("・");
          c.push({ id: "unexpected_hit", key: "unexpected_hit:" + id, message_ja: "試食" + res.rank + "の「" + name + "」が1日" + sold[id] + "個売れる意外な人気です（多い客層：" + seg + "）。" });
        }
      });
      if (S.reputation >= 80 && totalCompleted() >= 1000) c.push({ id: "tv", apply: function (d) { addBoost("tv", d); } });
      [2, 5, 10].forEach(function (n) { if (stores >= n) c.push("store_milestone_" + n); });
      var pd = eventDef("ingredient_price");
      if (pd && !(S.events.priceUp && S.events.priceUp.to >= S.day) && rngFloat(R.events) < pd.trigger.chance) {
        var used = {}; S.menu.forEach(function (m) { components(m.id).forEach(function (rid) { var rr = getRecipe(rid); if (rr) rr.parts.forEach(function (p) { used[p.ingredient_id] = 1; }); }); });
        var ids = Object.keys(used).sort();
        if (ids.length) {
          var ing = eng.ingredient(ids[Math.floor(rngFloat(R.events) * ids.length)]), from = S.day + 1 + pd.trigger.notice_days;
          c.push({ id: "ingredient_price", message_ja: "お知らせ：" + (from) + "日目から" + pd.effect.days + "日間、「" + ing.name_ja + "」の仕入れ値が" + Math.round(pd.effect.cost * 100) + "%上がります。必要なら今のうちに仕入れましょう。",
            apply: function (d) { S.events.priceUp = { ingredient_id: ing.id, from: from, to: from + d.effect.days - 1, cost: d.effect.cost }; } });
        }
      }
      return c;
    }
    function incidentsAfterReport(rep) {
      var c = [];
      if (rep.profit > 0) c.push("first_profit");
      if (rep.stockout > 0 && rep.completed > 0) c.push("sellout");
      fireIncidents(c.concat(incidentChecks(rep)));
    }
    function queueCheck() {
      var q = EV.incidents.filter(function (d) { return d.id === "queue"; })[0]; if (!q) return;
      var n = S.customers.filter(function (c) { return c.state === "queue"; }).length;
      if (n >= q.trigger.count) { if (S.events.queueSince == null) S.events.queueSince = S.sec; else if (S.sec - S.events.queueSince >= q.trigger.sec) { fireIncidents(["queue"]); S.events.queueSince = null; } }
      else S.events.queueSince = null;
    }
    function announceFair(id) {
      var def = eventDef(id); if (!def || !def.trigger.calendar || S.phase !== "PLANNING") return { ok: false, reason: "phase" };
      var sch = fairSchedule(calendar(S.day).year).concat(fairSchedule(calendar(S.day).year + 1)).filter(function (x) { return x.def.id === id && (x.status === "upcoming" || x.status === "active"); })[0];
      if (!sch) return { ok: false, reason: "none" };
      if (S.events.announced[sch.key]) return { ok: false, reason: "done" };
      if (S.cash < EV.announce.cost_yen) return { ok: false, reason: "cash" };
      post("ads", -EV.announce.cost_yen, -EV.announce.cost_yen, "announce:" + sch.key);
      S.events.announced[sch.key] = S.day; return { ok: true, key: sch.key };
    }
    function cancelFair(id) {
      if (S.phase !== "PLANNING") return { ok: false, reason: "phase" };
      var a = S.events.active.filter(function (x) { return x.id === id; })[0];
      if (a) { finishFair(a, true); return { ok: true, ended: true }; } // rewards and sales already earned stay
      var cal = calendar(S.day), sch = fairSchedule(cal.year).concat(fairSchedule(cal.year + 1)).filter(function (x) { return x.def.id === id && x.status === "upcoming"; })[0];
      if (!sch) return { ok: false, reason: "none" };
      S.events.cancelled[sch.key] = S.day; return { ok: true, key: sch.key };
    }
    function takeNotice() { return S.events.notices.shift() || null; }

    /* ---------- ledger ---------- */
    /* wages, rent, utilities and branch running costs are owed: cash never goes below zero, the unpaid part becomes debt
       (store_operations_and_economy.md: 未払い債務→翌日計画で優先支払、3日で営業停止、7日でゲームオーバー). The profit is the full cost. */
    function owe(type, amount, ref) {
      amount = Math.round(amount); var pay = Math.max(0, Math.min(S.cash, amount));
      var e = post(type, -pay, -amount, ref); if (amount > pay) { S.debt += amount - pay; e.unpaid = amount - pay; }
      return e;
    }
    function payDebt() {
      if (!S.debt) return 0;
      var pay = Math.max(0, Math.min(S.cash, S.debt)); if (!pay) return 0;
      post("debt_payment", -pay, 0, "debt"); S.debt -= pay; return pay;
    }
    function post(type, cash, profit, ref) {
      var e = { id: "ev_" + S.next.event++, day: S.day, sec: S.sec, type: type, cash: Math.round(cash), profit: Math.round(profit), ref: ref || null };
      S.cash += e.cash; S.ledger.push(e); return e;
    }

    /* ---------- inventory ---------- */
    function addLot(id, qty, day) { S.lots.push({ id: "lot_" + S.next.lot++, ingredient_id: id, qty: qty, reserved: 0, expiry_day: day + eng.ingredient(id).expiry_days }); }
    /* storage (store_operations_and_economy.md: fridge / freezer "容量300人前換算" per unit, "納品は保管容量不足分を受領拒否して
       返金", ambient unlimited in M2). The whole fridge / freezer holds 300 portions per unit, all chilled / frozen ingredients
       together (user 2026-12-02: 庫内合計で厳しく). Counted in standard portions over the main store's unexpired lots. */
    function storageOf(id) { var s = eng.ingredient(id).storage; return s === "chilled" ? "fridge" : s === "frozen" ? "freezer" : null; }
    function storageCap(eq) { var e = C.equipment.filter(function (q) { return q.id === eq; })[0]; return (S.equipment[eq] || 0) * ((e && e.storage_capacity_portions) || 0); }
    function storageUsed(eq) { return S.lots.reduce(function (s, l) { return storageOf(l.ingredient_id) === eq && l.expiry_day > S.day ? s + l.qty / eng.ingredient(l.ingredient_id).portion_quantity : s; }, 0); }
    function storageInfo() { return ["fridge", "freezer"].map(function (eq) { return { id: eq, used: Math.round(storageUsed(eq)), cap: storageCap(eq) }; }); }
    function storageRoom(id) { var eq = storageOf(id); return eq ? Math.max(0, Math.floor(storageCap(eq) - storageUsed(eq))) : Infinity; }
    function receive(p) { // a main-store delivery: what does not fit is refused and refunded
      var ing = eng.ingredient(p.ingredient_id), eq = storageOf(p.ingredient_id), qty = p.qty;
      if (eq) {
        var portions = qty / ing.portion_quantity, room = storageRoom(p.ingredient_id);
        if (portions > room) {
          var refused = portions - room, refund = Math.round((p.cost != null ? p.cost / portions : ing.portion_cost_yen) * refused);
          qty = room * ing.portion_quantity;
          if (refund) post("purchase_refund", refund, 0, p.ingredient_id);
          (S.refused = S.refused || []).push({ day: S.day, sec: S.sec, ingredient_id: p.ingredient_id, portions: refused, refund: refund });
          if (S.refused.length > 30) S.refused.shift();
        }
      }
      if (qty > 0) addLot(p.ingredient_id, qty, S.day);
    }
    function available(id) { return S.lots.reduce(function (s, l) { return l.ingredient_id === id && l.expiry_day > S.day ? s + l.qty - l.reserved : s; }, 0); }
    function needsOf(menuId) { var need = {}; components(menuId).forEach(function (rid) { getRecipe(rid).parts.forEach(function (p) { need[p.ingredient_id] = (need[p.ingredient_id] || 0) + p.quantity; }); }); return need; }
    function canMake(menuId) { var need = needsOf(menuId); return Object.keys(need).every(function (k) { return available(k) >= need[k]; }); }
    function reserve(menuId) {
      var need = needsOf(menuId), taken = [];
      if (!canMake(menuId)) return null;
      Object.keys(need).sort().forEach(function (k) {
        var left = need[k];
        S.lots.filter(function (l) { return l.ingredient_id === k && l.expiry_day > S.day; }).sort(function (a, b) { return a.expiry_day - b.expiry_day || (a.id < b.id ? -1 : 1); }).forEach(function (l) {
          var t = Math.min(left, l.qty - l.reserved); if (t <= 0) return; l.reserved += t; left -= t; taken.push([l.id, t, k]);
        });
      });
      return taken;
    }
    function release(taken) { taken.forEach(function (t) { var l = lotById(t[0]); if (l) l.reserved -= t[1]; }); }
    function consume(taken) {
      var cost = 0;
      taken.forEach(function (t) { var l = lotById(t[0]), ing = eng.ingredient(t[2]); l.reserved -= t[1]; l.qty -= t[1]; cost += ing.portion_cost_yen * t[1] / ing.portion_quantity; S.dayStats.used[t[2]] = (S.dayStats.used[t[2]] || 0) + t[1]; });
      S.lots = S.lots.filter(function (l) { return l.qty > 0; });
      return cost;
    }
    function lotById(id) { for (var k = 0; k < S.lots.length; k++) if (S.lots[k].id === id) return S.lots[k]; return null; }
    function seedInitialStock() {
      var need = {};
      function addRecipe(rid, n) { getRecipe(rid).parts.forEach(function (p) { need[p.ingredient_id] = Math.max(need[p.ingredient_id] || 0, p.quantity * n); }); }
      // classic 40, fries 40, cola 40 servings; other initial ingredients 10 servings each (shared items take the max)
      master.ingredients.ingredients.forEach(function (ing) { if (!ing.unlock_id) need[ing.id] = ing.portion_quantity * 10; });
      var extra = Object.keys(need).filter(function (k) { return need[k] === eng.ingredient(k).portion_quantity * 10; });
      ["classic_v1", "fries_v1", "cola_v1"].forEach(function (rid) { addRecipe(rid, 40); });
      // the start fits the fridge / freezer (300 portions each, all items together): the 10-serving extras are trimmed evenly,
      // the 40 servings for the opening menu stay (initial chilled stock was 374 / 300)
      ["fridge", "freezer"].forEach(function (eq) {
        var ids = Object.keys(need).filter(function (k) { return storageOf(k) === eq; }), ex = ids.filter(function (k) { return extra.indexOf(k) >= 0 && need[k] === eng.ingredient(k).portion_quantity * 10; });
        var sum = ids.reduce(function (s, k) { return s + need[k] / eng.ingredient(k).portion_quantity; }, 0), over = sum - storageCap(eq);
        if (over > 0 && ex.length) { var cut = Math.min(10, Math.ceil(over / ex.length)); ex.forEach(function (k) { need[k] = eng.ingredient(k).portion_quantity * (10 - cut); }); }
      });
      Object.keys(need).sort().forEach(function (k) { if (need[k] > 0) addLot(k, need[k], S.day); });
    }
    seedInitialStock();

    function placePurchase(id, portions, emergency) {
      var ing = eng.ingredient(id);
      if (!isUnlocked(ing.id)) return { ok: false, reason: "locked" };
      if (!inSeason(ing.id)) return { ok: false, reason: "season" };
      portions = Math.floor(portions); if (!(portions >= 1)) return { ok: false, reason: "qty" };
      if (emergency && (S.phase === "PLANNING" || S.emergencyToday >= 2)) return { ok: false, reason: "emergency_limit" };
      var disc = S.events.active.reduce(function (d, a) { var e = (eventDef(a.id) || {}).effect || {}; return (e.discount_ingredients || []).indexOf(id) >= 0 ? Math.max(d, e.purchase_discount || 0) : d; }, 0); // fair effect: cheaper local ingredient
      var cost = Math.round(ing.portion_cost_yen * portions * (emergency ? 1.25 : 1) * (1 - disc) * (1 + priceRise(ing.id, S.day)));
      if (cost > S.cash) return { ok: false, reason: "cash" };
      post("purchase", -cost, 0, id);
      S.events.active.forEach(function (a) { a.bought = a.bought || {}; a.boughtTimes = a.boughtTimes || {}; a.bought[id] = (a.bought[id] || 0) + portions; a.boughtTimes[id] = (a.boughtTimes[id] || 0) + 1; });
      S.purchases.push({ ingredient_id: id, qty: portions * ing.portion_quantity, arrive_day: emergency ? S.day : S.day + 1, arrive_sec: emergency ? S.sec + 3600 : 0, cost: cost });
      if (emergency) S.emergencyToday++;
      return { ok: true, cost: cost };
    }
    function recommendedOrder(id) {
      var last = S.usage.slice(-3), ing = eng.ingredient(id);
      var avg = last.length ? last.reduce(function (s, u) { return s + (u[id] || 0); }, 0) / last.length : (["classic_v1"].some(function () { return true; }) ? 0 : 0);
      var incoming = S.purchases.reduce(function (s, p) { return p.ingredient_id === id ? s + p.qty : s; }, 0);
      var units = Math.max(0, avg * 1.2 - available(id) - incoming);
      return Math.ceil(units / ing.portion_quantity);
    }

    /* ---------- M3: chain stores, rivals and catchment allocation (map_and_store_layout.md §2) ----------
       The main store (west_01) keeps the tick simulation. Other own stores and rivals are settled in aggregate at close
       (asset_production_and_test_plan: "M2は画面外店舗なし、M3で集計処理"). Each district's potential customers are shared
       between every store within route cost 6 by attraction, with a no-visit weight of 0.25 (expected values, so the split is
       deterministic and never exceeds the district's potential). The main store's arrivals are scaled by
       (its share now / its share in the starting layout), so the M2 balance holds until the layout changes. */
    var RIVAL_NAMES = ["バーガーキャッスル", "グリルハウス", "モグモグバーガー", "サンセットダイナー", "ビッグバンズ", "ハッピーグリル", "まちかどバーガー", "ロードサイドグリル"];
    var ROUTE = (function () {
      var ids = C.districts.map(function (d) { return d.id; }), out = {};
      ids.forEach(function (src) {
        var dist = {}; ids.forEach(function (k) { dist[k] = Infinity; }); dist[src] = 0;
        var todo = ids.slice();
        while (todo.length) {
          todo.sort(function (a, b) { return dist[a] - dist[b] || (a < b ? -1 : 1); }); var u = todo.shift();
          C.edges.forEach(function (e) { var v = e.from === u ? e.to : e.to === u ? e.from : null; if (v && dist[u] + e.cost < dist[v]) dist[v] = dist[u] + e.cost; });
        }
        out[src] = dist;
      });
      return out;
    })();
    var siteById = {}; C.sites.forEach(function (s) { siteById[s.id] = s; });
    var districtById = {}; C.districts.forEach(function (d) { districtById[d.id] = d; });
    var CHAIN = { maxCost: 6, noVisit: .25, rivalCap: 150, branchCap: 150, perStaffCap: 75, buyRate: .85, rivalEvery: 14, rivalMax: 8, branchStaff: 2, g3: { profitDays: 7, reputation: 60 } };
    function newChain() {
      return {
        branches: [], // own stores other than the main store: { id, site_id, opened_day, reputation }
        rivals: C.rivals.map(function (r, i) { return { id: "rival_" + (i + 1), site_id: r.site_id, name_ja: RIVAL_NAMES[i], reputation: r.reputation, appeal: r.appeal, opened_day: 0 }; }),
        today: null, history: []
      };
    }
    S.chain = newChain();
    function liveBranches() { return S.chain.branches.filter(function (b) { return b.opened_day <= S.day && !(b.closed_from <= S.day); }); }
    function diff() { return DIFFICULTY[S.difficulty] || DIFFICULTY.normal; }
    function visibility(site) { return site.district_id === "station" || site.store_type === "roadside" ? 70 : 50; }
    function attraction(rep, appeal, site, cost) { return Math.max(0, (.3 + rep / 100) * (.3 + appeal / 100) * (.5 + visibility(site) / 100) / (1 + cost * .25)); }
    var appealDay = { day: -1, v: 0 };
    function menuAppeal() {
      if (appealDay.day === S.day) return appealDay.v;
      var items = S.menu.filter(function (m) { return m.active !== false; }), v = items.length ? items.reduce(function (s, m) { return s + appealOf(m, "general"); }, 0) / items.length : 0;
      appealDay = { day: S.day, v: v }; return v;
    }
    /* every store with its attraction inputs; layout "start" = main store + the initial rivals only */
    function storesFor(layout) {
      var me = S.reputation, ap = menuAppeal();
      var list = [{ id: "main", owner: "player", site: site0, rep: me, appeal: ap }];
      if (layout !== "start") liveBranches().forEach(function (b) { list.push({ id: b.id, owner: "player", site: siteById[b.site_id], rep: b.reputation, appeal: b.menu ? branchAppeal(b) : ap }); });
      // the starting layout is the standard-difficulty reference, so a harder rival appeal lowers the main store's share
      S.chain.rivals.forEach(function (r) { if (layout === "start" ? r.opened_day === 0 : r.opened_day <= S.day) list.push({ id: r.id, owner: "rival", site: siteById[r.site_id], rep: r.reputation, appeal: layout === "start" ? r.appeal : rivalAppeal(r) * diff().rivalAppeal, rival: r }); });
      return list;
    }
    function dayFactor(d) { var weekend = (S.day % 7 === 6 || S.day % 7 === 0); return (weekend ? (WEEKEND[d.id] || 1) : 1) * (S.weather === "雨" ? .85 : 1); }
    /* expected customers per store: { storeId: { total, from: { district: n } } } */
    function allocate(layout) {
      var stores = storesFor(layout), out = {};
      stores.forEach(function (s) { out[s.id] = { total: 0, from: {} }; });
      C.districts.forEach(function (d) {
        var pot = d.base_daily_demand * dayFactor(d), w = stores.map(function (s) { var c = ROUTE[d.id][s.site.district_id]; return c > CHAIN.maxCost ? 0 : attraction(s.rep, s.appeal, s.site, c); });
        var sum = w.reduce(function (a, b) { return a + b; }, 0) + CHAIN.noVisit;
        stores.forEach(function (s, i) { if (w[i]) { var n = pot * w[i] / sum; out[s.id].total += n; out[s.id].from[d.id] = n; } });
      });
      return out;
    }
    function mainShareFactor() { var now = allocate("now").main.total, base = allocate("start").main.total; return base ? now / base : 1; }
    function takenSites() { var t = {}; t[site0.id] = "player"; S.chain.branches.forEach(function (b) { if (!(b.closed_from <= S.day)) t[b.site_id] = "player"; }); S.chain.rivals.forEach(function (r) { t[r.site_id] = "rival"; }); return t; }
    function profitDays() { return S.reports.filter(function (r) { return r.profit > 0; }).length; }
    /* why a site cannot be opened right now (null = ok). G3: 7 profitable days, reputation 60, cash */
    function canOpen(siteId) {
      var site = siteById[siteId];
      if (!site) return "区画が見つかりません";
      if (takenSites()[siteId]) return "この区画は使用中です";
      if (S.phase !== "PLANNING") return "出店は営業開始前（計画中）に行えます";
      if (profitDays() < CHAIN.g3.profitDays) return "出店条件：黒字日 " + profitDays() + " / " + CHAIN.g3.profitDays + "日";
      if (S.reputation < CHAIN.g3.reputation) return "出店条件：評判 " + Math.floor(S.reputation) + " / " + CHAIN.g3.reputation;
      if (S.cash < site.opening_cost_yen) return "資金が足りません（開店費用 " + site.opening_cost_yen + "円）";
      return null;
    }
    function openStore(siteId) {
      var why = canOpen(siteId); if (why) return { ok: false, reason: why };
      var id = "store_" + (S.chain.branches.length + 2), fc = forecastSite(siteId);
      var b = { id: id, site_id: siteId, opened_day: S.day + 0, reputation: C.economy.initial_reputation, staff: CHAIN.branchStaff };
      S.chain.branches.push(b);
      post("store_open", -siteById[siteId].opening_cost_yen, 0, id); // an asset purchase: cash only, like equipment
      initBranch(b, Math.min(branchCap(b), fc ? fc.completed : 0)); // own menu (main items its equipment can make) + first-day stock
      return { ok: true, id: id };
    }
    /* staff count of an aggregate store (1–4): each person handles 75 orders a day and costs a full-day wage */
    function setBranchStaff(id, n) {
      var b = S.chain.branches.filter(function (x) { return x.id === id; })[0];
      if (!b || b.closed_from) return { ok: false, reason: "店舗が見つかりません" };
      if (S.phase !== "PLANNING") return { ok: false, reason: "人員は営業開始前（計画中）に変更できます" };
      b.staff = Math.max(1, Math.min(4, n | 0)); return { ok: true, staff: b.staff };
    }
    function branchCap(b) { return CHAIN.perStaffCap * (b.staff || CHAIN.branchStaff); }
    function closeStore(id) {
      var b = S.chain.branches.filter(function (x) { return x.id === id; })[0];
      if (!b) return { ok: false, reason: "店舗が見つかりません" };
      if (b.closed_from) return { ok: false, reason: "閉店手続き済みです" };
      b.closed_from = S.phase === "PLANNING" && b.opened_day >= S.day ? S.day : S.day + 1; // not yet opened → cancelled today, otherwise from tomorrow
      return { ok: true, from: b.closed_from };
    }
    /* forecast for the map panel: expected daily visitors if a store opened at siteId today (±25 %, not a promise) */
    function forecastSite(siteId) {
      var site = siteById[siteId]; if (!site) return null;
      var ap = menuAppeal(), me = C.economy.initial_reputation, n = 0, stores = storesFor("now");
      C.districts.forEach(function (d) {
        var c = ROUTE[d.id][site.district_id]; if (c > CHAIN.maxCost) return;
        var mine = attraction(me, ap, site, c), w = stores.reduce(function (s, x) { var k = ROUTE[d.id][x.site.district_id]; return s + (k > CHAIN.maxCost ? 0 : attraction(x.rep, x.appeal, x.site, k)); }, 0);
        n += d.base_daily_demand * mine / (w + mine + CHAIN.noVisit);
      });
      var visitors = Math.round(n * calib() * diff().demand);
      return { visitors: visitors, low: Math.round(visitors * .75), high: Math.round(visitors * 1.25), completed: Math.min(CHAIN.branchCap, Math.round(visitors * CHAIN.buyRate)) };
    }
    /* expected customers → arrivals: the main store's M2 arrivals per expected customer in the starting layout */
    function calib() {
      var saved = S.weather, wkDay = S.day; S.weather = "晴れ"; S.day = 1; // weekday, sunny
      var base = allocate("start").main.total; S.weather = saved; S.day = wkDay;
      return base ? district.base_daily_demand * C.economy.initial_visit_rate / base : 1;
    }
    /* per-branch menu and stock (2026-12-01; until then a branch borrowed the main store's ticket and cost rate).
       Each own store keeps: menu (ids from the main store's registered menu; prices are chain-wide = the main menu price),
       lots / purchases (ingredient quantities like the main store; arrive next morning, expire on the ingredient's days),
       auto (restock after closing for tomorrow's expected orders × 1.1). Settlement stays aggregate and deterministic:
       expected orders = min(staff cap, visitors × buy rate), split over the branch menu by appeal weight (appeal/100)²
       (largest remainder), each item sells what its stock allows (the rest is a stockout). Cash: purchases pay at order,
       COGS is booked when stock is used, expired stock is booked as waste. Branch equipment = the opening set, so items
       needing other equipment cannot go on a branch menu. Branch sales do not count toward fair missions. */
    var BR = { cover: 1.1 };
    function branchById(id) { return S.chain.branches.filter(function (x) { return x.id === id; })[0] || null; }
    function branchCanSell(menuId) {
      if (!S.menu.some(function (m) { return m.id === menuId; })) return "本店のメニューに登録されていません";
      var miss = []; components(menuId).forEach(function (rid) { requiredEquipment(rid).forEach(function (e) { if (!store0.equipment[e] && miss.indexOf(e) < 0) miss.push(e); }); });
      return miss.length ? "支店にない設備が必要です：" + miss.join("・") : null;
    }
    function branchMenu(b) { return (b.menu || []).filter(function (id) { var m = S.menu.filter(function (x) { return x.id === id; })[0]; return !!m; }); }
    function setBranchMenu(id, menuId, on) {
      var b = branchById(id); if (!b || b.closed_from) return { ok: false, reason: "店舗が見つかりません" };
      if (S.phase !== "PLANNING") return { ok: false, reason: "メニューは営業開始前（計画中）に変更できます" };
      if (on) { var why = branchCanSell(menuId); if (why) return { ok: false, reason: why }; if (b.menu.indexOf(menuId) < 0) b.menu.push(menuId); }
      else b.menu = b.menu.filter(function (x) { return x !== menuId; });
      return { ok: true, menu: b.menu.slice() };
    }
    function setBranchAuto(id, on) { var b = branchById(id); if (!b) return false; b.auto = !!on; return true; }
    function bAvail(b, ingId) { return (b.lots || []).reduce(function (s, l) { return l.ingredient_id === ingId && l.expiry_day > S.day ? s + l.qty : s; }, 0); }
    function bIncoming(b, ingId) { return (b.purchases || []).reduce(function (s, p) { return p.ingredient_id === ingId ? s + p.qty : s; }, 0); }
    function bTake(b, ingId, qty) { // FIFO by expiry; returns the cost of what was taken
      var ing = eng.ingredient(ingId), cost = 0;
      b.lots.filter(function (l) { return l.ingredient_id === ingId && l.expiry_day > S.day; }).sort(function (x, y) { return x.expiry_day - y.expiry_day || x.n - y.n; }).forEach(function (l) {
        var t = Math.min(qty, l.qty); if (t <= 0) return; l.qty -= t; qty -= t; cost += ing.portion_cost_yen * t / ing.portion_quantity;
      });
      b.lots = b.lots.filter(function (l) { return l.qty > 0; });
      return cost;
    }
    function branchOrder(b, ingId, portions, today) {
      var ing = eng.ingredient(ingId); portions = Math.max(0, Math.floor(portions)); if (!portions) return { ok: false, reason: "qty" };
      if (!isUnlocked(ingId)) return { ok: false, reason: "locked" };
      var cost = Math.round(ing.portion_cost_yen * portions * (1 + priceRise(ingId, S.day)));
      if (cost > S.cash) return { ok: false, reason: "cash" };
      post("branch_purchase", -cost, 0, b.id);
      b.purchases.push({ ingredient_id: ingId, qty: portions * ing.portion_quantity, arrive_day: today ? S.day : S.day + 1, cost: cost });
      return { ok: true, cost: cost };
    }
    function orderBranch(id, ingId, portions) {
      var b = branchById(id); if (!b || b.closed_from) return { ok: false, reason: "店舗が見つかりません" };
      return branchOrder(b, ingId, portions, false);
    }
    /* expected orders per item for a number of orders, by appeal weight (largest remainder, ids break ties) */
    function branchSplit(b, orders) {
      var ids = branchMenu(b), w = ids.map(function (id) { var m = S.menu.filter(function (x) { return x.id === id; })[0]; var a = appealOf(m, "general") / 100; return a * a; });
      var tot = w.reduce(function (s, x) { return s + x; }, 0), out = {}; if (!tot) return out;
      var raw = ids.map(function (id, i) { return { id: id, v: orders * w[i] / tot }; }), given = 0;
      raw.forEach(function (r) { out[r.id] = Math.floor(r.v); given += out[r.id]; });
      raw.sort(function (x, y) { return (y.v - Math.floor(y.v)) - (x.v - Math.floor(x.v)) || (x.id < y.id ? -1 : 1); }).slice(0, Math.max(0, Math.round(orders) - given)).forEach(function (r) { out[r.id]++; });
      return out;
    }
    function branchNeed(b, want) { // portions to order for tomorrow: expected item orders × 1.1, minus stock still good tomorrow and what is coming
      var need = {}, out = [];
      Object.keys(want).forEach(function (mid) { var n = want[mid] * BR.cover, nd = needsOf(mid); Object.keys(nd).forEach(function (k) { need[k] = (need[k] || 0) + nd[k] * n; }); });
      Object.keys(need).sort().forEach(function (k) {
        var ing = eng.ingredient(k), good = (b.lots || []).reduce(function (s, l) { return l.ingredient_id === k && l.expiry_day > S.day + 1 ? s + l.qty : s; }, 0);
        var p = Math.ceil((need[k] - good - bIncoming(b, k)) / ing.portion_quantity); if (p > 0) out.push({ ingredient_id: k, portions: p });
      });
      return out;
    }
    function restockBranch(b, want) { cashShort(b, branchNeed(b, want).filter(function (r) { return branchOrder(b, r.ingredient_id, r.portions, false).reason === "cash"; }).length); }
    function cashShort(b, n) { if (n) S.events.notices.push({ type: "branch", id: b.id, day: S.day, message_ja: (S.chain.branches.indexOf(b) + 2) + "号店：資金不足で食材" + n + "品目を発注できませんでした（欠品します）" }); }
    /* what auto restock would order now (UI09 branch view): from the last day's orders, or the forecast before the first day */
    function branchRecommended(id) {
      var b = branchById(id); if (!b) return [];
      var orders = b.last ? b.last.orders : Math.min(branchCap(b), Math.round((forecastSite(b.site_id) || { completed: 0 }).completed));
      return branchNeed(b, branchSplit(b, orders));
    }
    function branchAppeal(b) {
      var ids = branchMenu(b); if (!ids.length) return 0;
      return ids.reduce(function (s, id) { return s + appealOf(S.menu.filter(function (x) { return x.id === id; })[0], "general"); }, 0) / ids.length;
    }
    function initBranch(b, expectedOrders, free) { // free: stock handed over without a purchase (old saves)
      b.menu = S.menu.filter(function (m) { return m.active !== false && !branchCanSell(m.id); }).map(function (m) { return m.id; });
      b.lots = []; b.purchases = []; b.auto = true; b.lotSeq = 0; b.last = null;
      // opening stock for the first day, paid now and delivered for today
      var want = branchSplit(b, expectedOrders || 0), need = {};
      Object.keys(want).forEach(function (mid) { var nd = needsOf(mid); Object.keys(nd).forEach(function (k) { need[k] = (need[k] || 0) + nd[k] * want[mid] * BR.cover; }); });
      var short = 0;
      Object.keys(need).sort().forEach(function (k) {
        var ing = eng.ingredient(k), p = Math.ceil(need[k] / ing.portion_quantity);
        if (free) b.purchases.push({ ingredient_id: k, qty: p * ing.portion_quantity, arrive_day: S.day, cost: 0 }); else if (branchOrder(b, k, p, true).reason === "cash") short++;
      });
      cashShort(b, short);
    }
    /* close of day for one branch: receive, expire, sell from stock, book, restock. Returns the day's figures. */
    function branchReceive(b) { b.purchases = b.purchases.filter(function (p) { if (p.arrive_day <= S.day) { b.lots.push({ n: ++b.lotSeq, ingredient_id: p.ingredient_id, qty: p.qty, expiry_day: S.day + eng.ingredient(p.ingredient_id).expiry_days }); return false; } return true; }); }
    function settleBranch(b, visitors) {
      branchReceive(b); // same-day opening stock (and anything not yet received)
      var waste = 0; b.lots = b.lots.filter(function (l) { if (l.expiry_day <= S.day) { var ing = eng.ingredient(l.ingredient_id); waste += ing.portion_cost_yen * l.qty / ing.portion_quantity; return false; } return true; });
      if (waste) post("branch_waste", 0, -waste, b.id);
      var orders = Math.min(branchCap(b), Math.round(visitors * CHAIN.buyRate)), want = branchSplit(b, orders), sold = {}, revenue = 0, cogs = 0, done = 0;
      Object.keys(want).sort(function (x, y) { return want[y] - want[x] || (x < y ? -1 : 1); }).forEach(function (mid) {
        var nd = needsOf(mid), can = Object.keys(nd).reduce(function (m, k) { return Math.min(m, Math.floor(bAvail(b, k) / nd[k])); }, Infinity), n = Math.min(want[mid], can === Infinity ? 0 : can);
        if (n <= 0) return;
        Object.keys(nd).sort().forEach(function (k) { cogs += bTake(b, k, nd[k] * n); });
        var price = S.menu.filter(function (x) { return x.id === mid; })[0].price;
        sold[mid] = n; revenue += n * price; done += n;
      });
      revenue = Math.round(revenue); cogs = Math.round(cogs);
      post("branch_sales", revenue, revenue, b.id); if (cogs) post("branch_cogs", 0, -cogs, b.id);
      b.last = { day: S.day, visitors: visitors, orders: orders, sold: sold, stockout: orders - done, waste: Math.round(waste) };
      if (b.auto && !(b.closed_from <= S.day + 1)) restockBranch(b, want);
      return { done: done, revenue: revenue, cogs: cogs, waste: Math.round(waste), stockout: orders - done };
    }

    /* close: settle own branches and rivals, update their reputation, record market share; every 14 days a rival may open */
    function settleChain() {
      var alloc = allocate("now"), k = calib(), st = S.dayStats, rep = { day: S.day, stores: [] };
      rep.stores.push({ id: "main", owner: "player", site_id: site0.id, visitors: st.arrivals, completed: st.completed });
      S.chain.branches.forEach(function (b) { // closed branches: stock left on hand or on the way is written off
        if (!(b.closed_from <= S.day) || !b.lots || (!b.lots.length && !b.purchases.length)) return;
        var v = b.lots.reduce(function (s, l) { var ing = eng.ingredient(l.ingredient_id); return s + ing.portion_cost_yen * l.qty / ing.portion_quantity; }, 0) + b.purchases.reduce(function (s, q) { return s + (q.cost || 0); }, 0);
        b.lots = []; b.purchases = []; if (v) post("branch_waste", 0, -v, b.id);
      });
      liveBranches().forEach(function (b) {
        var site = siteById[b.site_id], v = Math.round(alloc[b.id].total * k * diff().demand * (1 + adBonus(site.district_id)) * boostMult(S.day));
        var r = settleBranch(b, v), done = r.done, wages = (b.staff || CHAIN.branchStaff) * store0.hourly_wage_yen * (store0.close_sec - store0.open_sec) / 3600;
        var fixed = Math.round(site.rent_yen_month / C.economy.rent_days) + C.economy.base_utilities_yen;
        owe("branch_wages", wages, b.id); owe("branch_fixed", fixed, b.id);
        // reputation follows the branch menu's appeal; turning people away for lack of stock costs satisfaction
        if (done) b.reputation = .9 * b.reputation + .1 * Math.min(100, branchAppeal(b)) * (.8 + .2 * done / (done + r.stockout));
        rep.stores.push({ id: b.id, owner: "player", site_id: b.site_id, visitors: v, completed: done, stockout: r.stockout, revenue: r.revenue, profit: r.revenue - r.cogs - r.waste - wages - fixed });
      });
      S.chain.rivals.forEach(function (r) {
        var v = Math.round(alloc[r.id].total * k * diff().demand), done = Math.min(CHAIN.rivalCap, Math.round(v * CHAIN.buyRate));
        if (done) r.reputation = .9 * r.reputation + .1 * r.appeal * (v * CHAIN.buyRate > CHAIN.rivalCap ? .9 : 1); // turning people away costs satisfaction
        rep.stores.push({ id: r.id, owner: "rival", site_id: r.site_id, visitors: v, completed: done });
      });
      var mine = 0, all = 0; rep.stores.forEach(function (s) { all += s.completed; if (s.owner === "player") mine += s.completed; });
      rep.share = all ? mine / all : null;
      S.chain.today = rep; S.chain.history.push({ day: S.day, share: rep.share, stores: rep.stores.map(function (s) { return [s.id, s.completed]; }) });
      if (S.chain.history.length > 30) S.chain.history.shift();
      if (S.day % CHAIN.rivalEvery === 0) { rivalPrices(); rivalExpansion(alloc); }
    }
    /* rival opening (rival_open): the district with the most demand nobody serves yet, among those with a free site */
    /* rival pricing (M4; the spec gives no rule, so this one is ours): every 14 days each open rival looks at its last
       14 days. Turning customers away on most days (at the 150/day cap) → price +5 %; under 60 % of capacity → price −5 %.
       Price index stays within 0.85–1.15 and moves the rival's appeal by −40 × (index − 1) (cheaper = more attractive). */
    var RIVAL_PRICE = { step: .05, min: .85, max: 1.15, appealPerIndex: 40, busyDays: .5, slowRatio: .6 };
    function rivalAppeal(r) { return r.appeal + Math.round((1 - (r.priceIndex || 1)) * RIVAL_PRICE.appealPerIndex); }
    function rivalPrices() {
      var recent = S.chain.history.slice(-CHAIN.rivalEvery);
      S.chain.rivals.forEach(function (r) {
        if (r.opened_day > S.day - 7) return; // new rivals wait
        var days = recent.map(function (h) { var p = h.stores.filter(function (x) { return x[0] === r.id; })[0]; return p ? p[1] : null; }).filter(function (v) { return v != null; });
        if (days.length < 7) return;
        var busy = days.filter(function (v) { return v >= CHAIN.rivalCap; }).length / days.length, avg = days.reduce(function (a, b) { return a + b; }, 0) / days.length;
        var before = r.priceIndex || 1, after = before;
        if (busy >= RIVAL_PRICE.busyDays) after = Math.min(RIVAL_PRICE.max, before + RIVAL_PRICE.step);
        else if (avg < CHAIN.rivalCap * RIVAL_PRICE.slowRatio) after = Math.max(RIVAL_PRICE.min, before - RIVAL_PRICE.step);
        after = Math.round(after * 100) / 100;
        if (after === before) return;
        r.priceIndex = after;
        S.events.notices.push({ type: "rival", id: r.id, day: S.day, message_ja: "競合店「" + r.name_ja + "」が" + (after < before ? "値下げ" : "値上げ") + "しました（価格 " + Math.round(after * 100) + "%）" });
      });
    }
    function rivalExpansion(alloc) {
      if (S.chain.rivals.length >= CHAIN.rivalMax) return null;
      var taken = takenSites(), best = null;
      C.districts.forEach(function (d) {
        var free = C.sites.filter(function (s) { return s.district_id === d.id && !taken[s.id] && s.id !== site0.id; });
        if (!free.length) return;
        var served = 0; Object.keys(alloc).forEach(function (id) { served += alloc[id].from[d.id] || 0; });
        var open = d.base_daily_demand - served;
        if (!best || open > best.open) best = { d: d, site: free[0], open: open };
      });
      if (!best) return null;
      var n = S.chain.rivals.length, r = { id: "rival_" + (n + 1), site_id: best.site.id, name_ja: RIVAL_NAMES[n % RIVAL_NAMES.length], reputation: 50, appeal: 60, opened_day: S.day + 1 };
      S.chain.rivals.push(r);
      S.events.notices.push({ type: "rival", id: r.id, day: S.day, message_ja: "競合店「" + r.name_ja + "」が" + best.d.name_ja + "に出店します" });
      return r;
    }

    /* ---------- research (progression_and_events.md §2) and goals G1–G4 (§1) ----------
       RP = floor(completed orders of the whole chain / 20) per day + 1 per new tasted burger composition (max 3 a day).
       Money and RP are paid at the start, one project at a time, no cancelling. Day 1 is the day after the start;
       progress is counted after closing and the unlock applies from the next planning phase. */
    var RESEARCH = [
      { id: "R1", name_ja: "食材調達", needs: ["G1"], cost: 30000, rp: 5, days: 2, effect_ja: "ライス・豚・エビ・白身魚・タルタル・海苔塩などと、加古川の野菜・果物・米/小麦バンズ・海苔・味噌を解放" },
      { id: "R2", name_ja: "特殊食材", needs: ["G2", "R1"], cost: 80000, rp: 12, days: 3, effect_ja: "モッツァレラ・ブルーチーズ・アボカド・あんこ・納豆・たこ焼きと加古川の栗を解放" },
      { id: "R3", name_ja: "高級食材", needs: ["G4", "R2"], cost: 200000, rp: 25, days: 5, effect_ja: "和牛などの高級食材を解放" },
      { id: "R4", name_ja: "高速厨房", needs: ["G3", "R1"], cost: 150000, rp: 20, days: 4, effect_ja: "大容量グリル・フライヤー（本店のグリルとフライヤーが各1台増える）" },
      { id: "R5", name_ja: "地域開発", needs: ["G4", "R2"], cost: 120000, rp: 18, days: 3, effect_ja: "北部食肉卸から加古川和牛・志方牛カツ・牛ホルモン・味噌漬け牛肉を仕入れられる" }
    ];
    var GOALS = [
      { id: "G1", name_ja: "地元の人気店", cond_ja: "累計100注文完了" },
      { id: "G2", name_ja: "商品開発店", cond_ja: "3種類の商品を各10個販売" },
      { id: "G3", name_ja: "2号店", cond_ja: "累計7黒字日・評判60以上" },
      { id: "G4", name_ja: "地域チェーン", cond_ja: "2店舗・累計1000注文" },
      { id: "G5", name_ja: "地域の顔", cond_ja: "5店舗・3地区以上で評判70" },
      { id: "G6", name_ja: "地域No.1", cond_ja: "10店舗・地域シェア1位・直近30日黒字" }
    ];
    function newResearch() { return { rp: 0, done: {}, active: null, tasted: {}, tastedDay: 0, tastedToday: 0, goals: {}, unlockAll: !!opts.unlockAll }; }
    S.research = newResearch();
    function totalCompleted() { return S.reports.reduce(function (s, r) { return s + (r.completed || 0) + (r.branchCompleted || 0); }, 0); }
    function goalProgress(id) {
      var soldBy = {}; S.reports.forEach(function (r) { Object.keys(r.products || {}).forEach(function (k) { soldBy[k] = (soldBy[k] || 0) + r.products[k]; }); });
      var stores = 1 + liveBranches().length, done = totalCompleted();
      if (id === "G1") return { done: done >= 100, text: Math.min(done, 100) + " / 100注文" };
      if (id === "G2") { var n = Object.keys(soldBy).filter(function (k) { return soldBy[k] >= 10; }).length; return { done: n >= 3, text: Math.min(n, 3) + " / 3種類" }; }
      if (id === "G3") return { done: profitDays() >= CHAIN.g3.profitDays && S.reputation >= CHAIN.g3.reputation, text: "黒字日 " + Math.min(profitDays(), 7) + "/7・評判 " + Math.floor(S.reputation) + "/60" };
      if (id === "G4") return { done: stores >= 2 && done >= 1000, text: stores + "/2店舗・" + Math.min(done, 1000) + "/1000注文" };
      if (id === "G5") { var good = goodDistricts(); return { done: stores >= 5 && good >= 3, text: Math.min(stores, 5) + "/5店舗・評判70の地区 " + Math.min(good, 3) + "/3" }; }
      if (id === "G6") {
        var last30 = S.reports.slice(-30).reduce(function (s, r) { return s + r.profit; }, 0), top = shareTop();
        return { done: stores >= 10 && top && last30 > 0, text: Math.min(stores, 10) + "/10店舗・シェア" + (top ? "1位" : "1位未達") + "・直近30日" + (last30 > 0 ? "黒字" : "赤字") };
      }
      return { done: false, text: "" };
    }
    /* districts where one of the player's stores has reputation 70+ */
    function goodDistricts() {
      var d = {}; if (S.reputation >= 70) d[site0.district_id] = 1;
      liveBranches().forEach(function (b) { if (b.reputation >= 70) d[siteById[b.site_id].district_id] = 1; });
      return Object.keys(d).length;
    }
    /* market share No.1: the player's chain completed more orders than any single rival over the recorded days (max 30) */
    function shareTop() {
      var tot = {}; S.chain.history.forEach(function (h) { h.stores.forEach(function (p) { var k = p[0] === "main" || p[0].indexOf("store_") === 0 ? "player" : p[0]; tot[k] = (tot[k] || 0) + p[1]; }); });
      if (!tot.player) return false;
      return Object.keys(tot).every(function (k) { return k === "player" || tot[k] < tot.player; });
    }
    /* goals are achieved once and never roll back (selling a store keeps them) */
    function updateGoals() {
      GOALS.forEach(function (g) {
        if (S.research.goals[g.id] || !goalProgress(g.id).done) return;
        S.research.goals[g.id] = S.day;
        S.events.notices.push(g.id === "G6"
          ? { type: "ending", id: "G6", day: S.day, message_ja: "加古川で一番のバーガーチェーンになりました！10店舗・地域シェア1位・直近30日黒字を達成。ここからは自由に経営を続けられます。" }
          : { type: "goal", id: g.id, day: S.day, message_ja: "段階目標 " + g.id + "「" + g.name_ja + "」を達成しました！" });
      });
    }
    function met(id) { return id[0] === "G" ? !!S.research.goals[id] || S.research.unlockAll : !!S.research.done[id]; }
    function researchState(id) {
      var R0 = S.research, def = RESEARCH.filter(function (r) { return r.id === id; })[0];
      if (R0.done[id]) return { state: "done" };
      if (R0.active && R0.active.id === id) return { state: "active", progress: R0.active.progress, days: def.days };
      var missing = def.needs.filter(function (n) { return !met(n); });
      return missing.length ? { state: "locked", missing: missing } : { state: "open" };
    }
    function startResearch(id) {
      var def = RESEARCH.filter(function (r) { return r.id === id; })[0]; if (!def) return { ok: false, reason: "研究が見つかりません" };
      var st = researchState(id);
      if (st.state === "done") return { ok: false, reason: "研究済みです" };
      if (S.research.active) return { ok: false, reason: "同時に進められる研究は1件です" };
      if (st.state === "locked") return { ok: false, reason: "解放条件：" + st.missing.join("・") };
      if (S.research.rp < def.rp) return { ok: false, reason: "研究ポイントが足りません（" + S.research.rp + " / " + def.rp + "RP）" };
      if (S.cash < def.cost) return { ok: false, reason: "資金が足りません" };
      S.research.rp -= def.rp; post("research", -def.cost, -def.cost, id);
      S.research.active = { id: id, startDay: S.day, progress: 0, finished: false };
      return { ok: true };
    }
    /* tasting a new burger composition (parts only: price / name changes do not count) gives 1 RP, max 3 a day */
    function recordTasting(parts) {
      // fair "research" missions: tasting a new composition that uses the fair's discounted ingredient (ソース等) during the fair
      S.events.active.forEach(function (a) {
        var d = eventDef(a.id), ids = ((d && d.effect && d.effect.discount_ingredients) || []), rm = d && d.missions.filter(function (mm) { return mm.type === "research"; })[0];
        // a mission may name its ingredients (ingredient_ids); otherwise the fair's discounted sauce / jam counts
        var hit = rm && (parts || []).some(function (p) { return rm.ingredient_ids ? rm.ingredient_ids.indexOf(p.ingredient_id) >= 0 : ids.indexOf(p.ingredient_id) >= 0 && /jam|sauce|demi|miso/.test(p.ingredient_id + eng.ingredient(p.ingredient_id).category); });
        if (hit) a.researched = a.researched || S.day;
      });
      var sig = JSON.stringify((parts || []).map(function (p) { return [p.ingredient_id, p.quantity, p.method_id]; }));
      if (S.research.tastedDay !== S.day) { S.research.tastedDay = S.day; S.research.tastedToday = 0; }
      if (S.research.tasted[sig] || S.research.tastedToday >= 3) return false;
      S.research.tasted[sig] = S.day; S.research.tastedToday++; S.research.rp++; return true;
    }
    function researchAfterClose(rep) {
      S.research.rp += Math.floor(((rep.completed || 0) + (rep.branchCompleted || 0)) / 20);
      var a = S.research.active;
      if (a && !a.finished && S.day > a.startDay) { a.progress++; if (a.progress >= RESEARCH.filter(function (r) { return r.id === a.id; })[0].days) a.finished = true; }
      updateGoals();
    }
    function researchOnPlanning() {
      var a = S.research.active; if (!a || !a.finished) return;
      S.research.done[a.id] = S.day; S.research.active = null;
      if (a.id === "R4") { S.equipment.grill = (S.equipment.grill || 0) + 1; S.equipment.fryer = (S.equipment.fryer || 0) + 1; }
      var def = RESEARCH.filter(function (r) { return r.id === a.id; })[0];
      S.events.notices.push({ type: "research", id: a.id, day: S.day, message_ja: "研究「" + def.name_ja + "」が完了しました：" + def.effect_ja });
    }
    function isUnlocked(ingId) { var u = eng.ingredient(ingId).unlock_id; return !u || S.research.unlockAll || !!S.research.done[u] || !!(S.research.rewardUnlocks || {})[ingId]; }
    /* seasonal ingredients (extension seasonal_rules): outside their game seasons they cannot be bought; stock already
       bought stays usable until it expires. Ingredients without a rule are sold all year. */
    var SEASON_KEY = { "春": "spring", "夏": "summer", "秋": "autumn", "冬": "winter" }, SEASON_JA = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
    function seasonRule(ingId) {
      var hit = null;
      (master.extensions || []).forEach(function (x) { x.seasonal_rules.forEach(function (r) { if (r.ingredient_ids.indexOf(ingId) >= 0) hit = r; }); });
      return hit;
    }
    function inSeason(ingId, day) {
      var d = day == null ? S.day : day, r = seasonRule(ingId);
      return !r || r.offseason_purchase || r.game_seasons.indexOf(SEASON_KEY[calendar(d).season]) >= 0 || !!fairSpecial(ingId, d);
    }
    /* spec gap: events.json schedules fig / chestnut items in winter fairs (strawberry_fair, spring_gourmet) although
       seasonal_rules sell them only in summer / autumn. Rule chosen: from the day before a fair until its last day, the
       ingredients that fair uses (its items' parts, purchase missions, discounted ingredients) can be bought as a
       "フェア特別入荷" whatever the season, unless the fair was cancelled. Returns the fair definition or null. */
    var fairIngCache = {};
    function fairIngredients(def) {
      if (fairIngCache[def.id]) return fairIngCache[def.id];
      var ids = {};
      def.items.forEach(function (id) { if (knownItem(id)) components(id).forEach(function (rid) { getRecipe(rid).parts.forEach(function (p) { ids[p.ingredient_id] = 1; }); }); });
      def.missions.forEach(function (m) { if (m.ingredient_id) ids[m.ingredient_id] = 1; });
      ((def.effect && def.effect.discount_ingredients) || []).forEach(function (id) { ids[id] = 1; });
      return (fairIngCache[def.id] = ids);
    }
    function fairSpecial(ingId, day) {
      var y = calendar(day).year, hit = null;
      [y, y + 1].forEach(function (yy) { fairSchedule(yy).forEach(function (f) { if (!hit && f.status !== "cancelled" && day >= f.start - 1 && day <= f.end && fairIngredients(f.def)[ingId]) hit = f.def; }); });
      return hit;
    }
    function seasonLabel(ingId) { var r = seasonRule(ingId); return r ? r.game_seasons.map(function (k) { return SEASON_JA[k]; }).join("・") : null; }
    function supplierOf(ingId) {
      var id = eng.ingredient(ingId).supplier_id, hit = null; if (!id) return null;
      (master.extensions || []).forEach(function (x) { x.suppliers.forEach(function (s) { if (s.id === id) hit = s; }); });
      return hit;
    }

    /* ---------- ads (progression_and_events.md §3) ----------
       Paid in cash and profit at contract, effective from the next day. The same ad cannot run twice at once; different
       ads add up to +30 %. Ads raise the number of visitors to the player's stores in the target districts only:
       they never change what a visitor chooses, so a weak menu does not become a hit. */
    var ADS = [
      { id: "flyer", name_ja: "チラシ", cost: 10000, days: 3, bonus: .10, target: "store", needs: "G1", desc_ja: "本店の地区の来店 +10%（3日）" },
      { id: "sns", name_ja: "SNS", cost: 30000, days: 3, bonus: .20, target: "young", needs: "G1", desc_ja: "学生・流行好きの来店 +20%（3日、地区の客層比率に応じる）" },
      { id: "regional", name_ja: "地域広告", cost: 50000, days: 7, bonus: .15, target: "district", needs: "G1", desc_ja: "指定した地区の来店 +15%（7日）" },
      { id: "wide", name_ja: "広域キャンペーン", cost: 150000, days: 7, bonus: .15, target: "all", needs: "G5", desc_ja: "全地区の来店 +15%（7日）" }
    ];
    var AD_CAP = .30;
    function adDef(id) { return ADS.filter(function (a) { return a.id === id; })[0]; }
    function adActive(a, day) { return day >= a.startDay && day < a.startDay + adDef(a.id).days; }
    function adRunning(id) { return S.ads.some(function (a) { return a.id === id && S.day < a.startDay + adDef(id).days; }); } // contracted and not over yet
    function canAd(id, districtId) {
      var d = adDef(id); if (!d) return "広告が見つかりません";
      if (!S.research.goals[d.needs] && !S.research.unlockAll) return d.needs === "G5" ? "段階目標G5「地域の顔」（5店舗・3地区で評判70）で解放" : "段階目標G1「地元の人気店」（累計100注文）で解放";
      if (adRunning(id)) return "同じ広告は重ねて出せません";
      if (d.target === "district" && !districtById[districtId]) return "地区を選んでください";
      if (S.cash < d.cost) return "資金が足りません";
      return null;
    }
    function contractAd(id, districtId) {
      var why = canAd(id, districtId); if (why) return { ok: false, reason: why };
      var d = adDef(id), a = { id: id, district: d.target === "district" ? districtId : d.target === "store" ? site0.district_id : null, startDay: S.day + 1, contractDay: S.day };
      S.ads.push(a); post("ads", -d.cost, -d.cost, "ad:" + id);
      return { ok: true, startDay: a.startDay, endDay: a.startDay + d.days - 1 };
    }
    /* visitor bonus for a player store in districtId today (0..0.30) */
    function adBonus(districtId, day) {
      var dist = districtById[districtId], w = dist.segment_weights, tot = 0; Object.keys(w).forEach(function (k) { tot += w[k]; });
      var young = tot ? ((w.student || 0) + (w.trend || 0)) / tot : 0, b = 0;
      S.ads.forEach(function (a) {
        if (!adActive(a, day == null ? S.day : day)) return;
        var d = adDef(a.id);
        if (d.target === "all" || (a.district === districtId)) b += d.bonus;
        else if (d.target === "young") b += d.bonus * young;
      });
      return Math.min(AD_CAP, b);
    }

    /* ---------- day cycle ---------- */
    function suspended() { return S.debt > 0 && (S.unpaidDays || 0) >= 3; }
    function startDay() {
      if (S.phase !== "PLANNING" || S.gameOver) return false;
      S.dayStats = { arrivals: 0, purchased: 0, completed: 0, noPurchase: 0, waitLeft: 0, cancelled: 0, stockout: 0, waitTotal: 0, satisfaction: [], segments: {}, products: {}, used: {}, heatJobs: 0 };
      var weekend = (S.day % 7 === 6 || S.day % 7 === 0);
      var wx = rngFloat(R.weather) < .2 ? .85 : 1; S.weather = wx < 1 ? "雨" : "晴れ";
      var dayMod = (weekend ? (WEEKEND[district.id] || 1) : 1) * wx;
      var potential = Math.round(district.base_daily_demand * dayMod);
      eventsOnStart();
      // overall demand modifier (weekend x weather x events) is limited to 0..2 (progression_and_events.md §4)
      var mod = Math.max(0, Math.min(2, dayMod * eventVisitorMult() * (1 + adBonus(district.id)) * boostMult(S.day)));
      var visitors = Math.round(district.base_daily_demand * mod * C.economy.initial_visit_rate * mainShareFactor() * diff().demand);
      if (suspended()) visitors = 0; // 営業停止: unpaid for 3 days
      // integer split over dayparts (largest remainder), then uniform arrival seconds per daypart
      var w = district.daypart_weights, raw = w.map(function (x) { return visitors * x; }), cnt = raw.map(Math.floor);
      var rest = visitors - cnt.reduce(function (a, b) { return a + b; }, 0);
      raw.map(function (x, k) { return [x - Math.floor(x), k]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, rest).forEach(function (p) { cnt[p[1]]++; });
      S.schedule = [];
      cnt.forEach(function (n, k) {
        var a = DAYPART[k][0], b = Math.min(DAYPART[k][1], store0.last_order_sec);
        for (var j = 0; j < n; j++) S.schedule.push(a + Math.floor(rngFloat(R.demand) * (b - a) / TICK) * TICK);
      });
      S.schedule.sort(function (x, y) { return x - y; });
      S.dayStats.potential = potential; S.dayStats.visitors = visitors;
      S.sec = store0.open_sec; S.phase = "OPEN"; S.emergencyToday = 0;
      owe("rent", (site0.rent_yen_month + rentAdd()) / C.economy.rent_days, "rent");
      owe("utilities", C.economy.base_utilities_yen, "base");
      syncRngOut();
      return true;
    }

    function pickSegment() {
      var w = district.segment_weights, keys = Object.keys(w).sort(), r = rngFloat(R.customer) * keys.reduce(function (s, k) { return s + w[k]; }, 0);
      for (var k = 0; k < keys.length; k++) { r -= w[keys[k]]; if (r <= 0) return keys[k]; }
      return keys[keys.length - 1];
    }
    function arrive() {
      var seg = pickSegment(), p = SEGMENTS[seg] || SEGMENTS.general, f = .8 + rngFloat(R.customer) * .4;
      var c = { id: S.next.customer++, seg: seg, arrived: S.sec, waitLimit: Math.round(p[0] * f), afterLimit: Math.round(p[1] * f), dineIn: rngFloat(R.customer) < p[2], state: "queue", order: null };
      S.customers.push(c); S.dayStats.arrivals++;
      S.dayStats.segments[seg] = (S.dayStats.segments[seg] || 0) + 1;
    }
    // a visitor comes for a meal: a side / drink / dessert ordered alone is chosen less often (balance lever "セット比率",
    // balance_and_playtest.md §2; data: city.economy.solo_side_drink_weight, default 1 = no effect)
    function soloWeight(id) { var k = C.economy.solo_side_drink_weight; if (k == null || sets[id]) return 1; return getRecipe(id).category === "burger" ? 1 : k; }
    function choose(c) {
      var opts2 = S.menu.filter(function (m) { return m.active; }), cand = [], total = 0, soldOut = 0;
      opts2.forEach(function (m) {
        if (!canMake(m.id)) { soldOut++; return; }
        var a = Math.min(100, appealOf(m, c.seg) + itemHype(m.id)), w = Math.pow(a / 100, 2) * (1 + itemBonus(m.id)) * soloWeight(m.id); cand.push([m, w, a]); total += w;
      });
      var none = .15; total += none;
      var r = rngFloat(R.choice) * total;
      for (var k = 0; k < cand.length; k++) { r -= cand[k][1]; if (r <= 0) return { menu: cand[k][0], appeal: cand[k][2] }; }
      return { menu: null, soldOut: soldOut > 0 && cand.length === 0 };
    }

    /* kitchen jobs for an order */
    function staffSec(base, st) { return Math.max(TICK, Math.ceil(Math.ceil(base * (1.25 - .005 * st.skill)) / TICK) * TICK); }
    function buildJobs(order) {
      var jobs = [];
      components(order.menuId).forEach(function (rid, ci) {
        var r = getRecipe(rid), heat = [], productLevel = {};
        r.parts.forEach(function (p) {
          var e = METHOD_EQUIP[p.method_id]; if (!e) return;
          if (PRODUCT_LEVEL[p.method_id]) { productLevel[p.method_id] = e; return; }
          var ing = eng.ingredient(p.ingredient_id), units = Math.max(1, Math.ceil(p.quantity / ing.portion_quantity));
          heat.push({ equip: e, units: units, dur: methods[p.method_id].duration_sec });
        });
        Object.keys(productLevel).forEach(function (mth) { heat.push({ equip: productLevel[mth], units: 1, dur: methods[mth].duration_sec }); });
        heat.forEach(function (h) { jobs.push({ id: S.next.job++, order: order.id, comp: ci, kind: "heat", equip: h.equip, units: h.units, left: h.units, dur: h.dur, running: [], done: false }); });
        var layers = r.category === "burger" ? r.parts.length : 0;
        if (r.category !== "drink") jobs.push({ id: S.next.job++, order: order.id, comp: ci, kind: "assemble", base: 20 + 2 * layers, done: false, started: false });
      });
      jobs.push({ id: S.next.job++, order: order.id, comp: -1, kind: "package", base: 10, done: false, started: false });
      return jobs;
    }
    function slotsInUse(equip) { return S.jobs.reduce(function (s, j) { return j.kind === "heat" && j.equip === equip ? s + j.running.reduce(function (a, r) { return a + r.units; }, 0) : s; }, 0); }
    function slotCap(equip) { var e = C.equipment.filter(function (q) { return q.id === equip; })[0]; return (S.equipment[equip] || 0) * (e ? e.slots : 1); }
    function stationBusy(kind) { return S.staff.some(function (s) { return s.task && s.task.station === kind && s.busyUntil > S.sec; }); }

    function startCooking(order) {
      if (order.status !== "reserved") return;
      order.cost = consume(order.taken); order.taken = [];
      order.status = "cooking";
    }
    function completeOrder(order) {
      var c = customerById(order.customer), m = S.menu.filter(function (x) { return x.id === order.menuId; })[0];
      var pack = components(order.menuId).reduce(function (s, rid) { return s + (getRecipe(rid).packaging_cost_yen || 0); }, 0);
      post("sale", order.price - pack, order.price - order.cost - pack, order.id);
      order.status = "completed"; order.doneSec = S.sec;
      if (m) m.sold++;
      S.events.active.forEach(function (a) { if (targets(eventDef(a.id), order.menuId)) { a.sold++; a.soldBy[order.menuId] = (a.soldBy[order.menuId] || 0) + 1; a.yenBy = a.yenBy || {}; a.yenBy[order.menuId] = (a.yenBy[order.menuId] || 0) + order.price; } }); // yenBy: charged prices (EVT03 売上TOP3)
      S.dayStats.completed++; S.dayStats.products[order.menuId] = (S.dayStats.products[order.menuId] || 0) + 1;
      var waited = S.sec - c.arrived; S.dayStats.waitTotal += waited;
      var over = Math.max(0, waited - c.waitLimit) / 10, clean = S.cleanliness < 50 ? 10 : 0;
      S.dayStats.satisfaction.push(Math.max(0, Math.min(100, order.appeal - over - clean)));
      S.cleanliness = Math.max(0, S.cleanliness - .25);
      c.state = "done";
    }
    function cancelOrder(order, reason) {
      if (order.status === "completed" || order.status === "cancelled") return;
      if (order.status === "reserved") release(order.taken);
      if (order.status === "cooking") post("waste", 0, -order.cost, order.id);
      order.status = "cancelled"; order.reason = reason;
      S.jobs = S.jobs.filter(function (j) { return j.order !== order.id || (j.kind === "heat" && j.running.length); });
      S.jobs.forEach(function (j) { if (j.order === order.id) j.discard = true; });
      S.dayStats.cancelled++;
      var c = customerById(order.customer); if (c) c.state = "left";
    }
    function customerById(id) { for (var k = 0; k < S.customers.length; k++) if (S.customers[k].id === id) return S.customers[k]; return null; }
    function orderById(id) { for (var k = 0; k < S.orders.length; k++) if (S.orders[k].id === id) return S.orders[k]; return null; }

    /* staff task selection — priority: unload → handoff → take order → load/assemble/package → clean */
    function assign(st) {
      // 1. unload finished heating
      for (var k = 0; k < S.jobs.length; k++) {
        var j = S.jobs[k]; if (j.kind !== "heat") continue;
        for (var r = 0; r < j.running.length; r++) if (j.running[r].doneAt <= S.sec && !j.running[r].unloading) {
          j.running[r].unloading = true; return { type: "unload", job: j.id, run: r, until: S.sec + staffSec(5, st) };
        }
      }
      // 2. handoff
      var ready = S.orders.filter(function (o) { return o.status === "ready"; })[0];
      if (ready) { ready.status = "handing"; return { type: "handoff", order: ready.id, until: S.sec + staffSec(5, st) }; }
      // 3. take order at the register
      if (S.cleanliness >= 20 && !stationBusy("register")) {
        var c = S.customers.filter(function (x) { return x.state === "queue"; })[0];
        if (c) { c.state = "ordering"; return { type: "order", customer: c.id, station: "register", until: S.sec + staffSec(25, st) }; }
      }
      // 4. kitchen: oldest order first
      var active = S.orders.filter(function (o) { return o.status === "reserved" || o.status === "cooking"; }).sort(function (a, b) { return a.id - b.id; });
      for (var a = 0; a < active.length; a++) {
        var oj = S.jobs.filter(function (x) { return x.order === active[a].id; });
        for (var b = 0; b < oj.length; b++) {
          var job = oj[b];
          if (job.kind === "heat" && job.left > 0) {
            var free = slotCap(job.equip) - slotsInUse(job.equip);
            if (free > 0) { var u = Math.min(free, job.left); job.left -= u; return { type: "load", job: job.id, units: u, until: S.sec + staffSec(5, st) }; }
          }
        }
        for (b = 0; b < oj.length; b++) {
          job = oj[b];
          var heatDone = oj.every(function (x) { return x.kind !== "heat" || x.comp !== job.comp || x.done; });
          if (job.kind === "assemble" && !job.started && heatDone && !stationBusy("worktop")) { job.started = true; startCooking(active[a]); return { type: "assemble", job: job.id, station: "worktop", until: S.sec + staffSec(job.base, st) }; }
          var allDone = oj.every(function (x) { return x.kind === "package" || x.done; });
          if (job.kind === "package" && !job.started && allDone && !stationBusy("packaging")) { job.started = true; startCooking(active[a]); return { type: "package", job: job.id, station: "packaging", until: S.sec + staffSec(job.base, st) }; }
        }
      }
      // 5. cleaning
      if (S.cleanliness < 70 && !S.staff.some(function (x) { return x.task && x.task.type === "clean"; })) return { type: "clean", until: S.sec + staffSec(30, st) };
      return null;
    }
    function finishTask(st) {
      var t = st.task; st.task = null; if (!t) return;
      if (t.type === "unload") {
        var j = jobById(t.job); if (!j) return;
        j.running.splice(t.run, 1);
        if (j.left === 0 && !j.running.length) { j.done = true; if (j.discard) S.jobs = S.jobs.filter(function (x) { return x !== j; }); }
      } else if (t.type === "load") {
        j = jobById(t.job); if (!j) return;
        var o = orderById(j.order); if (o) startCooking(o);
        j.running.push({ units: t.units, doneAt: S.sec + j.dur, unloading: false });
        S.dayStats.heatJobs++; owe("utilities", 2, "heat");
      } else if (t.type === "order") {
        var c = customerById(t.customer); if (!c || c.state !== "ordering") return;
        var ch = choose(c);
        if (!ch.menu) { c.state = "left"; if (ch.soldOut) S.dayStats.stockout++; else S.dayStats.noPurchase++; return; }
        var taken = reserve(ch.menu.id);
        if (!taken) { c.state = "left"; S.dayStats.stockout++; return; }
        var order = { id: S.next.order++, customer: c.id, menuId: ch.menu.id, price: ch.menu.price, appeal: ch.appeal, status: "reserved", taken: taken, cost: 0, placed: S.sec };
        S.orders.push(order); c.order = order.id; c.state = "waiting"; S.dayStats.purchased++;
        buildJobs(order).forEach(function (x) { S.jobs.push(x); });
      } else if (t.type === "assemble" || t.type === "package") {
        j = jobById(t.job); if (!j) return; j.done = true;
        if (t.type === "package") { o = orderById(j.order); S.jobs = S.jobs.filter(function (x) { return x.order !== j.order; }); if (o && o.status === "cooking") o.status = "ready"; }
      } else if (t.type === "handoff") {
        o = orderById(t.order); if (o && o.status === "handing") completeOrder(o);
      } else if (t.type === "clean") S.cleanliness = Math.min(100, S.cleanliness + 15);
    }
    function jobById(id) { for (var k = 0; k < S.jobs.length; k++) if (S.jobs[k].id === id) return S.jobs[k]; return null; }

    function step() {
      if (S.phase === "PLANNING" || S.phase === "REPORT") return false;
      S.tick++; S.sec += TICK;
      // 1. scheduled events: emergency deliveries
      S.purchases = S.purchases.filter(function (p) { if (p.arrive_day === S.day && p.arrive_sec && p.arrive_sec <= S.sec) { receive(p); return false; } return true; });
      // 2. arrivals (no new arrivals after last order)
      while (S.schedule.length && S.schedule[0] <= S.sec && S.sec <= store0.last_order_sec) { S.schedule.shift(); arrive(); }
      if (S.sec > store0.last_order_sec) { S.schedule = []; if (S.phase === "OPEN") S.phase = "LAST_ORDER"; }
      // 3. patience: wait-in-line and after-order limits (deadline first)
      S.customers.forEach(function (c) {
        if (c.state === "queue" && S.sec - c.arrived > c.waitLimit) { c.state = "left"; S.dayStats.waitLeft++; }
        if (c.state === "waiting") { var o = orderById(c.order); if (o && S.sec - o.placed > c.afterLimit && o.status !== "handing") { cancelOrder(o, "wait"); S.dayStats.waitLeft++; } }
      });
      queueCheck();
      // 4. staff: finish then pick new work (stable id order)
      S.staff.forEach(function (st) { if (st.task && st.busyUntil <= S.sec) finishTask(st); });
      S.staff.forEach(function (st) { if (!st.task && onShift(st)) { var t = assign(st); if (t) { st.task = t; st.busyUntil = t.until; } } });
      // 5. close
      if (S.sec >= store0.close_sec && S.phase === "LAST_ORDER") S.phase = "CLOSING";
      var busy = S.orders.some(function (o) { return ["reserved", "cooking", "ready", "handing"].indexOf(o.status) >= 0; }) || S.customers.some(function (c) { return c.state === "queue" || c.state === "ordering"; });
      if (S.phase === "CLOSING" && (S.sec >= store0.hard_close_sec || !busy)) closeDay();
      syncRngOut();
      return true;
    }
    function closeDay() {
      // emergency orders placed late (arrival after closing) are delivered at close: they were paid for (Codex review 2026-12-02)
      S.purchases = S.purchases.filter(function (p) { if (p.arrive_sec && p.arrive_day <= S.day) { receive(p); return false; } return true; });
      S.orders.forEach(function (o) { if (["reserved", "cooking", "ready", "handing"].indexOf(o.status) >= 0) cancelOrder(o, "closing"); });
      S.customers.forEach(function (c) { if (c.state === "queue" || c.state === "ordering") c.state = "left"; });
      S.staff.forEach(function (st) { var hours = shiftHours(st); if (hours) owe("wages", st.wage * hours, st.id); });
      // leftover heating/staff state is cleared at close
      S.jobs = []; S.staff.forEach(function (st) { st.task = null; st.busyUntil = 0; });
      eventsOnClose();
      var dayEv = S.ledger.filter(function (e) { return e.day === S.day && e.type === "sale"; });
      S.dayStats.revenueToday = 0; S.dayStats.cogsToday = 0;
      dayEv.forEach(function (e) { var o = S.orders.filter(function (x) { return x.id === e.ref; })[0]; if (o) { S.dayStats.revenueToday += o.price; S.dayStats.cogsToday += o.price - e.profit; } });
      settleChain();
      makeReport();
      incidentsAfterReport(S.reports[S.reports.length - 1]);
      researchAfterClose(S.reports[S.reports.length - 1]);
      S.unpaidDays = S.debt > 0 ? (S.unpaidDays || 0) + 1 : 0;
      if (S.unpaidDays >= 7 && !S.gameOver) { S.gameOver = { day: S.day, debt: S.debt }; S.events.notices.push({ type: "gameover", id: "gameover", day: S.day, message_ja: "未払いが7日続いたため、経営を続けられなくなりました（ゲームオーバー）。直前のセーブから再開できます。" }); }
      else if (S.unpaidDays === 3) S.events.notices.push({ type: "warning", id: "suspended", day: S.day, message_ja: "未払いが3日続いたため、明日から営業停止です。未払い " + S.debt + "円を払うと再開できます。" });
      else if (S.unpaidDays === 1) S.events.notices.push({ type: "warning", id: "unpaid", day: S.day, message_ja: "賃金・賃料の一部が払えず未払い " + S.debt + "円が発生しました。翌日の計画で優先して支払います。" });
      S.usage.push(S.dayStats.used); if (S.usage.length > 7) S.usage.shift();
      S.customers = []; S.orders = [];
      S.phase = "REPORT";
    }
    function makeReport() {
      if (S.reports.some(function (r) { return r.day === S.day; })) return; // once per day
      var ev = S.ledger.filter(function (e) { return e.day === S.day; });
      function sum(type, f) { return ev.filter(function (e) { return e.type === type; }).reduce(function (s, e) { return s + e[f]; }, 0) + 0; }
      var sales = ev.filter(function (e) { return e.type === "sale"; }), revenue = 0, cogs = 0;
      sales.forEach(function (e) { var o = S.orders.filter(function (x) { return x.id === e.ref; })[0]; revenue += o.price; cogs += o.price - e.profit; });
      var st = S.dayStats, sat = st.satisfaction.length ? st.satisfaction.reduce(function (a, b) { return a + b; }, 0) / st.satisfaction.length : null;
      if (sat != null) S.reputation = .9 * S.reputation + .1 * sat;
      var rep = {
        day: S.day, weather: S.weather, potential: st.potential, visitors: st.arrivals, purchased: st.purchased, completed: st.completed,
        noPurchase: st.noPurchase, waitLeft: st.waitLeft, stockout: st.stockout, cancelled: st.cancelled,
        avgWait: st.completed ? Math.round(st.waitTotal / st.completed) : 0, satisfaction: sat, reputation: S.reputation,
        revenue: revenue, cogs: Math.round(cogs), waste: -(sum("waste", "profit") + sum("expired", "profit")) || 0, rent: -sum("rent", "profit"), wages: -sum("wages", "profit"),
        utilities: -sum("utilities", "profit"), ads: -sum("ads", "profit"), eventRewards: sum("event_reward", "profit"), fairs: S.events.active.map(function (a) { return a.id; }).concat(S.events.history.filter(function (h) { return h.endedDay === S.day; }).map(function (h) { return h.id; })), purchases: -sum("purchase", "cash"), equipment: -sum("equipment", "cash") - sum("store_expand", "cash"),
        cashDelta: ev.reduce(function (s, e) { return s + e.cash; }, 0), cashEnd: S.cash, products: st.products, segments: st.segments, heatJobs: st.heatJobs,
        branchRevenue: sum("branch_sales", "cash"), branchProfit: ["branch_sales", "branch_cogs", "branch_waste", "branch_wages", "branch_fixed"].reduce(function (s, t) { return s + sum(t, "profit"); }, 0),
        branchCompleted: S.chain.today && S.chain.today.day === S.day ? S.chain.today.stores.filter(function (x) { return x.owner === "player" && x.id !== "main"; }).reduce(function (t, x) { return t + x.completed; }, 0) : 0,
        research: -sum("research", "cash"), storeOpen: -sum("store_open", "cash"), share: S.chain.today && S.chain.today.day === S.day ? S.chain.today.share : null
      };
      rep.profit = ev.reduce(function (s, e) { return s + e.profit; }, 0);
      rep.reasons = reasons(rep);
      S.reports.push(rep);
    }
    function reasons(r) {
      var out = [];
      if (r.stockout > r.visitors * .05) out.push("欠品が多い → 仕入れを増やす");
      if (r.waitLeft > r.visitors * .05) out.push("待ち時間で離脱 → 人員・設備を見直す");
      if (r.noPurchase > r.visitors * .2) out.push("購入しない客が多い → 価格・品揃えを見直す");
      if (r.completed && (r.revenue - r.cogs) / r.completed < 300) out.push("1件あたりの粗利が小さい → セット販売・原価を見直す");
      if (!out.length) out.push(r.profit >= 0 ? "黒字でした。この調子で続けましょう" : "原因は特定できません（不明）");
      return out.slice(0, 3);
    }
    function nextDay() {
      if (S.phase !== "REPORT") return false;
      S.day++; S.sec = store0.open_sec - 3600; S.phase = "PLANNING";
      researchOnPlanning();
      payDebt();
      // morning: expire, then receive deliveries
      var expired = S.lots.filter(function (l) { return l.expiry_day <= S.day; });
      expired.forEach(function (l) { var ing = eng.ingredient(l.ingredient_id); post("expired", 0, -ing.portion_cost_yen * l.qty / ing.portion_quantity, l.ingredient_id); });
      S.lots = S.lots.filter(function (l) { return l.expiry_day > S.day; });
      // (an emergency order left over from an old save, arrive_sec on a past day, is delivered too)
      S.purchases = S.purchases.filter(function (p) { if (p.arrive_day <= S.day && (!p.arrive_sec || p.arrive_day < S.day)) { receive(p); return false; } return true; });
      // branches: "翌朝納品" is in the morning stock, so the planning screen shows it (Codex review 2026-12-02)
      S.chain.branches.forEach(function (b) { if (b.purchases) branchReceive(b); });
      return true;
    }
    function runDay(maxTicks) { if (S.phase === "PLANNING") startDay(); var n = 0; while (S.phase !== "REPORT" && n < (maxTicks || 1e6)) { step(); n++; } return S.reports[S.reports.length - 1]; }
    function setStaffCount(n) {
      if (S.phase !== "PLANNING") return false;
      n = Math.max(1, Math.min(4, n | 0));
      while (S.staff.length < n) S.staff.push(newStaff(S.staff.length));
      S.staff.length = n; return true;
    }
    /* UI11 store layout (map_and_store_layout.md §3; free placement was an M4 candidate, now in): every equipment unit
       has a place on the 12×8 tile grid (C.store_layout). Rules: in bounds, no overlap; kitchen units on the kitchen rows,
       seats on the dining rows, nothing on the staff aisle; entrance / register / pick-up stay fixed and uncovered; every
       kitchen unit touches a free cell staff reach from the aisle; customers reach the register, the pick-up point and
       every seat set from the entrance. Placement never changes timing (M2 contract: no walking time), only where things
       fit — free space replaces the old 4 expansion slots. R4's bigger grill/fryer replace units in place (no tile). */
    var LAY = C.store_layout;
    function footprint(id, rot) { var f = LAY.footprints[id] || [1, 1]; return rot ? [f[1], f[0]] : [f[0], f[1]]; }
    function defaultLayout() { return LAY.initial.map(function (r, i) { return { uid: "e" + (i + 1), id: r[0], x: r[1], y: r[2], rot: 0 }; }); }
    function layoutProblem(items) {
      var W = layoutW(), H = LAY.h, grid = [], k0 = LAY.kitchen_rows, dn = LAY.dining_rows, x, y, i;
      for (y = 0; y < H; y++) { grid.push([]); for (x = 0; x < W; x++) grid[y].push(null); }
      for (i = 0; i < items.length; i++) {
        var it = items[i], f = footprint(it.id, it.rot), seat = it.id === "seats", fixedPt = LAY.fixed.indexOf(it.id) >= 0;
        if (it.x < 0 || it.y < 0 || it.x + f[0] > W || it.y + f[1] > H) return "店の外にはみ出します";
        if (fixedPt && (it.x !== LAY[it.id][0] || it.y !== LAY[it.id][1])) return "レジの位置は固定です";
        if (!fixedPt && (seat ? it.y < dn[0] || it.y + f[1] - 1 > dn[1] : it.y < k0[0] || it.y + f[1] - 1 > k0[1])) return seat ? "席は客席エリア（手前の4列）に置きます" : "厨房の設備は厨房（奥の3列）に置きます";
        for (y = it.y; y < it.y + f[1]; y++) for (x = it.x; x < it.x + f[0]; x++) {
          if (grid[y][x]) return "ほかの設備と重なっています";
          if (!fixedPt && ((x === LAY.entrance[0] && y === LAY.entrance[1]) || (x === LAY.pickup[0] && y === LAY.pickup[1]))) return "入口・受取口はふさげません";
          grid[y][x] = it;
        }
      }
      function reach(from, rows) { // BFS over free cells within rows
        var seen = {}, q = from.filter(function (c) { return !grid[c[1]][c[0]]; }).map(function (c) { seen[c[0] + "," + c[1]] = 1; return c; });
        while (q.length) {
          var c = q.shift();
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var nx = c[0] + d[0], ny = c[1] + d[1];
            if (nx < 0 || ny < rows[0] || nx >= W || ny > rows[1] || grid[ny][nx] || seen[nx + "," + ny]) return;
            seen[nx + "," + ny] = 1; q.push([nx, ny]);
          });
        }
        return seen;
      }
      function touches(it, seen) { // some edge-neighbour cell of the footprint is in seen
        var f = footprint(it.id, it.rot);
        for (var yy = it.y - 1; yy <= it.y + f[1]; yy++) for (var xx = it.x - 1; xx <= it.x + f[0]; xx++) {
          var side = (yy === it.y - 1 || yy === it.y + f[1]) !== (xx === it.x - 1 || xx === it.x + f[0]);
          if (side && seen[xx + "," + yy]) return true;
        }
        return false;
      }
      var aisle = []; for (x = 0; x < W; x++) aisle.push([x, LAY.aisle_row]);
      var staff = reach(aisle, [0, LAY.aisle_row]);
      for (i = 0; i < items.length; i++) if (items[i].id !== "seats" && LAY.fixed.indexOf(items[i].id) < 0 && !touches(items[i], staff)) return "スタッフが使えない位置です（通路から届く空きマスに面していません）";
      var guest = reach([LAY.entrance], [dn[0], dn[1]]), reg = items.filter(function (it) { return it.id === "register"; })[0];
      if (!guest[LAY.pickup[0] + "," + LAY.pickup[1]] || (reg && !touches(reg, guest))) return "入口からレジ・受取口へ行けなくなります";
      for (i = 0; i < items.length; i++) if (items[i].id === "seats" && !touches(items[i], guest)) return "入口から行けない席があります";
      return null;
    }
    function layoutItems() { return S.layout; }
    /* store expansion (spec gap, ours: §3「満杯時は拡張か上位店へ移転」): widen the main store in place, 2 columns per step
       (C.store_layout.expansions), planning only, one-time cost (cash only, like equipment) and a higher monthly rent.
       Entrance, register, pick-up and the zone rows do not move, so every layout stays valid. Moving the main store to a
       larger site is not offered: site0 / district anchor the M2 arrival model (calib, mainShareFactor, rent, forecasts). */
    function layoutW() { return S.layoutW || LAY.w; }
    function nextExpansion() { return (LAY.expansions || [])[S.expandStep || 0] || null; }
    function rentAdd() { return (LAY.expansions || []).slice(0, S.expandStep || 0).reduce(function (s, e) { return s + e.rent_add_yen_month; }, 0); }
    function canExpand() {
      var e = nextExpansion();
      if (!e) return "これ以上は拡張できません";
      if (S.phase !== "PLANNING") return "拡張は営業前（計画中）だけです";
      if (e.cost_yen > S.cash) return "資金が足りません（" + e.cost_yen + "円）";
      return null;
    }
    function expandStore() {
      if (canExpand()) return { ok: false, reason: canExpand() };
      var e = nextExpansion(); post("store_expand", -e.cost_yen, 0, "main");
      S.expandStep = (S.expandStep || 0) + 1; S.layoutW = e.w; return { ok: true, w: e.w };
    }
    function findSpot(id, items) {
      var rows = id === "seats" ? LAY.dining_rows : LAY.kitchen_rows;
      for (var rot = 0; rot < 2; rot++) for (var y = rows[0]; y <= rows[1]; y++) for (var x = 0; x < layoutW(); x++) {
        var cand = { uid: "_", id: id, x: x, y: y, rot: rot };
        if (!layoutProblem(items.concat([cand]))) return cand;
      }
      return null;
    }
    function canPlace(uid, x, y, rot) {
      var it = S.layout.filter(function (q) { return q.uid === uid; })[0]; if (!it) return "設備が見つかりません";
      if (LAY.fixed.indexOf(it.id) >= 0) return "レジの位置は固定です";
      return layoutProblem(S.layout.map(function (q) { return q === it ? { uid: q.uid, id: q.id, x: x, y: y, rot: rot ? 1 : 0 } : q; }));
    }
    function moveEquipment(uid, x, y, rot) {
      if (S.phase !== "PLANNING") return { ok: false, reason: "配置換えは営業前（計画中）だけです" };
      var why = canPlace(uid, x, y, rot); if (why) return { ok: false, reason: why };
      var it = S.layout.filter(function (q) { return q.uid === uid; })[0]; it.x = x; it.y = y; it.rot = rot ? 1 : 0; return { ok: true };
    }
    function canBuyEquipment(id) {
      var e = C.equipment.filter(function (q) { return q.id === id; })[0];
      if (!e) return "設備が見つかりません";
      if (S.phase !== "PLANNING") return "設備の購入は営業前（計画中）だけです";
      if (!findSpot(id, S.layout)) return "置き場所がありません（配置図で設備を動かすか、売却して空けてください）";
      if (e.price_yen > S.cash) return "資金が足りません";
      return null;
    }
    function buyEquipment(id) {
      if (canBuyEquipment(id)) return false;
      var e = C.equipment.filter(function (q) { return q.id === id; })[0], spot = findSpot(id, S.layout);
      S.layoutSeq = (S.layoutSeq || LAY.initial.length) + 1; spot.uid = "e" + S.layoutSeq; S.layout.push(spot);
      post("equipment", -e.price_yen, 0, id); S.equipment[id] = (S.equipment[id] || 0) + 1; return spot.uid;
    }
    /* selling (spec gap, ours): planning only, half the list price back (C.store_layout.sell_refund); the register stays */
    function canSellEquipment(uid) {
      var it = S.layout.filter(function (q) { return q.uid === uid; })[0]; if (!it) return "設備が見つかりません";
      if (S.phase !== "PLANNING") return "売却は営業前（計画中）だけです";
      if (LAY.fixed.indexOf(it.id) >= 0) return "レジは売却できません";
      return null;
    }
    function sellEquipment(uid) {
      if (canSellEquipment(uid)) return false;
      var it = S.layout.filter(function (q) { return q.uid === uid; })[0], e = C.equipment.filter(function (q) { return q.id === it.id; })[0], back = Math.round(e.price_yen * LAY.sell_refund);
      S.layout = S.layout.filter(function (q) { return q !== it; }); S.equipment[it.id] = Math.max(0, (S.equipment[it.id] || 0) - 1);
      post("equipment_sale", back, 0, it.id); return back;
    }
    if (!S.layout) S.layout = defaultLayout();

    /* ---------- persistence ---------- */
    function setShopName(name) { name = String(name || "").trim().slice(0, 16); if (!name) return false; S.shopName = name; return true; }
    function setTutorial(step) { S.tutorial = step == null ? null : { step: step }; }
    /* save compatibility (data_and_persistence_contract.md §3): older schema versions go through one-step pure migrations
       on a copy; newer ones are refused. A different master_version is accepted only when every ID the save uses still
       exists in the loaded master (recipes keep their own snapshot in extraRecipes); otherwise the missing IDs are reported. */
    var SAVE_SCHEMA = 2, MIGRATIONS = {
      // 1 → 2: the store layout. Fixed-layout saves get the opening layout; units bought into the old expansion slots
      // (equipment beyond the opening set and R4's in-place upgrades) go to the first free spots.
      1: function (doc) {
        var p = doc.payload, items = defaultLayout(), r4 = p.research && p.research.done && p.research.done.R4 ? { grill: 1, fryer: 1 } : {}, seq = items.length;
        C.equipment.forEach(function (e) {
          var n = ((p.equipment || {})[e.id] || 0) - (store0.equipment[e.id] || 0) - (r4[e.id] || 0);
          for (var k = 0; k < n; k++) { var s = findSpot(e.id, items); if (!s) break; s.uid = "e" + (++seq); items.push(s); }
        });
        p.layout = items; p.layoutSeq = seq; delete p.equipAdded;
        doc.schema_version = 2; return doc;
      }
    };
    function migrate(doc) {
      var d = JSON.parse(JSON.stringify(doc));
      while (d.schema_version < SAVE_SCHEMA) {
        if (!MIGRATIONS[d.schema_version]) throw new Error("no migration from schema_version " + d.schema_version);
        d = MIGRATIONS[d.schema_version](d);
      }
      return d;
    }
    function missingRefs(p) {
      var miss = {};
      function ing(id) { if (!eng.ingredient(id)) miss["ingredient:" + id] = 1; }
      Object.keys(p.extraRecipes || {}).forEach(function (k) { (p.extraRecipes[k].parts || []).forEach(function (x) { ing(x.ingredient_id); }); });
      (p.lots || []).forEach(function (l) { ing(l.ingredient_id); });
      (p.menu || []).forEach(function (m) { if (!(recipes[m.id] || (p.extraRecipes || {})[m.id] || (p.extraSets || {})[m.id] || master.recipes.sets.some(function (x) { return x.id === m.id; }))) miss["menu:" + m.id] = 1; });
      return Object.keys(miss);
    }
    function save(slot) {
      syncRngOut();
      var payload = JSON.parse(JSON.stringify(S));
      return { schema_version: SAVE_SCHEMA, master_version: master.ingredients.master_version, game_build: "prototype", slot_id: slot || "manual", save_sequence: S.tick, saved_at: opts.now ? opts.now() : 0, checksum: sha256(canonical(payload)), payload: payload };
    }
    function load(doc) {
      if (!doc || typeof doc.schema_version !== "number") throw new Error("unsupported schema_version");
      if (doc.schema_version > SAVE_SCHEMA) throw new Error("newer save");
      if (sha256(canonical(doc.payload)) !== doc.checksum) throw new Error("checksum mismatch");
      doc = migrate(doc);
      if (doc.master_version !== master.ingredients.master_version) {
        var miss = missingRefs(doc.payload);
        if (miss.length) throw new Error("master_version mismatch (" + doc.master_version + " → " + master.ingredients.master_version + "): " + miss.slice(0, 5).join(", "));
      }
      var p = JSON.parse(JSON.stringify(doc.payload));
      Object.keys(S).forEach(function (k) { delete S[k]; });
      Object.keys(p).forEach(function (k) { S[k] = p[k]; });
      if (!S.events) S.events = newEventsState();
      if (!S.extraSets) S.extraSets = {}; if (!S.retired) S.retired = {};
      S.staff.forEach(function (st) { if (!st.shifts) st.shifts = ["通", "通", "通", "通", "通", "通", "通"]; });
      if (!S.chain) S.chain = newChain();
      if (!S.difficulty) S.difficulty = "normal";
      if (!S.research) S.research = newResearch();
      if (!S.ads) S.ads = [];
      if (S.unpaidDays == null) S.unpaidDays = 0;
      if (!S.shopName) S.shopName = "バーガーショップ加古川";
      if (S.tutorial === undefined) S.tutorial = null;
      if (!S.rng.events) S.rng.events = rngSave(pcgNew(S.seed, 5));
      appealDay = { day: -1, v: 0 };
      Object.keys(sets).forEach(function (k) { if (!master.recipes.sets.some(function (x) { return x.id === k; })) delete sets[k]; });
      Object.keys(S.extraSets).forEach(function (k) { sets[k] = S.extraSets[k]; });
      evalCache = {}; syncRngIn();
      // older saves: branches get the main menu (what their equipment can make) and one day of stock for free
      S.chain.branches.forEach(function (b) { if (!b.menu) initBranch(b, Math.min(branchCap(b), Math.round(CHAIN.branchCap * .6)), true); });
      return true;
    }

    return {
      state: S, step: step, startDay: startDay, runDay: runDay, nextDay: nextDay, closeDay: closeDay,
      placePurchase: placePurchase, recommendedOrder: recommendedOrder, storageInfo: storageInfo, storageOf: storageOf, storageRoom: storageRoom, available: available, canMake: canMake, reserve: reserve, release: release,
      addToMenu: addToMenu, registerRecipe: registerRecipe, SIDE_TEMPLATES: TEMPLATES, templateById: templateById, checkTemplate: checkTemplate, slotRange: slotRange, missingEquipment: missingEquipment, itemCost: itemCost, itemCategory: itemCategory, components: components, appealOf: appealOf,
      setStaffCount: setStaffCount, payDebt: payDebt, suspended: suspended, boostMult: boostMult, priceRise: priceRise, ADS: ADS, canAd: canAd, contractAd: contractAd, adBonus: adBonus, adActive: adActive, RESEARCH: RESEARCH, GOALS: GOALS, goalProgress: goalProgress, researchState: researchState, startResearch: startResearch, recordTasting: recordTasting, isUnlocked: isUnlocked, inSeason: inSeason, fairSpecial: fairSpecial, seasonLabel: seasonLabel, supplierOf: supplierOf, localBonus: localBonus, isLocalItem: isLocalItem, openStore: openStore, closeStore: closeStore, setBranchStaff: setBranchStaff, branchMenu: function (id) { var b = branchById(id); return b ? branchMenu(b) : []; }, setBranchMenu: setBranchMenu, branchCanSell: branchCanSell, setBranchAuto: setBranchAuto, orderBranch: orderBranch, branchStock: function (id, ingId) { var b = branchById(id); return b ? bAvail(b, ingId) : 0; }, branchIncoming: function (id, ingId) { var b = branchById(id); return b ? bIncoming(b, ingId) : 0; }, branchById: branchById, branchAppeal: branchAppeal, branchRecommended: branchRecommended, branchMakeable: function (id, menuId) { var b = branchById(id), nd = needsOf(menuId); if (!b) return 0; var n = Object.keys(nd).reduce(function (m, k) { return Math.min(m, Math.floor(bAvail(b, k) / nd[k])); }, Infinity); return n === Infinity ? 0 : n; }, rivalAppeal: rivalAppeal, liveBranches: liveBranches, DIFFICULTY: DIFFICULTY, canOpen: canOpen, forecastSite: forecastSite, allocate: allocate, takenSites: takenSites, profitDays: profitDays, ROUTE: ROUTE, CHAIN: CHAIN, setShift: setShift, shiftHours: shiftHours, SHIFTS: SHIFTS, buyEquipment: buyEquipment, setShopName: setShopName, setTutorial: setTutorial, SAVE_SCHEMA: SAVE_SCHEMA, missingRefs: missingRefs, canBuyEquipment: canBuyEquipment, layoutItems: layoutItems, layoutProblem: layoutProblem, footprint: footprint, canPlace: canPlace, moveEquipment: moveEquipment, canSellEquipment: canSellEquipment, layoutW: layoutW, nextExpansion: nextExpansion, canExpand: canExpand, expandStore: expandStore, rentAdd: rentAdd, sellEquipment: sellEquipment, LAYOUT: LAY, save: save, load: load, engine: eng, getRecipe: getRecipe, district: district, site: site0, store: store0, TICK: TICK,
      getSet: getSet, setPrice: setPrice, setActive: setActive, retireItem: retireItem, registerSet: registerSet, setUpgradeInfo: setUpgradeInfo, upgradeSet: upgradeSet, outdatedSets: outdatedSets, latestOf: latestOf, setsUsing: setsUsing, previewSetAppeal: previewSetAppeal, requiredEquipment: requiredEquipment,
      calendar: calendar, dayOf: dayOf, fairSchedule: fairSchedule, fairItems: fairItems, eventDef: eventDef, missionProgress: missionProgress, eventPt: eventPt, announceFair: announceFair, cancelFair: cancelFair, takeNotice: takeNotice, eventVisitorMult: eventVisitorMult, EVENTS: EV
    };
  }

  return { createSim: createSim, applyExtension: applyExtension, applyExtensionPacks: applyExtensionPacks, validateExtension: validateExtension, pcgNew: pcgNew, pcgNext: pcgNext, sha256: sha256, canonical: canonical };
});
