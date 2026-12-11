// 弹层三要素真实验证：打开 → 焦点移入 → Tab 循环 → Esc 关闭 → 焦点归还
//
// 为什么要有这个脚本：lint 只能查「代码里有没有 Esc 分支」，查不出「点了到底灵不灵」。
// 弹层的失效是静默的——点了没反应、Esc 没反应、焦点丢了，页面上不报错，
// 只有真的点一遍才知道。这个脚本就是在无浏览器环境下点那一遍。
//
// 用法：
//   cd /tmp && mkdir -p ovtest && cd ovtest && npm i jsdom
//   NODE_PATH=/tmp/ovtest/node_modules node <仓库>/scripts/verify-overlay.js \
//       <仓库>/dsl/output/task-list.html
//   或把 jsdom 装进任一 node_modules，用 NODE_PATH 指过去。
//
// 无弹层的页面会打印「跳过」并以 0 退出（不算失败）。
// 断言 10 项；任一项失败退出码 1。
//
// ⚠ jsdom 陷阱：offsetParent 在 jsdom 中恒为 null，且 display:none 的祖先同样为 null，
//   两者无法区分。故可见性判据必须用 getComputedStyle，不能用 offsetParent。
const fs = require('fs');
let JSDOM;
try {
  JSDOM = require('jsdom').JSDOM;
} catch (e) {
  console.error('缺少 jsdom。先安装再用 NODE_PATH 指过来：');
  console.error('  mkdir -p /tmp/ovtest && cd /tmp/ovtest && npm i jsdom');
  console.error('  NODE_PATH=/tmp/ovtest/node_modules node ' + __filename + ' <页面.html>');
  process.exit(2);
}

const page = process.argv[2];
const html = fs.readFileSync(page, 'utf8');

const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true });
const { window } = dom;
const { document } = window;

const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: detail || '' });
}

// 找第一个弹层和一个打开它的按钮
const masks = [...document.querySelectorAll('.cecoder-modal-mask, .cecoder-drawer-mask')];
check('页面存在弹层', masks.length > 0, `找到 ${masks.length} 个`);

if (!masks.length) {
  console.log(`· 本页无弹层，跳过交互验证  —  ${page.split('/').pop()}`);
  process.exit(0);
}

if (masks.length) {
  const mask = masks[0];
  const id = mask.id;
  // openTarget 可能写成 "#id" 或 "id"，两种都要找到
  const opener = document.querySelector(`[data-open-target="${id}"]`)
              || document.querySelector(`[data-open-target="#${id}"]`);
  check('存在打开该弹层的按钮', !!opener, opener
    ? `data-open-target=${opener.getAttribute('data-open-target')}` : '未找到');

  if (opener) {
    // --- 打开 ---
    opener.focus();
    const focusBefore = document.activeElement;
    opener.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));

    check('点击后弹层可见', mask.style.display !== 'none' && mask.style.display !== '',
          `display=${mask.style.display}`);
    check('data-state 同步为 open', mask.getAttribute('data-state') === 'open',
          `data-state=${mask.getAttribute('data-state')}`);

    const dialog = mask.querySelector('[role="dialog"]');
    check('焦点已移入弹层', dialog && dialog.contains(document.activeElement),
          `activeElement=${document.activeElement && document.activeElement.tagName}`);

    // --- Esc 关闭 ---
    document.dispatchEvent(new window.KeyboardEvent('keydown',
      { key: 'Escape', bubbles: true }));
    check('Esc 后弹层隐藏', mask.style.display === 'none', `display=${mask.style.display}`);
    check('data-state 同步为 closed', mask.getAttribute('data-state') === 'closed',
          `data-state=${mask.getAttribute('data-state')}`);
    check('焦点已归还到打开按钮', document.activeElement === opener,
          `activeElement=${document.activeElement && document.activeElement.tagName}`);

    // --- 重新打开测 Tab 循环 ---
    opener.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    const focusables = [...dialog.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter(el => !el.disabled);
    if (focusables.length > 1) {
      const last = focusables[focusables.length - 1];
      last.focus();
      const ev = new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      check('末元素 Tab 回到首元素', document.activeElement === focusables[0],
            `activeElement=${document.activeElement && document.activeElement.tagName}`);

      const first = focusables[0];
      first.focus();
      const ev2 = new window.KeyboardEvent('keydown',
        { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(ev2);
      check('首元素 Shift+Tab 回到末元素', document.activeElement === last,
            `activeElement=${document.activeElement && document.activeElement.tagName}`);
    } else {
      check('可聚焦元素足够测 Tab 循环', false, `仅 ${focusables.length} 个`);
    }
  }
}

const fail = results.filter(r => !r.ok);
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.name}${r.detail ? '  (' + r.detail + ')' : ''}`);
}
console.log(`\n${results.length - fail.length}/${results.length} 通过  —  ${page.split('/').pop()}`);
process.exit(fail.length ? 1 : 0);