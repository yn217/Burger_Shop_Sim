/* Plate-based screens (mockup art with text painted out; all text, numbers, bars and buttons are HTML).
   UI15 日報 07 / UI09 仕入れ 08 / UI10 スタッフ 09 / UI13 研究・イベント 10 / UI12 マップ 04 / UI05 サイド開発 02 / UI08 営業 03 */
(function () {
  "use strict";
  var $ = App.$, esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, SVG = App.SVG;
  function bx(x, y, w, h, extra) { return box(x, y, w, h).replace('"', '"' + (extra ? extra + ";" : "")); }
  function plate(view, top) { return '<img class="plate" style="top:' + top + "px;height:" + (941 - top) + 'px" src="placeholder/plate_' + view + '.jpg" alt="">'; }
  function bar(x, y, w, h, pct, cls) { return '<div class="gbar abs ' + (cls || "") + '" ' + box(x, y, w, h) + '><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>'; }
  App.bx = bx; App.plate = plate; App.bar = bar;

  /* ---------- UI15 日報 — 07_daily_report.png ---------- */
  var R = {
    store: "加古川駅前店", day: 42, date: "1年目 4月12日・金", weather: "晴れ", visitors: 356, sales: 247380,
    costs: [["食材費（原価）", 71640], ["人件費", 52800], ["賃料", 8000], ["光熱費", 4320], ["その他経費", 6480]],
    sat: { rank: "A", score: 86, diff: 2, rows: [["味", 88], ["サービス", 84], ["商品ラインナップ", 82], ["店舗の清潔さ", 91], ["提供スピード", 85]] },
    hourly: [0.55, 1.5, 3.15, 1.7, 1.35, 1.0, 1.35, 2.1, 3.0, 1.7, 1.0, 0.85],
    top: [["加古川かつめしバーガー", "68個", "(売上：¥50,320)"], ["ダブルチーズバーガー", "52個", "(¥35,880)"], ["ポテトセット", "48セット", "(¥47,520)"], ["チキンバーガー", "36個", "(¥23,760)"], ["フライドポテト (L)", "29個", "(¥9,280)"]],
    voices: ["かつめしバーガー、めっちゃ美味しかった！\nまた食べたいです！", "セットのコスパが良くて大満足です♪", "お店がきれいで、提供も早かったです。"]
  };
  App.reportData = R;
  /* Fill R from the latest simulation report (ledger-derived; FIN-01). Falls back to the mockup sample before day 1 closes. */
  function fromSim() {
    var G = App.game; if (!G || !G.sim) return false;
    var S = G.sim.state, rep = S.reports[S.reports.length - 1]; if (!rep) return false;
    var prev = S.reports[S.reports.length - 2];
    var cal = G.cal(rep.day);
    R.store = G.storeName(); R.day = rep.day; R.date = cal.year + "年目 " + cal.month + "月" + cal.dom + "日・" + cal.weekdayJa;
    R.weather = rep.weather; R.visitors = rep.visitors; R.sales = rep.revenue;
    R.costs = [["食材費（原価）", rep.cogs], ["人件費", rep.wages], ["賃料", rep.rent], ["光熱費", rep.utilities], ["その他経費（廃棄）", rep.waste]];
    R.profitOverride = rep.profit;
    var sat = rep.satisfaction == null ? 0 : rep.satisfaction, psat = prev && prev.satisfaction != null ? prev.satisfaction : null;
    var d = Math.round(sat);
    R.sat = { rank: d >= 85 ? "S" : d >= 75 ? "A" : d >= 60 ? "B" : d >= 40 ? "C" : "F", score: d, diff: psat == null ? null : d - Math.round(psat),
      rows: [["味・商品満足", d], ["サービス", Math.max(0, Math.round(100 - (rep.waitLeft + rep.cancelled) / Math.max(1, rep.visitors) * 200))], ["商品ラインナップ", Math.min(100, 40 + S.menu.length * 12)], ["店舗の清潔さ", Math.round(S.cleanliness)], ["提供スピード", Math.max(0, Math.round(100 - rep.avgWait / 6))]] };
    var hours = []; for (var hh = 0; hh < 12; hh++) hours.push(0);
    S.ledger.forEach(function (e) { if (e.day === rep.day && e.type === "sale") { var k = Math.floor(e.sec / 3600) - 10; if (k >= 0 && k < 12) hours[k] += e.cash; } });
    R.hourlyYen = hours; R.hourly = hours.map(function (v) { return v / 10000; }); R.hourStart = 10;
    var prods = Object.keys(rep.products).sort(function (a, b) { return rep.products[b] - rep.products[a]; });
    R.top = prods.slice(0, 5).map(function (id) { var m = S.menu.filter(function (x) { return x.id === id; })[0]; var n = rep.products[id]; return [App.menuName(id), n + (G.sim.itemCategory(id) === "set" ? "セット" : "個"), "(" + App.fmtYen(n * (m ? m.price : 0)) + ")"]; });
    while (R.top.length < 5) R.top.push(["—", "", ""]);
    var v = [];
    if (prods.length) v.push(App.menuName(prods[0]) + "、おいしかった！\nまた食べに来ます！");
    v.push(rep.avgWait > 300 ? "混んでいて、待ち時間が長かった…" : "提供が早くて助かりました。");
    v.push(rep.stockout > rep.visitors * 0.05 ? "食べたかった商品が売り切れでした。" : rep.reasons[0]);
    R.voices = v.slice(0, 3);
    R.reasons = rep.reasons; R.stockout = rep.stockout; R.kpiAvg = rep.completed ? rep.revenue / rep.completed : 0;
    return true;
  }
  var reportBound = false;
  function buildReport() {
    var live = fromSim();
    var cost = R.costs.reduce(function (s, c) { return s + c[1]; }, 0), profit = live ? R.profitOverride : R.sales - cost;
    var h = plate("report", 54);
    h += tx(196, 76, 310, 74, "営業結果", "c", "font-size:62px;font-weight:900;color:#fff4dc;letter-spacing:4px;text-shadow:0 3px 0 #6a0d08,0 0 2px #3a0604");
    h += tx(624, 92, 450, 60, "本日の営業が終了しました。<br>売上や費用、店舗の状況を確認しましょう。", "col", "font-size:20px;line-height:1.5;font-weight:700");
    h += tx(150, 190, 180, 32, R.store, "", "font-size:25px;font-weight:900");
    h += tx(362, 190, 300, 32, '第' + R.day + '日目 <small style="font-size:17px;margin-left:4px">(' + R.date + ")</small>", "", "font-size:22px;font-weight:900");
    h += tx(750, 190, 110, 32, "天気：" + R.weather, "", "font-size:19px");
    h += tx(930, 190, 172, 32, "来店客数：" + R.visitors + "人", "", "font-size:19px");
    // finances
    h += tx(144, 262, 170, 36, "本日の収支", "", "font-size:30px;font-weight:900");
    h += tx(108, 322, 120, 40, "売上高", "", "font-size:28px;font-weight:900") + tx(330, 322, 196, 40, fmtYen(R.sales), "r", "font-size:33px;font-weight:900;color:#2e7a14");
    R.costs.forEach(function (c, i) {
      var y = 386 + i * 43.5;
      h += tx(150, y, 200, 34, c[0], "", "font-size:21px") + tx(340, y, 186, 34, "−" + fmtYen(c[1]), "r", "font-size:25px;font-weight:900;color:#c4301f");
    });
    h += tx(150, 624, 160, 46, "営業利益", "", "font-size:30px;font-weight:900") + tx(320, 624, 210, 46, fmtYen(profit), "r", "font-size:40px;font-weight:900;color:" + (profit >= 0 ? "#1f6a10" : "#b3231c"));
    var kpis = [["利益率", R.sales ? (Math.round(profit / R.sales * 1000) / 10).toFixed(1) + "%" : "—", 92], ["1人あたり売上", fmtYen(R.visitors ? R.sales / R.visitors : 0), 232], ["客単価", fmtYen(live ? R.kpiAvg : 742), 406]];
    kpis.forEach(function (k, i) {
      var w = i === 1 ? 152 : 116 + (i === 2 ? 12 : 0);
      h += tx(k[2], 712, w, 26, k[0], "c", "font-size:18px") + tx(k[2], 742, w, 36, k[1], "c", "font-size:28px;font-weight:900");
    });
    // satisfaction
    h += tx(638, 260, 160, 36, "顧客満足度", "", "font-size:27px;font-weight:900");
    h += tx(606, 368, 60, 54, R.sat.rank, "c", "font-size:50px;font-weight:900;color:#2e6a14;font-family:Georgia,serif");
    h += tx(695, 356, 124, 56, '<span style="font-size:48px;font-weight:900;color:#2e5a14">' + R.sat.score + '</span><span style="font-size:22px;margin-left:4px">/100</span>', "", "");
    h += tx(698, 418, 120, 28, R.sat.diff == null ? '<small style="font-size:14px">前日比 比較なし</small>' : '<span style="color:' + (R.sat.diff >= 0 ? "#2e7a14" : "#c4301f") + ';font-size:20px">' + (R.sat.diff >= 0 ? "▲+" : "▼") + R.sat.diff + '</span><small style="font-size:14px;margin-left:4px">(前日比)</small>', "", "");
    R.sat.rows.forEach(function (r, i) {
      var y = 314 + i * 34.5;
      h += tx(868, y, 110, 30, r[0], "", "font-size:" + (r[0].length > 5 ? 14 : 17) + "px;letter-spacing:-.5px");
      h += bar(980, y + 9, 116, 13, r[1]);
      h += tx(1098, y, 32, 30, String(r[1]), "r", "font-size:19px");
    });
    // hourly chart
    h += tx(638, 522, 200, 36, "時間帯別の売上", "", "font-size:27px;font-weight:900");
    h += '<svg class="abs" ' + box(590, 566, 548, 240) + ' viewBox="0 0 548 240">' + hourlySvg() + "</svg>";
    // top 5
    h += tx(1230, 195, 280, 34, "本日の人気メニューTOP5", "", "font-size:24px;font-weight:900");
    R.top.forEach(function (t, i) {
      var y = 240 + i * 52.5;
      h += tx(1318 + (i === 2 ? 12 : 0), y, 200, 44, t[0], "", "font-size:19px;font-weight:900;letter-spacing:-.5px");
      h += tx(1500, y - 2, 124, 26, t[1], "r", "font-size:21px;font-weight:900") + tx(1500, y + 22, 124, 20, t[2], "r", "font-size:14px");
    });
    h += tx(1230, 535, 200, 34, "本日の主な感想", "", "font-size:24px;font-weight:900");
    R.voices.forEach(function (v, i) { h += tx(1274, 586 + i * 70, 352, 62, esc(v).replace("\n", "<br>"), "col", "font-size:17.5px;font-weight:700;line-height:1.55;white-space:normal"); });
    // bottom
    h += '<button class="btn-cream btn-bottom abs" ' + bx(42, 866, 254, 58, "border-radius:30px") + ' data-go="analysis"><span style="font-size:32px">‹</span>日報一覧へ</button>'; // the day-by-day list lives in 経営分析
    h += '<button class="btn-cream btn-bottom abs" ' + bx(494, 866, 320, 58, "border-radius:30px") + ' data-rep="monthly">' + SVG.chart.replace("<svg", '<svg width="36" height="36"') + "月間レポート</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + bx(858, 866, 326, 58, "border-radius:30px") + ' data-rep="advice"><svg width="34" height="36" viewBox="0 0 34 36"><path fill="none" stroke="#3b2414" stroke-width="3" d="M5 6h24v27H5z"/><path fill="#3b2414" d="M11 2h12v7H11z"/><path fill="none" stroke="#3b2414" stroke-width="3.4" d="M10 20l5 5 9-10"/></svg>経営アドバイス<span style="position:absolute;right:-6px;top:-10px;width:32px;height:32px;border-radius:50%;background:#d8261c;color:#fff;display:grid;place-items:center;font-size:22px;box-shadow:0 0 0 3px #fff">!</span></button>';
    h += '<button class="btn-green abs" ' + bx(1274, 864, 350, 62, "border-radius:32px;font-size:28px") + ' data-rep="next">' + SVG.cal.replace(/#3b2414/g, "#fff").replace("<svg", '<svg width="38" height="38"') + "次の日へ進む <b style=\"font-size:30px;letter-spacing:-6px\">❯❯</b></button>";
    if (!live) h += tx(600, 560, 520, 40, "※ 1日目の営業を終えると実際の集計に切り替わります（表示中は例示値）", "c", "font-size:16px;color:#a8231a;background:rgba(255,250,235,.9);border-radius:8px");
    $("#view-report").innerHTML = h;
    if (reportBound) return; reportBound = true;
    $("#view-report").addEventListener("click", function (e) {
      var b = e.target.closest("[data-rep]"); if (!b) return;
      var k = b.dataset.rep;
      if (k === "next") { var G = App.game; if (G.sim.state.phase !== "REPORT") return App.toast("営業が終わってから次の日へ進めます"); App.confirm("次の日へ", "翌日の計画フェーズへ進みます。\n通常発注は今のうちに（翌朝入荷）。", "進む", function () { G.nextDay(); App.show("dashboard"); }); }
      // advice ends in the screens that act on it (Codex UX review 2026-12-02: 日報 → 不足食材の発注 → 翌日の営業)
      else if (k === "advice") App.modal("経営アドバイス", (R.reasons || ["ランチピークの調理担当を増やしましょう。"]).map(function (x, i) { return "①②③"[i] + " " + x; }).join("\n") + (R.stockout ? "\n\n欠品 " + R.stockout + "件：推奨量を入れた発注リストを開けます（通常発注は翌朝入荷）。" : ""), [["閉じる", null, "btn-cream"], ["価格を見直す", function () { App.show("menu"); }, "btn-cream"], [R.stockout ? "不足食材を発注" : "仕入れを確認", function () { App.invRecommend = true; App.show("inventory"); }, "btn-red"]]);
      else App.show("analysis");
    });
  }
  function hourlySvg() {
    var h = "", x0 = 48, y0 = 214, top = 34, maxV = 4, step = 40.5;
    var yen = R.hourlyYen || [5500, 15000, 35480, 17000, 13500, 10000, 13500, 21000, 30260, 17000, 10000, 8500], st = R.hourStart || 9;
    var peak = [12, 0]; yen.forEach(function (v, i) { var hr = st + i; if (hr >= 11 && hr <= 14 && v > peak[1]) peak = [hr, v]; });
    var dinner = 0; yen.forEach(function (v, i) { var hr = st + i; if (hr >= 17 && hr <= 20) dinner = Math.max(dinner, v); });
    maxV = Math.max(4, Math.ceil(Math.max.apply(null, R.hourly) * 2) / 2);
    h += '<text x="10" y="16" font-size="13" font-weight="700" fill="#2e1a0c">(万円)</text>';
    for (var v = 0; v <= 8; v++) { var y = y0 - (y0 - top) * v / 8; h += '<text x="38" y="' + (y + 5) + '" font-size="14" font-weight="700" text-anchor="end" fill="#2e1a0c">' + (maxV * v / 8).toFixed(v ? 1 : 0) + "</text>"; }
    h += '<line x1="' + x0 + '" y1="' + top + '" x2="' + x0 + '" y2="' + y0 + '" stroke="#5a3a1e" stroke-width="1.5"/><line x1="' + x0 + '" y1="' + y0 + '" x2="544" y2="' + y0 + '" stroke="#5a3a1e" stroke-width="1.5"/>';
    R.hourly.forEach(function (v, i) {
      var bh = (y0 - top) * v / maxV, x = x0 + 10 + i * step;
      var hr0 = st + i;
      h += '<rect x="' + x + '" y="' + (y0 - bh) + '" width="28" height="' + bh + '" fill="' + (hr0 === peak[0] || (hr0 >= 17 && hr0 <= 20 && yen[i] === dinner) ? "#4b9a2c" : "#76b843") + '"/>';
      h += '<text x="' + (x + 14) + '" y="232" font-size="13" font-weight="700" text-anchor="middle" fill="#2e1a0c">' + (st + i) + "時</text>";
    });
    h += '<g><path d="M150 8h136a12 12 0 0 1 12 12v40a12 12 0 0 1-12 12h-96l-20 16 4-16h-24a12 12 0 0 1-12-12V20a12 12 0 0 1 12-12z" fill="#fff" stroke="#3e8a1d" stroke-width="2"/><text x="220" y="26" font-size="14" font-weight="800" text-anchor="middle" fill="#2e1a0c">ランチピーク</text><text x="220" y="42" font-size="13" font-weight="700" text-anchor="middle" fill="#2e1a0c">（' + peak[0] + '時）</text><text x="220" y="64" font-size="20" font-weight="900" text-anchor="middle" fill="#2e5a14">' + App.fmtYen(peak[1]) + '</text></g>';
    h += '<g><path d="M402 12h104a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12h-62l-12 14-2-14h-28a12 12 0 0 1-12-12V24a12 12 0 0 1 12-12z" fill="#fff" stroke="#e08a1f" stroke-width="2"/><text x="454" y="30" font-size="13" font-weight="800" text-anchor="middle" fill="#c4301f">ディナー好調！</text><text x="454" y="51" font-size="19" font-weight="900" text-anchor="middle" fill="#c4301f">' + App.fmtYen(dinner) + '</text></g>';
    return h;
  }

  App.plates = { buildReport: buildReport };
  App.init.push(buildReport);
  App.onShow.report = buildReport;
})();
