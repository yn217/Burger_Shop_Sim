/* UI13 研究 / UI18 イベント — 10_research_events.png (plate + HTML). */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, bx = App.bx, plate = App.plate, bar = App.bar;
  /* Research tree: the mockup's node slots (icons and frames are baked into the plate) carry the spec's projects
     R1–R5 (progression_and_events.md §2) where the icon fits; the starting know-how stays "done", unused slots are 準備中. */
  var RS = {
    filter: 0, focus: 3,
    nodes: [
      { id: "bun", name: "バンズの改良", x: 460, y: 250, w: 110, base: true, cat: 1 },
      { id: "patty", name: "パティの研究", x: 733, y: 250, w: 110, base: true, cat: 1 },
      { id: "cheese", name: "チーズの開発", x: 390, y: 386, w: 108, base: true, cat: 1 },
      { id: "veg", rid: "R1", x: 600, y: 386, w: 128, cat: 1 },
      { id: "sauce", name: "ソースのブレンド", x: 806, y: 386, w: 122, base: true, cat: 2 },
      { id: "grill", rid: "R4", x: 400, y: 516, w: 112, cat: 3 },
      { id: "fry", name: "揚げ調理の研究", x: 596, y: 516, w: 126, soon: true, cat: 2 },
      { id: "store", rid: "R2", x: 810, y: 516, w: 122, cat: 1 },
      { id: "wagyu", rid: "R3", x: 390, y: 656, w: 127, cat: 1 },
      { id: "onion", rid: "R5", x: 590, y: 656, w: 137, cat: 4 },
      { id: "premium", name: "プレミアム調理機", x: 803, y: 656, w: 129, soon: true, cat: 3 }
    ]
  };
  function sim() { return App.game.sim; }
  function def(rid) { return sim().RESEARCH.filter(function (r) { return r.id === rid; })[0]; }
  function needName(id) { var g = sim().GOALS.filter(function (x) { return x.id === id; })[0]; return g ? g.id + "「" + g.name_ja + "」（" + g.cond_ja + "）" : "「" + def(id).name_ja + "」研究済み"; }
  /* node view-model from the simulation */
  function view(n) {
    if (n.base) return { name: n.name, state: "done", desc: "開業時から使える基礎の技術です。" };
    if (n.soon) return { name: n.name, state: "locked", cond: "準備中（今後のアップデート）", desc: "この研究は今後追加されます。" };
    var d = def(n.rid), st = sim().researchState(n.rid);
    return { name: d.name_ja + "（" + d.id + "）", state: st.state, progress: st.state === "active" ? Math.round(st.progress / d.days * 100) : 0, left: st.state === "active" ? d.days - st.progress : d.days,
      days: d.days, cost: d.cost, rp: d.rp, cond: st.missing ? st.missing.map(needName).join("・") : "", desc: d.effect_ja };
  }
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
    h += '<div id="rs-goal"></div>';
    h += tx(1426, 180, 80, 24, "達成報酬", "", "font-size:16px;font-weight:900");
    h += tx(236, 206, 260, 26, '研究ポイント <b id="rs-rp" style="font-size:20px;margin-left:4px"></b>', "", "font-size:15px;font-weight:900;color:#3b2414");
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
    [["テレビ取材のオファー！", "新商品の企画を<br>検討しましょう。", 1030], ["研究の状況", '<span id="rs-note"></span>', 1258], ["食材業者からの提案", "播磨和牛の仕入れ契約が<br>可能になりました。", 1495]].forEach(function (n, i) {
      h += tx(n[2], 764, 170, 28, n[0], "", "font-size:" + (n[0].length > 9 ? 16 : 18) + "px;font-weight:900;letter-spacing:-.5px");
      h += tx(n[2] + (i === 2 ? -8 : 4), 796, 168, 48, n[1], "col c", "font-size:15px;line-height:1.55;font-weight:700;align-items:center");
      h += '<button class="abs rs-hit" ' + box(n[2] - 54, 754, 222, 96) + ' data-rnotice="' + i + '"></button>';
    });
    var view = App.$("#view-research"); view.innerHTML = h;
    render();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-rnode],[data-rfilter],[data-rside],[data-revent],[data-rnotice],[data-ract]"); if (!t) return;
      var d = t.dataset;
      if (d.rnode) { RS.focus = Number(d.rnode); renderDetail(); renderNodes(); }
      else if (d.rfilter) { RS.filter = Number(d.rfilter); renderNodes(); }
      else if (d.rside) { var k = Number(d.rside); if (k === 1) App.show("events"); else if (k === 2) App.modal("目標・実績", sim().GOALS.map(function (g) { var p = sim().goalProgress(g.id), at = sim().state.research.goals[g.id]; return (at ? "✓ " : "・") + g.id + " " + g.name_ja + "　" + (at ? at + "日目に達成" : p.text); }).join("\n") + "\n\n研究ポイント：毎日 完了注文数÷20（チェーン合計）＋ 新しい組み合わせの試食1回につき1（1日3回まで）"); }
      else if (d.revent) App.modal(["加古川さくらフェア", "デカ盛りチャレンジ"][d.revent], ["期間中は来店数+20%。限定食材「さくらソース」を使った春の限定バーガーを販売しましょう。", "高さ150mm以上または重量400g以上のバーガーを販売すると話題性が上がります（タグ：デカ盛り）。"][d.revent]);
      else if (d.rnotice) App.modal(["テレビ取材", "研究の状況", "仕入れ提案"][d.rnotice], ["地元番組から取材の依頼。看板商品の試食評価がA以上だと効果が大きくなります。", noteText(), "播磨和牛（和牛パティ）は研究R3「播磨野牛の仕入れ」完了後に契約できます。"][d.rnotice]);
      else if (d.ract) {
        var n = RS.nodes[RS.focus], d0 = def(n.rid);
        if (d.ract === "start") App.confirm("研究を開始", "「" + d0.name_ja + "」\n費用 " + fmtYen(d0.cost) + "・研究ポイント " + d0.rp + "RP・期間 " + d0.days + "営業日\n開始時に支払い、途中で中止はできません。", "開始する", function () {
          var r = sim().startResearch(n.rid); App.toast(r.ok ? "研究を開始しました" : r.reason); App.game.notify(); render();
        });
      }
    });
  }
  function render() { if (!App.game || !App.game.sim) return; renderNodes(); renderDetail(); renderGoal(); }
  function noteText() {
    var a = sim().state.research.active;
    if (!a) return "進行中の研究はありません";
    var d = def(a.id); return "「" + d.name_ja + "」" + (a.finished ? "は完了。次の営業準備で解放されます" : "は残り " + (d.days - a.progress) + "日");
  }
  function renderGoal() {
    var S = sim(), g = S.GOALS.filter(function (x) { return !S.state.research.goals[x.id]; })[0], h = "";
    var REWARD = { G1: ["R1「食材調達」研究"], G2: ["R2「特殊食材」研究"], G3: ["2号店の出店", "R4「高速厨房」研究"], G4: ["R3「高級食材」研究", "R5「地域開発」研究"], G5: ["広域キャンペーン広告"], G6: ["エンディング", "自由経営へ"] };
    if (g) {
      var p = S.goalProgress(g.id), nums = (p.text.match(/(\d+)\s*\/\s*(\d+)/) || [0, 0, 1]);
      h += tx(986, 214, 416, 32, g.id + "「" + g.name_ja + "」：" + g.cond_ja, "", "font-size:19.5px;font-weight:900");
      h += tx(986, 262, 60, 28, "進行度", "", "font-size:16px") + bar(1046, 268, 354, 16, Math.min(100, nums[1] / nums[2] * 100)) + tx(1100, 284, 302, 22, p.text, "r", "font-size:16px");
      REWARD[g.id].forEach(function (r, i) { h += tx(1458, 210 + i * 31, 190, 28, r, "", "font-size:15px"); });
    } else h += tx(986, 214, 416, 32, "G1〜G6 をすべて達成しました（自由経営）", "", "font-size:19.5px;font-weight:900");
    App.$("#rs-goal").innerHTML = h;
    App.$("#rs-rp").textContent = S.state.research.rp + " RP";
    App.$("#rs-note").innerHTML = esc(noteText()).replace("」", "」<br>");
  }
  function renderNodes() {
    var h = "";
    RS.nodes.forEach(function (n0, i) {
      var n = view(n0), x = n0.x, y = n0.y, w = n0.w;
      var dim = RS.filter && n0.cat !== RS.filter;
      var cls = "tx abs col" + (dim ? " rs-dim" : "");
      if (n.state === "done") h += '<div class="' + cls + '" ' + bx(x, y, w, 56, "align-items:center") + '><b style="font-size:17px;font-weight:900;letter-spacing:-.5px">' + n.name + '</b><span style="font-size:14px;color:#2e7a14;font-weight:900">✓ ' + (n0.base ? "研究済み" : "研究完了") + "</span></div>";
      else if (n.state === "active") h += '<div class="' + cls + '" ' + bx(x, y, w, 70, "align-items:flex-start") + '><b style="font-size:16.5px;font-weight:900;letter-spacing:-.5px">' + n.name + '</b><span style="font-size:14px;margin-top:4px">研究中…　<b>' + n.progress + "%</b></span></div>" + bar(x - 44, y + 56, 162, 12, n.progress);
      else if (n.state === "open") h += '<div class="' + cls + '" ' + bx(x, y, w, 84, "align-items:center") + '><b style="font-size:16px;font-weight:900;letter-spacing:-.6px">' + n.name + '</b><span style="font-size:14px;margin-top:6px">費用　' + fmtYen(n.cost) + '</span><span style="font-size:14px">⚗ ' + n.rp + "RP・" + n.days + "日</span></div>";
      else h += tx(x, y, w, 28, n.name, "c" + (dim ? " rs-dim" : ""), "font-size:15px;font-weight:900;letter-spacing:-.6px") + tx(x - 46, y + 58, w + 46, 42, "解放条件：<br>" + esc(n.cond.split("・")[0].replace(/（.*/, "")), "col" + (dim ? " rs-dim" : ""), "font-size:13px;line-height:1.5;align-items:center");
      var hb = { done: [x - 70, y - 6, w + 110, 66], active: [x - 52, y - 6, w + 58, 84], open: [x - 70, y - 8, w + 92, 96], locked: [x - 50, y - 8, w + 70, 108] }[n.state];
      h += '<button class="abs rs-hit' + (i === RS.focus ? " focus" : "") + '" ' + box(hb[0], hb[1], hb[2], hb[3]) + ' data-rnode="' + i + '" aria-label="' + esc(n.name) + '"></button>';
    });
    App.$("#rs-nodes").innerHTML = h;
    App.$all("[data-rfilter]").forEach(function (b) { b.style.color = Number(b.dataset.rfilter) === RS.filter ? "#3b2414" : "#fff1d4"; });
  }
  function renderDetail() {
    var n0 = RS.nodes[RS.focus], n = view(n0), h = "";
    h += tx(356, 794, 250, 34, n.name, "", "font-size:22px;font-weight:900;letter-spacing:-.5px");
    h += tx(356, 832, 250, 66, esc(n.desc), "col", "font-size:14.5px;line-height:1.5;font-weight:700;white-space:normal");
    if (n.state === "active") {
      h += tx(634, 792, 120, 24, "研究進行度", "", "font-size:16px") + bar(634, 820, 218, 15, n.progress) + tx(856, 812, 60, 30, n.progress + "%", "r", "font-size:22px;font-weight:900");
      h += tx(636, 846, 160, 24, "⚗ 残り　" + n.left + "日", "", "font-size:16px") + tx(636, 874, 180, 24, "🪙 費用　" + fmtYen(n.cost) + "（支払済）", "", "font-size:15px");
    } else if (n.state === "open") {
      var rp = sim().state.research.rp;
      h += tx(636, 796, 220, 26, "費用　" + fmtYen(n.cost), "", "font-size:18px;font-weight:900") + tx(636, 824, 220, 26, "研究P　" + n.rp + "RP（所持 " + rp + "）", "", "font-size:16px;font-weight:900;" + (rp < n.rp ? "color:#c4301f" : "")) + tx(636, 852, 140, 26, "期間　" + n.days + "日", "", "font-size:16px;font-weight:900");
      h += '<button class="abs btn-red" ' + bx(780, 852, 146, 44, "border-radius:22px;font-size:19px") + ' data-ract="start">研究を開始</button>';
    } else h += tx(636, 806, 290, 80, n.state === "done" ? "✓ 研究済み" : "🔒 " + esc(n.cond), "col", "font-size:14.5px;font-weight:900;white-space:normal;line-height:1.5");
    App.$("#rs-detail").innerHTML = h;
  }
  App.onShow.research = render;
  App.init.push(build);
})();
