// M2 simulation checks (store_operations_and_economy.md §7, data_and_persistence_contract.md §5,
// balance_and_playtest.md §3). Usage: node tools/test_sim.js [--days 30]
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const master = { ingredients: read("ingredients.json"), recipes: read("recipes_and_methods.json"), scoring: read("scoring_reference.json"), city: read("city_and_operations.json"), events: read("events.json") };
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
// events (progression_and_events.md §3–4, §6): calendar, fair activation, missions paid once, reload/skip safety
{
  const E = Sim.createSim(master, { seed: 5 });
  const c1 = E.calendar(1), c31 = E.calendar(31), c121 = E.calendar(121);
  check("calendar: day1 = 1年目4月1日(月) 春", c1.year === 1 && c1.month === 4 && c1.dom === 1 && c1.weekdayJa === "月" && c1.season === "春");
  check("calendar: 30日 = 1 season, 120日 = 1 year", c31.season === "夏" && c31.month === 7 && c121.year === 2 && c121.month === 4 && E.dayOf(2, 4, 1) === 121);
  const sch = E.fairSchedule(1), fig = sch.find((x) => x.def.id === "fig_fair"), spring = sch.find((x) => x.def.id === "spring_new_life");
  check("fair needing unmerged master items is pending", fig.status === "pending_master");
  const go = (sim, n) => { for (let i = 0; i < n; i++) { sim.runDay(); restock(sim); sim.nextDay(); } };
  // run to the day before the spring fair, announce it, then compare a run with notices taken (presentation shown) vs. never taken (skipped)
  go(E, spring.start - 1);
  check("announce costs ¥10,000 once", E.announceFair("spring_new_life").ok && !E.announceFair("spring_new_life").ok);
  const F = Sim.createSim(master, { seed: 5 }); F.load(E.save());
  E.runDay();
  const act = E.state.events.active.find((a) => a.id === "spring_new_life");
  check("fair activates on its start day", !!act && E.state.reports.at(-1).fairs.includes("spring_new_life"));
  while (E.takeNotice()) {} // UI consumed every notice (presentation shown)
  F.runDay();               // presentation skipped
  check("skipping presentation does not change the effect", Sim.canonical(E.state.reports.at(-1)) === Sim.canonical(F.state.reports.at(-1)));
  // reload mid-event: rewards are not paid twice
  restock(E); E.nextDay();
  const mid = E.save(), G2 = Sim.createSim(master, { seed: 5 }); G2.load(mid);
  go(E, 6); go(G2, 6);
  const res = E.state.events.history.find((h) => h.id === "spring_new_life");
  const paid = E.state.ledger.filter((e) => e.type === "event_reward").length, paidG = G2.state.ledger.filter((e) => e.type === "event_reward").length;
  check("fair ends and result is recorded", !!res && !E.state.events.active.length && res.byDay.length === spring.end - spring.start + 1);
  const cashMissions = Object.keys(res.missions).filter((id) => master.events.fairs.find((f) => f.id === "spring_new_life").missions.find((m) => m.id === id).reward.cash).length;
  const logged = E.state.events.log.filter((e) => e.kind === "mission" && e.id === "spring_new_life").length;
  check("mission rewards paid once (reload mid-event)", paid === cashMissions && logged === Object.keys(res.missions).length && paid === paidG && Sim.canonical(E.state) === Sim.canonical(G2.state), `missions=${Object.keys(res.missions)} cash=${paid}`);
  // cancelling an upcoming fair keeps it from starting; cancelling an active one keeps earned sales
  const H = Sim.createSim(master, { seed: 5 }), marche = H.fairSchedule(1).find((x) => x.def.id === "river_marche");
  check("cancel upcoming fair", H.cancelFair("river_marche").ok && H.fairSchedule(1).find((x) => x.def.id === "river_marche").status === "cancelled");
  const K = Sim.createSim(master, { seed: 5 }); go(K, spring.start); // fair running, day 1 done
  const soldBefore = K.state.events.active[0].sold, cashBefore = K.state.cash;
  const cr = K.cancelFair("spring_new_life"), h2 = K.state.events.history.at(-1);
  check("cancel active fair keeps earned sales/rewards", cr.ok && h2.cancelled && h2.sold === soldBefore && K.state.cash === cashBefore);
  const hot = JSON.parse(JSON.stringify(master)); hot.events.fairs.forEach((f) => { f.effect.visitors = 5; f.trigger.calendar = { month: 4, day: 1, days: 3 }; });
  const Hot = Sim.createSim(hot, { seed: 5 }); Hot.runDay();
  const cap = Math.round(Hot.district.base_daily_demand * 2 * master.city.economy.initial_visit_rate);
  check("overall demand modifier capped at 2x", Hot.eventVisitorMult() > 2 && Hot.state.reports[0].visitors <= cap && Hot.state.reports[0].visitors >= cap - 2, `visitors=${Hot.state.reports[0].visitors} cap=${cap}`);
  const I = Sim.createSim(master, { seed: 5 }); I.runDay();
  check("first_open fires once", I.state.events.log.filter((e) => e.id === "first_open").length === 1);
  void marche;
}

// menu / price / retire / player sets (ui_and_screen_flow UI03/06/14, product_development.md §8)
{
  const M2 = Sim.createSim(master, { seed: 9 });
  check("price change rounds to ¥10 and applies to new orders", M2.setPrice("classic_v1", 384) && M2.state.menu.find((m) => m.id === "classic_v1").price === 380);
  M2.setActive("cola_v1", false); M2.runDay();
  check("stopped item is not sold", !M2.state.reports[0].products.cola_v1);
  const set = { id: "pset_1_v1", recipe_id: "pset_1", version: 1, name_ja: "テストセット", category: "set", price_yen: 950, packaging_cost_delta_yen: 0, components: [{ recipe_version_id: "double_cheese_v1", count: 1 }, { recipe_version_id: "fries_v1", count: 1 }] };
  const saved0 = JSON.stringify(M2.save()), pa = M2.previewSetAppeal({ ...set, id: "__preview" });
  check("set preview appeal leaves state unchanged", pa > 0 && JSON.stringify(M2.save()) === saved0 && !M2.getSet("__preview"));
  check("set needs a main burger", !M2.registerSet({ ...set, id: "x", components: [{ recipe_version_id: "fries_v1", count: 1 }, { recipe_version_id: "cola_v1", count: 1 }] }).ok);
  check("player set registers", M2.registerSet(set).ok && Math.round(M2.itemCost("pset_1_v1")) === Math.round(M2.itemCost("double_cheese_v1") + M2.itemCost("fries_v1")));
  const L2 = Sim.createSim(master, { seed: 1 }); L2.load(M2.save());
  check("player set survives save/load", !!L2.getSet("pset_1_v1") && L2.state.menu.some((m) => m.id === "pset_1_v1") && Math.round(L2.itemCost("pset_1_v1")) === Math.round(M2.itemCost("pset_1_v1")));
  const r = M2.retireItem("fries_v1");
  check("retiring a component stops its sets", r.stoppedSets.includes("pset_1_v1") && r.stoppedSets.includes("classic_set_v1") && !M2.state.menu.find((m) => m.id === "pset_1_v1").active && !!M2.state.retired.fries_v1);
  const rev = { ...M2.getRecipe("classic_v1"), id: "classic_v2", version: 2, price_yen: 360 };
  const before = M2.state.reports.length;
  check("revision replaces the old version, history kept", M2.registerRecipe(rev, "classic_v1").ok && !M2.state.menu.some((m) => m.id === "classic_v1") && M2.state.menu.some((m) => m.id === "classic_v2") && M2.state.reports.length === before && M2.state.reports[0].products.classic_v1 > 0);
}

strategy("A 定番単品・スタッフ2人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); }, restock);
strategy("A' 定番単品・スタッフ1人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); s.setStaffCount(1); }, restock);
strategy("B 定番セット中心（初期メニュー）", () => {}, restock);
{ const keep = master.events.fairs; master.events.fairs = [];
  strategy("B' 定番セット中心・フェア無し", () => {}, restock);
  strategy("A 定番単品・スタッフ2人・フェア無し", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); }, restock);
  master.events.fairs = keep; }
strategy("C ダブル・かつめし中心", (s) => { s.addToMenu("double_cheese_v1"); s.addToMenu("katsumeshi_v1"); s.addToMenu("double_set_v1"); }, restock);
console.log(fail ? `\n${fail} FAILED` : "\nALL CHECKS PASS (strategy results are measurements, not pass/fail)");
process.exit(fail ? 1 : 0);
