# CECoder Design System

**给 AI：** 从 [SKILL.md](SKILL.md) → [router.json](router.json) 进入，默认 Studio。下方旧版目录仅用于明确的兼容任务，原入口存于 legacy-skill.txt、legacy-router.json。不要把旧版 DSL 当作默认实现。

**给使用者：** 把完整解压目录和原型交给能读取文件的 AI，直接说「请先读 SKILL.md，按 CECoder 原位换件：保留原型布局、滚动和业务操作，另存可运行页面。」如需装配可追加「验证后接入公共工序区，左右不变」。

当前品牌规范见 [设计变量](studio/index.html#tokens) 与 [实施要求](studio/WORKFLOW.md)。品牌蓝、背景、字体及投影以 Studio 样式为准；根目录 design-tokens.json 保留旧版契约供迁移对照。

第一次使用？下载 [Studio 产品与设计使用包 · 全局复查版](CECoder-Studio-产品与设计使用包-全局复查版.zip)，完整解压后双击 [00-从这里开始.html](00-从这里开始.html)。选场景、准备材料、复制任务说明，按清单验收。无需安装开发环境即可浏览。请保留 studio 目录，勿单独转发入口文件。

[产品与设计使用指南](01-产品与设计使用指南.html) · [组件交互预览](docs/previews/组件交互预览.html) · [超椭圆控件预览](docs/previews/超椭圆控件预览.html) · [超椭圆容器预览](docs/previews/超椭圆容器预览.html)

[打开 Studio](studio/index.html) · [公共工作空间](studio/space.html) · [新工作流与验收](studio/WORKFLOW.md) · [组件映射](studio/catalog.json)

新应用采用 cecoder 组件库 + React 19 + Tailwind 4。Studio 为预览版，不是旧组件的一比一生产替代；每个迁移实例必须单独验收。旧资产保留以支持存量页面与迁移对账。

## 源启全量规范目录（旧版）

> 本目录是 **CECoder 设计系统规范层**，以源启官方命名为唯一标准。
> 目标：覆盖源启 Design React 2.66.16 全部 71 个组件的 UI 与交互要素，供人类设计师与 AI agent 共同消费。

## 目录结构

> 路径约定：文档中出现的 `cecoder/` 前缀是历史别名，指的就是本目录；不存在 `cecoder/` 子目录。
>
> 本目录可能以两种布局存在，文中相对路径按下面规则换算：
> - **子目录布局**（完整工作仓）：位于 `<repo>/cecoder-design-system/`，此时文中 `scripts/…`、`docs/…` 等相对路径以本目录为基准；
> - **独立仓布局**（本目录即仓库根，本仓 GitHub 镜像即此形态）：去掉任何 `cecoder-design-system/` 前缀，`scripts/…` 直接在仓库根下。
>
> 脚本已自适应两种布局（见 `scripts/visual-regression.py` 的 `DS_IS_SUBDIR`、`scripts/health-check.py` 的 `[I]`/`[J]` SKIP 分支）。

```
cecoder-design-system/        # 独立仓布局下本层不存在，以下内容直接在仓库根
├── SKILL.md                  # ⭐ 人类与 AI 的统一入口（读取顺序/工作流/质量门禁）
├── router.json               # 机器可读路由表（agent 确定性执行；与 SKILL.md 等价）
├── element-index.json        # ⭐ AI 发现层：PRD 元素→组件/变体/Token/模板 的确定性索引（生成物）
├── token-semantics.json      # ⭐ AI 语义层：342 个 Token 的 usage/when/never/aliases/consumers（生成物）
├── semantics/                # ⭐ 组件语义层 71 份（该不该用/别用什么/搭配/优先级/反例）；index.json 为派生视图
├── schema-semantics.md       # 组件语义层规范（11 必填字段 + S1–S11 机判约束 · 手写）
├── geometry/                 # ⭐ 组件几何层 62 份（精确像素：高度/内边距/间距/圆角/字号，生成物·勿手改）
├── escalation.md             # ⭐ 不确定即上报：E1–E5 必须停手的情形 + 固定上报格式（SKILL 硬规则 10）
├── component-registry.json   # 全量 71 组件注册表（分类/覆盖状态/映射）
├── tokens.md                 # Design Token 使用规则叙述（机器语义见 token-semantics.json）
├── DESIGN.md                       # 设计规范（人/AI 共享的规范文档 · 遵循 DESIGN.md format · version: alpha · 手写）
├── design-tokens-projection.md / design-tokens.json  # 值+语义投影（生成物，勿手改；gen-design-projection.py）
├── schema-contract.md        # 组件契约 v3 Schema 编写规范（v3.1 起含 recognition 识别层）
├── components/               # 71 个组件契约 JSON（schemaVersion 3）
│   ├── index.json            # 组件索引（数量口径的单一事实源）
│   └── {slug}.json           # 契约（interaction/a11y/cecoderSource/recognition）
├── patterns.md               # 页面模式规范（列表/详情/表单/空错载态）
├── a11y.md                   # 无障碍规范
├── EVALUATOR.md              # 六维度评估器（走查/放行判断）
├── preview/                  # 71 个组件代码模板 HTML（含 @copyable 复制边界标记，见 preview-format.md §2.4）
├── tokens-visual.html        # Token 可视化画廊（含颜色全量分组：每个色块标变量名，值运行时解析）
├── dsl/                      # PRD→DSL→编译路线：schema.json / emitters.json（能力边界）/ examples/
├── templates/                # 6 类页面样板（列表/详情/表单/看板/配置/结果）
└── scripts/                  # asset-lookup.py（查询入口）/ gen-token-semantics.py / gen-recognition.py /
                              # gen-design-projection.py / yq-build.py / health-check.py（A–P）/
                              # rule-lint.py / preview-audit.py / harness.py / add-copyable-marks.py / sync-props.py
                              # gen-semantics.py（语义层校验 S1–S11 + 派生索引）/ check-preflight.py（先查再写核验）/
                              # check-router-consistency.py（router↔SKILL 漂移守卫）/
                              # gen-geometry.py（几何抽取）/ audit-geometry-parity.py（契约↔实现尺寸对账）/
                              # shot-page.mjs（CDP 按原型尺寸截图，视口恒 1440×1000）/ compare-to-mockup.py（原型↔产物像素比对）
```

## 消费入口

> 人类设计师与 AI agent 均从 [`SKILL.md`](./SKILL.md) 进入：读取顺序、工作流、质量门禁单一收敛于此。
> agent 确定性路由另见 [`router.json`](./router.json)；仓库自洽校验：`python3 scripts/health-check.py`（每次交付前必跑）。
> **AI 生成前先查资产**（压制“只用 token 层不引用组件 / 不知道引用谁”）：
> `python3 scripts/asset-lookup.py "状态标签"`｜`--token "hover底色"`｜`--hex "#3770F7"`｜`--page 列表页`｜`--contract tag`。
> 三层消费模型（值/语义/发现）与缺口补录流程见 [`docs/ai-consumption-guide.md`](./docs/ai-consumption-guide.md)。
> 注：`cecoder-delivery/`（交付快照）**不在本仓库**，属交付方本地可选目录；未配置时跳过一切双目录同步步骤。

## 覆盖状态（Phase 0 统计）

- ✅ covered 28：现有组件直接同名覆盖（契约升级至 v3）
- 🔄 mapped 4：自研命名 → 源启官方（layout/menu/radio/tag）
- 🆕 new 39：全新补齐

## 版本

- 源启 Design React：`2.66.16`
- Schema 版本：`3`

---

** 作者：Ming / PAA **
