// M2 simulation checks (store_operations_and_economy.md §7, data_and_persistence_contract.md §5,
// balance_and_playtest.md §3). Usage: node tools/test_sim.js [--days 30]
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const master = { ingredients: read("ingredients.json"), recipes: read("recipes_and_methods.json"), scoring: read("scoring_reference.json"), city: read("city_and_operations.json") };
const Sim = require(path.join(root, "prototype", "sim.js"));
let fail = 0;
const check = (name, ok, extra) => { console.log((ok ? "ok   " : "FAIL ") + name + (extra ? "  " + extra : "")); if (!ok) fail++; };

// PCG32 reference vector (pcg32-demo, seed 42, sequence 54)
const r = Sim.pcgNew(42, 54), got = [];
for (let i = 0; i < 6; i++) got.push(Sim.pcgNext(r).toString(16));
check("PCG32 test vector", got.join(",") === "a15c02b7,7b47f409,ba1d3330,83d2f293,bfa4784b,cbed606e", got.join(","));
check("SHA-256 test vector", Sim.sha256("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");

// determinism: same seed → identical state after a day
const a = Sim.createSim(master, { seed: 7 }), b = Sim.createSim(master, { seed: 7 });
a.runDay(); b.runDay();
check("same seed, same result", Sim.canonical(a.state) === Sim.canonical(b.state));
// tick-for-tick: running in bursts of 1 vs 4 ticks (speed ×1 vs ×4) gives the same state
const s1 = Sim.createSim(master, { seed: 3 }), s4 = Sim.createSim(master, { seed: 3 });
s1.startDay(); s4.startDay();
while (s1.state.phase !== "REPORT") s1.step();
while (s4.state.phase !== "REPORT") for (let k = 0; k < 4 && s4.state.phase !== "REPORT"; k++) s4.step();
check("speed x1 vs x4 identical", Sim.canonical(s1.state) === Sim.canonical(s4.state));

// set reservation: all components reserved together, and released together
const t = Sim.createSim(master, { seed: 1 });
const before = Sim.canonical(t.state.lots);
const taken = t.reserve("classic_set_v1");
const comps = new Set(taken.map((x) => x[2]));
check("set reserves every component", ["bun_plain_bottom", "beef_patty", "potato", "cola"].every((id) => comps.has(id)));
t.release(taken);
check("set release restores stock", Sim.canonical(t.state.lots) === before);

// ledger: cash change equals sum of cash events; one report per day; wages/rent from spec
const L = Sim.createSim(master, { seed: 11 }), cash0 = L.state.cash;
const rep = L.runDay();
const ev = L.state.ledger;
check("cash = start + Σ cash events", L.state.cash === cash0 + ev.reduce((s, e) => s + e.cash, 0));
check("report profit = Σ profit events", rep.profit === ev.reduce((s, e) => s + e.profit, 0));
check("wages 2×12h×1100 = 26400", rep.wages === 26400, String(rep.wages));
check("daily rent 80000/30 → 2667", rep.rent === 2667, String(rep.rent));
check("report generated once", L.state.reports.length === 1);
check("revenue − cogs − costs = profit", rep.revenue - rep.cogs - rep.waste - rep.rent - rep.wages - rep.utilities === rep.profit, `${rep.revenue}-${rep.cogs}-${rep.waste}-${rep.rent}-${rep.wages}-${rep.utilities} vs ${rep.profit}`);
check("visitors ≤ potential × 0.85", rep.visitors <= Math.round(rep.potential * 0.85));

// purchase: cash out now, stock arrives next morning; expiry posts waste
const P = Sim.createSim(master, { seed: 2 });
const c0 = P.state.cash, avail0 = P.available("beef_patty");
const pr = P.placePurchase("beef_patty", 20);
check("purchase pays immediately", pr.ok && P.state.cash === c0 - 20 * 65);
check("purchase not in stock same day", P.available("beef_patty") === avail0);
P.runDay(); P.nextDay();
check("purchase arrives next morning", P.available("beef_patty") >= 20);

// save / load round trip mid-day, then continue = uninterrupted play (SAVE-02)
const X = Sim.createSim(master, { seed: 5 }), Y = Sim.createSim(master, { seed: 5 });
X.startDay(); Y.startDay();
for (let k = 0; k < 2000; k++) { X.step(); Y.step(); }
const doc = JSON.parse(JSON.stringify(X.save("1")));
const Z = Sim.createSim(master, { seed: 999 }); Z.load(doc);
while (Y.state.phase !== "REPORT") Y.step();
while (Z.state.phase !== "REPORT") Z.step();
check("save mid-day → load → continue matches", Sim.canonical(Y.state) === Sim.canonical(Z.state));
const bad = JSON.parse(JSON.stringify(doc)); bad.payload.cash += 1;
let rejected = false; try { Sim.createSim(master).load(bad); } catch (e) { rejected = /checksum/.test(e.message); }
check("corrupted save rejected", rejected);

// 30-day strategy runs (balance_and_playtest §3). Reported, not asserted: targets are unverified.
const days = Number((process.argv.find((x, i) => process.argv[i - 1] === "--days")) || 30);
function strategy(name, setup, order) {
  const rows = [];
  for (let seed = 1; seed <= 10; seed++) {
    const s = Sim.createSim(master, { seed });
    setup(s);
    let profit = 0, profitDays = 0, done = 0, visitors = 0, waitLeft = 0, stockout = 0;
    for (let d = 0; d < days; d++) {
      const r2 = s.runDay();
      order(s);   // order after closing (REPORT) so it arrives next morning
      profit += r2.profit; if (r2.profit > 0) profitDays++; done += r2.completed; visitors += r2.visitors; waitLeft += r2.waitLeft; stockout += r2.stockout;
      s.nextDay();
    }
    rows.push({ seed, profit, profitDays, done, visitors, waitLeft, stockout, rep: Math.round(s.state.reputation), cash: s.state.cash });
  }
  const win = rows.filter((x) => x.profit > 0).length;
  console.log(`\n[${name}] ${days}日 × seed1–10: 累積黒字 ${win}/10 seed, 平均営業損益 ¥${Math.round(rows.reduce((s, x) => s + x.profit, 0) / 10).toLocaleString()}, 平均黒字日 ${(rows.reduce((s, x) => s + x.profitDays, 0) / 10).toFixed(1)}, 来店 ${Math.round(rows.reduce((s, x) => s + x.visitors, 0) / 10 / days)}/日, 完了 ${Math.round(rows.reduce((s, x) => s + x.done, 0) / 10 / days)}/日, 待ち離脱 ${Math.round(rows.reduce((s, x) => s + x.waitLeft, 0) / 10 / days)}/日, 欠品 ${Math.round(rows.reduce((s, x) => s + x.stockout, 0) / 10 / days)}/日, 評判 ${Math.round(rows.reduce((s, x) => s + x.rep, 0) / 10)}`);
  return win;
}
// Autoplay ordering rule: stock each menu item for yesterday's visitors × 0.9, split by yesterday's sales mix.
const restock = (s) => {
  const last = s.state.reports[s.state.reports.length - 1], menu = s.state.menu.filter((m) => m.active);
  const T = Math.ceil((last ? last.visitors : 120) * 0.9), sold = menu.map((m) => (last && last.products[m.id]) || 0), tot = sold.reduce((x, y) => x + y, 0);
  const need = {};
  menu.forEach((m, i) => { const share = tot ? sold[i] / tot : 1 / menu.length; s.components(m.id).forEach((rid) => s.getRecipe(rid).parts.forEach((p) => { need[p.ingredient_id] = (need[p.ingredient_id] || 0) + p.quantity * share * T; })); });
  Object.keys(need).sort().forEach((id) => {
    const ing = s.engine.ingredient(id), incoming = s.state.purchases.reduce((x, p) => (p.ingredient_id === id ? x + p.qty : x), 0);
    const n = Math.ceil((need[id] - s.available(id) - incoming) / ing.portion_quantity);
    if (n > 0) s.placePurchase(id, n);
  });
};
strategy("A 定番単品・スタッフ2人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); }, restock);
strategy("A' 定番単品・スタッフ1人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); s.setStaffCount(1); }, restock);
strategy("B 定番セット中心（初期メニュー）", () => {}, restock);
strategy("C ダブル・かつめし中心", (s) => { s.addToMenu("double_cheese_v1"); s.addToMenu("katsumeshi_v1"); s.addToMenu("double_set_v1"); }, restock);
console.log(fail ? `\n${fail} FAILED` : "\nALL CHECKS PASS (strategy results are measurements, not pass/fail)");
process.exit(fail ? 1 : 0);
