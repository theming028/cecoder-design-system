#!/usr/bin/env node
/**
 * shot-page.mjs · 用 CDP 截「真实视口 + 整页扩展」的图，供像素比对。
 *
 * ## 为什么不能直接用 chrome --screenshot --window-size=1440,2400
 *
 * 本仓库 38/40 个模板大量使用 `100vh` 与 `position: fixed`。把窗口撑到 2400 高，
 * `100vh` 就等于 2400，固定头部也按 2400 定位 —— 整页布局全部错位，
 * 拿这种图去比对，差异 100% 是假的（而且看起来"有结果"，最危险）。
 *
 * 正确做法是 CDP 的 `Page.captureScreenshot({ captureBeyondViewport: true })`：
 * 视口**仍是** 1440×1000（页面按设计意图排版），只是把渲染结果扩展到整页高度。
 *
 * ## 用法
 *
 *   node scripts/shot-page.mjs <page.html> --out a.png [--viewport 1440x1000]
 *                                [--height N | --match-mockup m.png | --full]
 *
 *   --full          高度取 document.scrollHeight（整页）
 *   --height N      显式高度
 *   --match-mockup 取原型 PNG 的宽高（读 IHDR，无需 PIL）
 *
 * ## 输出
 *
 * stdout 一行 JSON：{ok, out, size:[w,h], viewport, mode:'cdp-beyond-viewport', ...}
 * 退出码：0 成功 / 2 参数或环境错误 / 3 尺寸不符 / 4 截图失败
 *
 * ## 铁律
 * - 视口高度**永不**随目标高度放大（否则 100vh 失真）
 * - 尺寸自证：截完核对 PNG IHDR，不符即失败
 * - 不猜内容高度：要么 --height，要么 --match-mockup，要么 --full
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];

function findChrome() {
  for (const c of CHROME) if (existsSync(c)) return c;
  for (const n of ['google-chrome', 'chromium', 'microsoft-edge']) {
    const hit = process.env.PATH.split(':')
      .map(d => join(d, n)).find(p => existsSync(p));
    if (hit) return hit;
  }
  return null;
}

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

function parseArgs(argv) {
  const o = { viewport: [1440, 1000] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--height') o.height = parseInt(argv[++i], 10);
    else if (a === '--match-mockup') o.match = argv[++i];
    else if (a === '--viewport') o.viewport = argv[++i].split('x').map(Number);
    else if (a === '--full') o.full = true;
    else if (a === '--budget-ms') o.budget = parseInt(argv[++i], 10);
    else if (!a.startsWith('--')) o.page = a;
  }
  return o;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function cdp(ws, method, params = {}) {
  const id = ++cdp._id;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${method} 超时`)), 60000);
    cdp._pending.set(id, { res, rej, t });
  });
}
cdp._id = 0;
cdp._pending = new Map();

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!o.page || !o.out) {
    console.error('用法: node shot-page.mjs <page.html> --out a.png [--full|--height N|--match-mockup m.png]');
    return 2;
  }
  const pageAbs = isAbsolute(o.page) ? o.page : resolve(o.page);
  if (!existsSync(pageAbs)) { console.error('页面不存在: ' + pageAbs); return 2; }

  const chrome = findChrome();
  if (!chrome) { console.error('未找到 Chrome/Chromium/Edge'); return 2; }

  const profile = mkdtempSync(join(tmpdir(), 'yq-shot-'));
  const proc = spawn(chrome, [
    '--headless=new',
    '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${o.viewport[0]},${o.viewport[1]}`,
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let stderr = '';
  proc.stderr.on('data', d => { stderr += d.toString(); });

  try {
    // 等 DevToolsActivePort 出现
    const portFile = join(profile, 'DevToolsActivePort');
    let port = null;
    for (let i = 0; i < 120; i++) {
      if (existsSync(portFile)) {
        const line = readFileSync(portFile, 'utf8').split('\n')[0].trim();
        if (line) { port = parseInt(line, 10); break; }
      }
      await sleep(100);
    }
    if (!port) { console.error('Chrome 未就绪（DevToolsActivePort 缺失）: ' + stderr.slice(0, 300)); return 4; }

    const listUrl = `http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`;
    let target;
    try {
      const r = await fetch(listUrl, { method: 'PUT' });
      target = await r.json();
    } catch (e) {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const arr = await r.json();
      target = arr.find(t => t.type === 'page');
    }
    if (!target?.webSocketDebuggerUrl) { console.error('拿不到 page target'); return 4; }

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.addEventListener('message', ev => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && cdp._pending.has(msg.id)) {
        const { res, rej, t } = cdp._pending.get(msg.id);
        cdp._pending.delete(msg.id); clearTimeout(t);
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
      }
    });
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    await cdp(ws, 'Page.enable');
    await cdp(ws, 'Emulation.setDeviceMetricsOverride', {
      width: o.viewport[0], height: o.viewport[1],
      deviceScaleFactor: 1, mobile: false,
    });

    const loaded = new Promise(res => {
      const h = ev => {
        const m = JSON.parse(ev.data);
        if (m.method === 'Page.loadEventFired') { ws.removeEventListener('message', h); res(); }
      };
      ws.addEventListener('message', h);
    });
    await cdp(ws, 'Page.navigate', { url: pathToFileURL(pageAbs).href });
    await Promise.race([loaded, sleep(15000)]);
    await sleep(o.budget ?? 1200);   // 留时间给字体与首屏脚本

    const measured = await cdp(ws, 'Runtime.evaluate', {
      expression: `(() => {
        const d = document.documentElement, b = document.body;
        return {
          scrollH: Math.max(d.scrollHeight, b ? b.scrollHeight : 0),
          innerW: window.innerWidth, innerH: window.innerHeight,
          dpr: window.devicePixelRatio
        };
      })()`,
      returnByValue: true,
    });
    const m = measured.result.value;

    // 视口必须没被放大 —— 这是本脚本存在的理由，自证一次
    if (m.innerH !== o.viewport[1]) {
      console.error(`视口高度失真：期望 ${o.viewport[1]}，实际 ${m.innerH}（100vh 类布局会全错）`);
      return 3;
    }

    let height = null, mockSize = null, mode = 'cdp-beyond-viewport';
    if (o.match) {
      const mp = isAbsolute(o.match) ? o.match : resolve(o.match);
      if (!existsSync(mp)) { console.error('原型不存在: ' + mp); return 2; }
      mockSize = pngSize(readFileSync(mp));
      if (!mockSize) { console.error('原型不是可读 PNG: ' + mp); return 2; }
      height = mockSize[1];
      mode = 'cdp-beyond-viewport(width from mockup)';
    } else if (o.height) {
      height = o.height;
    } else if (o.full) {
      height = m.scrollH;
    } else {
      console.error('必须给 --full / --height / --match-mockup 之一（不猜内容高度）');
      return 2;
    }

    const width = mockSize ? mockSize[0] : o.viewport[0];
    if (width !== m.innerW) {
      console.error(`宽度不一致：目标 ${width} vs 页面视口 ${m.innerW}。`
        + '请用 --viewport WxH 对齐到原型的宽度（建议 %dx1000）', width);
      return 3;
    }

    const shot = await cdp(ws, 'Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      fromSurface: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });

    const outAbs = isAbsolute(o.out) ? o.out : resolve(o.out);
    mkdirSync(dirname(outAbs), { recursive: true });
    const buf = Buffer.from(shot.data, 'base64');
    writeFileSync(outAbs, buf);

    const got = pngSize(buf);
    if (!got || got[0] !== width || got[1] !== height) {
      console.error(`产出尺寸不符：请求 ${width}x${height}，实际 ${got}`);
      return 3;
    }

    console.log(JSON.stringify({
      ok: true,
      out: outAbs,
      size: got,
      viewport: o.viewport,
      page_scroll_height: m.scrollH,
      dpr: m.dpr,
      mode,
      bytes: statSync(outAbs).size,
      // 页面实际内容比目标高度短 → 不是"底部留白"，多半是缺了原型里的区块。
      // 这是像素比对之前就该知道的事实，别等差异率爆表才去查。
      content_shorter_than_target: m.scrollH < height - 4,
      shortfall_px: m.scrollH < height - 4 ? height - m.scrollH : 0,
    }));
    ws.close();
    return 0;
  } finally {
    proc.kill('SIGKILL');
  }
}

process.exitCode = await main().catch(e => {
  console.error('截图异常: ' + (e && e.message ? e.message : e));
  return 4;
});