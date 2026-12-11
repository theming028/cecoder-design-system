<!-- 本文档遵循 DESIGN.md 格式规范（version: alpha） | 主体对象：源启 / CECoder 设计系统 -->
<!-- 结构与设计能力沿用 DESIGN.md 格式规范，仅将描述、色值、字体等主体内容替换为源启（cecoder）真实 Token -->

# DESIGN.md — 源启 / CECoder 设计系统

DESIGN.md 是源启设计系统（`@cecoder-design/web-react@2.66.16`）的一份自包含、纯文本表示。它定义了源启品牌与产品的视觉身份，从而确保这些风格选择能够跨设计会话、在不同的 AI agent 与工具之间被一致地遵循。作为人类可读的开放格式文档，它是人与 AI 都能理解并持续打磨的「活的事实来源」。

一个 DESIGN.md 文件包含两部分：人类可读的 markdown 散文，与机器可读的 YAML 设计 Token。markdown 正文各章节提供人类可读的设计理由与指引；散文可以使用描述性色彩名（例如「弧蓝」「中性灰」），对应系统化的 Token 名（例如 `primary`）。**Token 是规范值，散文提供如何应用它们的上下文。**

# Design Tokens

DESIGN.md 可以以结构化形式嵌入设计 Token。我们描述 Token 的体系灵感来自
[Design Token JSON spec](https://www.designtokens.org/tr/2025.10/format/#abstract)。具体而言，我们采纳了「带类型的 Token 分组」（colors、typography、spacing）以及 `{path.to.token}` 引用语法来做跨值交叉引用。

这些 Token 可以方便地与 `tokens.json`、Figma variables、Tailwind theme 配置互转。源启侧的值真源为 `colors_and_type.css`，逐条语义真源为 `token-semantics.json`。

设计 Token 可以两种方式嵌入 `DESIGN.md`：

1. **YAML Front Matter：** 置于文件开头。front matter 块必须以一行恰好为 `---` 的内容开始，并以一行恰好为 `---` 的内容结束。
2. **交错的 YAML 代码块：** 以带围栏的 ` ```yaml ` 代码块形式，分散放置在相关 markdown 章节内。

同一文档中两者可以混用，例如把 `name`、`description` 这类文档元数据放在 front matter，而把 `colors`、`typography` 这类章节 Token 放在各自章节内的围栏代码块里。当存在多个 YAML 块时，所有块都会被解析并合并为单一设计 Token 树。每个顶层 schema 键在整篇文档中至多定义一次；在多个块中定义同一个顶层键属于错误。

Front Matter 示例：

```yaml
---
version: alpha
name: 源启 / CECoder
colors:
  primary: "#3770F7"
  secondary: "#3491FA"
  neutral: "#868686"
typography:
  h1:
    fontFamily: -apple-system
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.5715
    letterSpacing: 0
---
```

交错 YAML 代码块示例：

````markdown
---
version: alpha
name: 源启 / CECoder
description: 面向开发者工作台的高对比中性 + 单一功能主色设计系统。
---

## Colors

源启色彩体系以纯灰度中性为基底，叠加一组语义功能色，主操作只由弧蓝驱动。

```yaml
colors:
  primary: "#3770F7"
  success: "#3BB346"
  warning: "#FF7D00"
  danger: "#F53F3F"
```

## Typography

叙事与界面文字统一使用 系统字体栈，等宽数据使用 Consolas / Menlo。

```yaml
typography:
  h1:
    fontFamily: -apple-system
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.5715
```
````

## Schema

以下是设计 Token 的 schema：

```yaml
version: <string>          # optional, current version: "alpha"
name: <string>
description: <string>      # optional
omitted: <string[]|OmittedSection[]> # optional
colors:
  <token-name>: <Color>
typography:
  <token-name>: <Typography>
rounded:
  <scale-level>: <Dimension>
spacing:
  <scale-level>: <Dimension | number>
components:
  <component-name>:
    <token-name>: <string|token reference>
```

`<scale-level>` 占位符代表尺寸或间距刻度中的某个命名档位。常见档位名包括 `xs`、`sm`、`md`、`lg`、`xl`、`full`。任何描述性字符串键都是合法的。

**Color**：颜色值可以是任意合法的 CSS 颜色字符串。支持的格式包括：

- Hex：`#RGB`、`#RGBA`、`#RRGGBB`、`#RRGGBBAA`
- 命名色：`red`、`cornflowerblue`、`transparent`
- 函数式：`rgb()`、`rgba()`、`hsl()`、`hsla()`、`hwb()`
- 广色域：`oklch()`、`oklab()`、`lch()`、`lab()`
- 混合：`color-mix(in srgb, ...)`

所有颜色值在内部会被转换为 sRGB 以做 WCAG 对比度检查。原始格式会被保留用于展示与导出。

Hex 记法（`#RRGGBB`）仍是推荐的默认写法，以求简洁与广泛的工具链支持。源启的色板基准值（如 primary 弧蓝 `#3770F7`）均以十六进制记录。

- `fontFamily`（string）
- `fontSize`（Dimension）
- `fontWeight`（number）—— 数值字重（例如 `400`、`700`）。在 YAML 中既可写成裸数字也可写成带引号的字符串，两者等价。
- `lineHeight`（Dimension | number）—— 既可接受 Dimension（例如 `24px`、`1.5rem`），也可接受无单位数字（例如 `1.6`）。无单位数字代表该元素 `fontSize` 的倍数，这是推荐的 CSS 实践。源启基准行高为 `1.5715`。
- `letterSpacing`（Dimension）
- `fontFeature`（string）—— 配置
  [`font-feature-settings`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-feature-settings)。
- `fontVariation`（string）—— 配置
  [`font-variation-settings`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variation-settings)。源启正文使用可变字体 系统字体栈，可通过 `fontVariation` 微调字重轴。

**Dimension**：维度值是带单位后缀的字符串。合法单位为：px、em、rem。

**Omitted**：一个数组，列出被有意从设计系统中省略的章节。这会抑制 linter 对缺失章节（如 colors、typography、spacing、rounded、components）的告警。每一项可以是：

* 表示章节名的字符串（例如 `spacing`）
* 形如 `{ section: string, reason?: string }` 的对象，把章节映射到一条记录在案的省略理由：
  ```yaml
  omitted:
    - spacing
    - section: rounded
      reason: "品牌手册未定义圆角"
  ```

**Token 引用**：Token 引用必须包裹在花括号内，并包含指向 YAML 树中另一个值的对象路径。对多数 Token 分组，引用必须指向一个原始值（例如 `colors.primary-6`），而非分组本身（例如 `colors`）。在 `components` 章节内，允许对复合值（例如 `{typography.label-md}`）的引用。

# Sections

每个 `DESIGN.md` 都遵循同一结构。若某章节与项目无关可省略，但凡出现的章节都应按下列顺序排列。所有章节使用 `<h2>`（`##`）标题。可选地可出现一个 `<h1>` 用于文档标题，但它不被解析为章节。

### Section Order

1. **Overview**（亦作 "Brand & Style"）
2. **Colors**
3. **Typography**
4. **Layout**（亦作 "Layout & Spacing"）
5. **Elevation & Depth**（亦作 "Elevation"）
6. **Shapes**
7. **Components**
8. **Do's and Don'ts**

### Prose and Tokens

## Overview

亦称 "Brand & Style"。

本章节是对产品整体观感的概括描述。它定义品牌人格、目标受众，以及 UI 应唤起的情绪反应——例如该显得活泼还是专业、致密还是舒展。当某条具体规则或 Token 未被显式定义时，它是指导 agent 做高层风格决策的基础上下文。

源启面向开发者与设计工程协作场景，基调是「克制、精确、可信赖」：以纯灰度中性铺底，用单一弧蓝主色驱动交互，信息密度偏高但通过层级留白保持可读；整体应显得工程化、冷静、专业，而非装饰性或娱乐化。

## Colors

本章节定义设计系统的调色板。

至少必须定义 `primary` 调色板，可按需定义更多调色板。

当存在多个调色板时，设计系统可为每个调色板指派语义角色。源启的约定是：语义功能色按 `primary`（弧蓝）、`success`/`warning`/`danger`、`link`、`neutral`（中性灰）组织；每个基础色板有 10 阶，第 6 阶为基准色，1–5 为浅色梯度（hover/light 背景），7–10 为深色梯度（active/按下）。

示例：

```markdown
## Colors

源启色彩以高对比纯灰度中性为基底，叠加一组语义功能色，主操作只由单一弧蓝驱动。

- **Primary（#3770F7，弧蓝）：** 全局主操作色，用于主按钮、选中态与链接，
  是界面上唯一的交互驱动色。
- **Semantic（success #3BB346 / warning #FF7D00 / danger #F53F3F）：** 反馈三原色，
  仅用于状态语义，不作装饰。
- **Link（#3770F7）：** 文本链接，沿用主色以保持交互一致性。
- **Neutral（#868686，中性灰）：** 纯灰度色阶（R=G=B，零色偏），承担背景、文字、
  描边、填充等中性角色，比纯白更柔和。
```

### Design Tokens

`colors` 章节定义全部颜色设计 Token。颜色 Token 应由 markdown 散文中定义的关键调色板派生。调色板到颜色 Token 的具体映射可遵循任一一致的命名约定（源启采用 `primary-1..10`、`color-text-1..4`、`color-bg-*`、`color-border-1..4` 等）。

它是一个 map\<string, Color>，把颜色 Token 名映射到其值。

```yaml
colors:
  primary: "#3770F7"
  success: "#3BB346"
  warning: "#FF7D00"
  danger: "#F53F3F"
  neutral: "#868686"
  text-1: "#1F1F1F"
  text-2: "#4E4E4E"
  text-3: "#868686"
  bg-1: "#ffffff"
```

## Typography

本章节定义排印层级。

多数设计系统有 9–15 个排印层级，设计系统可为每个层级规定角色。
常见的层级命名约定是使用语义类别，如 `headline`、`display`、`body`、`label`、`caption`，每个类别还可再细分为 `small`、`medium`、`large` 等尺寸。

源启的排印以单一可变字族 **系统字体栈** 承担界面叙事，**Consolas / Menlo** 承担代码与等宽数据；字号采用 body 14 / title 16·20·24 / display 36·48·56 的刻度。

示例：

```markdown
## Typography

源启排印策略使用单一叙事字族 **系统字体栈**，并以 **Consolas / Menlo** 承载代码与技术数据。

- **标题：** 系统字体栈，16 / 20 / 24px 三档，建立稳定的信息层级。
- **正文：** 14px 基准正文保证工程界面下的长文可读性与当代感。
- **辅助/注释：** 12–13px 用于说明、时间戳、元数据。
- **代码与数据：** Consolas / Menlo 等宽栈，凸显数字与标识符的精确对齐。
```

### Design Tokens

`typography` 章节定义排印 Token 的精确字体属性。

它是一个 map\<string, Typography>

```yaml
typography:
  title-3:
    fontFamily: -apple-system
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.5715
  title-1:
    fontFamily: -apple-system
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5715
  body-md:
    fontFamily: -apple-system
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5715
  caption:
    fontFamily: -apple-system
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5715
  code:
    fontFamily: Consolas, Menlo
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5715
```

## Layout

亦称 "Layout & Spacing"。

本章节描述布局与间距策略。

许多设计系统遵循栅格布局；另一些（如 Liquid Glass）使用边距、安全区与动态内边距。源启采用 24 栏栅格意向与 2px 步进的间距刻度，默认间隙为 8px（`--spacing-4`）。

示例：

```markdown
## Layout

源启布局遵循桌面端**定宽栅格**、移动端**流式栅格**模型；间距采用 **2px 步进体系**
（默认间隙 8px，卡片/区块间距 16·24·32px），以维持工程界面下的稳定节奏。
相关元素通过「容器收纳」原则归组：相关内容置于带内边距的卡片中，强调清晰、克制的层级。
```

### Design Tokens

`spacing` 章节定义间距设计 Token。它们可包含实现布局模型时有用的间距单位，例如定宽栅格可有栏宽、gutter、margin 等间距单位。

它是一个 map\<string, Dimension | number>，把间距刻度标识符映射到维度值或无单位数字（例如栏数或比例）。

```yaml
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 8px
  margin: 16px
  grid-columns: 24
```

## Elevation & Depth

亦称 "Elevation"。

本章节描述如何依据设计风格传达视觉层级。若使用海拔，它定义所需样式（扩散、模糊、颜色）；对扁平设计，本章节解释用于替代传达层级的方法（例如描边、色值对比）。

源启层级主要靠**色值分层 + 细描边 + 轻投影**共同传达，投影统一为黑 10% 透明度的轻/中/重三档，不做夸张拟物。

示例：

```markdown
## Elevation & Depth

源启的深度通过**色调分层**而非重投影实现：页面画布使用一级背景，内容置于白色卡片之上，
边框（`border-1..4`）与填充（`fill-1..4`）承担主要层级分隔；浮层再叠加轻投影
（`0 2px 5px rgba(0,0,0,0.1)` → `0 8px 20px rgba(0,0,0,0.1)` 三档）区分高度。
```

## Shapes

本章节描述视觉元素如何成形。

源启的形状语言是「工程化的克制圆角」：默认控件 4px，最小控件 2px，卡片/面板 8px，大容器（Modal）12px，头像/状态点用 50% 圆形。

示例：

```markdown
## Shapes

源启形状语言定义为**克制的工程感**。交互控件、容器与输入框默认使用 **4px 圆角**，
最小控件用 2px，卡片/面板用 8px，大容器（Modal）用 12px，头像与状态点用 50% 圆形；
贴边元素与表格单元格保持 0 圆角。既现代又不失严谨、被工程化的骨架感。
```

### Design Tokens

`rounded` 章节定义用于按钮、卡片及其他矩形色块的圆角设计 Token。

它是一个 map\<string, Dimension>。

```yaml
rounded:
  none: 0
  sm: 2px
  md: 4px
  lg: 8px
  xl: 12px
  full: 9999px
```

## Components

本章节为设计系统中的组件原子提供样式指引。以下是常见组件类型，设计系统被鼓励定义与其领域相关的更多组件。源启覆盖源启 Design React 全部 71 个组件。

* **Buttons**：覆盖 primary / secondary / 文字等变体，含尺寸、内边距与状态。
* **Chips / Tags**：覆盖选择态、筛选与操作标签。
* **Lists / Tables**：覆盖列表项、表格行、分割线与前/后置元素。
* **Tooltips**：覆盖定位、颜色与时序。
* **Checkboxes**：覆盖选中、未选中与不确定态。
* **Radio buttons**：覆盖选中与未选中态。
* **Input fields**：覆盖文本框、文本域、标签、辅助文字与错误态。

> **注意：** components 规范仍在演进。当前结构为领域相关的组件定义保留了有意的灵活性，以便规范持续成熟。

### Design Tokens

`components` 章节定义一组设计 Token，用于确保常见组件样式一致。它是 map\<string, map\<string, string>>，把组件标识符映射到一组子 Token 名与值。Token 值可以是字面值，或对先前已定义 Token 的引用。

**Variants（变体）**。组件可针对不同 UI 状态（active、hover、pressed 等）设有变体。这些变体组件可定义在不同但相关的键名下，例如 "button-primary"、"button-primary-hover"、"button-primary-active"。agent 会综合所有变体做出合适的样式决策。

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary-6}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: 8px
  button-primary-hover:
    backgroundColor: "{colors.primary-5}"
  button-primary-active:
    backgroundColor: "{colors.primary-7}"
```

**源启实现约定**：上述 YAML 里的 `button-primary-hover` / `button-primary-active` 是**语义级变体声明**，供下游 Agent 生成时理解状态转换；真源 `components.css` 采用 **CSS 伪类承载**（`.cecoder-btn-primary:hover` / `:active` / `[disabled]`），**不生成独立类名**——这是本项目 §10 幻影 token 治理的一部分，避免 `.cecoder-btn-primary-hover` 类在 CSS 与实现中"声明但未使用"。下游若需按独立键消费，请从 `token-semantics.json` 的 `stateMapping` 字段读取（如 `hover → primary-5`），不要在 CSS 类名上强制要求变体后缀。

### Component Property Tokens

每个组件都有一组本身即为设计 Token 的属性：

- backgroundColor: \<Color\>
- textColor: \<Color\>
- typography: \<Typography\>
- rounded: \<Dimension\>
- padding: \<Dimension\>
- size: \<Dimension\>
- height: \<Dimension\>
- width: \<Dimension\>

## Do's and Don'ts

本章节提供实践准则与常见陷阱，作为创作设计时的护栏。

```markdown
## Do's and Don'ts

- Do 仅把主色（弧蓝）用于每屏最重要的那个操作
- Do 保持 WCAG AA 对比度（正文 4.5:1）
- Do 一律引用语义 Token（如 `--color-primary-6`），不要写死 hex
- Don't 在同一视图里混用圆角与直角
- Don't 用 success/warning/danger 功能色做纯装饰
- Don't 在同一屏使用超过两种字重
```

# Recommended Token Names (Non-Normative)

以下名称在各设计系统中被普遍使用。它们并非强制，仅作为一致性指引。源启的实现与之对齐并扩展。

**Colors：** `primary`、`secondary`、`tertiary`、`neutral`、`surface`、`on-surface`、`error`（源启另含 `success`、`warning`、`danger`、`link`、`text-1..4`、`bg-*`、`border-1..4`、`fill-1..4`）

**Typography：** `headline-display`、`headline-lg`、`headline-md`、`body-lg`、`body-md`、`body-sm`、`label-lg`、`label-md`、`label-sm`（源启对应 `display-*`、`title-*`、`body-*`、`caption`）

**Rounded：** `none`、`sm`、`md`、`lg`、`xl`、`full`

# Consumer Behavior for Unknown Content

当 DESIGN.md 的消费方遇到本规范未定义的内容时：

| Scenario | Behavior | Example |
|---|---|---|
| Unknown section heading | Preserve; do not error | `## Iconography` |
| Unknown color token name | Accept if value is valid | `surface-container-high: '#ede7dd'` |
| Unknown typography token name | Accept as valid typography | `telemetry-data` |
| Unknown spacing value | Accept; store as string if not a valid dimension | `grid-columns: '5'` |
| Unknown component property | Accept with warning | `borderColor` |
| Duplicate section heading | Error; reject the file | Two `## Colors` headings |
| Duplicate top-level YAML key | Error; reject the file | `colors` defined in both front matter and a code block |
