/* UI08 営業 — 03_store_operation.png (plate + HTML). Orders/alerts are a light live mock; the
   customer/staff simulation of store_operations_and_economy.md is not implemented yet. */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate, bar = App.bar;
  var D = App.dashboardData;
  var OP = {
    orders: [["クラシックバーガーセット", 2, .75], ["チーズバーガーセット", 3, .6], ["ダブルバーガーセット", 5, .4], ["てりやきバーガーセット", 6, .3]],
    stock: [["パンズ", 18, .25], ["レタス", 12, .18]]
  };
  var NAMES = ["クラシックバーガーセット", "チーズバーガーセット", "ダブルバーガーセット", "てりやきバーガーセット", "加古川かつめしバーガー", "ポテトセット"];
  function clock() { return String(Math.floor(D.minutes / 60)).padStart(2, "0") + ":" + String(D.minutes % 60).padStart(2, "0"); }
  function build() {
    var h = plate("operation", 0);
    h += tx(250, 14, 172, 32, '<span id="op-date"></span>', "", "font-size:17px;font-weight:900");
    h += tx(482, 15, 30, 30, "昼", "", "font-size:21px;font-weight:900");
    h += tx(520, 14, 80, 32, '<span id="op-clock">13:24</span>', "c", "font-size:28px;font-weight:900");
    h += tx(660, 8, 128, 20, "所持金", "w", "font-size:13px") + tx(660, 24, 128, 26, '<span data-bind="cash">' + fmtYen(App.state.cash) + "</span>", "r w", "font-size:20px;font-weight:900");
    h += tx(836, 8, 122, 20, "本日の売上", "w", "font-size:13px") + tx(836, 24, 122, 26, '<span id="op-sales">¥467,280</span>', "r w", "font-size:20px;font-weight:900");
    h += tx(1014, 8, 124, 22, '評価 <b style="color:#ffd35a;margin-left:auto;font-size:20px">4.3</b>', "w", "font-size:17px;font-weight:900") + tx(1014, 28, 124, 22, '<span style="color:#ffd35a;letter-spacing:1px">★★★★☆</span>', "", "font-size:16px");
    h += '<div class="abs op-speed" ' + box(1162, 10, 244, 40) + '><button data-ospeed="0" aria-label="一時停止">❚❚</button><button data-ospeed="1" class="on">×1</button><button data-ospeed="2">×2</button><button data-ospeed="4">×4</button></div>';
    h += tx(118, 102, 134, 60, '<span id="op-open">営業中</span>', "c", "font-size:40px;font-weight:900;color:#fff4dc;text-shadow:0 2px 0 #1e4a0c");
    h += tx(1386, 102, 120, 34, '注文 <small style="font-size:16px;margin-left:2px">(進行中)</small>', "w", "font-size:25px;font-weight:900");
    h += tx(1594, 102, 58, 32, '<span id="op-count">6件</span>', "c", "font-size:20px;font-weight:900");
    h += '<div id="op-orders"></div>';
    h += tx(1386, 440, 96, 32, "アラート", "w", "font-size:25px;font-weight:900") + '<span class="abs op-badge" ' + box(1490, 440, 34, 32) + ">3</span>";
    h += tx(1386, 486, 206, 28, "在庫が少なくなっています", "", "font-size:16px;font-weight:900;color:#a8231a");
    h += '<div id="op-stock"></div>';
    h += tx(1386, 598, 258, 50, '<span id="op-alert3"></span>', "col", "font-size:16px;font-weight:900;color:#1f4a9a;line-height:1.35");
    h += tx(1386, 660, 262, 50, '<span id="op-alert4"></span>', "col", "font-size:16px;font-weight:900;line-height:1.35");
    h += '<div class="abs op-portrait" ' + box(8, 586, 236, 236) + '><img src="assets/character/koharu_rikka_staff_cutout.png" alt="店長 小春六花"></div>';
    h += tx(306, 650, 200, 30, "店長からのアドバイス！", "w", "font-size:18px;font-weight:900");
    h += tx(302, 690, 346, 118, '<span id="op-advice">ランチタイムで注文が増えてるよ！<br>グリルの調理を優先して、<br>提供スピードを落とさないようにしよう！<br>あと、パンズの在庫が少ないから、<br>早めに発注しておくと安心だね！</span>', "col", "font-size:16.5px;line-height:1.45;font-weight:800");
    [["メニュー", "(商品開発・価格)", 150, "recipe"], ["在庫", "(仕入れ・管理)", 378, "inventory"], ["スタッフ", "(配置・育成)", 603, "staff"], ["設備", "(購入・強化)", 828, "@equip"], ["マップ", "(店舗・エリア)", 1058, "map"], ["研究", "(新メニュー・改良)", 1288, "research"], ["日報", "(売上・分析)", 1513, "report"]].forEach(function (b, i) {
      h += tx(b[2], 850, [118, 130, 112, 110, 105, 103, 105][i], 62, b[0] + '<small style="font-size:13.5px;font-weight:800;letter-spacing:-.5px">' + b[1] + "</small>", "col c", "font-size:27px;font-weight:900;align-items:center;line-height:1.15");
      h += '<button class="abs op-navhit" ' + box([58, 292, 516, 738, 966, 1196, 1426][i], 844, [222, 210, 214, 210, 210, 214, 210][i], 76) + (b[3][0] === "@" ? ' data-oact="equip"' : ' data-go="' + b[3] + '"') + ' aria-label="' + b[0] + '"></button>';
    });
    var view = App.$("#view-operation"); view.innerHTML = h;
    App.game.on(renderLive); renderLive();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-ospeed],[data-oact],[data-order]"); if (!t) return;
      if (t.dataset.ospeed != null) {
        var sp = Number(t.dataset.ospeed); App.game.setSpeed(sp);
        App.$all("[data-ospeed]").forEach(function (b) { b.classList.toggle("on", b === t); });
        App.$("#op-open").textContent = sp ? "営業中" : "一時停止";
        App.toast(sp ? "営業速度 ×" + sp : "営業を一時停止しました（時間停止）");
      } else if (t.dataset.order != null) {
        var o = LIVE[Number(t.dataset.order)]; if (!o) return;
        App.modal("注文の状況", o[0] + "\n残り約" + o[1] + "分　進捗 " + Math.round(o[2] * 100) + "%\n状態：" + o[3]);
      } else { var sim = App.game.sim; App.modal("設備・強化", Object.keys(sim.state.equipment).map(function (k) { return (App.JA_EQ[k] || k) + "×" + sim.state.equipment[k]; }).join("\n") + "\n\n購入は 店舗 → 設備・拡張 から。"); }
    });
  }
  function renderOrders() {
    var h = "";
    OP.orders.forEach(function (o, i) {
      var top = [150, 215, 282, 350][i];
      h += tx(1400, top + 3, 164, 24, o[0], "", "font-size:" + (o[0].length > 11 ? 14 : 15.5) + "px;font-weight:900;letter-spacing:-.6px");
      h += tx(1594, top + 9, 66, 24, "あと " + Math.max(1, Math.round(o[1])) + "分", "", "font-size:16px;font-weight:900;color:#a8231a");
      h += bar(1490, top + 37, 164, 13, o[2] * 100);
      h += '<button class="abs op-hit" ' + box(1336, top - 2, 324, 62) + ' data-order="' + i + '" aria-label="' + esc(o[0]) + '"></button>';
    });
    App.$("#op-orders").innerHTML = h;
    App.$("#op-count").textContent = (OP.orders.length + 2) + "件";
  }
  function renderStock() {
    var h = "";
    OP.stock.forEach(function (s, i) {
      var y = 522 + i * 35;
      h += tx(1404, y, 70, 28, s[0], "", "font-size:18px;font-weight:900") + tx(1478, y, 90, 28, "あと " + s[1] + "個", "", "font-size:17px;font-weight:900;color:#c4301f");
      h += bar(1566, y + 8, 88, 14, s[2] * 100, "r");
    });
    App.$("#op-stock").innerHTML = h;
  }
  var LIVE = [];
  var STATUS_JA = { reserved: "受注済み（調理待ち）", cooking: "調理中", ready: "完成（受け渡し待ち）", handing: "受け渡し中" };
  function renderLive() {
    if (!App.$("#op-clock")) return;
    var G = App.game, sim = G.sim, S = sim.state;
    App.$("#op-clock").textContent = G.clock();
    App.$("#op-date").textContent = G.dateLabel();
    App.$("#op-open").textContent = G.speed || !G.isRunning() ? G.phaseLabel()[0] : "一時停止";
    var rev = 0; S.orders.forEach(function (o) { if (o.status === "completed") rev += o.price; });
    App.$("#op-sales").textContent = App.fmtYen(S.phase === "REPORT" ? S.reports[S.reports.length - 1].revenue : rev);
    App.$all("[data-ospeed]").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.ospeed) === G.speed); });
    var active = S.orders.filter(function (o) { return STATUS_JA[o.status]; });
    LIVE = active.slice(0, 4).map(function (o) {
      var c = S.customers.filter(function (x) { return x.id === o.customer; })[0];
      var left = c ? Math.max(0, (c.afterLimit - (S.sec - o.placed)) / 60) : 0;
      var prog = { reserved: .15, cooking: .55, ready: .9, handing: .97 }[o.status];
      return [App.menuName(o.menuId), Math.ceil(left), prog, STATUS_JA[o.status]];
    });
    var h = "";
    LIVE.forEach(function (o, i) {
      var top = [150, 215, 282, 350][i];
      h += App.tx(1400, top + 3, 164, 24, App.esc(o[0]), "", "font-size:" + (o[0].length > 11 ? 14 : 15.5) + "px;font-weight:900;letter-spacing:-.6px");
      h += App.tx(1594, top + 9, 66, 24, "あと " + o[1] + "分", "", "font-size:16px;font-weight:900;color:#a8231a");
      h += App.bar(1490, top + 37, 164, 13, o[2] * 100);
      h += '<button class="abs op-hit" ' + App.box(1336, top - 2, 324, 62) + ' data-order="' + i + '" aria-label="' + App.esc(o[0]) + '"></button>';
    });
    if (!LIVE.length) h += App.tx(1400, 160, 250, 40, G.isRunning() ? "注文待ち" : "営業時間外です", "", "font-size:17px;color:#8a6a48");
    App.$("#op-orders").innerHTML = h;
    var queue = S.customers.filter(function (c) { return c.state === "queue"; }).length;
    App.$("#op-count").textContent = (active.length + queue) + "件";
    // low stock: menu ingredients with the fewest servings left
    var need = {};
    S.menu.forEach(function (m) { sim.components(m.id).forEach(function (rid) { sim.getRecipe(rid).parts.forEach(function (p) { need[p.ingredient_id] = Math.max(need[p.ingredient_id] || 0, p.quantity); }); }); });
    var low = Object.keys(need).map(function (id) { return [id, Math.floor(sim.available(id) / need[id])]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2);
    h = "";
    low.forEach(function (s, i) {
      var y = 522 + i * 35, nm = sim.engine.ingredient(s[0]).name_ja;
      h += App.tx(1404, y, 74, 28, nm, "", "font-size:" + (nm.length > 4 ? 14 : 18) + "px;font-weight:900") + App.tx(1478, y, 90, 28, "あと " + s[1] + "食", "", "font-size:17px;font-weight:900;color:" + (s[1] < 10 ? "#c4301f" : "#2e7a14"));
      h += App.bar(1566, y + 8, 88, 14, Math.min(100, s[1] / 40 * 100), s[1] < 10 ? "r" : "y");
    });
    App.$("#op-stock").innerHTML = h;
    var grillUse = S.jobs.filter(function (j) { return j.equip === "grill"; }).reduce(function (a, j) { return a + j.running.reduce(function (x, r) { return x + r.units; }, 0); }, 0);
    App.$("#op-alert3").innerHTML = "グリル使用中 " + grillUse + " / 4枠<br>（清潔度 " + Math.round(S.cleanliness) + "%）";
    App.$("#op-alert4").innerHTML = "レジ待ち " + queue + "人・調理中 " + active.length + "件<br>評判 " + Math.round(S.reputation);
    App.$("#op-advice").innerHTML = advice(sim, low, queue);
  }
  function advice(sim, low, queue) {
    var S = sim.state;
    if (S.phase === "PLANNING") return "今日の準備をしよう！<br>在庫と販売メニューを確認したら、<br>店舗画面の「営業開始」で開店だよ。";
    if (S.phase === "REPORT") return "おつかれさま！<br>日報で売上と離脱理由を確認して、<br>明日の分の発注を忘れずにね！";
    var t = [];
    if (queue > 4) t.push("レジに行列ができてるよ！<br>スタッフを増やすと待ち時間が減るよ。");
    if (low[0] && low[0][1] < 10) t.push(sim.engine.ingredient(low[0][0]).name_ja + "の在庫が少ないから、<br>早めに発注しておくと安心だね！");
    if (S.cleanliness < 60) t.push("お店が汚れてきたよ。<br>清掃が後回しにならないようにしよう。");
    if (!t.length) t.push("いい調子！<br>ピークの時間に備えて、<br>グリルを空けておこう！");
    return t.join("<br>");
  }
  App.onTick = function () { return;
    var c = App.$("#op-clock"); if (c) c.textContent = clock();
    var s = App.$("#op-sales"); if (s) s.textContent = fmtYen(467280 - 85760 + D.sales);
    if (App.state.view !== "operation") return;
    var sp = App.getSpeed();
    OP.orders.forEach(function (o) { o[2] += .06 * sp; o[1] -= .4 * sp; });
    var done = OP.orders.filter(function (o) { return o[2] >= 1; }).length;
    OP.orders = OP.orders.filter(function (o) { return o[2] < 1; });
    for (var k = 0; k < done; k++) OP.orders.push([NAMES[Math.floor(Math.random() * NAMES.length)], 5 + Math.random() * 3, .05]);
    if (Math.random() < .2 * sp && OP.stock[0][1] > 0) { OP.stock[0][1]--; OP.stock[0][2] = OP.stock[0][1] / 72; }
    renderOrders(); renderStock();
  };
  App.init.push(build);
})();
