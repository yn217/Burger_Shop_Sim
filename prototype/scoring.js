/*
 * Burger Shop Sim — recipe cost and tasting score (v0.3 contract).
 * Spec: docs/scoring_and_identity_contract.md, docs/product_master_and_scoring.md §2–3,
 *       docs/product_development.md §5. Reference: data/scoring_reference.json.
 * Works in the browser (window.BurgerScoring) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BurgerScoring = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FLAVOR = ["sweet", "salty", "sour", "umami", "bitter", "spicy", "fat", "aroma"];
  var TEXTURE = ["soft", "crisp", "juicy", "sticky"];
  var AXES = ["taste", "texture", "aroma", "appearance", "volume", "health", "ease", "novelty"];
  var AXIS_JA = { taste: "味", texture: "食感", aroma: "香り", appearance: "見た目", volume: "ボリューム", health: "健康志向", ease: "食べやすさ", novelty: "話題性" };
  var STANDARD_MASS = { burger: 200, side: 100, drink: 250, dessert: 150 };
  var PACKAGING = { burger: 10, side: 8, drink: 10, dessert: 10 };
  var MEAT = ["beef_patty", "wagyu", "pork_patty", "chicken_patty", "bacon", "beef_cutlet", "chicken_cutlet", "shrimp_cutlet", "white_fish"];
  var SWEET = ["chocolate", "whipped_cream", "anko", "strawberry", "pineapple", "bun_donut_top", "bun_donut_bottom"];
  // Kakogawa extension (kakogawa_local_foods.md §5): regional meats / fruits / jams / chestnut join the existing sets
  MEAT = MEAT.concat(["local_wagyu_patty", "local_wagyu_steak", "shikata_beef_cutlet", "local_beef_hormone", "local_miso_beef"]);
  SWEET = SWEET.concat(["shikata_fig", "shikata_fig_jam", "local_strawberry", "local_strawberry_jam", "local_chestnut"]);
  var LUXURY = ["wagyu", "local_wagyu_patty", "local_wagyu_steak", "shikata_beef_cutlet"];
  var UNUSUAL_BUN = ["bun_donut_top", "bun_donut_bottom", "bun_rice_top", "bun_rice_bottom", "shikata_rice_top", "shikata_rice_bottom", "local_blackrice_top", "local_blackrice_bottom"];
  /* local tag: beef cutlet + demi (base rule), or one full portion of any regional non-bun ingredient (meat, vegetable,
     fruit, grain, nori, katsumeshi sauce ...), or a regional top AND bottom bun. A pinch of a regional item does not count. */
  function isLocal(items) {
    var ids = {}, top = false, bottom = false, main = false;
    items.forEach(function (c) {
      ids[c.ing.id] = true;
      if (!c.ing.origin_type) return;
      if (c.ing.category === "bun_top") top = true;
      else if (c.ing.category === "bun_bottom") bottom = true;
      else if (c.quantity >= c.ing.portion_quantity) main = true;
    });
    return (ids.beef_cutlet && ids.demi) || main || (top && bottom);
  }
  var TAG_JA = { sweet_savory: "甘じょっぱ", unusual_bun: "変わりバンズ", giant: "デカ盛り", luxury: "高級", local: "ご当地", extreme_spicy: "激辛", unusual_pair: "奇抜な組合せ" };

  function clamp(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }
  function displayInt(x) { return Math.max(0, Math.floor(x + 0.5)); }
  function rankOf(display) {
    return display >= 95 ? "SSS" : display >= 85 ? "S" : display >= 75 ? "A" : display >= 60 ? "B" : display >= 40 ? "C" : "F";
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function isBun(ing) { return ing.category === "bun_top" || ing.category === "bun_bottom"; }

  function createEngine(master) {
    var byId = {};
    master.ingredients.ingredients.forEach(function (i) { byId[i.id] = i; });
    var methods = {};
    master.recipes.methods.forEach(function (m) { methods[m.id] = m; });
    var targets = master.scoring.targets;
    var synergies = master.scoring.synergies;
    var weights = master.scoring.weights;

    function ingredient(id) {
      var ing = byId[id];
      if (!ing) throw new Error("unknown ingredient: " + id);
      return ing;
    }

    /* Exact rational sum of portion costs, then round half up to yen. */
    function cost(recipe) {
      var num = 0, den = 1;
      recipe.parts.forEach(function (p) {
        var ing = ingredient(p.ingredient_id);
        var n = ing.portion_cost_yen * p.quantity, d = ing.portion_quantity;
        num = num * d + n * den; den = den * d;
        var g = gcd(num, den); num /= g; den /= g;
      });
      var pack = recipe.packaging_cost_yen != null ? recipe.packaging_cost_yen : (PACKAGING[recipe.category] || 0);
      num += pack * den;
      return Math.floor(num / den + 0.5);
    }

    function cooked(part) {
      var ing = ingredient(part.ingredient_id);
      var m = methods[part.method_id || "ready"];
      if (!m) throw new Error("unknown method: " + part.method_id);
      var r = part.quantity / ing.portion_quantity;
      var mass = ing.portion_mass_g * r * m.yield_permille / 1000;
      var flavor = FLAVOR.map(function (k, i) { return clamp(ing.flavor[i] + (m.flavor_delta[k] || 0), 0, 100); });
      var texture = TEXTURE.map(function (k, i) { return clamp(ing.texture[i] + (m.texture_delta[k] || 0), 0, 100); });
      return { ing: ing, mass: mass, flavor: flavor, texture: texture, thickness: ing.thickness_mm * r, quantity: part.quantity };
    }

    function tagsOf(recipe, items, mass, height, profile) {
      var ids = {};
      var hot = 0;
      items.forEach(function (c) { ids[c.ing.id] = true; if (c.ing.id === "hot_sauce") hot += c.mass; });
      function any(list) { return list.some(function (id) { return ids[id]; }); }
      var tags = [];
      if (any(MEAT) && any(SWEET)) tags.push("sweet_savory");
      if (any(UNUSUAL_BUN)) tags.push("unusual_bun");
      var std = STANDARD_MASS[recipe.category];
      if (mass >= std * 2 || height >= 150) tags.push("giant");
      if (any(LUXURY)) tags.push("luxury");
      if (isLocal(items)) tags.push("local");
      if (profile[5] >= 45 || hot >= 20) tags.push("extreme_spicy");
      if ((any(["beef_patty", "wagyu", "potato"]) && ids.chocolate) || (ids.natto && ids.blue_cheese)) tags.push("unusual_pair");
      return tags;
    }

    function evaluate(recipe) {
      var burger = recipe.category === "burger";
      var items = recipe.parts.map(cooked);
      var mass = 0, fw = 0, height = 0, vegMass = 0;
      var profile = FLAVOR.map(function () { return 0; });
      var tex = TEXTURE.map(function () { return 0; });
      items.forEach(function (c) {
        if (!(c.mass > 0)) throw new Error("zero mass part: " + c.ing.id);
        var w = c.mass * c.ing.flavor_intensity;
        fw += w; mass += c.mass;
        if (burger) height += c.thickness;
        if (c.ing.category === "vegetable") vegMass += c.mass;
        c.flavor.forEach(function (v, i) { profile[i] += v * w; });
        c.texture.forEach(function (v, i) { tex[i] += v * c.mass; });
      });
      if (!(fw > 0) || !(mass > 0)) throw new Error("recipe has no mass");
      profile = profile.map(function (v) { return v / fw; });
      tex = tex.map(function (v) { return v / mass; });

      var target = targets[recipe.style];
      if (!target) throw new Error("unknown style: " + recipe.style);
      var std = STANDARD_MASS[recipe.category];
      var tags = tagsOf(recipe, items, mass, height, profile);

      // taste
      var dist = 0;
      profile.forEach(function (v, i) { dist += Math.abs(v - target[i]); });
      dist /= FLAVOR.length;
      var synergy = 0, synergyHits = [];
      var present = {};
      items.forEach(function (c) { present[c.ing.id] = true; });
      synergies.forEach(function (s) {
        var a = s.a.some(function (id) { return present[id]; });
        var b = s.b.some(function (id) { return present[id]; });
        if (a && b) { synergy += s.delta; synergyHits.push(s); }
      });
      synergy = clamp(synergy, -20, 20);
      var excess = Math.max(0, profile[5] - 75) * 0.3 + Math.max(0, profile[1] - 65) * 0.5;
      var taste = clamp(100 - 2 * dist + synergy - excess, 0, 100);

      // texture: repeated non-bun ID from its 6th layer
      var counts = {}, repeats = 0;
      items.forEach(function (c) {
        if (isBun(c.ing)) return;
        counts[c.ing.id] = (counts[c.ing.id] || 0) + 1;
        if (counts[c.ing.id] > 5) repeats++;
      });
      var texture = clamp(65 + (tex[1] + tex[2]) / 2 * 0.3 - repeats * 3, 0, 100);

      var aroma = clamp(100 - Math.abs(profile[7] - target[7]) * 1.2, 0, 100);
      var colors = {};
      items.forEach(function (c) { colors[c.ing.color_tag || c.ing.category] = true; });
      var appearance = clamp(65 + Object.keys(colors).length * 5 - Math.max(0, height - 120) * 0.15, 0, 100);
      var volume = clamp(mass / std * 65, 0, 100);
      var health = clamp(80 - profile[6] * 0.6 - profile[1] * 0.35 + vegMass / mass * 25, 0, 100);
      var ease = burger
        ? clamp(100 - Math.max(0, height - 70) * 0.5 - Math.max(0, mass - 250) * 0.1, 0, 100)
        : clamp(100 - Math.max(0, mass - std * 1.25) * 0.1, 0, 100);
      var fillings = burger ? items.filter(function (c) { return !isBun(c.ing); }).length : items.length;
      var novelty = clamp(15 + tags.length * 15 + Math.max(0, fillings - 5) * 4 + Math.max(0, height - 100) * 0.1, 0, 100);

      var axes = [taste, texture, aroma, appearance, volume, health, ease, novelty];
      var raw = 0;
      axes.forEach(function (v, i) { raw += v * weights[i]; });
      var score = raw, capReason = null;
      if (burger && fillings === 0 && raw > 39) { score = 39; capReason = "no_filling"; }
      if (!isFinite(score)) throw new Error("score is not finite");
      var display = displayInt(score);
      return {
        cost_yen: cost(recipe), mass_g: mass, height_mm: height, tags: tags, axes: axes,
        raw_score: raw, score: score, display_score: display, rank: rankOf(display), cap_reason: capReason,
        profile: profile, synergy: synergy, synergy_hits: synergyHits, fillings: fillings
      };
    }

    /* Customer-segment appeal (9 axes incl. price satisfaction). */
    var SEGMENTS = {
      general: { label: "一般", w: { taste: .30, texture: .10, aroma: .05, appearance: .05, volume: .10, health: .05, ease: .10, novelty: .05, price: .20 }, budget: 650 },
      student: { label: "学生", w: { taste: .20, texture: .10, aroma: .05, appearance: .05, volume: .20, health: 0, ease: .05, novelty: .10, price: .25 }, budget: 450 },
      worker: { label: "会社員", w: { taste: .30, texture: .10, aroma: .05, appearance: 0, volume: .05, health: .05, ease: .25, novelty: 0, price: .20 }, budget: 650 },
      // M2: segments without their own weights use the general weights (scoring contract §5).
      // Prototype assumption (not in spec): ご当地好き gets +10 for the "local" tag.
      local_fan: { label: "ご当地好き", w: { taste: .30, texture: .10, aroma: .05, appearance: .05, volume: .10, health: .05, ease: .10, novelty: .05, price: .20 }, budget: 650 }
    };
    function appeal(result, price, segment) {
      var s = SEGMENTS[segment];
      var priceSat = clamp(100 - 50 * Math.max(0, price / s.budget - 1), 0, 100);
      var v = 0;
      AXES.forEach(function (k, i) { v += result.axes[i] * s.w[k]; });
      v += priceSat * s.w.price;
      if (segment === "local_fan" && result.tags.indexOf("local") >= 0) v += 10;
      return clamp(v, 0, 100);
    }

    return { evaluate: evaluate, cost: cost, ingredient: ingredient, byId: byId, methods: methods, appeal: appeal, SEGMENTS: SEGMENTS };
  }

  return { createEngine: createEngine, AXES: AXES, AXIS_JA: AXIS_JA, TAG_JA: TAG_JA, FLAVOR: FLAVOR, rankOf: rankOf, displayInt: displayInt, STANDARD_MASS: STANDARD_MASS };
});
