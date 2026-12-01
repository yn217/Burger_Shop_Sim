/* Game controller: owns the M2 simulation (sim.js), the real-time loop, and save/load.
   1x = 4 game minutes per real second (store_operations_and_economy.md §1) = 48 ticks/s. */
(function () {
  "use strict";
  var fmtYen = App.fmtYen;
  var M = window.BURGER_MASTER, Sim = window.BurgerSim;
  var G = { sim: null, speed: 1, listeners: [] };
  App.game = G;

  function newGame(seed, difficulty, extra) {
    extra = extra || {};
    G.sim = Sim.createSim(M, { seed: seed == null ? (Date.now() % 100000) : seed, difficulty: difficulty, shopName: extra.shopName, tutorial: !!extra.tutorial, now: function () { return Date.now(); } });
    G.speed = 1; notify();
  }
  G.newGame = newGame;
  /* research locks (R1–R3): an ingredient with unlock_id is usable once that research is done */
  App.locked = function (ing) { return !!ing.unlock_id && !(G.sim && G.sim.isUnlocked(ing.id)); };
  G.on = function (f) { G.listeners.push(f); };
  function notify() { G.listeners.forEach(function (f) { try { f(G.sim); } catch (e) { console.error(e); } }); App.$all('[data-bind="cash"]').forEach(function (n) { var S = G.sim.state; n.textContent = fmtYen(S.cash) + (S.debt ? "（未払い " + fmtYen(S.debt) + "）" : ""); n.style.color = S.debt ? "#ff8a7a" : ""; }); }
  G.notify = notify;

  G.clock = function () { var s = G.sim.state.sec; return String(Math.floor(s / 3600)).padStart(2, "0") + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0"); };
  // spec calendar (progression_and_events.md §3): 120-day year = 12 months x 10 days from April, day 1 = Monday
  G.cal = function (day) { return G.sim.calendar(day == null ? G.sim.state.day : day); };
  G.dateLabel = function (day) { var c = G.cal(day); return c.year + "年目 " + c.month + "月" + c.dom + "日（" + c.weekdayJa + "）"; };
  G.shortDate = function (day) { var c = G.cal(day); return c.month + "月" + c.dom + "日（" + c.weekdayJa + "）"; };
  G.storeName = function () { return G.sim.district.name_ja.replace(/・.*/, "") + "店"; };
  G.phaseLabel = function () {
    var s = G.sim.state;
    return { PLANNING: ["準備中", "（開店前）"], OPEN: ["営業中", s.sec < 43200 ? "（午前）" : s.sec < 50400 ? "（ランチタイム）" : s.sec < 61200 ? "（午後）" : "（ディナー）"], LAST_ORDER: ["ラストオーダー", ""], CLOSING: ["閉店作業中", ""], REPORT: ["営業終了", "（日報）"] }[s.phase];
  };
  G.isRunning = function () { var p = G.sim.state.phase; return p === "OPEN" || p === "LAST_ORDER" || p === "CLOSING"; };
  G.startDay = function () {
    if (!G.sim.startDay()) { if (G.sim.state.gameOver) gameOverModal(); return false; }
    if (G.sim.suspended()) App.toast("未払いが3日続いているため営業停止中です（来店なし）");
    App.toast("営業を開始しました（10:00 開店）"); notify(); eventNotices(); return true;
  };
  G.finishDay = function () {   // fast-forward to the end of the day
    if (G.sim.state.phase === "PLANNING") G.sim.startDay();
    var n = 0; while (G.sim.state.phase !== "REPORT" && n++ < 20000) G.sim.step();
    onDayEnd();
  };
  G.nextDay = function () { if (G.sim.nextDay()) { notify(); App.toast(G.dateLabel() + "の計画を始めます"); eventNotices(); } };
  // event notices (fair start / end, incidents) are shown after the day changes; skipping them never changes effects
  function eventNotices() { setTimeout(function () { if (App.eventNotices) App.eventNotices(false); }, 350); }
  /* game over (7 days unpaid) keeps the last autosave from before it, so "直前のセーブから再開" can go back */
  function onDayEnd() {
    if (G.sim.state.gameOver) { notify(); return gameOverModal(); }
    autosave(); notify(); App.show("report"); App.toast("本日の営業が終了しました");
  }
  function gameOverModal() {
    var go = G.sim.state.gameOver;
    App.modal("ゲームオーバー", go.day + "日目、未払い " + fmtYen(go.debt) + " が7日間続き、経営を続けられなくなりました。\n\n直前の保存データから再開するか、新しく始めてください。", [
      ["日報を見る", function () { App.show("report"); }, "btn-cream"],
      ["新しく始める", function () { newGame(); App.show("dashboard"); }, "btn-cream"],
      ["直前のセーブから再開", function () { G.continueGame(); }, "btn-red"]
    ]);
  }
  G.gameOverModal = gameOverModal;

  /* real-time loop; modals stop game time (UI spec §2) */
  var last = performance.now(), carry = 0;
  setInterval(function () {
    var now = performance.now(), dt = (now - last) / 1000; last = now;
    // the title screen stops the day too (Codex review 2026-12-02: タイトルへ while open kept the store running and autosaved)
    if (!G.sim || !G.isRunning() || !G.speed || G.paused || App.state.view === "title" || !App.$("#modal").classList.contains("hidden")) { carry = 0; return; }
    carry += dt * 48 * G.speed;
    var n = Math.floor(carry); carry -= n;
    for (var k = 0; k < n; k++) { G.sim.step(); if (G.sim.state.phase === "REPORT") { onDayEnd(); return; } }
    if (n) notify();
  }, 200);
  G.setSpeed = function (s) { G.speed = s; notify(); };
  G.pause = function (on) { G.paused = !!on; };

  /* ---------- save / load (data_and_persistence_contract.md §3) ---------- */
  var KEY = "bss-save-";
  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function writeSlot(slot) {
    var store = ls(); if (!store) return App.toast("この環境では保存できません");
    var doc = G.sim.save(slot), text = JSON.stringify(doc);
    // verify before replacing; keep the previous generation as .bak
    var check = Sim.createSim(M); check.load(JSON.parse(text));
    var prev = store.getItem(KEY + slot); if (prev) store.setItem(KEY + slot + ".bak", prev);
    store.setItem(KEY + slot, text);
    return doc;
  }
  function readSlot(slot) {
    var store = ls(); if (!store) return null;
    var text = store.getItem(KEY + slot); if (!text) return null;
    try { var doc = JSON.parse(text); return { doc: doc, ok: true }; } catch (e) { return { ok: false, error: "JSON破損" }; }
  }
  function autosave() { try { writeSlot("auto"); } catch (e) { App.toast("自動保存に失敗しました：" + e.message); } }
  G.autosave = autosave;
  function loadSlot(slot) {
    var r = readSlot(slot);
    if (!r) return App.toast("この枠にはデータがありません");
    try {
      if (!r.ok) throw new Error(r.error);
      var s = Sim.createSim(M); s.load(r.doc); G.sim = s; G.speed = 0; notify();
      App.toast("ロードしました（速度は停止中）"); App.show("dashboard");
    } catch (e) {
      var bak = readSlot(slot + ".bak");
      App.modal("ロードできません", "理由：" + e.message + (bak ? "\n1世代前のバックアップがあります。" : ""), bak ? [["戻る", null, "btn-cream"], ["バックアップを開く", function () { loadSlot(slot + ".bak"); }, "btn-red"]] : null);
    }
  }
  G.hasSave = function () { var s = ls(); return !!(s && (s.getItem(KEY + "auto") || s.getItem(KEY + "1") || s.getItem(KEY + "2") || s.getItem(KEY + "3"))); };
  /* 続きから: the newest save that really loads (checksum and all), backups included — a broken autosave no longer hides a
     good manual slot or its own .bak (Codex review 2026-12-02) */
  G.continueGame = function () {
    var found = [], any = false;
    ["auto", "1", "2", "3"].forEach(function (k) { [k, k + ".bak"].forEach(function (key) {
      var r = readSlot(key); if (!r) return; any = true; if (!r.ok) return;
      try { Sim.createSim(M).load(r.doc); found.push({ k: key, at: r.doc.saved_at || "" }); } catch (e) {}
    }); });
    found.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
    if (found.length) return loadSlot(found[0].k);
    if (any) return App.modal("ロードできません", "保存データはありますが、すべて破損しています（バックアップを含む）。", [["戻る", null, "btn-cream"], ["新しく始める", function () { newGame(); App.show("dashboard"); }, "btn-red"]]);
    App.toast("セーブデータがありません。新規ゲームを始めます"); newGame(); App.show("dashboard");
  };
  function slotLine(k) {
    var r = readSlot(k); if (!r) return "空き";
    if (!r.ok) return "破損";
    var p = r.doc.payload; return p.day + "日目 " + p.phase + "　資金 " + fmtYen(p.cash) + "　" + new Date(r.doc.saved_at).toLocaleString("ja-JP");
  }
  App.settings = function () {
    var P = App.prefs, EFFECT = { normal: "通常（約3秒）", fast: "速い（約1秒）", off: "なし" }, DISPLAY = { fit: "画面に合わせる", fit_small: "縮小のみ（拡大しない）", native: "等倍 1672×941" };
    var body = "保存枠\n1：" + slotLine("1") + "\n2：" + slotLine("2") + "\n3：" + slotLine("3") + "\n自動：" + slotLine("auto") +
      "\n\n音量：" + P.volume + "%（効果音とBGM。0%＝オフが初期値）\n演出速度：" + EFFECT[P.effect] + "（試食の演出。クリックでもスキップ可）\n表示サイズ：" + DISPLAY[P.display] +
      "\n\n下のボタンで設定を切り替えられます（この端末にだけ保存）。";
    function cycle(k, list) { var i = list.indexOf(P[k]); App.setPref(k, list[(i + 1) % list.length]); if (k === "volume" && App.soundRefresh) { App.soundRefresh(); App.sfx("coin"); } App.settings(); }
    App.modal("システム（セーブ／ロード・設定）", body, [
      ["音量 " + P.volume + "%", function () { cycle("volume", [0, 50, 100]); }, "btn-cream"],
      ["演出 " + EFFECT[P.effect].replace(/（.*/, ""), function () { cycle("effect", ["normal", "fast", "off"]); }, "btn-cream"],
      ["表示 " + DISPLAY[P.display].replace(/（.*|\s.*/, ""), function () { cycle("display", ["fit", "fit_small", "native"]); }, "btn-cream"],
      "-",
      ["閉じる", null, "btn-cream"],
      ["タイトルへ", function () { App.show("title"); }, "btn-cream"],
      ["ロード", function () { App.modal("ロードする枠", "どの枠を読み込みますか？", [["1", function () { loadSlot("1"); }, "btn-cream"], ["2", function () { loadSlot("2"); }, "btn-cream"], ["3", function () { loadSlot("3"); }, "btn-cream"], ["自動", function () { loadSlot("auto"); }, "btn-cream"]]); }, "btn-cream"],
      ["保存", function () {
        App.modal("保存する枠", "保存先を選んでください（上書き時は前の内容を1世代バックアップします）。", ["1", "2", "3"].map(function (k) { return [k, function () { var go = function () { try { writeSlot(k); App.toast("枠" + k + "に保存しました"); } catch (e) { App.toast("保存に失敗しました：" + e.message); } }; if (readSlot(k)) App.confirm("上書きの確認", "枠" + k + "：" + slotLine(k) + "\nを上書きします。", "上書き", go); else go(); }, "btn-cream"]; }));
      }, "btn-red"]
    ]);
  };

  App.init.unshift(function () { newGame(1); });
})();
