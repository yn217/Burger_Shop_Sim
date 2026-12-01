/* Burger Shop Sim prototype — shell: scaling, routing, per-screen top bar, toast/modal, mockup overlay. */
(function () {
  "use strict";
  var stage = document.getElementById("stage");
  var MOCKUP = { title: "00_title", recipe: "01_burger_development", product: "02_product_development", operation: "03_store_operation", map: "04_city_map", tasting: "05_taste_result", dashboard: "06_store_dashboard", report: "07_daily_report", inventory: "08_inventory", staff: "09_staff_management", research: "10_research_events", events: "events/11_event_festival_calendar", "event-result": "events/13_event_result_report" };

  /* Small line icons drawn like the mockup nav glyphs. */
  var ICON = {
    home: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z"/></svg>',
    burger: '<svg viewBox="0 0 24 24"><g fill="currentColor"><path d="M3 10.5C3 6.4 7 4 12 4s9 2.4 9 6.5z"/><rect x="2" y="12" width="20" height="2.6" rx="1.3"/><path d="M3 16.5h18v1A3.5 3.5 0 0 1 17.5 21h-11A3.5 3.5 0 0 1 3 17.5z"/></g></svg>',
    basket: '<svg viewBox="0 0 24 24"><g fill="currentColor"><path d="M2 9h20l-2 11H4z"/><path d="M7 9 10 3h1.5L9 9zM17 9l-3-6h-1.5L15 9z"/></g><g fill="#3a2414"><rect x="7" y="12" width="2" height="5" rx="1"/><rect x="11" y="12" width="2" height="5" rx="1"/><rect x="15" y="12" width="2" height="5" rx="1"/></g></svg>',
    box: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 3 6.5v11L12 22l9-4.5v-11zm0 2.3 6.4 3.2L12 10.7 5.6 7.5zM5 9.2l6 3v7.4l-6-3zm8 10.4v-7.4l6-3v7.4z"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="3" y="13" width="3.4" height="8" rx="1"/><rect x="8.2" y="9" width="3.4" height="12" rx="1"/><rect x="13.4" y="11" width="3.4" height="10" rx="1"/><rect x="18.6" y="5" width="3.4" height="16" rx="1"/></g></svg>',
    trend: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M4 16l5-5 4 3 7-8"/><path d="M15 6h5v5"/></g></svg>',
    pin: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 2h6v2h-1v5.2l5.8 9.6A2.1 2.1 0 0 1 18 22H6a2.1 2.1 0 0 1-1.8-3.2L10 9.2V4H9zm-1.6 15h9.2l-2.4-4H9.8z"/></svg>',
    people: '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="8" cy="7.5" r="3.5"/><circle cx="16.5" cy="8" r="3"/><path d="M1.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5z"/><path d="M15 20c0-2.5-.8-4.6-2.2-6 1.1-.6 2.3-.9 3.7-.9 3.2 0 6 2.3 6 6.9z"/></g></svg>',
    calendar: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9zm2 2h3v3H8zm5 0h3v3h-3z"/></svg>'
  };

  /* Top bar per screen, copied from each mockup: label, icon, x, width (selected item is taller/gold). */
  var NAV = {
    recipe: { items: [["店舗", "home", 250, 128], ["商品開発", "burger", 384, 172, 1], ["仕入れ", "basket", 563, 147], ["経営", "trend", 718, 134], ["マップ", "pin", 860, 136], ["システム", "gear", 1004, 150]], date: [1196, 266, "1年目　4月12日（金）"], money: [1474, 186] },
    map: { items: [["店舗", "home", 252, 120], ["商品開発", "burger", 388, 150], ["仕入れ", "basket", 548, 128], ["経営", "chart", 686, 116], ["マップ・出店", "pin", 812, 182, 1], ["研究", "flask", 1006, 112], ["システム", "gear", 1126, 140]], date: [1280, 228, "1年目 4月12日（金）"], money: [1516, 150] },
    dashboard: { logo: "logo_dashboard", barH: 62, items: [["店舗", "home", 292, 132, 1], ["商品開発", "burger", 434, 144], ["仕入れ", "box", 588, 136], ["研究開発", "flask", 734, 142], ["マップ", "pin", 886, 126], ["経営", "chart", 1022, 112], ["システム", "gear", 1144, 148]], date2: [1306, 186, "1年目 春", "4月12日（金）"], speed: [1502, 160], money: null },
    report: { logo: "logo_dashboard", items: [["店舗", "home", 298, 140], ["商品開発", "burger", 450, 164], ["仕入れ", "basket", 624, 146], ["経営", "chart", 782, 170, 1], ["マップ", "pin", 960, 138], ["システム", "gear", 1108, 160]], date: [1280, 214, "1年目 4月12日（金）"], money: [1504, 160] },
    inventory: { logo: "logo_dashboard", items: [["店舗", "home", 330, 120], ["商品開発", "burger", 458, 156], ["仕入れ", "basket", 620, 154, 1], ["経営", "trend", 782, 126], ["マップ", "pin", 916, 134], ["研究", "flask", 1058, 118], ["システム", "gear", 1184, 150]], date: [1350, 184, "1年目 4月12日（金）"], money: [1544, 122] },
    staff: { logo: "logo_dashboard", items: [["店舗", "home", 268, 118], ["商品開発", "burger", 394, 150], ["スタッフ", "people", 550, 158, 1], ["仕入れ", "basket", 718, 124], ["経営", "trend", 850, 110], ["マップ", "pin", 968, 116], ["システム", "gear", 1092, 144]], date: [1248, 248, "1年目 4月12日（金）"], money: [1504, 160] },
    research: { logo: "logo_dashboard", items: [["店舗", "home", 256, 116], ["商品開発", "burger", 380, 152], ["仕入れ", "basket", 540, 124], ["研究", "flask", 674, 140, 1], ["イベント", "calendar", 822, 130], ["マップ", "pin", 960, 110], ["経営", "chart", 1078, 106], ["システム", "gear", 1192, 130]], date: [1326, 190, "1年目 4月12日（金）"], money: [1520, 146] }
  };
  (function () {
    var it = function (sel) { return [["店舗", "home", 298, 140], ["商品開発", "burger", 450, 164, sel === 1], ["仕入れ", "basket", 624, 146], ["経営", "chart", 782, 170, sel === 2], ["マップ", "pin", 960, 138], ["システム", "gear", 1108, 160]]; };
    NAV.products = { logo: "logo_dashboard", items: it(1), date: [1280, 214, ""], money: [1504, 160] };
    NAV.menu = NAV.products; NAV.set = NAV.products;
    NAV.analysis = { logo: "logo_dashboard", items: it(2), date: [1280, 214, ""], money: [1504, 160] };
  })();
  var NAV_TARGET = { "店舗": "dashboard", "商品開発": "recipe", "仕入れ": "inventory", "経営": "report", "マップ": "map", "マップ・出店": "map", "研究": "research", "研究開発": "research", "イベント": "events", "スタッフ": "staff", "システム": "@settings" };

  var state = { view: "title", cash: 2480000, prevView: null };

  function fmtYen(n) { return "¥" + Math.round(n).toLocaleString("ja-JP"); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // live date from the simulation calendar (falls back to the mockup text before the game starts)
  function liveDate(fallback) { return App.game && App.game.sim ? App.game.dateLabel() : fallback; }
  function liveSeason(fallback) { if (!(App.game && App.game.sim)) return fallback; var c = App.game.cal(); return c.year + "年目 " + c.season; }
  function liveShort(fallback) { return App.game && App.game.sim ? App.game.shortDate() : fallback; }
  function renderTopbar(view) {
    var bar = $("#topbar"), cfg = NAV[view];
    if (!cfg) return;
    var h = '<button class="logo" data-go="dashboard" aria-label="店舗へ"><img src="placeholder/logo_small.png" alt="Burger Shop Sim"></button>';
    cfg.items.forEach(function (it) {
      h += '<button class="nav-pill' + (it[4] ? " selected" : "") + '" style="left:' + it[2] + "px;width:" + it[3] + 'px" data-nav="' + esc(it[0]) + '"><span class="ico">' + ICON[it[1]] + "</span>" + esc(it[0]) + "</button>";
    });
    if (cfg.logo) h = h.replace("placeholder/logo_small.png", "placeholder/" + cfg.logo + ".png");
    if (cfg.date2) h += '<div class="status-pill date2" style="left:' + cfg.date2[0] + "px;width:" + cfg.date2[1] + 'px;top:4px;height:52px;border-radius:12px"><span>📅 ' + esc(liveSeason(cfg.date2[2])) + "</span><span>" + esc(liveShort(cfg.date2[3])) + "</span></div>";
    if (cfg.date) h += '<div class="status-pill" style="left:' + cfg.date[0] + "px;width:" + cfg.date[1] + "px" + (cfg.date[1] < 200 ? ";font-size:17px;gap:4px" : "") + '"><span class="sun">☀</span>' + esc(liveDate(cfg.date[2])) + "</div>";
    if (cfg.money) h += '<div class="status-pill" style="left:' + cfg.money[0] + "px;width:" + cfg.money[1] + "px" + (cfg.money[1] < 150 ? ";font-size:16px;gap:4px" : "") + '"><span class="coin">$</span><span data-bind="cash">' + fmtYen(App.game && App.game.sim ? App.game.sim.state.cash : state.cash) + "</span></div>";
    if (cfg.speed) h += '<div class="status-pill speed-pill" style="left:' + cfg.speed[0] + "px;width:" + cfg.speed[1] + 'px"><button data-action="speed-pause" aria-label="一時停止">❚❚</button><button class="play" data-action="speed-play" aria-label="再生">▶</button><b id="speed-label">×1</b></div>';
    bar.innerHTML = h;
    bar.style.height = (cfg.barH || 54) + "px";
    $all("svg", bar).forEach(function (s) { s.setAttribute("width", "22"); s.setAttribute("height", "22"); });
  }

  function show(view) {
    if (!document.getElementById("view-" + view)) view = "dashboard";
    state.prevView = state.view;
    state.view = view;
    $all(".view").forEach(function (v) { v.classList.toggle("hidden", v.id !== "view-" + view); });
    var section = document.getElementById("view-" + view);
    var dark = section.dataset.chrome === "dark";
    $("#chrome").classList.toggle("hidden", !dark);
    if (dark) renderTopbar(view);
    if (App.onShow[view]) App.onShow[view]();
    App.afterShow.forEach(function (f) { try { f(view); } catch (e) { console.error(e); } });
    if (location.hash !== "#view=" + view) history.replaceState(null, "", "#view=" + view + (overlayOn ? "&overlay" : ""));
    updateOverlay();
  }

  var toastTimer = 0;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2300);
  }
  function modal(title, body, actions) {
    $("#modal-title").textContent = title; $("#modal-body").textContent = body;
    var row = $("#modal-actions"); row.innerHTML = "";
    row.classList.toggle("many", (actions || []).length > 4); // e.g. UI17 settings: smaller buttons that wrap onto two rows
    (actions || [["閉じる", null, "btn-cream"]]).forEach(function (a) {
      if (a === "-") return row.appendChild(el("i", "row-br", "")); // line break between button groups
      var b = el("button", a[2] || "btn-cream", esc(a[0]));
      b.addEventListener("click", function () { closeModal(); if (a[1]) a[1](); });
      row.appendChild(b);
    });
    $("#modal").classList.remove("hidden");
    row.lastChild && row.lastChild.focus();
  }
  function closeModal() { $("#modal").classList.add("hidden"); }
  function confirm(title, body, okLabel, onOk) { modal(title, body, [["戻る", null, "btn-cream"], [okLabel, onOk, "btn-red"]]); }

  /* viewer preferences (UI17): kept in this browser only; the game works without them */
  var PREF_KEY = "bss-prefs", prefs = { volume: 0, effect: "normal", display: "fit" };
  try { var saved = JSON.parse(window.localStorage.getItem(PREF_KEY) || "null"); if (saved) Object.keys(prefs).forEach(function (k) { if (saved[k] != null) prefs[k] = saved[k]; }); } catch (e) { /* storage unavailable */ }
  function setPref(k, v) { prefs[k] = v; try { window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* storage unavailable */ } if (k === "display") fit(); }
  function fit() {
    var s = Math.min(window.innerWidth / 1672, window.innerHeight / 941);
    if (prefs.display === "native") s = 1; // 等倍: 1672×941 as authored (edges are cut off if the window is smaller)
    else if (prefs.display === "fit_small") s = Math.min(s, 1); // 縮小のみ: never upscale past 1:1
    stage.style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }

  var overlayOn = /overlay/.test(location.hash) || /overlay/.test(location.search);
  function updateOverlay() {
    var o = $("#overlay");
    o.classList.toggle("hidden", !overlayOn);
    if (overlayOn) o.style.backgroundImage = "url('../assets/mockups/" + MOCKUP[state.view] + ".png')";
  }

  function settings() {
    modal("システム", "セーブ／ロード、音量、解像度、演出速度の設定画面です（試作）。\n音は初期設定でオフです。", [["タイトルへ", function () { show("title"); }, "btn-cream"], ["閉じる", null, "btn-red"]]);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-go],[data-nav]");
    if (!t) return;
    if (t.dataset.go) { show(t.dataset.go); return; }
    var target = NAV_TARGET[t.dataset.nav];
    if (target === "@settings") App.settings(); else if (target) show(target);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$("#modal").classList.contains("hidden")) { closeModal(); e.preventDefault(); return; }
    if (e.key === "o" && e.altKey) { overlayOn = !overlayOn; updateOverlay(); }
  });
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.documentElement);

  window.App = {
    prefs: prefs, setPref: setPref,
    state: state, show: show, toast: toast, modal: modal, confirm: confirm, closeModal: closeModal, settings: settings,
    fmtYen: fmtYen, $: $, $all: $all, el: el, esc: esc, ICON: ICON, onShow: {}, afterShow: [], init: [],
    start: function () {
      fit();
      App.init.forEach(function (f) { f(); });
      var m = /view=([a-z-]+)/.exec(location.hash);
      show(m ? m[1] : "title");
    }
  };
})();
