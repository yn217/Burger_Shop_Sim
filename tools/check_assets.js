// Asset placeholder check (data_and_persistence_contract.md §2: 開発用asset_id欠落は明示的プレースホルダー、リリース検査ではエラー).
// Lists every place the prototype still draws a placeholder instead of delivered art.
// Usage: node tools/check_assets.js            → report, exit 0 (development)
//        node tools/check_assets.js --release  → report, exit 1 if any placeholder is still in use
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), proto = path.join(root, "prototype");
const exists = (p) => fs.existsSync(path.join(proto, p));
const src = (f) => fs.readFileSync(path.join(proto, f), "utf8");
const groups = [];

// 1. UI04 stack sprites: recipe.js LAYER_VARIANT ids drawn from placeholder/layers unless assets/ingredients/<id>_layer.png exists
const rjs = src("js/recipe.js"), m = rjs.match(/var LAYER_VARIANT = \{([\s\S]*?)\};/);
const layerIds = m ? [...m[1].matchAll(/(\w+):\s*"/g)].map((x) => x[1]) : [];
groups.push({ name: "UI04 積層スプライト（placeholder/layers の色替え）", missing: layerIds.filter((id) => !exists("assets/ingredients/" + id + "_layer.png")) });

// 2. EVT02 title art: every fair in data/events.json needs assets/events/titles/<id>_title_wide.png (else events.js draws a
//    placeholder from placeholder/titles or the name as text)
const fairIds = JSON.parse(fs.readFileSync(path.join(root, "data", "events.json"), "utf8")).fairs.map((f) => f.id);
groups.push({ name: "EVT02 告知の題字（assets/events/titles）", missing: fairIds.filter((id) => !exists("assets/events/titles/" + id + "_title_wide.png")) });

// 3. Store tiles / equipment sprites for the UI11 layout (map_and_store_layout.md §3, 128×64 tiles)
const city = JSON.parse(fs.readFileSync(path.join(root, "data", "city_and_operations.json"), "utf8"));
const storeNeed = ["tiles/floor_kitchen", "tiles/floor_aisle", "tiles/floor_dining"].concat(city.equipment.map((e) => "equipment/" + e.id));
groups.push({ name: "UI11 店舗タイル・設備画像（assets/store、ないものは図形で描画）", missing: storeNeed.filter((f) => !exists("assets/store/" + f + ".png")) });

let total = 0;
for (const g of groups) {
  total += g.missing.length;
  console.log((g.missing.length ? "PLACEHOLDER " : "ok          ") + g.name + (g.missing.length ? "  " + g.missing.length + "件: " + g.missing.join(", ") : ""));
}
const release = process.argv.includes("--release");
console.log(total ? (release ? "RELEASE CHECK FAILED: " : "development: ") + total + " placeholder(s) shown with a 仮画像 marker" : "no placeholders");
if (release && total) process.exitCode = 1;
