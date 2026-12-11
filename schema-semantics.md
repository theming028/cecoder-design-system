# 组件语义层规范（AI Semantics Spec）

> 定位：回答 AI 的**第四个问题**——「这个组件**什么场合该用、什么场合不该用、不该用时改用什么**」。
>
> 三层已有资产解决：值（`colors_and_type.css`）→ 语义（`token-semantics.json`）→ 发现（`element-index.json` 的 `recognition`）。
> 三者都只回答「这是哪个组件」。AI 仍会犯的错是：**认对了组件，用错了场合**——r223 生成页 20 个自绘 button、0 个挂 DS 类名，是反例的实证。
> 本层补的就是**负空间**：反例、替代方案、搭配关系、冲突优先级。
>
> 入口：`scripts/gen-semantics.py`（校验 + 派生索引）；查询：`asset-lookup.py --semantics <slug>`。

---

## 1. 为什么需要独立一层（不是塞进契约）

| 理由 | 说明 |
|---|---|
| 契约管「长什么样 / 怎么配」，语义层管「该不该用」 | 契约是视觉与 API 契约；混入决策知识会让 `variants[].whenToUse` 与 `use_when` 两处互相漂移 |
| 契约有 ≤8KB 硬限 | 完整语义块约 60 行，塞进契约会普遍超限 |
| 语义层要被**机判**，契约要被人读 | 分离后可对语义层施加更严的结构校验（见 §5） |
| 反例需要**可枚举、可 lint** | 结构化的 `anti_patterns` 才能编译成 `rule-lint` 规则 |

---

## 2. 字段固定表（11 个必填 + 1 个可选）

AI 靠**字段名**判断语义，不靠散文。字段名、顺序、类型一律固定，不得增删改名。

| 字段 | 类型 | 必填 | 约束 | 回答什么 |
|---|---|---|---|---|
| `component` | string | ✓ | 必须等于契约 `name` | 我是谁 |
| `aliases` | string[] | ✓ | ≥3 项；须覆盖契约 `recognition.keywords` 全部 | 用户会怎么称呼我 |
| `purpose` | string | ✓ | 一句话，≤60 字，动词开头 | 我做什么 |
| `use_when` | string[] | ✓ | **3–5 项**，每项是一个可识别的场景 | 什么时候用我 |
| `do_not_use_when` | object[] | ✓ | **3–5 项**，每项 `{condition, instead}`，`instead` **必填** | 什么时候别用我、改用什么 |
| `states` | string[] | ✓ | 枚举，见 §3；**必须 ⊆ 本组件实际支持的状态** | 我有哪些状态 |
| `variants` | object | ✓ | `{hierarchy?:[], size?:[], 其他轴?:[]}`，值须 ⊆ 契约 variants/sizes | 我的变体轴 |
| `rules` | string[] | ✓ | ≥2 项，**每条必须可判定**（含阈值/数量/条件），禁"注意""适当""合理" | 硬约束 |
| `pairs_with` | string[] | ✓ | ≥2 项，格式 `容器: 搭配方式`；容器须能解析到 slug | 常和谁搭配 |
| `decision_priority` | string[] | ✓ | ≥1 项，格式 `若… → X 优先于 Y` | 冲突时谁优先 |
| `anti_patterns` | string[] | ✓ | ≥3 项，**具体错误形态**，不写"不要滥用" | 典型错误 |
| `lint` | object | ✗ | `{forbidden_classes?:[], forbidden_shapes?:[], required_attrs?:[]}`，供 `rule-lint` 机判 | 可自动拦截的部分 |

### 写作铁律

1. **`do_not_use_when` 必须带 `instead`**：只写"别用"AI 会卡住；给出替代组件它才能改选。
2. **`anti_patterns` 用具体形态**：写「用 Button 做页面跳转」，不写「不要滥用 Button」。反例对 AI 的约束力强于正例。
3. **`rules` 可判定**：写「一个区域只有一个 primary」，不写「注意主次分明」。
4. **`pairs_with` 写关系不写列表**：写 `Form: primary=提交, secondary=取消`，不写 `Form`。
5. **`states` 只写真实支持的**：写了契约没有的状态，校验器直接红灯（见 §5）。
6. **`aliases` 收口语**：中文名、口语叫法、PRD 常见措辞都收，方便 AI 匹配用户说法。

---

## 3. states 枚举（AI 语义层词表）

统一用下列枚举；与契约 schema 的差异在括号内说明，校验器自动映射。

```
default          静止态
hover            鼠标悬停
pressed          按下瞬间（契约 schema 记为 active）
focus_visible    键盘聚焦且焦点环可见（契约 schema 记为 focus）
disabled         禁用
loading          加载中
error            错误
danger           危险/破坏性语义
success          成功反馈
checked          勾选（Checkbox/Radio/Switch）
selected         选中（Tab/List/Menu 项）
expanded         展开（Collapse/Tree/Select 面板）
empty            空态（List/Table/Tree）
```

**映射表**（校验器用）：`pressed → active`、`focus_visible → focus`；其余同名。
语义层写了某状态但契约 `states` 里没有 → **FAIL**（防止杜撰状态）。

---

## 4. 文件布局

```
cecoder-design-system/          ← 独立仓布局下本层不存在，以下直接在仓库根
├── schema-semantics.md          ← 本文件（规范）
├── semantics/
│   ├── {slug}.json              ← 71 份，手写正源
│   └── index.json               ← 生成物，勿手改（do_not_edit）
└── scripts/
    └── gen-semantics.py         ← 校验 + 派生索引
```

`semantics/index.json` 是派生视图：`slug → {purpose, use_when, pairs_with 反向边}`，
供 AI 一次扫全仓找「谁需要我」；**不承担规范职责**，以 `{slug}.json` 为准。

---

## 5. 机器校验（`gen-semantics.py --check`，进 health-check）

| 项 | 检查 | 失败含义 |
|---|---|---|
| S1 覆盖 | 71 个 registry slug 各有 `semantics/{slug}.json` | 组件漏写语义 |
| S2 字段完整 | 11 个必填字段存在且类型正确、非空 | 结构不合规 |
| S3 use_when 数量 | 3 ≤ n ≤ 5 | 场景过少/过多 |
| S4 instead 可解析 | `do_not_use_when[].instead` 能解析到 registry slug 或平台别名表 | 替代方案指向不存在的组件 |
| S5 states 合法 | 值 ∈ §3 枚举；且映射后 ⊆ 契约 `states` | 杜撰状态 |
| S6 variants 一致 | 值 ⊆ 契约 `variants[].name` / `sizes[].name` | 杜撰变体 |
| S7 pairs_with 可解析 | `容器` 前缀能解析到 slug | 悬空搭配关系 |
| S8 rules 可判定 | 非空且不含空泛词（注意/适当/合理/尽量/注意主次） | 写成了散文 |
| S9 aliases 覆盖 | ⊇ 契约 `recognition.keywords` | 别名与发现层脱节 |
| S10 component 一致 | 等于契约 `name` | 拷贝串台 |
| **S11 lint 键有主** | lint 块里的每个键 ∈ `semantics/lint-registry.json`；registry 中 status=live/alias 的 `rule_code` 必须在 `rule-lint.py` 里真实存在 | **假门禁**：声明了却没机器执法 |

### 5.1 假门禁（S11 要防的事）

`lint` 块里写 `"forbid_xxx": true` 而机器从不读取，**比不写更坏**：AI 读到"这里有条硬约束"就放松警惕，人看到"有 lint 块"就不再复审，违规一路放行，还要在事后疑惑为什么没拦住。

因此每个 lint 键必须在 `semantics/lint-registry.json` 登记三态之一：

| status | 含义 | AI 该怎么用 |
|---|---|---|
| `live` | 由 `rule_code` 真实实现，会被 `rule-lint.py` 拦下 | 可以信任——违反必报 |
| `alias` | 语义等价于某条已有规则，只是叫法不同（如 `max_actions_per_cell` ≡ `table_cell_action_overflow`） | 可以信任——由那条规则代管 |
| `todo` | **声明了但机器还没实现** | **不可信任**——只能人工核对，不得当作已校验 |

当前分布：live 5 / alias 5 / todo 16。剩余 todo 大多依赖运行时行为（提交中禁用、空态文案、键盘输入），静态 HTML 不可判；少数（`forbid_danger_as_primary`、`max_tabs`、`max_primary_per_card`、`forbid_selection_without_header_checkbox`）是可机判但尚未实现的欠账，实现后把 status 改 `live` 并补 `rule_code` 即可。

**改状态前必须真装规则，不能只改登记表。** S11b 会核验 `rule_code` 在源码中真实存在，登记的 `live` 若无对应实现直接红灯。

**平台别名表**（`instead` / `pairs_with` 合法目标，非组件但对 AI 有意义）：

```
Toast → message        EmptyState → empty       TableRow → table
Loading → spin         ConfirmDialog → modal    Notification → notification
```

新增别名须同时补进 `gen-semantics.py` 的 `PLATFORM_ALIASES`，否则 S4/S7 红灯。

---

## 6. 与现有门禁的接线

```
health-check.py A–O 现有段
  └── 新增「语义层」段：调 gen-semantics.py --check（S1–S10）

rule-lint.py
  └── 读 semantics/*.json 的 lint 块：forbidden_classes / forbidden_shapes 编成规则
      （例：button.lint.forbidden_shapes = ["capsule","8px-radius"] → 命中报错）

asset-lookup.py
  └── 新增 --semantics <slug>：返回完整语义卡
      默认查询结果追加 purpose + do_not_use_when 摘要（AI 一次拿到"该不该用"）
```

---

## 7. 迁移与退役

- 本层**不替代** `recognition.disambiguate`：后者解决"这个像素是什么组件"（发现），本层解决"该不该用它"（决策）。两者都保留，S9 保证不脱节。
- 契约 `usage` / `doNotInvent` 保留原状：它们是组件级工程约束；`rules` / `anti_patterns` 是**场景级决策约束**。内容可以互补，但不得互相抄写导致两处维护。

---

_版本：v1 · 2026-12-11 · 覆盖目标 71 组件_