# PRD → DSL 转换引导（工作流 Step 0）

> **层级**：L6（执行引导）｜ **面向**：AI agent
> **上游**：产品经理给的 PRD（Markdown / 原型 zip / 口头需求）
> **下游**：`dsl/schema.json` 校验 → `scripts/yq-build.py` 编译 → `scripts/preview-audit.py` 验证 → `EVALUATOR.md` 放行
> **性质**：这是**受控生成**的起点 —— 页面不是自由发挥，而是「schema 约束 + emitter 装配 + 模板同源」。

> **元素→slug 的确定性来源**：`../element-index.json`（查询入口 `python3 scripts/asset-lookup.py "<元素措辞>"`）。
> Step 1 拆清单与 Step 4 列组件时，组件名一律以查询命中为准；未命中按 [`ai-consumption-guide.md`](./ai-consumption-guide.md) §4 补录，禁止臆造 slug。

---

## 0. 一句话原则

> **不要一上来写 HTML。** 先把 PRD 压成一份**薄**的 DSL（只描述结构 + 组件 + props + 数据），
> 样式全部由 Token / 契约 / `components.css` 承载。DSL 审对了，产物就对了。

「薄」的量化标准：**DSL 里不应出现任何颜色、间距、圆角、字号、阴影的字面值**。
出现即说明你把样式写进了结构层 —— 退回重写。

---

## 1. 五步转换法

### Step 1｜读 PRD → 拆页面清单

> 拆清单时把 PRD 里的可视元素逐条丢给 `python3 scripts/asset-lookup.py "<措辞>"`：
> 命中即记下 slug（含变体建议）；未命中先补 `scripts/gen-recognition.py` 词条，再进 Step 2。

PRD 通常一章一页或一节一流程。产出：

```
| # | 页面 | 模式（待定） | 主任务 | 关键数据 | 状态要求 |
|---|------|------|------|------|------|
| 1 | 任务清单 | ? | 查看与流转一级工作项 | 工作项、二级任务、同步状态 | 空/载/错 |
```

**规则**：页面粒度 = 一个路由。弹窗/抽屉**不算独立页面**，它们是所属页面的 `modal`/`drawer` 节点。

### Step 2｜判 `pattern`（六类之一，不可空白）

对照 `patterns.md`，把每页钉到 `list-page | detail-page | form-page | dashboard | config-page | result-page`。

- 判不出来 ⇒ 先回去问需求，别硬套。判不出来本身就是 `EVALUATOR.md` R2 红线（主任务不清）的前兆。
- 一页可能含两种模式的区块（如详情页里嵌一个列表），**取主导任务**定 pattern；区块按组件组合即可。

### Step 3｜映射骨架（`patterns.md` 对应节）

| pattern | 骨架（顶层 `tree` 顺序） |
|---|---|
| `list-page` | `page-header` → `filter-bar` → `card{ table }` |
| `detail-page` | `page-header` → `tabs` → `card{ … }` 组 |
| `form-page` | `page-header` → `form{ form-item* }` → 操作按钮 |
| `dashboard` | `page-header` → `card{ statistic* }` → `card{ table }` |
| `config-page` | `page-header` → `tabs{ form{ form-item* } }` |
| `result-page` | 结果区 → 操作按钮 |

**不得自由发明布局**。骨架对不上 PRD，说明 pattern 判错了，回 Step 2。

### Step 4｜枚举交互状态（**这一步最常被跳过，也最常被打回**）

PRD 里的每一条交互都要落到 DSL 或明确标注「超出编译器」。逐项过这张表：

| 状态类 | DSL 表达方式 | 备注 |
|---|---|---|
| 空数据 | 暂以 `table` + 空数据呈现，或标注待补 `empty` emitter | `empty` emitter 尚未实现，需标注 |
| 加载中 | 标注 `Skeleton` 待人工补 | 同上 |
| 失败/无权限 | 标注 `Result/Alert` 待人工补 | 同上 |
| 弹窗开合 | `button.props.openTarget: "#id"` + `modal.props.id` | 已实现，主链路可走通 |
| 弹窗关闭 | `button.props.closeTarget: "#id"`（页脚取消） | 已实现；遮罩点击/关闭按钮由产物 JS 兜底 |
| 抽屉下钻 | `button.props.openTarget` + `drawer.props.id` | 已实现，`placement: right` |
| 危险操作二次确认 | 用独立的 `modal` 节点承载，而非自动 Popconfirm | 标注：Popconfirm 组件待补 |
| 步骤/分步 | 标注待补 `steps` | 未实现 |
| 树形展开 | 标注待补 `tree` | **能力缺口 #1**，见 §5 |
| 图表 | 暂用 `table` + `statistic` 呈现 | **能力缺口 #2**，见 §5 |
| Toast 反馈 | 标注待补 | 未实现 |
| 动态筛选/搜索过滤 | 标注「需 JS 状态层」 | 编译期无逻辑引擎 |

**产出**：一张「PRD 交互 → DSL 落点 / 缺口标注」表。**缺口必须显式写进交付说明**，
不许默默丢掉 —— 这是 `EVALUATOR.md` R3（主链路断）的主要来源。

### Step 5｜产出 YAML → 校验 → 编译

```bash
# 以下命令均在 DS 目录下执行（完整工作仓里是 cecoder-design-system/，独立仓里是仓库根）

# ① 写文件（放 dsl/examples/<name>.yq.yaml）
#    文件名 = meta.name，产物即 dsl/output/<name>.html

# ② schema 校验（缺 jsonschema 会提示安装）
python3 scripts/yq-build.py --json dsl/examples/<name>.yq.yaml

# ③ 编译
python3 scripts/yq-build.py dsl/examples/<name>.yq.yaml --out dsl/output

# ④ 产物验证（DOM/CSS QA + Click Smoke + 截图）
python3 scripts/preview-audit.py dsl/output/<name>.html --out _review-cases/
```

---

## 2. schema 速查（字段名必须逐字照抄）

依据 `dsl/schema.json`（draft-07）。**`additionalProperties: false` 的层级多，写错键名会直接校验失败。**

```yaml
meta:                       # 必填
  name: <kebab-case>        # 必填，同时是产物文件名；^[a-z0-9][a-z0-9-]*$
  title: <页面标题>          # 必填，进 <title> 与 PageHeader 默认
  pattern: <六类之一>        # 选填但强烈建议填（决定骨架默认值）

layout:                     # 选填；省略则只渲染内容区
  top-nav:                  # 要么全有要么全无
    logo: <必填>
    subtitle: <选填>
    links: [<字符串>]
    user: <用户名>            # 取首字渲染圆形头像
  sidenav:
    menu:
      - group: <分组名>
        items:
          - { text: <项名>, selected: true }   # selected 选填，默认 false

tree:                       # 必填，minItems 1
  - c: <组件 slug>           # 必填
    props: { ... }           # 该组件的 props
    text: <节点文本>
    tree: [ <子节点…> ]       # 默认子节点
    slots:                   # 具名插槽
      <slotName>: [ <子节点…> | <字符串…> ]
    when: <条件标注>          # 编译期仅作标注，不产生逻辑
```

**`c` 的合法取值（编译期校验）**：必须是 `component-registry.json` 内的官方组件，
或是页面级组合件 `page-header` / `filter-bar` / `filter-item` / `top-nav` / `sidenav-menu`。

### 2.1 常用节点写法（照抄即可）

```yaml
# 按钮：variant 决定外观；icon 为内置线性图标名；openTarget/closeTarget 驱动弹层
- c: button
  props: { variant: primary, icon: plus, openTarget: "#modal-create" }
  text: 新建

# 表单：layout=vertical|horizontal|inline；form-item 的 required 出红星，help 出辅助说明
- c: form
  props: { layout: vertical }
  tree:
    - c: form-item
      props: { label: 资源名称, required: true, help: 选择资源归属的业务分组 }
      tree:
        - c: input
          props: { width: 320, placeholder: 请输入资源名称 }

# 单选/复选/开关
- c: radio
  props: { name: env, checked: true }
  text: 生产
- c: checkbox
  props: { text: 我已阅读并同意协议, checked: true }
- c: switch
  props: { checked: true, checkText: 开, unCheckText: 关 }

# 表格：columns 的 render 只允许 text|link|tag|rowActions（白名单）
- c: table
  props:
    selectable: true                     # 出首列 Checkbox（批量操作场景才开）
    columns:
      - { field: name, title: 名称 }                                    # 默认 text
      - { field: status, title: 状态, render: tag, tagMap: { 运行中: success, 已停止: danger } }
      - { field: op, title: 操作, render: rowActions,
          actions: [ { text: 编辑, openTarget: "#modal-edit" }, 详情, 删除 ] }
    data:
      - { name: 订单中心微服务, status: 运行中 }
    pagination: { total: 42, current: 1, last: 9 }

# 指标
- c: statistic
  props: { title: 预估费用, value: 3269, suffix: 元/月, compare: "+12%", direction: up,
           status: warning, groupSeparator: true }

# 标签：tone ∈ primary|success|warning|danger|info|normal（tagMap 的 value 同取值域）
- c: tag
  props: { tone: danger }
  text: 警告

# 选项卡：items 为 [{title}]；active 为下标；pane 插槽放面板内容
- c: tabs
  props: { variant: line, items: [{ title: 基础信息 }, { title: 高级配置 }], active: 0 }
  slots:
    pane:
      - c: form
        props: { layout: vertical }
        tree: []

# 弹窗 / 抽屉：id 是 openTarget 的锚点，必须唯一
- c: modal
  props: { id: demo-modal, title: 确认删除资源, width: 420 }
  tree: [ ... ]
  slots:
    footer:
      - c: button
        props: { variant: secondary, closeTarget: "#demo-modal" }
        text: 取消
```

### 2.2 常见校验失败与修法

| 报错 | 真因 | 修法 |
|---|---|---|
| `additionalProperties` 拒绝 | 键名拼错（如 `prop:` / `content:`）或在 `meta` 里塞了自定义键 | 逐字对照 §2；自定义信息写进 `title`/`subtitle`/注释 |
| `pattern` 不在 enum | 写了 `list` / `列表页` / `table` | 只允许 `list-page|detail-page|form-page|dashboard|config-page|result-page` |
| `c` 未知组件 | 用了 slug 名（`primary-button`）或中文名 | 用官方 slug；页面级件见 §2 白名单 |
| `name` 不合法 | 有大写 / 下划线 | kebab-case，`^[a-z0-9][a-z0-9-]*$` |
| `tree` 为空 | `tree: []` | 至少一个节点；确实无内容就删掉该键 |
| `render` 非法 | 写了 `button` / `icon` | 只允许 `text|link|tag|rowActions` |

---

## 3. 完整实例（最小可用 · 列表页）

```yaml
meta: { name: order-list, pattern: list-page, title: 订单列表 }

layout:
  top-nav: { logo: 源启, subtitle: 云服务平台, user: 张 }
  sidenav:
    menu:
      - group: 交易
        items:
          - { text: 订单列表, selected: true }
          - { text: 退款管理 }

tree:
  - c: page-header
    props: { title: 订单列表, subtitle: 管理全站订单与退款 }     # 主任务首屏可辨 ← 防 R2 红线
    slots:
      extra:
        - c: button
          props: { variant: primary, icon: plus }
          text: 新建订单

  - c: filter-bar
    slots:
      items:
        - c: filter-item
          props: { label: 订单号 }
          tree:
            - c: input
              props: { placeholder: 请输入订单号, value: "", prefixIcon: search, width: 220 }
        - c: filter-item
          props: { label: 状态 }
          tree:
            - c: select
              props: { width: 160, value: 已支付, options: [待支付, 已支付, 已退款] }
      actions:
        - c: button
          props: { variant: primary }
          text: 查询
        - c: button
          props: { variant: secondary }
          text: 重置

  - c: card
    props: { title: 订单列表, extra: 共 42 条 }
    tree:
      - c: table
        props:
          columns:
            - { field: no, title: 订单号 }
            - { field: status, title: 状态, render: tag,
                tagMap: { 已支付: success, 待支付: warning, 已退款: danger } }
            - { field: amount, title: 金额 }
            - { field: op, title: 操作, render: rowActions, actions: [详情, 退款] }
          data:
            - { no: "SO-2026-0001", status: 已支付, amount: "¥1,299.00" }
            - { no: "SO-2026-0002", status: 待支付, amount: "¥399.00" }
          pagination: { total: 42, current: 1, last: 9 }
```

配套的**交互状态表**（Step 4 产出，随 YAML 一起交付）：

| PRD 交互 | DSL 落点 | 状态 |
|---|---|---|
| 查询/重置 | `filter-bar.actions` 两个 button | ⚠ 静态（编译期无逻辑引擎） |
| 分页跳转 | `table.props.pagination` | ⚠ 渲染页码，跳转逻辑标注待补 |
| 详情 | `rowActions` → `详情` | ⚠ 无目标页，标注 |
| 退款二次确认 | 待补 `modal` 节点 + Popconfirm | ❌ 需补 |
| 空/载/错三态 | — | ❌ `empty/skeleton/result` emitter 未实现 |

---

## 4. 完成判据（Step 0 的验收）

- [ ] `meta.name` 为 kebab-case，与文件名一致
- [ ] `meta.pattern` ∈ 六类，且骨架与 `patterns.md` 对应节一致
- [ ] `c` 全部是官方 slug 或页面级件白名单
- [ ] **全文零样式字面值**（无颜色/间距/圆角/字号/阴影）
- [ ] `dsl/schema.json` 校验通过（`--json` 无 error）
- [ ] `yq-build.py` 编译成功，产物为自包含单文件
- [ ] Step 4 的交互状态表已产出，缺口**显式标注**（不许静默丢）
- [ ] 产物过 `preview-audit.py`，0 阻断
- [ ] 过 `EVALUATOR.md` 三红线（尤其 R2 主任务首屏可辨）

---

## 5. 当前能力边界（写 DSL 前先看这里，避免白写）

> 机器可读单一事实源：[`dsl/emitters.json`](../dsl/emitters.json)（从 `scripts/yq-build.py` 编译；再生成用 `python3 scripts/health-check.py --write-emitters`）。
> 下方「已实现」清单是人类快照，`health-check.py` 每次校验它与代码能力集一致——两者冲突时**以代码为准**。

**已实现（可编译）**：`page-header`、`filter-bar`、`filter-item`、`top-nav`、`sidenav-menu`、
`button`、`input`、`select`、`date-picker`、`card`、`table`、`tag`、`statistic`、
`form`、`form-item`、`radio`、`checkbox`、`switch`、`tabs`、`modal`、`drawer`。

**未实现（写了会报未知组件）**：

| 缺口 | 影响的 PRD 场景 | 替代方案 |
|---|---|---|
| `tree` | 树形表格、两级展开折叠 | **缺口 #1**。暂用两层 `table` 或标注 |
| `chart` | 折线/柱/饼图 | 暂用 `statistic` + `table` 呈现 |
| `empty` / `skeleton` / `result` | 空态 / 加载态 / 失败与无权限页 | 编译后**手工补**，或标注 |
| `steps` | 分步表单 | 暂用 `tabs` 表达 |
| `descriptions` | 详情页只读信息（**禁**用表单模拟） | 暂用 `table` 两列呈现，或标注 |
| `breadcrumb` | 详情页上级导航 | 暂用 `page-header.subtitle` 承载 |
| `dropdown` / `tooltip` / `popover` / `popconfirm` | 溢出操作、hover 说明、二次确认 | 二次确认改用独立 `modal` 节点 |
| Toast / 动态筛选 / 搜索过滤 | 运行时反馈与状态聚合 | 需 JS 状态层，编译期无法覆盖 |

> 边界会随 emitter 补齐而收缩。**每次补了 emitter，回来更新本节，并跑 `python3 scripts/health-check.py --write-emitters` 再生 `dsl/emitters.json`** —— 这是 `EVALUATOR.md §7` 标准维护循环的一部分。
