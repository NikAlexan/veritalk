// Saves a PNG of every screen to prototype/screens/.
// Run: node prototype/screenshots.mjs
// Needs Node 22 or later and Chrome. Set CHROME_PATH if Chrome is somewhere else.
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const WIDTH = 390;
const MIN_HEIGHT = 844;

// File name, address of the screen, and an optional action to reach it.
const SHOTS = [
  ['01-consent', 'consent'],
  ['02-sign-in', 'sign-in'],
  ['03-home', 'home'],
  ['04-text-input', 'from-app', "state.draft.fromApp = false; render()"],
  ['04b-text-input-error', 'error'],
  ['05-safe-response', 'high'],
  ['06-report-high', 'high', 'actions.continueToReport()'],
  ['06b-report-moderate', 'report'],
  ['06c-report-none', 'none'],
  ['07-crisis-contacts', 'crisis-contacts'],
  ['08-history', 'history'],
  ['09-share', 'share', "state.recipient = 'erlan'; render()"],
  ['10-shared-report', 'shared-report'],
  ['11-settings', 'settings', 'state.consent = { analysis: true, storage: true }; render()'],
];

const pageUrl = new URL('index.html', import.meta.url).href;
const outputFolder = new URL('screens/', import.meta.url);
const profile = await mkdtemp(join(tmpdir(), 'veritalk-screens-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank']);

try {
  await mkdir(outputFolder, { recursive: true });
  const socket = new WebSocket(await findPage());
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));

  let lastId = 0;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      const listener = ({ data }) => {
        const message = JSON.parse(data);
        if (message.id !== id) return;
        socket.removeEventListener('message', listener);
        const problem = message.error || message.result.exceptionDetails;
        if (problem) reject(new Error(`${method}: ${JSON.stringify(problem)}`));
        else resolve(message.result);
      };
      socket.addEventListener('message', listener);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression) => (await send('Runtime.evaluate', { expression })).result.value;
  const setHeight = (height) =>
    send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height, deviceScaleFactor: 2, mobile: true });

  for (const [name, address, action] of SHOTS) {
    await setHeight(MIN_HEIGHT);
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url: `${pageUrl}#${address}` });
    while ((await run("document.readyState === 'complete' && typeof actions === 'object'")) !== true) await sleep(50);
    await run(`document.body.classList.add('capture'); ${action || ''}; document.activeElement.blur()`);
    const hidden = await run("(() => { const c = document.querySelector('.content'); return c.scrollHeight - c.clientHeight })()");
    await setHeight(MIN_HEIGHT + hidden);
    await sleep(150);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(new URL(`${name}.png`, outputFolder), Buffer.from(data, 'base64'));
    console.log(`${name}.png`);
  }
  await send('Browser.close').catch(() => {});
} finally {
  chrome.kill();
  await sleep(500);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}

async function findPage() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const [port] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
      const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = pages.find((item) => item.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(100);
  }
  throw new Error('Chrome did not start');
}
