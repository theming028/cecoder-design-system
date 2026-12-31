import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { resolveComponent as resolve } from './recognition.mjs'
import { captureInventory } from './inventory.mjs'
const cwd = fileURLToPath(new URL('.', import.meta.url))
const read = (f) => JSON.parse(fs.readFileSync(path.join(cwd, f), 'utf8'))
const api = read('nova-api.json').modules,
  aliases = read('component-aliases.json'),
  catalog = read('catalog.json')
const counts = {}
for (const c of catalog) {
  assert.equal(resolve(c.slug).component.slug, c.slug)
  assert.equal(resolve(c.label).component.slug, c.slug)
  assert.deepEqual(aliases[c.slug], read(`contracts/semantics/${c.slug}.json`).aliases)
  for (const name of aliases[c.slug]) {
    const r = resolve(name)
    counts[r.status] = (counts[r.status] || 0) + 1
    assert(r.component?.slug === c.slug || r.alternatives?.some((a) => a.slug === c.slug), name)
    if (r.status === 'candidate') assert(r.declaration)
  }
}
for (const [mod, names] of Object.entries(api))
  for (const name of names) {
    const r = resolve(name)
    assert(r.declaration?.slice(15).split(', ').includes(name), name)
    assert(
      r.source.includes(`studio/nova/${mod}.tsx`) && fs.existsSync(path.join(cwd, 'nova', mod + '.tsx')),
      name,
    )
  }
console.log('catalog', catalog.length, 'aliases', counts, 'exports', Object.values(api).flat().length)
const run = (file, args, input) =>
  execFileSync(process.execPath, [file, ...args], { cwd, input, encoding: 'utf8' })
const batch = (route, nodes) =>
  JSON.parse(run('context.mjs', [route, '--compact', '--nodes', '-'], JSON.stringify(nodes)))
const examples = [
  ['Components / Button / Primary / Disabled', 'Button'],
  ['Input / Textarea', 'Textarea'],
  ['时间选择器', 'Input'],
  ['日期选择器', 'Popover'],
  ['图标按钮', 'IconButton'],
  ['确认弹窗', 'AlertDialog'],
  ['侧边抽屉', 'Sheet'],
  ['搜索建议', 'Combobox'],
  ['主按钮', 'Button'],
  ['下拉选择器', 'Select'],
  ['更多操作', 'DropdownMenu'],
  ['复选框', 'Checkbox'],
  ['选项卡', 'Tabs'],
  ['页码', 'Pagination'],
  ['右键菜单', 'ContextMenu'],
]
const rows = examples.map(([layerName], i) => ({ id: `design-${i}`, layerName }))
const results = batch('mastergo-to-html', rows).items
for (const [i, [name, root]] of examples.entries()) {
  const x = results[i]
  assert.equal(x.id, rows[i].id)
  assert.equal(x.status, 'candidate', name)
  assert.equal(x.declaration.split(',')[0], '// components: ' + root, name)
}
assert.deepEqual(results[0].props, { variant: 'default', disabled: true })
assert.equal(results[2].props.type, 'time')
assert.match(results[3].declaration, /Calendar/)
for (const [behavior, slug] of [
  ['choice', 'select'],
  ['commands', 'dropdown'],
  ['suggest', 'auto-complete'],
])
  assert.equal(resolve({ name: '下拉框', behavior }).component.slug, slug)
for (const item of [
  '下拉框',
  '时间范围',
  '保存',
  'Button / Invented',
  'SelectTrigger',
  { componentName: 'Button', behavior: 'choice' },
  { slug: 'input', componentName: 'Select' },
  { name: 'Button / Primary', variant: 'outline' },
])
  assert.equal(resolve(item).status, 'review', JSON.stringify(item))
assert.equal(resolve('Frame 132').status, 'unknown')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-recognition-')),
  browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ offline: true }),
    errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setContent(
    `<input type="search" value="do-not-read"><textarea></textarea><input type="password"><input type="date"><input type="time"><select></select><button aria-haspopup="menu">更多</button><input role="switch" type="checkbox"><input role="combobox"><div role="alertdialog">删除</div><input autocomplete="one-time-code"><div role="tablist">标题</div><div data-ce-component="button" data-component="input">冲突</div><canvas></canvas>`,
  )
  const inventory = await p.evaluate(captureInventory, '初始')
  assert(!JSON.stringify(inventory).includes('do-not-read'))
  const { items, snapshot } = batch('html-renovation', inventory)
  assert.equal(snapshot.gaps.length, 1)
  assert.equal(snapshot.state, '初始')
  const roots = [
    'Input',
    'Textarea',
    'PasswordInput',
    'Popover',
    'Input',
    'Select',
    'DropdownMenu',
    'Switch',
    'Combobox',
    'AlertDialog',
    'InputOTP',
    'Tabs',
  ]
  assert.equal(items.length, roots.length + 1)
  assert.equal(items.at(-1).status, 'review')
  for (const [i, n] of roots.entries()) {
    assert.equal(items[i].path, inventory.rows[i].path)
    assert.equal(items[i].declaration?.split(',')[0], '// components: ' + n, n)
  }
  assert.equal(items[0].props.type, 'search')
  assert.equal(items[4].props.type, 'time')
  await p.setContent(`<button aria-haspopup="dialog" data-slot="alert-dialog-trigger">操作</button>
    <button aria-haspopup="dialog" data-slot="popover-trigger">详情</button>
    <button data-slot="tooltip-trigger">说明</button>
    <button aria-haspopup="dialog" aria-controls="calendar-popup">开始</button>
    <section id="calendar-popup"><div data-slot="calendar"></div></section>`)
  const popups = await p.evaluate(captureInventory, '打开后')
  const popupItems = popups.rows.filter((r) => r.tag === 'button').map(resolve)
  assert.deepEqual(
    popupItems.map((r) => r.decision.candidates),
    [['AlertDialog'], ['Popover'], ['Tooltip'], ['Popover', 'Calendar']],
  )
  assert(popupItems.every((r) => r.status === 'review'))
  for (const [route, expected] of [
    ['alert-dialog', ['AlertDialog']],
    ['date-picker', ['Popover', 'Calendar']],
    ['popover', ['Popover']],
    ['tooltip', ['Tooltip']],
  ]) {
    await p.goto(pathToFileURL(path.join(cwd, 'index.html')).href + '#nova/' + route)
    await p
      .locator(`[data-official=${route}] button`)
      .first()
      .evaluate((el) => (el.id = 'recognition-probe'))
    const row = (await p.evaluate(captureInventory, route)).rows.find((r) => r.id === 'recognition-probe')
    assert.deepEqual(resolve(row).decision.candidates, expected, route)
    assert.equal(resolve(row).status, 'review')
  }
  await p.setContent(
    `<form><input id="q" type="search"><select id="filter"><option>部门</option></select><button id="actions" aria-haspopup="menu">更多</button><div id="custom" class="pro-select">部门 ▼</div><button id="date" aria-haspopup="dialog">选择日期</button><button id="info" aria-haspopup="dialog">说明</button><textarea id="memo"></textarea><input id="combo" list="users"><datalist id="users"><option>测试</option></datalist><button id="icon" aria-label="删除"><svg width="12" height="12"></svg></button><a href="#a" id="link">跳转</a></form>`,
  )
  const plain = batch('html-renovation', await p.evaluate(captureInventory, '无组件标记')).items
  for (const [id, expected] of Object.entries({
    q: 'Input',
    filter: 'Select',
    actions: 'DropdownMenu',
    date: 'Popover',
    memo: 'Textarea',
    combo: 'Combobox',
    icon: 'IconButton',
  })) {
    assert.equal(plain.find((r) => r.id === id).declaration.split(',')[0], '// components: ' + expected, id)
  }
  for (const [id, slug] of [
    ['info', 'popover'],
    ['custom', 'select'],
  ]) {
    const result = plain.find((r) => r.id === id)
    assert.equal(result.status, 'review')
    assert(result.alternatives.some((x) => x.slug === slug))
    assert(!result.declaration)
  }
  assert.equal(plain.find((r) => r.id === 'link').slug, 'link')
  const js = path.join(tmp, 'screen.js'),
    html = path.join(tmp, 'screen.html')
  const selected = [results[0], items[0], items[1]]
  fs.writeFileSync(
    js,
    '// components: ' +
      selected.map((x) => x.declaration.slice(15)).join(', ') +
      `\nfunction App(){return h('main',null,h(Button,${JSON.stringify(results[0].props)},'提交'),h(Input,${JSON.stringify(items[0].props)}),h(Textarea))}`,
  )
  run('page.mjs', [js, html])
  await p.goto(pathToFileURL(html).href)
  await p.locator('button[disabled][data-ce-button=default]').waitFor({ timeout: 6000 })
  assert.equal(await p.locator('input[type=search],textarea').count(), 2)
  assert.deepEqual(errors, [])
  console.log('layers', results.length, 'DOM', roots.length, 'conflict, gap, offline HTML OK')
} finally {
  await browser.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
