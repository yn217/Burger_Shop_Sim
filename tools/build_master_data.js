// Bundles data/*.json into prototype/master_data.js so the prototype works from file:// too.
// Usage: node tools/build_master_data.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const master = {
  ingredients: read("ingredients.json"),
  recipes: read("recipes_and_methods.json"),
  scoring: read("scoring_reference.json"),
  city: read("city_and_operations.json"),
  events: read("events.json"),
};
// Extension packs stay raw here; index.html enables them explicitly with BurgerSim.applyExtensionPacks (validated at load).
master.extension_packs = [read("kakogawa_local_foods.json")];
// Ingredient art delivered by Codex (assets/asset_manifest*.json): id -> path relative to prototype/
master.art = {};
const ingIds = new Set(master.ingredients.ingredients.concat(master.extension_packs.flatMap((x) => x.ingredients)).map((i) => i.id));
for (const f of fs.readdirSync(path.join(root, "assets")).filter((n) => /^asset_manifest.*\.json$/.test(n))) {
  let m;
  const text = fs.readFileSync(path.join(root, "assets", f), "utf8");
  try { m = JSON.parse(text); } catch (e) {
    try { m = JSON.parse(text.slice(0, text.lastIndexOf("}") + 1)); console.warn("warn " + f + ": ignored text after the last }"); }
    catch (e2) { console.warn("skip " + f + ": " + e.message); continue; }
  }
  for (const a of m.assets || []) {
    if (a.category !== "ingredient" || a.status === "rejected" || !a.path) continue;
    // the file name must be the ID, or another ingredient's ID (an alias, e.g. local_strawberry → strawberry.png)
    const base = path.basename(a.path, ".png");
    if (base !== a.ingredient_or_equipment_id && !ingIds.has(base)) continue;
    if (!fs.existsSync(path.join(root, a.path))) continue;
    master.art[a.ingredient_or_equipment_id] = a.path.replace(/^prototype\//, "");
  }
}
// UI11 store tiles / equipment delivered by Codex (assets/asset_manifest.store.json): equipment.js draws them on the 配置図
master.storeArt = { tiles: {}, equipment: {}, architecture: {}, decor: {} };
{
  const sm = path.join(root, "assets", "asset_manifest.store.json");
  const list = fs.existsSync(sm) ? (JSON.parse(fs.readFileSync(sm, "utf8")).assets || []) : [];
  for (const a of list) {
    if (a.status === "rejected" || !a.path || !fs.existsSync(path.join(root, a.path))) continue;
    const rel = a.path.replace(/^prototype\//, "");
    if (a.category === "store_tile") master.storeArt.tiles[path.basename(a.path, ".png").replace(/^floor_/, "")] = { path: rel, w: a.width, h: a.height, ox: a.tile_origin.x, oy: a.tile_origin.y };
    else if (a.ingredient_or_equipment_id && a.foot_anchor) master.storeArt.equipment[a.ingredient_or_equipment_id] = { path: rel, w: a.width, h: a.height, fx: a.foot_anchor.x, fy: a.foot_anchor.y, fp: a.footprint };
    else if (a.category === "store_architecture" || a.category === "store_fixed_decor") {
      const key = a.asset_id.replace(/^store_/, "");
      const anchor = a.tile_origin || a.foot_anchor || a.anchor_bottom || { x: 0, y: 0 };
      const art = { path: rel, w: a.width, h: a.height, scale: a.scale || 1, ox: anchor.x, oy: anchor.y };
      (a.category === "store_architecture" ? master.storeArt.architecture : master.storeArt.decor)[key] = art;
    }
  }
}
// finished-product pictures named by recipe id (prototype/assets/products/<recipe_id>.png, e.g. the regional local_*_v1)
master.productArt = fs.readdirSync(path.join(root, "prototype", "assets", "products")).filter((n) => /_v\d+\.png$/.test(n)).map((n) => n.replace(/\.png$/, "")).sort();
// interim pictures cut from the event mockups that draw them (prototype/placeholder/products/<recipe_id>.png); Codex art wins
master.productArtPlaceholder = fs.readdirSync(path.join(root, "prototype", "placeholder", "products")).filter((n) => /_v\d+\.png$/.test(n)).map((n) => n.replace(/\.png$/, "")).filter((id) => master.productArt.indexOf(id) < 0).sort();
// per-fair EVT02 announce / EVT03 result screens (Codex, same layout as mockups 12 / 13, number areas blank):
// prototype/assets/events/announce/<fair_id>.png and result/<fair_id>.png; events.js uses them as-is and draws numbers only
master.eventScreens = {};
for (const k of ["announce", "result", "detail"]) { // detail: EVT04–09 mockup copies with only the values erased (Codex)
  const d = path.join(root, "prototype", "assets", "events", k);
  master.eventScreens[k] = fs.existsSync(d) ? fs.readdirSync(d).filter((n) => /\.png$/.test(n)).map((n) => n.replace(/\.png$/, "")).sort() : [];
}
// stack sprites delivered by Codex (prototype/assets/ingredients/<id>_layer.png): recipe.js prefers them over placeholders
master.layerArt = fs.readdirSync(path.join(root, "prototype", "assets", "ingredients")).filter((n) => /_layer.png$/.test(n)).map((n) => n.replace(/_layer.png$/, "")).sort();
// Codex's stack-sprite ledger: height and contact anchors per delivered layer (assets/asset_manifest.layers.json, read only)
master.layerAnchors = {};
(() => {
  const p = path.join(root, "assets", "asset_manifest.layers.json"); if (!fs.existsSync(p)) return;
  const alts = [], poses = [];
  JSON.parse(fs.readFileSync(p, "utf8")).assets.forEach((a) => {
    if (a.variant === "drips" || !a.anchor_top || !a.anchor_bottom || !fs.existsSync(path.join(root, a.path))) return;
    const row = { file: path.basename(a.path), h: a.height, top: a.anchor_top[1], bottom: a.anchor_bottom[1] };
    // variant "layer_alt" (<id>_layer_b.png ...): another look of the same layer, used when a portion repeats in the stack
    if (a.variant === "layer_alt") alts.push([a.ingredient_or_equipment_id, row]);
    // variant "layer_pose" + pose "front_down" / "front_up": the same layer seen from below / above, picked by stack height
    // (the base <id>_layer.png is the "side" pose; Codex 2026-12-01 21:21)
    else if (a.variant === "layer_pose" && /^front_(down|up)$/.test(a.pose || "")) poses.push([a.ingredient_or_equipment_id, a.pose, row]);
    else if (/_layer\.png$/.test(a.path)) master.layerAnchors[a.ingredient_or_equipment_id] = row;
  });
  alts.forEach(([id, row]) => { const base = master.layerAnchors[id]; if (base) (base.alts = base.alts || []).push(row); });
  poses.forEach(([id, pose, row]) => { const base = master.layerAnchors[id]; if (base) (base.poses = base.poses || {})[pose] = row; });
})();
const out = "// Generated by tools/build_master_data.js from data/*.json. Do not edit.\nwindow.BURGER_MASTER = " + JSON.stringify(master) + ";\n";
fs.writeFileSync(path.join(root, "prototype", "master_data.js"), out);
console.log("wrote prototype/master_data.js", out.length, "bytes");
