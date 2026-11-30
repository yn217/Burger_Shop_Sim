// PERF-01 frame-rate check in a real, visible-to-the-compositor browser page.
// Starts Edge/Chrome headless (new headless renders frames like a foreground tab), opens the prototype, starts a day
// at x4 on the operation screen and samples requestAnimationFrame for N seconds while the game runs.
// Usage: node tools/measure_fps.js [url] [seconds] [x4|idle]  (idle = same screen, time stopped: the browser baseline)   (serve the repo first, e.g. the .claude/launch.json server)
// Needs Node 22+ (global WebSocket). No npm packages.
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const url = process.argv[2] || "http://localhost:8732/prototype/index.html";
const secs = Number(process.argv[3] || 10), mode = process.argv[4] || "x4", port = 9333 + Math.floor(Math.random() * 500);
const browsers = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"];
const exe = browsers.find((b) => fs.existsSync(b));
if (!exe) { console.error("no Edge/Chrome found"); process.exit(2); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "bss-fps-"));
const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "--window-size=1672,941", "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && !(window.App && App.game && App.game.sim); i++) await wait(100);
  App.game.newGame(3); App.show("operation"); if ("${mode}" === "x4") { App.game.startDay(); App.game.setSpeed(4); } else App.game.setSpeed(0);
  document.getElementById("modal").classList.add("hidden");
  await wait(1000);
  const sec0 = App.game.sim.state.sec, t0 = performance.now(); let frames = 0, last = t0; const gaps = [];
  await new Promise((res) => { function f(now) { frames++; gaps.push(now - last); last = now; if (now - t0 < ${secs} * 1000) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  const wall = (performance.now() - t0) / 1000; gaps.sort((a, b) => a - b);
  return { seconds: +wall.toFixed(2), frames, fps: +(frames / wall).toFixed(1), p95FrameMs: +gaps[Math.floor(gaps.length * .95)].toFixed(1),
    worstFrameMs: +gaps[gaps.length - 1].toFixed(1), framesOver33ms: gaps.filter((g) => g > 33.4).length, gameMinutes: Math.round((App.game.sim.state.sec - sec0) / 60),
    view: App.state.view, phase: App.game.sim.state.phase, visibility: document.visibilityState, ua: navigator.userAgent.replace(/.*(Edg|Chrome)\\//, "$1/") };
})()`;

(async () => {
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch("http://127.0.0.1:" + port + "/json/version")).json(); } catch (e) { await sleep(200); } }
  if (!ver) throw new Error("browser did not start");
  const target = await (await fetch("http://127.0.0.1:" + port + "/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); let id = 0; const pending = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params) => new Promise((r) => { const k = ++id; pending[k] = r; ws.send(JSON.stringify({ id: k, method, params })); });
  await send("Emulation.setDeviceMetricsOverride", { width: 1672, height: 941, deviceScaleFactor: 1, mobile: false });
  await sleep(4000);
  const r = await send("Runtime.evaluate", { expression: PROBE, awaitPromise: true, returnByValue: true });
  console.log(JSON.stringify(r.result && r.result.result ? r.result.result.value : r, null, 1));
  ws.close();
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => { proc.kill(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* locked */ } }, 500); });
