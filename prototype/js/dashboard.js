/* UI02 経営トップ（店舗）— 06_store_dashboard.png. Plate = mockup art with text painted out.
   All values are read from the M2 simulation (js/game.js → sim.js). */
(function () {
  "use strict";
  var $ = App.$, esc = App.esc, fmtYen = App.fmtYen, box = App.box;
  function tx(x, y, w, h, html, cls, style) { return '<div class="tx abs ' + (cls || "") + '" ' + box(x, y, w, h).replace('"', '"' + (style ? style + ";" : "")) + ">" + html + "</div>"; }
  App.tx = tx;
  var SVG = {
    cal: '<svg viewBox="0 0 40 40"><g fill="#3b2414"><rect x="5" y="8" width="30" height="27" rx="3" fill="none" stroke="#3b2414" stroke-width="3"/><rect x="5" y="8" width="30" height="7"/><rect x="11" y="4" width="3" height="8" rx="1.5"/><rect x="26" y="4" width="3" height="8" rx="1.5"/><rect x="10" y="19" width="5" height="4"/><rect x="18" y="19" width="5" height="4"/><rect x="26" y="19" width="5" height="4"/><rect x="10" y="26" width="5" height="4"/><rect x="18" y="26" width="5" height="4"/></g></svg>',
    chart: '<svg viewBox="0 0 40 40"><g fill="#3b2414"><rect x="6" y="22" width="5" height="12"/><rect x="14" y="16" width="5" height="18"/><rect x="22" y="10" width="5" height="24"/><rect x="30" y="4" width="5" height="30"/><rect x="3" y="34" width="34" height="2.5"/></g></svg>',
    mega: '<svg viewBox="0 0 40 40"><g fill="#3b2414"><path d="M5 16h6l16-9v26l-16-9H5z"/><path d="M11 24l3 10h5l-3-10z"/><path d="M31 14l5-3M32 20h5M31 26l5 3" stroke="#3b2414" stroke-width="2.6" stroke-linecap="round"/></g></svg>',
    people: '<svg viewBox="0 0 40 40"><g fill="#3b2414"><circle cx="20" cy="12" r="6"/><circle cx="9" cy="15" r="4.5"/><circle cx="31" cy="15" r="4.5"/><path d="M10 34c0-7 4.5-11 10-11s10 4 10 11z"/><path d="M1 32c0-5 3-8 7.5-8 1.7 0 3 .4 4 1-2 2-3.3 4.6-3.6 7z"/><path d="M39 32c0-5-3-8-7.5-8-1.7 0-3 .4-4 1 2 2 3.3 4.6 3.6 7z"/></g></svg>',
    tools: '<svg viewBox="0 0 40 40"><g fill="#3b2414"><path d="M7 31 22 16l3 3L10 34z"/><path d="M24 6a8 8 0 0 0-1 9l-2 2 3 3 2-2a8 8 0 0 0 9-1l-5-1-1-4 4-4a8 8 0 0 0-9-2z"/><path d="M8 6l4 1 12 12-2 2L10 9z"/><path d="M27 24l9 9-3 3-9-9z"/></g></svg>',
    fork: '<svg viewBox="0 0 40 40"><g fill="#fff4dc"><path d="M9 4h2v11a2.5 2.5 0 0 0 1.2 2V36a2.5 2.5 0 0 1-5 0V17A2.5 2.5 0 0 0 8.8 15V4z"/><rect x="5" y="4" width="2" height="10" rx="1"/><rect x="13" y="4" width="2" height="10" rx="1"/><path d="M27 4c4 0 6 5 6 11 0 4-2 5.5-3.5 6V36a2.5 2.5 0 0 1-5 0V4.6c.8-.4 1.6-.6 2.5-.6z"/></g></svg>'
  };
  App.SVG = SVG;
  var STOCK_KEYS = [["ビーフパティ", "beef_patty"], ["レタス", "lettuce"], ["トマト", "tomato"], ["チーズ", "cheddar"], ["バンズ", "bun_plain_top"]];
  var TOPS = [218, 299, 380, 470, 564, 646], HTS = [74, 74, 79, 80, 70, 90];
  var JA_EQ = { register: "レジ", grill: "グリル", fryer: "フライヤー", toaster: "トースター", worktop: "作業台", fridge: "冷蔵庫", freezer: "冷凍庫", drink_machine: "ドリンク機", blender: "ブレンダー", soup_warmer: "スープ保温器", oven: "オーブン", packaging: "包装台", seats: "席セット(4席)" };
  App.JA_EQ = JA_EQ;

  function menuName(sim, id) { var r = sim.getRecipe(id) || sim.getSet(id); return r ? r.name_ja : id; }
  App.menuName = function (id) { return menuName(App.game.sim, id); };
  function thumb(sim, id) {
    var cat = sim.itemCategory(id);
    if (cat === "set") return '<img src="placeholder/db_set.png" alt="">';
    if (cat === "burger") return '<img src="placeholder/db_burger.png" alt="">';
    if (id.indexOf("fries") >= 0) return '<img src="placeholder/db_fries.png" alt="">';
    return "<span>" + ({ drink: "🥤", dessert: "🍨", side: "🍗" }[cat] || "🍔") + "</span>";
  }
  function todaySales(sim) {
    var rev = 0, n = 0, cogs = 0, pack = 0;
    sim.state.orders.forEach(function (o) {
      if (o.status !== "completed") return;
      rev += o.price; n++; cogs += o.cost;
      pack += sim.components(o.menuId).reduce(function (s, rid) { return s + (sim.getRecipe(rid).packaging_cost_yen || 0); }, 0);
    });
    return { rev: rev, n: n, cogs: Math.round(cogs + pack) };
  }
  function costsSoFar(sim) {
    var S = sim.state, ev = S.ledger.filter(function (e) { return e.day === S.day; });
    function sum(t) { return -ev.filter(function (e) { return e.type === t; }).reduce(function (s, e) { return s + e.profit; }, 0); }
    if (S.phase === "REPORT") { var r = S.reports[S.reports.length - 1]; return [["食材仕入れ", r.cogs], ["人件費", r.wages], ["賃料", r.rent], ["光熱費", r.utilities], ["その他", r.waste]]; }
    var hours = Math.max(0, Math.min(S.sec, sim.store.close_sec) - sim.store.open_sec) / 3600;
    var wages = S.phase === "PLANNING" ? 0 : Math.round(S.staff.reduce(function (s, st) { return s + st.wage; }, 0) * hours);
    return [["食材仕入れ", todaySales(sim).cogs], ["人件費", wages], ["賃料", sum("rent")], ["光熱費", sum("utilities")], ["その他", sum("waste") + sum("expired")]];
  }

  function build() {
    var h = '<img class="plate" style="top:62px;height:879px" src="placeholder/plate_dashboard.jpg" alt="">';
    h += tx(94, 78, 210, 44, '<span id="db-store"></span>', "w", "font-size:33px;font-weight:900;text-shadow:0 2px 2px rgba(0,0,0,.6)");
    h += tx(334, 84, 190, 34, '<span id="db-phase" style="font-size:22px"></span><span id="db-phase2" style="font-size:15px"></span>', "w c");
    h += tx(586, 82, 76, 36, '<span id="db-clock"></span>', "w", "font-size:27px");
    h += tx(732, 82, 236, 36, '来店客　<b id="db-visitors" style="font-size:26px">0</b><span style="font-size:20px">人</span><span style="font-size:15px">（予測 <span id="db-forecast">0</span>人）</span>', "w", "font-size:19px");
    h += tx(1034, 82, 90, 36, '評判　<b id="db-rep" style="font-size:26px">50</b>', "w", "font-size:19px");
    h += '<div class="gbar abs" ' + box(1126, 94, 104, 13) + '><i id="db-repbar"></i></div>';
    h += tx(1298, 82, 118, 36, '店舗ランク <b id="db-rank" style="font-size:28px;color:#ffd35a;margin-left:6px">C</b>', "w", "font-size:16px");
    h += tx(1486, 82, 172, 36, '資金 <b style="font-size:23px;margin-left:8px" data-bind="cash"></b>', "w", "font-size:19px");
    h += tx(68, 160, 160, 36, "販売メニュー", "hd", "font-size:26px");
    h += '<button class="pill-btn abs" ' + box(242, 162, 78, 32) + ' data-go="recipe">✎ 編集</button>';
    h += '<div id="db-menu"></div>';
    h += '<button class="btn-cream abs" ' + box(40, 762, 258, 44).replace('"', '"font-size:22px;border-radius:22px;box-shadow:0 0 0 2px #c9a46b,0 2px 3px rgba(0,0,0,.3);') + ' data-go="products">＋ メニューを追加</button>';
    h += tx(414, 616, 150, 34, '在庫 <small>(主要食材)</small>', "hd", "font-size:21px");
    h += '<button class="pill-btn abs" ' + box(628, 618, 106, 30).replace('"', '"font-size:15px;') + ' data-go="inventory">🚚 仕入れへ</button>';
    h += '<div id="db-stock"></div>';
    h += tx(814, 616, 200, 34, '<span id="db-stafftitle">スタッフ配置</span>', "hd", "font-size:22px");
    h += '<div id="db-staff"></div><div id="db-status"></div>';
    h += tx(1148, 616, 100, 34, "店舗状況", "hd", "font-size:22px");
    h += tx(1406, 158, 240, 36, "本日の営業成績", "hd", "font-size:25px");
    h += tx(1366, 206, 80, 30, "売上高", "", "font-size:19px");
    h += tx(1420, 228, 170, 44, '<span id="db-sales"></span>', "c", "font-size:36px;font-weight:900;color:#b3231c");
    h += tx(1400, 270, 230, 28, '<span id="db-ratio"></span>', "c", "font-size:18px");
    h += '<div style="position:absolute;left:1602px;top:226px;display:flex;gap:3px;align-items:flex-end">' + [14, 22, 30].map(function (v) { return '<i style="width:7px;height:' + v + 'px;background:#7a4a20;border-radius:1px"></i>'; }).join("") + "</div>";
    h += tx(1366, 306, 80, 34, "販売数", "", "font-size:19px") + tx(1466, 306, 186, 34, '<b id="db-sold" style="font-size:26px">0</b>個 <small style="font-size:15px;margin-left:4px">(セット含む)</small>', "", "font-size:19px");
    h += tx(1366, 348, 80, 34, "客単価", "", "font-size:19px") + tx(1486, 348, 120, 34, '<b id="db-avg" style="font-size:26px"></b>');
    h += tx(1406, 412, 200, 36, '経費 <small style="font-size:20px">(本日)</small>', "hd", "font-size:25px");
    h += '<div id="db-costs"></div>';
    h += tx(1376, 616, 120, 32, "経費合計", "", "font-size:19px;font-weight:900") + tx(1500, 616, 140, 32, '<span id="db-cost"></span>', "r", "font-size:21px;font-weight:900");
    h += tx(1414, 690, 200, 40, "営業利益", "", "font-size:25px;font-weight:900;color:#2e5a14");
    h += tx(1372, 730, 280, 64, '<span id="db-profit"></span>', "c", "font-size:48px;font-weight:900");
    h += '<button class="btn-cream btn-bottom abs" ' + box(24, 852, 232, 68) + ' data-go="operation">' + SVG.cal + "営業詳細</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(278, 852, 230, 68) + ' data-go="analysis">' + SVG.chart + "売上分析</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(530, 852, 218, 68) + ' data-db="ads">' + SVG.mega + "広告・宣伝</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(770, 852, 228, 68) + ' data-go="staff">' + SVG.people + "スタッフ管理</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(1020, 852, 230, 68) + ' data-db="equipment">' + SVG.tools + "設備・拡張</button>";
    h += '<button class="btn-red btn-end abs" id="db-main" ' + box(1274, 852, 382, 68) + ' data-db="main"></button>';
    $("#view-dashboard").innerHTML = h;
    $("#view-dashboard").addEventListener("click", function (e) {
      var b = e.target.closest("[data-db]"); if (!b) return;
      var G = App.game, S = G.sim.state;
      if (b.dataset.db === "main") {
        if (S.phase === "PLANNING") G.startDay();
        else if (S.phase === "REPORT") App.show("report");
        else App.confirm("営業終了", "閉店まで営業を進めて、1日の結果へ進みます。", "結果を見る", function () { G.finishDay(); });
      } else if (b.dataset.db === "ads") adsModal();
      else equipmentModal();
    });
    App.game.on(render); render();
  }
  /* 広告・宣伝 (progression_and_events.md §3): contract an ad; effect starts tomorrow. No mockup screen exists for ads,
     so this stays a modal (like 設備・拡張) until one is made. */
  function adsModal() {
    var G = App.game, sim = G.sim, S = sim.state, C = window.BURGER_MASTER.city;
    var running = S.ads.filter(function (a) { var d = sim.ADS.filter(function (x) { return x.id === a.id; })[0]; return S.day < a.startDay + d.days; });
    var now = running.map(function (a) { var d = sim.ADS.filter(function (x) { return x.id === a.id; })[0]; return "・" + d.name_ja + (a.district && d.target === "district" ? "（" + C.districts.filter(function (x) { return x.id === a.district; })[0].name_ja + "）" : "") + "　" + a.startDay + "〜" + (a.startDay + d.days - 1) + "日目"; });
    var body = "広告は契約の翌日から効き、同じ広告は重ねられません。違う広告は合計 +30% まで重なります。\n来店数だけが増え、商品の選ばれやすさは変わりません。\n\n今日の来店補正（本店の地区）：+" + Math.round(sim.adBonus(sim.district.id) * 100) + "%\n" + (now.length ? "契約中：\n" + now.join("\n") : "契約中の広告はありません") + "\n\n" +
      sim.ADS.map(function (d) { var why = sim.canAd(d.id, sim.district.id); return (why ? "🔒 " : "・") + d.name_ja + "　" + fmtYen(d.cost) + "　" + d.desc_ja + (why ? "\n　　" + why : ""); }).join("\n");
    var buttons = [["閉じる", null, "btn-cream"]];
    sim.ADS.forEach(function (d) {
      if (sim.canAd(d.id, sim.district.id)) return;
      buttons.push([d.name_ja, function () {
        if (d.target === "district") return districtPick(d);
        App.confirm("広告の契約", d.name_ja + "　" + fmtYen(d.cost) + "\n" + d.desc_ja + "\n明日から適用されます。", "契約する", function () { done(sim.contractAd(d.id)); });
      }, "btn-red"]);
    });
    App.modal("広告・宣伝", body, buttons);
    function done(r) { App.toast(r.ok ? "広告を契約しました（" + r.startDay + "〜" + r.endDay + "日目）" : r.reason); G.notify(); }
    function districtPick(d) {
      // only districts with a player store make sense; the main store's district first
      var ids = [sim.site.district_id].concat(S.chain.branches.filter(function (b) { return !b.closed_from; }).map(function (b) { return C.sites.filter(function (s) { return s.id === b.site_id; })[0].district_id; }));
      ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; });
      App.modal("地域広告：地区を選ぶ", "自社店舗がある地区から選べます。\n" + d.desc_ja + "　" + fmtYen(d.cost), [["戻る", null, "btn-cream"]].concat(ids.map(function (id) {
        return [C.districts.filter(function (x) { return x.id === id; })[0].name_ja, function () { done(sim.contractAd(d.id, id)); }, "btn-red"];
      })));
    }
  }
  function equipmentModal() {
    var G = App.game, sim = G.sim, C = window.BURGER_MASTER.city;
    var buyable = C.equipment.filter(function (e) { return !sim.state.equipment[e.id]; });
    App.modal("設備・拡張", "設置済み：" + Object.keys(sim.state.equipment).map(function (k) { return JA_EQ[k] + "×" + sim.state.equipment[k]; }).join("、") + "\n\n未設置（購入するとシェイク・スープ・パイ等を販売できます）：\n" + buyable.map(function (e) { return JA_EQ[e.id] + "　" + fmtYen(e.price_yen); }).join("\n"),
      buyable.slice(0, 3).map(function (e) { return [JA_EQ[e.id] + "を購入", function () { App.confirm("設備の購入", JA_EQ[e.id] + "　" + fmtYen(e.price_yen) + "\n資金 " + fmtYen(sim.state.cash) + " → " + fmtYen(sim.state.cash - e.price_yen), "購入する", function () { if (sim.buyEquipment(e.id)) { App.toast(JA_EQ[e.id] + "を購入しました"); G.notify(); } else App.toast("資金が足りません"); }); }, "btn-cream"]; }).concat([["閉じる", null, "btn-red"]]));
  }
  function render() {
    if (!$("#db-clock")) return;
    var G = App.game, sim = G.sim, S = sim.state, planning = S.phase === "PLANNING", report = S.phase === "REPORT";
    var last = S.reports[S.reports.length - 1];
    $("#db-store").textContent = G.storeName();
    var ph = G.phaseLabel(); $("#db-phase").textContent = ph[0]; $("#db-phase2").textContent = ph[1];
    $("#db-clock").textContent = G.clock();
    $("#db-visitors").textContent = planning ? 0 : report ? last.visitors : S.dayStats.arrivals;
    $("#db-forecast").textContent = planning || !S.dayStats ? Math.round(sim.district.base_daily_demand * 0.85) : S.dayStats.visitors;
    var rep = Math.round(S.reputation); $("#db-rep").textContent = rep; $("#db-repbar").style.width = rep + "%";
    $("#db-rank").textContent = rep >= 85 ? "S" : rep >= 70 ? "A" : rep >= 55 ? "B" : "C";
    var h = "";
    S.menu.slice(0, 6).forEach(function (m, i) {
      var y = TOPS[i], name = menuName(sim, m.id), two = name.length > 8;
      var sold = planning ? 0 : report ? (last.products[m.id] || 0) : (S.dayStats.products[m.id] || 0);
      var stock = sim.canMake(m.id) ? "" : '<span style="color:#c4301f;font-size:13px;margin-left:6px">品切れ</span>';
      h += '<div class="abs db-thumb" ' + box(16, y + 4, 84, HTS[i] - 8) + ">" + thumb(sim, m.id) + "</div>";
      h += '<button class="tx abs col" ' + box(104, y + 4, 150, HTS[i] - 8).replace('"', '"font-size:' + (two ? 18 : 22) + 'px;font-weight:900;line-height:1.1;white-space:normal;text-align:left;') + ' data-go="recipe">' + esc(name) + '<span style="font-size:20px;font-weight:800;margin-top:2px">' + fmtYen(m.price) + stock + "</span></button>";
      h += tx(250, y + HTS[i] - 38, 70, 30, '<span class="cnt">' + sold + "<small>" + (sim.itemCategory(m.id) === "set" ? "セット" : "個") + "</small></span>", "r");
    });
    for (var i = S.menu.length; i < 6; i++) h += '<div class="abs db-thumb empty" ' + box(16, TOPS[i] + 2, 306, HTS[i] - 4) + '><span style="font-size:16px;color:#9a7a55">（空き枠）</span></div>';
    $("#db-menu").innerHTML = h;
    var usage = S.usage.slice(-3);
    h = "";
    STOCK_KEYS.forEach(function (s, k) {
      var ing = sim.engine.ingredient(s[1]), units = sim.available(s[1]);
      var per = usage.length ? usage.reduce(function (a, u) { return a + (u[s[1]] || 0); }, 0) / usage.length : ing.portion_quantity * 40;
      var days = per ? units / per : 9, y = 660 + k * 33;
      var qty = ing.unit === "piece" ? units + "個" : ing.unit === "g" ? (units >= 1000 ? (units / 1000).toFixed(1) + "kg" : units + "g") : units + "ml";
      h += tx(424, y, 130, 30, s[0], "", "font-size:18px");
      h += '<div class="gbar abs ' + (days < 1 ? "r" : days < 2 ? "y" : "") + '" ' + box(566, y + 9, 28, 12) + '><i style="width:100%"></i></div>';
      h += tx(598, y, 138, 30, '<b style="font-size:19px">' + qty + '</b><small style="font-size:13px;margin-left:3px">(' + Math.min(99, days).toFixed(1) + "日分)</small>", "r", "font-size:16px");
    });
    $("#db-stock").innerHTML = h;
    $("#db-stafftitle").textContent = "スタッフ配置 (" + S.staff.length + "/4)";
    h = "";
    S.staff.slice(0, 4).forEach(function (st, k) {
      var y = 662 + k * 37, task = st.task ? { order: "受注", load: "加熱", unload: "取り出し", assemble: "組立", package: "包装", handoff: "受け渡し", clean: "清掃" }[st.task.type] : "待機";
      h += tx(828, y, 76, 30, k === 0 ? "店長" : "スタッフ" + (k + 1), "", "font-size:16px") + tx(906, y, 60, 30, "能力" + st.skill, "", "font-size:15px") + tx(966, y, 100, 30, task, "", "font-size:17px;color:" + (st.task ? "#2e7a14" : "#8a6a48"));
    });
    for (var k2 = S.staff.length; k2 < 4; k2++) h += tx(828, 662 + k2 * 37, 230, 30, "（未配置）", "", "font-size:15px;color:#9a7a55");
    $("#db-staff").innerHTML = h;
    var queue = S.customers.filter(function (c) { return c.state === "queue"; }).length;
    var ds = S.dayStats, avgWait = ds && ds.completed ? ds.waitTotal / ds.completed : 0;
    var sat = ds && ds.satisfaction.length ? ds.satisfaction.reduce(function (a, b) { return a + b; }, 0) / ds.satisfaction.length : S.reputation;
    var status = [["混雑度", Math.min(1, queue / 8), queue > 5 ? "r" : "y"], ["提供速度", Math.max(.05, 1 - avgWait / 600), ""], ["満足度", sat / 100, ""], ["清潔度", S.cleanliness / 100, S.cleanliness < 50 ? "r" : ""]];
    h = "";
    status.forEach(function (s, k) { var y = 662 + k * 37; h += tx(1144, y, 76, 30, s[0], "", "font-size:17px") + '<div class="gbar abs ' + s[2] + '" ' + box(1218, y + 9, 98, 13) + '><i style="width:' + Math.round(s[1] * 100) + '%"></i></div>'; });
    $("#db-status").innerHTML = h;
    var t = todaySales(sim), prev = S.reports[S.reports.length - (report ? 2 : 1)];
    var rev = report ? last.revenue : t.rev, n = report ? last.completed : t.n;
    $("#db-sales").textContent = fmtYen(rev);
    $("#db-ratio").innerHTML = prev && prev.revenue ? '<span style="color:' + (rev >= prev.revenue ? "#3e8a1d" : "#c4301f") + '">' + (rev >= prev.revenue ? "▲" : "▼") + " 前日比 " + (rev >= prev.revenue ? "+" : "") + ((rev / prev.revenue - 1) * 100).toFixed(1) + "%</span>" : '<span style="color:#8a6a48">前日比 比較なし</span>';
    $("#db-sold").textContent = n; $("#db-avg").textContent = fmtYen(n ? rev / n : 0);
    var costs = costsSoFar(sim), total = costs.reduce(function (s, c) { return s + c[1]; }, 0);
    h = ""; costs.forEach(function (c, k) { h += tx(1376, 456 + k * 30.5, 120, 28, c[0], "", "font-size:17px") + tx(1520, 456 + k * 30.5, 120, 28, fmtYen(c[1]), "r", "font-size:18px"); });
    $("#db-costs").innerHTML = h;
    $("#db-cost").textContent = fmtYen(total);
    var profit = report ? last.profit : rev - total;
    $("#db-profit").textContent = fmtYen(profit); $("#db-profit").parentNode.style.color = profit >= 0 ? "#1f5a10" : "#b3231c";
    $("#db-main").innerHTML = planning ? SVG.fork.replace("<svg", '<svg width="40" height="40"') + "営業開始<small>(10:00 開店)</small>" : report ? "📋 日報を見る" : SVG.fork.replace("<svg", '<svg width="40" height="40"') + "営業終了<small>(1日の結果へ)</small>";
  }

  App.getSpeed = function () { return App.game.speed; }; App.setSpeed = function (s) { App.game.setSpeed(s); };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-action]"); if (!b) return;
    if (b.dataset.action === "speed-pause") { App.game.setSpeed(0); App.toast("営業を一時停止しました"); }
    if (b.dataset.action === "speed-play") { var s = App.game.speed; s = s >= 4 ? 1 : s ? s * 2 : 1; App.game.setSpeed(s); var l = $("#speed-label"); if (l) l.textContent = "×" + s; App.toast("営業速度 ×" + s); }
  });
  App.init.push(build);
})();
