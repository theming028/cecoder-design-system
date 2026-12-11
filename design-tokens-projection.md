---
schema: design-tokens-projection/v2
title: 源启设计 Token 体系 — 结构化投影与跨层校验报告
generated_by: scripts/gen-design-projection.py
generated_on: 2026-11-17
regenerable: true
do_not_edit: true   # 手改会在下一次再生时被覆盖
authoritative_sources:
  values: colors_and_type.css            # 唯一值真源（本文件所有数值均从此读出）
  semantics: token-semantics.json  # 逐 token 语义真源（「用途」列从此读出；生成源 scripts/gen-token-semantics.py）
  semantics_narrative: tokens.md        # 面向人的使用规则叙述（§10 硬规则出处），不再被本投影按名解析
  component_and_layout: CECoder-DESIGN.md
  a11y: a11y.md    craft: craft.md    page-patterns: patterns.md
role: 本文件不是规则来源，也不与上述任何文件争夺权威；它是它们的可核对投影。
regenerate: python3 scripts/gen-design-projection.py
guard: python3 scripts/token-parity.py        # 校验各副本与值真源一致
stats:
  ssot_root_tokens: 342
  ssot_dark_tokens: 174
  palette_channel_steps: 130
  semantic_rgb_var: 109
  raw_value_tokens: 22
  alias_tokens: 3
  phantom_in_docs: 4
  undocumented_in_impl: 0
---

# design-tokens-projection.md — 源启设计 Token 投影（v3，机器再生）

> **本文件由脚本从真源再生，不要手改。** 值取自 `colors_and_type.css`，用途取自 `token-semantics.json`；
> 与 `CECoder-DESIGN.md`（组件/布局）、`a11y.md`、`craft.md`、`patterns.md` 各管一层，互不覆盖。
> 本文件此前的 v1 曾自称「Token 层唯一权威」，属越权表述，已撤销——它同时把实现层已存在的值
> 登记成「缺失待回填」，并把 3 类实现层根本不存在的 token 标成可用。v2 的全部结论均可用命令复现。

## 0. 怎么读这份投影

| 列 | 含义 |
| --- | --- |
| `token` | CSS 变量名去掉 `--` |
| `形态` | 决定**怎么写才生效**，见 §1 |
| `亮色值` / `暗色值` | 从 `colors_and_type.css` 两个作用域分别读出；`（未随主题切换）`= 该名在暗色域无定义 |
| `用途` | 从 `token-semantics.json` 逐条语义照录；`—` = 语义层未登记（守卫 K 项会拦截） |

## 1. 值形态三分层（v1 完全漏掉的一层）

`colors_and_type.css` 里 342 个 root 变量分三种形态，混用会直接产出无效 CSS：

| 形态 | 数量 | 存的是什么 | 正确用法 | 错误用法（会失效） |
| --- | --- | --- | --- | --- |
| ① 通道三元组 | 130 | `55, 112, 247` | `rgb(var(--cecoderblue-6))`、`rgba(var(--gray-10), .16)` | `color: var(--cecoderblue-6)` |
| ② `rgb(var())` 语义色 | 109 | 已包好的颜色 | `color: var(--color-primary-6)` | 当作三元组再包一层 |
| ③ 裸值 | 22 | `#ffffff` / `rgba(...)` / 长度 | 直接 `var()` | 期待能取通道 |

证据：`components.css` 有 340 处 `var(--color-*)` 依赖②；滚动条样式用 `rgba(var(--gray-10), 0.16)`
依赖①的通道形态来做半透明。**v1 把 ① 的 130 个色板阶全部登记成 hex 且未标注形态，等于教下游写错。**

裸值（③）清单——它们不参与主题切换，暗色下会保持亮色值，是主题化的已知盲区：

| token | 亮色值 | token | 亮色值 |
| --- | --- | --- | --- |
| `--avatar-bg-1` | `#E57470` | `--avatar-bg-2` | `#E88B4D` |
| `--avatar-bg-3` | `#DCAB35` | `--avatar-bg-4` | `#A2C143` |
| `--avatar-bg-5` | `#67B85D` | `--avatar-bg-6` | `#47C2C4` |
| `--avatar-bg-7` | `#4C93D4` | `--color-bg-1` | `#ffffff` |
| `--color-bg-2` | `#ffffff` | `--color-bg-3` | `#ffffff` |
| `--color-bg-4` | `#ffffff` | `--color-bg-5` | `#ffffff` |
| `--color-bg-white` | `#ffffff` | `--color-black` | `#000000` |
| `--color-mask-bg` | `rgba(0, 0, 0, 0.4)` | `--color-menu-dark-bg` | `#232324` |
| `--color-menu-dark-hover` | `rgba(255, 255, 255, 0.04)` | `--color-menu-light-bg` | `#ffffff` |
| `--color-spin-layer-bg` | `rgba(255, 255, 255, 0.6)` | `--color-white` | `#ffffff` |
| `--scrollbar-thumb-bg` | `rgba(0, 0, 0, 0.16)` | `--scrollbar-thumb-bg-hover` | `rgba(0, 0, 0, 0.16)` |

## 2. 色板注册表

13 板 × 10 阶，`-6` 为基准阶。角色映射来源 `tokens.md` §2.1。

| palette_id | 中文 | 基准阶 | 基准值 | 承担的功能角色 |
| --- | --- | --- | --- | --- |
| `cecoderblue` | 弧蓝 | 6 | `#3770F7` | primary、link |
| `red` | 红 | 6 | `#F53F3F` | danger |
| `green` | 绿 | 6 | `#3BB346` | success |
| `orange` | 橙 | 6 | `#FF7D00` | warning |
| `yellow` | 黄 | 6 | `#FADC19` | — |
| `gold` | 金 | 6 | `#F7BA1E` | — |
| `purple` | 紫 | 6 | `#722ED1` | — |
| `pinkpurple` | 粉紫 | 6 | `#D91AD9` | — |
| `magenta` | 品红 | 6 | `#F5319D` | — |
| `cyan` | 青 | 6 | `#14C9C9` | — |
| `blue` | 蓝 | 6 | `#3491FA` | — |
| `lime` | 青柠 | 6 | `#9FDB1D` | — |
| `gray` | 灰 | 6 | `#868686` | 中性色源（bg/text/fill/border/secondary/neutral） |

## 3. 亮色色板（值取自 `:root`，130 阶）

| palette_id | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cecoderblue` | `#F5F8FF` | `#DAE4FE` | `#B4C9FC` | `#8EAEFA` | `#6692F9` | `#3770F7` | `#346AE9` | `#2E5ECE` | `#2851B4` | `#22469A` |
| `red` | `#FFECE8` | `#FDC5C5` | `#FBACA3` | `#F98981` | `#F76560` | `#F53F3F` | `#CB272D` | `#A1151E` | `#770813` | `#4D000A` |
| `green` | `#ECF7EC` | `#D0F0D1` | `#A4E0A7` | `#7DD182` | `#5AC262` | `#3BB346` | `#30953B` | `#25772F` | `#1B5924` | `#113C18` |
| `orange` | `#FFF7E8` | `#FFE4BA` | `#FFCF8B` | `#FFB65D` | `#FF9A2E` | `#FF7D00` | `#D25F00` | `#A64500` | `#792E00` | `#4D1B00` |
| `yellow` | `#FEFFE8` | `#FEFEBE` | `#FDFA94` | `#FCF26B` | `#FBE842` | `#FADC19` | `#CFAF0F` | `#A38408` | `#785D03` | `#4D3800` |
| `gold` | `#FFFCE8` | `#FDF4BF` | `#FCE996` | `#FADC6D` | `#F9CC45` | `#F7BA1E` | `#CC9213` | `#A26D0A` | `#774B04` | `#4D2D00` |
| `purple` | `#F5E8FF` | `#DDBEF6` | `#C396ED` | `#A871E3` | `#8D4EDA` | `#722ED1` | `#551DB0` | `#3C108F` | `#27066E` | `#16004D` |
| `pinkpurple` | `#FFE8FB` | `#F7BAEF` | `#F08EE6` | `#E865DF` | `#E13EDB` | `#D91AD9` | `#B010B6` | `#8A0993` | `#650370` | `#42004D` |
| `magenta` | `#FFE8F1` | `#FDC2DB` | `#FB9DC7` | `#F979B7` | `#F754A8` | `#F5319D` | `#CB1E83` | `#A11069` | `#77064F` | `#4D0034` |
| `cyan` | `#E8FFFB` | `#B7F4EC` | `#89E9E0` | `#5EDFD6` | `#37D4CF` | `#14C9C9` | `#0DA5AA` | `#07828B` | `#03616C` | `#00424D` |
| `blue` | `#E8F7FF` | `#C3E7FE` | `#9FD4FD` | `#7BC0FC` | `#57A9FB` | `#3491FA` | `#206CCF` | `#114BA3` | `#063078` | `#001A4D` |
| `lime` | `#FCFFE8` | `#EDF8BB` | `#DCF190` | `#C9E968` | `#B5E241` | `#9FDB1D` | `#7EB712` | `#5F940A` | `#437004` | `#2A4D00` |
| `gray` | `#F7F7F7` | `#F2F2F2` | `#E5E5E5` | `#C9C9C9` | `#A9A9A9` | `#868686` | `#6B6B6B` | `#4E4E4E` | `#2B2B2B` | `#1F1F1F` |

## 4. 暗色色板（值取自暗色作用域，130 阶）

**v1 把这一整块登记成「缺失、须由上游回填」，实际它在真源里一直是齐的。**
暗色**不能靠「色阶反转」推导**：实测 13 板中 11 板确为严格反转，但 `cecoderblue` 0/10 阶匹配
（暗色 `-1 = #052670`，亮色 `-10 = #22469A`），`green` 仅 8/10 近似。所以取暗色值只能读真源，不能算。

| palette_id | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cecoderblue` | `#052670` | `#0A3894` | `#134BB8` | `#1D61DB` | `#297AFF` | `#5497FF` | `#7FB4FF` | `#A9CEFF` | `#D4E8FF` | `#EFF6FF` |
| `red` | `#4D000A` | `#770813` | `#A1151E` | `#CB272D` | `#F53F3F` | `#F76560` | `#F98981` | `#FBACA3` | `#FDC5C5` | `#FFECE8` |
| `green` | `#123C19` | `#1C5A25` | `#277731` | `#32953D` | `#3EB349` | `#5DC264` | `#7FD184` | `#A6E1A8` | `#D0F0D1` | `#ECF7EC` |
| `orange` | `#4D1B00` | `#792E00` | `#A64500` | `#D25F00` | `#FF7D00` | `#FF9A2E` | `#FFB65D` | `#FFCF8B` | `#FFE4BA` | `#FFF7E8` |
| `yellow` | `#4D3800` | `#785D03` | `#A38408` | `#CFAF0F` | `#FADC19` | `#FBE842` | `#FCF26B` | `#FDFA94` | `#FEFEBE` | `#FEFFE8` |
| `gold` | `#4D2D00` | `#774B04` | `#A26D0A` | `#CC9213` | `#F7BA1E` | `#F9CC45` | `#FADC6D` | `#FCE996` | `#FDF4BF` | `#FFFCE8` |
| `purple` | `#16004D` | `#27066E` | `#3C108F` | `#551DB0` | `#722ED1` | `#8D4EDA` | `#A871E3` | `#C396ED` | `#DDBEF6` | `#F5E8FF` |
| `pinkpurple` | `#42004D` | `#650370` | `#8A0993` | `#B010B6` | `#D91AD9` | `#E13EDB` | `#E865DF` | `#F08EE6` | `#F7BAEF` | `#FFE8FB` |
| `magenta` | `#4D0034` | `#77064F` | `#A11069` | `#CB1E83` | `#F5319D` | `#F754A8` | `#F979B7` | `#FB9DC7` | `#FDC2DB` | `#FFE8F1` |
| `cyan` | `#00424D` | `#03616C` | `#07828B` | `#0DA5AA` | `#14C9C9` | `#37D4CF` | `#5EDFD6` | `#89E9E0` | `#B7F4EC` | `#E8FFFB` |
| `blue` | `#001A4D` | `#063078` | `#114BA3` | `#206CCF` | `#3491FA` | `#57A9FB` | `#7BC0FC` | `#9FD4FD` | `#C3E7FE` | `#E8F7FF` |
| `lime` | `#2A4D00` | `#437004` | `#5F940A` | `#7EB712` | `#9FDB1D` | `#B5E241` | `#C9E968` | `#DCF190` | `#EDF8BB` | `#FCFFE8` |
| `gray` | `#1F1F1F` | `#2B2B2B` | `#4E4E4E` | `#6B6B6B` | `#868686` | `#A9A9A9` | `#C9C9C9` | `#E5E5E5` | `#F2F2F2` | `#F7F7F7` |

## 5. 功能色阶的实际覆盖宽度（不对称，是已知缺口）

### 5.1 亮色域

| 功能角色 | 亮色域 已实现阶 | light 已实现阶 | 未实现阶（写死 hex 即违规） |
| --- | --- | --- | --- |
| `primary` | 1,2,3,4,5,6,7,8,9,10 | 1,2,3,4 | — |
| `success` | 1,2,3,4,5,6,7,8,9,10 | 1,2,3,4 | — |
| `warning` | 1,2,3,4,5,6,7,8,9,10 | 1,2,3,4 | — |
| `danger` | 1,2,3,4,5,6,7,8,9,10 | 1,2,3,4 | — |
| `link` | 1,2,3,4,5,6,7,8,9,10 | 1,2,3,4 | — |

### 5.2 暗色域

| 功能角色 | 暗色域 已实现阶 | light 已实现阶 | 未实现阶（写死 hex 即违规） |
| --- | --- | --- | --- |
| `primary` | 5,6,7 | — | 1,2,3,4,8,9,10 |
| `success` | 5,6 | — | 1,2,3,4,7,8,9,10 |
| `warning` | 1,2,3,4,5,6,7,8,9,10 | — | — |
| `danger` | 5,6 | — | 1,2,3,4,7,8,9,10 |
| `link` | 6 | — | 1,2,3,4,5,7,8,9,10 |

`--color-primary`（无阶号裸名）在真源里**不存在**，但 `tokens.md` §10 的硬规则 R-1 让人
「一律使用 `--color-primary` 系列」——按字面写会取到空值。存在裸名的是：``--color-danger`, `--color-link`, `--color-success`, `--color-warning``。

## 6. 中性语义层（亮暗双列）

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--color-bg-1` | 裸值 | `#ffffff` | `（未随主题切换）` | 页面画布背景（一级背景） | | `--color-neutral-10` | rgb(var) | `#1F1F1F` | `（未随主题切换）` | 中性色阶别名（第 10 档，等价 gray-10） |
| `--color-bg-2` | 裸值 | `#ffffff` | `（未随主题切换）` | 一级容器背景：卡片、面板、表格主体、内容区 | | `--color-neutral-2` | rgb(var) | `#F2F2F2` | `（未随主题切换）` | 中性色阶别名（第 2 档，等价 gray-2） |
| `--color-bg-3` | 裸值 | `#ffffff` | `（未随主题切换）` | 二级容器背景：更深一层的嵌套区、hover 行底 | | `--color-neutral-3` | rgb(var) | `#E5E5E5` | `（未随主题切换）` | 中性色阶别名（第 3 档，等价 gray-3） |
| `--color-bg-4` | 裸值 | `#ffffff` | `（未随主题切换）` | 三级容器背景：更高对比填充面 | | `--color-neutral-4` | rgb(var) | `#C9C9C9` | `（未随主题切换）` | 中性色阶别名（第 4 档，等价 gray-4） |
| `--color-bg-5` | 裸值 | `#ffffff` | `（未随主题切换）` | 浮层背景：下拉面板、Tooltip 浅色浮层 | | `--color-neutral-5` | rgb(var) | `#A9A9A9` | `（未随主题切换）` | 中性色阶别名（第 5 档，等价 gray-5） |
| `--color-bg-popup` | 别名 | `#ffffff` | `（未随主题切换）` | 弹层通用背景（等价 bg-5） | | `--color-neutral-6` | rgb(var) | `#868686` | `（未随主题切换）` | 中性色阶别名（第 6 档，等价 gray-6） |
| `--color-bg-white` | 裸值 | `#ffffff` | `（未随主题切换）` | 恒定白色底（不随主题反转的组件内白） | | `--color-neutral-7` | rgb(var) | `#6B6B6B` | `（未随主题切换）` | 中性色阶别名（第 7 档，等价 gray-7） |
| `--color-black` | 裸值 | `#000000` | `（未随主题切换）` | 纯黑（不随主题反转） | | `--color-neutral-8` | rgb(var) | `#4E4E4E` | `（未随主题切换）` | 中性色阶别名（第 8 档，等价 gray-8） |
| `--color-border` | rgb(var) | `#E5E5E5` | `（未随主题切换）` | 默认边框别名（= border-2） | | `--color-neutral-9` | rgb(var) | `#2B2B2B` | `（未随主题切换）` | 中性色阶别名（第 9 档，等价 gray-9） |
| `--color-border-1` | rgb(var) | `#F2F2F2` | `（未随主题切换）` | 最浅边框：分割线 | | `--color-secondary` | rgb(var) | `#F2F2F2` | `（未随主题切换）` | 次级按钮底色（gray-2） |
| `--color-border-2` | rgb(var) | `#E5E5E5` | `（未随主题切换）` | 默认边框：输入框、卡片描边 | | `--color-secondary-active` | rgb(var) | `#C9C9C9` | `（未随主题切换）` | 次级按钮按下底 |
| `--color-border-3` | rgb(var) | `#C9C9C9` | `（未随主题切换）` | 中边框：hover/强调边框 | | `--color-secondary-disabled` | rgb(var) | `#F7F7F7` | `（未随主题切换）` | 次级按钮禁用底 |
| `--color-border-4` | rgb(var) | `#868686` | `（未随主题切换）` | 深边框：最高强调描边 | | `--color-secondary-hover` | rgb(var) | `#E5E5E5` | `（未随主题切换）` | 次级按钮 hover 底 |
| `--color-fill-1` | rgb(var) | `#F7F7F7` | `（未随主题切换）` | 最浅填充：hover 底色、表头/标签浅灰面 | | `--color-text-1` | rgb(var) | `#1F1F1F` | `（未随主题切换）` | 最高层级文字色：标题与正文默认色 |
| `--color-fill-2` | rgb(var) | `#F2F2F2` | `（未随主题切换）` | 浅填充：表头底、骨架屏底、输入 disabled 底 | | `--color-text-2` | rgb(var) | `#4E4E4E` | `（未随主题切换）` | 次级文字色：普通描述、表头、标签 |
| `--color-fill-3` | rgb(var) | `#E5E5E5` | `（未随主题切换）` | 中填充：选中底色、激活槽位 | | `--color-text-3` | rgb(var) | `#868686` | `（未随主题切换）` | 第三级文字：次要信息、辅助说明、时间戳 |
| `--color-fill-4` | rgb(var) | `#C9C9C9` | `（未随主题切换）` | 深填充：强调槽位、滚动滑块的加厚态 | | `--color-text-4` | rgb(var) | `#C9C9C9` | `（未随主题切换）` | 禁用态文字 |
| `--color-neutral-1` | rgb(var) | `#F7F7F7` | `（未随主题切换）` | 中性色阶别名（第 1 档，等价 gray-1） | | `--color-white` | 裸值 | `#ffffff` | `（未随主题切换）` | 纯白（不随主题反转） |

## 7. 别名与兼容层（已纠偏）

| 别名 | 实际解析到 | 等价值 | 陷阱 |
| --- | --- | --- | --- |
| `--radius-md` | `var(--border-radius-medium)` | `4px` | 已修正为名值对齐 → medium(4px)。此前指 large(8px)，名值错一档 |
| `--radius-sm` | `var(--border-radius-small)` | `2px` | 已修正为名值对齐 → small(2px)。此前指 medium(4px)，名值错一档 |

间距已收敛为**单一体系** `--spacing-none` / `--spacing-1..22`（组件库口径，2px 起步）。
原 4px 基的 `--space-1..16` 兼容别名经 2026-10-26 拍板退役：全仓库 0 处消费、与 `--spacing-*` 语义重复。
新代码不得再引入第二套间距；`tokens.md` §10 R-2 已写明该约束。

## 8. 其余具名 token（全部从真源读出）

### 圆角 border-radius

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--border-radius-circle` | 其它 | `50%` | `（未随主题切换）` | 50% 圆形：头像、状态圆点、圆形图标按钮 | | `--border-radius-none` | 其它 | `0` | `（未随主题切换）` | 0 圆角：贴边元素、表格单元格 |
| `--border-radius-large` | 其它 | `8px` | `（未随主题切换）` | 8px 大档：卡片、面板、模态内区块、页面阶段区 | | `--border-radius-small` | 其它 | `2px` | `（未随主题切换）` | 2px：最小控件（Checkbox 内衬、Tag 描边细节） |
| `--border-radius-medium` | 其它 | `4px` | `（未随主题切换）` | 4px 默认档：按钮、输入框、下拉项、小卡片 | | `--border-radius-xl` | 其它 | `12px` | `（未随主题切换）` | 12px 高档：Modal 面板等大容器 |

### 兼容别名（陷阱层）

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--radius-md` | 别名 | `4px` | `（未随主题切换）` | 兼容别名 = border-radius-medium（4px） | | `--radius-sm` | 别名 | `2px` | `（未随主题切换）` | 兼容别名 = border-radius-small（2px） |

### 阴影 shadow

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--shadow-none` | 其它 | `none` | `（未随主题切换）` | 无投影 | | `--shadow2-left` | 其它 | `-4px 0 10px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 中投影·left方向（0 0 5/10/20px 黑 10% 的第 2 档） |
| `--shadow-special` | 其它 | `0 0 1px rgba(0, 0, 0, 0.3)` | `（未随主题切换）` | 1px 特殊微描影（贴合边界的极轻抬起） | | `--shadow2-right` | 其它 | `4px 0 10px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 中投影·right方向（0 0 5/10/20px 黑 10% 的第 2 档） |
| `--shadow1-center` | 其它 | `0 0 5px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 轻投影·center方向（0 0 5/10/20px 黑 10% 的第 1 档） | | `--shadow2-up` | 其它 | `0 -4px 10px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 中投影·up方向（0 0 5/10/20px 黑 10% 的第 2 档） |
| `--shadow1-down` | 其它 | `0 2px 5px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 轻投影·down方向（0 0 5/10/20px 黑 10% 的第 1 档） | | `--shadow3-center` | 其它 | `0 0 20px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 重投影·center方向（0 0 5/10/20px 黑 10% 的第 3 档） |
| `--shadow1-left` | 其它 | `-2px 0 5px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 轻投影·left方向（0 0 5/10/20px 黑 10% 的第 1 档） | | `--shadow3-down` | 其它 | `0 8px 20px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档） |
| `--shadow1-right` | 其它 | `2px 0 5px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 轻投影·right方向（0 0 5/10/20px 黑 10% 的第 1 档） | | `--shadow3-left` | 其它 | `-8px 0 20px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 重投影·left方向（0 0 5/10/20px 黑 10% 的第 3 档） |
| `--shadow1-up` | 其它 | `0 -2px 5px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 轻投影·up方向（0 0 5/10/20px 黑 10% 的第 1 档） | | `--shadow3-right` | 其它 | `8px 0 20px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 重投影·right方向（0 0 5/10/20px 黑 10% 的第 3 档） |
| `--shadow2-center` | 其它 | `0 0 10px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 中投影·center方向（0 0 5/10/20px 黑 10% 的第 2 档） | | `--shadow3-up` | 其它 | `0 -8px 20px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 重投影·up方向（0 0 5/10/20px 黑 10% 的第 3 档） |
| `--shadow2-down` | 其它 | `0 4px 10px rgba(0, 0, 0, 0.1)` | `（未随主题切换）` | 中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档） | |  | | | | |  |

### 动效-时长

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--transition-duration-1` | 其它 | `0.1s` | `（未随主题切换）` | 0.1s 微过渡 | | `--transition-duration-4` | 其它 | `0.4s` | `（未随主题切换）` | 0.4s 长过渡 |
| `--transition-duration-2` | 其它 | `0.2s` | `（未随主题切换）` | 0.2s 短过渡 | | `--transition-duration-5` | 其它 | `0.5s` | `（未随主题切换）` | 0.5s 最长过渡 |
| `--transition-duration-3` | 其它 | `0.3s` | `（未随主题切换）` | 0.3s 中过渡 | |  | | | | |  |

### 动效-缓动

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--transition-timing-function-accelerate` | 其它 | `cubic-bezier(0.26, 0, 0.6, 0.2)` | `（未随主题切换）` | 加速曲线（退场） | | `--transition-timing-function-overshoot` | 其它 | `cubic-bezier(0.3, 1.3, 0.3, 1)` | `（未随主题切换）` | 过冲曲线 |
| `--transition-timing-function-decelerate` | 其它 | `cubic-bezier(0.4, 0.8, 0.74, 1)` | `（未随主题切换）` | 减速曲线（进场） | | `--transition-timing-function-spring` | 其它 | `cubic-bezier(0.34, 1.56, 0.64, 1)` | `（未随主题切换）` | 弹性曲线（过冲≈10%） |
| `--transition-timing-function-linear` | 其它 | `cubic-bezier(0, 0, 1, 1)` | `（未随主题切换）` | 匀速曲线 | | `--transition-timing-function-standard` | 其它 | `cubic-bezier(0.34, 0.69, 0.1, 1)` | `（未随主题切换）` | 标准曲线（默认） |

### 层级 z-index

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--z-index-affix` | 其它 | `999` | `（未随主题切换）` | 层级档位（999） | | `--z-index-modal` | 其它 | `1001` | `（未随主题切换）` | 层级档位（1001） |
| `--z-index-drawer` | 其它 | `1001` | `（未随主题切换）` | 层级档位（1001） | | `--z-index-notification` | 其它 | `1003` | `（未随主题切换）` | 层级档位（1003） |
| `--z-index-image-preview` | 其它 | `1001` | `（未随主题切换）` | 层级档位（1001） | | `--z-index-popup` | 其它 | `1000` | `（未随主题切换）` | 层级档位（1000） |
| `--z-index-message` | 其它 | `1003` | `（未随主题切换）` | 层级档位（1003） | |  | | | | |  |

### 字号/行高/字体族

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--code-family` | 其它 | `Consolas, Menlo` | `（未随主题切换）` | 等宽字体栈（Consolas/Menlo） | | `--font-size-display-1` | 其它 | `36px` | `（未随主题切换）` | 36px 展示字 |
| `--font-family` | 其它 | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"` | `（未随主题切换）` | 全局字体族栈（系统字体栈 · 无 Web Font） | | `--font-size-display-2` | 其它 | `48px` | `（未随主题切换）` | 48px 大展示字 |
| `--font-size-body` | 其它 | `14px` | `（未随主题切换）` | 14px 基准别名 | | `--font-size-display-3` | 其它 | `56px` | `（未随主题切换）` | 56px 特大展示字 |
| `--font-size-body-1` | 其它 | `12px` | `（未随主题切换）` | 12px 辅助文字 | | `--font-size-title-1` | 其它 | `16px` | `（未随主题切换）` | 16px 小标题 |
| `--font-size-body-2` | 其它 | `13px` | `（未随主题切换）` | 13px 次级正文 | | `--font-size-title-2` | 其它 | `20px` | `（未随主题切换）` | 20px 标题 |
| `--font-size-body-3` | 其它 | `14px` | `（未随主题切换）` | 14px 正文基准 | | `--font-size-title-3` | 其它 | `24px` | `（未随主题切换）` | 24px 一级标题 |
| `--font-size-caption` | 其它 | `12px` | `（未随主题切换）` | 12px 注释 | | `--line-height-base` | 其它 | `1.5715` | `（未随主题切换）` | 基准行高 1.5715 |

### 数据可视化

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--color-data-1` | rgb(var) | `#6692F9` | `（未随主题切换）` | 图表/数据可视化配色序列第 1 色（多色板轮询编排） | | `--color-data-4` | rgb(var) | `#5AC262` | `（未随主题切换）` | 图表/数据可视化配色序列第 4 色（多色板轮询编排） |
| `--color-data-2` | rgb(var) | `#F76560` | `（未随主题切换）` | 图表/数据可视化配色序列第 2 色（多色板轮询编排） | | `--color-data-5` | rgb(var) | `#14C9C9` | `（未随主题切换）` | 图表/数据可视化配色序列第 5 色（多色板轮询编排） |
| `--color-data-3` | rgb(var) | `#FF9A2E` | `（未随主题切换）` | 图表/数据可视化配色序列第 3 色（多色板轮询编排） | |  | | | | |  |

### 滚动条 / 头像底色

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--avatar-bg-1` | 裸值 | `#E57470` | `（未随主题切换）` | 字符/成员头像底色第 1 号（按成员序号取模循环分配） | | `--avatar-bg-6` | 裸值 | `#47C2C4` | `（未随主题切换）` | 字符/成员头像底色第 6 号（按成员序号取模循环分配） |
| `--avatar-bg-2` | 裸值 | `#E88B4D` | `（未随主题切换）` | 字符/成员头像底色第 2 号（按成员序号取模循环分配） | | `--avatar-bg-7` | 裸值 | `#4C93D4` | `（未随主题切换）` | 字符/成员头像底色第 7 号（按成员序号取模循环分配） |
| `--avatar-bg-3` | 裸值 | `#DCAB35` | `（未随主题切换）` | 字符/成员头像底色第 3 号（按成员序号取模循环分配） | | `--scrollbar-size` | 其它 | `6px` | `（未随主题切换）` | 细滚动条宽度（overlay 风格 6px） |
| `--avatar-bg-4` | 裸值 | `#A2C143` | `（未随主题切换）` | 字符/成员头像底色第 4 号（按成员序号取模循环分配） | | `--scrollbar-thumb-bg` | 裸值 | `rgba(0, 0, 0, 0.16)` | `（未随主题切换）` | 滚动条滑块底色 |
| `--avatar-bg-5` | 裸值 | `#67B85D` | `（未随主题切换）` | 字符/成员头像底色第 5 号（按成员序号取模循环分配） | | `--scrollbar-thumb-bg-hover` | 裸值 | `rgba(0, 0, 0, 0.16)` | `（未随主题切换）` | 滚动条滑块 hover 底色 |

### 间距 spacing

| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--spacing-1` | 其它 | `2px` | `（未随主题切换）` | 间距档位 1：2px 步进体系第 1 档 | | `--spacing-2` | 其它 | `4px` | `（未随主题切换）` | 间距档位 2：2px 步进体系第 2 档 |
| `--spacing-10` | 其它 | `32px` | `（未随主题切换）` | 间距档位 10：2px 步进体系第 10 档 | | `--spacing-20` | 其它 | `96px` | `（未随主题切换）` | 间距档位 20：2px 步进体系第 20 档 |
| `--spacing-11` | 其它 | `36px` | `（未随主题切换）` | 间距档位 11：2px 步进体系第 11 档 | | `--spacing-21` | 其它 | `100px` | `（未随主题切换）` | 间距档位 21：2px 步进体系第 21 档 |
| `--spacing-12` | 其它 | `40px` | `（未随主题切换）` | 间距档位 12：2px 步进体系第 12 档 | | `--spacing-22` | 其它 | `120px` | `（未随主题切换）` | 间距档位 22：2px 步进体系第 22 档 |
| `--spacing-13` | 其它 | `48px` | `（未随主题切换）` | 间距档位 13：2px 步进体系第 13 档 | | `--spacing-3` | 其它 | `6px` | `（未随主题切换）` | 间距档位 3：2px 步进体系第 3 档 |
| `--spacing-14` | 其它 | `56px` | `（未随主题切换）` | 间距档位 14：2px 步进体系第 14 档 | | `--spacing-4` | 其它 | `8px` | `（未随主题切换）` | 间距档位 4（8px）：默认间隙——主按钮左右内边距、表单项纵向间距、卡片区块间距离 |
| `--spacing-15` | 其它 | `60px` | `（未随主题切换）` | 间距档位 15：2px 步进体系第 15 档 | | `--spacing-5` | 其它 | `10px` | `（未随主题切换）` | 间距档位 5：2px 步进体系第 5 档 |
| `--spacing-16` | 其它 | `64px` | `（未随主题切换）` | 间距档位 16：2px 步进体系第 16 档 | | `--spacing-6` | 其它 | `12px` | `（未随主题切换）` | 间距档位 6：2px 步进体系第 6 档 |
| `--spacing-17` | 其它 | `72px` | `（未随主题切换）` | 间距档位 17：2px 步进体系第 17 档 | | `--spacing-7` | 其它 | `16px` | `（未随主题切换）` | 间距档位 7：2px 步进体系第 7 档 |
| `--spacing-18` | 其它 | `80px` | `（未随主题切换）` | 间距档位 18：2px 步进体系第 18 档 | | `--spacing-8` | 其它 | `20px` | `（未随主题切换）` | 间距档位 8：2px 步进体系第 8 档 |
| `--spacing-19` | 其它 | `84px` | `（未随主题切换）` | 间距档位 19：2px 步进体系第 19 档 | | `--spacing-9` | 其它 | `24px` | `（未随主题切换）` | 间距档位 9：2px 步进体系第 9 档 |

## 9. 交叉校验结论

| 检查项 | 结果 |
| --- | --- |
| 亮色 130 阶：本投影 vs 真源 | 逐格读出，**恒等**（生成物不引入抄写误差） |
| `tokens.md` / `CECoder-DESIGN.md` / `docs/` 副本 vs 真源 | 由 `scripts/token-parity.py` 校验，当前 **0 差异** |
| `templates/_shared/tokens.css`（= build.py 声明的 colors_and_type.css 副本） | 收敛后 **0 差异**；补齐 27 个缺失变量、纠正 22 处异值 |
| `CECoder-DESIGN.md` ↔ `docs/CECoder-DESIGN.md` | 字节一致（parity 脚本会重同步） |
| 阴影方向变体 | 文档称 9 方向/层（27 个），真源只有 5 方向/层（15 个）：缺四角 12 个 |
| `--shadow2-down` | 三方曾不一致（文档/模板 `0 8px 20px rgba(31,41,55,.10)` vs 真源 `0 4px 10px rgba(0,0,0,.1)`）；按「以 `components.css` 实现为准」的口径，已统一为真源值 |

## 10. 幻影 token（文档声称、实现层不存在，**不可使用**）

| token 模式 | 文档声明 | 实现层 | 影响 |
| --- | --- | --- | --- |
| `--font-weight-100..900` | tokens.md 有 9 档枚举 | **0 个变量** | 字重只能写数字或用 `.type-*` 类 |
| `--opacity-none..10` | tokens.md 有 11 档 | **0 个变量** | 遮罩透明度实际写死在 rgba 里 |
| `--size-1..29` | tokens.md 声明 `4px×n` 阶梯 | **0 个变量** | 组件高度实际来自 `CECoder-DESIGN.md` 各组件 `heights` |
| `--transition-duration-loading` | tokens.md §7.1 声明 1s 加载循环 | **0 个变量**（仅有 `-1..-5`） | loading 动画时长只能写死 |

v1 把这三类标成 `D`（推导可用）并列了 49 行表格，属实质错误：它们只存在于 tokens.md 的散文里。

## 11. 实现层有、但语义真源未登记的 token（0 个）

判据口径：对照 `token-semantics.json` 逐条 usage（非按名搜索 tokens.md 文本）。任何 token 缺语义描述都会在这里亮红，并由 `harness.py ai-semantics` 段阻断交付。

（无）

## 12. 修订后的 Gaps（只留真缺口）

| ID | 缺口 | 类型 | 动作 |
| --- | --- | --- | --- |
| G-01 | ~~暗色 12 板无值~~ | 撤销 | 真源齐备，本投影 §4 已收录 |
| G-17 | ~~暗色语义层未登记~~ | 撤销 | 真源暗色域 44 个变量已收录 §6 |
| G-03 | ~~`color-*-light-1..4` 无值~~ | 部分撤销 | primary 齐 1..4；其余角色仅 1..2 |
| G-04 | ~~数据色序只有 5 个~~ | 改判 | 真源确实只有 `--color-data-1..5`；`CECoder-DESIGN.md` 写了 20 个值却无变量 → 后 15 位仍在，且**声明与实现脱节** |
| G-05 | 阴影四角变体缺失 | 改判为 12 个 | 四角向（left-up 等）真源无，文档称有 |
| G-19 | 功能色阶不对称 | 新增 | success/danger 仅 5/6，link 仅 6 → 「红色降两级」无 token 可用，只能写死 hex（违反 R-1） |
| G-20 | `--color-primary` 裸名不存在 | 新增 | R-1 表述与真源冲突，改 R-1 或补变量 |
| G-21 | ~~`--radius-sm/md` 名值错一档~~ | **已修** | 2026-10-26 拍板：改指同名档位（sm→2px、md→4px），真源与模板副本已同步，全仓库 0 处消费故无视觉影响 |
| G-22 | ~~双间距体系并存~~ | **已修** | 2026-10-26 拍板：保留组件库口径 `--spacing-*`，`--space-*` 退役；parity 现已会把真源退役变量从副本摘除 |
| G-23 | 22 个裸值 token 不参与主题切换 | 新增 | 暗色下仍为亮色值，需逐个决定是否进暗色域 |
| G-24 | 幻影 token | 新增 | `--font-weight-*` / `--opacity-*` / `--size-*` 补进真源或从文档删除 |
| G-14 | `duration-4/5`、`overshoot`、`spring` 与 `craft.md` 冲突 | 保留 | 划定授权场景 |
| G-11 | modal/drawer/image-preview 同 1001 | 保留 | 且 tooltip/popover=1000 **低于** modal → Modal 内 Tooltip 被盖 |
| G-25 | `prefers-reduced-motion` / `grid-template` 在全部 CSS 中 0 命中 | 新增 | `a11y.md §6` 与 24 栏栅格目前无实现承载 |
| G-26 | 触控目标最小尺寸全系统无规范 | 新增 | 补 `a11y.md` |
| G-27 | 13 个 class 选择器在全仓 218 个 html 中 0 命中 | 新增 | `colors_and_type.css`：`.type-display-1..3` / `.type-title-1..3` / `.type-body-1..3` / `.type-caption`（10 个）+ `.scroll-fade` / `.scroll-fade-x`；`components.css`：`.cecoder-layout-footer`。文字层排版实际靠 `--font-*` token 承载，这套 utility class 无人声明也无人消费 → 要么在 `tokens.md`/文档里声明为公开 API 并给出用法，要么从真源删除 |

## 13. 复现方式

```bash
python3 scripts/gen-design-projection.py   # 再生本文件与 design-tokens.json
python3 scripts/token-parity.py            # 校验各副本与真源一致
python3 scripts/token-parity.py --write    # 单向修复（真源 → 副本，绝不反向）
python3 scripts/health-check.py            # 目录级链接/口径检查
```
