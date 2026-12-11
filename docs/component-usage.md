---
do_not_edit: true
generated_by: scripts/gen-component-usage.py
regenerate: python3 scripts/gen-component-usage.py
authority: 唯一正源是 components/{slug}.json（本文件是其派生呈现层，冲突以契约为准）
freshness_gate: python3 scripts/health-check.py（O 项）
---

# 组件使用说明（派生渲染，71 个组件）

> 本文件**不要手改**：内容全部来自组件契约 + `token-semantics.json` + `element-index.json`。
> agent 按需取用更省上下文：`python3 scripts/asset-lookup.py --doc <slug>`（同一段渲染，零存储副本）。
> 动手前先查：`python3 scripts/asset-lookup.py "<元素中文措辞>"`（SKILL.md 硬规则 7）。

## 目录

| 组件 | 分类 | 有 DSL emitter |
| --- | --- | --- |
| `button` | general | ✅ |
| `icon` | general | — |
| `typography` | general | — |
| `divider` | general | — |
| `grid` | general | — |
| `space` | general | — |
| `link` | general | — |
| `layout` | layout | — |
| `affix` | navigation | — |
| `anchor` | navigation | — |
| `breadcrumb` | navigation | — |
| `dropdown` | navigation | — |
| `menu` | navigation | — |
| `page-header` | navigation | ✅ |
| `pagination` | navigation | — |
| `steps` | navigation | — |
| `tabs` | navigation | ✅ |
| `auto-complete` | data-entry | — |
| `cascader` | data-entry | — |
| `checkbox` | data-entry | ✅ |
| `color-picker` | data-entry | — |
| `date-picker` | data-entry | ✅ |
| `form` | data-entry | ✅ |
| `input` | data-entry | ✅ |
| `input-number` | data-entry | — |
| `input-tag` | data-entry | — |
| `mentions` | data-entry | — |
| `radio` | data-entry | ✅ |
| `rate` | data-entry | — |
| `select` | data-entry | ✅ |
| `slider` | data-entry | — |
| `switch` | data-entry | ✅ |
| `time-picker` | data-entry | — |
| `transfer` | data-entry | — |
| `tree-select` | data-entry | — |
| `upload` | data-entry | — |
| `verification-code` | data-entry | — |
| `avatar` | data-display | — |
| `badge` | data-display | — |
| `calendar` | data-display | — |
| `card` | data-display | ✅ |
| `carousel` | data-display | — |
| `collapse` | data-display | — |
| `comment` | data-display | — |
| `descriptions` | data-display | — |
| `empty` | data-display | — |
| `image` | data-display | — |
| `list` | data-display | — |
| `popover` | data-display | — |
| `progress` | data-display | — |
| `skeleton` | data-display | — |
| `statistic` | data-display | ✅ |
| `table` | data-display | ✅ |
| `tag` | data-display | ✅ |
| `timeline` | data-display | — |
| `tooltip` | data-display | — |
| `tree` | data-display | — |
| `alert` | feedback | — |
| `drawer` | feedback | ✅ |
| `message` | feedback | — |
| `modal` | feedback | ✅ |
| `notification` | feedback | — |
| `popconfirm` | feedback | — |
| `result` | feedback | — |
| `spin` | feedback | — |
| `back-top` | other | — |
| `config-provider` | other | — |
| `portal` | other | — |
| `resize-box` | other | — |
| `trigger` | other | — |
| `watermark` | other | — |

---

### `button` — Button

- **是什么**：触发即时操作的按钮，覆盖主/次/描边/虚线/文本五档视觉层级与四种尺寸。
- **分类/覆盖**：general ｜ covered
- **PRD 里长这样（识别）**：按钮；操作按钮；提交；确认；新建；保存；CTA；主操作
- **肉眼特征**：圆角 4px 的填充/描边矩形，高度 24~36px 四档 ／ 蓝色填充白字 = primary；灰底 = secondary；无边框文字 = text
- **易混怎么办**：页面主操作每屏仅一个 primary，其余按 secondary→outline→text 降级 ; 可点击文字跳转用 typography/link，不用 text 按钮伪装链接 ; 带下拉操作的按钮组用 dropdown 收纳
- **变体选择**：
  - `primary`：实心品牌色填充（--color-primary-6） → 用于 页面主操作（CTA），每屏至多一个
  - `secondary`：白色表面填充（--color-bg-5）+ 浅投影（0 1px 2px rgba(15,23,42,.04)） → 用于 与主操作同组的次要操作
  - `outline`：透明底 + 主题色描边 → 用于 卡片内等需弱化边框强调的独立操作
  - `dashed`：虚线边框（--color-border-2/3），低强调 → 用于 添加/上传等次要创建操作
  - `text`：无边框无底色，仅主题色文字（--color-primary-6） → 用于 表格行内等低层级操作
- **必须实现的状态**：default, hover, active, focus, disabled, loading
- **使用要点**：主操作（primary）每屏仅一个 | 同组操作按 primary → secondary → outline → text 降级 | loading 时以 Loading 图标替代内容并禁用点击 | 文案用短动词直述动作，避免长句
- **禁止臆造**：不虚构圆角/胶囊等额外 shape 变体（源启仅 square/circle） | 不新增第五档之外的颜色变体 | 不为 text 变体杜撰 hover 下划线
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-5`（主色/弧蓝第 5 档（底层 cecoderblue））；`--color-primary-7`（主色/弧蓝第 7 档（底层 cecoderblue））；`--color-secondary`（次级按钮底色（gray-2））；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-bg-3`（二级容器背景：更深一层的嵌套区、hover 行底）；`--color-bg-4`（三级容器背景：更高对比填充面）；`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Enter: 触发点击 ; Space: 触发点击 ; Tab: 焦点进入/移出
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-button.html` ｜ **契约**：`components/button.json`

### `icon` — Icon

- **是什么**：2000+ 线性 SVG 图标集合，尺寸 12~48px，颜色继承 currentColor，支持 spin 旋转。
- **分类/覆盖**：general ｜ covered
- **PRD 里长这样（识别）**：图标；icon；线性图标
- **肉眼特征**：12~48px 线性 SVG，颜色继承文字色 currentColor
- **易混怎么办**：只能用源启图标资产，禁止 Lucide/Heroicons/自造 SVG（SKILL.md 硬规则 3） ; 缺图标时标注待补，不近似替代
- **变体选择**：
  - `line`：线性描边风格（默认形态） → 用于 常规界面图标
  - `filled`：实心填充形态（按图标实际提供） → 用于 强调/选中等需要更重视觉的场景
  - `iconfont`：IconFont 自定义字体图标 → 用于 接入 iconfont.cn 私有图标库
- **必须实现的状态**：default, loading
- **使用要点**：装饰图标一律 aria-hidden | 语义图标提供 aria-label 或由邻近文本表达 | 尺寸用 12/16/24/32 预设保持节奏 | 颜色随语义使用 currentColor
- **禁止臆造**：不虚构图标数量或新增风格变体 | 不为装饰图标杜撰悬停/焦点态 | 不将 Icon 直接当交互组件（点击须外包 button/link）
- **常用 Token**：`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-text-4`（禁用态文字）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-icon.html` ｜ **契约**：`components/icon.json`

### `typography` — Typography

- **是什么**：文本排版体系：Text/Title(h1-6)/Paragraph，支持加粗、禁用、省略（单行+多行）、复制与行内编辑。
- **分类/覆盖**：general ｜ new
- **PRD 里长这样（识别）**：文本；段落；标题文字；省略号；可复制文本；行内编辑
- **肉眼特征**：带省略/复制/编辑行为的文字块
- **易混怎么办**：普通静态文字用 .type-* 类 + --color-text-*；需要省略/复制/编辑才上 typography
- **变体选择**：
  - `text`：Text 行内文本（span），支持 type 语义色 → 用于 普通/辅助/成功/错误等语义文本
  - `title`：Title 标题，heading 属性控制 h1~h6 → 用于 页面与区块标题层级
  - `paragraph`：Paragraph 段落（div），可配省略展开 → 用于 正文段落与长文本
- **必须实现的状态**：default, hover, focus, disabled
- **使用要点**：标题层级用 heading 1-6 对齐信息结构 | 省略须配合宽度约束与提示（title/tooltip） | 复制与编辑操作提供成功反馈 | 正文不小于 14px（--font-size-body-1）
- **禁止臆造**：不虚构 heading 1-6 之外的标题层级 | 不杜撰 ellipsis 行数上限 | 不为 Text 增加标题语义
- **常用 Token**：`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-text-4`（禁用态文字）；`--color-link-6`（链接/弧蓝第 6 档（底层 cecoderblue））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-border-2`（默认边框：输入框、卡片描边） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 移动到可编辑文本/复制按钮 ; Enter: 编辑态确认提交（onEnd） ; Esc: 编辑态取消 ; Tab: 离开编辑态
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-typography.html` ｜ **契约**：`components/typography.json`

### `divider` — Divider

- **是什么**：区隔内容的分割线：水平/垂直两种方向，可携带文字（orientation 左/中/右）。
- **分类/覆盖**：general ｜ new
- **PRD 里长这样（识别）**：分割线；分隔
- **肉眼特征**：通栏 1px 横线（可带居中文字）或竖线
- **易混怎么办**：区块留白能解决的分隔优先用间距，不滥加线条；边框线走 --color-border-1
- **变体选择**：
  - `horizontal`：水平分割线（默认，无文字） → 用于 区块/列表间分隔
  - `vertical`：垂直分割线（行内） → 用于 行内元素竖向分隔
  - `with-text`：带文字水平线，orientation=left/center/right 控制位置 → 用于 分组标题式分隔
- **必须实现的状态**：default, empty
- **使用要点**：相邻同层级内容间使用，避免过度分割 | 带文字时用 orientation 明确文字位置 | 行内分隔用 vertical 并设置高度 | 不用分割线表达关联语义
- **禁止臆造**：不虚构 dashed/渐变等额外变体（源启仅 horizontal/vertical） | 不为 vertical 杜撰带文字形态 | 不新增分割线动画
- **常用 Token**：`--color-border-1`（最浅边框：分割线）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--spacing-2`（间距档位 2：2px 步进体系第 2 档）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-divider.html` ｜ **契约**：`components/divider.json`

### `grid` — Grid

- **是什么**：24 栅格响应式布局：Row/Col，支持 gutter/offset/order 与 xs~xxl 六档断点。
- **分类/覆盖**：general ｜ new
- **PRD 里长这样（识别）**：栅格；分栏；多列布局；响应式列
- **肉眼特征**：24 列 Row/Col 切分
- **易混怎么办**：卡片区块容器用 card；按钮组等差排列用 space；仅列切分用 grid
- **变体选择**：
  - `row`：Row 行容器（flex） → 用于 栅格行包裹
  - `col`：Col 列（span 0~24） → 用于 行内列划分
  - `responsive-col`：Col 断点属性 xs/sm/md/lg/xl/xxl → 用于 响应式重排
- **必须实现的状态**：default, empty
- **使用要点**：行内 span 合计 ≤24 | 间距用 gutter 而非子元素 margin | 断点从 xs 起逐级覆盖：<576/≥576/≥768/≥992/≥1200/≥1600 | 布局与语义分离，容器不承载内容角色
- **禁止臆造**：不虚构 12 栅格或 push/pull（源启用 offset/order） | 不新增断点档位 | 不为栅格杜撰交互态
- **键盘**：无键盘交互（纯布局）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-grid.html` ｜ **契约**：`components/grid.json`

### `space` — Space

- **是什么**：统一间距的水平/垂直容器，支持对齐、换行与 split 分隔符。
- **分类/覆盖**：general ｜ new
- **PRD 里长这样（识别）**：间距容器；按钮组排列；统一间隙
- **肉眼特征**：不渲染自身外观，只控制子项间隙/分隔符
- **易混怎么办**：大区块间距走 --spacing-* token；组件内排列才用 space
- **变体选择**：
  - `horizontal`：水平排列（默认） → 用于 行内一组按钮/标签
  - `vertical`：垂直排列 → 用于 纵向堆叠内容
  - `with-split`：split 分隔符（ReactNode） → 用于 面包屑/步骤式分隔
- **必须实现的状态**：default, empty
- **使用要点**：成组操作按钮用 Space 统一间距 | 复杂 flex 布局（grow/shrink）用 Grid 而非 Space | 分隔符用 split 保持间距一致 | 大段内容堆叠用 vertical
- **禁止臆造**：不虚构 inline/block 模式（源启无） | 不为 Space 子项杜撰 flex 能力 | 不新增间距档位
- **常用 Token**：`--spacing-1`（间距档位 1：2px 步进体系第 1 档）；`--spacing-2`（间距档位 2：2px 步进体系第 2 档）；`--spacing-4`（间距档位 4（8px）：默认间隙——主按钮左右内边距、表单项纵向间距、卡片区块间距离）；`--spacing-6`（间距档位 6：2px 步进体系第 6 档）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯布局）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-space.html` ｜ **契约**：`components/space.json`

### `link` — Link

- **是什么**：页面内/外部跳转的文本链接，支持悬停、禁用与前置图标。
- **分类/覆盖**：general ｜ new
- **PRD 里长这样（识别）**：链接；超链接；跳转文字
- **肉眼特征**：蓝字（--color-link-6）文本，hover 提亮
- **易混怎么办**：触发系统动作（提交/删除）用 button 的 text 变体；跳转才用链接
- **变体选择**：
  - `default`：默认链接（--color-link-6） → 用于 站内/站外跳转
  - `with-icon`：带前置图标（icon 属性） → 用于 下载/外链等语义动作
  - `hoverable-off`：hoverable=false 关闭悬停态 → 用于 静态引用场景
- **必须实现的状态**：default, hover, active, focus, disabled
- **使用要点**：仅用于真实跳转（有 href） | 纯动作用 Button text 变体而非 Link | 文案简洁直述目标 | disabled 时从视觉与语义双重禁用
- **禁止臆造**：不虚构默认常驻下划线（默认仅 hover 显示） | 不为纯动作杜撰 href | 不新增链接风格变体（如按钮式链接）
- **常用 Token**：`--color-link-6`（链接/弧蓝第 6 档（底层 cecoderblue））；`--color-link-5`（链接/弧蓝第 5 档（底层 cecoderblue））；`--color-link-7`（链接/弧蓝第 7 档（底层 cecoderblue））；`--color-link-1`（链接/弧蓝第 1 档（底层 cecoderblue））；`--color-text-4`（禁用态文字）；`--transition-duration-1`（0.1s 微过渡）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 进入焦点 ; Enter: 触发导航（原生 <a>） ; Shift+Tab: 移出焦点
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-link.html` ｜ **契约**：`components/link.json`

### `layout` — Layout

- **是什么**：页面整体布局骨架，由 Header/Sider/Content/Footer 组合支撑页面级结构，Sider 支持折叠与主题切换。
- **分类/覆盖**：layout ｜ mapped
- **PRD 里长这样（识别）**：页面框架；整体布局；侧边栏；顶栏；后台骨架
- **肉眼特征**：Header 48px + Sider 200px + Content 三段结构（patterns.md §1）
- **易混怎么办**：骨架层用 layout + menu 组合；页面内区块分栏用 grid 24 栅格
- **变体选择**：
  - `top`：顶部 Header + 主体 Content 的上下结构 → 用于 通用页面框架，顶部导航 + 内容区
  - `side`：左侧 Sider + 右侧 Content 的左右结构 → 用于 后台管理系统侧边导航布局
  - `mixed`：Header + Sider + Content + Footer 完整组合 → 用于 企业级后台完整框架
  - `sider-collapsible`：Sider 可折叠（collapsible），折叠宽度 collapsedWidth 可配 → 用于 需要收起侧边栏释放内容空间
  - `sider-dark`：Sider 深色主题（theme=dark） → 用于 深色侧边导航强化层级
  - `sider-light`：Sider 浅色主题（theme=light，默认） → 用于 浅色侧边导航，与页面底色一致
- **必须实现的状态**：default, hover, focus
- **使用要点**：Sider 可折叠，配合 onCollapse 受控管理折叠状态 | 设置 breakpoint 实现响应式自动折叠 | Sider theme 支持 dark/light 两种主题 | Header/Sider/Content/Footer 可自由组合，不强制全部使用
- **禁止臆造**：不虚构 Sider 自动展开回弹动画（折叠展开由 collapsed 状态驱动） | 拖拽调整 Sider 宽度由 resize-box 承载（resizeBoxProps / resizeDirections），非 Layout 内建能力 | 不虚构布局注册/持久化能力
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-menu-dark-bg`（暗色菜单背景）；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 依次聚焦折叠触发器及区域内可交互元素 ; Enter/Space: 切换 Sider 折叠/展开
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-layout.html` ｜ **契约**：`components/layout.json`

### `affix` — Affix

- **是什么**：固钉：将内容固定在视口指定位置（默认顶部），页面滚动超过阈值时触发固定，行为包装组件无视觉变体。
- **分类/覆盖**：navigation ｜ new
- **PRD 里长这样（识别）**：吸顶；固定悬浮；滚动置顶
- **肉眼特征**：滚动过阈值后钉在视口边缘，本身不改内容外观
- **易混怎么办**：页面框架的固定 Header 属 layout 骨架，不用 affix；工具条随滚动钉住才用 affix
- **变体选择**：
  - `top`：offsetTop 触发，固定于视口顶部 → 用于 顶部工具栏/筛选条滚动后固定
  - `bottom`：offsetBottom 触发，固定于视口底部 → 用于 底部操作栏/悬浮按钮固定
- **必须实现的状态**：default, active
- **使用要点**：滚动容器为 window 或指定 target 元素 | offsetTop/offsetBottom 二选一或组合使用 | 包裹需固定的内容，不新增视觉样式 | 配合 --z-index-affix 保证固定层不被遮挡
- **禁止臆造**：不虚构 Affix 视觉变体（无内置样式变体） | 不虚构吸底动画或平滑过渡 | 不虚构拖拽/悬浮能力
- **常用 Token**：`--z-index-affix`（层级档位（999））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示包装组件，子内容自身交互透传）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-affix.html` ｜ **契约**：`components/affix.json`

### `anchor` — Anchor

- **是什么**：锚点导航：滚动监听自动高亮当前章节链接，点击平滑滚动定位到页面内目标。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：锚点；章节目录；右侧导航点
- **肉眼特征**：页面侧边章节列表，随滚动高亮
- **易混怎么办**：全站导航用 menu；同级面板用 tabs
- **变体选择**：
  - `vertical`：纵向锚点列表，支持多级 Link 嵌套 → 用于 长文档章节导航，右侧/左侧固定
  - `horizontal`：横向锚点排布 → 用于 顶部横向章节切换
  - `affix`：默认 affix=true，随滚动固定于视口 → 用于 长页面滚动时保持导航可见
- **必须实现的状态**：default, hover, active
- **使用要点**：锚点目标元素需设置 id，href 使用 #id | affix 可关闭，配合自定义容器定位 | 多级章节用嵌套 Link 表达层级 | 滚动容器非 window 时配置 scrollContainer
- **禁止臆造**：不虚构点击展开/收起子链接能力 | 不虚构滚动进度条样式（无内置进度条变体） | 不虚构拖拽定位能力
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--z-index-affix`（层级档位（999））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 依次聚焦锚点链接 ; Enter: 激活链接并平滑滚动至目标锚点 ; Home/End: 跳到第一个/最后一个链接
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-anchor.html` ｜ **契约**：`components/anchor.json`

### `breadcrumb` — Breadcrumb

- **是什么**：面包屑：展示页面层级路径，帮助用户理解当前位置并快速返回上级，当前页不可点击。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：面包屑；层级路径
- **肉眼特征**：“首页 / 列表 / 详情”式文字路径，当前页不可点
- **易混怎么办**：返回上一级用 page-header 的返回按钮；全站导航用 menu
- **变体选择**：
  - `default`：默认样式，分隔符为 / → 用于 标准层级路径展示
  - `custom-separator`：自定义分隔符（separator 支持任意节点） → 用于 视觉风格定制，如使用 > 或图标
  - `ellipsis`：maxCount 超出省略，moreIcon 点击展开剩余项 → 用于 路径层级过多时省略中间项
- **必须实现的状态**：default, hover, current
- **使用要点**：首项一般为首页入口，末项为当前页纯文本 | 层级建议 2~4 级，避免过深 | 可点击项用 href 提供跳转 | 省略场景配置 maxCount + moreIcon
- **禁止臆造**：不虚构面包屑项的内嵌子菜单（省略展开由 moreIcon 弹层实现） | 不虚构拖拽排序项能力 | 不虚构根据路由自动生成路径的能力（需业务维护数据）
- **常用 Token**：`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-link-6`（链接/弧蓝第 6 档（底层 cecoderblue））；`--color-bg-popup`（弹层通用背景（等价 bg-5））；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦可点击的面包屑项 ; Enter: 激活链接项跳转 ; （当前页项不可聚焦、不可点击）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-breadcrumb.html` ｜ **契约**：`components/breadcrumb.json`

### `dropdown` — Dropdown

- **是什么**：下拉菜单：点击/悬停/右键触发的弹出菜单，用于收纳次级操作。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：下拉菜单；更多操作；省略号菜单；右键菜单
- **肉眼特征**：点击/悬停后弹出竖排操作列表
- **易混怎么办**：选择值的选项面板用 select；内容卡片用 popover；二次确认用 popconfirm
- **变体选择**：
  - `hover`：trigger=hover，悬停展开 → 用于 导航/工具栏上的快捷菜单
  - `click`：trigger=click，点击展开（默认） → 用于 操作按钮的下拉动作菜单
  - `contextMenu`：trigger=contextMenu，右键展开 → 用于 表格行/列表项的右键操作菜单
- **必须实现的状态**：default, hover, disabled, selected, expanded
- **使用要点**：动作超过 2 个时用 Dropdown 收纳，保持界面简洁 | trigger 按场景选择：导航用 hover，操作用 click，列表用 contextMenu | 菜单项不宜过多，超长列表建议分页或改用 Select | 禁用项配置 disabled 保留可见性
- **禁止臆造**：不虚构焦点陷阱（源启弹层为虚拟焦点，Tab 直接跳出） | 不虚构无限级联菜单（子菜单层级受限且移入展开） | 不虚构弹层内搜索能力
- **常用 Token**：`--color-bg-popup`（弹层通用背景（等价 bg-5））；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）；`--z-index-popup`（层级档位（1000））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown: 在菜单项间移动虚拟焦点 ; Enter: 选中当前项并关闭菜单 ; Esc: 关闭菜单并归还焦点到触发器 ; Tab: 关闭菜单并移动到下一焦点元素 ; Home/End: 跳到首/末菜单项
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-dropdown.html` ｜ **契约**：`components/dropdown.json`

### `menu` — Menu

- **是什么**：导航菜单：支持纵向/横向/弹出模式与折叠态，子菜单展开收起，含选中态与深色主题。
- **分类/覆盖**：navigation ｜ mapped
- **PRD 里长这样（识别）**：导航菜单；侧边导航；顶部导航；目录
- **肉眼特征**：纵向缩进列表或顶部水平项，选中态高亮条/底色
- **易混怎么办**：页内同级视图切换用 tabs；锚点章节导航用 anchor；收纳次级操作用 dropdown
- **变体选择**：
  - `vertical`：纵向菜单，子菜单内嵌展开 → 用于 侧边栏主导航
  - `horizontal`：横向菜单，子菜单弹出 → 用于 顶部导航
  - `pop`：纵向弹出模式，子菜单以浮层展示 → 用于 折叠侧边栏的浮层导航
  - `collapse`：折叠态（collapse=true），仅显示图标 → 用于 窄屏/收起侧边栏
  - `dark`：深色主题（theme=dark） → 用于 深色侧边栏
  - `light`：浅色主题（theme=light，默认） → 用于 浅色侧边栏/顶部导航
- **必须实现的状态**：default, hover, selected, disabled, expanded
- **使用要点**：导航层级建议不超过 2~3 级 | selectedKeys 受控管理选中态 | 折叠模式配图标保证可读性 | 深色主题与深色 Sider 搭配使用
- **禁止臆造**：不虚构 inline 内联模式（源启无该模式，折叠用 collapse） | 不虚构菜单拖拽排序/分组折叠能力 | 不虚构手风琴模式（子菜单独立展开收起）
- **常用 Token**：`--color-menu-light-bg`（浅色菜单背景）；`--color-menu-dark-bg`（暗色菜单背景）；`--color-menu-dark-hover`（暗色菜单 hover 层（半透明叠加））；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown: 在同级菜单项间移动焦点 ; ArrowLeft/ArrowRight: 展开/收起子菜单（垂直模式）或切换顶层项（水平模式） ; Enter: 激活菜单项/选中 ; Home/End: 跳到同级首/末项 ; Esc: 关闭展开的子菜单
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-menu.html` ｜ **契约**：`components/menu.json`

### `page-header` — PageHeader

- **是什么**：页头：返回按钮 + 面包屑 + 标题 + 操作区 + 底部扩展区的页面头部组合。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：页头；标题区；返回 + 标题；页面头部操作区
- **肉眼特征**：返回按钮（二级页）+ 面包屑（三级起）+ 16~20px 标题 + 右侧操作按钮区
- **易混怎么办**：区块级标题用 card 头或 .type-title-*；页面级标题区必用 page-header（patterns.md）
- **变体选择**：
  - `default`：标题+副标题基础形态 → 用于 内容页顶部标题区
  - `back`：带返回按钮（showBackButton） → 用于 详情页/表单页返回上级
  - `breadcrumb`：标题上方嵌入面包屑 → 用于 层级较深页面的位置定位
  - `extra`：带 extra 操作区 → 用于 页面级操作按钮（新建/导出等）
  - `footer`：带底部扩展区 → 用于 页头下方补充说明或操作条
- **必须实现的状态**：default, hover
- **使用要点**：标题简明，必要时配副标题补充说明 | 返回按钮仅在存在上级页面语义时使用 | extra 放置页面级操作，避免按钮过多 | footer 用于分隔的补充内容
- **禁止臆造**：不虚构页头吸顶固定能力（需自行包裹 Affix） | 不虚构返回按钮的自动历史回退（需业务实现 onBack） | 不虚构页头折叠/收起能力
- **常用 Token**：`--font-size-title-2`（20px 标题）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 依次聚焦返回按钮与 extra 操作区元素 ; Enter/Space: 触发返回按钮（onBack）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-page-header.html` ｜ **契约**：`components/page-header.json`

### `pagination` — Pagination

- **是什么**：分页器：页码切换、每页条数（pageSize）调整与快速跳转，用于数据列表分页导航。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：分页；页码；每页条数；跳转页
- **肉眼特征**：数字方块 + 左右箭头，可带每页条数选择器
- **易混怎么办**：瀑布流/移动端场景用 list 的加载更多/滚动加载，不用分页
- **变体选择**：
  - `default`：页码按钮 + 上一页/下一页 → 用于 常规数据列表分页
  - `size-changer`：sizeCanChange 每页条数切换 → 用于 需要调整每页数据量
  - `jumper`：showJumper 快速跳转输入框 → 用于 页数多时快速定位
  - `total`：showTotal 总数展示 → 用于 需要展示数据总量
  - `simple`：simple 精简模式（上一页/下一页+页码输入） → 用于 空间受限的轻量分页
- **必须实现的状态**：default, hover, active, disabled
- **使用要点**：页码过多时依赖省略号自动收敛，避免全量渲染 | 配合 showTotal 提供总数反馈 | sizeCanChange 让用户控制每页条数 | 简单场景用 simple 模式保持轻量
- **禁止臆造**：不虚构范围校验外的智能跳转（仅 1~总页数） | 不虚构翻页后自动滚动到列表顶部（需业务处理） | 不虚构 mini/simple 模式下丢失条数切换能力
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字）；`--border-radius-small`（2px：最小控件（Checkbox 内衬、Tag 描边细节））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 在页码与分页控件间移动 ; ArrowLeft/ArrowRight: 上一页/下一页 ; Enter: 确认快速跳转输入的页码 ; Home/End: 跳到第一页/最后一页
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-pagination.html` ｜ **契约**：`components/pagination.json`

### `steps` — Steps

- **是什么**：步骤条：分步流程引导，展示当前进度与各步骤状态（wait/process/finish/error），支持点击跳转。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：步骤条；分步向导；流程进度；第几步
- **肉眼特征**：带序号节点的横向/纵向流程条（wait/process/finish/error）
- **易混怎么办**：时间线记录展示用 timeline；百分比进度用 progress
- **变体选择**：
  - `horizontal`：横向步骤条（默认） → 用于 顶部横向流程引导
  - `vertical`：纵向步骤条 → 用于 空间允许的纵向流程/侧边流程
  - `clickable`：配置 onChange 后步骤可点击（stepClick） → 用于 允许用户跳转任意步骤
- **必须实现的状态**：wait, process, finish, error
- **使用要点**：步骤建议 3~5 步，避免流程过长 | 用 status=error 标识失败步骤并配合提示 | 可点击模式仅当允许回跳时开启 | 垂直模式适合步骤描述较长的场景
- **禁止臆造**：不虚构步骤拖拽排序能力 | 不虚构自动校验/自动跳步能力（current 由业务驱动） | 不虚构步骤分组变体
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-border-2`（默认边框：输入框、卡片描边）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦可点击的步骤（仅配置 onChange 时） ; Enter: 触发 stepClick 跳转对应步骤 ; （不可点击时无键盘交互，纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-steps.html` ｜ **契约**：`components/steps.json`

### `tabs` — Tabs

- **是什么**：标签页：以标签组织多个内容面板，支持线型/卡片/按钮等多种形态、滚动与可编辑关闭。
- **分类/覆盖**：navigation ｜ covered
- **PRD 里长这样（识别）**：标签页；页签；选项卡；切换视图
- **肉眼特征**：一行文字标签 + 下方激活滑块/边框，切换内容面板
- **易混怎么办**：同级独立面板用 line；嵌套容器用 card；互斥视图工具条用 subtle/button；跨页面导航用 menu
- **变体选择**：
  - `line`：线型（默认），激活标签底部主色横线 → 用于 常规内容分区
  - `card`：卡片型，标签为独立卡片，标签高度 36px → 用于 后台内容卡分区
  - `subtle`：Subtle 轻量 Pill 样式，无下划线，激活项为浅灰圆角 pill 填充（映射自 Fluid Functionalism TabsSubtle） → 用于 极简内容切换/工具栏筛选，背景与凹槽反差小、视觉更安静
  - `button`：按钮型，激活标签为按钮填充 → 用于 工具栏式切换
  - `capsule`：胶囊型，激活项胶囊填充 → 用于 紧凑分组切换
  - `text`：纯文字型，激活项加粗主色 → 用于 极简轻量切换
- **必须实现的状态**：default, hover, active, disabled
- **使用要点**：分区内容相互独立且需快速切换时使用 | 标签文案简短，避免换行 | editable 仅用于可动态增删的场景 | 嵌套 Tabs 层级不超过 2 层
- **禁止臆造**：不虚构标签拖拽排序能力（源启无内置排序，需自实现） | 不虚构标签溢出折叠/更多菜单（溢出仅滚动） | 不虚构面板懒加载之外的预加载策略
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowLeft/ArrowRight: 在标签间移动焦点 ; Home: 跳到第一个标签 ; End: 跳到最后一个标签 ; Enter/Space: 激活聚焦的标签 ; Delete/Backspace: 关闭可关闭的标签（editable 时）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-tabs.html` ｜ **契约**：`components/tabs.json`

### `auto-complete` — AutoComplete

- **是什么**：输入联想自动补全组件，根据用户输入在弹出列表中给出候选建议，支持键盘选择确认。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：输入联想；自动补全；搜索建议
- **肉眼特征**：键入时下方浮出候选列表，可自定义触发器
- **易混怎么办**：候选是固定全集时优先 select（可搜索）；候选随输入动态变化才用本组件
- **变体选择**：
  - `default`：标准输入框 + 下拉联想列表 → 用于 需要根据输入快速联想候选项的场景，如搜索、标签输入
  - `custom-option`：通过 renderOption 自定义选项内容 → 用于 候选项需要展示额外信息（图标、描述、分组）时
  - `custom-trigger`：通过 children 传入自定义输入元素作为触发器 → 用于 需要把联想能力附加到自定义输入控件上时
- **必须实现的状态**：default, hover, focus, disabled, selected
- **使用要点**：候选项较多时建议限制数量并分组 | 配合 debounce 降低 onSearch 触发频率 | 回车确认后建议保持输入框焦点以支持连续输入
- **禁止臆造**：不要用 AutoComplete 代替需要严格枚举的 Select | 不要在弹层内放置需要焦点交互的控件（焦点不进入弹层） | 不要虚构不存在的变体（如树形联想）
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown: move between candidate options ; Enter: confirm the highlighted option ; Esc: close the dropdown ; Tab: leave the component and close the dropdown
- **弹层三要素**：focusTrap=True ｜ escClose=True ｜ clickOutsideClose=True（见 a11y.md §4）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-auto-complete.html` ｜ **契约**：`components/auto-complete.json`

### `cascader` — Cascader

- **是什么**：级联选择组件，以多级联动面板展示层级数据（如地区/分类），支持单选、多选与勾选。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：级联；省市区；多级联动；分类选择
- **肉眼特征**：弹层内多列面板逐级展开
- **易混怎么办**：任意深度树勾选/选节点用 tree-select；固定联动到叶子用 cascader
- **变体选择**：
  - `default`：单选级联，多列面板逐级展开 → 用于 需要从层级数据中单选一个完整路径的场景
  - `multiple`：多选级联，选中项以标签展示 → 用于 需要同时选择多个层级路径时
  - `checkable`：勾选模式，父子节点联动 → 用于 按层级树勾选（组织架构、权限树）
  - `with-path`：在输入框展示完整路径 → 用于 需要确认选中项完整层级语义时（showPath）
- **必须实现的状态**：default, hover, focus, active, disabled, loading
- **使用要点**：数据层级建议不超过 4 级以免面板过宽 | 懒加载场景配合 loadData 按需请求 | 多选场景明确 checkStrictly 父子联动语义
- **禁止臆造**：不要用于非层级平铺数据（应使用 Select） | 不要虚构不存在的模式（如无确认型级联） | 不要在面板列内混用 Checkbox 与单选模式
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown: move between options in the current column ; ArrowLeft/ArrowRight: switch between parent/child columns ; Enter: select or expand the current option ; Esc: close the panel ; Tab: leave the component and close the panel
- **弹层三要素**：focusTrap=True ｜ escClose=True ｜ clickOutsideClose=True（见 a11y.md §4）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-cascader.html` ｜ **契约**：`components/cascader.json`

### `checkbox` — Checkbox

- **是什么**：复选框组件，支持选中、半选（indeterminate）与禁用状态，常与 Checkbox.Group 组合实现多选。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：复选框；多选；勾选；全选
- **肉眼特征**：方形勾选框，支持半选 indeterminate
- **易混怎么办**：即时生效的开停用 switch；互斥选项用 radio
- **变体选择**：
  - `default`：单个复选框 → 用于 单一的是/否选择
  - `group`：复选框组 Checkbox.Group → 用于 一组选项中的多选场景
  - `controlled`：受控模式（Group value 为数组） → 用于 需要由外部状态管理选中集合时
- **必须实现的状态**：default, hover, checked, indeterminate, disabled, focus
- **使用要点**：选项较少（≤7 个）时优先使用 Checkbox.Group | 半选状态应由父级选项根据子项勾选情况计算 | 禁用项建议同时提供说明文字
- **禁止臆造**：不要虚构 size 变体（源启 Checkbox 无 size prop） | 不要把 Checkbox 当作开关使用（应使用 Switch） | 不要用 indeterminate 表达第三个业务值
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-5`（主色/弧蓝第 5 档（底层 cecoderblue））；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: enter/leave the checkbox ; Space: toggle the checked state ; Enter: no toggle behavior (Space toggles)
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-checkbox.html` ｜ **契约**：`components/checkbox.json`

### `color-picker` — ColorPicker

- **是什么**：取色器组件，通过弹层面板选取颜色，支持预设色板、色相条、饱和度面板与多格式色值。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：取色器；选色；色板
- **肉眼特征**：弹层带色相条/饱和度面板/预设格
- **易混怎么办**：界面配色必须用设计 Token，不得把取色结果写进样式
- **变体选择**：
  - `default`：完整取色面板 → 用于 需要自由选取任意颜色时
  - `preset`：预设色板模式 → 用于 只需从品牌色/常用色中选择时，效率更高
  - `custom-trigger`：自定义触发器 → 用于 需要自定义色块/按钮展示时
- **必须实现的状态**：default, hover, active, disabled, selected
- **使用要点**：品牌一致性场景优先使用预设色板 | 展示当前色值时同时给出 HEX 文本便于复制 | 实时预览用 onChange，提交动作用 onComplete
- **禁止臆造**：不要虚构吸管（eyedropper）等未提供的能力 | 不要把取色器当输入框使用（精确输入用色值输入） | 不要仅用颜色表达状态而无文字
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowLeft/ArrowRight: adjust hue on the hue bar ; ArrowUp/ArrowDown: adjust saturation/brightness in the panel ; Enter: confirm the current color ; Esc: close the panel and revert unconfirmed changes ; Tab: move through panel controls and leave
- **弹层三要素**：focusTrap=True ｜ escClose=True ｜ clickOutsideClose=True（见 a11y.md §4）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-color-picker.html` ｜ **契约**：`components/color-picker.json`

### `date-picker` — DatePicker

- **是什么**：日期选择组件，支持单日、范围、月/年/周/季度等模式与快捷选项，面板式选择。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：日期选择；日历面板；时间范围；起止日期
- **肉眼特征**：输入框弹出月历面板，可带范围/快捷选项
- **易混怎么办**：只选时刻用 time-picker；月份/年份粒度用 date-picker 的 month/year 变体；整页日历视图用 calendar
- **变体选择**：
  - `date`：单日选择 → 用于 选择单个日期
  - `range`：日期范围选择（双面板） → 用于 选择起止日期区间
  - `month`：月份选择 → 用于 只选到月份粒度
  - `year`：年份选择 → 用于 只选到年份粒度
  - `week`：周选择 → 用于 以周为粒度的排期场景
  - `quarter`：季度选择 → 用于 财务/经营报表场景
  - `shortcuts`：快捷选项（面板底部预设） → 用于 提供'今天/本周/本月'等常用快捷选择
- **必须实现的状态**：default, hover, focus, active, disabled, error
- **使用要点**：范围选择务必给出开始/结束的明确交互提示 | 用 disabledDate 防止非法日期（如过去的发货日） | 报表场景优先提供快捷选项减少操作步数
- **禁止臆造**：不要虚构时间面板组合（时间联动由 showTime 提供，非默认） | 不要虚构面板内手输日期（源启不支持面板内文本输入） | 不要在 range 模式虚构单面板模式
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown/ArrowLeft/ArrowRight: move the selected day in the date grid ; Enter: confirm the selected date (range mode: confirm the end date) ; Esc: close the panel ; Tab: leave the component and close the panel
- **弹层三要素**：focusTrap=True ｜ escClose=True ｜ clickOutsideClose=True（见 a11y.md §4）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-date-picker.html` ｜ **契约**：`components/date-picker.json`

### `form` — Form

- **是什么**：表单容器组件，提供数据收集、校验、布局与联动能力，Form.Item 承载字段级配置。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：表单；新建弹窗内容；编辑页；字段校验
- **肉眼特征**：“标签 + 控件 + 错误位”的字段堆叠，支持横/纵/内联
- **易混怎么办**：只读键值展示用 descriptions；表单负责可写字段 + 校验
- **变体选择**：
  - `horizontal`：水平布局（标签在左） → 用于 标准表单页，一行一个字段
  - `vertical`：垂直布局（标签在上） → 用于 字段说明较长或移动端窄屏
  - `inline`：内联布局 → 用于 搜索/筛选区一行多字段
  - `disabled`：整体禁用 → 用于 只读详情或权限受限场景
- **必须实现的状态**：default, error, disabled
- **使用要点**：校验规则集中在 rules 声明，避免散落校验逻辑 | 表单控件统一继承 Form 的 size/disabled，不逐字段重复设置 | 联动字段用 Form.useWatch 订阅，避免整表重渲染
- **禁止臆造**：不要虚构 layout 之外的模式（无 split/step 等布局） | 不要把校验逻辑写在组件内部（应走 rules/自定义 validator） | 不要虚构表单级错误聚合条（源启无 form-level 错误条）
- **常用 Token**：`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--transition-duration-2`（0.2s 短过渡）；`--transition-timing-function-standard`（标准曲线（默认））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: move focus to the next field control ; Shift+Tab: move focus to the previous field control ; Enter: submit the form (with onSubmit) from input-like controls ; Space: toggle checkbox/switch-like controls inside the form
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-form.html` ｜ **契约**：`components/form.json`

### `input` — Input

- **是什么**：文本输入框组件，支持尺寸、前后缀、可清空、密码显隐、多行文本与禁用/错误状态。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：输入框；文本框；搜索框；密码框；多行输入
- **肉眼特征**：4px 圆角、灰边框的单行控件，可带前后缀/清除
- **易混怎么办**：数字用 input-number；多关键词用 input-tag；搜索联想候选用 auto-complete；下拉选项用 select
- **变体选择**：
  - `default`：基础单行输入 → 用于 通用文本输入
  - `password`：密码框（眼睛切换显隐） → 用于 密码/密钥输入
  - `clearable`：可清空（allowClear） → 用于 输入后需要一键清空，如搜索
  - `affix`：前后缀（prefix/suffix） → 用于 单位、图标、操作按钮附加在输入框内
  - `textarea`：多行文本域 → 用于 备注、描述等多行内容
- **必须实现的状态**：default, hover, focus, disabled, error
- **使用要点**：输入前提供 label 或 aria-label，勿仅依赖 placeholder | 搜索场景搭配 allowClear 与 onPressEnter | 敏感信息使用 password 变体并关闭浏览器自动填充（按需）
- **禁止臆造**：不要虚构 resize 以外的 textarea 行为（resize 由组件控制） | 不要虚构字数限制交互（showWordLimit 需配 maxLength） | 不要把 Input 当数字输入（应使用 InputNumber）
- **常用 Token**：`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-text-4`（禁用态文字） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: enter/leave the input ; Enter: submit (onPressEnter / form submit); newline inside textarea ; Shift+Tab: leave backwards ; Backspace/Delete: edit text; clear button clickable while focused (allowClear)
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-input.html` ｜ **契约**：`components/input.json`

### `input-number` — InputNumber

- **是什么**：数字输入组件，内置步进按钮与键盘增减，支持上下限、精度与格式化。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：数字输入；步进器；数量加减
- **肉眼特征**：输入框内嵌或外挂 +/- 步按钮
- **易混怎么办**：区间粗略取值用 slider；精确值用 input-number
- **变体选择**：
  - `embed`：默认模式：上下步进按钮内嵌右侧 → 用于 通用数字输入
  - `button`：按钮模式：左右加减按钮（mode="button"） → 用于 需要更大点击区域的步进场景
  - `with-format`：格式化展示 → 用于 千分位、货币等展示格式（formatter/parser）
- **必须实现的状态**：default, hover, focus, disabled, error
- **使用要点**：数量/价格/阈值等数值输入使用本组件而非 Input | 设置合理 min/max 与 step 减少无效输入 | 金额场景配合 formatter/parser 与 precision 控制
- **禁止臆造**：不要虚构滑动条（应使用 Slider） | 不要虚构长按连续步进行为 | 不要把非数值文本（百分比范围等）交给本组件（可用 Slider）
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp: increase by one step ; ArrowDown: decrease by one step ; Enter: commit the current value ; Tab: enter/leave the component ; Backspace/Delete: edit the digits
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-input-number.html` ｜ **契约**：`components/input-number.json`

### `input-tag` — InputTag

- **是什么**：标签输入组件，输入后回车生成标签，支持删除、清空与数量限制，适合关键词类多值输入。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：标签输入；多关键词；回车添加
- **肉眼特征**：输入框内已添加项显示为可删小胶囊
- **易混怎么办**：固定选项集合用 select 多选；自由文本多值才用 input-tag
- **变体选择**：
  - `default`：标准标签输入 → 用于 关键词、邮箱列表等多值输入
  - `clearable`：可一键清空（allowClear） → 用于 需要快速清空全部标签时
  - `with-suffix`：带后缀（suffix） → 用于 附加提示图标或说明时
- **必须实现的状态**：default, hover, focus, disabled, error
- **使用要点**：关键词/技能/邮箱等多值输入优先使用 | 设置 max 防止标签无限增长 | 重复输入场景开启去重并给出提示
- **禁止臆造**：不要虚构分隔符自动拆分输入（源启 InputTag 不支持） | 不要把标签当作只读展示（只读用 Tag 组件） | 不要虚构长按删除等行为
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-danger-6`（危险/红第 6 档（底层 red）） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Enter: add the current input as a tag ; Backspace: delete the last tag when the input is empty ; Tab: leave the component, keeping existing tags ; ArrowLeft/ArrowRight: move the cursor inside the input text
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-input-tag.html` ｜ **契约**：`components/input-tag.json`

### `mentions` — Mentions

- **是什么**：提及组件，在文本输入中通过 @ 触发用户/实体选择下拉，选中后回填文本。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：@提及；点名；提醒成员
- **肉眼特征**：输入框内 @ 唤出人员候选浮层
- **易混怎么办**：一般联想候选用 auto-complete；@ 人员专用本组件
- **变体选择**：
  - `default`：标准 @ 触发提及 → 用于 评论、IM 中 @ 用户
  - `custom-prefix`：自定义触发前缀（prefix） → 用于 需要 #、$ 等其他前缀触发
  - `custom-option`：自定义选项渲染 → 用于 选项需展示头像、描述等富内容
- **必须实现的状态**：default, hover, focus, disabled, active
- **使用要点**：@ 触发场景（评论、IM、协作）使用 | 匹配数据量大时建议服务端搜索（onSearch） | 选项含富内容时自定义渲染并保持高度一致性
- **禁止臆造**：不要虚构 @ 面板内置分组（源启无分组能力，可自定义渲染模拟但非内置） | 不要把 Mentions 当作普通多行输入（纯文本用 TextArea） | 不要虚构富文本编辑能力（Mentions 输出为纯文本字符串）
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-border-3`（中边框：hover/强调边框）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：@: type the trigger prefix and open the dropdown ; ArrowUp/ArrowDown: move between matching options ; Enter: select the highlighted option and insert it ; Esc: close the dropdown ; Tab: leave the component and close the dropdown
- **弹层三要素**：focusTrap=True ｜ escClose=True ｜ clickOutsideClose=True（见 a11y.md §4）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-mentions.html` ｜ **契约**：`components/mentions.json`

### `radio` — Radio

- **是什么**：单选框：在一组互斥选项中单选一项，支持圆形点选与按钮分组两种形态。
- **分类/覆盖**：data-entry ｜ mapped
- **PRD 里长这样（识别）**：单选；互斥选项；分段选择器；按钮组切换
- **肉眼特征**：圆形点选组，或连排按钮式（type=button，等价 segmented）
- **易混怎么办**：≤4 个互斥视图切换用 radio.button；多选用 checkbox；≥5 选项用 select
- **变体选择**：
  - `default`：圆形圆点 + 右侧文字，未选中为空心圆点 → 用于 选项较少且需要完整展示选项内容时
  - `button`：Radio.Group type=button 按钮形态，选项紧凑并排成段 → 用于 分段筛选/工具栏选择，即分段选择器的 源启等价形态（源启无独立 Segmented 组件）
- **必须实现的状态**：default, hover, checked, focus, disabled
- **使用要点**：选项互斥且数量较少（≤5 项）时使用 | 分段按钮场景使用 Radio.Group type=button，即分段选择器的 源启映射 | 纵向排列设置 direction=vertical | 可用 options 数组声明简化写法 | 与 Form 集成使用受控 value/onChange
- **禁止臆造**：不得虚构 type=segmented 等官方不存在的形态 | 不得在按钮形态上叠加自定义描边或圆角破坏 源启规范 | 不得自行实现全选/清空等 Radio 不提供的交互 | 不得用 Checkbox 复选语义冒充单选
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-3`（中边框：hover/强调边框）；`--color-bg-white`（恒定白色底（不随主题反转的组件内白））；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入/离开单选组 ; ArrowLeft/ArrowRight: 在组内移动焦点并选中相邻项 ; ArrowUp/ArrowDown: 纵向排列时移动焦点并选中 ; Space: 选中当前焦点项 ; Enter: 提交所在表单
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-radio.html` ｜ **契约**：`components/radio.json`

### `rate` — Rate

- **是什么**：评分：星形图标评价控件，支持半选、清除、只读与自定义字符。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：评分；星级
- **肉眼特征**：星形图标行，支持半星
- **易混怎么办**：投票/点赞不是评分，用可交互 icon + badge
- **变体选择**：
  - `default`：星形整星评分，默认 5 星 → 用于 常规满意度/星级评价
  - `half`：allowHalf 半星评分，粒度 0.5 → 用于 需要更精确的评分粒度
  - `clearable`：allowClear 点击当前值可清除评分 → 用于 允许取消评价的场景
  - `readonly`：readOnly 只读展示，不可交互 → 用于 展示历史评分结果
  - `character`：character 自定义字符（emoji/图标） → 用于 用表情或自定义符号替代星形
  - `grading`：grading 附带等级文案（很差/差/一般/好/很好） → 用于 需要文字说明评分等级含义
- **必须实现的状态**：default, hover, active, disabled
- **使用要点**：星级评价、满意度打分场景 | 精确评价用 allowHalf，允许取消用 allowClear | 展示已有评分用 readOnly | 需要语义化表达可用 character 自定义字符 | 与 Form 集成受控 value/onChange
- **禁止臆造**：不得虚构官方不存在的点赞/踩双态变体 | 不得为星形自定义品牌色以外的配色（官方未提供 color 配置） | 不得在 readOnly 下保留点击反馈 | 不得用自定义图标替换时改变选中色规范
- **常用 Token**：`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-text-4`（禁用态文字）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowLeft/ArrowDown: 减少评分（allowHalf 时按半星步进） ; ArrowRight/ArrowUp: 增加评分 ; Enter: 确认当前评分并提交表单 ; Tab: 焦点进入/离开评分组件
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-rate.html` ｜ **契约**：`components/rate.json`

### `select` — Select

- **是什么**：选择器：单选/多选/可搜索/分组/远程加载的下拉选择组件。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：下拉选择；选择器；单选下拉；多选下拉；可搜索选项
- **肉眼特征**：点击输入框弹出选项面板，选中回填
- **易混怎么办**：层级联动选叶子用 cascader；树形数据勾选选节点用 tree-select；候选随输入变化用 auto-complete
- **变体选择**：
  - `single`：单选，点击选项即选中并收起 → 用于 从一组选项中选择一项
  - `multiple`：多选，下拉选项前置复选框（勾选态），触发器呈现已选数量「n项」 → 用于 从一组选项中选择多项
  - `search`：showSearch 可搜索过滤选项 → 用于 选项数量多、需快速定位
  - `group`：OptGroup 选项分组，带分组标题 → 用于 选项有明确分类层级
  - `remote`：remote + onSearch 远程搜索加载 → 用于 选项来自服务端、随输入动态查询
  - `clearable`：allowClear 可一键清除已选值 → 用于 允许清空选择结果
- **必须实现的状态**：default, hover, focus, disabled, loading, empty
- **使用要点**：选项 ≥5 项或动态变化时使用 Select 而非 Radio | 多选用 multiple，标签过多配合 maxTagCount 折叠 | 大数据量开启 virtualList 虚拟滚动 | 远程搜索用 remote + onSearch，并展示 loading 态 | 分组数据用 OptGroup 或嵌套 options
- **禁止臆造**：不得虚构官方不存在的级联行为（级联用 Cascader） | 不得在未配置 remote 时伪造远程加载状态 | 不得自定义下拉定位脱离 Trigger 体系 | 不得新增官方不存在的"树形面板"形态（树形选择用 TreeSelect）
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow3-down`（重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-light-2`（主色/弧蓝浅色背景第 2 档（Alert/Tag 底色、选中底色））；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowDown: 打开下拉并高亮下一项 ; ArrowUp: 高亮上一项 ; Enter: 选中高亮项并收起（多选时保留面板） ; Esc: 关闭下拉并返回选择框 ; Backspace: 多选模式下删除最后一个已选标签
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-select.html` ｜ **契约**：`components/select.json`

### `slider` — Slider

- **是什么**：滑动条：通过拖拽手柄在 min/max 区间内取值，支持范围双滑块与刻度。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：滑杆；拖动取值；区间选择；刻度
- **肉眼特征**：横轨 + 圆形手柄，可带刻度标签
- **易混怎么办**：精确数字用 input-number；只读进度展示用 progress
- **变体选择**：
  - `single`：单滑块连续取值 → 用于 单个数值的粗略/连续调节
  - `range`：range 双滑块区间取值 → 用于 选择数值区间（如价格范围）
  - `vertical`：vertical 垂直方向 → 用于 纵向空间充裕或高度类比场景
  - `marks`：marks 刻度与标注文字 → 用于 需要明确刻度语义（如 0/50/100）
  - `tooltip`：showTooltip 拖动时显示数值气泡 → 用于 需要精确读数反馈
- **必须实现的状态**：default, hover, active, focus, disabled
- **使用要点**：连续数值或粗略调节场景 | 区间选择用 range 双滑块 | 刻度语义明确时配 marks | 精确数值场景优先考虑 InputNumber | 触屏场景确保手柄命中区域足够
- **禁止臆造**：不得虚构官方不存在的输入框联动（源启 Slider 无 withInput） | 不得新增步进箭头等非官方控件 | 不得在 disabled 下保留拖拽反馈 | 不得自定义刻度渲染脱离 marks 协议
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--border-radius-circle`（50% 圆形：头像、状态圆点、圆形图标按钮）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowLeft/ArrowDown: 按 step 减小值 ; ArrowRight/ArrowUp: 按 step 增大值 ; Home: 跳到最小值 min ; End: 跳到最大值 max ; Tab: 焦点进入/离开滑块手柄
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-slider.html` ｜ **契约**：`components/slider.json`

### `switch` — Switch

- **是什么**：开关：二态即时切换控件，支持文字/图标、加载与禁用态。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：开关；启用停用；二态切换
- **肉眼特征**：滑块式椭圆形开关，切换即时生效
- **易混怎么办**：提交制勾选用 checkbox；选项之一用 radio
- **变体选择**：
  - `circle`：type=circle 圆形开关（默认形态） → 用于 常规开关，紧凑圆钮
  - `round`：type=round 圆角矩形开关 → 用于 需要更大按击面积的开关
  - `line`：type=line 线性开关 → 用于 轻量线条风格设置项
  - `with-text`：checkedText/unCheckedText 开关内文字 → 用于 需要展示开/关语义文字（如 开/关）
  - `with-icon`：checkedIcon/unCheckedIcon 图标 → 用于 用图标表达开关语义
- **必须实现的状态**：default, checked, hover, focus, disabled, loading
- **使用要点**：二态即时生效的设置项（权限/通知开关） | 需要语义说明时用 with-text/with-icon | 紧凑空间用 small 尺寸 | 异步提交场景用 loading 防重复操作 | 与 Form 集成受控 checked
- **禁止臆造**：不得虚构三态 indeterminate（官方仅二态） | 不得用 Checkbox 视觉冒充 Switch | 不得在 loading 下仍响应点击 | 不得自定义滑块轨迹形状脱离 type 三形态
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-7`（主色/弧蓝第 7 档（底层 cecoderblue））；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-bg-white`（恒定白色底（不随主题反转的组件内白））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--border-radius-circle`（50% 圆形：头像、状态圆点、圆形图标按钮）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入/离开开关 ; Space: 切换开关状态 ; Enter: 切换开关状态
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-switch.html` ｜ **契约**：`components/switch.json`

### `time-picker` — TimePicker

- **是什么**：时间选择：面板/范围选择时间，支持 12 小时制、步进与直接键入。
- **分类/覆盖**：data-entry ｜ covered
- **PRD 里长这样（识别）**：时间选择；时刻；时分秒
- **肉眼特征**：弹出时分列表面板或直接键入
- **易混怎么办**：含日期的用 date-picker
- **变体选择**：
  - `panel`：默认面板选择，时分秒多列滚动 → 用于 常规时间录入
  - `range`：TimePicker.RangePicker 时间范围选择 → 用于 选择起止时间区间
  - `12hours`：use12Hours 12 小时制 + AM/PM → 用于 非 24 小时制场景
  - `step`：step 配置时/分/秒步进间隔 → 用于 限制可选粒度（如 15 分钟步进）
  - `clearable`：allowClear 一键清除已选时间 → 用于 允许清空时间值
  - `confirm`：disableConfirm=false 选择后需底部确认 → 用于 需要明确确认提交的时间录入
- **必须实现的状态**：default, hover, focus, disabled, selected
- **使用要点**：仅录入时间（不含日期）场景，含日期用 DatePicker | 秒级或自定义精度用 format/step 配置 | 时间区间用 RangePicker | 12 小时制用 use12Hours | 允许直接键入时间以提升输入效率
- **禁止臆造**：不得混入日期选择（日期用 DatePicker） | 不得虚构官方不存在的快捷时间选项 | 不得在 disableConfirm=false 时选择即关闭（需确认） | 不得自定义列滚动动画曲线
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-text-4`（禁用态文字） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp: 当前列数值 +1 ; ArrowDown: 当前列数值 -1 ; ArrowLeft/ArrowRight: 在时/分/秒列间切换 ; Enter: 确认选择并关闭面板 ; Esc: 关闭面板
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-time-picker.html` ｜ **契约**：`components/time-picker.json`

### `transfer` — Transfer

- **是什么**：穿梭框：左右两栏列表间批量迁移选项，支持搜索、单向与拖拽排序。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：穿梭框；左右迁移；批量授权
- **肉眼特征**：左右双列 + 中间移动按钮
- **易混怎么办**：选项少用 checkbox 组或 select 多选；需要成批迁移与两侧对照才用 transfer
- **变体选择**：
  - `default`：左右两栏穿梭，中间操作按钮迁移 → 用于 选项在两个集合间批量迁移
  - `search`：showSearch 两栏内置搜索过滤 → 用于 选项数量多、需快速定位
  - `one-way`：oneWay 单向穿梭，仅源到目标 → 用于 只允许加入不允许移除的场景
  - `simple`：simple 简化模式，隐藏复杂操作 → 用于 轻量列表迁移场景
  - `sortable`：draggable 目标列表拖拽排序 → 用于 迁移后还需控制目标项顺序
- **必须实现的状态**：default, hover, selected, disabled, empty
- **使用要点**：大量选项在两个集合间批量迁移 | 一对多归属设置（如角色授权） | 单向授权场景用 oneWay | 选项多时开 showSearch | 需要目标顺序用 draggable 拖拽排序
- **禁止臆造**：不得虚构树形穿梭（层级选择用 TreeSelect 多选） | 不得新增官方不存在的跨列表批量拖拽 | 不得在 disabled 项上提供交互 | 不得自定义迁移动画脱离 源启动效规范
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-border-1`（最浅边框：分割线）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-text-4`（禁用态文字）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowUp/ArrowDown: 列表内移动焦点 ; Space: 选中/取消焦点项 ; Enter: 将选中项迁移到对侧列表 ; Tab: 在源列表/操作按钮/目标列表间移动焦点
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-transfer.html` ｜ **契约**：`components/transfer.json`

### `tree-select` — TreeSelect

- **是什么**：树选择：下拉面板内以树形结构选择节点，支持多选、搜索与父子联动。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：树选择；部门下拉；组织树选择
- **肉眼特征**：下拉面板内是层级树
- **易混怎么办**：多级联动选叶子用 cascader；页内直接展示树本体用 tree
- **变体选择**：
  - `single`：单选，点击节点即选中并收起 → 用于 层级数据单选（省市区、组织架构）
  - `multiple`：多选，选中节点以 Tag 展示 → 用于 层级数据多选
  - `search`：showSearch 树内搜索定位节点 → 用于 层级深、节点多，需快速定位
  - `checkable`：treeCheckable 多选复选框，父子联动 → 用于 按层级批量勾选
  - `strict`：treeCheckStrictly 父子选择相互独立 → 用于 父与子选择需解耦（部分选中不计父级）
  - `clearable`：allowClear 一键清除已选节点 → 用于 允许清空选择
- **必须实现的状态**：default, hover, focus, disabled, loading, selected, empty
- **使用要点**：层级数据单选/多选（省市区、组织架构、分类目录） | 父子批量勾选用 treeCheckable | 父子选择解耦用 treeCheckStrictly | 深层树开启 showSearch 定位节点 | 大数据量开启 virtualList
- **禁止臆造**：不得虚构官方不存在的级联面板样式（级联用 Cascader） | 不得在单选模式实现父子联动（仅多选 checkable 支持） | 不得自定义节点折叠动画曲线 | 不得用扁平 Select 冒充层级选择
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowDown/ArrowUp: 在树节点间移动高亮 ; ArrowRight: 展开节点或进入子节点 ; ArrowLeft: 折叠节点或回到父节点 ; Enter: 选中高亮节点并收起（多选时保留面板） ; Space: 多选模式切换节点复选框
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-tree-select.html` ｜ **契约**：`components/tree-select.json`

### `upload` — Upload

- **是什么**：上传：点击/拖拽上传文件，支持图片卡片/列表展示、进度与失败重试。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：上传；附件；拖拽上传；图片上传
- **肉眼特征**：按钮或虚线拖拽区，下方文件卡片/列表带进度
- **易混怎么办**：仅粘贴图片进编辑器不是 upload 的职责；文件类一律本组件
- **变体选择**：
  - `default`：按钮触发上传（listType=text 文本列表） → 用于 通用文件上传
  - `drag`：drag 拖拽区域上传 → 用于 大文件批量拖拽场景
  - `picture-card`：listType=picture-card 图片卡片栅格 → 用于 图片类上传（头像、商品图）
  - `picture-list`：listType=picture 图片缩略图列表 → 用于 图片与文件混合列表
  - `custom-request`：customRequest 自定义上传请求 → 用于 需对接自定义后端/分片逻辑
  - `multiple`：multiple 多文件上传 → 用于 批量上传场景
- **必须实现的状态**：default, hover, dragging, loading, success, error, disabled
- **使用要点**：单/多文件上传场景 | 图片场景用 picture-card/picture 提供预览 | 大文件或批量场景用 drag 拖拽区 | 上传前用 beforeUpload 做类型/大小校验 | 失败项提供重试能力
- **禁止臆造**：不得虚构官方内置分片上传能力（需 customRequest 自实现） | 不得在 disabled 下仍响应拖拽 | 不得自定义触发按钮样式脱离 Button 规范 | 不得新增官方不存在的"断点续传"标记
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 在触发按钮与文件项操作按钮间移动焦点 ; Enter: 焦点在触发区时打开文件选择框 ; Space: 同上 ; Enter/Space: 文件项删除/重试/预览按钮触发对应操作
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-upload.html` ｜ **契约**：`components/upload.json`

### `verification-code` — VerificationCode

- **是什么**：验证码输入：N 位固定长度分格输入，自动聚焦前进、粘贴填充与错误态。
- **分类/覆盖**：data-entry ｜ new
- **PRD 里长这样（识别）**：验证码；短信校验；OTP
- **肉眼特征**：N 个分格方块，输入自动前进
- **易混怎么办**：普通输入不适用；固定位数校验码专用
- **变体选择**：
  - `default`：数字分格输入，length 定义格数 → 用于 短信/邮箱验证码输入
  - `masked`：masked 掩码显示（圆点遮罩） → 用于 密码类安全验证码
  - `error`：status=error 错误态 → 用于 校验失败时整组标红提示
  - `disabled`：disabled 禁用态 → 用于 等待重发或不可输入场景
- **必须实现的状态**：default, focus, filled, error, disabled
- **使用要点**：短信/邮箱验证码等定长数字输入 | 安全场景用 masked 掩码显示 | 校验失败用 status=error 标红 | 与倒计时重发按钮配合使用 | length 按业务定长设置
- **禁止臆造**：不得虚构官方不存在的图片验证码形态（图形验证码用其他方案） | 不得用自定义红色替换错误态边框 | 不得在 disabled 下允许输入 | 不得改变自动前进/回退的默认行为
- **常用 Token**：`--color-border-2`（默认边框：输入框、卡片描边）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-fill-3`（中填充：选中底色、激活槽位）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：0-9: 在当前格输入数字并自动前进到下一格 ; Backspace: 删除当前格内容并回退到上一格 ; ArrowLeft/ArrowRight: 在格间移动焦点 ; Enter: 全部填满时触发 onFinish 提交 ; Tab: 进入/离开验证码组件
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-verification-code.html` ｜ **契约**：`components/verification-code.json`

### `avatar` — Avatar

- **是什么**：头像，用于展示用户或实体的图片、图标或文字标识，支持组合与折叠。
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：头像；成员；用户信息；负责人；协作者
- **肉眼特征**：圆形或圆角方形图片/字符底，字符底配色循环取自 --avatar-bg-1..7，前景恒白
- **易混怎么办**：多人重叠组合用 avatar 组合模式；头像旁名称标签仍是 tag/badge 的职责
- **变体选择**：
  - `图片头像`：以 img 展示图片，支持圆形/方形两种形状 → 用于 展示用户照片、品牌 Logo 等图片素材
  - `图标头像`：以图标填充头像区域 → 用于 无图片素材时用图标表达用户或实体类型
  - `文字头像`：以文字展示；medium（32px）及以上尺寸显示两个汉字/字符，autoFixFontSize 按内容长度自动缩放字号——1 字约尺寸×0.42，2 字约尺寸×0.31（缩约 25%） → 用于 展示用户名、缩写或简短代号
  - `组合头像`：Avatar.Group 将多个头像横向堆叠，maxCount 折叠溢出项并以 +N 呈现 → 用于 展示团队成员、共同编辑者等多人集合
- **必须实现的状态**：default, hover
- **使用要点**：文字内容保持简短（建议 1~2 个字符），过长依赖 autoFixFontSize 自动缩放 | 图片加载失败时应提供 fallback 文字或图标，避免空白区域 | Avatar.Group 中建议为折叠项设置可读的 +N 文案
- **禁止臆造**：不虚构 Avatar 的 disabled/loading 原生状态（需由外层容器实现） | 不杜撰 40px 等未定义的标准尺寸 | 不在纯展示头像上强行添加 hover 浮起等视觉反馈
- **常用 Token**：`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-avatar.html` ｜ **契约**：`components/avatar.json`

### `badge` — Badge

- **是什么**：徽标，以数字、圆点或状态色标记在元素角落，提示数量、状态或新消息。
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：角标；红点；未读数；新消息；数量标记
- **肉眼特征**：附着在元素右上角的小红点或数字胶囊
- **易混怎么办**：状态文字标记用 tag；角标只放数字/点/状态色，不放文字
- **变体选择**：
  - `数字徽标`：count 数字徽标，超过 maxCount（默认 99）显示为 maxCount+ → 用于 提示未读消息数、购物车数量等数值信息
  - `圆点徽标`：dot 纯圆点，不显示数字 → 用于 仅提示存在新内容，无需精确数量
  - `状态徽标`：status 状态徽标（success/processing/error/warning/default），可搭配 text → 用于 展示运行状态或健康度，如服务在线/离线
  - `自定义颜色`：通过 color 属性设置徽标颜色 → 用于 需要与品牌色或语义色对齐的场景
  - `位置偏移`：通过 position（top-right 等）与 offset 控制徽标挂载位置 → 用于 调整徽标相对容器的贴边位置
- **必须实现的状态**：default, hover
- **使用要点**：数字徽标 maxCount 默认 99，超出显示为 99+，避免数字溢出 | 纯装饰性徽标（如无意义圆点）应设置 aria-hidden 或提供可访问名称 | 状态徽标建议搭配 text 说明，便于屏幕阅读器理解 | 避免在徽标上承载点击等交互，交互应放在子元素上
- **禁止臆造**：不虚构 badge 的 hover 浮起、动画跳动等未提供行为 | 不杜撰超出 maxCount 之外的展示规则 | 不将徽标作为唯一的信息载体而不提供可访问名称
- **常用 Token**：`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-white`（纯白（不随主题反转））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-badge.html` ｜ **契约**：`components/badge.json`

### `calendar` — Calendar

- **是什么**：日历，支持月/年视图切换、日期范围选择与自定义单元格内容渲染。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：日历；日程视图；月历；年历
- **肉眼特征**：整页/整块大日历网格
- **易混怎么办**：表单里选一个日期用 date-picker；展示日程体系才用 calendar
- **变体选择**：
  - `月视图`：按月展示日期网格，支持月份切换 → 用于 默认视图，选择或展示某一天
  - `年视图`：按年展示 12 个月份卡片 → 用于 快速定位年份或选择整月
  - `范围选择`：range 开启后在月视图中选择起止日期区间 → 用于 预订周期、活动起止时间等区间场景
  - `面板模式`：panel 模式去除完整头部，仅保留精简控制 → 用于 嵌入侧边栏、筛选器等紧凑空间
  - `自定义单元格`：dateCellRender/dateInnerContent/monthCellRender 自定义日期内容 → 用于 在日期中展示日程、标记或统计信息
- **必须实现的状态**：default, hover, selected, disabled
- **使用要点**：范围选择需配合 range 与 onChange 完整处理起止值 | 自定义单元格渲染时保持日期可读性，避免信息过度堆叠 | 为日历提供明确的年月上下文，辅助键盘与读屏用户定位
- **禁止臆造**：不虚构周起始日可配置等未提供能力 | 不杜撰农历、节假日等内置展示（需自行通过单元格渲染实现） | 不在面板模式下虚构完整头部功能
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-white`（纯白（不随主题反转））；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦当前日期单元格 ; ArrowLeft/ArrowRight: 切换前一天/后一天 ; ArrowUp/ArrowDown: 切换前一周/后一周 ; Enter/Space: 选中当前聚焦日期
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-calendar.html` ｜ **契约**：`components/calendar.json`

### `card` — Card

- **是什么**：卡片，以容器形式组织标题、内容与操作，支持封面、加载骨架与悬浮效果。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：卡片；区块容器；面板；信息组
- **肉眼特征**：白底容器（bg-2）+ 4~8px 圆角 + 标题/内容/操作区，可悬浮投影
- **易混怎么办**：纯列表条目用 list；同类信息组用 descriptions；包裹成块才用 card
- **变体选择**：
  - `基础卡片`：标题 + extra 操作区 + 内容区 → 用于 信息分组与页面区块的基础容器
  - `图文卡片`：Card.Meta 组合封面、标题与描述 → 用于 商品、文章、成员等图文并茂的内容卡片
  - `悬浮卡片`：hoverable 开启后悬停浮起 → 用于 可点击选择或需要强调层级的内容卡片
  - `加载卡片`：loading 显示骨架屏占位 → 用于 内容异步加载中的反馈
  - `操作区卡片`：actions 底部按钮区 → 用于 卡片级操作（查看详情、编辑、删除）
  - `无边框卡片`：bordered=false 去除边框 → 用于 嵌入深色或色块背景，弱化容器边界
- **必须实现的状态**：default, hover, loading
- **使用要点**：标题保持简洁，extra 用于高频操作，actions 用于卡片级低频操作 | loading 时保持卡片尺寸稳定，避免布局跳动 | hoverable 仅用于可交互卡片，纯展示卡片不要开启
- **禁止臆造**：不虚构卡片点击整卡跳转的默认行为（需自行实现） | 不杜撰阴影层级以外的浮起规格 | 不在 loading 中虚构骨架动画的专有参数
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-border-2`（默认边框：输入框、卡片描边）；`--shadow1-down`（轻投影·down方向（0 0 5/10/20px 黑 10% 的第 1 档））；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦卡片内可交互元素（extra 操作区、actions 按钮） ; Enter/Space: 触发聚焦的按钮
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-card.html` ｜ **契约**：`components/card.json`

### `carousel` — Carousel

- **是什么**：轮播，循环展示多张幻灯片，支持自动播放、指示器、方向箭头与多种切换动画。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：轮播；banner；走马灯；banner 图切换
- **肉眼特征**：一块图片区 + 底部指示点/箭头
- **易混怎么办**：内容切换用 tabs；纯展示广告位才用 carousel
- **变体选择**：
  - `滑动轮播`：animation=slide 水平/垂直平移切换 → 用于 默认轮播形态，适用于 Banner、图片墙
  - `卡片轮播`：animation=card 中间高亮两侧层叠 → 用于 突出主卡片的同时展示相邻内容
  - `淡入轮播`：animation=fade 交叉淡入淡出 → 用于 不适合平移的图文内容，如大图 Banner
  - `垂直轮播`：direction=vertical 垂直方向切换 → 用于 窄高布局（如侧边栏公告）
  - `指示器样式`：indicators 支持 dot/line/slider 三种样式与四向位置 → 用于 按品牌风格与信息密度选择指示器形态
- **必须实现的状态**：default, hover, active
- **使用要点**：每张幻灯片提供独立的可读内容与替代文本 | 自动播放建议提供暂停入口或悬停暂停，避免内容过快跳转 | 指示器位置避免遮挡关键内容
- **禁止臆造**：不虚构触摸滑动回弹等未声明行为 | 不杜撰指示器之外的页码数字形态 | 不在多图场景虚构缩略图导航
- **键盘**：Tab: 聚焦轮播容器 ; ArrowLeft/ArrowRight: 切换上一张/下一张（水平方向） ; ArrowUp/ArrowDown: 切换上一张/下一张（垂直方向）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-carousel.html` ｜ **契约**：`components/carousel.json`

### `collapse` — Collapse

- **是什么**：折叠面板，将内容分组收纳，点击标题展开/收起，支持手风琴模式。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：折叠面板；手风琴；展开收起；高级设置收纳；折起；折叠；把内容折起来；收起展开
- **肉眼特征**：标题行 + 箭头，点击展开内容段
- **易混怎么办**：同级并列视图用 tabs；长表单分节用 collapse
- **变体选择**：
  - `基础折叠`：多个面板可独立展开/收起 → 用于 FAQ、设置项等长内容分组
  - `手风琴`：accordion 模式同一时刻仅展开一项 → 用于 同一层级信息互斥展示，如分类导航
  - `禁用项`：Item 设置 disabled 禁止展开 → 用于 未开放或无权限的面板
  - `图标位置`：expandIconPosition 控制展开图标 left/right → 用于 按内容与版式调整展开图标方位
  - `额外操作`：Item extra 在标题右侧附加操作区 → 用于 面板级操作（复制链接、删除等）
- **必须实现的状态**：default, expanded, hover, disabled
- **使用要点**：标题文案应能概括内容，便于快速扫描 | 默认展开项不宜过多，避免页面过长 | extra 操作区避免与展开交互冲突
- **禁止臆造**：不虚构面板拖拽排序等未提供能力 | 不杜撰无边框变体（需自行样式覆盖） | 不在 disabled 面板上保留可聚焦行为
- **常用 Token**：`--color-border-2`（默认边框：输入框、卡片描边）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-4`（禁用态文字）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 在面板标题间移动焦点 ; Enter/Space: 切换当前面板展开/收起
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-collapse.html` ｜ **契约**：`components/collapse.json`

### `comment` — Comment

- **是什么**：评论，展示作者、时间与内容，支持操作区与嵌套回复结构。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：评论；回复；留言
- **肉眼特征**：头像 + 作者时间 + 内容 + 操作区，支持嵌套
- **易混怎么办**：动态/记录流用 timeline 或 list；有回复树才用 comment
- **变体选择**：
  - `基础评论`：头像 + 作者 + 时间 + 内容 → 用于 评论区、动态流中的单条评论
  - `嵌套回复`：通过 children 递归嵌套子评论 → 用于 多级回复讨论（如楼层式评论）
  - `操作区评论`：actions 提供点赞/回复等操作，align 控制左/右对齐 → 用于 需要评论级交互的讨论场景
- **必须实现的状态**：default, hover
- **使用要点**：时间信息保持简洁格式（如 5 分钟前） | 嵌套层级建议不超过 2~3 层，避免阅读困难 | 操作区提供明确的语义文案（点赞/回复/删除）
- **禁止臆造**：不虚构评论的折叠、高亮、楼层号等未提供能力 | 不杜撰时间自动格式化规则（由业务传入） | 不在纯展示评论上添加键盘操作
- **常用 Token**：`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）；若配置 actions，操作按钮遵循 Tab 聚焦、Enter/Space 触发的标准按钮交互
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-comment.html` ｜ **契约**：`components/comment.json`

### `descriptions` — Descriptions

- **是什么**：描述列表，以键值对形式展示信息，支持水平/内联/垂直布局与多列。
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：详情；键值对；基本信息展示
- **肉眼特征**：“标签: 值”网格，可带边框
- **易混怎么办**：可编辑字段用 form；只读信息块用 descriptions
- **变体选择**：
  - `水平布局`：layout=horizontal 默认，label 在左 value 在右 → 用于 对象属性信息的常规展示
  - `内联布局`：layout=inline 条目连续横向排布 → 用于 紧凑的元信息行（如文件属性）
  - `垂直布局`：layout=vertical label 在上 value 在下 → 用于 强调值内容或空间充裕的场景
  - `带边框`：bordered 表格样式，行列分隔线 → 用于 需要明确边界的信息表格
  - `多列`：column 设置列数并支持响应式断点 → 用于 大屏多列排布、小屏自动收缩
- **必须实现的状态**：default
- **使用要点**：label 保持简短统一，value 过长时可省略或换行 | bordered 模式注意行间距与内容密度 | 数据量少时优先 horizontal，信息密集时用 bordered 多列
- **禁止臆造**：不虚构排序、筛选等交互能力 | 不杜撰响应式断点之外的列数规则 | 不在纯展示组件上添加焦点行为
- **常用 Token**：`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-descriptions.html` ｜ **契约**：`components/descriptions.json`

### `empty` — Empty

- **是什么**：空状态，在无数据场景展示插画图标、说明文案与可选操作。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：空状态；暂无数据；没有结果；空数据；空数据提示；数据为空；暂无内容；空提示
- **肉眼特征**：居中插画/图标 + 说明文字 + 可选操作按钮
- **易混怎么办**：加载中用 spin/skeleton；错误整页用 result；无数据占位才用 empty
- **变体选择**：
  - `默认空状态`：内置空状态插画图标 + 默认说明 → 用于 列表/表格无数据时的通用提示
  - `自定义图标`：icon 自定义图标内容 → 用于 按场景替换语义图标（如搜索无结果）
  - `自定义图片`：imgSrc 自定义图片 → 用于 品牌插画或情感化空状态
  - `带操作`：children 放置操作按钮（如刷新、新建） → 用于 引导用户执行动作以恢复数据
- **必须实现的状态**：default
- **使用要点**：文案应说明为何为空并给出下一步指引 | 空状态应与页面整体居中布局，视觉留白充足 | 图标保持装饰性，关键信息放在 description 文案中
- **禁止臆造**：不虚构自动加载重试等行为 | 不杜撰多种内置插画风格（仅一种内置插画） | 不在纯展示空状态上添加键盘操作
- **常用 Token**：`--color-text-3`（第三级文字：次要信息、辅助说明、时间戳）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）；children 操作按钮遵循按钮组件 Tab/Enter/Space 交互
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-empty.html` ｜ **契约**：`components/empty.json`

### `image` — Image

- **是什么**：图片，支持懒加载、多种适配裁切与点击查看大图的预览遮罩。
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：图片；预览大图；缩略图
- **肉眼特征**：带懒加载/失败占位的图片块，点击遮罩放大
- **易混怎么办**：图片选择/上传用 upload；纯展示用 image
- **变体选择**：
  - `基础图片`：常规图片展示，可设置宽高 → 用于 页面中的静态图片内容
  - `可预览图片`：preview（默认开启）点击打开大图遮罩预览 → 用于 商品图、相册图等需要查看大图的场景
  - `懒加载`：loading=lazy 进入视口后再加载 → 用于 长列表中的大量图片，减少首屏请求
  - `适配裁切`：fit 控制 contain/cover/fill/none/scale-down，position 控制定位 → 用于 固定尺寸容器内的图片适配
  - `加载失败`：error/fallback 提供失败占位 → 用于 图片不可用时的兜底展示
  - `标题描述`：title/description 在预览中展示 → 用于 为图片补充说明信息
- **必须实现的状态**：default, hover, loading, error
- **使用要点**：始终提供有意义的 alt 文本，装饰性图片可留空并 aria-hidden | 大图列表优先开启懒加载 | 固定容器内使用 fit 控制裁切，避免图片变形
- **禁止臆造**：不虚构图片压缩、滤镜等编辑能力（预览仅缩放/旋转/下载） | 不杜撰预览外弹窗形态（预览为遮罩层） | 不在无预览场景添加键盘打开行为
- **常用 Token**：`--color-mask-bg`（Modal/Drawer 遮罩底色（亮 40% / 暗 60% 黑））；`--color-white`（纯白（不随主题反转））；`--color-text-1`（最高层级文字色：标题与正文默认色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦预览触发区域 ; Enter/Space: 打开图片预览 ; Esc: 关闭预览遮罩 ; Tab: 预览打开时在工具栏按钮（缩放/旋转/下载）间移动焦点
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-image.html` ｜ **契约**：`components/image.json`

### `list` — List

- **是什么**：列表：以行或网格形式展示同构数据集合，支持分页、加载更多、滚动加载与虚拟滚动
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：列表；条目流；信息流
- **肉眼特征**：等宽条目纵向堆叠，行间分割线，可带分页/加载更多
- **易混怎么办**：需要列对齐/排序的结构数据用 table
- **变体选择**：
  - `default`：基础列表：上下分割线分隔的行式列表，可配 bordered 边框与 split 分割线 → 用于 消息、任务、搜索结果等垂直数据流
  - `grid`：网格列表：通过 grid 属性按列数/响应式断点（xs~xxl）栅格排布条目 → 用于 商品、图片、卡片类数据的网格展示
  - `hoverable`：可悬停行：hoverable 开启后行背景悬停高亮，提示可交互 → 用于 行内含操作、点击行有跳转或抽屉等交互
  - `loading`：加载态：loading 时列表区域展示 Spin 加载指示 → 用于 数据异步加载期间占位
- **必须实现的状态**：default, hover, loading, empty
- **使用要点**：数据项结构一致时优先用 List 而非手写循环 div | 分页/加载更多/滚动加载/虚拟滚动按数据规模选择，避免一次性渲染万级数据 | grid 模式结合响应式断点配置列数，保证小屏可用 | hoverable 仅用于行确实可交互的场景
- **禁止臆造**：不得虚构 List 不存在的拖拽排序、滑动删除等交互（源启未内置） | 不得新增官方不存在的变体 class | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-border-1`（最浅边框：分割线）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）；`--font-size-body-3`（14px 正文基准）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 依次聚焦行内的可交互元素（链接、按钮等） ; Enter: 触发已聚焦元素的操作 ; Space: 触发已聚焦元素的操作（如按钮）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-list.html` ｜ **契约**：`components/list.json`

### `popover` — Popover

- **是什么**：气泡卡片：以浮层形式展示额外内容或操作区，支持 hover/click/focus 触发与十二方位定位
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：气泡卡片；浮层详情；快捷操作面板
- **肉眼特征**：浅色浮层卡片，可交互内容
- **易混怎么办**：纯文字说明用 tooltip；收纳菜单用 dropdown；确认用 popconfirm
- **变体选择**：
  - `default`：默认气泡：白色卡片 + 箭头 + 可选标题与正文内容 → 用于 次要说明、快捷操作区等轻量浮层
  - `no-arrow`：无箭头气泡：arrow=false 去除箭头指示 → 用于 浮层与触发器视觉关系已足够清晰、空间局促时
  - `controlled`：受控气泡：通过 popupVisible/onVisibleChange 由业务完全控制显隐 → 用于 需要联动其他状态或自定义开关逻辑时
- **必须实现的状态**：default, hover, focus, disabled
- **使用要点**：内容超过纯文本说明（含操作、表单、富内容）时用 Popover，纯文字说明用 Tooltip | 关键操作浮层建议 trigger=click 而非 hover，避免误触 | 气泡内容默认不随滚动容器位移时配置 popupContainer | 受控显隐时同步管理 popupVisible 与 onVisibleChange
- **禁止臆造**：不得虚构气泡内的表单校验、级联等 Popover 未内置能力 | 不得新增官方不存在的变体与方位枚举 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--shadow3-down`（重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档））；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--z-index-popup`（层级档位（1000））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入触发器 ; Enter: trigger=click 时切换气泡显隐 ; Space: 同 Enter 切换显隐 ; Esc: 关闭气泡（escToClose 默认 true） ; Tab: 焦点进入气泡内可聚焦内容
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-popover.html` ｜ **契约**：`components/popover.json`

### `progress` — Progress

- **是什么**：进度条：以线形或圆形展示任务完成进度，支持状态色、分段步进与缓冲进度
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：进度条；完成度；百分比
- **肉眼特征**：线形轨道或圆环，可带状态色/分段
- **易混怎么办**：可拖拽取值用 slider；不确定加载用 spin
- **变体选择**：
  - `line`：线形进度条：横向条状填充，可选 steps 分段显示 → 用于 线性流程进度、上传/下载百分比
  - `circle`：圆形进度环：环形描边展示百分比 → 用于 仪表盘、能力值等需要环形视觉的场景
  - `steps`：分段步进：line + steps 将进度按固定段数离散展示 → 用于 步骤感强的流程进度（如分 N 段）
  - `buffer`：缓冲进度：line 形态下 buffer 属性显示浅色缓冲轨道 → 用于 音视频加载等有缓冲概念的进度
- **必须实现的状态**：default, error, success, warning, empty
- **使用要点**：进度变化频繁时保持 percent 受控更新，动画由组件平滑过渡 | error/success/warning 状态使用对应 status 而非自定义颜色 | 分段步进适用于离散步骤，连续百分比用普通 line | 无障碍场景务必保留 showText 或 aria-valuetext
- **禁止臆造**：不得虚构加载动画条纹、渐变描边等官方不存在的形态 | 不得新增官方不存在的状态枚举（如 paused） | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-progress.html` ｜ **契约**：`components/progress.json`

### `skeleton` — Skeleton

- **是什么**：骨架屏：内容加载完成前以灰色占位块勾勒页面结构，降低等待焦虑
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：骨架屏；加载占位
- **肉眼特征**：灰底（fill-2）圆角块阵列勾勒将出现的布局
- **易混怎么办**：已有内容的局部加载用 spin 遮罩；首屏结构未知用 skeleton
- **变体选择**：
  - `paragraph`：段落骨架：text/paragraph 渲染多行文本占位 → 用于 详情页、列表页正文加载
  - `title`：标题骨架：title 渲染标题行占位 → 用于 页面标题或卡片标题加载
  - `avatar`：头像骨架：avatar 渲染圆形头像占位 → 用于 用户信息、评论列表加载
  - `image`：图片骨架：image 渲染方形/圆形图片占位 → 用于 图片卡片、画廊加载
  - `custom`：自定义组合：通过 text/title/avatar/image 属性组合自定义占位布局 → 用于 复杂页面按真实结构定制骨架
- **必须实现的状态**：default, loading
- **使用要点**：页面或区块首次加载时使用，避免空白闪烁 | 骨架结构尽量贴近真实内容布局，减少加载完成后的跳动 | 加载时间极短（<300ms）的请求可不显示骨架 | loading=false 时通过 children 渲染真实内容
- **禁止臆造**：不得虚构骨架屏的点击、拖拽等交互 | 不得新增官方不存在的占位形态（如表格骨架行）——用组合属性实现 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--border-radius-small`（2px：最小控件（Checkbox 内衬、Tag 描边细节））；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-skeleton.html` ｜ **契约**：`components/skeleton.json`

### `statistic` — Statistic

- **是什么**：统计数值：突出展示关键指标数字，支持精度、千分位、前后缀与数值滚动动画
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：KPI；指标卡；大数字；数据统计
- **肉眼特征**：小号标签 + 加粗大号数字，可带前后缀/涨跌
- **易混怎么办**：独立展示用 statistic；装进卡片组合格式用 statistic 的 card 变体，不手拼 font-size
- **变体选择**：
  - `default`：基础统计：标题 + 大号数值 → 用于 指标卡、数据看板核心数字
  - `prefix-suffix`：前后缀统计：prefix/suffix 在数值前后附加符号、单位或图标 → 用于 金额单位、百分比符号、货币符号等
  - `count-up`：数值动画：countUp 使数值从起始值滚动到目标值 → 用于 页面进入时的指标呈现动画
  - `loading`：加载中：loading 时数值区域显示骨架占位 → 用于 指标异步获取期间
  - `card`：卡片容器：灰底 fill-1 + 8px 圆角 + 16px 内边距，作为独立统计卡片承载数值 → 用于 指标看板中多个独立统计卡片并排
- **必须实现的状态**：default, value-tone, loading
- **使用要点**：核心指标用 Statistic 统一视觉，保证数值层级一致 | 金额类数据开启 groupSeparator 千分位 | 需要动画呈现时用 countUp，但避免在数据高频刷新时使用 | 指标含义通过 title 或 aria-label 明确表达
- **禁止臆造**：不得虚构趋势箭头、迷你图等 Statistic 未内置能力 | 不得新增官方不存在的变体与状态 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-danger-6`（危险/红第 6 档（底层 red）） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-statistic.html` ｜ **契约**：`components/statistic.json`

### `table` — Table

- **是什么**：表格：以行列结构展示与操作结构化数据，支持排序、筛选、分页、固定列头、行选择、树形数据、虚拟滚动与列宽拖拽
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：表格；列表页主体；数据列表；排序；列筛选
- **肉眼特征**：列头 + 行网格，可勾选/排序/分页/固定列
- **易混怎么办**：同构条目无列头用 list；键值详情用 descriptions；卡片化条目流用 card 组合
- **变体选择**：
  - `default`：基础表格：bordered 边框 + split 分割线 + hover 行高亮 → 用于 通用结构化数据展示
  - `borderless`：开放式表格：无左右外边框、无圆角，仅保留行间分割线，表头浅灰底 → 用于 以卡片承载内容、需开放式观感的列表页
  - `stripe`：斑马纹表格：stripe 开启隔行变色 → 用于 行数较多、需提升可读性的场景
  - `sortable`：可排序：列配置 sortable + sorter 点击表头排序 → 用于 数值、时间、名称等需要排序的列
  - `filterable`：可筛选：列配置 filterable + filters 弹出筛选面板 → 用于 状态、分类等枚举维度筛选
  - `fixed`：固定列/固定表头：scroll.y 固定表头、columns[].fixed 固定左右列 → 用于 长表格滚动查看时保持表头与关键列可见
  - `row-selection`：行选择：rowSelection 提供 checkbox/radio 多选或单选，支持全选 → 用于 批量操作、勾选目标行
  - `expanded`：展开行：expandedRowRender 展开详情行 → 用于 主行 + 次要详情信息的层级展示
  - `tree`：树形数据：data 含 children 时渲染树形层级，可展开折叠 → 用于 组织架构、目录层级等树形数据表格
  - `virtualized`：虚拟滚动：virtualListProps 启用，仅渲染可视区行 → 用于 万级以上的大数据量表格
- **必须实现的状态**：default, hover, selected, loading, empty
- **使用要点**：列多时用 scroll 固定表头与关键列，避免横向迷失 | 数据量上万且需滚动浏览时启用虚拟滚动 | 行选择默认 checkStrictly 父子独立，树形数据按需关闭父子联动 | 排序/筛选逻辑通过 sorter/onFilter 交由组件触发，业务只维护数据 | 右键菜单依赖操作列：仅当行存在 td.cecoder-table-operation 内按钮时显示，菜单项与操作按钮保持功能等价
- **禁止臆造**：不得虚构单元格编辑、列隐藏面板等 Table 未内置能力（需业务自建） | 不得新增官方不存在的变体 class 与状态 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-border-1`（最浅边框：分割线）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-fill-1`（最浅填充：hover 底色、表头/标签浅灰面）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-1`（主色/弧蓝第 1 档（底层 cecoderblue））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 依次聚焦表头排序/筛选按钮与行内可交互元素 ; Enter: 触发已聚焦的排序/筛选/展开操作 ; Space: 在聚焦的行复选框上切换选中（rowSelection） ; ↑/↓/←/→: 按 grid 模式在单元格间移动焦点（需实现方配合 aria 网格键盘导航） ; 右键菜单打开后：Esc 关闭（菜单项不参与键盘焦点导航，鼠标点击触发）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-table.html` ｜ **契约**：`components/table.json`

### `tag` — Tag

- **是什么**：标签：用于标识、分类与状态展示的小型标记，支持状态色、可关闭与可选中
- **分类/覆盖**：data-display ｜ mapped
- **PRD 里长这样（识别）**：标签；状态标记；分类；类型小标；已发布/草稿
- **肉眼特征**：小面积色块/描边圆角 2px，文字 12px；状态色取自语义 light-1 底 + 语义色字
- **易混怎么办**：数字/圆点角标用 badge；可点击多关键词输入用 input-tag；可筛选标签组用 tag 的 checkable 变体
- **变体选择**：
  - `default`：默认标签：预设色渲染为浅色底 + 深色文字 → 用于 状态标识、分类标记（成功/危险/普通等）
  - `bordered`：描边标签：bordered 控制边框显示（默认带边框） → 用于 需更清晰边界感的标签
  - `solid`：实心标签：color 传自定义色值时渲染为实心底 + 白色文字 → 用于 强调品牌色或自定义主题色的标签
  - `closable`：可关闭标签：closable 显示关闭按钮，onClose 回调 → 用于 可移除的筛选条件、已选标签集合
  - `checkable`：可选中标签：checkable 使标签可被点击选中/取消选中 → 用于 多选筛选、偏好选择
- **必须实现的状态**：default, hover, checked, disabled
- **使用要点**：状态标识优先用预设色语义（success/danger/warning/normal），保持全局一致 | 可关闭标签需同步维护移除后的数据状态 | 同一页面的标签色彩语义应统一，避免滥用自定义色 | Tag 只承载短文本，长文本用其他容器
- **禁止臆造**：不得虚构 Tag 的拖拽、复制等官方不存在的交互 | 不得新增官方不存在的颜色枚举与变体 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-light-1`（主色/弧蓝浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-success-light-1`（成功/绿浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-danger-light-1`（危险/红浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-warning-light-1`（警告/橙浅色背景第 1 档（Alert/Tag 底色、选中底色）） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 聚焦可交互标签（checkable/closable） ; Enter: 触发切换选中（checkable）或触发关闭（closable） ; Space: 切换选中状态（checkable） ; Tab: 焦点移出关闭按钮
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-tag.html` ｜ **契约**：`components/tag.json`

### `timeline` — Timeline

- **是什么**：时间轴：按时间顺序或流程阶段展示事件序列，支持垂直/水平方向、状态节点与自定义节点
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：时间轴；操作日志；流程记录；动态
- **肉眼特征**：纵向节点线，圆点 + 时间内容
- **易混怎么办**：分步向导（可点可推进）用 steps；纯记录展示用 timeline
- **变体选择**：
  - `vertical`：垂直时间轴：节点纵向排列，labelPosition 控制内容左右布局 → 用于 订单流转、审核流程、版本历史等时间序列
  - `horizontal`：水平时间轴：节点横向排列 → 用于 横向流程、步骤概览
  - `custom-dot`：自定义节点：customDot 用自定义内容替换默认圆点 → 用于 需要图标、图片等强视觉节点
  - `pending`：幽灵节点：pending 在末尾展示待处理节点 → 用于 流程进行中的最后一步
- **必须实现的状态**：default, loading, empty
- **使用要点**：时间序列、流程阶段等有序信息用 Timeline | 节点状态语义（完成/进行中）用实心/空心点区分，必要时配合文字 | 方向与数据量匹配：节点多、内容长用垂直，概览类用水平 | 自定义节点时保持节点视觉统一，避免喧宾夺主
- **禁止臆造**：不得虚构时间轴的点击展开、拖拽排序等官方不存在的交互 | 不得新增官方不存在的变体与状态枚举 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-timeline.html` ｜ **契约**：`components/timeline.json`

### `tooltip` — Tooltip

- **是什么**：文字气泡：悬停或聚焦时在元素旁展示简短的文字说明，深色底 + 箭头
- **分类/覆盖**：data-display ｜ covered
- **PRD 里长这样（识别）**：文字提示；hover 说明；气泡注释
- **肉眼特征**：深色底小气泡（--color-tooltip-bg）+ 箭头，hover 即现
- **易混怎么办**：气泡里有内容/操作/链接用 popover；纯一行说明用 tooltip
- **变体选择**：
  - `default`：默认气泡：深色底（--color-tooltip-bg）白字 + 箭头 → 用于 图标、按钮、省略文本的补充说明
  - `mini`：迷你气泡：mini 缩小字号与内边距 → 用于 极简辅助说明、紧凑界面
  - `click`：点击触发：trigger=click 点击切换显隐 → 用于 移动端或需要主动开合的说明
- **必须实现的状态**：default, hover, focus
- **使用要点**：仅承载简短文字说明，长内容/可交互内容用 Popover | 图标类操作必须配 Tooltip 提供可访问名称 | 悬停触发不适合触屏场景，移动端改用 click | 触发器为禁用元素时无法触发 hover，需用包装元素承载
- **禁止臆造**：不得在 Tooltip 内放按钮、链接等可交互内容（官方不承诺焦点可达） | 不得新增官方不存在的变体与行为 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-tooltip-bg`（Tooltip 深色底）；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）；`--z-index-popup`（层级档位（1000））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入触发器 ; Enter: trigger=click 时切换显隐 ; Space: 同 Enter 切换显隐 ; Esc: 关闭气泡（escToClose） ; Tab: 焦点移出后气泡关闭（focus 触发）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-tooltip.html` ｜ **契约**：`components/tooltip.json`

### `tree` — Tree

- **是什么**：树形控件：展示层级数据并支持展开折叠、选择、勾选与拖拽排序
- **分类/覆盖**：data-display ｜ new
- **PRD 里长这样（识别）**：树形目录；文件树；组织架构树
- **肉眼特征**：层级缩进 + 展开三角，可勾选/拖拽
- **易混怎么办**：下拉里的树用 tree-select；表格树形数据用 table 的树形能力
- **变体选择**：
  - `default`：基础树：展开/折叠 + 单击选中节点 → 用于 目录、组织架构等层级导航
  - `checkable`：可勾选树：checkable 提供多选勾选框，支持父子联动 → 用于 权限分配、多选分类
  - `line`：连接线树：showLine 显示节点间的层级连接线 → 用于 需要清晰层级关系的展示
  - `draggable`：可拖拽树：draggable 拖拽节点调整层级，allowDrop 控制落点 → 用于 分类管理、层级重排
  - `virtualized`：虚拟滚动：virtualListProps 启用，仅渲染可视区节点 → 用于 节点数量巨大的树
- **必须实现的状态**：default, hover, selected, checked, disabled, expanded
- **使用要点**：层级明确的数据用 Tree，扁平数据用 List/Table | 大数据树开启虚拟滚动，避免渲染卡顿 | 勾选语义（父子联动）在受控模式下由业务维护 checkedKeys | 拖拽前明确 allowDrop 规则，防止破坏数据层级
- **禁止臆造**：不得虚构 Tree 的右键菜单、行内编辑等官方不存在的交互（需业务自建） | 不得新增官方不存在的变体与状态 | 不得用 外部 CSS 框架/Lucide 替代组件与图标体系
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-1`（主色/弧蓝第 1 档（底层 cecoderblue））；`--color-fill-2`（浅填充：表头底、骨架屏底、输入 disabled 底）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--color-border-2`（默认边框：输入框、卡片描边）；`--border-radius-small`（2px：最小控件（Checkbox 内衬、Tag 描边细节））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入树并聚焦当前（或根）节点 ; ↑/↓: 在相邻可见节点间移动焦点 ; →: 展开当前节点（已展开则移到第一个子节点） ; ←: 折叠当前节点（已折叠则移到父节点） ; Enter: 选中当前节点
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-tree.html` ｜ **契约**：`components/tree.json`

### `alert` — Alert

- **是什么**：警告提示，在页面内展示需要引起注意的成功/信息/警告/错误提示，可关闭、可带操作项，可用作顶部公告。
- **分类/覆盖**：feedback ｜ covered
- **PRD 里长这样（识别）**：提示条；警告横幅；通知栏；页面内提示；通栏提醒；顶部公告；通栏公告；页面顶部通栏提示
- **肉眼特征**：页面/区块内的通栏色底条，左图标 + 文案 +（可关闭/操作）
- **易混怎么办**：瞬时轻提示自动消失用 message；页面角落卡片用 notification；通栏公告用 alert 的 banner 变体
- **变体选择**：
  - `info`：信息提示（默认）：弧蓝图标 + 浅蓝底 → 用于 中性说明、功能提示
  - `success`：成功提示：绿色图标 + 浅绿底 → 用于 操作成功后的正向反馈
  - `warning`：警告提示：橙色图标 + 浅橙底 → 用于 需注意但不阻断的警示
  - `error`：错误提示：红色图标 + 浅红底 → 用于 错误、失败、危险信息
  - `banner`：顶部公告模式（banner=true）：全宽铺开、无边框圆角 → 用于 页面顶部全局公告
- **必须实现的状态**：default, hover, focus
- **使用要点**：type 仅限 info/success/warning/error 四种官方类型 | closable=true 时提供关闭入口，点击触发 onClose | action 用于在右侧放置次要操作（如链接、按钮） | banner=true 用作页面顶部全局公告 | 背景用 --color-*-light-1，图标用对应 --color-*-6，禁止硬编码 hex
- **禁止臆造**：不得虚构其他 type 枚举或自定义颜色变体 | 不得添加官方不存在的展开/收起（expandable）能力 | 不得用 外部 CSS 框架/Lucide 替代 源启图标与 token | 不得覆盖原生 role="alert"
- **常用 Token**：`--color-primary-light-1`（主色/弧蓝浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-success-light-1`（成功/绿浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-warning-light-1`（警告/橙浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-danger-light-1`（危险/红浅色背景第 1 档（Alert/Tag 底色、选中底色））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-danger-6`（危险/红第 6 档（底层 red）） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入关闭按钮/操作项 ; Enter: 触发关闭按钮（触发 onClose） ; Space: 触发关闭按钮 ; Tab: 焦点移出组件
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-alert.html` ｜ **契约**：`components/alert.json`

### `drawer` — Drawer

- **是什么**：抽屉，从屏幕四边滑出的浮层面板，用于承载详情、编辑等次级任务，支持遮罩、Esc 关闭与焦点锁定。
- **分类/覆盖**：feedback ｜ covered
- **PRD 里长这样（识别）**：抽屉；侧滑面板；右侧详情；详情面板；滑出面板；侧边详情；右滑面板
- **肉眼特征**：贴边滑出浮层，可保留背景操作
- **易混怎么办**：必须打断的确认/短表单用 modal；长表单、详情、筛选面板用 drawer
- **变体选择**：
  - `default`：标准抽屉：标题栏 + 关闭按钮 + 内容区 + 底部按钮组 → 用于 需要用户聚焦完成的次级任务（表单、详情）
  - `no-footer`：无底部按钮组（footer=null） → 用于 纯展示型抽屉，不承载确认/取消操作
- **必须实现的状态**：default, loading, focus
- **使用要点**：placement 仅 top/right/bottom/left，默认 right | left/right 用 width、top/bottom 用 height 控制尺寸（默认 250） | maskClosable 控制点击遮罩关闭，escToExit 控制 Esc 关闭 | footer=null 隐藏按钮组，footer 可自定义节点 | confirmLoading 防止确认操作重复提交
- **禁止臆造**：不得虚构 size 尺寸档位枚举（官方仅 width/height） | 不得移除焦点锁定或 Esc 关闭的默认行为 | 不得用 外部 CSS 框架/Lucide 替代 源启组件与 token
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-mask-bg`（Modal/Drawer 遮罩底色（亮 40% / 暗 60% 黑））；`--shadow3-down`（重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档））；`--color-border-1`（最浅边框：分割线）；`--font-size-title-1`（16px 小标题）；`--spacing-7`（间距档位 7：2px 步进体系第 7 档）；`--spacing-6`（间距档位 6：2px 步进体系第 6 档）；`--z-index-drawer`（层级档位（1001））
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点在抽屉内循环（FocusLock，focusLock 默认 true） ; Shift+Tab: 焦点反向循环 ; Esc: 关闭抽屉（escToExit 默认 true，触发 onCancel） ; Enter: 触发聚焦的按钮（确认/取消）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-drawer.html` ｜ **契约**：`components/drawer.json`

### `message` — Message

- **是什么**：全局消息提示，以轻量浮层在页面顶部/底部短暂展示操作反馈，自动消失，可全局配置。
- **分类/覆盖**：feedback ｜ covered
- **PRD 里长这样（识别）**：轻提示；toast；操作反馈
- **肉眼特征**：页面顶部短条浮出自动消失，无操作区
- **易混怎么办**：需持续可见/带操作 → alert；角落卡片带标题正文 → notification；需决策 → modal
- **变体选择**：
  - `info`：信息提示（默认）：弧蓝图标 → 用于 中性操作反馈
  - `success`：成功提示：绿色图标 → 用于 操作成功反馈
  - `error`：错误提示：红色图标 → 用于 操作失败反馈
  - `warning`：警告提示：橙色图标 → 用于 警示性反馈
  - `loading`：加载提示：旋转图标 → 用于 异步操作进行中
  - `normal`：普通提示：无图标 → 用于 不需要语义图标的纯文本提示
- **必须实现的状态**：default, hover, focus
- **使用要点**：通过 Message.info/success/warning/error/loading/normal 静态方法或 useMessage 调用 | duration 控制自动关闭时长（默认 3000ms），0 表示不自动关闭 | position 仅 top/bottom | closable 显示关闭按钮，onClose 回调 | Message.config 全局配置（duration/maxStack/position 等）
- **禁止臆造**：不得虚构官方不存在的 type（仅 info/success/error/warning/loading/normal） | 不得声称原生 Esc 关闭（官方未实现，需应用层补充） | 不得用 外部 CSS 框架/Lucide 替代 源启图标与 token
- **常用 Token**：`--color-bg-popup`（弹层通用背景（等价 bg-5））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-border-2`（默认边框：输入框、卡片描边）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档）） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点移至关闭图标（可聚焦性需使用方保证） ; Enter: 触发关闭按钮 ; Space: 触发关闭按钮
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-message.html` ｜ **契约**：`components/message.json`

### `modal` — Modal

- **是什么**：对话框，以遮罩 + 居中面板打断用户流程以完成确认、输入等关键操作，支持焦点锁定、Esc 与遮罩点击关闭。
- **分类/覆盖**：feedback ｜ covered
- **PRD 里长这样（识别）**：弹窗；对话框；确认框；编辑弹层
- **肉眼特征**：遮罩 + 居中面板，打断流程
- **易混怎么办**：侧滑宽面板/详情用 drawer；按钮旁小确认用 popconfirm；轻反馈用 message；角落通知用 notification
- **变体选择**：
  - `default`：标准对话框：标题栏 + 右上关闭 + 内容 + 页脚 → 用于 需要用户确认或填写信息的阻断式任务
  - `simple`：简洁模式（simple=true）：无分割线、底部按钮居中、默认不显示右上关闭图标 → 用于 轻量确认/提示弹窗
  - `confirm`：方法型确认框（Modal.confirm/info/success/warning/error） → 用于 代码触发的一次性确认、提示、错误弹窗
- **必须实现的状态**：default, loading, focus
- **使用要点**：visible/onCancel 受控使用；onOk 返回 Promise 时自动进入 confirmLoading | footer=null 隐藏页脚，footer 函数式自定义按钮 | maskClosable 控制遮罩点击关闭，escToExit 控制 Esc 关闭 | hideCancel 仅保留确认按钮 | Modal.confirm/info/success/warning/error 方法型调用（simple 样式）
- **禁止臆造**：不得虚构额外变体或尺寸档位 | 不得移除 role="dialog"/aria-modal 与焦点锁定 | 不得用 外部 CSS 框架/Lucide 替代 源启组件与 token
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--color-mask-bg`（Modal/Drawer 遮罩底色（亮 40% / 暗 60% 黑））；`--shadow3-down`（重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档））；`--color-border-1`（最浅边框：分割线）；`--font-size-title-1`（16px 小标题）；`--font-size-body-3`（14px 正文基准）；`--spacing-8`（间距档位 8：2px 步进体系第 8 档）；`--spacing-9`（间距档位 9：2px 步进体系第 9 档） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点在弹窗内循环（FocusLock，focusLock 默认 true） ; Shift+Tab: 焦点反向循环 ; Esc: 关闭弹窗（escToExit 默认 true，触发 onCancel） ; Enter: 触发聚焦的按钮（确认/取消）
- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）
- **模板**：`preview/component-modal.html` ｜ **契约**：`components/modal.json`

### `notification` — Notification

- **是什么**：通知提醒，在屏幕四角弹出卡片式消息，展示标题与正文，支持操作按钮、手动关闭与自动消失。
- **分类/覆盖**：feedback ｜ new
- **PRD 里长这样（识别）**：通知卡片；系统通知；右上角提醒
- **肉眼特征**：屏幕角落卡片，标题 + 正文 + 操作，可手动关闭
- **易混怎么办**：瞬时轻反馈用 message；页面内嵌提示用 alert；需决策阻断用 modal
- **变体选择**：
  - `info`：信息通知：弧蓝图标 → 用于 中性通知
  - `success`：成功通知：绿色图标 → 用于 异步任务成功通知
  - `error`：错误通知：红色图标 → 用于 任务失败通知
  - `warning`：警告通知：橙色图标 → 用于 需留意的警示通知
  - `normal`：普通通知：无图标（showIcon=false 效果） → 用于 纯文本通知
- **必须实现的状态**：default, hover, focus
- **使用要点**：通过 Notification.info/success/warning/error/normal 静态方法或 useNotification 调用 | duration 默认 3000ms，0 表示不自动关闭 | btn 在卡片底部放置操作按钮（如「查看」「重试」） | Notification.remove(id) 主动移除指定通知 | position 四角可选，默认 topRight
- **禁止臆造**：不得虚构官方不存在的 type（仅 info/success/error/warning/normal） | 不得声称原生 Esc 关闭（官方未实现） | 不得用 外部 CSS 框架/Lucide 替代 源启图标与 token
- **常用 Token**：`--color-bg-2`（一级容器背景：卡片、面板、表格主体、内容区）；`--shadow3-down`（重投影·down方向（0 0 5/10/20px 黑 10% 的第 3 档））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点移至关闭/操作按钮 ; Enter: 触发聚焦的按钮 ; Space: 触发聚焦的按钮
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-notification.html` ｜ **契约**：`components/notification.json`

### `popconfirm` — Popconfirm

- **是什么**：气泡确认框，在触发元素旁弹出确认面板，用于删除、提交等操作的二次确认。
- **分类/覆盖**：feedback ｜ covered
- **PRD 里长这样（识别）**：二次确认；删除确认；气泡确认
- **肉眼特征**：触发元素旁小气泡 + 确定/取消
- **易混怎么办**：确认内需表单/复杂内容用 modal；纯提示不需要确认用 tooltip
- **变体选择**：
  - `default`：标准确认：警示图标 + 文案 + 取消/确认按钮 → 用于 常规操作二次确认
  - `danger`：危险确认：确认按钮配 type=danger → 用于 删除等不可逆危险操作
- **必须实现的状态**：default, hover, disabled, loading
- **使用要点**：onOk 返回 Promise 时确认按钮自动 loading 并防止重复提交 | 危险场景用 okButtonProps={{type:'danger'}} 配置 | position 12 方位按需选择，默认 top | popupVisible/defaultPopupVisible 受控/非受控切换 | trigger 默认 click，可配 hover/focus/contextMenu
- **禁止臆造**：不得虚构 position 之外的方位或额外变体 | 不得声称 Esc 默认关闭（escToClose 官方默认未开启） | 不得用 外部 CSS 框架/Lucide 替代 源启组件与 token
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Enter: 触发确认按钮（onOk） ; Esc: 关闭面板（需开启 escToClose，官方默认关闭） ; Tab: 焦点在取消/确认按钮间移动 ; Shift+Tab: 反向移动
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-popconfirm.html` ｜ **契约**：`components/popconfirm.json`

### `result` — Result

- **是什么**：结果页，用于表单提交、任务完成或异常页面的整页状态展示（成功/错误/信息/警告/404/403/500）。
- **分类/覆盖**：feedback ｜ new
- **PRD 里长这样（识别）**：结果页；提交成功页；404；错误页；完成状态
- **肉眼特征**：整页居中大图标 + 标题 + 说明 + 操作
- **易混怎么办**：区块级提示用 alert；无数据用 empty；整页状态反馈才用 result
- **变体选择**：
  - `success`：成功状态：绿色对勾图标 → 用于 操作完成后的成功页
  - `error`：错误状态：红色叉号图标 → 用于 操作失败页
  - `info`：信息状态：弧蓝感叹号图标（默认） → 用于 中性说明页
  - `warning`：警告状态：橙色感叹号图标 → 用于 警示性结果页
  - `404`：404 页面：插画式图标 → 用于 资源不存在页面
  - `403`：403 页面：插画式图标 → 用于 无权限访问页面
  - `500`：500 页面：插画式图标 → 用于 服务异常页面
- **必须实现的状态**：default, error, warning
- **使用要点**：status 仅 success/error/info/warning/404/403/500/null 七种（默认 info） | 404/403/500 使用官方插画式图标，勿用自定义图片替换 | extra 放置主要操作（返回首页、重试） | 图标色对应语义：success/error/warning/info → --color-success-6/--color-danger-6/--color-warning-6/--color-primary-6
- **禁止臆造**：不得虚构其他 status 枚举 | 不得用自定义图片替换 404/403/500 官方插画 | 不得硬编码颜色 hex，使用语义 token
- **常用 Token**：`--color-success-6`（成功/绿第 6 档（底层 green））；`--color-danger-6`（危险/红第 6 档（底层 red））；`--color-warning-6`（警告/橙第 6 档（底层 orange））；`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-text-1`（最高层级文字色：标题与正文默认色）；`--color-text-2`（次级文字色：普通描述、表头、标签）；`--font-size-body-3`（14px 正文基准）；`--spacing-9`（间距档位 9：2px 步进体系第 9 档） 等
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-result.html` ｜ **契约**：`components/result.json`

### `spin` — Spin

- **是什么**：加载中，页面/区块加载数据时的状态指示器，可包裹内容显示遮罩层，支持延迟显示与加载文案。
- **分类/覆盖**：feedback ｜ new
- **PRD 里长这样（识别）**：加载中；转圈；loading
- **肉眼特征**：环形点 loader，可包裹内容显示遮罩
- **易混怎么办**：首屏结构占位用 skeleton；已知百分比进度用 progress
- **变体选择**：
  - `default`：旋转图标加载（可选 tip 文案） → 用于 常规加载指示
  - `dot`：点状动画加载（dot=true） → 用于 轻量加载场景
  - `wrap`：包裹内容模式：子内容上覆盖半透明遮罩层 → 用于 区块内容加载（loading 仅在含 children 时生效）
  - `custom`：自定义加载元素（icon 自动旋转 / element 不旋转） → 用于 品牌化加载动画或 gif 图
- **必须实现的状态**：default, loading
- **使用要点**：无 children 时展示独立指示器，有 children 时展示遮罩层 | size 为 number（fontSize），官方示例 14/20/32，默认 20 | delay 延迟出现避免快速加载闪烁 | tip 提供加载文案 | dot 切换点状动画
- **禁止臆造**：不得虚构 size 枚举档位（官方为 number 类型） | 不得声称官方自动输出 aria-busy（需使用方透传） | 不得用 外部 CSS 框架/Lucide 替代 源启图标与 token
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-2`（主色/弧蓝第 2 档（底层 cecoderblue））；`--color-primary-4`（主色/弧蓝第 4 档（底层 cecoderblue））；`--color-primary-5`（主色/弧蓝第 5 档（底层 cecoderblue））；`--color-spin-layer-bg`（Spin 局部遮罩底色（半透明））；`--font-size-body-3`（14px 正文基准）；`--spacing-3`（间距档位 3：2px 步进体系第 3 档）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示/加载指示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-spin.html` ｜ **契约**：`components/spin.json`

### `back-top` — BackTop

- **是什么**：回到顶部：滚动超过指定高度后在视口右下角出现圆形按钮，点击平滑滚动回页面顶部。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：返回顶部；回到顶部
- **肉眼特征**：右下角圆形按钮，滚动超过阈值出现
- **易混怎么办**：无其他候选——本页内滚动回顶专用
- **变体选择**：
  - `默认`：主色圆形按钮（--color-primary-6 背景）+ 白色向上箭头图标（IconUp） → 用于 长页面滚动浏览时提供快捷回顶入口
  - `自定义内容`：通过 children 自定义按钮内容（图标/文案），容器与交互逻辑不变 → 用于 需要品牌化图标或自定义文案的回顶入口
- **必须实现的状态**：default, hover, focus
- **使用要点**：用于长页面提供快捷回顶入口 | visibleHeight 控制出现时机，target 指定滚动容器 | children 自定义内容，onClick 处理点击回调
- **禁止臆造**：不得虚构白色底+阴影形态（官方为主色圆形按钮，无 --shadow2-down） | 不得虚构尺寸变体（固定 40px 圆形） | 不得用 外部 CSS 框架/Lucide 替代 源启图标与 token
- **常用 Token**：`--color-primary-6`（主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色）；`--color-primary-5`（主色/弧蓝第 5 档（底层 cecoderblue））；`--color-white`（纯白（不随主题反转））；`--color-primary-light-3`（主色/弧蓝浅色背景第 3 档（Alert/Tag 底色、选中底色））；`--border-radius-circle`（50% 圆形：头像、状态圆点、圆形图标按钮）；`--font-size-body-1`（12px 辅助文字）；`--spacing-9`（间距档位 9：2px 步进体系第 9 档）；`--transition-duration-2`（0.2s 短过渡）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入返回按钮 ; Enter: 触发返回顶部（原生 button） ; Space: 触发返回顶部（原生 button）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-back-top.html` ｜ **契约**：`components/back-top.json`

### `config-provider` — ConfigProvider

- **是什么**：全局配置容器：通过 React Context 向子树注入主题、语言 locale、类名前缀、默认尺寸、弹层焦点锁定与组件级默认参数，自身不渲染视觉。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：全局配置；主题切换；国际化
- **肉眼特征**：无渲染输出的 React Context 容器
- **易混怎么办**：原型 HTML 阶段不落地；仅在 React 工程中作为主题/locale 载体
- **变体选择**：
  - `默认`：无视觉输出的配置容器，包裹应用根节点 → 用于 应用根节点统一注入主题/语言/前缀/尺寸等全局配置
- **必须实现的状态**：default, focus
- **使用要点**：在应用根节点包裹，统一注入主题/语言/前缀等全局配置 | componentConfig 为指定组件设置全局默认属性 | 暗色模式配合 body[cecoder-theme=dark] 的 CSS 变量体系自动生效
- **禁止臆造**：不得虚构官方不存在的配置项（如自定义主题色板注入） | 不得将本组件渲染为可见 UI | 不得用 外部 CSS 框架/Lucide 替代
- **键盘**：无键盘交互（纯配置容器）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-config-provider.html` ｜ **契约**：`components/config-provider.json`

### `portal` — Portal

- **是什么**：传送门：基于 ReactDOM.createPortal 将子树渲染到指定容器（默认 document.body），用于弹层/浮层的脱离文档流挂载。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：弹层挂载；脱离文档流
- **肉眼特征**：无视觉输出，弹层落 body 的基础设施
- **易混怎么办**：业务代码不直接用；由弹层组件内部引用
- **变体选择**：
  - `默认`：无视觉形态的行为组件 → 用于 需要将内容渲染到指定 DOM 容器（如 body 末尾）时
- **必须实现的状态**：default, focus
- **使用要点**：用于弹层/浮层/全局提示等需要脱离文档流挂载的场景 | getContainer 可指定任意目标容器，实现传送到特定 DOM 区域
- **禁止臆造**：不得虚构可见 UI 或附加属性（官方仅 getContainer/children） | 不得虚构 Portal 自身的键盘/焦点行为 | 不得用 外部 CSS 框架/Lucide 替代
- **键盘**：无键盘交互（Portal 自身不处理键盘；子树组件的键盘行为不受影响）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-portal.html` ｜ **契约**：`components/portal.json`

### `resize-box` — ResizeBox

- **是什么**：调整框/分割面板：沿容器边缘拖拽手柄改变尺寸，支持 left/right/top/bottom 四个方向，含 Split/SplitGroup 分割面板子组件。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：拖拽分割；双栏可调；面板缩放
- **肉眼特征**：两块面板间的可拖动手柄
- **易混怎么办**：栅格比例固定用 grid；需要用户自助调整才用 resize-box
- **变体选择**：
  - `默认`：标准拖拽手柄：容器边缘的细条手柄，默认右方向 → 用于 需要拖拽调整尺寸的可伸缩区域
  - `自定义手柄`：resizeTriggers/resizeIcons 定制各方向手柄内容与图标 → 用于 需要更明显或品牌化的拖拽手柄
  - `Split 分割面板`：ResizeBox.Split 水平/垂直分割两个面板（direction，2.35 支持 reverse） → 用于 左右/上下分割布局，拖拽改变面板比例
- **必须实现的状态**：default, hover, active
- **使用要点**：用于可拖拽调整尺寸的区域或分割面板 | 受控 width/height + onMoving 回调驱动尺寸变化 | 多面板场景用 Split/SplitGroup 组合实现
- **禁止臆造**：不得虚构官方内置的方向键键盘调整（官方源码无键盘处理） | 不得新增官方不存在的变体/状态 | 不得用 外部 CSS 框架/Lucide 替代 源启 token 与结构
- **常用 Token**：`--color-border-2`（默认边框：输入框、卡片描边）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：ArrowLeft/ArrowRight/ArrowUp/ArrowDown: 官方未内置方向键调整，需开发者自定义 onKeyDown 增强 ; Tab: 官方拖拽手柄默认不可聚焦（无 tabIndex），建议补充 tabIndex 与 separator role
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-resize-box.html` ｜ **契约**：`components/resize-box.json`

### `trigger` — Trigger

- **是什么**：弹层触发器（基础设施）：为任意子元素附加 hover/click/contextMenu/focus 触发、12 方位定位、对齐与显隐控制的弹层能力。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：弹层定位；自定义浮层
- **肉眼特征**：无自身外观，给任意元素加 12 方位浮层
- **易混怎么办**：能用现成弹层组件（tooltip/popover/dropdown）就不要自造 trigger 组合
- **变体选择**：
  - `标准弹层`：白底浮层面板，圆角 4px，阴影 --shadow2-down，可选箭头 → 用于 构建 Tooltip/Dropdown/Popover 等弹层的底层基础设施
  - `鼠标跟随`：alignPoint 模式，弹层锚定鼠标指针位置 → 用于 右键菜单、鼠标跟随提示等场景
- **必须实现的状态**：default, hover, focus, active
- **使用要点**：作为弹层基础设施，供 Tooltip/Dropdown/Popover/Select 等上层组件消费 | trigger 支持 hover/click/contextMenu/focus 及数组组合 | popupVisible 受控 + onVisibleChange 实现精细显隐控制
- **禁止臆造**：不得虚构 Trigger 不存在的触发方式或定位模式 | 不得虚构焦点陷阱能力（Trigger 无 focusLock 属性） | 不得用 外部 CSS 框架/Lucide 替代 源启弹层结构与 token
- **常用 Token**：`--color-bg-5`（浮层背景：下拉面板、Tooltip 浅色浮层）；`--color-bg-popup`（弹层通用背景（等价 bg-5））；`--shadow2-down`（中投影·down方向（0 0 5/10/20px 黑 10% 的第 2 档））；`--border-radius-medium`（4px 默认档：按钮、输入框、下拉项、小卡片）；`--z-index-popup`（层级档位（1000））；`--transition-duration-2`（0.2s 短过渡）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：Tab: 焦点进入子元素，focus 触发型下展开弹层 ; Enter: click/contextMenu 触发型下切换弹层（注入 children 的 onClick） ; Space: 同 Enter ; Esc: escToClose 开启时关闭弹层
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-trigger.html` ｜ **契约**：`components/trigger.json`

### `watermark` — Watermark

- **是什么**：水印：在容器上按网格平铺文字或图片水印，支持旋转角度、间距、偏移与层级配置，用于版权/归属标注。
- **分类/覆盖**：other ｜ new
- **PRD 里长这样（识别）**：水印；版权；防泄密
- **肉眼特征**：容器上网格平铺斜向半透明文字/图片
- **易混怎么办**：无近似组件——归属/密级标注专用
- **变体选择**：
  - `文字水印`：content 渲染重复文字，默认 -20° 旋转 → 用于 文档/内容区标注版权或归属信息
  - `图片水印`：image 渲染图片水印（优先级高于文字内容） → 用于 需要 Logo 或图形水印的场景
- **必须实现的状态**：default, empty
- **使用要点**：用于版权/归属/防泄漏标注，覆盖在内容之上 | 文字水印与图片水印按场景二选一 | 通过 rotate/gap/fontStyle/zIndex 精细控制水印视觉
- **禁止臆造**：不得虚构 opacity/repeat 等官方不存在的属性（2.66 无独立透明度属性，透明度走 fontStyle.color 的 alpha） | 水印为装饰层，不得承载交互或键盘操作 | 不得用 外部 CSS 框架/Lucide 替代 源启实现
- **常用 Token**：`--color-text-4`（禁用态文字）
  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）
- **键盘**：无键盘交互（纯展示）
- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）
- **模板**：`preview/component-watermark.html` ｜ **契约**：`components/watermark.json`
