<!-- CECoder / 源启 设计系统 · PRD → 组件还原 SOP
     遵循 DESIGN.md 格式规范（version: alpha）的工程侧配套作业手册
     目的：把「让 AI 通过设计系统还原 PRD」从"凭记忆手搓"变成"查注册表→消歧定选型→实例化 canonical 模板→闸门校验"的确定性流程
     本文件是团队与 AI Agent 共用的执行契约；结构沿用 SKILL.md 既有工作流（步骤 0/1），此处面向 PRD 还原场景细化 -->

# PRD → 组件还原 SOP（CECoder / 源启）

## 0. 这份文档解决什么

**问题**：把一份 PRD / 原型转成符合设计系统的页面时，产出常犯三类错：
1. **该用组件的地方没用**——用 `<div>` 手搓出一个"看起来像表格/弹窗"的东西；
2. **用错组件类型**——该用 `list` 却用了 `table`，该用 `popconfirm` 却开了 `modal`；
3. **组件用得不完整**——漏掉 `empty` / `skeleton` / 交互态，或自造了真源里不存在的变体/类名。

**根因**：跳过了"生成前必查注册表"这一步，让模型凭记忆决定选型和 DOM。

**对策**：本 SOP 把业界做得好的做法（v0/shadcn 组件注册表、ui-design-brain 的"识别-消歧-何时用-反模式"、系统化组件库的三层约束校验、Image Spec 的逐屏闭环）落到 **CECoder 仓库里已存在的地基**上，变成一条可执行、可校验的链路。

- **适用对象**：用 AI（QoderWork / Cursor / v0 等）把 PRD 还原成页面的设计师、前端、AI Agent。
- **前置**：仓库根目录含 `element-index.json`、`components/*.json`、`preview/component-*.html`、`dsl/emitters.json`、`token-semantics.json`、`scripts/asset-lookup.py`。
- **不适用**：纯创意/风格探索阶段（那属于意向图，非可交付组件，见 §9 边界）。

---

## 1. 一句话铁律

> **写任何 UI 标记之前，必须先 `asset-lookup`；命中就用返回的 contract + @copyable 模板 + tokensConsumed + 消歧规则；未命中就停下补录，绝不凭记忆瞎指。**

这条铁律等价于业界的 "Reuse existing component library / Do not invent"。CECoder 的 `asset-lookup.py` 退出码就是为此设计：**`0` 命中 / `3` 未命中（只给最接近候选与补录指引，绝不瞎指）**。

---

## 2. 资产地图（谁负责哪一步）

| 文件 | 角色 | 对应业界机制 |
|---|---|---|
| `element-index.json` | 71 组件 + 5 页面节点的**可查询注册表**：每个 `element` 含 `recognition{keywords,visual,disambiguate}`、`variants`、`tokensConsumed`、`contract`、`template`、`dslEmitter` | v0/shadcn `registry.json` |
| `components/{slug}.json` | 单组件**契约**：`variants/sizes/states/anatomy/interaction/a11y/usage/doNotInvent/tokensConsumed/propsIndex/recognition` | 契约即约束 |
| `preview/component-{slug}.html` | **canonical DOM**，`@copyable-start … @copyable-end` 区是可直接复制的真结构 | 组件真源码 |
| `dsl/emitters.json` | 确定性代码生成器清单（**仅 16 个组件有**）；决定"能自动 emit"还是"要手动拼装" | 代码生成器 |
| `token-semantics.json` | 342 token 的 `usage/when/never`，动态语义台账 | token 约束层 |
| `scripts/asset-lookup.py` | **唯一发现入口**：元素措辞 / token / 页面 / hex → 返回该引用的组件与约束 | "生成前必查"闸门 |
| `scripts/token-parity.py` `rule-lint.py` `health-check.py` | **校验闸门**：值/语义漂移、规则违规、全仓健康 | 三层约束校验（31%→89%） |

---

## 3. 六步工作流

### Step 0 · 需求结构化（禁用自由文本）
把 PRD 拆成一张「元素清单」，每行 = 一句**业务措辞**（不是技术实现名）。措辞尽量命中 `element-index.json` 的 `keywords`。
> 例：PRD 写"用户能分页浏览所有构建记录，可按状态筛选" → 元素措辞记为 `数据列表 + 状态筛选 + 分页`。

### Step 1 · 必查注册表
```bash
python3 scripts/asset-lookup.py "数据列表"        # 元素 → 组件候选（含消歧/模板/Token）
python3 scripts/asset-lookup.py --page 列表页      # 页面类型 → 骨架 + 组件清单
python3 scripts/asset-lookup.py --token "hover底色" # 语义/hex → Token（when/never）
python3 scripts/asset-lookup.py --hex "#3770F7"    # 硬编码色反查应引用的语义 Token
```
命中会返回：`是什么 / 识别特征 / 消歧 / 变体 / 契约 / 可复制模板 / 常用 Token`。**逐条落进 §8 映射表**。

### Step 2 · 用"消歧"定唯一组件（专治用错类型）
每个候选的 `disambiguate` 字段就是判定规则。**必须据此在候选里选唯一一个正确组件**，而不是"看着像"。见 §4 消歧速查。

### Step 3 · 按 canonical 实例化（只复制，不发明）
1. 读 `template` 指向的 `preview/component-{slug}.html`，**只取 `@copyable-start … @copyable-end` 区**作为 DOM 骨架。
2. 补齐 `contract` 里 `anatomy` 声明的全部部件（如 button = root + prefix-icon + content + suffix-icon + loading-icon）。
3. 用 `variants/sizes/states` 的**枚举值**设置属性，禁止枚举外的值。
4. 样式只引用 `tokensConsumed` 与 `--cecoder-*` / `var(--*)`，**业务 CSS 不写任何硬编码 hex / 裸尺寸**。
5. 每个实例带 `data-component / data-variant / data-size / data-state` 契约属性。

> ⚠️ **emitter 缺口**：71 个组件里仅 **16 个有 `dslEmitter:true`**，**55 个（含 list / steps / descriptions / empty / skeleton / pagination / tree / timeline / progress / result / popover …）标"无 DSL emitter，走手动拼装"**。对这 55 个，Step 3 的 @copyable 实例化是唯一正确路径，**最容易出错也最该逐条核对**。

### Step 4 · 未命中即停（Do not invent）
`asset-lookup` 退出码 `3`：按输出里的补录指引，先往 `element-index.json` 补 `recognition`（keywords/visual/disambiguate），或确认该需求应归到哪个已有组件——**不得绕过、不得手搓近似物**。

### Step 5 · 闸门校验
```bash
python3 scripts/asset-lookup.py --stats   # 覆盖率自检（当前：组件 71/71、token 342/342、缺口 0）
python3 scripts/token-parity.py            # 值/语义漂移 = 0
python3 scripts/rule-lint.py                # 规则违规（硬编码、幻影 token 等）
python3 scripts/health-check.py             # 全仓 15/15
```
任一红灯 → 回到 Step 1 修正，不得带红发布。

### Step 6 · 逐屏视觉闭环（一次一屏一状态）
参照 Image Spec：**一次只还原一个屏 / 一个状态**（默认态 → 空态 → 加载态 → 错误态分别做），生成后**截图 → 标注差异 → 再改**，不接受"一把梭生成整页"。

---

## 4. 消歧速查（组件类型选错的纠正表）

> 摘自各 `element-index.json` 的 `disambiguate`，是 Step 2 的判定依据。

| 需求像… | 正确组件 | 判定（消歧原文） |
|---|---|---|
| 一堆条目 | `table` / `list` / `card` 组合 | 有列头 + 可排序/筛选/分页 → **table**；同构条目无列头 → **list**；卡片化条目流 → **card** 组合 |
| 键值对详情 | `descriptions` | "键值详情用 descriptions" |
| 浮层打断 | `modal` / `drawer` / `popconfirm` | 必须打断的确认/短表单 → **modal**；长表单/详情/筛选面板 → **drawer**；按钮旁就地小确认 → **popconfirm** |
| 轻反馈 | `message` / `notification` | 居中瞬时反馈 → **message**；角落可携带操作的通知 → **notification** |
| 进度 | `steps` / `progress` / `timeline` | 分步流程(wait/process/finish/error) → **steps**；百分比 → **progress**；时间线记录 → **timeline** |
| 占位 | `skeleton` / `spin` / `empty` / `result` | 可预测布局加载中 → **skeleton**（不要用 spinner 套大布局）；瞬时小加载 → **spin**；无数据 → **empty**；整页结果/错误 → **result** |
| 选择输入 | `select` / `cascader` / `tree-select` / `auto-complete` | 单层 → **select**；层级 → **cascader/tree-select**；可输入联想 → **auto-complete** |

---

## 5. 实例化的三条硬约束（来自契约 + 案例三层约束）

1. **语义层**：`variant/size/state` 只能取 `contract` 枚举值。写枚举外的值（如 `variant="main"`、`state="onhover"`）判违规。
2. **视觉层**：所有尺寸/间距/圆角/阴影走 `var(--*)`。出现 `margin:5px`、`border-radius:7px`、硬编码 `#3770F7` 一律标准化为对应 token。
3. **行为层（a11y）**：按 `contract.a11y` 注入语义标签 / `role` / `aria-*` / 键盘与焦点；对照 DESIGN.md §Do's 的 WCAG AA 对比度。

**`doNotInvent` 是契约的一部分，必须遵守。** 例：`button.doNotInvent` = "不虚构圆角/胶囊等额外 shape 变体（源启仅 square/circle）；不新增第五档之外的颜色变体；不为 text 变体杜撰 hover 下划线。"

---

## 6. 反模式黑名单（生成即禁止）

综合 ui-design-brain 的 10 条 + CECoder 现状：
- ❌ 手搓"像组件的 div"而不调用真组件（**本 SOP 首要目标**）
- ❌ 该用 `list` 当 `table`、该用 `popconfirm` 开 `modal`（选错类型）
- ❌ 漏 `empty` / `skeleton` / 错误态，只给理想态
- ❌ 可预测布局用 Spinner 占位（应改 Skeleton）
- ❌ 弹窗套弹窗（复杂流程改页面 / drawer）
- ❌ 每屏多个 `primary`（主操作每屏仅一个，其余 secondary→outline→text 降级）
- ❌ 自造真源不存在的变体/类名/`--cecoder-*`
- ❌ 业务 CSS 写死 hex 或裸尺寸（绕过 SSOT）
- ❌ 只有 placeholder 无可见标签的表单 / 无解释的禁用按钮
- ❌ 一把梭生成整页多屏多状态（应逐屏闭环）

---

## 7. 迷你示范（一段 PRD 走完全流程）

**PRD 原句**：右侧展示某任务的历史执行记录，按时间排列，每条含状态；点开可就地确认重跑。

1. **结构化措辞**：`时间线记录` / `状态` / `就地确认`。
2. **必查**：`asset-lookup "时间线记录"` → 命中 `timeline`（消歧：分步流程用 steps，百分比用 progress）。
3. **消歧定选型**：条目按时间展示 → **timeline**（非 steps）；"就地确认重跑"→ **popconfirm**（非 modal）。
4. **实例化**：取 `preview/component-timeline.html` 的 @copyable 区（timeline 属 55 个"手动拼装"组件，**逐部件核对 `anatomy` + tokensConsumed**）；重跑按钮套 `popconfirm`。
5. **闸门**：`--stats` / `token-parity` / `rule-lint` 全绿。
6. **闭环**：先还原"有记录默认态"，再做"无记录 empty 态"，截图比对。

---

## 8. 交付物：PRD → 组件映射表（团队逐行填写）

还原页面前，先产出并评审这张表；每行都要有 asset-lookup 出处：

| # | PRD 业务措辞 | 命中组件(slug) | 消歧结论 | variant/size/state | 引用 Token(tokensConsumed) | @copyable 模板 | dslEmitter | 校验 |
|---|---|---|---|---|---|---|---|---|
| 1 | 数据列表+分页 | table | 有列头可排序→table | borderless / md / default | --color-bg-2,--color-border-2,… | preview/component-table.html | ✅ | pass |
| 2 | 就地确认重跑 | popconfirm | 按钮旁小确认→popconfirm | default / sm / open | … | preview/component-popconfirm.html | ❌手动 | — |
| … | | | | | | | | |

> 规则：`消歧结论` 与 `校验=pass` 不得留空；`dslEmitter=❌` 的行必须在 PR 里附 @copyable 实例化截图。

---

## 9. 边界与例外

- **意向图 ≠ 可交付组件**：风格探索/发散阶段可用通用模型出概念稿，但**不进入本 SOP 的组件实例化与闸门校验**，避免把"氛围稿"当"生产组件"。
- **注册表缺口先补再建**：若某 PRD 元素在 `element-index.json` 无合适条目（exit 3），**优先补录 recognition 或归并到既有组件**，而不是在页面里造私有组件；确需新组件走设计系统新增流程（`agent_create_component` 等），纳入 71→N 台账。
- **多 AI 工具一致**：v0/Cursor 等外部工具接入时，用 `--contract`/注册表 JSON 作为上下文喂给模型，保持与 `asset-lookup` 同源，禁止各工具各猜一套。

---

## 10. 与现有文档的关系

- 上位规范：`DESIGN.md`（格式与 8 章节）、`CECoder-DESIGN.md`（组件与布局规范）、`patterns.md`（页面模式，`--page` 的骨架来源）、`a11y.md`（行为层约束）。
- 同层执行：`SKILL.md`（既有工作流步骤 0/1，本 SOP 面向 PRD 还原细化并复用其 `dsl/emitters.json` 决策门）。
- 校验：`token-parity.py` / `rule-lint.py` / `health-check.py` / `asset-lookup.py --stats`。

---

### 版本
- v1.0 · 2026-11-17 · 初版，综合 v0/shadcn 注册表、ui-design-brain 组件知识层、系统化组件库三层约束、Image Spec 逐屏闭环四类业界做法，落到 CECoder 现有 `asset-lookup` + `element-index` + `@copyable` 地基。
