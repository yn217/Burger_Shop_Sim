/* UI10 スタッフ管理 — 09_staff_management.png (plate + HTML). */
(function () {
  "use strict";
  var esc = App.esc, fmtYen = App.fmtYen, box = App.box, tx = App.tx, SVG = App.SVG, bx = App.bx, plate = App.plate, bar = App.bar;
  var ROLE = { 調理: ["#b3231c", "🔪"], 接客: ["#2f8a6a", "🛎"], レジ: ["#d99a1a", "🔑"], 店長: ["#6a4aa8", "👑"] };
  // Sample roster from the mockup (hiring/training/schedule simulation not implemented yet).
  var ST = {
    sel: 0,
    staff: [
      { name: "山内 かなで", role: "調理", lv: 5, mood: 1, wage: 1250, type: "アルバイト", days: 98, fatigue: 28, motivation: 86, desc: "調理が得意で、スピードも速い。\n新メニューにも意欲的。", skills: [5, 85, 5, 83, 4, 76, 4, 73, 4, 78], traits: ["料理好き", "向上心が高い", "スピード重視"] },
      { name: "藤原 たくみ", role: "接客", lv: 4, mood: 1, wage: 1150, type: "アルバイト", days: 64, fatigue: 35, motivation: 78, desc: "笑顔の接客が評判。\n混雑時も落ち着いて対応できる。", skills: [3, 58, 4, 72, 3, 66, 3, 60, 4, 80], traits: ["接客上手", "冷静"] },
      { name: "大西 みなみ", role: "レジ", lv: 4, mood: 1, wage: 1150, type: "パート", days: 120, fatigue: 22, motivation: 80, desc: "会計が正確で速い。\n常連客の顔をよく覚えている。", skills: [2, 45, 4, 74, 4, 78, 3, 55, 4, 76], traits: ["几帳面", "記憶力"] },
      { name: "中村 けいすけ", role: "調理", lv: 3, mood: 0, wage: 1100, type: "アルバイト", days: 41, fatigue: 48, motivation: 62, desc: "グリル担当。\n疲れがたまりやすいので休みを入れたい。", skills: [3, 66, 3, 61, 3, 58, 2, 44, 3, 60], traits: ["グリル得意"] },
      { name: "田中 あや", role: "接客", lv: 3, mood: 0, wage: 1100, type: "アルバイト", days: 30, fatigue: 40, motivation: 65, desc: "学生アルバイト。\n夕方シフトが中心。", skills: [2, 40, 3, 60, 3, 57, 3, 62, 3, 66], traits: ["明るい"] },
      { name: "松本 ゆうた", role: "調理", lv: 2, mood: 0, wage: 1100, type: "アルバイト", days: 18, fatigue: 30, motivation: 70, desc: "新人。\n揚げ物担当として育成中。", skills: [2, 48, 2, 45, 2, 50, 2, 40, 2, 55], traits: ["素直"] },
      { name: "森 さくら", role: "レジ", lv: 2, mood: 1, wage: 1100, type: "アルバイト", days: 12, fatigue: 20, motivation: 82, desc: "新人。\n明るく、覚えが早い。", skills: [1, 30, 2, 46, 2, 48, 2, 44, 3, 64], traits: ["覚えが早い"] },
      { name: "小林 しんじ", role: "店長", lv: 6, mood: 1, wage: 1600, type: "正社員", days: 420, fatigue: 32, motivation: 84, desc: "店舗の責任者。\n人員配置と仕入れを管理する。", skills: [5, 80, 4, 75, 5, 86, 4, 70, 5, 88], traits: ["統率力", "経験豊富"] }
    ],
    shift: ["早中中休早遅遅", "中中休早中中休", "早休中中中早中", "遅遅中早休中遅", "中早早休遅遅中", "休遅早中中休早", "中中遅遅早中休", "早早中中中早早"].map(function (r) { return r.split(""); })
  };
  App.staffData = ST;
  // portraits by staff name (Codex art). 山内 かなで keeps the mockup's own portrait: the koharu_rikka image was
  // withdrawn on 2026-12-01 (user: it appears to be a ComfyUI 小春六花 generation, not a game character)
  var PORTRAIT = {};
  var ROWS = [[287, 353], [360, 425], [430, 492], [498, 562], [568, 632], [636, 700], [703, 765], [770, 830]];
  var COLS = [1112, 1189, 1266, 1343, 1420, 1497, 1574], CW = 74;
  var SHIFT_STYLE = { 早: "#8fd06a", 中: "#f7c45a", 遅: "#c4a2ea", 通: "#f19a6a", 休: "#e0dcd2" };
  var ORDER = "早中遅通休";
  function hhmm(sec) { return Math.floor(sec / 3600) + ":" + String(Math.floor(sec % 3600 / 60)).padStart(2, "0"); }
  function shiftLabel(k) { var r = App.game && App.game.sim.SHIFTS[k]; return r ? hhmm(r[0]) + "–" + hhmm(r[1]) : "休み"; }
  /* hired staff (first N rows) use the sim's weekly shifts; the other mockup rows stay as 採用候補 */
  function hiredN() { return App.game ? App.game.sim.state.staff.length : 2; }
  function codeAt(r, c) { var st = App.game && App.game.sim.state.staff[r]; return st ? (st.shifts || [])[c] || "通" : ST.shift[r][c]; }
  function weekDays() { var sim = App.game.sim, d = sim.state.day, wd = sim.calendar(d).weekday; return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return sim.calendar(d - wd + i); }); }

  function build() {
    var h = plate("staff", 54);
    h += tx(118, 72, 310, 56, "スタッフ管理", "", "font-size:50px;font-weight:900;color:#fff4dc;text-shadow:0 3px 0 #5a0c06");
    h += tx(468, 88, 430, 32, "スタッフの採用・育成・配置・シフトを管理します。", "w", "font-size:19px;font-weight:700");
    ["スタッフ一覧", "シフト設定", "育成・研修", "採用"].forEach(function (t, i) { h += '<button class="tx abs" ' + bx([95, 346, 566, 782][i], 166, [140, 116, 110, 56][i], 36, "font-size:22px;font-weight:900;" + (i ? "color:#fff1d4" : "")) + ' data-stab="' + i + '">' + t + "</button>"; });
    h += '<select class="abs inv-sel" ' + bx(28, 234, 202, 34, "border-radius:17px;font-size:17px") + ' aria-label="絞り込み"><option>すべてのスタッフ</option><option>調理</option><option>接客</option><option>レジ</option></select>';
    h += tx(270, 234, 126, 34, '在籍 <b id="st-count" style="font-size:21px;margin:0 4px">2</b> / 4人', "", "font-size:18px");
    h += '<div id="st-list"></div><div id="st-profile"></div>';
    // shift panel
    h += tx(986, 184, 310, 40, 'シフト設定 <small style="font-size:21px;margin-left:6px">(加古川駅前店)</small>', "w", "font-size:29px;font-weight:900");
    h += tx(1390, 190, 128, 28, "今週の人件費見込", "", "font-size:15px") + tx(1520, 188, 124, 32, '<span id="st-cost"></span>', "r", "font-size:22px;font-weight:900");
    h += '<button class="pill-btn abs" ' + bx(950, 239, 112, 31, "border-radius:16px") + ' data-week="-1">‹ 前の週</button>';
    h += tx(1150, 238, 256, 32, '<span id="st-week"></span>', "c", "font-size:19px;font-weight:900");
    h += '<button class="pill-btn abs" ' + bx(1516, 239, 112, 31, "border-radius:16px") + ' data-week="1">次の週 ›</button>';
    h += tx(978, 284, 128, 28, "スタッフ", "c w", "font-size:17px");
    COLS.forEach(function (x, i) { h += tx(x, 284, CW, 28, '<span data-wd="' + i + '"></span>', "c w", "font-size:17px;font-weight:900"); });
    h += '<div id="st-grid"></div>';
    h += tx(938, 618, 90, 30, "シフト凡例", "", "font-size:17px");
    [["早", "早番", 1040], ["中", "中番", 1168], ["遅", "遅番", 1296], ["通", "通し", 1424], ["休", "", 1552]].forEach(function (l) { h += '<span class="abs st-cell" ' + bx(l[2], 622, 30, 22, "background:" + SHIFT_STYLE[l[0]] + ";font-size:14px") + ">" + l[0] + "</span>" + tx(l[2] + 34, 612, 96, 40, l[1] + (l[1] ? "<br>" : "") + '<span data-lg="' + l[0] + '"></span>', "", "font-size:12.5px;line-height:1.25"); });
    h += tx(936, 688, 290, 26, '店舗の人員状況 <small style="font-size:15px" id="st-today"></small>', "", "font-size:18px;font-weight:900");
    [["調理", "✂", 948], ["接客", "👥", 1066], ["レジ", "🖨", 1182], ["店長", "👑", 1298]].forEach(function (c, i) {
      h += tx(c[2], 730, 100, 28, '<span style="margin-right:6px;font-size:18px">' + c[1] + "</span>" + c[0], "", "font-size:17px");
      h += tx(c[2] + 10, 762, 90, 34, '<span data-need="' + i + '"></span>', "", "font-size:24px;font-weight:900");
    });
    h += tx(1420, 706, 226, 40, '<span style="font-size:30px;margin-right:6px">👍</span><span id="st-ok">シフトは適正です</span>', "", "font-size:22px;font-weight:900;color:#2e7a14");
    h += tx(1428, 748, 212, 46, '<span id="st-ok2">現在の人員で、想定来客数<br>に対応できます。</span>', "col", "font-size:15px;font-weight:700;line-height:1.5");
    // bottom
    h += '<button class="btn-cream btn-bottom abs" ' + bx(16, 868, 178, 56, "border-radius:28px") + ' data-go="dashboard"><span style="font-size:32px">‹</span>戻る</button>';
    h += '<button class="btn-green abs" ' + bx(360, 866, 310, 60, "border-radius:30px;font-size:27px") + ' data-sact="hire">' + SVG.people.replace(/#3b2414/g, "#fff").replace("<svg", '<svg width="40" height="40"') + "スタッフを採用</button>";
    h += '<button class="btn-cream btn-bottom abs" ' + bx(692, 866, 238, 60, "border-radius:30px") + ' data-sact="train">🎓 育成・研修</button>';
    h += '<button class="btn-cream btn-bottom abs" ' + bx(952, 866, 266, 60, "border-radius:30px") + ' data-sact="auto">⟳ 配置の自動調整</button>';
    h += '<button class="btn-red abs" ' + bx(1254, 864, 402, 64, "border-radius:32px;font-size:30px") + ' data-sact="save">' + SVG.cal.replace(/#3b2414/g, "#fff4dc").replace("<svg", '<svg width="40" height="40"') + "シフトを確定する</button>";
    var view = App.$("#view-staff"); view.innerHTML = h;
    renderList(); renderProfile(); renderGrid();
    view.addEventListener("click", function (e) {
      var t = e.target.closest("[data-st],[data-cell],[data-sact],[data-stab],[data-week]"); if (!t) return;
      var d = t.dataset;
      if (d.st) { ST.sel = Number(d.st); renderList(); renderProfile(); }
      else if (d.cell) {
        var p = d.cell.split(","), r = Number(p[0]), c = Number(p[1]);
        if (r >= hiredN()) return App.toast("採用候補のスタッフです。採用するとシフトを組めます");
        var next = ORDER[(ORDER.indexOf(codeAt(r, c)) + 1) % ORDER.length];
        if (!App.game.sim.setShift(r, c, next)) return App.toast("今日のシフトは営業開始後は変更できません");
        App.game.notify(); renderGrid();
      }
      else if (d.week) App.toast("シフトは毎週同じ曜日の設定がくり返されます");
      else if (d.stab) { var k = Number(d.stab); if (k === 2) act("train"); else if (k === 3) act("hire"); else if (k === 1) App.toast("右のシフト表をクリックすると 早→中→遅→通→休 の順に変わります"); }
      else act(d.sact);
    });
  }
  function act(k) {
    var sim = App.game.sim;
    if (k === "hire") {
      var n = sim.state.staff.length;
      if (sim.state.phase !== "PLANNING") return App.toast("スタッフ数は営業開始前（計画中）に変更できます");
      return App.modal("スタッフ数（M2：1〜4人）", "現在 " + n + "人・人件費 " + fmtYen(n * 1100 * 12) + "/日\n1人：固定費は半減しますが、混雑時に待ち時間が増えます。", [["1人減らす", function () {
        if (n <= 1) return App.toast("スタッフは最低1人必要です");
        var nm = (ST.staff[n - 1] || {}).name || "最後に採用したスタッフ";
        App.confirm("解雇の確認", nm + " が退職します。\n人件費は ¥13,200/日 減りますが、混雑時の待ち時間が増えます。\nこの人のシフト設定は失われます。", "解雇する", function () { sim.setStaffCount(n - 1); App.game.notify(); renderList(); App.toast("スタッフ " + sim.state.staff.length + "人"); });
      }, "btn-cream"], ["1人増やす", function () { App.confirm("採用の確認", "時給 ¥1,100 × 12時間 = ¥13,200/日 の人件費が増えます。", "採用する", function () { sim.setStaffCount(n + 1); App.game.notify(); renderList(); App.toast("スタッフ " + sim.state.staff.length + "人"); }); }, "btn-red"]]);
    }
    else if (k === "train") App.modal("育成・研修", "選択中：" + ST.staff[ST.sel].name + "\n調理研修（3日・¥15,000）でスキル経験値を得ます（試作）。");
    else if (k === "auto") {
      // staff 1 covers the whole day, the others alternate 早/遅 so that the lunch and dinner peaks overlap
      var today = sim.calendar(sim.state.day).weekday, skipped = 0;
      sim.state.staff.forEach(function (st, r) { for (var c = 0; c < 7; c++) { var code = r === 0 ? "通" : "早遅"[(r + c) % 2]; if (st.shifts[c] !== code && !sim.setShift(r, c, code)) skipped++; } });
      App.game.notify(); renderGrid(); App.toast("人員配置を自動調整しました" + (skipped ? "（今日の分は営業後のため据え置き）" : ""));
    }
    else if (k === "save") App.confirm("シフトを確定", document.getElementById("st-week").textContent + " のシフトを確定します。\n人件費見込：" + App.$("#st-cost").textContent, "確定する", function () { App.toast("今週のシフトを確定しました"); });
  }
  function renderList() {
    var h = "", hired = App.game ? App.game.sim.state.staff.length : 2;
    if (App.$("#st-count")) App.$("#st-count").textContent = hired;
    ST.staff.forEach(function (s, i) {
      var r = ROWS[i], y = r[0], hh = r[1] - r[0];
      if (i === ST.sel) h += '<div class="abs st-selrow" ' + box(24, y, 374, hh) + "></div>";
      h += tx(114, y + 6, 130, 28, s.name, "", "font-size:20px;font-weight:900");
      h += '<span class="abs st-role" ' + bx(116, y + 34, 86, 24, "background:" + ROLE[s.role][0]) + ">" + ROLE[s.role][1] + " " + s.role + "</span>";
      h += tx(240, y + hh / 2 - 13, 50, 26, "Lv." + s.lv, "", "font-size:19px");
      h += '<span class="abs st-face" ' + box(290, y + hh / 2 - 14, 28, 28) + ">" + (s.mood ? "☺" : "😐") + "</span>";
      h += bar(324, y + hh / 2 - 6, 64, 13, s.motivation, "y");
      if (i >= hired) h += '<div class="abs st-cand" ' + box(24, y, 374, hh) + '><span>採用候補</span></div>';
      h += '<button class="abs st-hit" ' + box(24, y, 374, hh) + ' data-st="' + i + '" aria-label="' + esc(s.name) + '"></button>';
    });
    App.$("#st-list").innerHTML = h;
  }
  function renderProfile() {
    var s = ST.staff[ST.sel], h = "";
    // portraits follow the person, not the row number (Codex 13:12): Codex art by name, else the placeholder face of rows 1–7
    var art = PORTRAIT[s.name] || (ST.sel !== 0 ? "placeholder/staff_face_" + ST.sel + ".png" : null);
    if (art) h += '<div class="abs st-portrait" ' + box(418, 234, 194, 214) + '><img src="' + art + '" alt="' + esc(s.name) + '"></div>';
    h += tx(624, 232, 190, 40, s.name, "", "font-size:30px;font-weight:900") + tx(812, 236, 78, 34, "Lv." + s.lv, "r", "font-size:27px;font-weight:900");
    h += '<span class="abs st-role big" ' + bx(626, 279, 192, 34, "background:" + ROLE[s.role][0]) + ">" + ROLE[s.role][1] + " " + s.role + "スタッフ</span>";
    h += tx(636, 332, 250, 66, esc(s.desc).replace("\n", "<br>"), "col", "font-size:16.5px;line-height:1.7;font-weight:700");
    [["時給", fmtYen(s.wage)], ["雇用形態", s.type], ["勤続日数", s.days + "日"]].forEach(function (r, i) { h += tx(430, 466 + i * 29, 90, 26, r[0], "", "font-size:17px") + tx(520, 466 + i * 29, 96, 26, r[1], "r", "font-size:19px;font-weight:900"); });
    h += tx(654, 466, 70, 28, "疲労度", "", "font-size:17px") + bar(728, 474, 106, 14, s.fatigue) + tx(836, 466, 50, 28, s.fatigue + "%", "r", "font-size:19px");
    h += tx(654, 514, 70, 30, "やる気", "", "font-size:17px") + '<span class="abs st-face" ' + bx(724, 512, 34, 34, "font-size:30px") + ">☺</span>" + bar(758, 522, 78, 14, s.motivation) + tx(836, 514, 50, 30, s.motivation + "%", "r", "font-size:19px");
    h += tx(434, 580, 60, 26, "スキル", "w", "font-size:19px;font-weight:900") + tx(588, 584, 30, 20, "Lv", "w", "font-size:14px");
    ["調理スキル", "作業スピード", "品質安定", "新メニュー対応", "チームワーク"].forEach(function (n, i) {
      var y = 617 + i * 38;
      h += tx(468, y, 116, 28, n, "", "font-size:16.5px;letter-spacing:-.5px") + tx(584, y, 40, 28, "Lv" + s.skills[i * 2], "", "font-size:16px");
      h += '<span class="abs st-seg" ' + box(624, y + 7, 88, 15) + ">" + [0, 1, 2, 3, 4].map(function (k) { return "<i" + (k < s.skills[i * 2] ? ' class="on"' : "") + "></i>"; }).join("") + "</span>";
      h += tx(714, y, 30, 28, String(s.skills[i * 2 + 1]), "r", "font-size:17px");
    });
    h += tx(778, 580, 50, 26, "特性", "w", "font-size:19px;font-weight:900");
    s.traits.forEach(function (t, i) { h += '<span class="abs st-trait" ' + box(768, 620 + i * 38, 120, 28) + ">" + ["👑", "⭐", "🔥"][i] + " " + t + "</span>"; });
    App.$("#st-profile").innerHTML = h;
  }
  function renderGrid() {
    if (!App.game || !App.game.sim) return;
    var sim = App.game.sim, h = "", cost = 0, hired = hiredN(), days = weekDays(), today = sim.calendar(sim.state.day).weekday;
    App.$("#st-week").textContent = days[0].month + "月" + days[0].dom + "日 (月) 〜 " + days[6].month + "月" + days[6].dom + "日 (日)";
    days.forEach(function (c, i) { var el = App.$('[data-wd="' + i + '"]'); el.textContent = c.dom + " (" + c.weekdayJa + ")"; el.parentNode.style.color = i === today ? "#3b2414" : ""; });
    Object.keys(SHIFT_STYLE).forEach(function (k) { App.$('[data-lg="' + k + '"]').textContent = k === "休" ? "休み" : shiftLabel(k); });
    App.$("#st-today").textContent = "(今日：" + days[today].month + "月" + days[today].dom + "日)";
    ST.staff.forEach(function (s, r) {
      var y = 320 + r * 35.2, on = r < hired;
      h += tx(980, y, 126, 30, s.name, "", "font-size:18px;font-weight:900;" + (on ? "" : "opacity:.45"));
      for (var c = 0; c < 7; c++) {
        var v = codeAt(r, c), r2 = sim.SHIFTS[v];
        if (on && r2) cost += (r2[1] - r2[0]) / 3600 * sim.state.staff[r].wage;
        h += '<button class="abs st-cell" ' + bx(COLS[c] + 3, y + 2, CW - 6, 27, "background:" + SHIFT_STYLE[v] + (on ? "" : ";opacity:.35") + (on && c === today && sim.state.phase !== "PLANNING" ? ";outline:2px solid #3b2414" : "")) + ' data-cell="' + r + "," + c + '" title="' + (on ? shiftLabel(v) + "（クリックで変更）" : "採用候補") + '">' + v + "</button>";
      }
    });
    App.$("#st-grid").innerHTML = h;
    App.$("#st-cost").textContent = fmtYen(cost);
    // today's coverage: every open hour needs at least one person; roles come from the roster
    var o = sim.store.open_sec, cl = sim.store.close_sec, gap = null;
    for (var t = o; t < cl; t += 1800) { var any = sim.state.staff.some(function (st, r) { var q = sim.SHIFTS[codeAt(r, today)]; return q && t >= q[0] && t < q[1]; }); if (!any) { gap = t; break; } }
    var need = [["調理", 2], ["接客", 1], ["レジ", 1], ["店長", 1]], ok = gap == null;
    need.forEach(function (n, i) {
      var have = ST.staff.filter(function (s, r) { return r < hired && s.role === n[0] && codeAt(r, today) !== "休"; }).length;
      var good = have >= n[1]; // roles are advisory (M2 staff have no roles); only an uncovered hour fails the check
      App.$('[data-need="' + i + '"]').innerHTML = Math.min(have, 9) + "/" + n[1] + ' <span class="st-ok ' + (good ? "" : "ng") + '">' + (good ? "✓" : "!") + "</span>";
    });
    App.$("#st-ok").textContent = ok ? "シフトは適正です" : gap != null ? hhmm(gap) + " に人がいません" : "人員が不足しています";
    App.$("#st-ok").parentNode.style.color = ok ? "#2e7a14" : "#c4301f";
    App.$("#st-ok2").innerHTML = ok ? "現在の人員で、想定来客数<br>に対応できます。" : "不足している担当の<br>シフトを追加してください。";
  }
  App.init.push(build);
  App.onShow.staff = function () { renderList(); renderGrid(); };
})();
