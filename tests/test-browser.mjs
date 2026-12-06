// End-to-end interaction smoke test for The Last Lighthouse.
// Drives the real game in headless Chrome over CDP: clicks the title to
// start, walks to the cottage, talks to the keeper, and reads the live
// world state back. Click coordinates are converted from virtual stage
// coordinates using the live fit transform, so the test is robust to the
// actual viewport size. Run: node tests/test-browser.mjs  (needs the dev
// server on http://localhost:8123, started by `node serve.ts --port 8123`).
import { execFile } from 'node:child_process';
import assert from 'node:assert/strict';

const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 9333;
const URL = 'http://localhost:8123/';

const chrome = execFile(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`,
  '--window-size=853,480',
  'about:blank',
], () => {});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getWsUrl() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://localhost:${PORT}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('chrome devtools did not come up');
}

const ws = new WebSocket(await getWsUrl());
await new Promise((resolve) => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
};
function send(method, params = {}) {
  return new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}
async function evaljs(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (res.result?.exceptionDetails) throw new Error(`JS error: ${JSON.stringify(res.result.exceptionDetails)}`);
  return res.result?.result?.value;
}
async function clickAt(sx, sy) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: sx, y: sy, button: 'left', clickCount: 1 });
}
// virtual stage (1280x720) -> screen, using the live fit transform
async function vclick(vx, vy) {
  const fit = await evaljs('window.__game.view.fit');
  await clickAt(fit.ox + vx * fit.scale, fit.oy + vy * fit.scale);
}

// click the stage centre until no dialogue is showing or queued
async function clearDialogue() {
  for (let i = 0; i < 16; i += 1) {
    const busy = await evaljs('!!window.__game.world.dialogueShown || window.__game.world.dialogue.length > 0');
    if (!busy) return;
    await vclick(640, 360);
    await sleep(120);
  }
  throw new Error('dialogue did not clear');
}

let exitCode = 0;
try {
  await send('Page.enable');
  // force a real 853x480 viewport (headless defaults to a shorter one)
  await send('Emulation.setDeviceMetricsOverride', { width: 853, height: 480, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL });
  await sleep(1500);

  // title screen, not started
  assert.equal(await evaljs('window.__game.world.started'), false);
  // click the title to start
  await vclick(640, 360);
  await sleep(300);
  assert.equal(await evaljs('window.__game.world.started'), true);
  // intro dialogue queued (2 lines)
  assert.ok((await evaljs('window.__game.world.dialogue.length')) >= 1);

  // click through the intro (2 lines), then walk to the cottage
  // (hotspot toCottage centre is virtual (75,480))
  await clearDialogue();
  await vclick(75, 480);
  await sleep(3000);
  assert.equal(await evaljs('window.__game.world.scene'), 'cottage');
  assert.ok(Math.abs((await evaljs('window.__game.world.mara.x')) - 640) < 2);

  // talk to the keeper (hotspot centre virtual (285,425))
  await vclick(285, 425);
  await sleep(3000);
  assert.equal(await evaljs('window.__game.world.flags.talkedKeeper'), true);

  // clear the keeper's 4 lines, then open the drawer (centre (475,475))
  await clearDialogue();
  await vclick(475, 475);
  await sleep(3000);
  assert.ok(await evaljs('window.__game.world.inventory.includes("key")'));

  console.log('test-browser: all checks passed (start -> cottage -> keeper -> key)');
} catch (err) {
  exitCode = 1;
  console.error('test-browser FAILED:', err && err.message ? err.message : err);
} finally {
  ws.close();
  chrome.kill();
  await sleep(300);
  process.exit(exitCode);
}
