/* First-day tutorial (game_design.md / progression_and_events.md §1):
 * 定番開発 → 試食 → 価格設定 → サイド追加 → セット登録 → 仕入れ → 初営業 → 日次報告.
 * It only guides: the start (cash, menu, stock) is identical with or without it, and the step is kept in the save (sim.state.tutorial).
 * No registered mockup: a small card in the screens' cream style that can be folded away. */
(function () {
  "use strict";
  var esc = App.esc;
  var STEPS = [
    { go: "recipe", t: "定番バーガーの開発", d: "バーガー開発画面です。食材を足したり外したりすると、評価と原価がすぐ変わります。初期メニューの定番バーガーを見てみましょう。", manual: true },
    { go: "recipe", t: "試食", d: "右上の「試食して評価」を押すと評価ランクが出ます。演出中は時間が止まり、クリックでスキップできます。", wait: "赤枠の「試食して評価」を押すと次へ進みます", target: '[data-action="taste"]', done: function (v) { return v === "tasting"; } },
    { go: "menu", t: "価格の設定", d: "メニュー・価格画面では販売価格を変えられます。原価と粗利を見ながら決めます。どれか1品の価格を「−」「＋」か入力で変えてみましょう。", wait: "赤枠の「＋」などで価格を1回変えると次へ進みます", target: "[data-mp]", done: function (v, S) { return priceChanged(S); } },
    { go: "product", t: "サイドの追加", d: "サイド・ドリンク開発です。ポテトやシェイクの組み合わせを試して評価を確かめます。", manual: true },
    { go: "set", t: "セットの登録", d: "セット開発でバーガー＋サイド＋ドリンクを組みます。初期メニューには定番セットがあり、単品よりセットの方が利益を出しやすくなっています。", manual: true },
    { go: "inventory", t: "仕入れ", d: "在庫と期限を確認し、足りない食材を発注します。食材カードを押すと発注リストに入ります。通常発注は翌日入荷、足りないときは割高な緊急発注もできます。", wait: "赤枠の「この内容で発注する」で発注すると次へ進みます", target: '[data-inv="order"]', done: function (v, S) { return S.state.purchases.length > purchases0; } },
    { go: "dashboard", t: "初営業", d: "店舗画面の「営業開始」で10:00に開店します。ここから時間が進み、お客さんが来店します。速度は×1〜×4で変えられます。", wait: "赤枠の「営業開始」を押すと次へ進みます", target: "#db-main", done: function (v, S) { return S.state.phase !== "PLANNING"; } },
    { go: null, t: "日報", d: "閉店すると日報が出ます。売上・利益・人気商品・離脱理由を見て、翌日の価格や仕入れを直しましょう。", wait: "閉店して日報が出たら完了です", done: function (v) { return v === "report"; } }
  ];
  var folded = false, card = null, shownStep = -1;
  /* price / order steps are done by doing them once (Codex UX review 2026-12-02: 次へ let a player reach the first day
     without ever changing a price or ordering). Baselines are taken when the step starts. */
  var prices0 = null, purchases0 = 0, baseStep = -1;
  function baseline(k, S) { if (baseStep === k) return; baseStep = k; prices0 = S.state.menu.map(function (m) { return m.id + ":" + m.price; }).join(","); purchases0 = S.state.purchases.length; }
  function priceChanged(S) { return prices0 != null && S.state.menu.map(function (m) { return m.id + ":" + m.price; }).join(",") !== prices0; }
  // the card sits away from the controls it talks about: on 開発 over the read-only 客層 panel, not the stack / save row
  var CARD_AT = { recipe: { left: "1132px", top: "548px" } };

  function sim() { return App.game && App.game.sim; }
  function step() { var S = sim(); return S && S.state.tutorial ? S.state.tutorial.step : null; }
  function finish(msg) { sim().setTutorial(null); render(); if (msg) App.toast(msg); }
  function check(view) {
    var S = sim(), k = step(); if (k == null) return render();
    baseline(k, S);
    if (STEPS[k] && !STEPS[k].manual && STEPS[k].done(view || App.state.view, S)) advance();
    else render();
  }
  function advance() {
    var k = step();
    if (k + 1 >= STEPS.length) return finish("チュートリアル完了！ここからは自由に経営しましょう");
    sim().setTutorial(k + 1); folded = false; render();
  }
  /* red ring on the one control that moves the tutorial on: the page's own button on an action step (試食して評価 /
     営業開始), else the card's 次へ / この画面へ (user 2026-12-02: show which button to press next) */
  function mark(k) {
    var s = k == null ? null : STEPS[k], here = s && (!s.go || App.state.view === s.go);
    var want = !s || folded ? null : here && s.target ? document.querySelector(s.target) : card && card.querySelector('[data-tut="next"], [data-tut="go"]');
    Array.prototype.forEach.call(document.querySelectorAll(".tut-target"), function (e) { if (e !== want) e.classList.remove("tut-target"); });
    if (want && want.offsetParent) want.classList.add("tut-target");
  }
  function render() {
    var k = step();
    if (k == null) { if (card) card.classList.add("hidden"); shownStep = -1; mark(null); return; }
    try { paint(k); } finally { mark(k); }
  }
  function paint(k) {
    if (!card) {
      card = document.createElement("div"); card.id = "tutorial"; card.className = "tut";
      document.getElementById("toast").before(card);
      card.addEventListener("click", function (e) {
        var b = e.target.closest("[data-tut]"); if (!b) return;
        var a = b.dataset.tut;
        if (a === "go") App.show(STEPS[step()].go);
        else if (a === "next" || a === "skip") advance();
        else if (a === "fold") { folded = !folded; render(); }
        else if (a === "end") App.confirm("チュートリアルをやめる", "残りの案内をすべて閉じます（あとから再開はできません）。ゲームの内容や初期資産は変わりません。", "やめる", function () { finish("チュートリアルを終了しました"); });
      });
    }
    var s = STEPS[k], here = !s.go || App.state.view === s.go;
    card.classList.remove("hidden"); card.classList.toggle("folded", folded);
    var at = !folded && CARD_AT[App.state.view]; card.style.left = at ? at.left : ""; card.style.top = at ? at.top : "";
    if (shownStep === k && card.dataset.folded === String(folded) && card.dataset.here === String(here)) return;
    shownStep = k; card.dataset.folded = String(folded); card.dataset.here = String(here);
    card.innerHTML = folded
      ? '<button class="tut-pill" data-tut="fold">📘 チュートリアル ' + (k + 1) + "/" + STEPS.length + "：" + esc(s.t) + "</button>"
      : '<div class="tut-hd"><b>📘 チュートリアル ' + (k + 1) + "/" + STEPS.length + "</b><span>" + esc(s.t) + '</span><button class="tut-x" data-tut="fold" aria-label="たたむ">－</button></div>' +
        '<p class="tut-d">' + esc(s.d) + "</p>" + (here && s.wait ? '<p class="tut-wait">▶ ' + esc(s.wait) + "</p>" : "") +
        '<div class="tut-dots">' + STEPS.map(function (_, i) { return "<i" + (i < k ? ' class="ok"' : i === k ? ' class="on"' : "") + "></i>"; }).join("") + "</div>" +
        // the step's own action (or 次へ) is the way forward; quitting the whole tutorial is a small link on the left so it
        // isn't read as "close this card" (user 2026-12-02)
        '<div class="tut-acts"><button class="tut-quit" data-tut="end">チュートリアルをやめる</button>' +
        (!here ? '<button class="btn-red" data-tut="go">この画面へ</button>'
          : s.manual ? '<button class="btn-red" data-tut="next">次へ ▶</button>'
          : '<button class="btn-cream" data-tut="skip">この手順を飛ばす</button>') + "</div>";
  }
  App.tutorialSteps = STEPS;
  App.afterShow.push(function (v) { check(v); });
  App.init.push(function () { setInterval(function () { if (step() != null) check(); else if (card && !card.classList.contains("hidden")) render(); }, 500); });
})();
