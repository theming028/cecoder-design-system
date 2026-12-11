#!/usr/bin/env python3
"""gen-recognition.py — 组件识别层（PRD/设计稿元素 → 组件契约）生成器。

背景：组件契约已有 usage（怎么用好），但没有「反向发现」入口——PRD 原型上的
一个元素（"状态小标签"、"筛选条"、"右上角红点"）无法确定性映射到 slug。
本脚本给每份 components/{slug}.json 注入 `recognition` 字段，并再生 `element-index.json`：

  recognition = {
    keywords: PRD 常见措辞（命中即候选）,
    visual:   设计稿上的视觉特征（肉眼怎么认）,
    disambiguate: 易混元素怎么办（A vs B → 用哪个）
  }

element-index.json = 全局元素索引（71 组件 + 5 页面级 DSL 节点 + 6 页面模式 + 状态模式），
消费方：asset-lookup.py / AI 生成前必查步骤 / health-check L 项一致性校验。

用法：python3 scripts/gen-recognition.py [--write] [--check]
  默认只校验（dry-run 列出将变更的契约）；--write 写入契约与索引；--check 供守卫（不一致退出 1）。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENTS = ROOT / 'components'
REGISTRY = ROOT / 'component-registry.json'
EMITTERS = ROOT / 'dsl' / 'emitters.json'
PATTERNS = ROOT / 'patterns.md'
OUT_INDEX = ROOT / 'element-index.json'

# slug -> {k: keywords, v: visual, d: disambiguate}
# 措辞来源：各契约 summary/variants/usage + 中后台 PRD 常见写法。禁止臆造组件不存在的变体名。
RECOGNITION = {
 'button': dict(k=['按钮', '操作按钮', '提交', '确认', '新建', '保存', 'CTA', '主操作'],
   v=['圆角 4px 的填充/描边矩形，高度 24~36px 四档', '蓝色填充白字 = primary；灰底 = secondary；无边框文字 = text'],
   d=['页面主操作每屏仅一个 primary，其余按 secondary→outline→text 降级',
      '可点击文字跳转用 typography/link，不用 text 按钮伪装链接', '带下拉操作的按钮组用 dropdown 收纳']),
 'icon': dict(k=['图标', 'icon', '线性图标'],
   v=['12~48px 线性 SVG，颜色继承文字色 currentColor'],
   d=['只能用源启图标资产，禁止 Lucide/Heroicons/自造 SVG（SKILL.md 硬规则 3）', '缺图标时标注待补，不近似替代']),
 'badge': dict(k=['角标', '红点', '未读数', '新消息', '数量标记'],
   v=['附着在元素右上角的小红点或数字胶囊'],
   d=['状态文字标记用 tag；角标只放数字/点/状态色，不放文字']),
 'avatar': dict(k=['头像', '成员', '用户信息', '负责人', '协作者'],
   v=['圆形或圆角方形图片/字符底，字符底配色循环取自 --avatar-bg-1..7，前景恒白'],
   d=['多人重叠组合用 avatar 组合模式；头像旁名称标签仍是 tag/badge 的职责']),
 'alert': dict(k=['提示条', '警告横幅', '通知栏', '页面内提示', '通栏提醒', '顶部公告', '通栏公告', '页面顶部通栏提示'],
   v=['页面/区块内的通栏色底条，左图标 + 文案 +（可关闭/操作）'],
   d=['瞬时轻提示自动消失用 message；页面角落卡片用 notification；通栏公告用 alert 的 banner 变体']),
 'typography': dict(k=['文本', '段落', '标题文字', '省略号', '可复制文本', '行内编辑'],
   v=['带省略/复制/编辑行为的文字块'],
   d=['普通静态文字用 .type-* 类 + --color-text-*；需要省略/复制/编辑才上 typography']),
 'divider': dict(k=['分割线', '分隔'],
   v=['通栏 1px 横线（可带居中文字）或竖线'],
   d=['区块留白能解决的分隔优先用间距，不滥加线条；边框线走 --color-border-1']),
 'layout': dict(k=['页面框架', '整体布局', '侧边栏', '顶栏', '后台骨架'],
   v=['Header 48px + Sider 200px + Content 三段结构（patterns.md §1）'],
   d=['骨架层用 layout + menu 组合；页面内区块分栏用 grid 24 栅格']),
 'menu': dict(k=['导航菜单', '侧边导航', '顶部导航', '目录'],
   v=['纵向缩进列表或顶部水平项，选中态高亮条/底色'],
   d=['页内同级视图切换用 tabs；锚点章节导航用 anchor；收纳次级操作用 dropdown']),
 'breadcrumb': dict(k=['面包屑', '层级路径'],
   v=['“首页 / 列表 / 详情”式文字路径，当前页不可点'],
   d=['返回上一级用 page-header 的返回按钮；全站导航用 menu']),
 'anchor': dict(k=['锚点', '章节目录', '右侧导航点'],
   v=['页面侧边章节列表，随滚动高亮'],
   d=['全站导航用 menu；同级面板用 tabs']),
 'pagination': dict(k=['分页', '页码', '每页条数', '跳转页'],
   v=['数字方块 + 左右箭头，可带每页条数选择器'],
   d=['瀑布流/移动端场景用 list 的加载更多/滚动加载，不用分页']),
 'steps': dict(k=['步骤条', '分步向导', '流程进度', '第几步'],
   v=['带序号节点的横向/纵向流程条（wait/process/finish/error）'],
   d=['时间线记录展示用 timeline；百分比进度用 progress']),
 'tabs': dict(k=['标签页', '页签', '选项卡', '切换视图'],
   v=['一行文字标签 + 下方激活滑块/边框，切换内容面板'],
   d=['同级独立面板用 line；嵌套容器用 card；互斥视图工具条用 subtle/button；跨页面导航用 menu']),
 'dropdown': dict(k=['下拉菜单', '更多操作', '省略号菜单', '右键菜单'],
   v=['点击/悬停后弹出竖排操作列表'],
   d=['选择值的选项面板用 select；内容卡片用 popover；二次确认用 popconfirm']),
 'grid': dict(k=['栅格', '分栏', '多列布局', '响应式列'],
   v=['24 列 Row/Col 切分'],
   d=['卡片区块容器用 card；按钮组等差排列用 space；仅列切分用 grid']),
 'space': dict(k=['间距容器', '按钮组排列', '统一间隙'],
   v=['不渲染自身外观，只控制子项间隙/分隔符'],
   d=['大区块间距走 --spacing-* token；组件内排列才用 space']),
 'link': dict(k=['链接', '超链接', '跳转文字'],
   v=['蓝字（--color-link-6）文本，hover 提亮'],
   d=['触发系统动作（提交/删除）用 button 的 text 变体；跳转才用链接']),
 'form': dict(k=['表单', '新建弹窗内容', '编辑页', '字段校验'],
   v=['“标签 + 控件 + 错误位”的字段堆叠，支持横/纵/内联'],
   d=['只读键值展示用 descriptions；表单负责可写字段 + 校验']),
 'input': dict(k=['输入框', '文本框', '搜索框', '密码框', '多行输入'],
   v=['4px 圆角、灰边框的单行控件，可带前后缀/清除'],
   d=['数字用 input-number；多关键词用 input-tag；搜索联想候选用 auto-complete；下拉选项用 select']),
 'input-number': dict(k=['数字输入', '步进器', '数量加减'],
   v=['输入框内嵌或外挂 +/- 步按钮'],
   d=['区间粗略取值用 slider；精确值用 input-number']),
 'input-tag': dict(k=['标签输入', '多关键词', '回车添加'],
   v=['输入框内已添加项显示为可删小胶囊'],
   d=['固定选项集合用 select 多选；自由文本多值才用 input-tag']),
 'checkbox': dict(k=['复选框', '多选', '勾选', '全选'],
   v=['方形勾选框，支持半选 indeterminate'],
   d=['即时生效的开停用 switch；互斥选项用 radio']),
 'radio': dict(k=['单选', '互斥选项', '分段选择器', '按钮组切换'],
   v=['圆形点选组，或连排按钮式（type=button，等价 segmented）'],
   d=['≤4 个互斥视图切换用 radio.button；多选用 checkbox；≥5 选项用 select']),
 'switch': dict(k=['开关', '启用停用', '二态切换'],
   v=['滑块式椭圆形开关，切换即时生效'],
   d=['提交制勾选用 checkbox；选项之一用 radio']),
 'slider': dict(k=['滑杆', '拖动取值', '区间选择', '刻度'],
   v=['横轨 + 圆形手柄，可带刻度标签'],
   d=['精确数字用 input-number；只读进度展示用 progress']),
 'rate': dict(k=['评分', '星级'],
   v=['星形图标行，支持半星'],
   d=['投票/点赞不是评分，用可交互 icon + badge']),
 'select': dict(k=['下拉选择', '选择器', '单选下拉', '多选下拉', '可搜索选项'],
   v=['点击输入框弹出选项面板，选中回填'],
   d=['层级联动选叶子用 cascader；树形数据勾选选节点用 tree-select；候选随输入变化用 auto-complete']),
 'cascader': dict(k=['级联', '省市区', '多级联动', '分类选择'],
   v=['弹层内多列面板逐级展开'],
   d=['任意深度树勾选/选节点用 tree-select；固定联动到叶子用 cascader']),
 'tree-select': dict(k=['树选择', '部门下拉', '组织树选择'],
   v=['下拉面板内是层级树'],
   d=['多级联动选叶子用 cascader；页内直接展示树本体用 tree']),
 'auto-complete': dict(k=['输入联想', '自动补全', '搜索建议'],
   v=['键入时下方浮出候选列表，可自定义触发器'],
   d=['候选是固定全集时优先 select（可搜索）；候选随输入动态变化才用本组件']),
 'mentions': dict(k=['@提及', '点名', '提醒成员'],
   v=['输入框内 @ 唤出人员候选浮层'],
   d=['一般联想候选用 auto-complete；@ 人员专用本组件']),
 'date-picker': dict(k=['日期选择', '日历面板', '时间范围', '起止日期'],
   v=['输入框弹出月历面板，可带范围/快捷选项'],
   d=['只选时刻用 time-picker；月份/年份粒度用 date-picker 的 month/year 变体；整页日历视图用 calendar']),
 'time-picker': dict(k=['时间选择', '时刻', '时分秒'],
   v=['弹出时分列表面板或直接键入'],
   d=['含日期的用 date-picker']),
 'calendar': dict(k=['日历', '日程视图', '月历', '年历'],
   v=['整页/整块大日历网格'],
   d=['表单里选一个日期用 date-picker；展示日程体系才用 calendar']),
 'color-picker': dict(k=['取色器', '选色', '色板'],
   v=['弹层带色相条/饱和度面板/预设格'],
   d=['界面配色必须用设计 Token，不得把取色结果写进样式']),
 'upload': dict(k=['上传', '附件', '拖拽上传', '图片上传'],
   v=['按钮或虚线拖拽区，下方文件卡片/列表带进度'],
   d=['仅粘贴图片进编辑器不是 upload 的职责；文件类一律本组件']),
 'transfer': dict(k=['穿梭框', '左右迁移', '批量授权'],
   v=['左右双列 + 中间移动按钮'],
   d=['选项少用 checkbox 组或 select 多选；需要成批迁移与两侧对照才用 transfer']),
 'verification-code': dict(k=['验证码', '短信校验', 'OTP'],
   v=['N 个分格方块，输入自动前进'],
   d=['普通输入不适用；固定位数校验码专用']),
 'table': dict(k=['表格', '列表页主体', '数据列表', '排序', '列筛选'],
   v=['列头 + 行网格，可勾选/排序/分页/固定列'],
   d=['同构条目无列头用 list；键值详情用 descriptions；卡片化条目流用 card 组合']),
 'list': dict(k=['列表', '条目流', '信息流'],
   v=['等宽条目纵向堆叠，行间分割线，可带分页/加载更多'],
   d=['需要列对齐/排序的结构数据用 table']),
 'descriptions': dict(k=['详情', '键值对', '基本信息展示'],
   v=['“标签: 值”网格，可带边框'],
   d=['可编辑字段用 form；只读信息块用 descriptions']),
 'statistic': dict(k=['KPI', '指标卡', '大数字', '数据统计'],
   v=['小号标签 + 加粗大号数字，可带前后缀/涨跌'],
   d=['独立展示用 statistic；装进卡片组合格式用 statistic 的 card 变体，不手拼 font-size']),
 'card': dict(k=['卡片', '区块容器', '面板', '信息组'],
   v=['白底容器（bg-2）+ 4~8px 圆角 + 标题/内容/操作区，可悬浮投影'],
   d=['纯列表条目用 list；同类信息组用 descriptions；包裹成块才用 card']),
 'collapse': dict(k=['折叠面板', '手风琴', '展开收起', '高级设置收纳', '折起', '折叠', '把内容折起来', '收起展开'],
   v=['标题行 + 箭头，点击展开内容段'],
   d=['同级并列视图用 tabs；长表单分节用 collapse']),
 'carousel': dict(k=['轮播', 'banner', '走马灯', 'banner 图切换'],
   v=['一块图片区 + 底部指示点/箭头'],
   d=['内容切换用 tabs；纯展示广告位才用 carousel']),
 'image': dict(k=['图片', '预览大图', '缩略图'],
   v=['带懒加载/失败占位的图片块，点击遮罩放大'],
   d=['图片选择/上传用 upload；纯展示用 image']),
 'empty': dict(k=['空状态', '暂无数据', '没有结果', '空数据', '空数据提示', '数据为空', '暂无内容', '空提示'],
   v=['居中插画/图标 + 说明文字 + 可选操作按钮'],
   d=['加载中用 spin/skeleton；错误整页用 result；无数据占位才用 empty']),
 'skeleton': dict(k=['骨架屏', '加载占位'],
   v=['灰底（fill-2）圆角块阵列勾勒将出现的布局'],
   d=['已有内容的局部加载用 spin 遮罩；首屏结构未知用 skeleton']),
 'progress': dict(k=['进度条', '完成度', '百分比'],
   v=['线形轨道或圆环，可带状态色/分段'],
   d=['可拖拽取值用 slider；不确定加载用 spin']),
 'timeline': dict(k=['时间轴', '操作日志', '流程记录', '动态'],
   v=['纵向节点线，圆点 + 时间内容'],
   d=['分步向导（可点可推进）用 steps；纯记录展示用 timeline']),
 'tooltip': dict(k=['文字提示', 'hover 说明', '气泡注释'],
   v=['深色底小气泡（--color-tooltip-bg）+ 箭头，hover 即现'],
   d=['气泡里有内容/操作/链接用 popover；纯一行说明用 tooltip']),
 'popover': dict(k=['气泡卡片', '浮层详情', '快捷操作面板'],
   v=['浅色浮层卡片，可交互内容'],
   d=['纯文字说明用 tooltip；收纳菜单用 dropdown；确认用 popconfirm']),
 'tree': dict(k=['树形目录', '文件树', '组织架构树'],
   v=['层级缩进 + 展开三角，可勾选/拖拽'],
   d=['下拉里的树用 tree-select；表格树形数据用 table 的树形能力']),
 'comment': dict(k=['评论', '回复', '留言'],
   v=['头像 + 作者时间 + 内容 + 操作区，支持嵌套'],
   d=['动态/记录流用 timeline 或 list；有回复树才用 comment']),
 'affix': dict(k=['吸顶', '固定悬浮', '滚动置顶'],
   v=['滚动过阈值后钉在视口边缘，本身不改内容外观'],
   d=['页面框架的固定 Header 属 layout 骨架，不用 affix；工具条随滚动钉住才用 affix']),
 'back-top': dict(k=['返回顶部', '回到顶部'],
   v=['右下角圆形按钮，滚动超过阈值出现'],
   d=['无其他候选——本页内滚动回顶专用']),
 'modal': dict(k=['弹窗', '对话框', '确认框', '编辑弹层'],
   v=['遮罩 + 居中面板，打断流程'],
   d=['侧滑宽面板/详情用 drawer；按钮旁小确认用 popconfirm；轻反馈用 message；角落通知用 notification']),
 'drawer': dict(k=['抽屉', '侧滑面板', '右侧详情', '详情面板', '滑出面板', '侧边详情', '右滑面板'],
   v=['贴边滑出浮层，可保留背景操作'],
   d=['必须打断的确认/短表单用 modal；长表单、详情、筛选面板用 drawer']),
 'message': dict(k=['轻提示', 'toast', '操作反馈'],
   v=['页面顶部短条浮出自动消失，无操作区'],
   d=['需持续可见/带操作 → alert；角落卡片带标题正文 → notification；需决策 → modal']),
 'notification': dict(k=['通知卡片', '系统通知', '右上角提醒'],
   v=['屏幕角落卡片，标题 + 正文 + 操作，可手动关闭'],
   d=['瞬时轻反馈用 message；页面内嵌提示用 alert；需决策阻断用 modal']),
 'popconfirm': dict(k=['二次确认', '删除确认', '气泡确认'],
   v=['触发元素旁小气泡 + 确定/取消'],
   d=['确认内需表单/复杂内容用 modal；纯提示不需要确认用 tooltip']),
 'result': dict(k=['结果页', '提交成功页', '404', '错误页', '完成状态'],
   v=['整页居中大图标 + 标题 + 说明 + 操作'],
   d=['区块级提示用 alert；无数据用 empty；整页状态反馈才用 result']),
 'spin': dict(k=['加载中', '转圈', 'loading'],
   v=['环形点 loader，可包裹内容显示遮罩'],
   d=['首屏结构占位用 skeleton；已知百分比进度用 progress']),
 'watermark': dict(k=['水印', '版权', '防泄密'],
   v=['容器上网格平铺斜向半透明文字/图片'],
   d=['无近似组件——归属/密级标注专用']),
 'config-provider': dict(k=['全局配置', '主题切换', '国际化'],
   v=['无渲染输出的 React Context 容器'],
   d=['原型 HTML 阶段不落地；仅在 React 工程中作为主题/locale 载体']),
 'portal': dict(k=['弹层挂载', '脱离文档流'],
   v=['无视觉输出，弹层落 body 的基础设施'],
   d=['业务代码不直接用；由弹层组件内部引用']),
 'trigger': dict(k=['弹层定位', '自定义浮层'],
   v=['无自身外观，给任意元素加 12 方位浮层'],
   d=['能用现成弹层组件（tooltip/popover/dropdown）就不要自造 trigger 组合']),
 'resize-box': dict(k=['拖拽分割', '双栏可调', '面板缩放'],
   v=['两块面板间的可拖动手柄'],
   d=['栅格比例固定用 grid；需要用户自助调整才用 resize-box']),
 'page-header': dict(k=['页头', '标题区', '返回 + 标题', '页面头部操作区'],
   v=['返回按钮（二级页）+ 面包屑（三级起）+ 16~20px 标题 + 右侧操作按钮区'],
   d=['区块级标题用 card 头或 .type-title-*；页面级标题区必用 page-header（patterns.md）']),
 'tag': dict(k=['标签', '状态标记', '分类', '类型小标', '已发布/草稿'],
   v=['小面积色块/描边圆角 2px，文字 12px；状态色取自语义 light-1 底 + 语义色字'],
   d=['数字/圆点角标用 badge；可点击多关键词输入用 input-tag；可筛选标签组用 tag 的 checkable 变体']),
}

# 页面级 DSL 节点（无官方契约，识别特征写进索引的 pageNodes 段）
PAGE_NODES = {
 'sidenav-menu': dict(k=['侧边导航', '左侧菜单', '一级导航'],
   v=['Sider 200px 内竖排菜单项，选中项浅底 + 高亮'],
   d=['顶部水平导航用 top-nav；页内视图切换用 tabs'],
   emitter=True, where='patterns.md §1 后台骨架 / dsl/schema 页面级节点'),
 'top-nav': dict(k=['顶部导航', '一级入口', '产品切换条'],
   v=['Header 48px 通栏：Logo 左置 + 水平菜单项 + 右侧用户区'],
   d=['二级及以下层级放 sidenav-menu，不在顶栏做下拉树'],
   emitter=True, where='patterns.md §1 后台骨架 / dsl/schema 页面级节点'),
 'filter-bar': dict(k=['筛选条', '筛选区', '查询条件', '搜索栏'],
   v=['列表页上方一行：搜索框 + 若干下拉/日期筛选 + 重置，间距 12~16px'],
   d=['筛选值控件按类型选 input/select/date-picker/cascader；行容器本身是 filter-bar 节点'],
   emitter=True, where='patterns.md §2 列表页 / dsl/schema 页面级节点'),
 'filter-item': dict(k=['单个筛选条件'],
   v=['标签 + 控件的一对，label 12~14px 次要色'],
   d=['是 filter-bar 的子节点，不单独成行使用'],
   emitter=True, where='dsl/schema 页面级节点'),
 'page-header': dict(k=['页头', '标题区', '返回 + 标题'],
   v=['返回按钮（二级页）+ 面包屑（三级起）+ 16~20px 标题 + 右侧操作区'],
   d=['页面级用 page-header；区块级标题用 card 头或 .type-title-* '],
   emitter=True, where='patterns.md §2/§3 / components/page-header.json'),
}

PAGE_PATTERNS = [
 dict(id='skeleton', name='后台骨架', where='patterns.md §1',
   k=['框架', '整体结构', '后台页面'], notes='Header 48 + Sider 200 + Content p20'),
 dict(id='list-page', name='列表页', where='patterns.md §2',
   k=['列表页', '数据管理页', '台账'], notes='page-header + filter-bar + table + pagination'),
 dict(id='detail-page', name='详情页', where='patterns.md §3',
   k=['详情页', '查看页', '实体信息'], notes='page-header + descriptions/卡片组 + tabs 分区可选'),
 dict(id='form-page', name='表单页', where='patterns.md §4',
   k=['新建页', '编辑页', '配置表单'], notes='form 分组 + 底部操作栏；短表单优先 modal/drawer'),
 dict(id='dashboard', name='数据看板', where='patterns.md §5',
   k=['看板', '大屏', '统计页', '驾驶舱'], notes='statistic 卡组 + 图表区 + 排行 list/table'),
 dict(id='config-page', name='配置页', where='patterns.md §6',
   k=['设置', '系统配置', '管理后台配置'], notes='tabs/collapse 分节 + form'),
]

STATE_PATTERNS = [
 dict(id='empty-state', name='空状态', use='无数据区块/列表', assets='components/empty.json（+ 可选操作 button）'),
 dict(id='error-state', name='错误状态', use='请求失败/表单错误', assets='alert（区块）/ result（整页）/ form item error'),
 dict(id='loading-state', name='加载状态', use='数据未到', assets='skeleton（首屏）/ spin（局部）/ progress（已知进度）'),
]


def build_recognition(slug):
    r = RECOGNITION.get(slug)
    if r is None:
        return None
    return {'keywords': r['k'], 'visual': r['v'], 'disambiguate': r['d']}


def load_json(p):
    return json.loads(p.read_text(encoding='utf-8'))


def dump_json(p, obj):
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    write = '--write' in sys.argv
    check = '--check' in sys.argv
    registry = load_json(REGISTRY)
    emitters = load_json(EMITTERS)
    errors = []

    entries = []
    cov = 0
    for comp in registry['components']:
        slug = comp['slug']
        f = COMPONENTS / (slug + '.json')
        if not f.exists():
            errors.append('契约文件缺失: %s' % f)
            continue
        d = load_json(f)
        rec = build_recognition(slug)
        if rec is None:
            errors.append('recognition 词条缺失: %s（请在 gen-recognition.py RECOGNITION 补录）' % slug)
            continue
        if d.get('recognition') != rec:
            if write:
                d['recognition'] = rec
                f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            elif check:
                errors.append('recognition 与生成源不一致: %s' % slug)
        cov += 1
        preview = 'preview/component-%s.html' % slug
        entries.append({
            'slug': slug, 'name': d['name'], 'category': d['category'],
            'status': comp['status'], 'summary': d['summary'],
            'recognition': rec,
            'variants': [v['name'] for v in d.get('variants', [])],
            'tokensConsumed': d.get('tokensConsumed', []),
            'contract': 'components/%s.json' % slug,
            'template': preview,
            'dslEmitter': slug in emitters.get('coveredOfficialSlugs', []),
        })

    page_nodes = []
    for slug, info in PAGE_NODES.items():
        page_nodes.append({
            'slug': slug, 'kind': 'page-level-node',
            'recognition': {'keywords': info['k'], 'visual': info['v'], 'disambiguate': info['d']},
            'dslEmitter': info['emitter'], 'definedIn': info['where'],
            'template': None,
        })

    index = {
        'schemaVersion': 1,
        'purpose': 'PRD/设计稿元素 → 设计系统资产的确定性映射索引。生成前必查：先跑 scripts/asset-lookup.py "<元素措辞>"，命中即用返回的 contract/template/tokens，禁止凭记忆臆造。',
        'generatedFrom': 'scripts/gen-recognition.py（识别词条唯一生成源，勿手改本文件）',
        'sources': {
            'registry': 'component-registry.json',
            'contracts': 'components/*.json',
            'emitters': 'dsl/emitters.json',
            'patterns': 'patterns.md §1-§7',
        },
        'coverage': {'components': cov, 'registryTotal': len(registry['components']),
                     'pageNodes': len(page_nodes)},
        'elements': entries,
        'pageNodes': page_nodes,
        'pagePatterns': PAGE_PATTERNS,
        'statePatterns': STATE_PATTERNS,
    }
    blob = json.dumps(index, ensure_ascii=False, indent=2) + '\n'
    cur = OUT_INDEX.read_text(encoding='utf-8') if OUT_INDEX.exists() else ''
    if check:
        if cur != blob:
            errors.append('element-index.json 与生成源不一致（请重跑 gen-recognition.py --write）')
    elif write:
        dump_json(OUT_INDEX, index)
    elif cur != blob:
        print('DRY-RUN：索引与契约将发生以下变更（加 --write 落地）:')
        print('  element-index.json %s' % ('需再生' if cur else '需新建'))

    if errors:
        for e in errors:
            print('FAIL [recognition] %s' % e, file=sys.stderr)
        return 1
    print('OK recognition %d/%d 组件，pageNodes %d，patterns %d' %
          (cov, len(registry['components']), len(page_nodes), len(PAGE_PATTERNS) + len(STATE_PATTERNS)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
