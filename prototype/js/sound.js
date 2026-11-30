/* Sound effects and BGM (UI17 音量). No audio files: everything is synthesised with WebAudio oscillators, so there
 * are no assets to license. Follows App.prefs.volume (0 / 50 / 100 %, default 0 = off, per user preference).
 * Effects: button click, register chime on each completed sale (throttled), tasting result fanfare, fair start jingle,
 * event result fanfare. BGM: a quiet looping arpeggio while the volume is on; it starts after the first user gesture
 * (browser autoplay rules) and stops when the volume is set to 0. */
(function () {
  "use strict";
  var ctx = null, master = null, bgmTimer = null, bgmStep = 0, lastCoin = 0;
  function vol() { return (App.prefs && App.prefs.volume || 0) / 100; }
  function audio() {
    if (!vol()) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    master.gain.value = vol();
    return ctx;
  }
  /* one note: frequency (Hz), start offset (s), length (s), wave, peak gain */
  function note(f, at, len, type, peak) {
    var c = audio(); if (!c) return;
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || "triangle"; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak || .2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + .02);
  }
  var N = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G4: 392, A4: 440, C4: 261.63, E4: 329.63, F4: 349.23, D4: 293.66 };
  var SFX = {
    click: function () { note(1800, 0, .05, "square", .05); },
    coin: function () { note(N.B5, 0, .08, "square", .07); note(N.E6, .07, .25, "square", .07); },
    fanfare: function () { [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { note(f, i * .11, i === 3 ? .6 : .14, "sawtooth", .09); }); note(N.E6, .44, .6, "triangle", .07); },
    jingle: function () { [N.G5, N.E5, N.G5, N.C6, N.A5, N.C6].forEach(function (f, i) { note(f, i * .12, .2, "triangle", .14); }); },
    result: function () { [N.E5, N.G5, N.C6, N.G5, N.C6, N.E6].forEach(function (f, i) { note(f, i * .14, i === 5 ? .7 : .16, "square", .06); }); }
  };
  App.sfx = function (name) { try { if (vol() && SFX[name]) SFX[name](); } catch (e) { /* audio unavailable */ } };

  /* BGM: C–Am–F–G arpeggio, 8th notes at 112 bpm, very quiet under the effects */
  var BGM = [[N.C4, N.E4, N.G4, N.C5], [N.A4, N.C5, N.E5, N.A5], [N.F4, N.A4, N.C5, N.F5], [N.G4, N.D5, N.G5, N.D5]];
  function bgmTick() {
    if (!vol()) return stopBgm();
    var bar = BGM[Math.floor(bgmStep / 8) % BGM.length], k = bgmStep % 8;
    note(bar[k % 4], 0, .24, "sine", .05);
    if (k === 0) note(bar[0] / 2, 0, .9, "triangle", .05);
    bgmStep++;
  }
  function startBgm() { if (bgmTimer || !vol() || !audio()) return; bgmStep = 0; bgmTimer = setInterval(bgmTick, 60000 / 112 / 2); }
  function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }
  App.soundRefresh = function () { if (vol()) { audio(); startBgm(); } else stopBgm(); };

  App.init.push(function () {
    document.addEventListener("click", function (e) {
      if (e.target.closest("button, [data-go], .btn-red, .btn-cream")) App.sfx("click");
      App.soundRefresh();
    }, true);
    // sales, fair starts: watch the sim after every update
    var lastDone = -1, lastDay = -1, lastActive = 0;
    App.game.on(function (S) {
      var st = S.state, done = st.dayStats ? st.dayStats.completed : 0, act = st.events.active.length;
      if (st.day !== lastDay) { lastDay = st.day; lastDone = done; lastActive = act; return; }
      if (done > lastDone && Date.now() - lastCoin > 250) { lastCoin = Date.now(); App.sfx("coin"); }
      if (act > lastActive) App.sfx("jingle");
      lastDone = done; lastActive = act;
    });
    App.afterShow.push(function (v) { if (v === "tasting") App.sfx("fanfare"); else if (v === "event-result") App.sfx("result"); });
  });
})();
