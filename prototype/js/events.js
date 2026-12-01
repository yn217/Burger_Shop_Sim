/* UI18 イベント — EVT01 年間カレンダー (11_event_festival_calendar.png), EVT02 発生告知 (12_…),
 * EVT03 終了結果 (13_…), EVT04–09 イベント詳細 (14–19_…, one template, themes from data/events.json).
 * Every date, effect, mission and result comes from the simulation (sim.fairSchedule / state.events). */
(function () {
  "use strict";
  var $ = App.$, esc = App.esc, box = App.box, fmtYen = App.fmtYen, G = App.game;
  function sim() { return G.sim; }
  function yen(n) { return Math.round(n).toLocaleString("ja-JP"); }
  function pct(x) { return (x >= 0 ? "+" : "") + Math.round(x * 100) + "%"; }

  /* theme colours per fair (calendar cell / featured panel) */
  var THEME = {
    sakura: { cell: "linear-gradient(180deg,#fff4f6,#fde3ea)", ink: "#a8304a", band: "#f7c9d5" },
    green: { cell: "linear-gradient(180deg,#f2fae6,#dff0cc)", ink: "#3f6a1c", band: "#cfe7b4" },
    sky: { cell: "linear-gradient(180deg,#eef7ff,#d6ebfb)", ink: "#1f4f9a", band: "#c4e0f7" },
    night: { cell: "linear-gradient(180deg,#eceaf8,#d8d3f0)", ink: "#3d2f7a", band: "#cfc7ee" },
    fig: { cell: "linear-gradient(180deg,#fbe7ef,#f3c4d6)", ink: "#8a1f45", band: "#f2c2d3", strong: "linear-gradient(180deg,#d9507e,#b02a59)" },
    harvest: { cell: "linear-gradient(180deg,#fff6e6,#fde6c0)", ink: "#8a4a0c", band: "#f6dcae" },
    festival: { cell: "linear-gradient(180deg,#fff0e2,#fbd9bd)", ink: "#8f2a12", band: "#f6cfb0" },
    tomato: { cell: "linear-gradient(180deg,#fff3e8,#fdd9c4)", ink: "#b3261e", band: "#f9cbb2" },
    meat: { cell: "linear-gradient(180deg,#f8ebe6,#ecc9bd)", ink: "#7a1f14", band: "#e6bfb2" },
    berry: { cell: "linear-gradient(180deg,#fff0f2,#fdd6dd)", ink: "#b0203d", band: "#f8c6cf" }
  };
  /* Theme backgrounds are composed behind this template's HTML title, products and panels. */
  var SCENE = {
    spring_new_life: "kakogawa_spring_riverside_fair_bg.png",
    river_marche: "kakogawa_riverside_fair_bg.png",
    summer_burger_fair: "kakogawa_summer_riverside_fair_bg.png",
    river_festival: "kakogawa_meat_offal_festival_bg.png",
    fig_fair: "kakogawa_shikata_fig_harvest_bg.png",
    autumn_fair: "kakogawa_shikata_rice_fair_bg.png",
    katsumeshi_fes: "kakogawa_meat_offal_festival_bg.png",
    egg_tomato_fair: "kakogawa_riverside_fair_bg.png",
    meat_offal_fes: "kakogawa_meat_offal_festival_bg.png",
    strawberry_fair: "kakogawa_strawberry_fig_sweets_bg.png",
    spring_gourmet: "kakogawa_spring_riverside_fair_bg.png"
  };
  var MOCKUP_SCREEN = {
    spring_new_life: { file: "spring_new_life_screen.png", layout: "mockup-spring" }
  };
  var ICON = { sakura: "🌸", leaf: "🍃", sun: "☀️", fireworks: "🎆", rice: "🌾", katsu: "🍽️", strawberry: "🍓", egg: "🍳", meat: "🥩",
    fig: '<svg viewBox="0 0 40 40" width="1em" height="1em" style="vertical-align:-.12em"><path d="M20 6c2 0 3 1 3 3 7 3 11 10 11 17a14 14 0 0 1-28 0c0-7 4-14 11-17 0-2 1-3 3-3z" fill="#7a2a55"/><path d="M20 15c5 0 9 5 9 11a9 9 0 0 1-18 0c0-6 4-11 9-11z" fill="#e8708f"/><path d="M20 4c3-3 7-2 9 0-3 2-6 2-9 0z" fill="#5c8a2a"/></svg>' };
  function theme(def) { return THEME[def.theme] || THEME.sakura; }
  function icon(def) { return ICON[def.icon] || "🎉"; }

  /* Exact recipe IDs only: a tempting but wrong variant must never masquerade as the recipe. */
  var PRODUCT_ART = {
    classic_v1: "assets/products/burger_classic.png",
    double_cheese_v1: "assets/products/burger_double_cheese.png",
    tower10_v1: "assets/products/burger_tower10.png",
    nuggets_v1: "assets/products/nuggets_bbq.png",
    salad_v1: "assets/products/salad_mayo.png",
    corn_soup_v1: "assets/products/corn_soup.png",
    cola_v1: "assets/products/cola.png",
    coffee_v1: "assets/products/coffee.png",
    shake_v1: "assets/products/shake_strawberry_plain.png",
    sundae_v1: "assets/products/sundae.png",
    donut_sweet_v1: "assets/products/donut_chocolate.png",
    strawberry_pie_v1: "assets/products/strawberry_pie.png",
    fries_v1: "assets/products/fries_classic.png",
    onion_rings_v1: "assets/products/onion_rings.png",
    bucket_fries_v1: "assets/products/fries_bucket.png",
    choco_fries_v1: "assets/products/fries_chocolate.png",
    orange_v1: "assets/products/orange_juice.png",
    melon_v1: "assets/products/melon_soda.png"
  };
  /* item art: recipe-id driven (no fixed burger art in event screens, event_mockup_baseline §3) */
  // Codex pictures named by recipe id (M.productArt, built from prototype/assets/products/<id>.png) join the table above
  (window.BURGER_MASTER.productArt || []).forEach(function (id) { if (!PRODUCT_ART[id]) PRODUCT_ART[id] = "assets/products/" + id + ".png"; });
  // until Codex delivers them, items drawn on a fair mockup use that drawing (cut out, marked 仮画像)
  var ART_PH = {}; (window.BURGER_MASTER.productArtPlaceholder || []).forEach(function (id) { if (!PRODUCT_ART[id]) { PRODUCT_ART[id] = "placeholder/products/" + id + ".png"; ART_PH[id] = 1; } });
  function itemArt(it) {
    if (!it.known) return '<div class="ev-art pending"><span>?</span></div>';
    // event screens show finished products only (Codex art or the mockup cut-out), never a re-stacked burger (coordination 20:08)
    var src = PRODUCT_ART[it.id] || (it.id.indexOf("katsumeshi") >= 0 ? "placeholder/stage_katsumeshi.png" : it.category === "burger" ? "assets/signature_burger.png" : it.category === "set" ? "placeholder/db_set.png" : null);
    if (src) return '<div class="ev-art' + (ART_PH[it.id] ? ' ph' : '') + '"><img src="' + src + '" alt=""' + (ART_PH[it.id] ? ' title="仮画像（モックから切り出し）"' : '') + '></div>';
    return '<div class="ev-art emoji">' + ({ drink: "🥤", dessert: "🍨", side: "🍗" }[it.category] || "🍔") + "</div>";
  }
  function range(s) { return G.shortDate(s.start) + "〜" + G.shortDate(s.end); }
  function curYear() { return G.cal().year; }
  function schedule() { var y = curYear(); return sim().fairSchedule(y).concat(sim().fairSchedule(y + 1)); }
  function featured() {
    var all = schedule();
    return all.filter(function (x) { return x.status === "active"; })[0] || all.filter(function (x) { return x.status === "upcoming"; })[0] || all.filter(function (x) { return x.status === "pending_master" && x.end >= sim().state.day; })[0] || null;
  }
  var STATUS_JA = { active: "開催中", upcoming: "開催予定", done: "終了", cancelled: "中止", missed: "終了", pending_master: "食材未統合" };
  function missionText(m) {
    if (m.text_ja) return m.text_ja; // wording drawn in the fair's detail mockup (data/events.json)
    if (m.type === "sell") return "対象商品を期間中に" + m.count + "食販売";
    if (m.type === "visitors") return "期間中の来客を" + m.count + "人にする";
    if (m.type === "revenue_ratio") return "期間中の売上を通常時の" + Math.round(m.ratio * 100) + "%以上にする";
    if (m.type === "sell_kinds") return "対象商品を" + m.count + "種類販売する";
    if (m.type === "purchase") return (m.label_ja || m.ingredient_id) + "を" + m.count + (m.unit === "times" ? "回入荷する" : "個仕入れる");
    if (m.type === "revenue") return "期間中の売上を" + fmtYen(m.count) + "以上にする";
    if (m.type === "research") return "「" + (m.label_ja || "") + "」を使った新作を試食する";
    if (m.type === "satisfaction") return "期間中の顧客満足度を" + m.count + "%以上にする";
    return m.type;
  }
  function rewardText(r) {
    var out = [];
    if (r.cash) out.push("報奨金 " + fmtYen(r.cash)); if (r.reputation) out.push("評判 +" + r.reputation); if (r.decoration) out.push("店舗装飾「" + r.decoration + "」"); if (r.recipe_ja) out.push("レシピ解放「" + r.recipe_ja + "」"); if (r.rp) out.push("研究ポイント +" + r.rp);
    return out.join("・");
  }
  var PROG_KIND = { sell: ["対象商品の販売数", "食"], sell_kinds: ["対象商品の販売種類", "種類"], purchase: ["対象食材の仕入れ数", "個"], visitors: ["期間中の来客数", "人"], revenue: ["期間中の売上", "円"] };
  function rewardParts(r) { // icon keys match placeholder/rw_*.png (cut from mockup 12 by tools/make_plates.py)
    var out = [];
    if (r.recipe_ja) out.push({ icon: "recipe", k: "限定レシピ解放", v: "「" + r.recipe_ja + "」" });
    if (r.decoration) out.push({ icon: "decoration", k: "店舗装飾", v: "「" + r.decoration + "」" });
    if (r.cash) out.push({ icon: "cash", k: "報奨金", v: fmtYen(r.cash) });
    if (r.reputation) out.push({ icon: "reputation", k: "評判アップ", v: "+" + r.reputation });
    if (r.rp) out.push({ icon: "bonus", k: "研究ポイント", v: "+" + r.rp });
    return out;
  }
  function progText(m, p) {
    if (!p) return "";
    if (m.type === "revenue_ratio") return p.value == null ? "（比較基準なし）" : "（現在 " + Math.round(p.value * 100) + "%）";
    if (m.type === "satisfaction") return p.value == null ? "（まだ記録なし）" : "（現在 " + p.value + "%）";
    if (m.type === "research") return "（" + (p.done ? "達成" : "未達成") + "）";
    return "（" + yen(Math.min(p.value, p.goal)) + " / " + yen(p.goal) + "）";
  }
  function storeRank(rep) {
    var t = [[90, "S"], [85, "A+"], [80, "A"], [70, "B+"], [60, "B"], [50, "C+"], [40, "C"], [0, "D"]];
    for (var i = 0; i < t.length; i++) if (rep >= t[i][0]) return t[i][1];
    return "D";
  }
  function monthSales(offset) {
    var c = G.cal(), lo = sim().dayOf(c.year, c.month, 1) - offset * 10, hi = lo + 9;
    return sim().state.reports.reduce(function (s, r) { return r.day >= lo && r.day <= hi ? s + r.revenue : s; }, 0);
  }

  /* EVT04–09 from the registered mockups 14–19: plate (numbers painted out) + live values in the same boxes (js/event_slots.js) */
  function slotValue(k, ctx) {
    var S = ctx.S, s = ctx.s, a = ctx.a, def = ctx.def, c = G.cal(), m = /^m(\d)_(\w+)$/.exec(k);
    function md(d) { var x = G.cal(d); return x.month + "月" + x.dom + "日（" + x.weekdayJa + "）"; }
    function frac(v, g) { return g ? Math.max(0, Math.min(1, v / g)) : 0; }
    if (m) {
      var mis = def.missions[+m[1]]; if (!mis) return null;
      var p = a ? S.missionProgress(a, mis, !!s.result) : { value: mis.type === "satisfaction" ? null : 0, goal: mis.type === "research" ? 1 : mis.count || 0 };
      var done = !!(a && a.missions[mis.id]), money = mis.type === "revenue";
      if (m[2] === "n") return yen(mis.count);
      if (m[2] === "bar") return { bar: p.value == null ? 0 : frac(p.value, p.goal) };
      if (m[2] === "pcnt") return "(" + yen(Math.min(p.value, p.goal)) + " / " + yen(p.goal) + ")";
      if (m[2] === "pv") return yen(Math.min(p.value || 0, p.goal)); // the two blanks of a mockup's printed "( / )"
      if (m[2] === "pg") return yen(p.goal);
      if (m[2] === "cnt") return mis.type === "satisfaction" ? (p.value == null ? "—" : p.value + "%") + " / " + p.goal + "%" : (money ? "¥" : "") + yen(Math.min(p.value, p.goal)) + " / " + yen(p.goal);
      if (m[2] === "recipe") return mis.reward && mis.reward.recipe_ja ? "「" + mis.reward.recipe_ja + "」" : "";
      if (m[2] === "rp") return mis.reward && mis.reward.rp ? "+" + mis.reward.rp : "";
      if (m[2] === "rw") return rewardShort(mis.reward);
      if (m[2] === "chk") return done ? "✔" : "";
      if (m[2] === "t") return missionText(mis);
      if (m[2] === "txt") return missionText(mis) + progText(mis, a ? p : { value: mis.type === "satisfaction" || mis.type === "revenue_ratio" ? null : 0, goal: p.goal });
      return null;
    }
    var sell = def.missions.filter(function (x) { return x.type === "sell"; }).sort(function (x, y) { return y.count - x.count; })[0], goal = sell ? sell.count : 0, sold = a ? a.sold : 0;
    var ef = def.effect || {}, vis = (ef.visitors || 0) + (s.announced ? S.EVENTS.announce.visitors : 0);
    switch (k) {
      case "date": return c.year + "年目　" + c.month + "月" + c.dom + "日（" + c.weekdayJa + "）";
      case "date_ym": return c.year + "年目 " + c.month + "月（" + c.season + "）";
      case "date_d": return c.dom + "日（" + c.weekdayJa + "）";
      case "season": return c.season;
      case "year": return c.year + "年目";
      case "md_today": return c.month + "月" + c.dom + "日（" + c.weekdayJa + "）";
      case "weather_icon": return S.state.weather === "雨" ? "☂" : "☀";
      case "visitors_nin": var r2 = S.state.reports[S.state.reports.length - 1]; return (r2 ? r2.visitors : 0) + "人";
      case "left_ato": return s.status === "active" ? "あと " + ctx.left + "日" : s.status === "upcoming" ? "開始まで " + ctx.left + "日" : STATUS_JA[s.status];
      case "cash": return yen(S.state.cash);
      case "cash_yen": return yen(S.state.cash) + "円";
      case "reputation": return Math.round(S.state.reputation);
      case "visitors": var r = S.state.reports[S.state.reports.length - 1]; return r ? r.visitors : 0;
      case "rank": return storeRank(S.state.reputation);
      case "period": return md(s.start) + " 〜 " + md(s.end);
      case "period_short": var x0 = G.cal(s.start), x1 = G.cal(s.end); return x0.month + "/" + x0.dom + "（" + x0.weekdayJa + "）〜 " + x1.month + "/" + x1.dom + "（" + x1.weekdayJa + "）";
      case "left_n": return s.status === "active" || s.status === "upcoming" ? ctx.left : "—";
      case "left_label": return s.status === "active" ? "終了まで" : s.status === "upcoming" ? "開始まで" : STATUS_JA[s.status];
      case "left_text": return s.status === "active" ? "残り " + ctx.left + "日" : s.status === "upcoming" ? "開始まで " + ctx.left + "日" : STATUS_JA[s.status];
      case "start_short": var y0 = G.cal(s.start); return y0.month + "/" + y0.dom + "（" + y0.weekdayJa + "）";
      case "end_short": var y1 = G.cal(s.end); return y1.month + "/" + y1.dom + "（" + y1.weekdayJa + "）";
      case "left_d": return s.status === "active" ? s.end - S.state.day : s.status === "upcoming" ? ctx.left : "—";
      case "year_n": return c.year;
      case "month_n": return c.month;
      case "dom_day": return c.dom + "日";
      case "dom_n": return c.dom;
      case "weekday": return c.weekdayJa;
      case "left_d": return s.status === "active" ? s.end - S.state.day : s.status === "upcoming" ? ctx.left : "—";
      case "left_h": return s.status === "active" ? hoursToClose(S) : s.status === "upcoming" ? 0 : "—";
      case "left_text_dh": return s.status === "active" ? "残り " + (s.end - S.state.day) + "日 " + hoursToClose(S) + "時間" : s.status === "upcoming" ? "開始まで " + ctx.left + "日" : STATUS_JA[s.status];
      case "pt_pt": return yen(sold) + " Pt";
      case "pt_left_pt": return goal ? yen(Math.max(0, goal - sold)) + " Pt" : "—";
      case "pt_bar": return { bar: frac(sold, goal) };
      case "next_rw": var nx = def.missions.filter(function (x) { return !(a && a.missions[x.id]); })[0]; return nx ? rewardText(nx.reward) + " を獲得！" : "すべての報酬を獲得しました";
      case "ef_item_n": return Math.round((ef.item_bonus || 0) * 100);
      case "ef_visitors_n": return Math.round(vis * 100);
      case "ef_hype_n": return ef.hype || 0;
      case "total": return yen(sold) + (goal ? " / " + yen(goal) : "");
      case "total_bar": return { bar: frac(sold, goal), pct: true };
      case "sold": return yen(sold);
      case "evpt": var ep = a ? S.eventPt(a, def) : 0; return ep == null ? yen(sold) : yen(ep); // pt_track fairs: fair-item sales ÷ yen_per_pt; others print the sold count
      case "sold_left": return goal ? yen(Math.max(0, goal - sold)) : "—";
      case "mission_state": return "（進行中 " + def.missions.filter(function (x) { return a && a.missions[x.id]; }).length + "/" + def.missions.length + "）";
      case "ef_discount": return Math.round((ef.purchase_discount || 0) * 100) + "%OFF";
      case "ef_item": return pct(ef.item_bonus || 0);
      case "ef_visitors": return pct(vis);
      case "ef_hype": return "+" + (ef.hype || 0);
      case "ef_hype_pct": return "+" + (ef.hype || 0) + "%";
      case "weather": return (S.state.weather === "雨" ? "☂ " : "☀ ") + (S.state.weather || "晴れ");
    }
    if (k === "rep5") return (Math.round(S.state.reputation / 2) / 10).toFixed(1);
    var x8 = slotValue78(k, ctx); if (x8 !== undefined) return x8;
    var pm = /^(price|pricey|priceyen|rank|name)(\d)$/.exec(k);
    if (pm) {
      var it = ctx.items[+pm[2]]; if (!it || !it.known) return pm[1] === "price" ? "準備中" : "—";
      if (pm[1] === "price") return yen(it.price);
      if (pm[1] === "pricey") return "¥" + yen(it.price);
      if (pm[1] === "priceyen") return yen(it.price) + "円";
      if (pm[1] === "name") return it.name;
      var rec = S.getRecipe(it.id), e = rec ? S.engine.evaluate(rec) : null; return e ? e.display_score + "（" + e.rank + "）" : "—";
    }
    return null;
  }
  /* EVT07 (17_ たまご&トマト) / EVT08 (18_ 肉とホルモン) panels. Spec gaps filled here:
     - イベントポイント: 1 pt per ¥10 of the fair's own items sold; the five marks (500–3000 pt) are progress marks only.
     - 売上ランキング: the main store's fair revenue against each rival's completed orders on the fair days × the main
       store's average ticket over those days × the rival's price index (chain history keeps 30 days). An estimate.
     - 特別仕入れ契約: no contract system; each row is one of the fair's discounted ingredients with its local supplier,
       and the state is whether it can be bought now (research) — buying stays on the 仕入れ screen.
     - 限定コンボ: no set builder for fair items; the panel shows the fair's best seller and the fair's item bonus. */
  var EPT_MARKS = [500, 1000, 1500, 2000, 3000];
  function fairItemYen(ctx) { var a = ctx.a; if (!a) return 0; return ctx.items.reduce(function (t, it) { return t + (a.soldBy[it.id] || 0) * (it.price || 0); }, 0); }
  var EPT_POS = [.104, .313, .521, .732, .943]; // where the mockup puts the five marks on its track
  function eptFrac(pt) {
    var n = EPT_MARKS.length, i = 0;
    if (pt <= 0) return 0;
    while (i < n && pt >= EPT_MARKS[i]) i++;
    if (i >= n) return 1;
    var lo = i ? EPT_MARKS[i - 1] : 0, p0 = i ? EPT_POS[i - 1] : 0;
    return p0 + (EPT_POS[i] - p0) * (pt - lo) / (EPT_MARKS[i] - lo);
  }
  function fairRanking(ctx) {
    var S = ctx.S, a = ctx.a; if (!a) return [];
    var hist = (S.state.chain && S.state.chain.history || []).filter(function (h) { return h.day >= a.start && h.day <= (a.endedDay || a.end); });
    var mainDone = 0; hist.forEach(function (h) { h.stores.forEach(function (st) { if (st[0] === "main") mainDone += st[1]; }); });
    var ticket = mainDone ? a.revenue / mainDone : 700, out = [{ name: G.storeName ? G.storeName() : "本店", yen: a.revenue, me: true }];
    (S.state.chain ? S.state.chain.rivals : []).forEach(function (r) {
      var n = 0; hist.forEach(function (h) { h.stores.forEach(function (st) { if (st[0] === r.id) n += st[1]; }); });
      if (n) out.push({ name: r.name_ja, yen: Math.round(n * ticket * (r.priceIndex || 1) / 100) * 100 });
    });
    return out.sort(function (x, y) { return y.yen - x.yen; });
  }
  function revTop(def) { return def.missions.filter(function (x) { return x.type === "revenue"; }).reduce(function (g, x) { return Math.max(g, x.count); }, 0); }
  function slotValue78(k, ctx) {
    var S = ctx.S, s = ctx.s, a = ctx.a, def = ctx.def, c = G.cal(), m;
    var ings = (def.effect && def.effect.discount_ingredients) || [];
    switch (k) {
      case "day_n": return S.state.day + "日目（" + c.weekdayJa + "）";
      case "season_year": return c.season + "　" + c.year + "年目";
      case "date_ymd": return c.year + "年目 " + c.month + "月 " + c.dom + "日";
      case "rep_bar": return { bar: Math.max(0, Math.min(1, S.state.reputation / 100)) };
      case "rep_text": return "評判 " + Math.round(S.state.reputation) + " / 100";
      case "rank_lv": return "ランク " + storeRank(S.state.reputation);
      case "rp": return S.state.research.rp + " RP";
      case "left_ato_end": return s.status === "active" ? "終了まで あと " + ctx.left + "日" : s.status === "upcoming" ? "開始まで あと " + ctx.left + "日" : STATUS_JA[s.status];
      case "period_days": return G.cal(s.start).year + "年目　" + slotValue("period_short", ctx) + "（" + (s.end - s.start + 1) + "日間）";
      case "story": return def.story_ja || def.lead_ja;
      case "ept": return yen(Math.round(fairItemYen(ctx) / 10)) + " pt";
      case "ept_track": var pt = Math.round(fairItemYen(ctx) / 10); return { bar: eptFrac(pt), dots: EPT_MARKS.map(function (v) { return pt >= v; }), pos: EPT_POS };
      case "rev_goal": return yen(a ? a.revenue : 0) + "円 / " + yen(revTop(def)) + "円";
      case "rev_bar": return { bar: revTop(def) && a ? Math.min(1, a.revenue / revTop(def)) : 0 };
      case "combo_name": case "combo_desc": case "combo_price":
        // EVT08 限定コンボ: the fair's set (events.json combo_set, mockup 18 「加古川肉まつりセット」)
        var cs = def.combo_set ? (window.BURGER_MASTER.recipes.sets || []).filter(function (x) { return x.id === def.combo_set; })[0] : null;
        if (cs) return k === "combo_price" ? yen(cs.price_yen) + "円" : k === "combo_name" ? cs.name_ja : "";
        var best = ctx.items.filter(function (it) { return it.known; }).map(function (it) { return { it: it, n: a ? a.soldBy[it.id] || 0 : 0 }; }).sort(function (x, y) { return y.n - x.n; })[0];
        if (!best) return "—";
        if (k === "combo_name") return best.it.name;
        if (k === "combo_desc") return a ? "（期間中の売れ筋・" + yen(best.n) + "食）" : "（開催前・おすすめ商品）";
        return yen(best.it.price) + "円";
    }
    if ((m = /^ept_c(\d)$/.exec(k))) return Math.round(fairItemYen(ctx) / 10) >= EPT_MARKS[+m[1]] ? "✔" : "";
    if ((m = /^rk(\d)_(name|val)$/.exec(k))) { var r = fairRanking(ctx)[+m[1]]; if (!r) return m[2] === "name" && +m[1] === 0 && !a ? "開催後に集計します" : ""; return m[2] === "name" ? r.name : yen(r.yen) + "円"; }
    if ((m = /^(ing|sup)(\d)_(name|sub|tag|st)$/.exec(k))) {
      var id = ings[+m[2]]; if (!id) return "";
      var ing = S.engine.ingredient(id), sup = S.supplierOf ? S.supplierOf(id) : null, ok = S.isUnlocked ? S.isUnlocked(id) : true;
      var off = s.status === "active" && def.effect.purchase_discount ? Math.round(def.effect.purchase_discount * 100) + "%OFF" : "";
      if (m[3] === "name") return m[1] === "sup" ? (sup ? sup.name_ja : "地元の仕入れ先") : ing.name_ja;
      if (m[3] === "sub") return m[1] === "sup" ? ing.name_ja : "（" + (sup ? sup.name_ja : "加古川産") + "）";
      if (m[3] === "tag") return !ok ? "研究で解放" : off || "仕入れ可";
      return ok ? "✔ 仕入れ可" + (off ? "（" + off + "）" : "") : "研究で解放";
    }
    return undefined;
  }
  // hours left in today's business (until 22:00); before opening the whole day counts
  function hoursToClose(S) { var sec = S.state.sec || 0; return sec < 36000 || S.state.phase === "PLANNING" ? 12 : Math.max(0, Math.ceil((79200 - sec) / 3600)); }
  function rewardShort(r) {
    if (!r) return ""; if (r.cash) return fmtYen(r.cash); if (r.reputation) return "評判+" + r.reputation; if (r.decoration) return "装飾"; if (r.recipe_ja) return "レシピ解放"; if (r.rp) return "RP+" + r.rp; return "";
  }
  function slotDetail(id, def, s, items) {
    var spec = window.EVT_SLOTS[id], S = sim(), left = s.status === "active" ? s.end - S.state.day + 1 : s.start - S.state.day;
    var ctx = { S: S, s: s, a: s.live || s.result, def: def, items: items, left: left };
    var png = hasScreen("detail", id), slots = spec.slots;
    // Codex's mockup copy (values erased, fixed labels kept) wins over our plate; its blanks sit apart from the plate's, so spec.png re-places slots by v (drop: true removes one)
    if (png && spec.png) {
      var by = {}; spec.png.forEach(function (o) { by[o.v] = o; });
      slots = slots.filter(function (sl) { return !by[sl.v] || !by[sl.v].drop; }).map(function (sl) { return by[sl.v] ? Object.assign({}, sl, by[sl.v]) : sl; });
      spec.png.forEach(function (o) { if (!o.drop && !spec.slots.some(function (sl) { return sl.v === o.v; })) slots.push(o); });
    }
    // Codex's runtime PNGs drop the baked left nav and widen the content band: x' = (x - a) * r / (r - a) for boxes centred in band y (x past r stays);
    // the table keeps mockup coordinates because make_plates.py paints the original mockups with it
    var pm = png && spec.pngMap, hits = spec.hits || [];
    function remap(b) {
      if (!pm) return b; var cy = (b[1] + b[3]) / 2; if (cy < pm.y[0] || cy > pm.y[1]) return b;
      var f = function (x) { return x >= pm.r ? x : Math.round((x - pm.a) * pm.r / (pm.r - pm.a)); };
      return [f(b[0]), b[1], f(b[2]), b[3]];
    }
    if (png) {
      slots = slots.map(function (sl) { return sl.box && !(spec.png || []).some(function (o) { return o.v === sl.v && o.box; }) ? Object.assign({}, sl, { box: remap(sl.box) }) : sl; }).filter(function (sl) { return !sl.box || sl.box[2] > 20; });
      hits = hits.map(function (t) { return Object.assign({}, t, { box: remap(t.box) }); }).filter(function (t) { return t.box[2] > 20 && !(spec.pngNav && t.box[2] <= spec.pngNav); });
    }
    var h = '<div class="evd-back" data-evd="close"></div><div class="evd evd-slots" style="background-image:url(' + (png ? "assets/events/detail/" + id + ".png" : "placeholder/plate_evt_" + id + ".jpg") + ')">';
    slots.forEach(function (sl) {
      if (sl.v === "-") return;
      var v = sl.t != null ? sl.t : slotValue(sl.v, ctx); if (v == null) return;
      var b = sl.box, st = "left:" + b[0] + "px;top:" + b[1] + "px;width:" + (b[2] - b[0]) + "px;height:" + (b[3] - b[1]) + "px" + (sl.fs ? ";font-size:" + sl.fs + "px" : "");
      if (typeof v === "object") h += '<div class="sl ' + (sl.cls || "") + '" style="' + st + '"><i style="width:' + Math.round(v.bar * 100) + '%"></i>' + (v.pct ? "<b>" + Math.round(v.bar * 100) + "%</b>" : "") +
        (v.dots ? v.dots.map(function (on, i) { return '<s class="' + (on ? "on" : "") + '" style="left:' + ((v.pos ? v.pos[i] : i / (v.dots.length - 1)) * 100) + '%"></s>'; }).join("") : "") + "</div>";
      else h += '<div class="sl ' + (sl.cls || "") + '" style="' + st + '">' + esc(String(v)) + "</div>";
    });
    // cumulative Pt rewards (pt_track): the PNG keeps the track / cards unmarked; reached steps are drawn here (PNG pixels, no remap)
    var pk = png && spec.ptMarks, track = def.pt_track;
    if (pk && track && ctx.a) {
      var pt = S.eventPt(ctx.a, def) || 0, mk = track.marks;
      if (pk.kind === "track") {
        var L = pk.line, nx = pk.nodes, fx = L[0];
        mk.forEach(function (m, i) { var prevPt = i ? mk[i - 1].pt : 0, x0 = i ? nx[i - 1] : L[0]; if (pt >= m.pt) fx = nx[i]; else if (pt > prevPt) fx = Math.max(fx, x0 + (nx[i] - x0) * (pt - prevPt) / (m.pt - prevPt)); });
        if (pt >= mk[mk.length - 1].pt) fx = L[2];
        if (fx > L[0]) h += '<div class="sl-pttrack" style="left:' + L[0] + "px;top:" + L[1] + "px;width:" + Math.round(fx - L[0]) + "px;height:" + (L[3] - L[1]) + 'px"></div>';
        mk.forEach(function (m, i) { if (pt >= m.pt) h += '<div class="sl-ptnode" style="left:' + (nx[i] - pk.r) + "px;top:" + (pk.cy - pk.r) + "px;width:" + pk.r * 2 + "px;height:" + pk.r * 2 + 'px">✔</div>'; });
      } else mk.forEach(function (m, i) { var c = pk.cards[i]; if (c && pt >= m.pt) h += '<div class="sl-ptget" style="left:' + (c[2] - 56) + "px;top:" + (c[1] + 6) + 'px">GET!</div>'; });
    }
    hits.forEach(function (t) {
      var b = t.box;
      h += '<button class="sl-hit" style="left:' + b[0] + "px;top:" + b[1] + "px;width:" + (b[2] - b[0]) + "px;height:" + (b[3] - b[1]) + 'px" ' + (t.go ? 'data-evd="go" data-go-to="' + t.go + '"' : 'data-evd="' + t.evd + '"') + ' aria-label="' + (t.go || t.evd) + '"></button>';
    });
    h += "</div>";
    var d = $("#ev-detail"); d.innerHTML = h; d.classList.remove("hidden"); d.dataset.id = id;
    G.pause && G.pause(true);
  }
  function missionList(def) {
    var S = sim(), s = schedule().filter(function (x) { return x.def.id === def.id && x.end >= S.state.day; })[0] || S.fairSchedule(curYear()).filter(function (x) { return x.def.id === def.id; })[0], a = s.live || s.result;
    return def.missions.map(function (m) {
      var p = a ? S.missionProgress(a, m, !!s.result) : null, done = a && a.missions[m.id];
      return (done ? "✔ " : "□ ") + missionText(m) + progText(m, p) + "\n　報酬：" + rewardText(m.reward);
    }).join("\n");
  }

  function mockupDetail(id, def, s, items) {
    var screen = MOCKUP_SCREEN[id];
    var S = sim(), a = s.live || s.result, c = G.cal(), left = s.status === "active" ? s.end - S.state.day + 1 : s.start - S.state.day;
    var sellMission = def.missions.filter(function (m) { return m.type === "sell"; })[0], sold = a ? a.sold : 0, goal = sellMission ? sellMission.count : 0;
    var h = '<div class="evd-back" data-evd="close"></div><div class="evd evd-mockup ' + screen.layout + '" style="--mockup-image:url(../assets/events/' + screen.file + ')"><div class="mock-live">';
    h += '<span class="ml top-date">' + c.year + "年目 " + c.month + "月" + c.dom + "日(" + c.weekdayJa + ")</span>";
    h += '<span class="ml top-cash">' + fmtYen(S.state.cash) + "</span><span class=\"ml top-pop\">" + yen(S.state.reputation) + "</span><span class=\"ml top-rank\">" + storeRank(S.state.reputation) + "</span>";
    h += '<span class="ml event-range">' + G.cal(s.start).year + "年目<br>" + range(s) + "</span><span class=\"ml event-state\">" + (s.status === "active" ? "残り " : "開始まで ") + left + "日</span>";
    var rev = a ? a.revenue : 0, visitors = a ? a.visitors : 0, p0 = sellMission && a ? S.missionProgress(a, sellMission, !!s.result) : null;
    h += '<section class="ml-progress"><b>対象商品販売数 <strong>' + sold + (goal ? " / " + goal : "") + '食</strong></b><i class="mock-bar"><i style="width:' + (goal ? Math.min(100, sold / goal * 100) : 0) + '%"></i></i>';
    h += '<span>期間売上 ' + fmtYen(rev) + '　来客 ' + visitors + '人</span><small>' + (goal ? "次の報酬まで " + Math.max(0, goal - sold) + "食" : (s.status === "upcoming" ? "開催前です。告知とメニューを準備しましょう。" : STATUS_JA[s.status])) + '</small></section>';
    items.slice(0, 3).forEach(function (it, i) { h += '<span class="ml menu-price p' + i + '">' + (it.known ? yen(it.price) + "円" : "未統合") + "</span>"; });
    def.missions.slice(0, 3).forEach(function (m, i) {
      var p = a ? S.missionProgress(a, m, !!s.result) : null, done = a && a.missions[m.id];
      var val = progText(m, p);
      h += '<span class="ml mission-check m' + i + '">' + (done ? "✔" : "") + '</span><span class="ml mission-copy m' + i + '">' + esc(missionText(m) + " " + val) + '</span><span class="ml mission-reward m' + i + '">' + esc(rewardText(m.reward)) + '</span>';
    });
    var ef = def.effect;
    var effectValue = screen.layout === "mockup-spring" ? function (x) { return (x >= 0 ? "+" : "") + Math.round(x * 100); } : pct;
    h += '<span class="ml effect-value e1">' + effectValue(ef.item_bonus) + '</span><span class="ml effect-value e2">' + effectValue(ef.visitors + (s.announced ? S.EVENTS.announce.visitors : 0)) + '</span><span class="ml effect-value e3">+' + (ef.hype || 0) + '</span>';
    h += '<button class="mock-hit mock-back" data-evd="close" aria-label="戻る"></button><button class="mock-hit mock-edit" data-evd="edit" aria-label="イベントメニュー"></button><button class="mock-hit mock-cal" data-evd="cal" aria-label="カレンダー"></button>';
    h += '</div></div>';
    var d = $("#ev-detail"); d.innerHTML = h; d.classList.remove("hidden"); d.dataset.id = id;
    G.pause && G.pause(true);
  }

  /* ---------- EVT01 ---------- */
  var MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];
  function buildCalendar() {
    var S = sim(), st = S.state, c = G.cal(), y = c.year, sch = S.fairSchedule(y), f = featured();
    var h = '<div class="bg" style="background-image:url(placeholder/plate_events.jpg)"></div>';
    // header values
    h += '<div class="evh-date abs" ' + box(304, 20, 162, 58) + '><small>' + y + '年目</small><b>' + c.month + "月" + c.dom + "日<em>(" + c.weekdayJa + ")</em></b></div>";
    h += '<div class="evh-season abs" ' + box(470, 20, 86, 60) + '><i>' + ({ "春": "🌸", "夏": "🌻", "秋": "🍁", "冬": "⛄" }[c.season]) + "</i><b>" + c.season + "</b></div>";
    h += '<div class="evh-weather abs" ' + box(562, 24, 118, 56) + '><i>' + (st.weather === "雨" ? "🌧️" : "🌤️") + "</i><b>" + esc(st.weather) + "</b></div>";
    var rk = storeRank(st.reputation), stars = Math.max(0, Math.min(5, Math.round(st.reputation / 20)));
    h += '<div class="evh-rank abs" ' + box(704, 38, 206, 42) + '><b>' + rk + '</b><span>' + "★★★★★".slice(0, stars) + '<s>' + "★★★★★".slice(stars) + "</s></span></div>";
    h += '<div class="evh-num abs" ' + box(984, 36, 152, 38) + ">" + yen(st.cash) + "</div>";
    var ms = monthSales(0), prev = monthSales(1);
    h += '<div class="evh-sales abs" ' + box(1212, 32, 172, 50) + "><b>¥ " + yen(ms) + "</b><small>" + (prev ? "(前月比 " + pct(ms / prev - 1) + ")" : "(前月比 —)") + "</small></div>";
    var notes = st.events.notices.length;
    if (notes) h += '<div class="evh-badge abs" ' + box(1484, 10, 32, 30) + ">" + notes + "</div>";
    h += '<button class="hit abs" ' + box(1404, 10, 116, 74) + ' data-ev="notices" aria-label="お知らせ"></button>';
    h += '<button class="hit abs" ' + box(1538, 10, 112, 74) + ' data-ev="settings" aria-label="設定"></button>';
    h += '<div class="ev-yearpill abs" ' + box(598, 234, 168, 22) + ">" + y + "年目 4月〜翌年3月</div>";
    // left menu (baked) → hit areas
    [["dashboard", 216], ["recipe", 283], ["inventory", 350], ["staff", 418], ["map", 485], ["research", 552], ["events", 622], ["report", 702], ["@save", 770]].forEach(function (m) {
      h += '<button class="hit abs" ' + box(16, m[1], 208, 58) + ' data-ev-go="' + m[0] + '"></button>';
    });
    // calendar
    var X0 = 261, CW = 114.5;
    h += '<div class="ev-cal abs" ' + box(250, 262, 1398, 108) + ">";
    MONTHS.forEach(function (m, i) {
      var cur = m === c.month;
      h += '<div class="mh' + (cur ? " cur" : "") + '" style="left:' + (X0 - 250 + i * CW) + "px;width:" + (CW - 4) + 'px">' + m + "月</div>";
      if (cur) h += '<div class="marker" style="left:' + (X0 - 250 + i * CW + CW / 2 - 13) + 'px"></div>';
    });
    // names keep their line breaks (short_ja) and shrink so no line wraps inside the cell (icon about 25px + padding)
    function cellFont(name, w) { var ls = name.split("\n"), n = Math.max.apply(null, ls.map(function (l) { return l.length; })); return Math.max(10, Math.min(ls.length > 2 ? 14 : 16, Math.floor((w - 32) / n))); }
    var used = {};
    sch.forEach(function (s) {
      var mi = MONTHS.indexOf(s.def.trigger.calendar.month), span = s.def.trigger.calendar.days > 10 ? 2 : 1;
      if (used[mi]) return; used[mi] = 1;
      var t = theme(s.def), name = s.def.short_ja || s.def.name_ja;
      h += '<button class="cell st-' + s.status + (f && f.def.id === s.def.id ? " feat" : "") + '" data-ev-open="' + s.def.id + '" style="left:' + (X0 - 250 + mi * CW) + "px;width:" + (CW * span - 4) + "px;background:" + t.cell + ";color:" + t.ink + '">' +
        '<span class="ic">' + icon(s.def) + '</span><span class="nm" style="font-size:' + cellFont(name, CW * span - 4) + 'px">' + esc(name).replace(/\n/g, "<br>") + "</span>" + (s.status !== "upcoming" ? '<span class="tag">' + STATUS_JA[s.status] + "</span>" : "") + "</button>";
    });
    MONTHS.forEach(function (m, i) { if (!used[i]) h += '<div class="cell empty" style="left:' + (X0 - 250 + i * CW) + "px;width:" + (CW - 4) + 'px">—</div>'; });
    h += "</div>";
    // featured fair
    h += '<div class="ev-ribbon abs" ' + box(242, 382, 272, 40) + ">" + (f && f.status === "active" ? "開催中の注目イベント" : "次の注目イベント") + "</div>";
    if (f) h += featuredPanel(f);
    else h += '<div class="ev-feat abs" ' + box(240, 421, 1006, 415) + '><p class="none">今年の予定イベントはすべて終了しました。</p></div>';
    // upcoming list
    var up = schedule().filter(function (s) { return (!f || s.key !== f.key) && (s.status === "upcoming" || s.status === "pending_master") && s.end >= st.day; }).slice(0, 3);
    [438, 568, 698].forEach(function (top, i) {
      var s = up[i]; if (!s) return;
      var items = S.fairItems(s.def), art = items.filter(function (x) { return x.known; })[0] || items[0];
      h += '<button class="ev-up abs" ' + box(1272, top, 376, 114) + ' data-ev-open="' + s.def.id + '">' +
        '<div class="ttl"><span class="ic">' + icon(s.def) + "</span><b>" + esc(s.def.name_ja) + "</b>" + (s.def.sub_ja ? "<small>（" + esc(s.def.sub_ja) + "）</small>" : "") + "</div>" +
        '<div class="date">' + range(s) + "</div>" + '<div class="bonus">' + (s.status === "pending_master" ? "食材未統合" : "売上 " + pct(s.def.effect.item_bonus)) + "</div>" +
        '<p>' + esc(s.def.lead_ja) + "</p>" + itemArt(art) + "</button>";
    });
    // bottom buttons (baked art) → hit areas, dimmed when unavailable
    var canAnn = f && f.status === "upcoming" && !f.announced && st.phase === "PLANNING";
    var canCancel = f && (f.status === "upcoming" || f.status === "active") && st.phase === "PLANNING";
    h += '<button class="hit abs' + (canAnn ? "" : " off") + '" ' + box(466, 842, 390, 70) + ' data-ev="announce" title="' + (f && f.announced ? "告知済み" : "") + '"></button>';
    h += '<button class="hit abs' + (f ? "" : " off") + '" ' + box(870, 850, 242, 56) + ' data-ev="edit"></button>';
    h += '<button class="hit abs' + (canCancel ? "" : " off") + '" ' + box(1125, 852, 158, 54) + ' data-ev="cancel"></button>';
    if (f && f.announced) h += '<div class="ev-stamp abs" ' + box(760, 834, 110, 34) + ">告知済み</div>";
    var v = $("#view-events"); v.innerHTML = h; v.dataset.feat = f ? f.def.id : "";
  }
  function featuredPanel(s) {
    var S = sim(), def = s.def, t = theme(def), items = S.fairItems(def), live = s.live;
    var h = '<div class="ev-feat abs" ' + box(240, 421, 1006, 415) + ' style="--band:' + t.band + ";--ink:" + t.ink + '">';
    h += '<div class="band"></div><div class="kv">' + itemArt(items.filter(function (x) { return x.known; })[0] || items[0]) + "</div>";
    h += '<div class="title"><span class="ic">' + icon(def) + "</span><b>" + esc(def.name_ja) + "</b>" + (def.sub_ja ? "<small>（" + esc(def.sub_ja) + "）</small>" : "") + "</div>";
    h += '<p class="lead">' + esc(def.lead_ja) + "</p>";
    h += '<div class="info"><div class="row"><span class="lab">📅 開催期間</span><b>' + G.shortDate(s.start) + "〜<br>" + G.shortDate(s.end) + "</b></div>" +
      '<div class="row"><span class="lab">📈 売上ボーナス</span><b class="big">' + pct(def.effect.item_bonus) + "</b><small>（フェア対象商品）</small></div>" +
      '<div class="row ing"><span class="lab">🥬 必要な主な食材</span><ul>' + def.ingredients_ja.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>";
    var shown = items.slice(0, 3);
    h += '<div class="menu"><div class="mhd">👑 フェア限定／注目メニュー（全' + items.length + "品）</div>";
    shown.forEach(function (it, i) {
      h += '<div class="card" style="left:' + (8 + i * 222) + 'px">' + itemArt(it) + "<b>" + esc(it.name || it.id) + "</b>" +
        (it.known ? '<em>¥' + yen(it.price) + "</em><small>" + (it.onMenu ? "販売中" : "メニュー未登録（編集から追加）") + "</small>" : "<small>加古川食材マスター統合後に販売できます</small>") +
        (live && live.soldBy[it.id] ? '<span class="sold">期間販売 ' + live.soldBy[it.id] + "食</span>" : "") + "</div>";
    });
    h += "</div>";
    if (live) h += '<div class="prog">期間中 ' + live.byDay.length + "/" + (live.end - live.start + 1) + "日目・対象商品 " + live.sold + "食・売上 " + fmtYen(live.revenue) + "</div>";
    return h + "</div>";
  }

  function editFair(def) {
    var S = sim(), items = S.fairItems(def);
    var lines = items.map(function (it) { return (it.known ? (it.onMenu ? "✔ " : "□ ") : "× ") + (it.name || it.id) + (it.known ? "（¥" + yen(it.price) + "）" : "（食材マスター未統合）"); });
    var add = items.filter(function (it) { return it.known && !it.onMenu; });
    var acts = [["閉じる", null, "btn-cream"]];
    if (add.length) acts.push(["未登録の対象商品をメニューに追加", function () {
      var ok = [], ng = [];
      add.forEach(function (it) { var r = S.addToMenu(it.id); (r.ok ? ok : ng).push(it.name + (r.ok ? "" : r.reason === "equipment" ? "（設備不足: " + r.missing.map(function (e) { return App.JA_EQ[e] || e; }).join("・") + "）" : r.reason === "locked" ? "（研究で解放）" : "")); });
      G.notify(); App.toast(ok.length ? ok.join("・") + " を追加しました" : "追加できませんでした");
      if (ng.length) setTimeout(function () { App.modal("追加できなかった商品", ng.join("\n")); }, 50);
    }, "btn-red"]);
    App.modal("イベントを編集：" + def.name_ja, "フェア対象商品（✔販売中 □未登録 ×未統合）\n" + lines.join("\n"), acts);
  }

  function onClick(e) {
    var go = e.target.closest("[data-ev-go]");
    if (go) { var g = go.dataset.evGo; if (g === "@save") App.settings(); else if (g !== "events") App.show(g); return; }
    var op = e.target.closest("[data-ev-open]");
    if (op) { openDetail(op.dataset.evOpen); return; }
    var b = e.target.closest("[data-ev]"); if (!b) return;
    var k = b.dataset.ev, f = featured(), S = sim();
    if (k === "settings") App.settings();
    else if (k === "notices") showNotices(true);
    else if (!f) App.toast("対象のイベントがありません");
    else if (k === "announce") {
      if (f.announced) { App.toast("告知済みです"); return; }
      if (f.status !== "upcoming") { App.toast(f.status === "active" ? "開催中のイベントは告知できません" : "このイベントは告知できません（" + STATUS_JA[f.status] + "）"); return; }
      if (S.state.phase !== "PLANNING") { App.toast("告知は営業前（計画中）に行えます"); return; }
      App.confirm("イベント告知を実施", f.def.name_ja + "（" + range(f) + "）をチラシで告知します。\n費用 " + fmtYen(S.EVENTS.announce.cost_yen) + "（すぐに支払い）\n効果：開催期間の来客 " + pct(S.EVENTS.announce.visitors) + "（全体の需要補正は2倍まで）", "告知する", function () {
        var r = S.announceFair(f.def.id);
        App.toast(r.ok ? "告知しました" : r.reason === "cash" ? "資金が足りません" : "告知できませんでした"); G.notify(); buildCalendar();
      });
    } else if (k === "edit") editFair(f.def);
    else if (k === "cancel") {
      if (S.state.phase !== "PLANNING") { App.toast("中止は営業前（計画中）に行えます"); return; }
      App.confirm("イベントを中止", f.def.name_ja + "を中止しますか？\n" + (f.status === "active" ? "開催中のフェアはここで終了します。獲得済みの売上・報酬はそのまま残ります。" : "今年の開催を取りやめます。") + "\n告知費用は戻りません。", "中止する", function () {
        var r = S.cancelFair(f.def.id); App.toast(r.ok ? "中止しました" : "中止できませんでした"); G.notify(); buildCalendar();
      });
    }
  }

  /* ---------- EVT04–09 detail (portrait template, scaled into the stage) ---------- */
  function openDetail(id, start) {
    var S = sim(), def = S.eventDef(id); if (!def) return;
    var s = (start != null ? S.fairSchedule(G.cal(start).year).filter(function (x) { return x.def.id === id && x.start === start; })[0] : null) || schedule().filter(function (x) { return x.def.id === id && x.end >= S.state.day; })[0] || S.fairSchedule(curYear()).filter(function (x) { return x.def.id === id; })[0];
    var t = theme(def), items = S.fairItems(def), live = s.live, res = s.result;
    if (window.EVT_SLOTS && window.EVT_SLOTS[id]) { slotDetail(id, def, s, items); return; }
    if (MOCKUP_SCREEN[id]) { mockupDetail(id, def, s, items); return; }
    var left = s.status === "active" ? s.end - S.state.day + 1 : s.start - S.state.day;
    var scene = SCENE[def.id] || "kakogawa_riverside_fair_bg.png";
    var titleArt = def.id === "summer_burger_fair";
    var title = titleArt ? '<img src="assets/events/title_summer_burger_fair.svg" alt="' + esc(def.name_ja) + '">' : icon(def) + " " + esc(def.name_ja);
    var h = '<div class="evd-back" data-evd="close"></div><div class="evd" style="--band:' + t.band + ";--ink:" + t.ink + ";--scene-image:url(../assets/events/" + scene + ')">';
    h += '<div class="kv"><div class="tag">期間限定イベント</div><h2' + (titleArt ? ' class="title-art"' : '') + '>' + title + "</h2>" + (def.sub_ja ? "<h3>" + esc(def.sub_ja) + "</h3>" : "") + "<p>" + esc(def.lead_ja) + "</p>" +
      '<div class="period"><b>🕘 開催期間</b><span>' + G.cal(s.start).year + "年目 " + range(s) + "</span><em>" + (s.status === "active" ? "残り " + left + "日" : s.status === "upcoming" ? "開始まで " + left + "日" : STATUS_JA[s.status]) + "</em></div>" +
      '<div class="hero">' + itemArt(items.filter(function (x) { return x.known; })[0] || items[0]) + "</div>" +
      '<div class="board"><b>加古川の<br>おいしい食材</b><ul>' + def.ingredients_ja.map(function (x) { return "<li>✓ " + esc(x) + "</li>"; }).join("") + "</ul></div></div>";
    // progress + missions
    var a = live || res;
    h += '<div class="pnl prog"><div class="hd">🚩 イベント進行状況</div>' + (a ? "<div class=\"big\">対象商品 <b>" + a.sold + "</b> 食</div><div class=\"sub\">期間売上 " + fmtYen(a.revenue) + "・来客 " + a.visitors + "人（" + a.byDay.length + "日）</div>" : '<div class="sub">開催前です。告知とメニュー準備をしましょう。</div>') + "</div>";
    h += '<div class="pnl mis"><div class="hd">📋 イベントミッション</div>';
    def.missions.forEach(function (m) {
      var p = a ? S.missionProgress(a, m, !!res) : null, done = a && a.missions[m.id];
      var val = progText(m, p);
      var bar = p && m.type !== "revenue_ratio" && p.value != null ? '<i class="bar"><i style="width:' + Math.min(100, p.value / p.goal * 100) + '%"></i></i>' : "";
      h += '<div class="m' + (done ? " done" : "") + '"><span class="ck">' + (done ? "✔" : "") + "</span><div><b>" + missionText(m) + "</b><small>" + val + "</small>" + bar + '</div><em>' + esc(rewardText(m.reward)) + "</em></div>";
    });
    h += "</div>";
    h += '<div class="pnl menu"><div class="hd">🚩 期間限定メニュー</div>';
    items.slice(0, 3).forEach(function (it, i) { h += '<div class="card">' + itemArt(it) + "<b>" + esc(it.name || it.id) + "</b>" + (it.known ? "<em>" + yen(it.price) + "円</em>" : "<small>食材マスター未統合</small>") + "</div>"; });
    h += "</div>";
    var ef = def.effect;
    h += '<div class="pnl eff"><div class="hd">✨ イベント限定効果</div><div class="cells">' +
      '<div><i>🍴</i><span>対象メニューが<br>選ばれやすさ <b>' + pct(ef.item_bonus) + "</b></span></div>" +
      '<div><i>👥</i><span>お客さんの<br>来店数 <b>' + pct(ef.visitors + (s.announced ? S.EVENTS.announce.visitors : 0)) + "</b>" + (s.announced ? "<small>（告知込み）</small>" : "") + "</span></div>" +
      '<div><i>💗</i><span>対象メニューの<br>話題 <b>+' + (ef.hype || 0) + "</b></span></div></div></div>";
    h += '<div class="tabs"><button class="btn-cream back" data-evd="close">❮ もどる</button><button class="on">🏠 イベントトップ</button><button data-evd="edit">🍔 イベントメニュー</button><button data-evd="cal">📋 カレンダー</button></div>';
    h += "</div>";
    var d = $("#ev-detail"); d.innerHTML = h; d.classList.remove("hidden"); d.dataset.id = id;
    G.pause && G.pause(true);
  }
  function closeDetail() { $("#ev-detail").classList.add("hidden"); G.pause && G.pause(false); }

  /* ---------- EVT02 announcement modal (over the dimmed current screen) ---------- */
  var TITLE_ART = {}; // Codex title art (2172×724 RGBA) per fair
  ["spring_new_life", "egg_tomato_fair", "river_marche", "summer_burger_fair", "river_festival", "fig_fair", "autumn_fair", "katsumeshi_fes", "meat_offal_fes", "strawberry_fair", "spring_gourmet"].forEach(function (id) { TITLE_ART[id] = "assets/events/titles/" + id + "_title_wide.png"; });
  // placeholder lettering until Codex delivers the title art (tools/make_title_placeholders.py)
  var TITLE_PLACEHOLDER = []; // fairs whose title art is not delivered yet (tools/make_title_placeholders.py); all 11 have art now
  function evdBanner(kind, res) {
    var d = $("#ev-detail"); if (d.classList.contains("hidden")) return;
    var h = '<img class="evd-banner ' + kind + '" src="placeholder/banner_' + kind + '.png" alt="' + (kind === "announce" ? "地域イベント発生！" : "イベント結果レポート") + '">';
    if (kind === "result" && res) {
      var done = res.missionResults.filter(function (m) { return m.done; }).length;
      h += '<div class="evd-sum"><div><span>総売上</span><b>' + yen(res.revenue) + '<small>円</small></b></div><div><span>対象商品の販売</span><b>' + yen(res.sold) + '<small>食</small></b></div><div><span>来店客数</span><b>' + yen(res.visitors) + '<small>人</small></b></div><div><span>ミッション達成</span><b>' + done + " / " + res.missionResults.length + "</b></div></div>";
    }
    d.insertAdjacentHTML("afterbegin", '<div class="evd-dim"></div>');
    d.insertAdjacentHTML("beforeend", h);
  }
  function hasScreen(kind, id) { var e = window.BURGER_MASTER.eventScreens || {}; return (e[kind] || []).indexOf(id) >= 0; }
  var ANNOUNCE_ROWS = { fig_fair: { x: 503, w: 19, h: 20, ys: [610, 649, 688, 727] }, meat_offal_fes: { x: 503, w: 19, h: 20, ys: [603, 629, 655, 681, 707, 733] } };
  function announceModal(n) {
    var S = sim(), def = S.eventDef(n.id), s = schedule().filter(function (x) { return x.def.id === n.id && x.start === n.start; })[0] || S.fairSchedule(G.cal(n.start).year).filter(function (x) { return x.def.id === n.id; })[0];
    var items = S.fairItems(def), a = s.live, m0 = def.missions.filter(function (m) { return m.type === "sell"; })[0] || def.missions.filter(function (m) { return PROG_KIND[m.type]; })[0];
    // plate = the 12_ mockup panel (character, frame, banner, labels, buttons); coordinates below are stage px
    // the fair's own announce image (Codex, layout of mockup 12, numbers left blank) is used as-is: only numbers and states are drawn.
    // Without it the shared plate (12 with the title / art / texts painted out) is a fallback marked 仮画像.
    var full = hasScreen("announce", def.id);
    // no per-fair announce image yet: the fair's own detail screen (its mockup, title as drawn, numbers live) with the
    // 12_ banner beside it, instead of the shared plate with the title / art painted out (user rule 2026-11-30)
    if (!full && !window.__EVT_SHARED_PLATE) { openDetail(def.id, s.start); evdBanner("announce"); return; }
    var h = '<div class="eva-dim"></div>' + (full ? '<img class="eva-full" src="assets/events/announce/' + def.id + '.png" alt="">' : '<img class="eva-plate" src="placeholder/plate_event_announce.png" alt=""><i class="ph-tag eva-ph" title="このフェア専用の告知画像が未納品のため、共通の下地に文字を重ねて仮表示しています">仮画像</i>');
    // title: the event's transparent title art when Codex has delivered one (mockup 21 lettering), else the name shrunk to fit 556px
    var tArt = TITLE_ART[def.id] || (TITLE_PLACEHOLDER.indexOf(def.id) >= 0 ? "placeholder/titles/" + def.id + ".png" : null), tFs = Math.min(84, Math.floor(556 / Math.max(1, def.name_ja.length)) + 3);
    // per-fair image: the title is drawn; the state goes into the blank red plate under it (x546–920, y256–300)
    if (full) h += '<div class="eva-state abs" ' + box(556, 254, 356, 46) + ">" + (s.status === "active" ? "開催中" : STATUS_JA[s.status]) + "</div>";
    else h += '<div class="eva-title abs" ' + box(410, 140, 556, 180) + ">" + (tArt && !TITLE_ART[def.id] ? '<i class="ph-tag" title="正式な題字画像が未納品のため仮表示しています">仮画像</i>' : "") + (tArt ? '<b class="art"><img' + (TITLE_ART[def.id] ? "" : ' class="ph"') + ' src="' + tArt + '" alt="' + esc(def.name_ja) + '"></b>' : '<b style="font-size:' + tFs + 'px">' + esc(def.name_ja) + "</b>") + "<em>" + (s.status === "active" ? "開催中" : STATUS_JA[s.status]) + "</em></div>";
    if (!full) h += '<div class="eva-bubble abs" ' + box(88, 286, 152, 154) + ">" + esc(def.lead_ja) + "</div>";
    if (!full) h += '<div class="eva-hero abs" ' + box(500, 346, 580, 250) + ">" + itemArt(items.filter(function (x) { return x.known; })[0] || items[0]) + "</div>";
    h += '<div class="eva-per abs" ' + box(1166, 192, 360, 44) + ">" + range(s) + "</div>";
    h += '<div class="eva-bonus abs" ' + box(1206, 318, 132, 52) + ">" + pct(def.effect.item_bonus) + "</div>";
    h += '<div class="eva-vis abs" ' + box(1424, 320, 124, 44) + ">" + (def.effect.visitors ? "（期間中は<br>来客数 " + pct(def.effect.visitors) + "）" : "（来客数の<br>補正なし）") + "</div>";
    if (!full) h += '<div class="eva-tg abs" ' + box(1128, 424, 444, 132) + ">" + items.slice(0, 4).map(function (it) { return "<div>" + itemArt(it) + "<span>" + esc(it.name || it.id) + (it.known ? "" : "<small>（未統合）</small>") + "</span></div>"; }).join("") + "</div>";
    // per-fair announce images list every mission; fig (4) and meat (6) use Codex's own row boxes (coordination 20:39)
    var rowBox = full && ANNOUNCE_ROWS[def.id], rows = rowBox ? rowBox.ys : [602, 654, 706];
    rows.forEach(function (y, i) {
      var m = def.missions[i]; if (!m) return;
      var done = a && a.missions[m.id];
      // long texts shrink to fit one line (digits are drawn 1.24× larger); at the 14px floor they wrap as one text block
      var mt = missionText(m), mfs = Math.max(14, Math.min(21, Math.floor(280 / (mt.length + (mt.match(/\d/g) || []).length * .3 + (done ? 2 : 0)))));
      if (full) { if (done) h += rowBox ? '<div class="eva-done sm abs" ' + box(rowBox.x - 3, y - 6, rowBox.w + 10, rowBox.h + 10) + ">✔</div>" : '<div class="eva-done abs" ' + box(500, y, 40, 44) + ">✔</div>"; return; }
      h += '<div class="eva-mt abs' + (done ? " done" : "") + '" ' + box(546, y, 296, i === 2 ? 52 : 44) + ' style="font-size:' + mfs + 'px"><span>' + mt.replace(/(\d+%?)/g, "<em>$1</em>") + (done ? " ✔" : "") + "</span></div>";
      // mockup 12: icon + kind (brown) over value (red) inside each reward pill
      var rp = rewardParts(m.reward), r0 = rp[0] || { icon: "bonus", k: "報酬", v: "" };
      h += '<div class="eva-rw abs" ' + box(920, y, 258, i === 2 ? 50 : 42) + ' title="' + esc(rewardText(m.reward)) + '"><img src="placeholder/rw_' + r0.icon + '.png" alt=""><span><small>' + esc(r0.k) + "</small>" + esc([r0.v].concat(rp.slice(1).map(function (p) { return p.k + " " + p.v; })).join("・")) + "</span></div>";
    });
    // 現在の進行状況: the first sell mission, else the first countable one (fairs without a sell mission, e.g. sell_kinds)
    if (m0) {
      var pk = PROG_KIND[m0.type], pp = a ? S.missionProgress(a, m0, false) : { value: 0, goal: m0.count || m0.target || 0 }, pg = pp.goal || 1;
      var big = m0.type === "revenue", pv = big ? yen(pp.value) : pp.value, pgs = big ? yen(pp.goal) : pp.goal;
      h += '<div class="eva-prog abs' + (big ? " big" : "") + '" ' + box(1222, 634, 328, 108) + "><span>" + pk[0] + "</span><b><em>" + pv + "</em> / " + pgs + pk[1] + '</b><i class="bar"><i style="width:' + Math.min(100, pp.value / pg * 100) + '%"></i></i></div>';
    }
    // fewer than 3 missions: the unused mockup rows are covered with one note instead of empty pills
    if (!full && def.missions.length < 3) {
      var ny = [602, 654, 706][def.missions.length];
      h += '<div class="eva-none abs" ' + box(484, ny - 6, 704, 762 - ny) + ">このフェアのミッションは" + def.missions.length + "つです</div>";
    }
    h += '<button class="hit abs" ' + box(374, 772, 572, 98) + ' data-eva="go" aria-label="イベント会場へ"></button><button class="hit abs" ' + box(990, 786, 308, 68) + ' data-eva="later" aria-label="あとで確認"></button>';
    var d = $("#ev-announce"); d.innerHTML = h; d.classList.remove("hidden"); d.dataset.id = def.id;
    // long periods (e.g. 10月10日〜11月4日) shrink to stay inside the 開催期間 box
    var per = d.querySelector(".eva-per"), pfs = 28;
    while (per && per.scrollWidth > per.clientWidth && pfs > 16) per.style.fontSize = --pfs + "px";
    // mission texts: shrink until one line (a one-line span is about 1.5× its font size high); at 14px they wrap
    // (rows 1–2 are one line in mockup 12; the taller row 3 takes two lines, so it starts at 21px and only has to fit its box)
    // row 3 first tries one line down to 18px (avoids a lone character on line two), then two lines from 21px.
    d.querySelectorAll(".eva-mt").forEach(function (el, i) {
      var sp = el.firstChild, fs = parseFloat(el.style.fontSize) || 21;
      if (!sp) return;
      if (i === 2) {
        fs = 21; el.style.fontSize = fs + "px";
        while (sp.offsetHeight > fs * 1.6 && fs > 18) el.style.fontSize = --fs + "px";
        if (sp.offsetHeight <= fs * 1.6) return;
        fs = 21; el.style.fontSize = fs + "px";
        while (sp.offsetHeight > el.clientHeight + 2 && fs > 14) el.style.fontSize = --fs + "px";
        return;
      }
      while (sp.offsetHeight > fs * 1.6 && fs > 14) el.style.fontSize = --fs + "px";
    });
    // reward pills: kind + value must stay inside the pill
    d.querySelectorAll(".eva-rw").forEach(function (el) {
      var sp = el.querySelector("span"), fs = 16;
      while (sp && sp.scrollHeight > el.clientHeight + 1 && fs > 11) { fs--; sp.style.fontSize = fs + "px"; sp.firstChild.style.fontSize = (fs - 1) + "px"; }
    });
    G.pause && G.pause(true);
  }
  function closeAnnounce() { $("#ev-announce").classList.add("hidden"); G.pause && G.pause(false); }
  // a new game or a loaded save replaces the simulation: an announcement of the old game must not stay on screen
  var annSim = null;
  G.on(function (s) { if (s !== annSim) { annSim = s; var d = $("#ev-announce"); if (d && !d.classList.contains("hidden")) closeAnnounce(); } });

  /* ---------- EVT03 result report ---------- */
  var lastResult = null;
  function buildResult(res) {
    res = res || lastResult; if (!res) { var hs = sim().state.events.history; res = hs[hs.length - 1]; }
    if (!res) { App.show("events"); return; }
    lastResult = res;
    var S = sim(), st = S.state, def = S.eventDef(res.id), c = G.cal(), items = S.fairItems(def);
    // the fair's own result image (Codex, layout of mockup 13, numbers / ranking / TOP3 interiors blank) is used as-is
    var full = hasScreen("result", def.id);
    var h = '<div class="bg" style="background-image:url(' + (full ? "assets/events/result/" + def.id + ".png" : "placeholder/plate_event_result.jpg") + ')"></div>' + (full ? "" : '<i class="ph-tag er-ph" title="このフェア専用の結果画像が未納品のため、共通の下地に文字を重ねて仮表示しています">仮画像</i>');
    h += '<div class="er-season abs" ' + box(330, 10, 204, 46) + "><b>" + c.season + "</b><i>" + ({ "春": "🌸", "夏": "🌻", "秋": "🍁", "冬": "⛄" }[c.season]) + "</i><span>" + c.year + "年目</span></div>";
    h += '<div class="er-date abs" ' + box(548, 12, 238, 42) + ">📅 " + c.month + "月" + c.dom + "日（" + c.weekdayJa + "）</div>";
    h += '<div class="er-val abs" ' + box(948, 14, 200, 40) + ">" + yen(st.cash) + "<small>円</small></div>";
    h += '<div class="er-val abs" ' + box(1272, 14, 160, 40) + ">" + Math.round(st.reputation) + "<small> 評判</small></div>";
    h += '<div class="er-val abs" ' + box(1556, 14, 100, 40) + ">" + (1 + st.chain.branches.length) + "<small>店舗</small></div>";
    // the fair's title art (same lettering as its announcement); without art the name shrinks to fit the 520px box
    if (!full) h += '<div class="er-name abs" ' + box(440, 196, 520, 104) + ' style="color:' + theme(def).ink + ";font-size:" + Math.min(70, Math.floor(520 / Math.max(1, def.name_ja.length))) + 'px">' +
      (TITLE_ART[def.id] ? '<img src="' + TITLE_ART[def.id] + '" alt="' + esc(def.name_ja) + '">' : esc(def.name_ja)) + "</div>";
    h += '<div class="er-kind abs" ' + box(286, 196, 220, 34) + ">地域イベント（" + (res.cancelled ? "中止" : "終了") + "）</div>";
    h += '<div class="er-per abs" ' + box(1084, 198, 350, 30) + ">" + range(res) + "（" + res.byDay.length + "日間）</div>";
    if (!full) h += '<div class="er-lead abs" ' + box(1000, 234, 456, 56) + ' title="' + esc(def.lead_ja) + '">' + esc(def.lead_ja) + "</div>";
    var bonusRev = res.byDay.reduce(function (s2, d) { return s2 + d.revenue; }, 0) - (res.baseline ? res.baseline.revenue * res.byDay.length : 0);
    var visRatio = res.baseline && res.baseline.visitors ? res.visitors / (res.baseline.visitors * res.byDay.length) - 1 : null;
    // 売上TOP3: by the money actually charged during the fair (res.yenBy); saves from before yenBy fall back to count × price.
    // Items that sold nothing are not ranked.
    var priceOf = function (id) { return (st.menu.filter(function (m) { return m.id === id; })[0] || {}).price || (items.filter(function (x) { return x.id === id; })[0] || {}).price || 0; };
    var yenOf = function (id) { return res.yenBy && res.yenBy[id] != null ? res.yenBy[id] : (res.soldBy[id] || 0) * priceOf(id); };
    var top = Object.keys(res.soldBy).filter(function (id) { return res.soldBy[id] > 0; }).sort(function (x, y) { return yenOf(y) - yenOf(x) || res.soldBy[y] - res.soldBy[x]; });
    var contrib = res.sold * 10 + res.missionResults.filter(function (m) { return m.done; }).length * 100;
    h += '<div class="er-total abs" ' + box(470, 352, 340, 58) + ">" + yen(res.revenue) + "</div>";
    h += '<div class="er-rows abs" ' + box(598, 426, 262, 140) + ">" +
      "<div>" + (res.baseline ? (bonusRev >= 0 ? "+" : "−") + yen(Math.abs(bonusRev)) + " 円" : "—（比較基準なし）") + "</div>" +
      "<div>" + yen(res.visitors) + " 人 <small>" + (visRatio == null ? "" : "（通常比 " + pct(visRatio) + "）") + "</small></div>" +
      "<div>" + (top[0] ? esc(App.menuName(top[0])) : "—") + "</div>" +
      "<div>" + yen(contrib) + " pt</div></div>";
    // chart: daily revenue during the fair vs. baseline (pre-fair 7-day average)
    var max = Math.max.apply(null, res.byDay.map(function (d) { return d.revenue; }).concat([res.baseline ? res.baseline.revenue : 0, 1]));
    var n = res.byDay.length, gw = 300 / Math.max(1, n);
    h += '<div class="er-chart abs" ' + box(890, 380, 350, 180) + '><div class="lg"><i class="a"></i>通常営業（開催前7日平均）<br><i class="b"></i>' + esc(def.name_ja) + "（今回）</div>";
    res.byDay.forEach(function (d, i) {
      var bh = d.revenue / max * 72, base = res.baseline ? res.baseline.revenue / max * 72 : 0; // 72px keeps the tallest bar 8px under the legend
      h += '<i class="col a" style="left:' + (40 + i * gw + gw * .12) + "px;width:" + gw * .34 + "px;height:" + base + 'px"></i><i class="col b" style="left:' + (40 + i * gw + gw * .5) + "px;width:" + gw * .34 + "px;height:" + bh + 'px"></i><span class="x" style="left:' + (40 + i * gw) + "px;width:" + gw + 'px">' + (i + 1) + (n <= 7 ? "日目" : "日") + "</span>";
    });
    h += "</div>";
    if (res.baseline) h += '<div class="er-bubble abs" ' + box(1146, 344, 92, 62) + ">売上<br>" + pct(res.revenue / res.byDay.length / res.baseline.revenue - 1) + "</div>";
    /* contribution ranking with competitors (M3): a rival earns 10 pt per order it completed during the fair, scaled by the
       share of our own orders that were fair items (rivals sell the same kinds of items); missions are ours only */
    var hist = st.chain.history.filter(function (x) { return x.day >= res.start && x.day <= res.endedDay; }), ownDone = 0, rivDone = {};
    hist.forEach(function (x) { x.stores.forEach(function (p) { if (p[0].indexOf("rival_") === 0) rivDone[p[0]] = (rivDone[p[0]] || 0) + p[1]; else ownDone += p[1]; }); });
    var fairShare = ownDone >= 20 ? Math.min(1, res.sold / ownDone) : .25; // too few own orders to measure: assume a quarter are fair items
    var rank = [{ name: G.storeName() + (st.chain.branches.length ? "ほか自社" + (1 + st.chain.branches.length) + "店" : ""), pt: contrib, own: true }].concat(st.chain.rivals.filter(function (r) { return rivDone[r.id]; }).map(function (r) {
      return { name: r.name_ja, pt: Math.round(rivDone[r.id] * fairShare) * 10 };
    })).sort(function (x, y) { return y.pt - x.pt; });
    var ownAt = rank.findIndex(function (x) { return x.own; }), shown = rank.slice(0, 2);
    if (ownAt >= 2) shown = [rank[0], rank[ownAt]];
    if (full) { // the plate prints three rows with medals 1–3: fill names and points there; an own rank below 3rd takes row 3 and swaps only the medal's number
      var rows3 = rank.slice(0, 3); if (ownAt >= 3) rows3[2] = rank[ownAt];
      [391, 442, 487].forEach(function (cy, i) {
        var x = rows3[i]; if (!x) return; var at = rank.indexOf(x) + 1;
        if (at !== i + 1) h += '<i class="er-medal abs" ' + box(1294, cy - 17, 34, 34) + ">" + at + "</i>";
        h += '<div class="er-rrow abs' + (x.own ? " own" : "") + '" ' + box(1342, cy - 18, 290, 36) + "><span>" + esc(x.name) + "</span><em>" + yen(x.pt) + " pt</em></div>";
      });
    } else h += '<div class="er-rank abs" ' + box(1290, 366, 350, 150) + ">" + shown.map(function (x) {
      var at = rank.indexOf(x) + 1;
      return '<div class="r' + (x.own ? " first" : "") + '"><b>' + at + "位</b><span>" + esc(x.name) + "</span><em>" + yen(x.pt) + " pt</em></div>";
    }).join("") + "</div>";
    h += '<div class="er-ach abs" ' + box(1296, 524, 334, 46) + ">ミッション達成 " + res.missionResults.filter(function (m) { return m.done; }).length + " / " + res.missionResults.length + "</div>";
    // top 3 event menu
    var cards = top;
    [[330, 640, 440], [784, 640, 396], [1190, 640, 404]].forEach(function (p, i) {
      var id = cards[i];
      if (!id) { h += '<div class="er-card empty abs" ' + box(p[0], p[1], p[2], 176) + ">" + (i + 1) + "位 — ランク外<br><small>売上のある対象商品は" + top.length + "品です</small></div>"; return; }
      var it = items.filter(function (x) { return x.id === id; })[0] || { id: id, known: true, category: S.itemCategory(id) };

      h += '<div class="er-card abs" ' + box(p[0], p[1], p[2], 176) + ">" + itemArt(it) + '<i class="er-rk r' + (i + 1) + '">' + (i + 1) + '<small>位</small></i><b class="nm">' + esc(App.menuName(id)) + '</b><div class="kv k1"><span>販売数</span><em>' + yen(res.soldBy[id] || 0) + " 個</em></div><div class=\"kv k2\"><span>売上</span><em>" + yen(yenOf(id)) + " 円</em></div></div>";
    });
    if (!full) h += '<div class="er-voice abs" ' + box(30, 640, 260, 170) + ">" + (res.cancelled ? "フェアは中止しました。<br>次の機会にまた挑戦しましょう！" : '<span class="nm">' + esc(def.name_ja) + "、</span>" + (res.missionResults.some(function (m) { return m.done; }) ? "大成功です！" : "おつかれさまでした！") + "<br>加古川の魅力を<br>届けられましたね！") + "</div>";
    h += '<button class="hit abs" ' + box(214, 850, 332, 70) + ' data-er="detail"></button><button class="hit abs" ' + box(584, 848, 462, 74) + ' data-er="next"></button><button class="hit abs" ' + box(1084, 848, 372, 74) + ' data-er="normal"></button>';
    var root = $("#view-event-result"); root.innerHTML = h;
    var vn = root.querySelector(".er-voice .nm"), vfs = 20;
    while (vn && vn.scrollWidth > 224 && vfs > 12) vn.style.fontSize = --vfs + "px";
  }

  /* ---------- notices (fired by the simulation; showing or skipping them never changes effects) ---------- */
  function showNotices(manual) {
    var S = sim(), n = S.takeNotice();
    if (!n) { if (manual) App.toast("新しいお知らせはありません"); return false; }
    if (n.type === "announce") announceModal(n);
    else if (n.type === "ending") App.modal("🏆 地域No.1 達成", n.message_ja, [["経営を続ける", null, "btn-red"]]);
    else if (n.type === "gameover") { if (App.game.gameOverModal) App.game.gameOverModal(); }
    else if (n.type === "result") {
      var r = S.state.events.history.filter(function (h) { return h.id === n.id && h.start === n.start; })[0]; lastResult = r;
      // no per-fair result image yet: the fair's detail screen in its final state with the 13_ ribbon beside it
      if (!hasScreen("result", n.id) && !window.__EVT_SHARED_PLATE) { openDetail(n.id, n.start); evdBanner("result", r); }
      else App.show("event-result");
    }
    else { var d = S.eventDef(n.id); App.toast(n.message_ja || (d ? d.name_ja + "：" + d.message_ja : n.id)); if (!manual) setTimeout(function () { showNotices(false); }, 400); }
    G.notify();
    return true;
  }
  App.eventNotices = showNotices;
  App.itemArt = itemArt;

  App.init.push(function () {
    var stage = document.getElementById("stage") || document.body;
    ["view-events", "view-event-result"].forEach(function (id) { if (!document.getElementById(id)) { var s = document.createElement("section"); s.id = id; s.className = "screen view hidden"; document.getElementById("toast").before(s); } });
    ["ev-detail", "ev-announce"].forEach(function (id) { var d = document.createElement("div"); d.id = id; d.className = "hidden"; document.getElementById("toast").before(d); });
    void stage;
    $("#view-events").addEventListener("click", onClick);
    $("#ev-detail").addEventListener("click", function (e) {
      var b = e.target.closest("[data-evd]"); if (!b) return;
      var id = $("#ev-detail").dataset.id;
      if (b.dataset.evd === "close") closeDetail();
      else if (b.dataset.evd === "edit") editFair(sim().eventDef(id));
      else if (b.dataset.evd === "cal") { closeDetail(); App.show("events"); }
      else if (b.dataset.evd === "go") { closeDetail(); var to = b.dataset.goTo; if (to === "@settings") App.settings(); else App.show(to); }
      else if (b.dataset.evd === "missions") App.modal("イベントミッション：" + sim().eventDef(id).name_ja, missionList(sim().eventDef(id)));
      else if (b.dataset.evd === "rewards") App.modal("報酬一覧：" + sim().eventDef(id).name_ja, sim().eventDef(id).missions.map(function (m) { return "・" + missionText(m) + "\n　→ " + rewardText(m.reward); }).join("\n"));
      else if (b.dataset.evd === "soon") App.toast("この機能は準備中です");
    });
    $("#ev-announce").addEventListener("click", function (e) {
      var b = e.target.closest("[data-eva]"); if (!b) return;
      var id = $("#ev-announce").dataset.id; closeAnnounce();
      if (b.dataset.eva === "go") { App.show("events"); openDetail(id); }
      else App.toast("お知らせ（イベント画面の🔔）からいつでも確認できます");
    });
    $("#view-event-result").addEventListener("click", function (e) {
      var b = e.target.closest("[data-er]"); if (!b) return;
      var k = b.dataset.er;
      if (k === "detail") openDetail(lastResult.id);
      else if (k === "next") App.show("events");
      else App.show("dashboard");
    });
    App.onShow.events = buildCalendar;
    App.onShow["event-result"] = function () { buildResult(); };
    G.on(function () { if (!$("#view-events").classList.contains("hidden")) buildCalendar(); });
  });
})();
