/* UI12 街マップ・出店 — 04_city_map.png (plate + HTML). District values come from data/city_and_operations.json. */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate;
  var C = window.BURGER_MASTER.city;
  var byId = {}; C.districts.forEach(function (d) { byId[d.id] = d; });
  // List rows as in the mockup (label + sub-label), linked to master district ids.
  var LIST = [["station", "加古川駅前", "商業・通勤・学生"], ["east", "東加古川", "学生・若者・家族"], ["befu", "別府", "大型商業・ファミリー"], ["noguchi", "野口", "住宅・買い物客"], ["onoe", "尾上", "住宅・車利用客"], ["west", "加古川西", "地域住民・長期顧客"], ["shikata", "志方", "郊外・ドライブ"], ["kanno", "神野・両荘", "地域密着・農村"], ["coast", "臨海工業地域", "工場勤務・昼食需要"]];
  var PILLS = { shikata: [416, 240, 90, 28], kanno: [886, 214, 132, 30], west: [373, 382, 109, 29], station: [660, 389, 143, 32], east: [1040, 402, 118, 31], noguchi: [900, 552, 90, 29], onoe: [676, 631, 85, 28], befu: [1043, 644, 90, 30], coast: [640, 741, 158, 30] };
  var ACCESS = { station: "加古川駅から徒歩2分", east: "東加古川駅から徒歩5分", befu: "別府駅から徒歩6分", noguchi: "県道沿い・住宅地", onoe: "国道2号沿い", west: "加古川大堰の西岸", shikata: "郊外・県道沿い", kanno: "農村部・幹線道路沿い", coast: "工業地帯の入口", bypass: "加古川バイパス出口付近" };
  var SEG_JA = { general: "一般客", commuter: "通勤客", student: "学生", family: "ファミリー", senior: "シニア", factory: "工場勤務", driver: "ドライバー", health: "健康志向", premium: "高級志向", big_eater: "大食い", trend: "流行好き", spicy: "辛党" };
  var TYPE_JA = { standard: "標準店", small: "小型店", roadside: "ロードサイド", large: "大型店" };
  var sel = "station";
  App.mapState = function () { return sel; };

  function build() {
    var h = plate("map", 54);
    h += tx(104, 70, 284, 54, "街マップ・出店", "", "font-size:38px;letter-spacing:-1px;font-weight:900;color:#fff4dc;text-shadow:0 3px 0 #3a2008");
    h += tx(392, 68, 320, 52, "加古川市をモデルにした街で、<br>新しい店舗の出店先を選びましょう。", "col w", "font-size:18px;line-height:1.5;font-weight:700;text-shadow:0 1px 3px #000");
    h += tx(60, 144, 110, 34, "地区一覧", "w", "font-size:23px;font-weight:900");
    h += tx(388, 150, 230, 40, '加古川市<small style="font-size:14px;margin-left:4px">(ゲーム内マップ)</small>', "", "font-size:25px;font-weight:900");
    h += '<div id="map-list"></div>';
    LIST.forEach(function (r) {
      var p = PILLS[r[0]];
      h += '<button class="abs map-pill" ' + box(p[0] - 8, p[1] - 4, p[2] + 16, p[3] + 8) + ' data-district="' + r[0] + '">' + (r[0] === "coast" ? "臨海工業地域" : r[1]) + "</button>";
    });
    [["選択中の区画", 718], ["出店可能な区画", 746], ["自社店舗（出店済み）", 776], ["条件達成で解放", 806]].forEach(function (l) { h += tx(342, l[1] - 12, 140, 24, l[0], "", "font-size:14px"); });
    h += '<div id="map-marks"></div><div id="map-detail"></div>';
    h += '<button class="btn-cream abs" ' + bx(362, 862, 232, 58, "border-radius:28px;font-size:23px;gap:10px") + ' data-mact="report">📋 商圏レポート</button>';
    h += '<button class="btn-cream abs" ' + bx(618, 862, 250, 58, "border-radius:28px;font-size:23px;gap:10px") + ' data-mact="demand">📈 エリアの需要動向</button>';
    h += '<button class="btn-cream abs" ' + bx(894, 862, 262, 58, "border-radius:28px;font-size:23px;gap:10px") + ' data-mact="rival">👥 競合店舗の情報</button>';
    h += '<button class="btn-red abs" ' + bx(1198, 852, 448, 74, "border-radius:36px;font-size:34px") + ' data-mact="open">🏪 この区画に出店する</button>';
    var view = App.$("#view-map"); view.innerHTML = h;
    render();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-district],[data-mact]"); if (!t) return;
      if (t.dataset.district) { sel = t.dataset.district; render(); return; }
      var d = byId[sel], site = siteOf(sel), est = estimate(d, site);
      var k = t.dataset.mact;
      if (k === "open") {
        if (!site) return App.toast("この地区に空き区画はありません");
        var why = sim().canOpen(site.id); if (why) return App.toast(why);
        var cash = sim().state.cash;
        App.confirm("出店の確認", d.name_ja + "　" + siteName(site) + "（" + TYPE_JA[site.store_type] + "）\n開店費用：" + fmtYen(site.opening_cost_yen) + "\n賃料（月額）：" + fmtYen(site.rent_yen_month) + "\n予想来店：" + est.low + "〜" + est.high + "人/日（確約ではありません）\n\n資金 " + fmtYen(cash) + " → " + fmtYen(cash - site.opening_cost_yen), "出店する", function () {
          var r = sim().openStore(site.id); if (!r.ok) return App.toast(r.reason);
          App.game.notify(); render(); App.toast(d.name_ja + "に出店しました（" + (sim().state.chain.branches.length + 1) + "号店）");
        });
      } else if (k === "report") App.modal("商圏レポート：" + d.name_ja, shareLine() + "基礎来店需要：" + d.base_daily_demand + "人/日\n主な客層：" + topSegs(d).join("・") + "\n時間帯：朝" + pct(d.daypart_weights[0]) + "／昼" + pct(d.daypart_weights[1]) + "／午後" + pct(d.daypart_weights[2]) + "／夜" + pct(d.daypart_weights[3]));
      else if (k === "demand") App.modal("エリアの需要動向", C.districts.slice().sort(function (a, b) { return b.base_daily_demand - a.base_daily_demand; }).map(function (x) { return x.name_ja + "　" + x.base_daily_demand + "人/日"; }).join("\n"));
      else App.modal("競合店舗の情報", shareLine() + sim().state.chain.rivals.map(function (r) {
        var s = siteById(r.site_id), t = todayOf(r.id);
        return r.name_ja + "（" + byId[s.district_id].name_ja + "）　評判" + Math.round(r.reputation) + "・魅力" + sim().rivalAppeal(r) + "・価格" + Math.round((r.priceIndex || 1) * 100) + "%" + (r.opened_day > sim().state.day ? "・開店準備中" : t ? "・昨日 " + t.completed + "件" : "");
      }).join("\n") + "\n\n競合は14日ごとに、需要が残っている地区へ最大1店出店します（最大8店）。同じタイミングで、混雑していれば値上げ、空いていれば値下げします（価格85〜115%）。");
    });
  }
  function pct(v) { return Math.round(v * 100) + "%"; }
  function topSegs(d) { return Object.keys(d.segment_weights).sort(function (a, b) { return d.segment_weights[b] - d.segment_weights[a]; }).slice(0, 3).filter(function (k) { return d.segment_weights[k] > .05; }).map(function (k) { return SEG_JA[k]; }); }
  function sim() { return App.game.sim; }
  function siteById(id) { return C.sites.filter(function (s) { return s.id === id; })[0]; }
  function siteOf(id) { var taken = sim().takenSites(); return C.sites.filter(function (s) { return s.district_id === id && !taken[s.id]; })[0] || null; }
  function todayOf(id) { var t = sim().state.chain.today; return t ? t.stores.filter(function (x) { return x.id === id; })[0] : null; }
  function shareLine() { var t = sim().state.chain.today; return t && t.share != null ? "直近の市場シェア：" + Math.round(t.share * 100) + "%（完了注文ベース）\n\n" : ""; }
  function siteName(s) { return ({ station: "駅前大通り", east: "平岡通り", befu: "別府駅前通り", noguchi: "野口中央", onoe: "国道沿い", west: "米田方面", shikata: "志方本通り", kanno: "神野通り", coast: "臨海通り", bypass: "バイパス沿い" }[s.district_id] || "") + "区画 " + "ABCD"[Number(s.id.slice(-2)) - 1]; }
  /* forecast from the sim's catchment allocation (±25 %, not a promise); money from the main store's latest day */
  function estimate(d, site) {
    var S = sim().state, last = S.reports[S.reports.length - 1];
    var f = site ? sim().forecastSite(site.id) : { visitors: 0, low: 0, high: 0, completed: 0 };
    var avg = last && last.completed ? Math.round(last.revenue / last.completed) : 700, cogsRate = last && last.revenue ? last.cogs / last.revenue : .35;
    var monthly = f.completed * avg * 30, rent = site ? site.rent_yen_month : d.rent_yen_month;
    var wages = sim().CHAIN.branchStaff * sim().store.hourly_wage_yen * (sim().store.close_sec - sim().store.open_sec) / 3600 * 30;
    var profit = Math.round(monthly * (1 - cogsRate) - wages - rent - C.economy.base_utilities_yen * 30);
    return { visitors: f.visitors, low: f.low, high: f.high, avg: avg, monthly: monthly, profit: profit, rent: rent };
  }
  function render() {
    if (!App.game || !App.game.sim) return;
    var lh = "";
    LIST.forEach(function (r, i) {
      var c = [227, 296, 364, 432, 501, 570, 639, 708, 776][i];
      if (r[0] === sel) lh += '<div class="abs map-selrow" ' + box(14, c - 31, 252, 62) + "></div>";
      lh += '<button class="tx abs col" ' + bx(94, c - 28, 170, 56, "align-items:flex-start") + ' data-district="' + r[0] + '"><b style="font-size:21px;font-weight:900">' + r[1] + '</b><span style="font-size:15.5px;font-weight:800">' + r[2] + "</span></button>";
      if (r[0] === sel) lh += tx(236, c - 14, 20, 28, "›", "", "font-size:30px;font-weight:900");
    });
    App.$("#map-list").innerHTML = lh;
    App.$all(".map-pill").forEach(function (p) { p.classList.toggle("on", p.dataset.district === sel); });
    // markers for own stores and rivals (from the simulation), placed at the right end of each district label
    var taken = sim().takenSites(), mk = "";
    LIST.forEach(function (r) {
      var p = PILLS[r[0]], own = 0, rv = 0;
      C.sites.forEach(function (s) { if (s.district_id === r[0]) { if (taken[s.id] === "player") own++; else if (taken[s.id] === "rival") rv++; } });
      var tags = (own ? '<span class="map-mk own" title="自社店舗">🏠' + (own > 1 ? own : "") + "</span>" : "") + (rv ? '<span class="map-mk rv" title="競合店舗">🍔' + (rv > 1 ? "×" + rv : "") + "</span>" : "");
      if (tags) mk += '<div class="abs map-mks" style="left:' + (p[0] + p[2] + 10) + "px;top:" + (p[1] + 1) + 'px">' + tags + "</div>";
    });
    App.$("#map-marks").innerHTML = mk;
    var d = byId[sel], site = siteOf(sel), est = estimate(d, site), rivals = sim().state.chain.rivals.filter(function (r) { return r.site_id.indexOf(sel + "_") === 0; }).length,
      mine = [sim().site.id].concat(sim().state.chain.branches.map(function (b) { return b.site_id; })).filter(function (id) { return id.indexOf(sel + "_") === 0; }).length;
    var h = "";
    h += tx(1250, 80, 210, 36, "出店候補地の詳細", "w", "font-size:24px;font-weight:900");
    h += tx(1212, 136, 168, 25, d.name_ja.replace(/・.*/, "") + "エリア", "c w", "font-size:16px");
    h += tx(1208, 168, 240, 40, site ? siteName(site) : "空き区画なし", "", "font-size:27px;font-weight:900;text-shadow:0 0 6px #fff,0 0 3px #fff");
    var traffic = Math.max(1, Math.min(6, Math.round(d.base_daily_demand / 40)));
    var rows = [["立地", ACCESS[sel]], ["想定客層", topSegs(d).join("・")], ["賃料（月額）", '<b style="color:#c4301f;font-size:22px">' + fmtYen(est.rent) + "</b>"], ["店舗面積", site ? "約" + Math.round(site.area_tiles * 1.5) + "m²（" + TYPE_JA[site.store_type] + "）" : "—"], ["交通量", '<span class="map-traffic">' + [0, 1, 2, 3, 4, 5].map(function (k) { return "<i" + (k < traffic ? ' class="on"' : "") + "></i>"; }).join("") + '</span><small style="margin-left:8px;font-size:15px">' + ["(少ない)", "(少ない)", "(ふつう)", "(多い)", "(多い)", "(非常に多い)", "(非常に多い)"][traffic] + "</small>"], ["競合状況", "バーガー店 " + rivals + "店舗（" + (rivals ? rivals > 1 ? "多い" : "中" : "なし") + "）" + (mine ? "・自社" + mine : "")]];
    rows.forEach(function (r, i) { var y = 310 + i * 32.8; h += tx(1250, y, 120, 28, r[0], "", "font-size:18px") + tx(1392, y, 254, 28, r[1], "", "font-size:17px;letter-spacing:-.3px"); });
    h += tx(1250, 518, 200, 34, '想定客層の構成比 <small style="font-size:14px">(推定)</small>', "w", "font-size:19px;font-weight:900");
    var w = d.segment_weights;
    var segs = [["学生", w.student], ["会社員", w.commuter + w.factory * .5], ["ファミリー", w.family], ["シニア", w.senior], ["観光客", w.general * .5 + w.trend]];
    var sum = segs.reduce(function (s, x) { return s + x[1]; }, 0);
    segs.forEach(function (s, i) { var x = 1207 + i * 90; h += tx(x, 604, 83, 22, s[0], "c", "font-size:15px") + tx(x, 624, 83, 30, '<b style="font-size:23px">' + Math.round(s[1] / sum * 100) + '</b><small style="font-size:14px">%</small>', "c", ""); });
    h += tx(1250, 673, 200, 30, '出店後の想定 <small style="font-size:14px">(試算)</small>', "w", "font-size:19px;font-weight:900");
    [["1日あたりの来店数（予測）", est.low + "〜" + est.high + "人"], ["平均客単価（予測）", fmtYen(est.avg)], ["月間売上（予測）", "約" + fmtYen(est.monthly)], ["月間営業利益（予測）", '<span style="color:' + (est.profit >= 0 ? "#2e7a14" : "#c4301f") + '">約' + fmtYen(est.profit) + "</span>"]].forEach(function (r, i) {
      var y = 708 + i * 28.5; h += tx(1218, y, 240, 26, r[0], "", "font-size:16px") + tx(1460, y, 184, 26, r[1], "r", "font-size:20px;font-weight:900");
    });
    App.$("#map-detail").innerHTML = h;
  }
  App.init.push(build);
  App.onShow.map = function () { render(); };
})();
