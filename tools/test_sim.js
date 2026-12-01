// M2 simulation checks (store_operations_and_economy.md §7, data_and_persistence_contract.md §5,
// balance_and_playtest.md §3). Usage: node tools/test_sim.js [--days 30]
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const baseMaster = { ingredients: read("ingredients.json"), recipes: read("recipes_and_methods.json"), scoring: read("scoring_reference.json"), city: read("city_and_operations.json"), events: read("events.json") };
const Sim = require(path.join(root, "prototype", "sim.js"));
const kakogawa = read("kakogawa_local_foods.json");
const master = Sim.applyExtension(baseMaster, kakogawa); // the game runs with the Kakogawa pack enabled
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
  const figBase = Sim.createSim(baseMaster, { seed: 5 }).fairSchedule(1).find((x) => x.def.id === "fig_fair");
  check("fair needing extension items is pending without the pack, upcoming with it", figBase.status === "pending_master" && fig.status === "upcoming", figBase.status + " / " + fig.status);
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
  // mission types from the event mockups 14–19: purchase / revenue / sell_kinds, and the fair purchase discount
  const sb = JSON.parse(JSON.stringify(master)), sf = sb.events.fairs.find((f) => f.id === "strawberry_fair");
  sf.trigger.calendar = { month: 4, day: 1, days: 3 }; sf.effect.purchase_discount = 0.5; sf.effect.discount_ingredients = ["strawberry"];
  const T = Sim.createSim(sb, { seed: 5 }); T.runDay();
  const ta = T.state.events.active.find((a) => a.id === "strawberry_fair"), ing = T.engine.ingredient("strawberry");
  const pc = T.placePurchase("strawberry", 10);
  check("fair purchase discount applies to listed ingredients", ta && pc.ok && pc.cost === Math.round(ing.portion_cost_yen * 10 * 0.5), `cost=${pc.cost}`);
  const mp = (type) => T.missionProgress(ta, sf.missions.find((m) => m.type === type), false);
  check("purchase mission counts portions bought during the fair", mp("purchase").value === 10);
  check("revenue mission tracks fair revenue", mp("revenue").value === ta.revenue);
  check("sell_kinds counts distinct target items sold", mp("sell_kinds").value === Object.keys(ta.soldBy).filter((k) => ta.soldBy[k] > 0).length);
}

// M3: catchment allocation, rivals, second store (map_and_store_layout.md §2, §4)
{
  const M = Sim.createSim(master, { seed: 5 });
  const al = M.allocate("now"), sumBy = {};
  Object.keys(al).forEach((id) => Object.keys(al[id].from).forEach((d) => { sumBy[d] = (sumBy[d] || 0) + al[id].from[d]; }));
  check("allocation never exceeds a district's potential", master.city.districts.every((d) => (sumBy[d.id] || 0) <= d.base_daily_demand * 1.25 + 1e-9));
  check("all 10 districts are reachable", master.city.districts.every((d) => master.city.districts.every((e) => isFinite(M.ROUTE[d.id][e.id]))));
  const near = M.forecastSite("west_02").visitors, far = M.forecastSite("shikata_01").visitors;
  check("a nearer equal site forecasts more than a farther one", M.forecastSite("noguchi_01").visitors > far, `noguchi=${M.forecastSite("noguchi_01").visitors} shikata=${far} west_02=${near}`);
  check("cannot open before G3 (7 profitable days)", /黒字日/.test(M.canOpen("noguchi_01")) && !M.openStore("noguchi_01").ok);
  check("an occupied site is refused", /使用中/.test(M.canOpen("station_02")));
  // force G3 to test the opening itself
  for (let d = 1; d <= 7; d++) M.state.reports.push({ day: -d, profit: 1 });
  M.state.reputation = 70;
  const before = M.allocate("now").main.total, cash0 = M.state.cash, r = M.openStore("west_02");
  const stock0 = M.state.ledger.filter((e) => e.type === "branch_purchase").reduce((s, e) => s - e.cash, 0);
  check("second store opens and pays the opening cost and its first-day stock", r.ok && stock0 > 0 && M.state.cash === cash0 - 1050000 - stock0 && M.state.chain.branches.length === 1, JSON.stringify(r) + " cash=" + (cash0 - M.state.cash));
  const after = M.allocate("now").main.total;
  check("a second store nearby takes some of the main store's demand", after < before, `${before.toFixed(1)} → ${after.toFixed(1)}`);
  M.state.reports = M.state.reports.filter((x) => x.day > 0);
  M.runDay();
  const rep = M.state.reports[M.state.reports.length - 1];
  check("branch is settled at close and its money is in the day's profit", rep.branchRevenue > 0 && M.state.ledger.some((e) => e.type === "branch_wages" && e.day === 1), `branchRevenue=${rep.branchRevenue}`);
  check("market share is recorded", rep.share > 0 && rep.share < 1, `share=${rep.share}`);
  const M2 = Sim.createSim(master, { seed: 5 }); M2.load(M.save());
  check("chain state survives save/load", M2.state.chain.branches[0].site_id === "west_02" && M2.state.chain.rivals.length === M.state.chain.rivals.length);
  // rivals expand every 14 days, up to 8, and never add demand
  const X = Sim.createSim(master, { seed: 2 }), totalBefore = Object.values(X.allocate("now")).reduce((s, a) => s + a.total, 0);
  for (let d = 1; d <= 14; d++) { X.runDay(); X.nextDay(); }
  check("a rival opens on day 14", X.state.chain.rivals.length === 4 && X.state.events.notices.some((n) => n.type === "rival"), `rivals=${X.state.chain.rivals.length}`);
  X.state.weather = "晴れ"; X.state.day = 1;
  const totalAfter = Object.values(X.allocate("now")).reduce((s, a) => s + a.total, 0);
  check("served demand grows with a rival but stays under the total potential", totalAfter >= totalBefore - 1e-9 && totalAfter <= master.city.districts.reduce((s, d) => s + d.base_daily_demand, 0));
  const Y = Sim.createSim(master, { seed: 2 }); for (let d = 1; d <= 14; d++) { Y.runDay(); Y.nextDay(); }
  check("same seed → same rivals", JSON.stringify(Y.state.chain.rivals) === JSON.stringify(X.state.chain.rivals), Y.state.chain.rivals.map((r) => r.site_id).join(","));
}

// M4: research R1–R5 and goals G1–G4 (progression_and_events.md §1–2)
{
  const Q = Sim.createSim(master, { seed: 8 });
  const rice = master.ingredients.ingredients.filter((i) => i.unlock_id === "R1")[0];
  check("R1 ingredients start locked", !Q.isUnlocked(rice.id));
  check("research needs its goal first", /G1/.test(Q.startResearch("R1").reason || ""));
  const parts = [{ ingredient_id: "bun_plain_top", quantity: 1, method_id: "none" }];
  check("tasting a new composition gives 1 RP once", Q.recordTasting(parts) && !Q.recordTasting(parts) && Q.state.research.rp === 1);
  [2, 3, 4].forEach((n) => Q.recordTasting([{ ingredient_id: "bun_plain_top", quantity: n, method_id: "none" }]));
  check("tasting RP is capped at 3 a day", Q.state.research.rp === 3, `rp=${Q.state.research.rp}`);
  Q.state.research.goals.G1 = 1; Q.state.research.rp = 5;
  const cash0 = Q.state.cash, st = Q.startResearch("R1");
  check("starting pays money and RP up front", st.ok && Q.state.cash === cash0 - 30000 && Q.state.research.rp === 0);
  check("only one research at a time", !Q.startResearch("R1").ok);
  Q.runDay();
  check("the start day does not count", Q.state.research.active.progress === 0);
  Q.nextDay(); Q.runDay();
  check("progress counts after closing", Q.state.research.active.progress === 1);
  Q.nextDay(); Q.runDay();
  check("finished research is not unlocked until the next planning", Q.state.research.active.finished && !Q.isUnlocked(rice.id));
  Q.nextDay();
  check("R1 unlocks its ingredients at the next planning", Q.state.research.done.R1 === 4 && Q.isUnlocked(rice.id) && Q.state.events.notices.some((n) => n.type === "research"));
  check("daily RP = completed orders / 20", Q.state.research.rp === Q.state.reports.reduce((s, r) => s + Math.floor(r.completed / 20), 0), `rp=${Q.state.research.rp}`);
  const G = Sim.createSim(master, { seed: 8 }); G.state.reports.push({ day: 0, completed: 100, products: {} }); G.runDay();
  check("G1 is reached after 100 orders", G.state.research.goals.G1 === 1 && G.goalProgress("G1").done);
  const Ql = Sim.createSim(master, { seed: 1 }); Ql.load(Q.save());
  check("research survives save/load", Ql.state.research.done.R1 === 4 && Ql.isUnlocked(rice.id));
  const U = Sim.createSim(master, { seed: 1, unlockAll: true });
  check("test mode unlocks everything", U.isUnlocked(rice.id) && U.researchState("R2").state === "locked" && U.researchState("R1").state === "open");
}

// M4: ads (progression_and_events.md §3)
{
  const A = Sim.createSim(master, { seed: 9 }), B = Sim.createSim(master, { seed: 9 });
  check("ads need G1", /G1/.test(A.canAd("flyer") || ""));
  A.state.research.goals.G1 = 1;
  const cash0 = A.state.cash, r = A.contractAd("flyer");
  check("flyer is paid at contract and starts tomorrow", r.ok && r.startDay === 2 && A.state.cash === cash0 - 10000 && A.adBonus(A.district.id) === 0);
  check("the same ad cannot run twice", !A.contractAd("flyer").ok);
  check("wide campaign is locked until G5", /G5/.test(A.canAd("wide") || ""));
  A.contractAd("sns"); A.contractAd("regional", A.district.id);
  const w = A.district.segment_weights, tot = Object.values(w).reduce((x, y) => x + y, 0), young = (w.student + w.trend) / tot;
  check("different ads add up (flyer + regional + SNS × young share)", Math.abs(A.adBonus(A.district.id, 2) - (0.10 + 0.15 + 0.20 * young)) < 1e-9, `bonus=${A.adBonus(A.district.id, 2)}`);
  A.state.ads.push({ id: "wide", district: null, startDay: 2, contractDay: 1 });
  check("the total is capped at +30%", Math.abs(A.adBonus(A.district.id, 2) - 0.30) < 1e-9);
  A.state.ads.pop();
  check("flyer ends after 3 days", A.adBonus(A.district.id, 5) < A.adBonus(A.district.id, 4) || A.adBonus(A.district.id, 5) <= 0.15 + 1e-9);
  A.runDay(); A.nextDay(); B.runDay(); B.nextDay(); A.startDay(); B.startDay();
  check("an ad raises tomorrow's visitors", A.state.dayStats.visitors > B.state.dayStats.visitors, `${A.state.dayStats.visitors} vs ${B.state.dayStats.visitors}`);
  const Al = Sim.createSim(master, { seed: 1 }); Al.load(A.save());
  check("ads survive save/load", Al.state.ads.length === 3);
}

// unpaid debt and bankruptcy (store_operations_and_economy.md §: 現金マイナス禁止・未払い3日で営業停止・7日でゲームオーバー)
{
  const D = Sim.createSim(master, { seed: 10 });
  D.state.cash = 1000;
  D.runDay();
  check("cash never goes below zero; the rest is debt", D.state.cash >= 0 && D.state.debt > 0, `cash=${D.state.cash} debt=${D.state.debt}`);
  const rep = D.state.reports[0];
  check("the day's profit still counts the full wages and rent", rep.wages === 2 * 1100 * 12 && rep.profit < 0);
  D.nextDay(); D.runDay(); D.nextDay(); D.runDay();
  check("3 unpaid days → warning and suspension", D.state.unpaidDays === 3 && D.suspended() && D.state.events.notices.some((n) => n.id === "suspended"));
  D.nextDay(); D.startDay();
  check("a suspended store gets no customers", D.state.dayStats.visitors === 0);
  D.runDay(); for (let i = 0; i < 3; i++) { D.nextDay(); D.runDay(); }
  check("7 unpaid days → game over, the next day cannot start", !!D.state.gameOver && (D.nextDay(), !D.startDay()));
  const P = Sim.createSim(master, { seed: 10 }); P.state.cash = 1000; P.runDay();
  const debt0 = P.state.debt; P.state.cash += 500000; P.nextDay();
  check("debt is paid first at the next planning", P.state.debt === 0 && debt0 > 0 && P.state.ledger.some((e) => e.type === "debt_payment" && e.day === 2 && e.cash === -debt0));
}

// incidents: viral / unexpected hit / tv / ingredient price / store milestones (progression_and_events.md §4)
{
  const I = Sim.createSim(master, { seed: 11 });
  I.state.reputation = 85; I.state.reports.push({ day: 0, completed: 1000, products: {}, profit: 0 });
  I.runDay();
  check("tv fires at reputation 80 and 1000 orders, then boosts the next 3 days", I.state.events.notices.some((n) => n.id === "tv") && I.boostMult(2) > 1 && I.boostMult(5) === 1, `boost=${I.boostMult(2)}`);
  for (let d = 0; d < 7; d++) { I.nextDay(); I.runDay(); }
  check("tv respects its 30-day cooldown", I.state.events.log.filter((e) => e.id === "tv").length === 1);
  const H = Sim.createSim(master, { seed: 11 });
  H.state.reports.push({ day: 0, completed: 0, products: {}, profit: 0 }); // keep first_profit etc. from crowding out
  const o = H.openStore ? null : null; void o;
  // force an ingredient price rise
  const pd = master.events.incidents.find((x) => x.id === "ingredient_price"), keep = pd.trigger.chance; pd.trigger.chance = 1;
  pd.trigger.chance = 0; H.runDay(); H.nextDay(); pd.trigger.chance = 1; H.runDay(); pd.trigger.chance = keep; // day 1 is crowded by first_open / first_profit
  const pu = H.state.events.priceUp;
  check("ingredient price rise is announced a day ahead", pu && pu.from === 4 && pu.to === 8 && H.priceRise(pu.ingredient_id, 3) === 0 && H.priceRise(pu.ingredient_id, 4) === 0.1, JSON.stringify(pu));
  const M5 = Sim.createSim(master, { seed: 12 });
  for (let d = 1; d <= 7; d++) M5.state.reports.push({ day: -d, profit: 1, completed: 0, products: {} });
  M5.state.reputation = 70; M5.openStore("noguchi_01"); M5.state.reports = M5.state.reports.filter((x) => x.day > 0);
  M5.runDay();
  check("2-store milestone fires once", M5.state.events.log.filter((e) => e.id === "store_milestone_2").length === 1);
  check("viral boost and the no-incident path keep determinism", (() => { const a = Sim.createSim(master, { seed: 13 }), b = Sim.createSim(master, { seed: 13 }); for (let d = 0; d < 5; d++) { a.runDay(); a.nextDay(); b.runDay(); b.nextDay(); } return JSON.stringify(a.save().payload) === JSON.stringify(b.save().payload); })());
}

// goals G5 / G6, rival pricing, branch staff (spec gaps filled: see README)
{
  const G = Sim.createSim(master, { seed: 14 });
  check("G5 / G6 are listed and start unmet", G.GOALS.length === 6 && !G.goalProgress("G5").done && !G.goalProgress("G6").done);
  check("wide campaign stays locked until G5", /G5/.test(G.canAd("wide") || ""));
  G.state.research.goals.G1 = 1; G.state.research.goals.G5 = 3;
  check("G5 unlocks the wide campaign", G.canAd("wide") === null);
  // rival price: a slow rival cuts its price after 14 days
  const R = Sim.createSim(master, { seed: 15 });
  for (let d = 1; d <= 14; d++) { R.runDay(); R.nextDay(); }
  const moved = R.state.chain.rivals.filter((r) => r.priceIndex && r.priceIndex !== 1);
  check("rivals review prices every 14 days (busy → dearer, slow → cheaper; appeal follows)", moved.length > 0 && moved.every((r) => R.rivalAppeal(r) === r.appeal + Math.round((1 - r.priceIndex) * 40)) && R.state.events.notices.some((n) => n.type === "rival" && /値/.test(n.message_ja)), R.state.chain.rivals.map((r) => r.id + ":" + (r.priceIndex || 1)).join(" "));
  const B = Sim.createSim(master, { seed: 16 });
  for (let d = 1; d <= 7; d++) B.state.reports.push({ day: -d, profit: 1, completed: 0, products: {} });
  B.state.reputation = 70; B.openStore("station_01"); B.state.reports = B.state.reports.filter((x) => x.day > 0);
  check("branch staff can be set to 1–4 before opening", B.setBranchStaff("store_2", 1).ok && B.state.chain.branches[0].staff === 1);
  B.runDay();
  const st = B.state.chain.today.stores.find((x) => x.id === "store_2");
  check("one person caps a branch at 75 orders a day", st.completed <= 75 && B.state.ledger.filter((e) => e.type === "branch_wages" && e.day === 1).reduce((s, e) => s - e.profit, 0) === 13200, `completed=${st.completed}`);
}

// per-branch menu and stock (2026-12-01): each own store sells its own menu from its own ingredient stock
{
  const mk = (seed) => {
    const B = Sim.createSim(master, { seed }); B.state.cash = 100000000; B.buyEquipment("blender"); B.addToMenu("shake_v1"); B.addToMenu("double_cheese_v1");
    for (let d = 1; d <= 7; d++) B.state.reports.push({ day: -d, profit: 1 }); B.state.reputation = 70;
    B.openStore("west_02"); B.state.reports = B.state.reports.filter((x) => x.day > 0); return B;
  };
  const B = mk(21), menu = B.branchMenu("store_2");
  check("a branch starts with the main menu minus items its equipment cannot make", menu.length === B.state.menu.length - 1 && menu.indexOf("shake_v1") < 0 && menu.indexOf("double_cheese_v1") >= 0, menu.length + " items");
  check("items needing equipment the branch lacks are refused", !B.setBranchMenu("store_2", "shake_v1", true).ok && /blender/.test(B.branchCanSell("shake_v1")));
  check("a branch can drop and re-add an item while planning", B.setBranchMenu("store_2", "double_cheese_v1", false).ok && B.branchMenu("store_2").indexOf("double_cheese_v1") < 0 && B.setBranchMenu("store_2", "double_cheese_v1", true).ok);
  const ing = master.ingredients.ingredients.find((x) => !x.unlock_id).id;
  const cash1 = B.state.cash, ord = B.orderBranch("store_2", ing, 2);
  check("manual branch order pays now and arrives tomorrow", ord.ok && B.state.cash === cash1 - ord.cost && B.branchIncoming("store_2", ing) > 0, JSON.stringify(ord));
  B.runDay();
  const st = B.state.chain.today.stores.find((x) => x.id === "store_2"), b = B.branchById("store_2");
  const sold = Object.values(b.last.sold).reduce((s, n) => s + n, 0);
  check("a branch sells only what its stock allows (rest is a stockout)", st.completed === sold && st.completed + st.stockout === b.last.orders && st.completed > 0, `orders=${b.last.orders} done=${st.completed} out=${st.stockout}`);
  const day = (t) => B.state.ledger.filter((e) => e.ref === "store_2" && e.day === 1 && e.type === t);
  const rev = day("branch_sales").reduce((s, e) => s + e.cash, 0), want = Object.keys(b.last.sold).reduce((s, id) => s + b.last.sold[id] * B.state.menu.find((m) => m.id === id).price, 0);
  check("branch revenue is units × the chain-wide menu price", rev === Math.round(want), `${rev} vs ${want}`);
  check("branch COGS is booked when stock is used (profit only)", day("branch_cogs").every((e) => e.cash === 0 && e.profit < 0) && day("branch_cogs").length === 1);
  check("auto restock orders tomorrow's stock after closing", b.purchases.length > 0 && b.purchases.every((q) => q.arrive_day === 2));
  // ledger reconciles: every branch yen is in the ledger and the report's branch profit is the sum of its profit lines
  const rp = B.state.reports[B.state.reports.length - 1], bp = B.state.ledger.filter((e) => e.ref === "store_2" && e.day === 1 && e.type !== "store_open").reduce((s, e) => s + e.profit, 0);
  check("report branch profit equals the branch's ledger profit", rp.branchProfit === bp, `${rp.branchProfit} vs ${bp}`);
  // without restocking, stock runs out and sales stop
  const N = mk(21); N.setBranchAuto("store_2", false);
  let last = null; for (let d = 1; d <= 3; d++) { N.runDay(); last = N.state.chain.today.stores.find((x) => x.id === "store_2"); N.nextDay(); }
  check("with auto restock off the branch runs out", last.completed === 0 && last.stockout > 0, JSON.stringify(last));
  // expired stock is booked as waste
  const W = mk(22); W.setBranchAuto("store_2", false); const w = W.branchById("store_2");
  w.purchases.forEach((q) => { q.qty *= 20; });
  let waste = 0; for (let d = 1; d <= 12; d++) { W.runDay(); W.nextDay(); }
  waste = W.state.ledger.filter((e) => e.type === "branch_waste").reduce((s, e) => s - e.profit, 0);
  check("stock that expires at a branch is booked as waste", waste > 0, "waste=" + waste);
  // determinism and save/load
  const D1 = mk(23), D2 = mk(23); for (let d = 1; d <= 4; d++) { D1.runDay(); D1.nextDay(); D2.runDay(); D2.nextDay(); }
  check("same seed → same branch stock and sales", JSON.stringify(D1.branchById("store_2")) === JSON.stringify(D2.branchById("store_2")));
  const L = Sim.createSim(master, { seed: 1 }); L.load(D1.save());
  check("branch menu and stock survive save/load", JSON.stringify(L.branchById("store_2")) === JSON.stringify(D1.branchById("store_2")));
  L.runDay(); D1.runDay();
  check("a loaded game settles the branch the same way", L.state.chain.today.stores.find((x) => x.id === "store_2").completed === D1.state.chain.today.stores.find((x) => x.id === "store_2").completed);
  // an older save (branches without menu/stock) gets a menu and one day of stock for free
  const old = D2.save(); const ob = old.payload.chain.branches[0]; ["menu", "lots", "purchases", "auto", "lotSeq", "last"].forEach((k) => delete ob[k]);
  old.checksum = Sim.sha256(Sim.canonical(old.payload)); const O = Sim.createSim(master, { seed: 1 }), oc = old.payload.cash; O.load(old);
  const ob2 = O.branchById("store_2");
  check("older saves give branches a menu and free opening stock", ob2.menu.length > 0 && ob2.purchases.length > 0 && O.state.cash === oc && ob2.auto === true);
  // revising an item carries the new version to branches; sets the main store stops leave branch menus too
  const V = mk(24), nv = Object.assign(JSON.parse(JSON.stringify(V.getRecipe("classic_v1"))), { id: "classic_v9", name_ja: "改版バーガー" });
  V.registerRecipe(nv, "classic_v1"); const vm = V.branchMenu("store_2");
  check("a revised item is replaced on branch menus by its new version", vm.indexOf("classic_v9") >= 0 && vm.indexOf("classic_v1") < 0 && vm.indexOf("classic_set_v1") < 0, vm.join(","));
  // closing a branch writes off the stock it still holds (no restock on its last day)
  const Z = mk(25); Z.runDay(); Z.nextDay(); Z.closeStore("store_2"); Z.runDay();
  const zb = Z.branchById("store_2"), pend = zb.purchases.length; Z.nextDay(); Z.runDay();
  check("a closing branch does not restock on its last day and its leftover stock is written off", pend === 0 && zb.lots.length === 0 && Z.state.ledger.some((e) => e.type === "branch_waste" && e.ref === "store_2" && e.day === 3), "pending=" + pend);
  // not enough cash for auto restock → a notice, not a silent stockout
  const Q2 = Sim.createSim(master, { seed: 26 }); for (let d = 1; d <= 7; d++) Q2.state.reports.push({ day: -d, profit: 1 }); Q2.state.reputation = 70; Q2.state.cash = 1050000;
  const q2 = Q2.openStore("west_02");
  check("opening with no cash left for stock leaves a notice (orders short of cash are never silent)", q2.ok && Q2.state.cash === 0 && Q2.state.events.notices.some((n) => n.type === "branch" && /資金不足/.test(n.message_ja)));
}

// M3: difficulty (new game only) and closing a store
{
  const E = Sim.createSim(master, { seed: 4, difficulty: "easy" }), N = Sim.createSim(master, { seed: 4 }), H = Sim.createSim(master, { seed: 4, difficulty: "hard" });
  check("difficulty sets starting cash", E.state.cash === 4500000 && N.state.cash === 3000000 && H.state.cash === 2000000);
  E.startDay(); N.startDay(); H.startDay();
  check("difficulty scales arrivals (easy > normal > hard)", E.state.dayStats.visitors > N.state.dayStats.visitors && N.state.dayStats.visitors > H.state.dayStats.visitors, `${E.state.dayStats.visitors}/${N.state.dayStats.visitors}/${H.state.dayStats.visitors}`);
  const Hl = Sim.createSim(master, { seed: 1 }); Hl.load(H.save());
  check("difficulty survives save/load", Hl.state.difficulty === "hard");
  const K = Sim.createSim(master, { seed: 6 });
  for (let d = 1; d <= 7; d++) K.state.reports.push({ day: -d, profit: 1 });
  K.state.reputation = 70; K.openStore("noguchi_01"); K.state.reports = K.state.reports.filter((x) => x.day > 0);
  K.runDay();
  const c = K.closeStore("store_2");
  check("closing takes effect from the next day", c.ok && c.from === 2 && K.takenSites().noguchi_01 === "player");
  K.nextDay(); K.runDay();
  check("a closed store no longer trades and frees its site", K.state.reports[1].branchRevenue === 0 && !K.takenSites().noguchi_01 && K.liveBranches().length === 0);
}

// weekly shifts (UI10): staff work only inside their shift, wages follow shift hours, today's shift locks at opening
{
  const W = Sim.createSim(master, { seed: 3 }), wd = W.calendar(1).weekday;
  check("default shift is the full day", W.shiftHours(W.state.staff[0]) === (W.store.close_sec - W.store.open_sec) / 3600);
  W.setShift(0, wd, "早"); W.setShift(1, wd, "遅");
  const r = W.runDay(), wages = W.state.ledger.filter((e) => e.type === "wages" && e.day === 1).reduce((s, e) => s - e.cash, 0);
  check("wages follow shift hours", wages === W.state.staff[0].wage * 6 * 2, `wages=${wages}`);
  check("today's shift is locked after opening", !W.setShift(0, wd, "休"));
  const Z = Sim.createSim(master, { seed: 3 }); Z.setShift(0, wd, "休"); Z.setShift(1, wd, "休");
  const rz = Z.runDay();
  check("nobody on shift → no orders completed", rz.completed === 0 && !Z.state.ledger.some((e) => e.type === "wages" && e.day === 1), `completed=${rz.completed}`);
  const Lw = Sim.createSim(master, { seed: 1 }); Lw.load(W.save());
  check("shifts survive save/load", Lw.state.staff[0].shifts[wd] === "早" && Lw.state.staff[1].shifts[wd] === "遅");
  void r;
}

// store layout (UI11, map_and_store_layout.md §3): free placement on the 12×8 grid, validated in the sim
{
  const Q = Sim.createSim(master, { seed: 3 }); Q.state.cash = 100000000;
  check("opening layout is valid", Q.layoutProblem(Q.layoutItems()) === null);
  const g0 = Q.state.equipment.grill || 0; let n = 0;
  while (Q.buyEquipment("grill")) n++;
  check("purchases auto-place until the kitchen is full", n >= 4 && Q.state.equipment.grill === g0 + n && Q.layoutProblem(Q.layoutItems()) === null, n + " grills");
  check("no room → refused with a reason", /置き場所/.test(Q.canBuyEquipment("grill")));
  const it = (id) => Q.layoutItems().find((x) => x.id === id);
  const reg = it("register"), fr = it("fridge");
  check("register cannot move", /固定/.test(Q.canPlace(reg.uid, 3, 4, 0)));
  check("kitchen units stay off the aisle and dining area", /厨房/.test(Q.canPlace(fr.uid, 0, 3, 0)) && /厨房/.test(Q.canPlace(fr.uid, 0, 5, 0)));
  check("overlap refused", /重なって/.test(Q.canPlace(fr.uid, 0, 0, 0)));
  check("entrance cannot be blocked", /入口|席/.test(Q.canPlace(it("seats").uid, 0, 4, 0)));
  const back = Q.sellEquipment(it("toaster").uid), cash0 = Q.state.cash;
  check("selling frees the tile and refunds half", back === 40000 && !Q.layoutItems().some((x) => x.id === "toaster") && Q.state.equipment.toaster === 0 && cash0 > 0);
  const F = Sim.createSim(master, { seed: 3 }), fs2 = F.layoutItems().find((x) => x.id === "seats"), gr = F.layoutItems().find((x) => x.id === "grill");
  const m1 = F.moveEquipment(fs2.uid, 2, 6, 0), m2 = F.moveEquipment(gr.uid, 9, 1, 1);
  check("moving a seat set and turning a grill", m1.ok && m2.ok && fs2.x === 2 && gr.rot === 1 && F.layoutProblem(F.layoutItems()) === null, JSON.stringify([m1, m2]));
  Q.startDay();
  check("moves only while planning", !Q.moveEquipment(fr.uid, fr.x, fr.y, 0).ok && /計画中/.test(Q.canBuyEquipment("grill")));
  const L = Sim.createSim(master, { seed: 1 }); const P0 = Sim.createSim(master, { seed: 3 }); P0.state.cash = 10000000; P0.buyEquipment("blender"); const s0 = P0.save("1");
  L.load(s0);
  check("layout survives save/load", JSON.stringify(L.layoutItems()) === JSON.stringify(P0.layoutItems()));
  // schema 1 → 2 migration: an old fixed-layout save with two slot purchases and R4 gets the opening layout plus the two units
  const old = JSON.parse(JSON.stringify(s0)); delete old.payload.layout; delete old.payload.layoutSeq; old.payload.equipAdded = 2; old.payload.equipment.grill += 2; old.payload.research.done.R4 = 1; old.payload.equipment.fryer += 1; old.payload.equipment.grill += 1; old.schema_version = 1;
  old.checksum = Sim.sha256(Sim.canonical(old.payload));
  const M1 = Sim.createSim(master, { seed: 1 }); M1.load(old);
  const lay = M1.layoutItems(), cnt = (id) => lay.filter((x) => x.id === id).length;
  check("schema 1 save migrates to a valid layout", M1.layoutProblem(lay) === null && cnt("grill") === 3 && cnt("fryer") === 1 && cnt("blender") === 1 && M1.state.equipAdded === undefined, cnt("grill") + " grills");
  const P = Sim.createSim(master, { seed: 3 }); P.state.cash = 0;
  check("equipment needs cash", /資金/.test(P.canBuyEquipment("grill")) && !P.buyEquipment("grill"));
  // store expansion (spec gap: 満杯時は拡張): widen in place, layout stays valid, more room, higher rent
  const X = Sim.createSim(master, { seed: 3 }); X.state.cash = 100000000;
  while (X.buyEquipment("grill")) {}
  const full = /置き場所/.test(X.canBuyEquipment("grill")), e1 = X.nextExpansion(), cash1 = X.state.cash, r1 = X.expandStore();
  check("expansion widens the store and keeps the layout valid", full && r1.ok && X.layoutW() === e1.w && X.layoutProblem(X.layoutItems()) === null && X.state.cash === cash1 - e1.cost_yen, JSON.stringify(r1));
  check("a unit refused for room fits after expanding", X.canBuyEquipment("grill") === null && !!X.buyEquipment("grill"));
  X.expandStore();
  check("no expansion past the last step", /これ以上/.test(X.canExpand()) && !X.expandStore().ok && X.layoutW() === master.city.store_layout.expansions.slice(-1)[0].w);
  const rentAdd = master.city.store_layout.expansions.reduce((s, e) => s + e.rent_add_yen_month, 0);
  X.runDay();
  const rentDay = X.state.ledger.filter((e) => e.type === "rent" && e.day === 1).reduce((s, e) => s - e.profit, 0);
  check("expansion raises the daily rent by the stated monthly amount", rentDay === Math.round((master.city.sites.find((s) => s.id === master.city.initial_store.site_id).rent_yen_month + rentAdd) / master.city.economy.rent_days), "rent/day=" + rentDay);
  check("expansion only while planning", /計画中/.test(X.canExpand()) || /これ以上/.test(X.canExpand()));
  const Y = Sim.createSim(master, { seed: 3 }); Y.state.cash = 0;
  check("expansion needs cash", /資金/.test(Y.canExpand()) && !Y.expandStore().ok);
  const Y2 = Sim.createSim(master, { seed: 3 }); Y2.state.cash = 100000000; Y2.expandStore(); const sv = Y2.save("1"), L2 = Sim.createSim(master, { seed: 1 }); L2.load(sv);
  check("store width survives save/load (older saves load as 12)", L2.layoutW() === Y2.layoutW() && Y2.layoutW() > 12 && Sim.createSim(master, { seed: 1 }).layoutW() === 12);
}

// save compatibility, shop name, tutorial flag (data_and_persistence_contract.md §3, SAVE-01)
{
  const A = Sim.createSim(master, { seed: 4, shopName: "テスト堂", tutorial: true });
  check("shop name and tutorial step start as chosen", A.state.shopName === "テスト堂" && A.state.tutorial && A.state.tutorial.step === 0);
  A.setTutorial(3); A.runDay();
  const B = Sim.createSim(master, { seed: 1 }); B.load(A.save());
  check("shop name and tutorial step survive save/load", B.state.shopName === "テスト堂" && B.state.tutorial.step === 3);
  check("skipping the tutorial keeps the same start (menu, cash, staff)", (() => { const T = Sim.createSim(master, { seed: 7, tutorial: true }), N = Sim.createSim(master, { seed: 7 }); T.setTutorial(null); return Sim.canonical(T.save().payload) === Sim.canonical(N.save().payload); })());
  const doc = A.save();
  const other = { ...doc, master_version: "older-master" };
  check("save from another master_version loads when every ID still exists", (() => { try { Sim.createSim(master, { seed: 1 }).load(other); return true; } catch (e) { return false; } })());
  const badPayload = JSON.parse(JSON.stringify(doc.payload)); badPayload.lots.push({ id: "lot_x", ingredient_id: "dragon_fruit_x", qty: 1, reserved: 0, expiry_day: 99 });
  const bad = { ...doc, master_version: "older-master", payload: badPayload, checksum: Sim.sha256(Sim.canonical(badPayload)) };
  check("save with IDs missing from the master is refused with the IDs", (() => { try { Sim.createSim(master, { seed: 1 }).load(bad); return false; } catch (e) { return /dragon_fruit_x/.test(e.message); } })());
  check("newer schema_version is refused", (() => { try { Sim.createSim(master, { seed: 1 }).load({ ...doc, schema_version: doc.schema_version + 1 }); return false; } catch (e) { return /newer/.test(e.message); } })());
  check("older schema_version without a migration is refused", (() => { try { Sim.createSim(master, { seed: 1 }).load({ ...doc, schema_version: 0 }); return false; } catch (e) { return /migration/.test(e.message); } })());
}

// Kakogawa extension pack (kakogawa_local_foods.md §4–6)
{
  check("extension adds its " + kakogawa.ingredients.length + " ingredients, " + kakogawa.recipes.length + " recipes and " + (kakogawa.sets || []).length + " set(s)",
    master.ingredients.ingredients.length === 58 + kakogawa.ingredients.length && master.recipes.recipes.length === 24 + kakogawa.recipes.length && master.recipes.sets.length === baseMaster.recipes.sets.length + (kakogawa.sets || []).length);
  check("pack set components resolve and its cost matches expected_cost_yen", (kakogawa.sets || []).every((st) => {
    const E = Sim.createSim(master, { seed: 1 }).engine, rs = master.recipes.recipes;
    return st.components.reduce((t, c) => t + E.cost(rs.find((r) => r.id === c.recipe_version_id)) * c.count, 0) + st.packaging_cost_delta_yen === st.expected_cost_yen;
  }));
  check("base master files are not changed by the pack", baseMaster.ingredients.ingredients.length === 58 && baseMaster.recipes.recipes.length === 24);
  const dup = JSON.parse(JSON.stringify(kakogawa)); dup.ingredients.push({ ...dup.ingredients[0], id: "beef_patty" });
  const badRef = JSON.parse(JSON.stringify(kakogawa)); badRef.recipes[0].parts[0].ingredient_id = "no_such_item"; badRef.ingredients[1].supplier_id = "nobody"; badRef.ingredients[2].unlock_id = "R9";
  check("duplicate ingredient ID rejects the pack", (() => { try { Sim.applyExtension(baseMaster, dup); return false; } catch (e) { return /duplicate ingredient beef_patty/.test(e.message); } })());
  const errs = Sim.validateExtension(baseMaster, badRef);
  check("unknown ingredient / supplier / research are reported", errs.some((e) => /no_such_item/.test(e)) && errs.some((e) => /nobody/.test(e)) && errs.some((e) => /R9/.test(e)), errs.join(" | "));
  const packed = Sim.applyExtensionPacks({ ...baseMaster, extension_packs: [dup] });
  check("an invalid pack is skipped (base master, error kept)", packed.ingredients.ingredients.length === 58 && packed.extension_errors.length === 1);
  const X = Sim.createSim(master, { seed: 2 });
  check("reference recipe costs match expected_cost_yen", kakogawa.recipes.every((r) => X.engine.cost(r) === r.expected_cost_yen));
  check("katsumeshi sauce is available from day 1, others are locked (R1/R2/R5)", X.isUnlocked("local_katsumeshi_demi") && !X.isUnlocked("local_egg") && !X.isUnlocked("local_chestnut") && !X.isUnlocked("local_wagyu_patty"));
  X.state.research.done.R1 = 1;
  check("R1 unlocks regional produce, not the chestnut or regional meat", X.isUnlocked("local_egg") && X.isUnlocked("shikata_rice_top") && !X.isUnlocked("local_chestnut") && !X.isUnlocked("shikata_beef_cutlet"));
  X.state.research.done.R2 = 1; X.state.research.done.R5 = 1;
  check("R2 unlocks the chestnut, R5 the regional meat", X.isUnlocked("local_chestnut") && X.isUnlocked("local_wagyu_patty") && X.isUnlocked("local_miso_beef"));
  X.state.cash = 1e7;
  const spring = X.placePurchase("shikata_fig", 5), berry = X.placePurchase("local_strawberry", 5), jam = X.placePurchase("shikata_fig_jam", 5);
  check("figs cannot be bought in spring; strawberries and jam can", !spring.ok && spring.reason === "season" && berry.ok && jam.ok, JSON.stringify(spring));
  X.state.day = 31;
  check("figs can be bought in summer; strawberries cannot", X.placePurchase("shikata_fig", 5).ok && X.placePurchase("local_strawberry", 5).reason === "season");
  // every fair's ingredients (items, purchase missions, discounts) can be bought on each of its days (フェア特別入荷)
  const blocked = [];
  for (const f of X.fairSchedule(1)) {
    const ids = new Set(); f.def.items.forEach((id) => X.components(id).forEach((r) => X.getRecipe(r).parts.forEach((p) => ids.add(p.ingredient_id))));
    f.def.missions.forEach((mm) => mm.ingredient_id && ids.add(mm.ingredient_id)); (f.def.effect.discount_ingredients || []).forEach((i) => ids.add(i));
    for (const i of ids) for (let d = f.start - 1; d <= f.end; d++) if (!X.inSeason(i, d)) blocked.push(f.def.id + ":" + i + "@" + d);
  }
  check("every fair's ingredients can be bought during the fair", blocked.length === 0, blocked.slice(0, 5).join(" "));
  check("outside fairs the season still applies (figs in winter)", !X.inSeason("shikata_fig", 95) && X.fairSpecial("shikata_fig", 105) && X.fairSpecial("shikata_fig", 105).id === "strawberry_fair");
  check("seasons and suppliers are labelled", X.seasonLabel("local_chestnut") === "秋" && X.supplierOf("local_nori").district_id === "onoe" && X.supplierOf("beef_patty") === null);
  check("local tag: base katsumeshi rule and full regional portion", X.isLocalItem("katsumeshi_v1") && X.isLocalItem("local_egg_burger_v1") && !X.isLocalItem("classic_v1"));
  const pinch = X.engine.evaluate({ category: "burger", style: "savory_burger", parts: [{ ingredient_id: "bun_plain_bottom", quantity: 1, method_id: "toast" }, { ingredient_id: "beef_patty", quantity: 1, method_id: "griddle" }, { ingredient_id: "local_nori", quantity: 1, method_id: "ready" }, { ingredient_id: "bun_plain_top", quantity: 1, method_id: "toast" }] });
  const half = X.engine.evaluate({ category: "burger", style: "savory_burger", parts: [{ ingredient_id: "local_durum_bottom", quantity: 1, method_id: "toast" }, { ingredient_id: "beef_patty", quantity: 1, method_id: "griddle" }, { ingredient_id: "bun_plain_top", quantity: 1, method_id: "toast" }] });
  check("a pinch of a regional item or one regional bun half is not local", pinch.tags.indexOf("local") < 0 && half.tags.indexOf("local") < 0, pinch.tags + " / " + half.tags);
  check("regional wagyu / Shikata cutlet are luxury, Shikata rice buns unusual", X.engine.evaluate(X.getRecipe("local_shikata_katsu_v1")).tags.join() === "unusual_bun,luxury,local");
  const Y = Sim.createSim(master, { seed: 2 });
  check("residents get +5 for a local product, drivers none, classic none", Y.localBonus("katsumeshi_v1", "family") === 5 && Y.localBonus("katsumeshi_v1", "driver") === 0 && Y.localBonus("classic_v1", "family") === 0);
  Y.state.events.active.push({ id: "katsumeshi_fes", key: "x", start: 1, end: 3, sold: 0, soldBy: {}, revenue: 0, visitors: 0, byDay: [], missions: {}, bought: {}, boughtTimes: {} });
  check("a regional fair adds +5 more (cap +10)", Y.localBonus("katsumeshi_v1", "family") === 10 && Y.localBonus("katsumeshi_v1", "driver") === 5);
  const Z = Sim.createSim(master, { seed: 3 }), fig = Z.fairSchedule(1).find((x) => x.def.id === "fig_fair");
  Z.state.day = fig.start; Z.state.events.active.push({ id: "fig_fair", key: "fig_fair:1", start: fig.start, end: fig.start + 9, sold: 0, soldBy: {}, revenue: 0, visitors: 0, byDay: [], missions: {}, bought: {}, boughtTimes: {} });
  const act = Z.state.events.active[0], m4 = fig.def.missions.find((m) => m.type === "research");
  check("fig fair research mission starts open", !Z.missionProgress(act, m4).done);
  Z.recordTasting([{ ingredient_id: "bun_brioche_bottom", quantity: 1, method_id: "toast" }, { ingredient_id: "shikata_fig_jam", quantity: 15, method_id: "ready" }, { ingredient_id: "bun_brioche_top", quantity: 1, method_id: "toast" }]);
  check("tasting a fig-sauce burger during the fair completes it", Z.missionProgress(act, m4).done);
  // EVT07 たまご&トマト: research names its ingredients (egg is not a sauce), satisfaction is judged at the end, RP reward
  const E7 = Sim.createSim(master, { seed: 6 }), egg = E7.fairSchedule(1).find((x) => x.def.id === "egg_tomato_fair");
  check("EVT07/EVT08 fairs are on the calendar in free months", egg && egg.def.trigger.calendar.month === 5 && E7.fairSchedule(1).some((x) => x.def.id === "meat_offal_fes" && x.def.trigger.calendar.month === 12));
  E7.state.day = egg.start; E7.state.events.active.push({ id: "egg_tomato_fair", key: "e", start: egg.start, end: egg.end, sold: 0, soldBy: {}, revenue: 0, visitors: 0, byDay: [], missions: {}, bought: {}, boughtTimes: {} });
  const a7 = E7.state.events.active[0], [r7, , s7] = egg.def.missions;
  E7.recordTasting([{ ingredient_id: "bun_plain_bottom", quantity: 1, method_id: "toast" }, { ingredient_id: "local_egg", quantity: 1, method_id: "griddle" }, { ingredient_id: "bun_plain_top", quantity: 1, method_id: "toast" }]);
  check("tasting an egg burger during the egg fair completes its research mission", E7.missionProgress(a7, r7).done);
  a7.satSum = 920; a7.satN = 10;
  check("satisfaction mission waits for the fair's end, then passes at avg >= 90", !E7.missionProgress(a7, s7, false).done && E7.missionProgress(a7, s7, true).done && E7.missionProgress(a7, s7, true).value === 92);
  a7.satSum = 850; check("avg 85 fails the 90% satisfaction mission", !E7.missionProgress(a7, s7, true).done);
  // RP reward: the fair starts from the schedule, the egg burger is tasted that morning, the day's close grants m1 (+5 RP)
  const E8 = Sim.createSim(master, { seed: 6 }); E8.state.day = egg.start; E8.state.research.done.R1 = E8.state.day;
  const rpBefore = E8.state.research.rp; E8.startDay();
  E8.recordTasting([{ ingredient_id: "bun_plain_bottom", quantity: 1, method_id: "toast" }, { ingredient_id: "local_egg", quantity: 1, method_id: "griddle" }, { ingredient_id: "local_oval_tomato", quantity: 25, method_id: "raw" }, { ingredient_id: "bun_plain_top", quantity: 1, method_id: "toast" }]);
  while (E8.state.phase !== "REPORT" && E8.state.phase !== "PLANNING") E8.step(); // run the day to its close
  const a8 = E8.state.events.active.find((x) => x.id === "egg_tomato_fair");
  check("RP reward (+5) is paid when the egg fair's research mission is granted", a8 && a8.missions.m1 && E8.state.research.rp >= rpBefore + 5 + 1, a8 && JSON.stringify(a8.missions) + " rp " + rpBefore + "→" + E8.state.research.rp);
  // recipe rewards drawn on the mockups: a sauce name unlocks that sauce (24 かつめしソース), a burger unlocks its locked parts (23 祭りバーガー)
  const rewardRun = (fid, soldBy) => {
    const R = Sim.createSim(master, { seed: 6 }), f = R.fairSchedule(1).find((x) => x.def.id === fid); R.state.day = f.start; R.startDay();
    const a = R.state.events.active.find((x) => x.id === fid); Object.assign(a.soldBy, soldBy); a.sold += Object.values(soldBy).reduce((t, n) => t + n, 0);
    while (R.state.phase !== "REPORT" && R.state.phase !== "PLANNING") R.step();
    return R;
  };
  const RK = rewardRun("katsumeshi_fes", { katsumeshi_v1: 50 });
  check("かつめし祭り m2 reward 「かつめしソース」 makes the sauce buyable before research R3", RK.isUnlocked("local_katsumeshi_sauce") && !RK.state.research.done.R3);
  const RF = rewardRun("river_festival", { local_yatai_corn_v1: 20 });
  check("河川敷まつり m1 reward 「祭りバーガー」 makes its wagyu patty buyable before research R5", RF.isUnlocked("local_wagyu_patty") && !RF.state.research.done.R5);
  // a save made with the base master (no pack) still loads with the pack enabled
  const B0 = Sim.createSim(baseMaster, { seed: 4 }); B0.runDay();
  check("a base-master save loads with the pack enabled", (() => { try { Sim.createSim(master, { seed: 4 }).load(B0.save("auto")); return true; } catch (e) { return e.message; } })() === true);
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

// event Pt reward tracks (events.json pt_track, printed on the autumn / strawberry detail screens): paid once at day close, only while the fair runs, kept across save/load
{
  const stockFor = (s) => { // like restock, but items new to the menu get a share before they have sales
    const last = s.state.reports[s.state.reports.length - 1], menu = s.state.menu.filter((m) => m.active), T = Math.ceil(last ? last.visitors : 120);
    const w = menu.map((m) => ((last && last.products[m.id]) || 0) + T * 0.1), tot = w.reduce((x, y) => x + y, 0), need = {};
    menu.forEach((m, i) => s.components(m.id).forEach((rid) => s.getRecipe(rid).parts.forEach((p) => { need[p.ingredient_id] = (need[p.ingredient_id] || 0) + p.quantity * w[i] / tot * T; })));
    Object.keys(need).sort().forEach((id) => { const ing = s.engine.ingredient(id), inc = s.state.purchases.reduce((x, p) => (p.ingredient_id === id ? x + p.qty : x), 0), n = Math.ceil((need[id] - s.available(id) - inc) / ing.portion_quantity); if (n > 0) s.placePurchase(id, n); });
  };
  const P = Sim.createSim(master, { seed: 1 }), f = P.fairSchedule(1).find((x) => x.def.id === "strawberry_fair");
  ["R1", "R2", "R3", "R4", "R5"].forEach((r) => (P.state.research.done[r] = 1));
  while (P.state.day < f.start - 1) { P.runDay(); restock(P); P.nextDay(); }
  f.def.items.forEach((id) => P.addToMenu(id));
  check("no pt reward before the fair", P.state.events.log.every((e) => e.kind !== "pt_reward"));
  P.runDay(); stockFor(P); P.nextDay();
  let saved = null;
  while (P.state.day <= f.end) {
    P.runDay(); stockFor(P);
    const a = P.state.events.active.find((x) => x.id === "strawberry_fair");
    if (!saved && a && a.ptMarks && a.ptMarks.pt5000) saved = JSON.parse(JSON.stringify(P.save("1")));
    P.nextDay();
  }
  const res = P.state.events.history.find((h) => h.id === "strawberry_fair"), marks = Object.keys(res.ptMarks || {});
  const pt = P.eventPt(res, f.def), paid = P.state.events.log.filter((e) => e.kind === "pt_reward" && e.id === "strawberry_fair");
  check("strawberry pt track: typical run reaches the middle marks", marks.length >= 2 && marks.length < 4 && pt >= 10000, "pt " + pt + ", marks " + marks.join(","));
  check("pt rewards paid once each", paid.length === marks.length && new Set(paid.map((e) => e.mission)).size === paid.length);
  check("pt reward unlocks the printed ingredient", !!P.state.research.rewardUnlocks.local_strawberry);
  const Q = Sim.createSim(master, { seed: 999 }); Q.load(saved); Q.nextDay(); // saved after the close and the order, before the next morning
  while (Q.state.day <= f.end) { Q.runDay(); stockFor(Q); Q.nextDay(); }
  check("pt rewards survive save/load without paying twice", Sim.canonical(Q.state) === Sim.canonical(P.state));
  const before = P.state.events.log.length; P.runDay(); P.nextDay();
  check("no pt reward after the fair", P.state.events.log.slice(before).every((e) => e.kind !== "pt_reward"));
}

// UI05 editing formats (side_menu_templates.md §2/§4): 13 templates; per template a valid product saves + registers,
// and missing required slot / quantity limit / locked / wrong method / missing equipment are refused
{
  const T0 = Sim.createSim(master, { seed: 5 });
  const tps = T0.SIDE_TEMPLATES;
  check("13 editing formats: side 5, drink 5, dessert 3", tps.length === 13 && ["side", "drink", "dessert"].map((c) => tps.filter((x) => x.category === c).length).join() === "5,5,3");
  const ing = (id) => master.ingredients.ingredients.find((x) => x.id === id);
  const valid = (T) => {
    const base = T.base && master.recipes.recipes.find((r) => r.id === T.base);
    const parts = base ? base.parts.map((p) => ({ ingredient_id: p.ingredient_id, quantity: p.quantity, method_id: p.method_id })) : [{ ingredient_id: T.main.ids[0], quantity: T.main.start || T.main.min, method_id: T.main.methods[0] }];
    // change it: main quantity one step up (or down at the top), plus one optional slot ingredient not used yet
    parts[0].quantity = parts[0].quantity + T.main.step <= T.main.max ? parts[0].quantity + T.main.step : parts[0].quantity - T.main.step;
    const used = parts.map((p) => p.ingredient_id);
    const sl = T.slots.find((s) => !s.required && s.ids.some((id) => used.indexOf(id) < 0 && !ing(id).unlock_id && ing(id).allowed_methods[0] !== "griddle") && parts.filter((p) => s.ids.indexOf(p.ingredient_id) >= 0).length < s.max);
    if (sl) { const id = sl.ids.find((x) => used.indexOf(x) < 0 && !ing(x).unlock_id && ing(x).allowed_methods[0] !== "griddle"); const rg = T0.slotRange(sl, id); parts.push({ ingredient_id: id, quantity: rg.min, method_id: ing(id).allowed_methods[0] }); }
    return { category: T.category, style: base ? base.style : "drink", packaging_cost_yen: base ? base.packaging_cost_yen : 10, template_id: T.id, price_yen: 300, parts };
  };
  let n = 0, okAll = true, detail = [];
  tps.forEach((T) => {
    const X = Sim.createSim(master, { seed: 5 }); X.state.cash = 1e8;
    ["soup_warmer", "blender", "oven"].forEach((e) => { X.state.equipment[e] = X.state.equipment[e] || 1; });
    const r = Object.assign({ id: "tpl_" + (++n) + "_v1", recipe_id: "tpl_" + n, version: 1, name_ja: T.ja }, valid(T));
    const probs = X.checkTemplate(r), res = X.registerRecipe(r), sv = X.save("1"), L = Sim.createSim(master, { seed: 1 }); L.load(sv);
    const good = probs.length === 0 && res.ok && X.state.menu.some((m) => m.id === r.id) && !!L.getRecipe(r.id) && L.state.menu.some((m) => m.id === r.id);
    if (!good) { okAll = false; detail.push(T.id + ":" + JSON.stringify(probs) + JSON.stringify(res)); }
  });
  check("every format: a changed product passes the check, registers and survives save/load", okAll, detail.join(" "));
  const R = (tid, parts) => ({ id: "x_v1", recipe_id: "x", version: 1, name_ja: "x", template_id: tid, category: "drink", style: "drink", packaging_cost_yen: 10, price_yen: 300, parts: parts.map((p) => ({ ingredient_id: p[0], quantity: p[1], method_id: p[2] })) });
  const codes = (r) => T0.checkTemplate(r).map((x) => x.code);
  const shakeNoIce = R("drink_shake", [["milk", 200, "blend"], ["strawberry", 30, "raw"]]);
  check("required slot: a shake without vanilla ice is refused", codes(shakeNoIce).indexOf("required") >= 0 && T0.registerRecipe(shakeNoIce).reason === "template");
  check("required slot: a pie without strawberry is refused", codes(R("dessert_pie", [["pie_shell", 1, "bake"]])).indexOf("required") >= 0);
  check("quantity: main over the limit (potato 550g) is refused", codes(R("side_fries", [["potato", 550, "fry"]])).indexOf("quantity") >= 0 && T0.registerRecipe(R("side_fries", [["potato", 550, "fry"]])).reason === "template");
  check("quantity: main under the limit (nuggets 0) and slot over 2 portions (ketchup 30g) are refused", codes(R("side_nuggets", [["nugget", 0, "fry"]])).indexOf("quantity") >= 0 && codes(R("side_fries", [["potato", 100, "fry"], ["ketchup", 30, "ready"]])).indexOf("quantity") >= 0);
  check("quantity: piece units refuse fractions (nuggets 2.5, cheddar 1.5)", codes(R("side_nuggets", [["nugget", 2.5, "fry"]])).indexOf("quantity") >= 0 && codes(R("side_fries", [["potato", 100, "fry"], ["cheddar", 1.5, "ready"]])).indexOf("quantity") >= 0 && codes(R("side_nuggets", [["nugget", 3, "fry"]])).length === 0);
  check("quantity: coffee milk is 0–100ml", codes(R("drink_coffee", [["coffee", 200, "pour"], ["milk", 100, "pour"]])).length === 0 && codes(R("drink_coffee", [["coffee", 200, "pour"], ["milk", 110, "pour"]])).indexOf("quantity") >= 0);
  check("count: a third sauce kind is refused", codes(R("side_fries", [["potato", 100, "fry"], ["ketchup", 10, "ready"], ["mayo", 10, "ready"], ["bbq", 10, "ready"]])).indexOf("count") >= 0);
  check("ingredient: a burger patty is not allowed in a soda", codes(R("drink_soda", [["cola", 250, "pour"], ["beef_patty", 1, "griddle"]])).indexOf("ingredient") >= 0);
  check("method: shake milk must be blended (pour is refused), salad lettuce may be raw or mixed", codes(R("drink_shake", [["milk", 200, "pour"], ["vanilla_ice", 80, "ready"]])).indexOf("method") >= 0 && codes(R("side_salad", [["lettuce", 45, "mix"]])).length === 0);
  check("duplicate: the same ingredient twice must be merged", codes(R("side_salad", [["lettuce", 45, "raw"], ["lettuce", 15, "raw"]])).indexOf("duplicate") >= 0);
  const locked = R("side_fries", [["potato", 100, "fry"], ["nori_salt", 2, "ready"]]);
  check("locked: nori salt before research R1 is flagged and not registered", codes(locked).indexOf("locked") >= 0 && T0.registerRecipe(locked).reason === "locked");
  const soup = Object.assign(R("side_soup", [["corn_soup", 200, "steam"], ["onion", 15, "raw"]]), { id: "soup_x_v1", category: "side" });
  const eq = T0.registerRecipe(soup);
  check("equipment: a soup without the soup warmer is refused with the missing unit", codes(soup).length === 0 && eq.reason === "equipment" && eq.missing.indexOf("soup_warmer") >= 0);
  check("equipment: a meat topping adds its own heating unit (egg salad needs the grill)", (() => { const Z = Sim.createSim(master, { seed: 5 }); delete Z.state.equipment.grill; const r = Z.registerRecipe(Object.assign(R("side_salad", [["lettuce", 45, "raw"], ["egg", 1, "griddle"]]), { id: "egg_salad_v1", category: "side" })); return r.reason === "equipment" && r.missing.indexOf("grill") >= 0; })());
  check("pack formats: the Kakogawa pack adds its local ingredients and slots", T0.templateById("side_fries").slots.find((s) => s.id === "seasoning").ids.indexOf("local_nori_powder") >= 0 && T0.templateById("dessert_donut").slots.some((s) => s.id === "chestnut"));
  check("every master and pack side/drink/dessert recipe fits its format", master.recipes.recipes.filter((r) => r.template_id && T0.templateById(r.template_id)).every((r) => T0.checkTemplate(r).filter((x) => x.code !== "locked").length === 0));
}
// set version lock (side_menu_templates.md §3): a component revision leaves the set on the old version; 最新版に更新 makes a new set version at the same price
{
  const U = Sim.createSim(master, { seed: 5 });
  const rev = Object.assign({}, U.getRecipe("fries_v1"), { id: "fries_v2", version: 2, parts: [{ ingredient_id: "potato", quantity: 150, method_id: "fry" }, { ingredient_id: "salt", quantity: 1, method_id: "ready" }] });
  U.registerRecipe(rev, "fries_v1");
  const info = U.setUpgradeInfo("classic_set_v1");
  check("a revised component leaves the set on its old version (listed as outdated)", U.getSet("classic_set_v1").components.some((c) => c.recipe_version_id === "fries_v1") && U.outdatedSets().indexOf("classic_set_v1") >= 0 && info.changed.length === 1 && info.cost_after > info.cost_before);
  const up = U.upgradeSet("classic_set_v1"), nv = U.getSet(up.id), m = U.state.menu.find((x) => x.id === up.id);
  check("upgrade makes set v2 with the latest components at the same price; v1 leaves the menu", up.ok && up.id === "classic_set_v2" && nv.components.some((c) => c.recipe_version_id === "fries_v2") && m && m.price === 700 && m.active && !U.state.menu.some((x) => x.id === "classic_set_v1") && U.outdatedSets().length === 0);
  check("upgrading an up-to-date set is refused", U.upgradeSet("classic_set_v2").reason === "latest");
}

strategy("A 定番単品・スタッフ2人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); }, restock);
strategy("A+ 定番単品・スタッフ2人・冷蔵庫1台増設", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); s.buyEquipment("fridge"); }, restock);
strategy("A' 定番単品・スタッフ1人", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); s.setStaffCount(1); }, restock);
strategy("B 定番セット中心（初期メニュー）", () => {}, restock);
{ const keep = master.events.fairs; master.events.fairs = [];
  strategy("B' 定番セット中心・フェア無し", () => {}, restock);
  strategy("A 定番単品・スタッフ2人・フェア無し", (s) => { s.state.menu = s.state.menu.filter((m) => m.id === "classic_v1"); }, restock);
  master.events.fairs = keep; }
strategy("C ダブル・かつめし中心", (s) => { s.addToMenu("double_cheese_v1"); s.addToMenu("katsumeshi_v1"); s.addToMenu("double_set_v1"); }, restock);
// Codex review 2026-12-02: late emergency orders, zero rows, storage capacity, branch morning delivery
{
  const E = Sim.createSim(master, { seed: 21 });
  E.startDay(); while (E.state.sec < 21 * 3600 + 40 * 60) E.step();
  const p0 = E.available("beef_patty"), r = E.placePurchase("beef_patty", 5, true);
  while (E.state.phase !== "REPORT") E.step();
  check("an emergency order arriving after closing is delivered at close", r.ok && E.state.purchases.length === 0 && E.available("beef_patty") >= p0 + 5 * E.engine.ingredient("beef_patty").portion_quantity - 1e-9 - 0 * p0, "before=" + p0 + " after=" + E.available("beef_patty"));
  E.nextDay();
  check("a zero-quantity row is not ordered or charged", !E.placePurchase("beef_patty", 0, false).ok && E.state.purchases.length === 0);
  const f0 = E.storageInfo()[1], room = E.storageRoom("beef_patty"), buy = E.placePurchase("beef_patty", room + 50, false);
  E.runDay(); E.nextDay();
  const f1 = E.storageInfo()[1], ref = (E.state.refused || []).filter((x) => x.ingredient_id === "beef_patty");
  check("the freezer holds at most its capacity (all frozen items together); the rest is refused and refunded", buy.ok && E.storageRoom("beef_patty") === 0 && ref.length === 1 && ref[0].portions >= 50 && ref[0].refund > 0 && E.state.ledger.some((x) => x.type === "purchase_refund"), JSON.stringify({ f0, f1, ref }));
  const B = Sim.createSim(master, { seed: 22 });
  for (let d = 1; d <= 7; d++) B.state.reports.push({ day: -d, profit: 1, completed: 0, products: {} });
  B.state.reputation = 70; B.openStore("station_01"); B.state.reports = B.state.reports.filter((x) => x.day > 0);
  B.runDay(); B.nextDay();
  const br = B.state.chain.branches[0], st0 = B.branchStock(br.id, "beef_patty");
  br.auto = false; B.runDay(); const left = B.branchStock(br.id, "beef_patty"); B.orderBranch(br.id, "beef_patty", 10); B.nextDay();
  check("a branch's next-morning delivery is in the morning stock", br.purchases.length === 0 && B.branchStock(br.id, "beef_patty") >= left + 10 * B.engine.ingredient("beef_patty").portion_quantity - 1e-9, "stock=" + B.branchStock(br.id, "beef_patty") + " before=" + st0);
  check("バイパス周辺 has sites to open on", master.city.sites.filter((s) => s.district_id === "bypass").length === 3);
}
console.log(fail ? `\n${fail} FAILED` : "\nALL CHECKS PASS (strategy results are measurements, not pass/fail)");
process.exit(fail ? 1 : 0);
