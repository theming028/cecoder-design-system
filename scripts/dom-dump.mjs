#!/usr/bin/env node
/** dom-dump.mjs · 用 CDP 把页面渲染后的 DOM 结构与关键几何 dump 成 JSON。
 *  用途：原型分析（不依赖读图）、产物自检。
 *  用法: node scripts/dom-dump.mjs <page.html> --out dump.json [--max-depth 8] [--viewport 1440x1000]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, isAbsolute } from 'node:path';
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
    const t = setTimeout(() => rej(new Error(method + ' 超时')), 60000);
    _pending.set(id, { res, rej, t });
  });
}

const EXPR = (maxDepth) => `(() => {
  const out = { title: document.title, url: location.href,
    viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
    scroll: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
    rootVars: {}, nodes: [] };

  // :root 上的自定义属性（真原型的设计 token）
  const cs = getComputedStyle(document.documentElement);
  for (const n of cs) if (n.startsWith('--')) out.rootVars[n] = cs.getPropertyValue(n).trim();

  const MAX = ${maxDepth};
  function walk(el, depth, path) {
    if (depth > MAX) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const c = getComputedStyle(el);
    const tag = el.tagName.toLowerCase();
    const own = Array.from(el.childNodes)
      .filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' ');
    const rec = {
      d: depth, tag,
      cls: (el.className && typeof el.className === 'string') ? el.className.slice(0, 200) : '',
      id: el.id || '',
      role: el.getAttribute('role') || '',
      text: own.slice(0, 180),
      box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
      style: {
        display: c.display, position: c.position,
        fs: c.fontSize, fw: c.fontWeight, lh: c.lineHeight, ff: c.fontFamily.split(',')[0].replace(/"/g,''),
        color: c.color, bg: c.backgroundColor,
        pad: c.padding, mar: c.margin, gap: c.gap,
        br: c.borderRadius, bd: c.border,
        sh: c.boxShadow === 'none' ? '' : c.boxShadow.slice(0,80),
        dir: c.flexDirection, jc: c.justifyContent, ai: c.alignItems,
        gtc: c.gridTemplateColumns.slice(0,120),
        ov: c.overflow,
      },
      kids: []
    };
    const children = Array.from(el.children).filter(ch => {
      const t = ch.tagName.toLowerCase();
      return t !== 'script' && t !== 'style' && t !== 'link';
    });
    rec.childCount = children.length;
    // 只下钻有内容或有布局意义的孩子
    children.forEach((ch, i) => {
      const cr = ch.getBoundingClientRect();
      if (cr.width === 0 && cr.height === 0) return;
      walk(ch, depth + 1, path + '/' + ch.tagName.toLowerCase() + '[' + i + ']');
    });
    out.nodes.push(rec);
    if (depth <= MAX && children.length && depth < 3) rec._firstChildPath = path + '/' + children[0].tagName.toLowerCase() + '[0]';
  }
  walk(document.body, 0, 'body');

  // 所有文本节点汇总（用于核对文案）
  out.texts = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const t = n.textContent.trim();
    if (t && t.length > 1) {
      const p = n.parentElement; if (!p) continue;
      const c2 = getComputedStyle(p);
      if (c2.display === 'none' || c2.visibility === 'hidden') continue;
      const rr = p.getBoundingClientRect();
      if (rr.width === 0) continue;
      out.texts.push({ t: t.slice(0, 160), y: Math.round(rr.y), x: Math.round(rr.x),
                       fs: c2.fontSize, fw: c2.fontWeight, color: c2.color });
    }
  }
  return out;
})()`;

async function main() {
  const argv = process.argv.slice(2);
  const o = { maxDepth: 6, viewport: [1440, 1000] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--max-depth') o.maxDepth = parseInt(argv[++i], 10);
    else if (a === '--viewport') o.viewport = argv[++i].split('x').map(Number);
    else if (a === '--budget-ms') o.budget = parseInt(argv[++i], 10);
    else if (!a.startsWith('--')) o.page = a;
  }
  if (!o.page || !o.out) { console.error('用法: dom-dump.mjs <page> --out dump.json'); return 2; }
  const pageAbs = isAbsolute(o.page) ? o.page : resolve(o.page);
  if (!existsSync(pageAbs)) { console.error('页面不存在: ' + pageAbs); return 2; }
  const chrome = findChrome(); if (!chrome) { console.error('无 Chrome'); return 2; }

  const profile = mkdtempSync(join(tmpdir(), 'yq-dom-'));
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

    const r = await fetch(`http://127.0.0.1:${port}/json/list`);
    const arr = await r.json();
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

    const res = await cdp(ws, 'Runtime.evaluate',
      { expression: EXPR(o.maxDepth), returnByValue: true, awaitPromise: false });
    if (res.exceptionDetails) {
      console.error('页面脚本异常: ' + JSON.stringify(res.exceptionDetails).slice(0, 400));
    }
    const data = res.result.value;
    const outAbs = isAbsolute(o.out) ? o.out : resolve(o.out);
    mkdirSync(dirname(outAbs), { recursive: true });
    writeFileSync(outAbs, JSON.stringify(data, null, 1));
    console.log(JSON.stringify({ ok: true, out: outAbs, nodes: data.nodes.length,
      texts: data.texts.length, rootVars: Object.keys(data.rootVars).length,
      scroll: data.scroll, viewport: data.viewport }));
    ws.close();
    return 0;
  } finally { proc.kill('SIGKILL'); }
}
process.exitCode = await main().catch(e => { console.error('异常: ' + (e?.message || e)); return 4; });