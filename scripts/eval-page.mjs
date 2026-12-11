#!/usr/bin/env node
/** eval-page.mjs · 在渲染后的页面上执行任意表达式并返回 JSON（CDP）。
 *  用法: node scripts/eval-page.mjs <page.html> --expr-file probe.js [--viewport 1440x1000]
 *  为什么单独一个工具：不做设计稿 MCP 那种"取数要走专用接口"的限制，
 *  但也不允许把测量逻辑散落成临时脚本 —— 表达式存文件，可复查、可复跑。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, isAbsolute, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const findChrome = () => CHROME.find(c => existsSync(c)) ||
  ['google-chrome', 'chromium', 'microsoft-edge']
    .map(n => process.env.PATH.split(':').map(d => join(d, n)).find(p => existsSync(p)))
    .find(Boolean) || null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let _id = 0; const _pending = new Map();
function cdp(ws, method, params = {}) {
  const id = ++_id;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(method + ' 超时')), 90000);
    _pending.set(id, { res, rej, t });
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const o = { viewport: [1440, 1000] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--expr-file') o.exprFile = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--viewport') o.viewport = argv[++i].split('x').map(Number);
    else if (a === '--budget-ms') o.budget = parseInt(argv[++i], 10);
    else if (!a.startsWith('--')) o.page = a;
  }
  if (!o.page || !o.exprFile) { console.error('用法: eval-page.mjs <page> --expr-file f.js [--out r.json]'); return 2; }
  const pageAbs = isAbsolute(o.page) ? o.page : resolve(o.page);
  if (!existsSync(pageAbs)) { console.error('页面不存在: ' + pageAbs); return 2; }
  const expr = readFileSync(isAbsolute(o.exprFile) ? o.exprFile : resolve(o.exprFile), 'utf8');
  const chrome = findChrome(); if (!chrome) { console.error('无 Chrome'); return 2; }

  const profile = mkdtempSync(join(tmpdir(), 'yq-eval-'));
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--disable-dev-shm-usage', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${o.viewport[0]},${o.viewport[1]}`, '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = ''; proc.stderr.on('data', d => stderr += d.toString());

  try {
    const portFile = join(profile, 'DevToolsActivePort');
    let port = null;
    for (let i = 0; i < 120; i++) {
      if (existsSync(portFile)) { const l = readFileSync(portFile, 'utf8').split('\n')[0].trim(); if (l) { port = +l; break; } }
      await sleep(100);
    }
    if (!port) { console.error('Chrome 未就绪: ' + stderr.slice(0, 300)); return 4; }
    const arr = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = arr.find(t => t.type === 'page');
    if (!target?.webSocketDebuggerUrl) { console.error('无 page target'); return 4; }

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.addEventListener('message', ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.id && _pending.has(m.id)) {
        const { res, rej, t } = _pending.get(m.id); _pending.delete(m.id); clearTimeout(t);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
      }
    });
    await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
    await cdp(ws, 'Page.enable');
    await cdp(ws, 'Emulation.setDeviceMetricsOverride',
      { width: o.viewport[0], height: o.viewport[1], deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise(res => {
      const h = ev => { const m = JSON.parse(ev.data); if (m.method === 'Page.loadEventFired') { ws.removeEventListener('message', h); res(); } };
      ws.addEventListener('message', h);
    });
    await cdp(ws, 'Page.navigate', { url: pathToFileURL(pageAbs).href });
    await Promise.race([loaded, sleep(20000)]);
    await sleep(o.budget ?? 2500);

    const res = await cdp(ws, 'Runtime.evaluate', { expression: expr, returnByValue: true });
    if (res.exceptionDetails) {
      console.error('表达式异常: ' + JSON.stringify(res.exceptionDetails).slice(0, 600));
      return 5;
    }
    const json = JSON.stringify(res.result.value, null, 1);
    if (o.out) {
      const outAbs = isAbsolute(o.out) ? o.out : resolve(o.out);
      mkdirSync(dirname(outAbs), { recursive: true });
      writeFileSync(outAbs, json);
      console.log('写出 ' + outAbs + '（' + json.length + ' 字符）');
    } else {
      console.log(json);
    }
    ws.close();
    return 0;
  } finally { proc.kill('SIGKILL'); }
}
process.exitCode = await main().catch(e => { console.error('异常: ' + (e?.message || e)); return 4; });