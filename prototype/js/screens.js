/* Screens other than the burger editor. Layout coordinates are the mockup pixels (1672×941). */
(function () {
  "use strict";
  var $ = App.$, el = App.el, esc = App.esc, fmtYen = App.fmtYen;
  var S = window.BurgerScoring;
  function box(x, y, w, h) { return 'style="--x:' + x + ";--y:" + y + ";--w:" + w + ";--h:" + h + '"'; }
  App.box = box;

  /* ---------- UI01 タイトル ---------- */
  var ICON_TITLE = {
    burger: '<svg viewBox="0 0 48 48"><path d="M5 22C5 13 13 8 24 8s19 5 19 14z" fill="#f8c14a" stroke="#7a3a0c" stroke-width="2.5"/><rect x="3" y="24" width="42" height="6" rx="3" fill="#7bc043" stroke="#3d6a14" stroke-width="2"/><rect x="5" y="30" width="38" height="5" rx="2.5" fill="#8a4b1e"/><path d="M6 36h36v1a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#f8c14a" stroke="#7a3a0c" stroke-width="2.5"/><g fill="#fff"><circle cx="16" cy="15" r="1.2"/><circle cx="24" cy="13" r="1.2"/><circle cx="31" cy="16" r="1.2"/></g></svg>',
    folder: '<svg viewBox="0 0 48 48"><path d="M4 12h15l4 5h21v23H4z" fill="#e48a1f"/><path d="M4 20h40l-3 20H4z" fill="#f6a93a"/></svg>',
    gear: '<svg viewBox="0 0 48 48"><path fill="#5a1f0e" d="M27 4l1 5.6a15 15 0 0 1 4.4 2.5l5.3-2 3.6 6.2-4.3 3.6a15 15 0 0 1 0 5.2l4.3 3.6-3.6 6.2-5.3-2a15 15 0 0 1-4.4 2.5L27 44h-6l-1-5.6a15 15 0 0 1-4.4-2.5l-5.3 2-3.6-6.2 4.3-3.6a15 15 0 0 1 0-5.2L6.7 16.3l3.6-6.2 5.3 2a15 15 0 0 1 4.4-2.5L21 4zM24 17a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/></svg>',
    exit: '<svg viewBox="0 0 48 48"><path fill="#5a1f0e" d="M8 6h20v8h-4V10H12v28h12v-4h4v8H8z"/><path fill="#5a1f0e" d="M28 6l12 4v30l-12 4z" opacity=".85"/><path fill="#5a1f0e" d="M16 22h10v-5l8 7-8 7v-5H16z"/></svg>'
  };
  function buildTitle() {
    $("#view-title").innerHTML =
      '<div class="bg"></div>' +
      '<img class="title-rikka abs" ' + box(-150, 40, 900, 1350) + ' src="assets/character/koharu_rikka_staff_cutout.png" alt="店長 小春六花" style="object-fit:contain;object-position:50% 0">' +
      '<img class="abs" ' + box(515, 395, 710, 480) + ' src="placeholder/feather_title_food.png" alt="看板バーガーとポテト・ドリンク">' +
      '<img class="abs" ' + box(626, 14, 822, 336) + ' src="placeholder/cut_logo_title.png" alt="Burger Shop Sim バーガーショップストーリー">' +
      '<div class="title-check"></div>' +
      '<img class="abs" ' + box(1478, 718, 176, 166) + ' src="placeholder/cut_mascot.png" alt="">' +
      '<button class="title-btn primary abs" ' + box(1133, 406, 446, 92) + ' data-title="new">' + ICON_TITLE.burger + "New Game</button>" +
      '<button class="title-btn abs" ' + box(1163, 520, 390, 70) + ' data-title="continue">' + ICON_TITLE.folder + "Continue</button>" +
      '<button class="title-btn abs" ' + box(1163, 606, 390, 70) + ' data-title="settings">' + ICON_TITLE.gear + "Settings</button>" +
      '<button class="title-btn abs" ' + box(1163, 692, 390, 70) + ' data-title="exit">' + ICON_TITLE.exit + "Exit</button>" +
      '<div class="title-footer"><span class="copy">© 2025 Burger Shop Sim Project / KAKOGAWA GAMES Co., Ltd.　All Rights Reserved.</span><span class="ver">Ver. 1.0.0</span><span class="bar"></span>' +
      '<span class="key" style="left:1392px"><i>A</i>決定</span><span class="key" style="left:1528px"><i>B</i>戻る</span></div>';
    $("#view-title").addEventListener("click", function (e) {
      var b = e.target.closest("[data-title]"); if (!b) return;
      var k = b.dataset.title;
      if (k === "new") App.modal("新規ゲーム", "店名：バーガーショップ加古川\n難易度：ふつう　チュートリアル：あり\n\n加古川西・米田方面の空き店舗から開業します（資金 ¥3,000,000・スタッフ2人）。", [["戻る", null, "btn-cream"], ["はじめる", function () { var go = function () { App.game.newGame(); App.show("dashboard"); }; if (App.game.hasSave()) App.confirm("新規ゲーム", "新しく始めても、保存枠のデータはそのまま残ります（保存時に上書き確認）。", "はじめる", go); else go(); }, "btn-red"]]);
      else if (k === "continue") App.game.continueGame();
      else if (k === "settings") App.settings();
      else App.modal("ゲーム終了", "試作画面のため、ウィンドウは閉じません。");
    });
  }

  /* ---------- UI07 試食結果 ---------- */
  var T_ROWS = [["味", "🍔"], ["食感", "≋"], ["香り", "♨"], ["見た目", "📷"], ["ボリューム", "🥞"], ["ヘルシーさ", "🌿"], ["手軽さ", "◷"], ["話題性", "✳"]];
  var tastingFrom = "recipe", tastingName = "";
  function laurel(flip) {
    var leaves = "";
    for (var i = 0; i < 7; i++) { var a = 200 - i * 22, r = 110; var x = 120 + Math.cos(a * Math.PI / 180) * r, y = 140 - Math.sin(a * Math.PI / 180) * r * 1.15; leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="17" ry="8" transform="rotate(' + (-a + 90 + (i % 2 ? 25 : -5)) + " " + x.toFixed(1) + " " + y.toFixed(1) + ')"/>'; }
    return '<svg class="laurel-big" viewBox="0 0 140 280" style="transform:' + (flip ? "scaleX(-1)" : "none") + '"><path d="M120 270C30 230 10 120 50 20"/>' + leaves + "</svg>";
  }
  function buildTasting() {
    var rows = "";
    T_ROWS.forEach(function (r, i) {
      rows += '<div class="t-row" style="top:' + (106 + i * 46) + 'px"><span class="ic">' + r[1] + '</span><span class="lb">' + r[0] + '</span><span class="bar"><i data-axis="' + i + '"></i></span><span class="v" data-axisv="' + i + '">0</span></div>';
    });
    $("#view-tasting").innerHTML =
      '<div class="bg"></div><div class="glow"></div>' +
      '<img class="abs" ' + box(14, 10, 336, 122) + ' src="placeholder/cut_logo_corner.png" alt="Burger Shop Sim">' +
      '<img class="abs" ' + box(-110, 60, 820, 1230) + ' src="assets/character/koharu_rikka_staff_cutout.png" alt="店長 小春六花" style="object-fit:contain;object-position:50% 0;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))">' +
      '<div class="abs" ' + box(512, 18, 110, 130) + ">" + laurel(false) + "</div>" +
      '<div class="abs" ' + box(1052, 18, 110, 130) + ">" + laurel(true) + "</div>" +
      '<div class="t-banner abs" ' + box(574, 40, 520, 92) + '><span><small>✕</small>試食結果<small>★</small></span></div>' +
      '<img class="abs" ' + box(800, 124, 95, 48) + ' src="placeholder/taste_crown.png" alt="">' +
      '<div class="abs" ' + box(590, 150, 120, 300) + ">" + laurel(false) + "</div>" +
      '<div class="abs" ' + box(968, 150, 120, 300) + ">" + laurel(true) + "</div>" +
      '<div class="t-rank-ribbon abs" ' + box(730, 172, 212, 46) + ">総合ランク</div>" +
      '<div class="t-rank abs" id="t-rank" ' + box(640, 205, 400, 190) + ">SSS</div>" +
      '<div class="t-stars abs" id="t-stars" ' + box(726, 384, 222, 50) + ">★★★★★</div>" +
      '<img class="abs" ' + box(560, 460, 625, 368) + ' src="placeholder/feather_taste_food.png" alt="試食したバーガー" id="t-food">' +
      '<div class="t-bubble abs" ' + box(24, 632, 448, 168) + '><div class="main" id="t-say">これは<br><em>大ヒット</em>の予感!</div><div class="sub" id="t-reason"></div></div>' +
      '<div class="t-panel abs" ' + box(1148, 92, 488, 568) + ">" +
      '<div class="t-panel-head abs" ' + box(92, 28, 304, 52) + ">★ 評価詳細 ★</div>" + rows +
      '<div class="t-total abs" ' + box(22, 486, 444, 66) + '>👑 総合評価 <b id="t-total">0</b><small>/100</small></div></div>' +
      '<div class="t-footer"></div><div class="title-check" style="top:830px;opacity:.9"></div>' +
      '<img class="abs" ' + box(1478, 718, 176, 166) + ' src="placeholder/cut_mascot.png" alt="">' +
      '<button class="btn-cream btn-taste abs" ' + box(192, 842, 366, 76) + ' data-taste="edit"><span style="color:#c4301f;font-size:34px">⟳</span>レシピを編集し直す</button>' +
      '<button class="btn-cream btn-taste abs" ' + box(584, 842, 360, 76) + ' data-taste="save"><svg width="30" height="30" viewBox="0 0 28 28"><path fill="#3b2414" d="M3 3h18l4 4v18H3zM7 3v7h12V3M8 16h12v9H8z"/></svg>レシピを保存</button>' +
      '<button class="btn-red btn-taste-red abs" ' + box(1012, 818, 462, 106) + ' data-taste="register"><img src="placeholder/tab_buns.png" alt="" style="height:52px">メニュー登録</button>';
    $("#view-tasting").addEventListener("click", function (e) {
      var b = e.target.closest("[data-taste]"); if (!b) return;
      var k = b.dataset.taste;
      if (k === "edit") App.show(tastingFrom);
      else if (k === "save") App.recipe.saveRecipe();
      else if (tastingFrom === "product") App.productRegister(); else App.recipe.register();
    });
  }
  var SAY = { SSS: ["これは<br><em>大ヒット</em>の予感!", 44], S: ["これは<br><em>大ヒット</em>の予感!", 44], A: ["なかなかの<br><em>好評価</em>だね!", 44], B: ["もうひと<em>工夫</em><br>ほしいかも", 42], C: ["まだまだ<br><em>改良</em>が必要!", 42], F: ["これは…<br><em>作り直し</em>かな", 42] };
  App.tasting = function (res, name, from) {
    tastingFrom = from || "recipe"; tastingName = name || "";
    App.show("tasting");
    if (!res) return;
    $("#t-rank").textContent = res.rank;
    $("#t-rank").style.fontSize = res.rank.length === 3 ? "200px" : res.rank.length === 2 ? "200px" : "210px";
    var stars = { SSS: 5, S: 5, A: 4, B: 3, C: 2, F: 1 }[res.rank];
    $("#t-stars").textContent = "★★★★★".slice(0, stars) + "☆☆☆☆☆".slice(0, 5 - stars);
    res.axes.forEach(function (v, i) {
      var d = S.displayInt(v);
      App.$('[data-axis="' + i + '"]').style.width = d + "%";
      App.$('[data-axisv="' + i + '"]').textContent = d;
    });
    $("#t-total").textContent = res.display_score;
    $("#t-say").innerHTML = SAY[res.rank][0];
    // biggest positive / negative factors (spec UI07: show reasons tied to numbers)
    var idx = res.axes.map(function (v, i) { return i; });
    var w = [0.35, 0.15, 0.1, 0.1, 0.1, 0.05, 0.1, 0.05];
    var hi = idx.slice().sort(function (a, b) { return res.axes[b] * w[b] - res.axes[a] * w[a]; })[0];
    var lo = idx.slice().sort(function (a, b) { return (100 - res.axes[b]) * w[b] - (100 - res.axes[a]) * w[a]; })[0];
    var reason = "強み：" + T_ROWS[hi][0] + " " + S.displayInt(res.axes[hi]) + "　課題：" + T_ROWS[lo][0] + " " + S.displayInt(res.axes[lo]);
    if (res.cap_reason === "no_filling") reason = "具材がないため総合は39点が上限です";
    else if (lo === 4) reason += "（量が少なめ）"; else if (lo === 6) reason += "（高すぎて食べにくい）"; else if (lo === 5) reason += "（脂・塩が多め）"; else if (lo === 7) reason += "（もっと個性を）";
    $("#t-reason").textContent = reason;
  };

  App.init.push(function () { buildTitle(); buildTasting(); });
  App.onShow.tasting = function () { if (!App.$("#t-total").textContent || App.$("#t-total").textContent === "0") { var r = App.recipe; if (r && r.state.result) setTimeout(function () { App.tasting(r.state.result, "", "recipe"); }, 0); } };
})();
