import fs from 'node:fs'
import { resolveComponent } from './recognition.mjs'
const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const router = JSON.parse(text('../router.json'))
const [id, ...args] = process.argv.slice(2)
const rule = router.studioRules.find((r) => r.id === id)
function stop(reason) {
  console.error(reason)
  process.exit(2)
}
if (!rule) stop('任务：' + router.studioRules.map((r) => r.id).join(' '))
const sections = text('WORKFLOW.md').split(/^## /m).slice(1)
const api = JSON.parse(text('nova-api.json')).modules
const fidelity = ['html-renovation', 'mastergo-to-html'].includes(id)
const wanted = new Set(fidelity ? ['保真换件', rule.workflow] : ['资产与优先级', rule.workflow]),
  items = []
const optional = {
  prd: 'P5-D',
  state: 'P5-E',
  offline: 'P4-F+',
  accept: '验收与构建',
  decision: '页面决策与高频交互',
  sort: 'P5-C2',
  mapping: 'P5-C ·',
}
const designContract = id === 'process-shell' ? undefined : router.designContract
if (designContract) {
  wanted.add('设计基础与组件决策')
  const exports = new Set(Object.values(api).flat())
  for (const [role, [name]] of Object.entries(designContract.roles))
    if (!exports.has(name)) stop(`角色 ${role} 缺 Nova 导出 ${name}`)
}
const compact = args.includes('--compact'),
  batch = args.indexOf('--nodes')
let snapshot
if (batch >= 0) {
  const file = args[batch + 1]
  if (!file) stop('--nodes 需要 JSON 文件路径或 -')
  const data = JSON.parse(fs.readFileSync(file === '-' ? 0 : file, 'utf8'))
  const rows = Array.isArray(data) ? data : data?.rows
  if (!Array.isArray(rows)) stop('需要节点数组或带 rows 的盘点结果')
  if (!Array.isArray(data)) snapshot = { state: data.state, gaps: data.gaps, scope: data.scope }
  for (const [index, node] of rows.entries()) {
    const { id, ref, path, group, controls, hidden, moduleId, reason: evidence } = node || {}
    items.push({
      index,
      id,
      ref,
      path,
      group,
      controls,
      hidden,
      moduleId,
      evidence,
      ...resolveComponent(node),
    })
  }
  args.splice(batch, 2)
}
for (const term of args) {
  if (term === '--compact') continue
  if (Object.hasOwn(optional, term)) {
    if (
      (term === 'prd' && id !== 'new-page') ||
      (['decision', 'sort', 'mapping'].includes(term) &&
        !['html-renovation', 'prototype-upgrade'].includes(id))
    )
      stop('任务与章节不匹配：' + term)
    wanted.add(optional[term])
    continue
  }
  items.push({ query: term, ...resolveComponent(term) })
}
if (compact) {
  const matches = items.map(
    ({
      index,
      id,
      path,
      group,
      controls,
      hidden,
      moduleId,
      ref,
      evidence,
      query,
      status,
      via,
      component,
      decision,
      variant,
      state,
      props,
      source,
      declaration,
      reason,
      alternatives,
      notes,
    }) => ({
      index,
      id,
      path,
      group,
      controls,
      hidden,
      moduleId,
      ref,
      evidence,
      query,
      status,
      via,
      slug: component?.slug,
      variant,
      state,
      props,
      declaration,
      source,
      when: decision?.when,
      exclude: decision?.exclude,
      verify: decision?.verify,
      reason,
      alternatives,
      notes,
    }),
  )
  console.log(
    JSON.stringify({ route: id, snapshot, items: matches, scope: '候选不是复用证明。未解决项需要复核。' }),
  )
} else {
  console.log(
    JSON.stringify({
      route: id,
      snapshot,
      baseline: rule.baseline,
      requires: rule.requires,
      produce: rule.produce,
      verify: rule.verify,
      assets: rule.read,
      designContract,
      items,
      scope: '仅查询规范，未验证材料、实现或权限。组合装配另查 process-shell。',
    }),
  )
  for (const prefix of wanted) {
    const section = sections.find((s) => s.startsWith(prefix))
    if (!section) stop('缺失章节 ' + prefix)
    console.log('## ' + section.trim())
  }
}
