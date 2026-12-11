---
name: "CECoder 设计系统 (CECoder Design System)"
description: >-
  基于 源启 Design React 2.66 的完整 UI/UX 设计规范系统：71 个组件契约 + 设计 Token + 页面模式 + 无障碍规范。
  当用户要求生成 源启风格页面、按 源启规范实现组件、审查页面是否符合 源启规范、或咨询 源启组件用法时使用。
  也适用于中后台 / B2B / 企业级 SaaS 的列表页、详情页、表单页、看板、配置页、结果页的原型生成与规范审查。
  触发词：源启、源启设计规范、按 源启生成页面、cecoder 组件、中后台页面、B2B 后台、管控台
---

# CECoder 设计系统 (CECoder Design System)

> 源启 React 版本：2.66.16
> **路径约定（必读）**：本文件所有路径均相对 **DS 目录**（`SKILL.md` 所在目录）。
> 完整工作仓里 DS 目录是 `cecoder-design-system/`；独立仓（本目录即仓库根）里就是仓库根，此时**没有** `cecoder-design-system/` 这一层。
> 其他文档中出现的 `cecoder/` 前缀是历史命名残留，与 DS 目录**指向同一位置**，仓库中**不存在** `cecoder/` 子目录。
> 硬规则：本规范是唯一权威。生成任何 UI 时，先查契约与 Token，禁止凭记忆臆造 源启不存在的变体/状态/class。
> 机器路由：本文的决策树有一份等价的机器可读版本 [`router.json`](./router.json)，供 agent 确定性执行；两者如有出入以本文件为准并回报漂移。

---

## 🚨 硬规则（最高优先级，不可覆盖）

1. **组件以契约为准**：任何组件先读 `components/{slug}.json`（或 `component-registry.json` 查 slug），获取变体/状态/交互/anatomy 后再实现
2. **Token 禁硬编码**：颜色一律 `var(--color-*)` / `var(--{palette}-{level})`；间距/圆角/阴影/动效用 Token（见 `tokens.md`）
3. **禁止替换类库**：不引入外部 CSS 框架、不用 Lucide/Heroicons/FontAwesome、不用 CDN 框架、不自造 SVG 路径
4. **弹层三要素**：Modal/Drawer/Select/Dropdown 等弹层必须实现 focus trap + Esc 关闭 + 遮罩点击关闭（见 `a11y.md` §4）
5. **页面模式**：页面结构按 `patterns.md` 六大模式（骨架/列表/详情/表单/看板/配置）组合，不自由发明布局
6. **只复制标记区**：从 `preview/component-{slug}.html` 复制组件代码时，**只复制 `<!-- @copyable-start -->` 与 `<!-- @copyable-end -->` 之间的内容**（含区尾交互 `<script>`）；标记外的 pv-sidebar 导航壳、pv-header、pv-back 返回链接属于预览页 chrome，禁止带入业务页面
7. **先查再写（AI 消费层硬门禁）**：实现任何 UI 元素前，必须先跑 `python3 scripts/asset-lookup.py "<元素中文措辞>"`（组件）与 `python3 scripts/asset-lookup.py --token "<语义措辞>"` / `--hex "<设计稿色值>"`（Token）；命中即按返回的 contract/template/tokensConsumed 引用，**未命中不得凭记忆自造**——按 `docs/ai-consumption-guide.md` §4 先向生成源补录识别词条/语义，再实现
8. **选组件前查语义层（该不该用）**：`python3 scripts/asset-lookup.py --semantics <slug|中文措辞>` 返回 purpose / 什么时候用 / **什么时候别用及改用什么** / 状态 / 硬规则 / 常和谁搭配 / **决策优先级** / **典型错误**。命中 `do_not_use_when` 条件时必须改选 `instead` 指向的组件；命中 `anti_patterns` 的写法一律禁止。规范见 `schema-semantics.md`
9. **写尺寸前查几何层（像素级还原的唯一依据）**：`python3 scripts/asset-lookup.py --geometry <slug>` 返回该组件**每条 CSS 规则的精确几何**（height/padding/gap/border-radius/font-size 的 raw 写法 **与解析后的字面像素**）。**禁止凭感觉写高度或内边距**——契约 `sizes[]` 是散文（"32px 高度"），真实实现还在 CSS 里叠加了 padding/gap/border，两者不同源时 `audit-geometry-parity.py` 会报 `geometry_contract_mismatch`（P1）。几何数据是生成物（`geometry/`），改 CSS 后跑 `python3 scripts/gen-geometry.py --write` 重建
10. **不确定即上报（禁止猜）**：命中 `escalation.md` 的 E1–E5 五种情形（多选一规范未定优 / 规范内部冲突 / 语义层明令禁止但原型要求如此 / 关键信息缺失 / 规范未覆盖的新形态）时，**必须先停下来按 `escalation.md §4` 固定格式上报并给建议**，得到答复后才继续实现该部分；不冲突的部分照常完成。**禁止**用「假设…」「通常…」「按惯例…」填补规范空白后直接交付——那是免责声明，不是上报

---

## 📂 读取顺序（按需取用）

| 需求 | 读取 |
|------|------|
| **元素→资产确定性映射（机器索引，生成前必查）** | `element-index.json`（人读用 `python3 scripts/asset-lookup.py "<元素措辞>"`） |
| **Token 语义台账（usage/when/never/aliases/consumers）** | `token-semantics.json`（查法 `asset-lookup.py --token/--hex`；投影进 `design-tokens.json`） |
| **AI 消费层总说明（发现→引用→核验三步法）** | `docs/ai-consumption-guide.md` |
| **组件语义层（该不该用/别用什么/搭配/优先级/反例）** | `semantics/{slug}.json`（查法 `asset-lookup.py --semantics`；规范 `schema-semantics.md`） |
| **组件几何层（精确像素：高度/内边距/间距/圆角/字号）** | `geometry/{slug}.json`（查法 `asset-lookup.py --geometry`；生成物，源是 `components.css` + `preview/*.html` 内联） |
| **规范没覆盖到怎么办（必须上报而非猜）** | `escalation.md`（E1–E5 五种情形 + 固定上报格式 §4） |
| **单组件使用说明卡（按需渲染，正源仍是契约）** | `python3 scripts/asset-lookup.py --doc <slug>`；全量派生副本 `docs/component-usage.md`（守卫 O 项） |
| 判定任务走哪条工作流（机器可读） | `router.json` |
| 查组件清单/分类/映射 | `component-registry.json` |
| 单个组件全部规范 | `components/{slug}.json` |
| 编写新组件契约 | `schema-contract.md` |
| Token **语义与使用规则** | `tokens.md` |
| **颜色变量全量画廊（260 个颜色 token 逐个标变量名，运行时解析 var()）** | `tokens-visual.html` §颜色变量全量画廊（清单再生：`scripts/gen-tokens-visual-colors.py`，守卫 N 项） |
| Token **值（唯一真源）** | `colors_and_type.css`（`:root` 亮色 + 暗色作用域；文档与模板里的值都是它的副本） |
| 设计规范（**人/AI 共享的规范文档 · 手写**） | `DESIGN.md`（遵循 DESIGN.md format · version: alpha · 主体对象源启/CECoder） |
| Token 投影 / 跨层校验报告（**生成物，非规则来源**） | `design-tokens-projection.md` + `design-tokens.json`（再生：`scripts/gen-design-projection.py`） |
| 副本一致性守卫 | `python3 scripts/token-parity.py`（`--write` 单向修复：真源 → 副本，绝不反向） |
| **执行层单一入口（harness）** | `python3 scripts/harness.py`（parity→contracts→xref→lint→audit→health，一个退出码；`--only=` 选段，`--with-audit` 含浏览器 QA） |
| 条文机判 lint（组合禁止/间距/对比度/焦点环） | `python3 scripts/rule-lint.py <page.html>`（只读；条文出处见其模块头注释） |
| CI 门禁（push/MR 即跑，守卫自检 + 五段） | `.gitlab-ci.yml`；存量违例白名单 `scripts/harness-baseline.json`（BASE 放行，增量拦截） |
| 视觉 golden 回归（需 Chrome，本地跑） | `python3 scripts/visual-regression.py`（基线 `visual-baseline/`；页面评审后 `--baseline` 更新）。三态：PASS ／ DRIFT=P1 ／ **INCONCLUSIVE=阻断**（本轮没测准：截图未产出新图、测量基准变了、画面本身在动），不得读成通过；`--no-flake-check` 关掉 DRIFT 时的复摄自抖探测 |
| 提交钩子启用（新克隆需执行一次） | `git config core.hooksPath scripts/hooks`（本文件所有路径均以 DS 目录为基准：完整工作仓里 DS 位于 `cecoder-design-system/`，独立仓里 DS 就是仓库根） |
| 页面结构模式 | `patterns.md` |
| DSL 能力边界（哪些组件能编译） | `dsl/emitters.json`（机器可读，判据唯一来源） |
| PRD→DSL 转换引导 | `docs/prd-to-dsl.md` |
| 无障碍要求 | `a11y.md` |
| 评估器（六维度走查/放行判断） | `EVALUATOR.md` |
| Preview 模板规范（JS + 动效 + 复制边界） | `preview-format.md` |
| 可复制代码模板（71 个） | `preview/component-{slug}.html` |
| 现有页面样板（6 类） | `templates/{type}/index.html` |
| 仓库自洽健康检查 | `python3 scripts/health-check.py` |
| props 自动同步工具 | `scripts/sync-props.py` |
| 设计师 AI 协作手册 | `docs/ai-for-designers.md` |
| 前端 AI 协作手册 | `docs/ai-for-developers.md` |
| 两套设计语境（Vibe ↔ CECoder）用哪套 | `docs/DESIGN-CONTEXT-ROUTING.md` |
| Vibe 方法论落地到本设计系统的用法 | `docs/使用指南-Vibe落地cecoder.md` |
| PRD→HTML 管线作战地图（现状/缺口/分步/验收） | `docs/执行方案-PRD到HTML.md` |
| 全链路验证样例（PRD→DSL→编译→QA→放行） | `docs/全链路验证-任务清单.md` |

---

## 🔗 外部参考：semi-design-guide（可选，缺失时跳过本节）

> ⚠️ **Semi 是对照源，不是替代品**。cecoder 优先；只有 cecoder 契约未覆盖或需对照字节系设计语言时，才查 Semi。
> ⚠️ 本节的 `~/.workbuddy/skills/semi-design-guide/` 与 `semi-mcp` 是本机可选环境依赖，**不随本仓库分发**；目录不存在或 MCP 未配置时，直接跳过本节，不影响任何工作流。

| 场景 | 调用 |
|------|------|
| cecoder 契约完整、问题已明确 | ❌ 不查 Semi |
| 复杂组件（Table/Form/Tree/Cascader）实现模式参考 | ✅ `get_file_code` / `get_function_code` |
| 主题定制 / Design Token 最佳实践 | ✅ `get_semi_document componentName="customize-theme"` |
| React 19 兼容性参考 | ✅ `get_semi_document componentName="react19"` |
| 用户明确要"对照半选"或"字节系设计语言" | ✅ `get_semi_document` |

**最终产出物仍用 cecoder class 与 Token**，不引入 Semi API。参考 Semi 学到的模式若 cecoder 缺，应补到 `components/{slug}.json` 的 `interaction` 或 `usage` 字段。

---

## 🧭 工作流（决策门在最前）

### 元素解析门：PRD 措辞 → slug 集合（第 0 步，先于路线选择）

生成页面前，先把 PRD/原型上的每个可视元素交给索引解析，得到本页面将用到的 slug 集合（决策门的输入）：

```bash
python3 scripts/asset-lookup.py "状态标签"        # → tag/badge 候选 + 变体 + 模板路径 + tokensConsumed + 消歧
python3 scripts/asset-lookup.py --geometry button   # → 精确像素几何（高度/内边距/间距/圆角/字号 + 解析值）
python3 scripts/asset-lookup.py --page 列表页     # → 模式骨架与涉及资产
python3 scripts/asset-lookup.py --token "hover底色" # → --color-fill-1 及其 when/never
python3 scripts/asset-lookup.py --hex "#3770F7"   # 设计稿取色 → 语义 token（按角色排序，勿选色板阶）
```

- 命中 → 记录 slug/variant/token 引用，进下面的 DSL/手动决策门；
- 未命中（exit 3）→ **禁止臆造**：按 `docs/ai-consumption-guide.md` §4 向 `scripts/gen-recognition.py` / `scripts/gen-token-semantics.py` 补词条再生成，然后重查。
- 索引与台账是生成物：`element-index.json`（71 组件 + 5 页面级节点 + 9 模式）、`token-semantics.json`（342 token）。

### 决策门：选 DSL 还是手动路线（先判后写，避免白写）

生成可交付页面前，**先**读 `dsl/emitters.json`，把页面将用到的组件 slug 集合与 `coveredOfficialSlugs`（当前 16 个：button/card/checkbox/date-picker/drawer/form/input/modal/page-header/radio/select/statistic/switch/table/tag/tabs）+ `pageLevelNodes`（page-header/filter-bar/filter-item/top-nav/sidenav-menu）比对：

- **全部命中** → 走工作流 0（DSL 编译，产物最稳定）
- **任一未命中**（其余 55 个官方组件暂无 emitter，含 menu/tree/upload/tooltip/popover/pagination 等）→ **直接走工作流 1（手动拼装）**，不要先写 YAML 再碰壁
- 判据只认 `dsl/emitters.json`，不要凭记忆或本文历史版本猜能力边界；emitter 补齐后该文件与 `docs/prd-to-dsl.md` §5 需同步更新（`health-check.py` 会校验两者一致性）

### 0. PRD → DSL → 编译（页面组件全部在 emitters 白名单内时的首选）
> 本路线由编译器保证"组件装配 + Token + 自包含"，产出最稳定，压制 AI 味。
> 转换规则见 `docs/prd-to-dsl.md`；schema 见 `dsl/schema.json`；金标见 `dsl/examples/resource-list.yq.yaml`。

1. 过元素解析门与决策门（见上），全部命中才继续本路线
2. 按 `docs/prd-to-dsl.md` 五步：拆页面清单 → 判 pattern → 映射骨架 → 列交互状态 → 产出 YAML（每步的元素→slug、语义→Token 均取自 asset-lookup，不凭记忆）
3. 校验：`python3 scripts/yq-build.py --json <page.yq.yaml>`（失败据结构化错误回流重试）
4. 编译：产出 `dsl/output/<name>.html` 自包含文件
5. 交付前跑六维度评估（见工作流 3）

### 1. 生成 源启页面（PRD → HTML 直接拼）
> 决策门未命中 DSL 白名单时的正式路线（不是"兜底"，是覆盖 55 个组件的主路线）。

1. 精读 PRD，提取页面清单与所有交互状态（空/错/载/权限/弹窗/展开收起）；**逐元素跑 `asset-lookup.py` 得到 slug + variant + Token 引用清单**（未命中先补词条）
2. 按 `patterns.md` 匹配页面类型 → 骨架（Layout+Menu）（`asset-lookup.py --page <类型>` 直接给出骨架与涉及资产）
3. 逐区块实现：读 `components/{slug}.json` 确认变体（含 `recognition`/`usage`/`doNotInvent`）→ 从 `preview/component-{slug}.html` 复制 **`@copyable` 标记区内**的模板（71 个模板覆盖全部组件；无则按契约 anatomy 构建，class 用 `cecoder-*` 体系）；交互组件**必须连带复制标记区内尾部的 `<script>`**
4. 交互组件按 `preview-format.md §5.2` 加零依赖原生 JS；动效按 `§5.4`（禁止 display 硬切换）
5. 状态完备：每个交互状态都有对应实现
6. 自查：`a11y.md` §7 检测清单 + 组合禁止项（`patterns.md` §9）

### 2. 组件咨询
- 快捷入口：`python3 scripts/asset-lookup.py --contract {slug}`（一次返回 recognition/变体/状态/Token/模板与 usage+doNotInvent 要点）
- 读 `components/{slug}.json`，返回：适用变体、状态、交互（键盘/动效）、Token 引用

### 3. 规范审查（事实层 + 放行判断）
- **先跑浏览器事实层 QA**：`python3 scripts/preview-audit.py <page.html> --out _audit` —— 产出 DOM/CSS QA + 联动烟测 + 1440 桌面截图，自动标出阻断项与 P1。此为证据链事实层（`EVALUATOR.md §5`），不可省。
- **有 PM 原型截图时必须做像素比对**，三步固定顺序：
  1. **按原型尺寸截图**：`node scripts/shot-page.mjs <page.html> --out _audit/act.png --match-mockup <原型.png>`
     —— `preview-audit.py` 的截图固定 1440×1000 只够页面 QA，**不能当比对基准**。本脚本走 CDP
     `captureBeyondViewport`：**视口仍是 1440×1000**（`100vh` / `position: fixed` 按设计意图排版），
     只把渲染结果扩到目标高度。⚠ 直接 `chrome --screenshot --window-size=1440,2400` 是错的——
     本仓库 38/40 个模板用 `100vh`，那样会把整页布局拉散，差异全是假的。脚本内置视口自证（innerH≠请求即退出 3）
  2. **比对**：`python3 scripts/compare-to-mockup.py <原型.png> _audit/act.png --out _audit/diff.png`
  3. **读结论**：`pass` 放行 / `drift` 按热区坐标定位模块 / `inconclusive` **是阻断，不得读成通过**
  - 原型与产物**都必须是 DPR 1**。PM 从 2x 屏导出时用 `--mock-dpr 2` 显式声明（脚本只归一采样密度，不替你对齐不同布局）；未声明则报 `inconclusive/size_mismatch` 并提示疑似倍率
  - 原型是**整页长图**（如 1440×2400）、产物只有首屏时，脚本按顶部对齐**只比首屏并显式返回 `coverage`**（裁剪 ≠ 缩放，布局错位照样暴露）；结论只覆盖原型前 N%，剩余部分须滚动截图二次比对。要强制全等用 `--strict-size`
  - 输出显著像素占比、差异包围盒、40×40 热区坐标——用于回答「还原得对不对」，与 `visual-regression.py`（回答「有没有变」）是两个不同问题，都要做
- 再读目标 HTML → 对照注册表 + 契约 + tokens.md → 输出违规清单（缺 Token/臆造 class/对比度不足/缺焦点管理等），分级 P0/P1/P2
- **放行判断**：参照 `EVALUATOR.md` 跑六维度评估——
  1. 判定页面类型（对照 `patterns.md`）
  2. 六维度评分（产品意图/业务可信/信息架构/交互就绪/系统工艺/视觉品牌，引用 contract/tokens/a11y 依据）
  3. 检查三红线（`EVALUATOR.md §3`：`generic_template_output` / `unclear_primary_task` / `broken_key_task_path`），任一命中直接退回
  4. 输出放行结论（通过/退回）+ 优化指令（证据在哪/先改什么/影响维度）
- 评审只看交付物，不看生成器意图；页面有占位按钮就按占位处理

---

## 🎨 Token 速查（详见 tokens.md；逐条 usage/when/never 与中文名以 `token-semantics.json` 为准，用 `asset-lookup.py --token` 查）

| 类别 | 示例 | 说明 |
|------|------|------|
| 主色 | `--color-primary-6` = #3770F7 | 弧蓝，主操作色 |
| 功能色 | `--color-success/warning/danger-6` | 绿 #3BB346 / 橙 #FF7D00 / 红 #F53F3F |
| 文字 | `--color-text-1..4` | 标题→禁用四级 |
| 背景 | `--color-bg-1..5` | 页面→浮层五级 |
| 边框 | `--color-border-1..4` | 分割→强调 |
| 填充 | `--color-fill-1..4` | hover/选中底色 |
| 圆角 | `--border-radius-small/medium/large` | 2/4/8px |
| 阴影 | `--shadow1/2/3-down` | 轻/中/重浮起 |
| 间距 | `--spacing-1..22` | 2px 步进 |
| 字号 | `--font-size-title/body/caption` | 正文基准 14px |
| 动效 | `--transition-duration-1..5` + timing | 0.1-0.5s，默认 standard 曲线 |

---

## 🧪 交付前质量门禁

- [ ] **系统自洽**：`python3 scripts/health-check.py` 全绿（数量口径/路径存在性/emitters 一致性/复制标记覆盖率/AI 语义台账 K 项/识别索引 L 项）
- [ ] **AI 消费层覆盖**：本次新增/引用的每个 token 在 `token-semantics.json` 有语义、每个组件契约有 `recognition`（K/L 门禁自动校验，缺口即红灯）
- [ ] 组件 slug 存在于 `component-registry.json`（71 个）
- [ ] 无外部 CSS 框架/Lucide/CDN 框架
- [ ] 颜色全部走 Token，无硬编码 hex（SVG fill 除外）
- [ ] 复制自模板的内容不含 `pv-sidebar`/`pv-header`/`pv-back` 预览壳
- [ ] 弹层组件有 focus trap + Esc + 遮罩关闭
- [ ] 每个 PRD 页面与交互状态都有实现
- [ ] 键盘可达（Tab 流转）+ 焦点可见
- [ ] **六维度评估通过**（见 `EVALUATOR.md`）：页面类型判定 + 六维度评分达标 + 无阻断问题
- [ ] **主任务首屏可辨**（非 `generic_template_output`）
