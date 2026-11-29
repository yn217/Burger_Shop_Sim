/* UI02 経営トップ（店舗）— 06_store_dashboard.png. Plate = mockup art with text painted out; text/values are HTML. */
(function () {
  "use strict";
  var $ = App.$, el = App.el, esc = App.esc, fmtYen = App.fmtYen, box = App.box;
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

  /* Sample values from the mockup until the operating simulation exists (README: not implemented). */
  var D = {
    store: "加古川駅前店", phase: "営業中", phaseSub: "（ランチタイム）", minutes: 12 * 60 + 34, visitors: 58, forecast: 120, reputation: 78, rank: "B",
    menu: [["ハンバーガー", 350, 32, "個", 1], ["チーズバーガー", 450, 28, "個", 2], ["加古川かつめし\nバーガー", 740, 18, "個", 3], ["ダブルチーズ\nバーガー", 690, 14, "個", 0], ["フライドポテト", 280, 27, "個", 0], ["セットA", 700, 20, "セット", 0, "(バーガー+ポテト+ドリンク)"]],
    stock: [["ビーフパティ", 92, "個", 2.3], ["レタス", 3.8, "kg", 3.1], ["トマト", 4.5, "kg", 3.0], ["チーズ", 48, "枚", 3.2], ["バンズ", 120, "個", 2.7]],
    staff: [["店長", "Lv.5", "", .8], ["調理", "2名", "平均Lv.4", -1], ["接客", "2名", "平均Lv.3", -1], ["レジ", "1名", "Lv.4", -1]],
    status: [["混雑度", .82, "y"], ["提供速度", .84, ""], ["満足度", .86, ""], ["清潔度", .88, ""]],
    sales: 85760, sold: 139, prevRatio: 12.4,
    costs: [["食材仕入れ", 19420], ["人件費", 26400], ["賃料", 2667], ["光熱費", 1080], ["その他", 1600]]
  };
  App.dashboardData = D;

  function clock() { return String(Math.floor(D.minutes / 60)).padStart(2, "0") + ":" + String(D.minutes % 60).padStart(2, "0"); }

  function build() {
    var h = '<img class="plate" style="top:62px;height:879px" src="placeholder/plate_dashboard.jpg" alt="">';
    // status row
    h += tx(94, 78, 200, 44, esc(D.store), "w", "font-size:33px;font-weight:900;text-shadow:0 2px 2px rgba(0,0,0,.6)");
    h += tx(334, 84, 190, 34, '<span style="font-size:22px">' + D.phase + '</span><span style="font-size:15px">' + D.phaseSub + "</span>", "w c");
    h += tx(586, 82, 76, 36, '<span id="db-clock">' + clock() + "</span>", "w", "font-size:27px");
    h += tx(732, 82, 236, 36, '来店客　<b id="db-visitors" style="font-size:26px">' + D.visitors + '</b><span style="font-size:20px">人</span><span style="font-size:15px">（予測 ' + D.forecast + "人）</span>", "w", "font-size:19px");
    h += tx(1034, 82, 90, 36, '評判　<b style="font-size:26px">' + D.reputation + "</b>", "w", "font-size:19px");
    h += '<div class="gbar abs" ' + box(1126, 94, 104, 13) + '><i style="width:' + D.reputation + '%"></i></div>';
    h += tx(1298, 82, 118, 36, '店舗ランク <b style="font-size:28px;color:#ffd35a;margin-left:6px">' + D.rank + "</b>", "w", "font-size:16px");
    h += tx(1486, 82, 172, 36, '資金 <b style="font-size:23px;margin-left:8px" data-bind="cash">' + fmtYen(App.state.cash) + "</b>", "w", "font-size:19px");
    // menu panel
    h += tx(68, 160, 160, 36, "販売メニュー", "hd", "font-size:26px");
    h += '<button class="pill-btn abs" ' + box(242, 162, 78, 32) + ' data-go="recipe">✎ 編集</button>';
    var tops = [218, 299, 380, 470, 564, 646], hts = [74, 74, 79, 80, 70, 90];
    D.menu.forEach(function (m, i) {
      var y = tops[i];
      var two = m[0].indexOf("\n") >= 0;
      h += '<button class="tx abs col" ' + box(104, y + 4, 140, hts[i] - 8).replace('"', '"font-size:22px;font-weight:900;line-height:1.05;white-space:pre;text-align:left;') + ' data-go="recipe">' + esc(m[0]) + (m[5] ? '<small style="font-size:12.5px;font-weight:800">' + esc(m[5]) + "</small>" : "") + '<span style="font-size:20px;font-weight:800;margin-top:' + (two ? 0 : 4) + 'px">' + fmtYen(m[1]) + "</span></button>";
      if (m[4]) h += '<span class="medal ' + (m[4] > 1 ? "s" + m[4] : "") + '" style="position:absolute;left:228px;top:' + (y + hts[i] - 34) + 'px">' + m[4] + "</span>";
      h += tx(256, y + hts[i] - 38, 64, 30, '<span class="cnt">' + m[2] + "<small>" + m[3] + "</small></span>", "r");
    });
    h += '<button class="btn-cream abs" ' + box(40, 762, 258, 44).replace('"', '"font-size:22px;border-radius:22px;box-shadow:0 0 0 2px #c9a46b,0 2px 3px rgba(0,0,0,.3);') + ' data-go="recipe">＋ メニューを追加</button>';
    // stock
    h += tx(414, 616, 150, 34, '在庫 <small>(主要食材)</small>', "hd", "font-size:21px");
    h += '<button class="pill-btn abs" ' + box(628, 618, 106, 30) + ' data-go="inventory" style="font-size:15px">🚚 仕入れへ</button>';
    D.stock.forEach(function (s, i) {
      var y = 660 + i * 33;
      h += tx(424, y, 130, 30, esc(s[0]), "", "font-size:18px");
      h += '<div class="gbar abs" ' + box(566, y + 9, 28, 12) + '><i style="width:100%"></i></div>';
      h += tx(598, y, 138, 30, '<b style="font-size:19px">' + s[1] + '</b>&thinsp;' + s[2] + '<small style="font-size:13px;margin-left:3px;letter-spacing:-.5px">(' + s[3].toFixed(1) + "日分)</small>", "r", "font-size:16px;letter-spacing:-.3px");
    });
    // staff
    h += tx(814, 616, 200, 34, "スタッフ配置 (6/6)", "hd", "font-size:22px");
    D.staff.forEach(function (s, i) {
      var y = 662 + i * 37;
      h += tx(828, y, 60, 30, s[0], "", "font-size:18px") + tx(906, y, 60, 30, s[1], "", "font-size:18px") + (s[2] ? tx(964, y, 100, 30, s[2], "", "font-size:17px") : "");
      if (s[3] > 0) h += '<div class="gbar abs" ' + box(966, y + 9, 92, 12) + '><i style="width:' + s[3] * 100 + '%"></i></div>';
    });
    // status
    h += tx(1148, 616, 100, 34, "店舗状況", "hd", "font-size:22px");
    D.status.forEach(function (s, i) {
      var y = 662 + i * 37;
      h += tx(1144, y, 76, 30, s[0], "", "font-size:17px");
      h += '<div class="gbar abs ' + s[2] + '" ' + box(1218, y + 9, 98, 13) + '><i style="width:' + s[1] * 100 + '%"></i></div>';
    });
    // right column
    h += tx(1406, 158, 240, 36, "本日の営業成績", "hd", "font-size:25px");
    h += tx(1366, 206, 80, 30, "売上高", "", "font-size:19px");
    h += tx(1420, 228, 170, 44, '<span id="db-sales">' + fmtYen(D.sales) + "</span>", "c", "font-size:36px;font-weight:900;color:#b3231c");
    h += tx(1430, 270, 180, 28, '<span style="color:#3e8a1d">▲ 前日比 +' + D.prevRatio + "%</span>", "c", "font-size:18px");
    h += '<div style="position:absolute;left:1602px;top:226px;display:flex;gap:3px;align-items:flex-end">' + [14, 22, 30].map(function (v) { return '<i style="width:7px;height:' + v + 'px;background:#7a4a20;border-radius:1px"></i>'; }).join("") + "</div>";
    h += tx(1366, 306, 80, 34, "販売数", "", "font-size:19px") + tx(1466, 306, 186, 34, '<b id="db-sold" style="font-size:26px">' + D.sold + '</b>個 <small style="font-size:15px;margin-left:4px">(セット含む)</small>', "", "font-size:19px");
    h += tx(1366, 348, 80, 34, "客単価", "", "font-size:19px") + tx(1486, 348, 120, 34, '<b id="db-avg" style="font-size:26px">' + fmtYen(D.sales / D.sold) + "</b>");
    h += tx(1406, 412, 200, 36, '経費 <small style="font-size:20px">(本日)</small>', "hd", "font-size:25px");
    D.costs.forEach(function (c, i) {
      h += tx(1376, 456 + i * 30.5, 120, 28, c[0], "", "font-size:17px") + tx(1520, 456 + i * 30.5, 120, 28, fmtYen(c[1]), "r", "font-size:18px");
    });
    h += tx(1376, 616, 120, 32, "経費合計", "", "font-size:19px;font-weight:900") + tx(1500, 616, 140, 32, '<span id="db-cost">' + fmtYen(totalCost()) + "</span>", "r", "font-size:21px;font-weight:900");
    h += tx(1414, 690, 200, 40, "営業利益", "", "font-size:25px;font-weight:900;color:#2e5a14");
    h += tx(1372, 730, 280, 64, '<span id="db-profit">' + fmtYen(D.sales - totalCost()) + "</span>", "c", "font-size:48px;font-weight:900;color:#1f5a10");
    // bottom
    h += '<button class="btn-cream btn-bottom abs" ' + box(24, 852, 232, 68) + ' data-go="operation">' + SVG.cal + "営業詳細</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(278, 852, 230, 68) + ' data-go="report">' + SVG.chart + "売上分析</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(530, 852, 218, 68) + ' data-go="research">' + SVG.mega + "広告・宣伝</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(770, 852, 228, 68) + ' data-go="staff">' + SVG.people + "スタッフ管理</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + box(1020, 852, 230, 68) + ' data-db="equipment">' + SVG.tools + "設備・拡張</button>";
    h += '<button class="btn-red btn-end abs" ' + box(1274, 852, 382, 68) + ' data-db="close">' + SVG.fork.replace("<svg", '<svg width="40" height="40"') + "営業終了<small>(1日の結果へ)</small></button>";
    $("#view-dashboard").innerHTML = h;
    $("#view-dashboard").addEventListener("click", function (e) {
      var b = e.target.closest("[data-db]"); if (!b) return;
      if (b.dataset.db === "close") App.confirm("営業終了", "本日の営業を締めて、1日の結果へ進みます。", "結果を見る", function () { App.show("report"); });
      else App.modal("設備・拡張", "グリル・フライヤー・トースター・ドリンクマシン等の購入と配置（UI11）。\n試作では一覧のみ表示します。\n\n" + window.BURGER_MASTER.city.equipment.slice(0, 8).map(function (q) { return q.id + "　" + fmtYen(q.price_yen); }).join("\n"));
    });
  }
  function totalCost() { return D.costs.reduce(function (s, c) { return s + c[1]; }, 0); }

  /* light ticking so the screen feels live; real customer/order simulation is not implemented yet */
  var speed = 1, last = Date.now();
  setInterval(function () {
    if (App.state.view !== "dashboard" && App.state.view !== "operation") return;
    if (!speed || !App.$("#modal").classList.contains("hidden")) return;   // modals stop game time (UI spec §2)
    D.minutes += speed; if (D.minutes >= 22 * 60) D.minutes = 10 * 60;
    if (Math.random() < .5 * speed) { D.visitors += 1; D.sold += 1; D.sales += [350, 450, 740, 690, 280, 700][Math.floor(Math.random() * 6)]; }
    var c = $("#db-clock"); if (c) c.textContent = clock();
    var v = $("#db-visitors"); if (v) v.textContent = D.visitors;
    var s = $("#db-sales"); if (s) s.textContent = fmtYen(D.sales);
    var so = $("#db-sold"); if (so) so.textContent = D.sold;
    var a = $("#db-avg"); if (a) a.textContent = fmtYen(D.sales / D.sold);
    var p = $("#db-profit"); if (p) p.textContent = fmtYen(D.sales - totalCost());
    if (App.onTick) App.onTick();
  }, 2000);
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-action]"); if (!b) return;
    if (b.dataset.action === "speed-pause") { speed = 0; App.toast("営業を一時停止しました"); }
    if (b.dataset.action === "speed-play") { speed = speed >= 4 ? 1 : speed ? speed * 2 : 1; var l = $("#speed-label"); if (l) l.textContent = "×" + speed; App.toast("営業速度 ×" + speed); }
  });
  App.getSpeed = function () { return speed; }; App.setSpeed = function (s) { speed = s; };
  App.init.push(build);
})();
