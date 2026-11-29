/* UI13 研究 / UI18 イベント — 10_research_events.png (plate + HTML). */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate, bar = App.bar;
  // Research tree from progression_and_events.md (R1–R3); costs/days are the mockup's sample values.
  var RS = {
    filter: 0, focus: 3,
    nodes: [
      { id: "bun", name: "バンズの改良", x: 460, y: 250, w: 110, state: "done", cat: 1 },
      { id: "patty", name: "パティの研究", x: 733, y: 250, w: 110, state: "done", cat: 1 },
      { id: "cheese", name: "チーズの開発", x: 390, y: 386, w: 108, state: "done", cat: 1 },
      { id: "veg", name: "新鮮野菜の調達", x: 600, y: 386, w: 128, state: "active", progress: 60, cat: 1, days: 12, cost: 250000, desc: "地元の農家と契約し、レタス・トマト・\n玉ねぎなどの野菜の品質と安定供給を\n実現する。" },
      { id: "sauce", name: "ソースのブレンド", x: 806, y: 386, w: 122, state: "done", cat: 2 },
      { id: "grill", name: "グリル強化", x: 400, y: 516, w: 112, state: "open", cost: 300000, days: 30, cat: 3, desc: "グリルの火力と枚数を強化し、パティの調理時間を短縮する。" },
      { id: "fry", name: "揚げ調理の研究", x: 596, y: 516, w: 126, state: "open", cost: 280000, days: 30, cat: 2, desc: "揚げ時間と油温を最適化し、カツ・ポテトの食感を高める。" },
      { id: "store", name: "食材の保存技術", x: 810, y: 516, w: 122, state: "open", cost: 280000, days: 30, cat: 4, desc: "冷蔵・冷凍の管理を改善し、食材の廃棄を減らす。" },
      { id: "wagyu", name: "播磨野牛の仕入れ", x: 390, y: 656, w: 127, state: "locked", cond: "「食材の保存技術」研究済み", cat: 1 },
      { id: "onion", name: "淡路島玉ねぎの契約", x: 590, y: 656, w: 137, state: "locked", cond: "「新鮮野菜の調達」研究済み", cat: 1 },
      { id: "premium", name: "プレミアム調理機", x: 803, y: 656, w: 129, state: "locked", cond: "店舗ランクA 以上", cat: 3 }
    ]
  };
  App.researchData = RS;
  function build() {
    var h = plate("research", 54);
    h += tx(118, 70, 300, 60, "研究・イベント", "", "font-size:44px;letter-spacing:-1px;font-weight:900;color:#fff4dc;text-shadow:0 3px 0 #5a0c06");
    h += tx(434, 86, 740, 34, "新しい食材・調理法・設備を研究し、期間限定イベントに参加してお店を成長させましょう。", "w", "font-size:18.5px;font-weight:700");
    [["研究開発", 178], ["イベント", 256], ["目標・実績", 331]].forEach(function (b, i) { h += '<button class="tx abs" ' + bx(76, b[1], 124, 40, "font-size:25px;font-weight:900") + ' data-rside="' + i + '">' + b[0] + "</button>"; });
    h += tx(236, 164, 216, 40, "技術研究ツリー", "w", "font-size:30px;font-weight:900");
    [["すべて", 528, 62], ["食材", 618, 48], ["調理法", 696, 60], ["設備", 790, 44], ["経営", 872, 48]].forEach(function (f, i) { h += '<button class="tx abs c" ' + bx(f[1] - 8, 168, f[2] + 16, 34, "font-size:19px;font-weight:900;" + (i ? "color:#fff1d4" : "")) + ' data-rfilter="' + i + '">' + f[0] + "</button>"; });
    [["基礎", 283], ["発展", 418], ["応用", 553], ["特別", 696]].forEach(function (r) { h += tx(250, r[1], 52, 32, r[0], "c", "font-size:21px;font-weight:900"); });
    h += '<div id="rs-nodes"></div><div id="rs-detail"></div>';
    // goal
    h += tx(1032, 164, 230, 34, "現在の目標（メイン）", "w", "font-size:25px;font-weight:900");
    h += tx(986, 214, 416, 32, "加古川駅前店の売上を月間 800万円以上にする", "", "font-size:19.5px;font-weight:900");
    h += tx(986, 262, 60, 28, "進行度", "", "font-size:16px") + bar(1046, 268, 354, 16, 66.5) + tx(1150, 284, 252, 22, "5,320,000 / 8,000,000 円", "r", "font-size:16px");
    h += tx(1426, 180, 80, 24, "達成報酬", "", "font-size:16px;font-weight:900");
    ["研究ポイント　+500", "資金　¥1,000,000", "新食材「ローストビーフ」解放"].forEach(function (r, i) { h += tx(1458, 210 + i * 31, 190, 28, r, "", "font-size:15px"); });
    // events
    h += tx(1028, 342, 190, 34, "開催中のイベント", "w", "font-size:24px;font-weight:900");
    [["加古川さくらフェア", "期間限定", "春のおでかけシーズンに合わせ、<br>「春の限定バーガー」で集客を狙いましょう！", "開催期間：4/10 (水)〜4/20 (土)", "残り 8日", ["来店数　+20%（期間中）", "評判　+200", "限定食材「さくらソース」"]],
     ["デカ盛りチャレンジ", "開催中", "特大バーガーで話題を集め、<br>SNSでバズらせましょう！", "開催期間：4/12 (金)〜4/30 (火)", "残り 18日", ["来規客層「大食い好き」解放", "話題性　+200", "広告効果　+30%（1週間）"]]].forEach(function (e, i) {
      var y = 393 + i * 150;
      h += tx(1128, y, 210, 34, e[0], "", "font-size:22px;font-weight:900;color:#a8231a");
      h += '<span class="abs rs-tag" ' + box(1344, y + 4, 76, 26) + ">" + e[1] + "</span>";
      h += tx(1130, y + 38, 292, 46, e[2], "col", "font-size:14.5px;line-height:1.55;font-weight:700");
      h += tx(1156, y + 94, 196, 22, e[3], "", "font-size:13px") + tx(1352, y + 94, 70, 22, e[4], "r", "font-size:14px;color:#c4301f;font-weight:900");
      h += tx(1440, y - 2, 104, 24, "イベント報酬", "", "font-size:15.5px;font-weight:900");
      e[5].forEach(function (r, k) { h += tx(1462, y + 26 + k * 30, 186, 26, r, "", "font-size:14.5px;letter-spacing:-.4px"); });
      h += '<button class="abs rs-hit" ' + box(976, y - 8, 448, 132) + ' data-revent="' + i + '" aria-label="' + e[0] + '"></button>';
    });
    // notices
    h += tx(1030, 708, 104, 34, "お知らせ", "w", "font-size:24px;font-weight:900");
    [["テレビ取材のオファー！", "新商品の企画を<br>検討しましょう。", 1030], ["研究が進捗！", "「新鮮野菜の調達」が<br>60%まで進みました。", 1258], ["食材業者からの提案", "播磨和牛の仕入れ契約が<br>可能になりました。", 1495]].forEach(function (n, i) {
      h += tx(n[2], 764, 170, 28, n[0], "", "font-size:" + (n[0].length > 9 ? 16 : 18) + "px;font-weight:900;letter-spacing:-.5px");
      h += tx(n[2] + (i === 2 ? -8 : 4), 796, 168, 48, n[1], "col c", "font-size:15px;line-height:1.55;font-weight:700;align-items:center");
      h += '<button class="abs rs-hit" ' + box(n[2] - 54, 754, 222, 96) + ' data-rnotice="' + i + '"></button>';
    });
    var view = App.$("#view-research"); view.innerHTML = h;
    renderNodes(); renderDetail();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-rnode],[data-rfilter],[data-rside],[data-revent],[data-rnotice],[data-ract]"); if (!t) return;
      var d = t.dataset;
      if (d.rnode) { RS.focus = Number(d.rnode); renderDetail(); renderNodes(); }
      else if (d.rfilter) { RS.filter = Number(d.rfilter); renderNodes(); }
      else if (d.rside) { var k = Number(d.rside); if (k === 1) App.modal("イベント", "年間カレンダー・告知・結果レポート（assets/mockups/events/）は次の段階で実装します。"); else if (k === 2) App.modal("目標・実績", "メイン目標：加古川駅前店の月間売上 800万円\n実績：初回黒字 ✓ ／ 1日100食 ✓ ／ 2店舗目 —"); }
      else if (d.revent) App.modal(["加古川さくらフェア", "デカ盛りチャレンジ"][d.revent], ["期間中は来店数+20%。限定食材「さくらソース」を使った春の限定バーガーを販売しましょう。", "高さ150mm以上または重量400g以上のバーガーを販売すると話題性が上がります（タグ：デカ盛り）。"][d.revent]);
      else if (d.rnotice) App.modal(["テレビ取材", "研究の進捗", "仕入れ提案"][d.rnotice], ["地元番組から取材の依頼。看板商品の試食評価がA以上だと効果が大きくなります。", "「新鮮野菜の調達」は残り12日です。", "播磨和牛（和牛パティ）は研究R3「播磨野牛の仕入れ」完了後に契約できます。"][d.rnotice]);
      else if (d.ract) {
        var n = RS.nodes[RS.focus];
        if (d.ract === "stop") App.confirm("研究を中止", "「" + n.name + "」の研究を中止します。\n支払った費用は戻りません。", "中止する", function () { n.state = "open"; n.progress = 0; renderNodes(); renderDetail(); App.toast("研究を中止しました"); });
        else if (d.ract === "start") { if (RS.nodes.some(function (x) { return x.state === "active"; })) return App.toast("同時に進められる研究は1件です"); App.confirm("研究を開始", "「" + n.name + "」\n費用 " + fmtYen(n.cost) + "　期間 " + n.days + "日", "開始する", function () { n.state = "active"; n.progress = 0; App.state.cash -= n.cost; renderNodes(); renderDetail(); App.toast("研究を開始しました"); }); }
      }
    });
  }
  function renderNodes() {
    var h = "";
    RS.nodes.forEach(function (n, i) {
      var dim = RS.filter && n.cat !== RS.filter;
      var cls = "tx abs col" + (dim ? " rs-dim" : "");
      if (n.state === "done") h += '<div class="' + cls + '" ' + bx(n.x, n.y, n.w, 56, "align-items:center") + '><b style="font-size:17px;font-weight:900">' + n.name + '</b><span style="font-size:14px;color:#2e7a14;font-weight:900">✓ 研究済み</span></div>';
      else if (n.state === "active") h += '<div class="' + cls + '" ' + bx(n.x, n.y, n.w, 70, "align-items:flex-start") + '><b style="font-size:16.5px;font-weight:900;letter-spacing:-.5px">' + n.name + '</b><span style="font-size:14px;margin-top:4px">研究中…　<b>' + n.progress + "%</b></span></div>" + bar(556, 442, 162, 12, n.progress);
      else if (n.state === "open") h += '<div class="' + cls + '" ' + bx(n.x, n.y, n.w, 84, "align-items:center") + '><b style="font-size:17px;font-weight:900;letter-spacing:-.5px">' + n.name + '</b><span style="font-size:15px;margin-top:8px">費用　' + fmtYen(n.cost) + '</span><span style="font-size:15px">⚗ ' + n.days + "日</span></div>";
      else h += tx(n.x, n.y, n.w, 28, n.name, "c" + (dim ? " rs-dim" : ""), "font-size:15.5px;font-weight:900;letter-spacing:-.6px") + tx(n.x - 46, n.y + 58, n.w + 46, 42, "解放条件：<br>" + n.cond, "col" + (dim ? " rs-dim" : ""), "font-size:13px;line-height:1.5;align-items:center");
      var hb = { done: [n.x - 70, n.y - 6, n.w + 110, 66], active: [548, 380, 186, 84], open: [n.x - 70, n.y - 8, n.w + 92, 96], locked: [n.x - 50, n.y - 8, n.w + 70, 108] }[n.state];
      h += '<button class="abs rs-hit' + (i === RS.focus ? " focus" : "") + '" ' + box(hb[0], hb[1], hb[2], hb[3]) + ' data-rnode="' + i + '" aria-label="' + n.name + '"></button>';
    });
    App.$("#rs-nodes").innerHTML = h;
    App.$all("[data-rfilter]").forEach(function (b) { b.style.color = Number(b.dataset.rfilter) === RS.filter ? "#3b2414" : "#fff1d4"; });
  }
  function renderDetail() {
    var n = RS.nodes[RS.focus], h = "";
    h += tx(356, 794, 250, 34, n.name, "", "font-size:24px;font-weight:900");
    h += tx(356, 832, 250, 66, esc(n.desc || (n.state === "done" ? "研究済み。関連する食材・調理法が解放されています。" : "解放条件：" + (n.cond || ""))).replace(/\n/g, "<br>"), "col", "font-size:15px;line-height:1.55;font-weight:700;white-space:normal");
    if (n.state === "active") {
      h += tx(634, 792, 120, 24, "研究進行度", "", "font-size:16px") + bar(634, 820, 218, 15, n.progress) + tx(856, 812, 60, 30, n.progress + "%", "r", "font-size:22px;font-weight:900");
      h += tx(636, 846, 140, 24, "⚗ 残り　" + n.days + "日", "", "font-size:16px") + tx(636, 874, 160, 24, "🪙 費用　" + fmtYen(n.cost), "", "font-size:16px");
      h += '<button class="abs rs-stop" ' + box(804, 862, 122, 36) + ' data-ract="stop">✕ 研究を中止</button>';
    } else if (n.state === "open") {
      h += tx(636, 806, 220, 26, "費用　" + fmtYen(n.cost), "", "font-size:18px;font-weight:900") + tx(636, 836, 220, 26, "期間　" + n.days + "日", "", "font-size:18px;font-weight:900");
      h += '<button class="abs btn-red" ' + bx(780, 852, 146, 44, "border-radius:22px;font-size:19px") + ' data-ract="start">研究を開始</button>';
    } else h += tx(636, 820, 280, 40, n.state === "done" ? "✓ 研究済み" : "🔒 " + n.cond, "", "font-size:17px;font-weight:900;white-space:normal");
    App.$("#rs-detail").innerHTML = h;
  }
  App.init.push(build);
})();
