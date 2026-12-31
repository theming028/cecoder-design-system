// Shared by the development checkout and the dependency-free offline kit.
import { decisions } from './decisions.mjs'
import entries from './catalog.json' with { type: 'json' }
import manifest from './nova-api.json' with { type: 'json' }
import router from '../router.json' with { type: 'json' }
import aliases from './component-aliases.json' with { type: 'json' }
const catalog = new Map(entries.map(c=>[c.slug,c]))
const api=manifest.modules,roles=router.designContract.roles
const key = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_-]+/gu, '')
const index = new Map(),
  byExport = new Map(),
  byModule = new Map()
function add(name, slug) {
  const k = key(name)
  if (!index.has(k)) index.set(k, new Set())
  index.get(k).add(slug)
}
for (const [slug, c] of catalog) for (const name of [slug, c.label, ...aliases[slug]]) add(name, slug)
for (const [mod, names] of Object.entries(api)) {
  byModule.set(key(mod), mod)
  for (const name of names) byExport.set(key(name), { name, mod })
}
const moduleSlug = {
  'dropdown-menu': 'dropdown',
  'context-menu': 'dropdown',
  'navigation-menu': 'menu',
  combobox: 'auto-complete',
  dialog: 'modal',
  'alert-dialog': 'modal',
  sheet: 'drawer',
  textarea: 'input',
  'input-group': 'input',
  'input-otp': 'verification-code',
  'radio-group': 'radio',
  separator: 'divider',
  accordion: 'collapse',
  spinner: 'spin',
  item: 'list',
  field: 'form',
}
const forms = {
  图标按钮: ['button', 'IconButton'],
  图标操作按钮: ['button', 'IconButton'],
  输入区域: ['input', 'Textarea', 'textarea'],
  口令框: ['input', 'PasswordInput', 'password'],
  多行输入: ['input', 'Textarea', 'textarea'],
  多行文本框: ['input', 'Textarea', 'textarea'],
  多行输入框: ['input', 'Textarea', 'textarea'],
  文本域: ['input', 'Textarea', 'textarea'],
  密码框: ['input', 'PasswordInput', 'password'],
  密码输入框: ['input', 'PasswordInput', 'password'],
  主按钮: ['button', 'Button', 'primary'],
  次按钮: ['button', 'Button', 'secondary'],
  文字按钮: ['button', 'Button', 'text'],
  危险按钮: ['button', 'Button', 'destructive'],
  描边按钮: ['button', 'Button', 'outline'],
  搜索框: ['input', 'Input', 'search'],
  搜索输入框: ['input', 'Input', 'search'],
  SearchInput: ['input', 'Input', 'search'],
  SearchBox: ['input', 'Input', 'search'],
  日期选择器: ['date-picker', null, 'date'],
  日历选择器: ['date-picker', null, 'date'],
  日期范围选择器: ['date-picker', null, 'range'],
  日期范围: ['date-picker', null, 'range'],
  RangePicker: ['date-picker', null, 'range'],
  时间选择器: ['time-picker'],
  数字输入框: ['input-number'],
  下拉选择器: ['select'],
  多选下拉: ['select', null, 'multiple'],
  单选下拉: ['select', null, 'single'],
  右键菜单: ['dropdown', 'ContextMenu', 'contextMenu'],
  确认弹窗: ['modal', 'AlertDialog', 'confirm'],
  确认对话框: ['modal', 'AlertDialog', 'confirm'],
  侧边抽屉: ['drawer', 'Sheet'],
  滑动抽屉: ['drawer', 'Drawer'],
  标签输入: ['input-tag', 'TagInput'],
  分页器: ['pagination'],
  数据表格: ['table'],
  标签栏: ['tabs'],
  树形选择器: ['tree-select'],
  级联选择器: ['cascader'],
  单选框: ['radio'],
  滑块: ['slider'],
  警告提示框: ['alert'],
  分段选择器: ['radio', 'ToggleGroup'],
  按钮组切换: ['radio', 'ToggleGroup'],
}
const special = new Map(Object.entries(forms).map(([k, v]) => [key(k), v]))
const ambiguous = new Map(
  Object.entries({
    下拉框: ['select', 'dropdown', 'auto-complete'],
    下拉: ['select', 'dropdown', 'auto-complete'],
    弹层: ['modal', 'drawer', 'popover'],
    浮窗: ['popover', 'tooltip', 'dropdown'],
    提示: ['alert', 'tooltip', 'message'],
    时间范围: ['time-picker', 'date-picker'],
    日历面板: ['calendar', 'date-picker'],
    删除确认: ['popconfirm', 'modal'],
    二次确认: ['popconfirm', 'modal'],
    多选: ['checkbox', 'select'],
    切换视图: ['tabs', 'radio'],
    确认框: ['modal', 'popconfirm'],
    面板: ['card', 'drawer'],
    选择弹层: ['select', 'tree-select', 'cascader'],
    菜单: ['menu', 'dropdown'],
    选择框: ['select', 'checkbox', 'radio'],
    下拉列表: ['select', 'dropdown'],
  }).map(([k, v]) => [key(k), v]),
)
const parts = {
  Select: 'SelectTrigger SelectValue SelectContent SelectItem',
  DropdownMenu: 'DropdownMenuTrigger DropdownMenuContent DropdownMenuItem',
  ContextMenu: 'ContextMenuTrigger ContextMenuContent ContextMenuItem',
  Tabs: 'TabsList TabsTrigger TabsContent',
  Dialog: 'DialogTrigger DialogContent DialogTitle DialogDescription',
  AlertDialog:
    'AlertDialogTrigger AlertDialogContent AlertDialogTitle AlertDialogDescription AlertDialogCancel AlertDialogAction',
  Popover: 'PopoverTrigger PopoverContent',
  Combobox: 'ComboboxInput ComboboxContent ComboboxList ComboboxItem',
  Sheet: 'SheetTrigger SheetContent SheetTitle',
  Drawer: 'DrawerTrigger DrawerContent DrawerTitle',
  Table: 'TableHeader TableRow TableHead TableBody TableCell',
  Pagination: 'PaginationContent PaginationItem PaginationLink',
  InputOTP: 'InputOTPGroup InputOTPSlot',
  ToggleGroup: 'ToggleGroupItem',
  RadioGroup: 'RadioGroupItem',
}
const states = {
  禁用: 'disabled',
  悬停: 'hover',
  默认: 'default',
  聚焦: 'focus',
  选中: 'selected',
  加载中: 'loading',
  错误: 'error',
}
function lookup(raw) {
  const segments = index.has(key(raw))
    ? [raw.trim()]
    : raw
        .normalize('NFKC')
        .split(/\s*[/＞>]\s*/)
        .map((x) => x.trim())
  while (
    segments.length > 1 &&
    /^(?:components?|controls?|cecoder|nova|组件库|组件|基础组件|表单组件|控件)$/i.test(segments[0])
  )
    segments.shift()
  const [term, ...suffix] = segments
  const k = key(term),
    exp = byExport.get(k),
    mod = exp?.mod || byModule.get(k)
  const exactSlug = catalog.has(term),
    exactExport = exp?.name === term
  let slugs = [],
    name,
    variant,
    via = 'alias'
  if (exactSlug) {
    slugs = [term]
    via = 'slug'
  } else if (special.has(k)) {
    const [s, n, v] = special.get(k)
    if (s) slugs = [s]
    name = n
    variant = v
  } else if (ambiguous.has(k)) slugs = ambiguous.get(k)
  else if (exp || mod) {
    name = exp?.name
    via = exactExport ? 'export' : 'module'
    const s = name === 'TagInput' ? 'input-tag' : moduleSlug[mod] || mod
    if (catalog.has(s)) slugs = [s]
  } else slugs = [...(index.get(k) || [])]
  const c = catalog.get(slugs[0]),
    tags = suffix.map((t) => t.replace(/^(?:variant|state|type|状态|变体|类型)\s*=\s*/i, '').toLowerCase())
  const state = tags.map((t) => states[t] || t).find((t) => c?.states.includes(t))
  variant =
    tags
      .map(
        (t) =>
          ({
            主按钮: 'primary',
            主要: 'primary',
            次要: 'secondary',
            多行: 'textarea',
            密码: 'password',
            危险: 'destructive',
          })[t] || t,
      )
      .find(
        (t) =>
          c?.variants.includes(t) ||
          (c?.slug === 'button' && ['default', 'destructive', 'ghost'].includes(t)),
      ) || variant
  return { slugs, name, variant, state, via, mod, suffix }
}
function review(slugs, reason) {
  return {
    status: 'review',
    reason,
    alternatives: [...new Set(slugs)].map((slug) => ({
      slug,
      when: decisions.get(slug)?.when,
      exclude: decisions.get(slug)?.exclude,
    })),
    exports: [],
    source: [],
  }
}
export function resolveComponent(query) {
  const node = typeof query === 'string' ? { name: query } : query
  if (!node || typeof node !== 'object' || Array.isArray(node)) throw Error('每项须为名称或实例对象')
  if (node.conflict) return review([], '两套源标注冲突')
  const behavior = node.behavior
  if (behavior && !Object.hasOwn(roles, behavior)) return review([], `未知行为 ${behavior}`)
  const native =
    node.tag === 'textarea' || node.multiline
      ? '多行文本框'
      : node.role === 'alertdialog'
        ? '确认对话框'
        : node.role === 'searchbox'
          ? '搜索框'
          : node.tag === 'input' && (!node.slug || node.slug === 'input')
            ? {
                password: '密码框',
                search: '搜索框',
                number: 'input-number',
                date: 'date-picker',
                time: 'time-picker',
                range: 'slider',
                file: 'upload',
                color: 'color-picker',
              }[node.type]
            : undefined
  const explicit = node.componentName || node.slot
  if (node.tag === 'input' && ['week', 'month', 'datetime-local'].includes(node.type))
    return review(['date-picker'], '核实日期粒度与时间输入，不能当普通文本')
  const terms = [node.slug, explicit, node.layerName, node.name, native].filter(
    (x) => typeof x === 'string' && x.trim(),
  )
  const hits = terms.map(lookup).filter((h) => h.slugs.length || h.name || h.mod)
  const evidence = behavior ? lookup(roles[behavior][0]) : null
  if (evidence) hits.unshift(evidence)
  if (!hits.length)
    return { status: 'unknown', source: [], exports: [], reason: '未匹配，补充角色、组件名或交互结果' }
  const all = hits.flatMap((h) => h.slugs),
    groups = hits.filter((h) => h.slugs.length)
  const common = groups.length ? groups[0].slugs.filter((s) => groups.every((h) => h.slugs.includes(s))) : []
  if (groups.length && common.length !== 1) return review(all, '名称或行为存在歧义，请按交互结果核实')
  const slug = common[0],
    component = catalog.get(slug),
    base = decisions.get(slug)
  const named = hits.filter((h) => h.name)
  if (new Set(named.map((h) => h.name)).size > 1) return review(all, '多个具体导出冲突，需区分宿主与子控件')
  const hit = named[0] || hits[0],
    mod = hit.mod
  const variants = hits.map((h) => h.variant).filter(Boolean),
    statesFound = hits.map((h) => h.state).filter(Boolean)
  if (node.variant)
    variants.push(component?.variants.find((v) => key(v) === key(String(node.variant))) || node.variant)
  if (node.multiple && slug === 'select') variants.push('multiple')
  if (node.state)
    statesFound.push(
      Object.hasOwn(states, node.state) ? states[node.state] : String(node.state).toLowerCase(),
    )
  if (new Set(variants).size > 1 || new Set(statesFound).size > 1) return review(all, '变体或状态证据不一致')
  const variant = variants[0],
    state = statesFound[0]
  if (node.slug && !catalog.has(node.slug)) return review(all, '目录中不存在指定 slug')
  if (behavior && hits.some((h) => !h.slugs.length && h.name && h.name !== evidence.name))
    return review(all, '显式组件与行为需要复核')
  let names = hit.name ? [hit.name] : base?.candidates || [],
    props = {}
  if (slug === 'input-tag') names = ['TagInput']
  if (slug === 'input' && variant === 'textarea') names = ['Textarea']
  if (slug === 'input' && variant === 'password') names = ['PasswordInput']
  if (slug === 'input' && variant === 'search') props.type = 'search'
  if (slug === 'modal' && variant === 'confirm') names = ['AlertDialog']
  if (slug === 'dropdown' && variant === 'contextMenu') names = ['ContextMenu']
  if (slug === 'date-picker' && variant === 'range') props.mode = 'range'
  if (slug === 'button' && variant) {
    const v = {
      primary: 'default',
      text: 'ghost',
      secondary: 'secondary',
      outline: 'outline',
      destructive: 'destructive',
      ghost: 'ghost',
      default: 'default',
    }[variant]
    if (typeof v === 'string') props.variant = v
  }
  if (
    state === 'disabled' &&
    ['Button', 'IconButton', 'Input', 'Textarea', 'PasswordInput', 'Select'].includes(names[0])
  )
    props.disabled = true
  if (names[0] === 'Input' && ['input-number', 'time-picker', 'upload', 'color-picker'].includes(slug))
    props.type = { 'input-number': 'number', 'time-picker': 'time', upload: 'file', 'color-picker': 'color' }[
      slug
    ]
  const deps = [...new Set(names.flatMap((n) => [n, ...(parts[n]?.split(' ') || [])]))]
  const modules = new Set(
    deps.map((n) => {
      const e = byExport.get(key(n))
      if (e?.name !== n) throw Error('未导出 ' + n)
      return e.mod
    }),
  )
  if (!modules.size && mod) modules.add(mod)
  const source = [...modules].map((k) => 'studio/nova/' + k + '.tsx')
  const unsupportedSuffix = hits.some((h) =>
    h.suffix.some((t) => {
      const v = t.replace(/^(?:variant|state|type|状态|变体|类型)\s*=\s*/i, '').toLowerCase()
      return (
        ![variant, state].includes(v) &&
        !Object.hasOwn(states, v) &&
        !['主按钮', '主要', '次要', '多行', '密码', '危险'].includes(v)
      )
    }),
  )
  const explicitHit = typeof explicit === 'string' && lookup(explicit)
  const unmatchedExplicit =
    explicit && (!explicitHit || (!explicitHit.slugs.length && !explicitHit.name && !explicitHit.mod))
  const partial =
    hit.name &&
    Object.entries(parts).some(
      ([root, children]) => children.split(' ').includes(hit.name) && root !== hit.name,
    )
  const weakName =
    !behavior &&
    !node.slug &&
    !explicit &&
    [
      '确认',
      '保存',
      '新建',
      '提交',
      '填写',
      '负责人',
      '用户信息',
      '成员',
      '协作者',
      '分类',
      '详情',
      '排序',
      '动态',
      '基本信息展示',
      '回复',
      '附件',
      '未读数',
      '输入',
      '加载中',
    ].includes(node.name || node.layerName)
  const needsReview =
    weakName ||
    partial ||
    unmatchedExplicit ||
    unsupportedSuffix ||
    !!node.review ||
    ['ToggleGroup'].includes(names[0]) ||
    !!node.hidden ||
    !names.length ||
    !!(
      variant &&
      ((!component?.variants.includes(variant) && !props.variant && variant !== 'search') ||
        variant === 'dashed')
    ) ||
    !!(state && !component?.states.includes(state)) ||
    (slug === 'select' && ['search', 'multiple', 'remote'].includes(variant))
  const decision = base && { ...base, candidates: names, source }
  if (slug === 'button' && names[0] === 'IconButton')
    Object.assign(decision, {
      when: '仅图标执行操作',
      exclude: '装饰图标或链接',
      verify: '传入 label 和图标子节点，核实可访问名称和操作结果',
    })
  if (slug === 'drawer' && names[0] === 'Drawer')
    Object.assign(decision, {
      when: '抽屉式交互',
      exclude: '普通侧边任务面板用 Sheet',
      verify: '方向、手势、展开与焦点返回',
    })
  if (names[0] === 'ToggleGroup' && decision)
    Object.assign(decision, {
      when: '切换模式值',
      exclude: '切换关联面板应选 Tabs',
      verify: '单多选约束与值回写',
    })
  if (slug === 'input' && names[0] === 'Textarea')
    Object.assign(decision, {
      when: '多行自由文本',
      exclude: '单行或联想输入',
      verify: '换行、长度、滚动和校验',
    })
  return {
    status: needsReview ? 'review' : 'candidate',
    via: behavior ? 'behavior' : hit.via,
    component,
    decision,
    variant,
    state,
    props,
    source,
    exports: [...new Set([...modules].flatMap((k) => api[k]))],
    declaration: deps.length ? '// components: ' + deps.join(', ') : null,
    notes: partial
      ? '子组件需要所属根组件，不能单独挂载'
      : unsupportedSuffix
        ? '存在未识别的图层属性'
        : needsReview
          ? '核实状态、结构、变体及适配能力后再挂载'
          : undefined,
  }
}
