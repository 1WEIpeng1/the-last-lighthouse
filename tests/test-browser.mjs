// The Last Lighthouse — real-browser test. Drives the actual game in
// headless Chrome over the DevTools protocol: real mouse clicks at real
// screen coordinates, converted from virtual game pixels through the
// live canvas rect. Flow: title → start → cottage → keeper → drawer →
// brass key in the pack.
//
// Spawns its own static server (serve.ts) and Chrome, and stops both at
// the end. Node's built-in WebSocket speaks CDP; no test libraries.

import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 8123;
const CDP_PORT = 9223;
const CHROME =
  process.env.CHROME ??
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = `http://127.0.0.1:${PORT}`;

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

function waitFor(proc, needle, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${needle}`)), timeoutMs);
    const onData = (d) => {
      out += d.toString();
      if (out.includes(needle)) {
        clearTimeout(timer);
        proc.stdout.off('data', onData);
        proc.stderr.off('data', onData);
        resolve();
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
  });
}

async function waitForHttp(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error(`server did not answer at ${url}`);
}

// ---- CDP client (built-in WebSocket) ----

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`page eval failed: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result.value;
  }

  async waitForEvent(method, timeoutMs = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const i = this.events.findIndex((e) => e.method === method);
      if (i >= 0) return this.events.splice(i, 1)[0];
      await sleep(100);
    }
    throw new Error(`timeout waiting for ${method}`);
  }

  close() {
    this.ws.close();
  }
}

// ---- run ----

const server = spawn('node', ['serve.ts', '--port', String(PORT)], {
  cwd: new URL('..', import.meta.url).pathname,
  stdio: ['ignore', 'pipe', 'pipe'],
});
const chrome = spawn(CHROME, [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--window-size=853,480',
  `--remote-debugging-port=${CDP_PORT}`,
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

async function cleanup(code) {
  chrome.kill();
  server.kill();
  process.exit(code);
}

try {
  await waitForHttp(`${BASE}/index.html`);
  await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`);

  // Open a fresh tab at the game.
  const target = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })
    .then((r) => r.json());
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 853, height: 480, deviceScaleFactor: 1, mobile: false,
  });
  await cdp.send('Page.navigate', { url: `${BASE}/index.html?seed=7` });
  await cdp.waitForEvent('Page.loadEventFired');
  await sleep(800);

  const snap = () => cdp.evaluate('window.__game.snapshot()');
  const rect = () =>
    cdp.evaluate(`(() => { const r = document.getElementById('game').getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);

  // Virtual game pixel -> screen pixel, through the live canvas rect.
  async function clickVirtual(vx, vy) {
    const r = await rect();
    const x = Math.round(r.left + (vx / 853) * r.width);
    const y = Math.round(r.top + (vy / 480) * r.height);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  // Wait until `pred(snapshot)` is true (poll the live game state).
  async function waitForState(pred, label, timeoutMs = 12000) {
    const start = Date.now();
    let s;
    while (Date.now() - start < timeoutMs) {
      s = await snap();
      if (pred(s)) return s;
      await sleep(200);
    }
    throw new Error(`timeout waiting for: ${label} (last: ${JSON.stringify(s)})`);
  }

  // After an action, let the line finish typing, then dismiss it so the
  // next click lands on a hotspot instead of the typewriter.
  async function settleAndDismiss() {
    await waitForState((s) => !s.walking && s.dialogueDone, 'idle + line typed');
    await sleep(150);
    await clickVirtual(426, 396); // dialogue box
    await sleep(150);
  }

  console.log('== real headless-Chrome clicks ==');
  let s = await snap();
  check('title screen shows first', s.screen === 'title', JSON.stringify(s));
  check('canvas is 853x480', (await rect()).width === 853);

  await clickVirtual(426, 240); // click to begin
  s = await waitForState((v) => v.screen === 'game', 'game started');
  check('game started, intro line shown', s.dialogue?.includes('lamp is out') ?? false, JSON.stringify(s));
  await settleAndDismiss();

  await clickVirtual(39, 281); // the cottage (cliff scene)
  s = await waitForState((v) => v.scene === 'cottage', 'entered cottage');
  check('entered the cottage', s.scene === 'cottage');
  check('cottage line mentions the keeper', s.dialogue?.includes('keeper') ?? false, JSON.stringify(s));
  await settleAndDismiss();

  await clickVirtual(150, 260); // the keeper in bed
  s = await waitForState((v) => v.talked === true, 'keeper talked to');
  check('talked to the keeper', s.talked === true);
  check('objective is now the drawer', s.objective.includes('drawer'), s.objective);
  await settleAndDismiss();

  await clickVirtual(261, 300); // the bedside drawer
  s = await waitForState((v) => v.inventory.includes('key'), 'key picked up');
  check('brass key is in the pack', s.inventory.includes('key'), JSON.stringify(s));
  check('key is in slot 0', s.inventory[0] === 'key');

  // The pack slot itself is clickable: hold the key in hand.
  await settleAndDismiss();
  await clickVirtual(98, 454); // pack slot 0
  s = await snap();
  check('clicking the pack slot holds the key', s.held === 'key', JSON.stringify(s));

  cdp.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  await cleanup(failed ? 1 : 0);
} catch (err) {
  console.error(`\nERROR ${err.message}`);
  failed++;
  console.log(`\n${passed} passed, ${failed} failed`);
  await cleanup(1);
}
