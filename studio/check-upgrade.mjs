import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
const root = process.argv[2] ? pathToFileURL(process.argv[2] + '/') : new URL('.', import.meta.url)
const url = (s) => new URL(s, root).href
const cli = (file, ...args) =>
  execFileSync(process.execPath, [file, ...args], { cwd: fileURLToPath(root), encoding: 'utf8' })
assert.equal(JSON.parse(cli('route.mjs', 'prototype-upgrade', 'html')).status, 'declared')
const b = await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage({ offline: true, viewport: { width: 1360, height: 900 } })
p.setDefaultTimeout(6500)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url())
})
const button = (name) => p.getByRole('button', { name, exact: true }).first()
const tab = (s, n) => p.getByRole('tab', { name: `${s} ${n}`, exact: true })
async function download(name) {
  const [file] = await Promise.all([p.waitForEvent('download'), button(name).click()])
  return await file.path()
}
try {
  await p.goto(url('index.html#start/transform'))
  await button('HTML 高保真翻新').click()
  await button('用示例试填').click()
  const prompt = p.getByLabel('翻新任务说明')
  assert.match(await prompt.inputValue(), /prototype-upgrade/)
  assert.match(await prompt.inputValue(), /studio\/prototype.html/)
  const input = p.locator('input[type=file]')
  const load = async (content) =>
    input.setInputFiles({ name: '我的原型.html', mimeType: 'text/html', buffer: Buffer.from(content) })
  await load(
    `<input type="search" value="private-value"><button aria-haspopup="menu">操作</button><dialog hidden><textarea>private-note</textarea></dialog><script>window.ranSource=true</script><img src="https://example.invalid/not-loaded.png"><canvas></canvas>`,
  )
  await p.getByText('我的原型.html', { exact: true }).waitFor()
  assert(!(await p.evaluate(() => window.ranSource)))
  const file = await download('下载组件清单')
  const raw = fs.readFileSync(file, 'utf8')
  assert(!/private-value|private-note/.test(raw))
  const data = JSON.parse(raw)
  assert.equal(data.scripts, 1)
  assert.equal(data.resources, 1)
  assert.equal(data.gaps.length, 1)
  assert.equal(data.rows.length, 4)
  const matches = JSON.parse(cli('context.mjs', 'prototype-upgrade', '--nodes', file, '--compact')).items
  assert.equal(matches[0].ref, 'P1')
  const csv = fs.readFileSync(await download('下载对照表'), 'utf8')
  assert(csv.includes('P1') && csv.includes('未验证') && !csv.includes('private-value'))
  assert.deepEqual(
    matches.map((x) => x.slug),
    ['input', 'dropdown', 'modal', 'input'],
  )
  assert.equal(matches.at(-1).hidden, true)
  await p.getByPlaceholder(/项目负责人/).fill('仅测试，不发请求')
  await p.getByLabel('允许调整布局和分组').check()
  const text = fs.readFileSync(await download('下载任务说明'), 'utf8')
  assert(text.includes('仅测试，不发请求') && text.includes('我的原型.html') && text.includes('允许调整分组'))
  await p.getByLabel(/在原型和结果/).check()
  assert.match(fs.readFileSync(await download('下载验收记录'), 'utf8'), /\[x\]/)
  await load('<div id="root"></div><script src="app.js"></script>')
  await p.getByText(/未找到静态控件/).waitFor()
  assert(!(await prompt.inputValue()).includes('仅测试，不发请求'))
  await p.setViewportSize({ width: 390, height: 844 })
  assert(await p.locator('.pm-up').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), '翻新助手横向溢出')
  for (const name of ['prototype.html', 'upgraded.html']) {
    await p.setViewportSize({ width: 1360, height: 900 })
    await p.goto(url(name))
    await tab('全部', 5).waitFor()
    await tab('待审批', 2).click()
    await button('详情').click()
    const dialog = p.getByRole('dialog')
    await dialog.waitFor()
    await button('驳回').click()
    const reason = p.getByRole('textbox')
    await reason.fill('   ')
    await button('确认驳回').click()
    await p.getByText(/请输入驳回理由/).waitFor()
    await button('取消').click()
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await tab('待审批', 2).waitFor()
    await button('详情').click()
    await button('驳回').click()
    await reason.fill('请补充负责人')
    await button('确认驳回').click()
    await dialog.waitFor({ state: 'hidden' })
    await tab('待审批', 1).waitFor()
    await tab('已驳回', 2).click()
    await button('详情').click()
    await dialog.getByText(/请补充负责人/).waitFor()
    assert.equal(await button('通过').count(), 0)
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await tab('待审批', 1).click()
    await button('详情').click()
    await button('通过').click()
    await tab('待审批', 0).waitFor()
    await tab('已通过', 3).waitFor()
    await button('查看全部').click()
    await tab('全部', 5).waitFor()
    await p.reload()
    await tab('待审批', 2).waitFor()
    await p.setViewportSize({ width: 390, height: 844 })
    if (name === 'upgraded.html')
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '窄屏横向溢出')
    console.log(name, '审批路径回放通过')
  }
  assert.deepEqual(errors, [])
  console.log('本地盘点、离线查询、下载与业务回放通过')
} finally {
  await b.close()
}
