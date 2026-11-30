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

// 2. EVT02 title art: events.js TITLE_PLACEHOLDER ids without assets/events/titles/<id>_title_wide.png
const ejs = src("js/events.js"), t = ejs.match(/var TITLE_PLACEHOLDER = \[([^\]]*)\]/);
const titleIds = t ? [...t[1].matchAll(/"(\w+)"/g)].map((x) => x[1]) : [];
groups.push({ name: "EVT02 告知の題字（placeholder/titles）", missing: titleIds.filter((id) => !exists("assets/events/titles/" + id + "_title_wide.png")) });

// 3. Store tiles / equipment sprites for the UI11 layout (map_and_store_layout.md §3, 128×64 tiles)
const tileDir = path.join(proto, "assets", "store");
const tiles = fs.existsSync(tileDir) ? fs.readdirSync(tileDir).filter((f) => /\.png$/.test(f)) : [];
groups.push({ name: "UI11 店舗タイル・設備画像（assets/store、現在は図形で描画）", missing: tiles.length ? [] : ["assets/store/*.png"] });

let total = 0;
for (const g of groups) {
  total += g.missing.length;
  console.log((g.missing.length ? "PLACEHOLDER " : "ok          ") + g.name + (g.missing.length ? "  " + g.missing.length + "件: " + g.missing.join(", ") : ""));
}
const release = process.argv.includes("--release");
console.log(total ? (release ? "RELEASE CHECK FAILED: " : "development: ") + total + " placeholder(s) shown with a 仮画像 marker" : "no placeholders");
if (release && total) process.exitCode = 1;
