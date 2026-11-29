// Checks prototype/scoring.js against data/scoring_reference.json (24 recipes) and set costs.
// Usage: node tools/test_scoring.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const S = require(path.join(root, "prototype", "scoring.js"));
const master = { ingredients: read("ingredients.json"), recipes: read("recipes_and_methods.json"), scoring: read("scoring_reference.json") };
const eng = S.createEngine(master);
const recipes = Object.fromEntries(master.recipes.recipes.map((r) => [r.id, r]));
let fail = 0;
const near = (a, b) => Math.abs(a - b) <= 1e-5;
for (const c of master.scoring.cases) {
  const r = eng.evaluate(recipes[c.recipe_version_id]);
  const errs = [];
  if (r.cost_yen !== c.cost_yen) errs.push(`cost ${r.cost_yen}≠${c.cost_yen}`);
  if (r.cost_yen !== recipes[c.recipe_version_id].expected_cost_yen) errs.push(`expected_cost ${recipes[c.recipe_version_id].expected_cost_yen}`);
  if (!near(r.mass_g, c.mass_g)) errs.push(`mass ${r.mass_g}≠${c.mass_g}`);
  if (!near(r.height_mm, c.height_mm)) errs.push(`height ${r.height_mm}≠${c.height_mm}`);
  if (JSON.stringify(r.tags) !== JSON.stringify(c.tags)) errs.push(`tags ${r.tags}≠${c.tags}`);
  c.axes.forEach((v, i) => { if (!near(r.axes[i], v)) errs.push(`${S.AXES[i]} ${r.axes[i].toFixed(6)}≠${v}`); });
  if (!near(r.score, c.score)) errs.push(`score ${r.score}≠${c.score}`);
  if (c.raw_score != null && !near(r.raw_score, c.raw_score)) errs.push(`raw ${r.raw_score}≠${c.raw_score}`);
  if (r.display_score !== c.display_score || r.rank !== c.rank) errs.push(`rank ${r.display_score}${r.rank}≠${c.display_score}${c.rank}`);
  if ((c.cap_reason || null) !== r.cap_reason) errs.push(`cap ${r.cap_reason}≠${c.cap_reason}`);
  if (errs.length) { fail++; console.log("FAIL", c.recipe_version_id, errs.join("; ")); }
  else console.log("ok  ", c.recipe_version_id, r.display_score, r.rank);
}
for (const set of master.recipes.sets) {
  const total = set.components.reduce((s, c) => s + eng.cost(recipes[c.recipe_version_id]) * c.count, 0) + set.packaging_cost_delta_yen;
  if (total !== set.expected_cost_yen) { fail++; console.log("FAIL", set.id, total, "≠", set.expected_cost_yen); } else console.log("ok  ", set.id, total);
}
for (const b of [74.5, 75, 84.4999, 84.5, 94.5, 59.5, 39.4999]) console.log("rank", b, S.displayInt(b), S.rankOf(S.displayInt(b)));
const a = JSON.stringify(eng.evaluate(recipes.katsumeshi_v1)), b2 = JSON.stringify(eng.evaluate(recipes.katsumeshi_v1));
if (a !== b2) { fail++; console.log("FAIL determinism"); }
console.log(fail ? `${fail} FAILED` : "ALL PASS");
process.exit(fail ? 1 : 0);
