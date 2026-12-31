import React,{useState} from 'react'
import {demos} from './.generated.gallery'
import {extended} from './MoreExamples'
import {Input} from './nova/input'
// Columns: component key, label, visible examples, official patterns still needing separate examples or verification.
const rows=`accordion|折叠面板|单开、多开、禁用、卡片与分隔线|边框变体独立对照
alert|警告提示|信息、成功、警告、错误|带操作按钮、基础无色
alert-dialog|确认弹窗|普通询问、紧凑确认、带图标、删除、危险告警|异步提交
aspect-ratio|宽高比|横向图片|正方形、竖图
attachment|附件||图片、文件、上传状态、分组、触发器
avatar|头像|头像、状态点、叠加组、数量|多尺寸、图标徽记、账户菜单
badge|徽标|基础、次要、危险、描边、图标、加载、自定义色、可删除|链接徽标
breadcrumb|面包屑|层级、折叠与菜单|自定义分隔符、路由链接
bubble|气泡||左右对齐、消息组、反应、展开、操作
button|按钮|六种外观、四档尺寸、圆角矩形与圆形图标按钮、加载、禁用|渲染为链接、按钮组联动
button-group|按钮组|组合操作、菜单|纵向、嵌套、分割、输入框和选择器组合
calendar|日历|单选、年月、范围、多选、快捷、时间、预约、周数、大号|时区、日期附加内容、其他历法
card|卡片|登录表单与操作|紧凑、间距、图片封面
carousel|轮播|基础翻页|多卡、纵向、间距、事件与插件
chart|图表||坐标轴、网格、图例、提示、主题与无障碍
checkbox|复选框|选中、说明、禁用、卡片、半选组、校验|表格全选与联动
code-block|代码块|标题、行号、复制、换行、差异|语法高亮、流式、终端、标签切换、折叠
collapsible|折叠区域|受控订单详情|设置面板、文件树
combobox|组合框|部门搜索与选择|多选标签、清空、分组、禁用、校验、自动高亮
command|命令面板|搜索、分组、快捷键|滚动长列表
context-menu|右键菜单|分组、快捷键、子菜单、危险操作、勾选、单选|图标、不同方向
data-table|表格 · 数据形态|表头筛选、排序、拖动列宽、分页、列显隐、行选择、快捷操作与更多|跨页批量操作
date-picker|日期选择器|单日期浮窗|范围、生日、可输入、日期时间、自然语言
dialog|弹窗|资料编辑、询问与告警、自定义关闭、无关闭图标、固定底栏、滚动正文|嵌套对话框
direction|排版方向||方向切换与嵌套
drawer|抽屉|配送设置|方向、拖动把手、嵌套、非模态、停靠点、响应式
 dropdown-menu|下拉菜单|图标、快捷键、分组与子菜单|勾选、单选、头像触发、复合菜单
empty|空状态|基础提示与操作|描边、底色、头像组、搜索框
field|表单字段|组合表单与说明|响应式、选择卡片、校验反馈、滑块
hover-card|悬浮卡片|资料预览|触发延迟、四向定位
input|输入框|说明、必填、校验、禁用、只读、密码、文件|行内、网格、徽标、按钮组合
input-group|输入框组|搜索图标、辅助内容|上下附加区、快捷键、菜单、加载、多行
input-otp|验证码|六位、四位、数字校验、受控、禁用|字母数字、分隔符、表单提交
item|列表项|基础信息与动作|尺寸、媒体、分组、链接、菜单
kbd|快捷键|按键及组合|按钮、提示、输入框组合
label|文本标签|表单标签|字段组合独立示例
marker|标记||状态、进度、边框、图标、交互
menubar|菜单栏|多级操作、快捷键、勾选与单选|图标菜单独立示例
message|消息||头像、分组、头尾、附件与操作
message-scroller|消息滚动区||历史加载、滚动锚定、追随最新、虚拟列表
native-select|状态选择器|本地组件替代、分组、禁用、校验|按本地规范不启用系统菜单
navigation-menu|导航菜单|分组导航与链接|路由链接组合
pagination|分页|图标、数字、省略、边界禁用|简版、文字翻页、路由联动
popover|气泡卡片|表单面板|基础与多种对齐方式
progress|进度条|自动进度、受控增减和百分比|内嵌标签与数值布局
questionnaire|问答表单||多选、自由回答、跳过、条件项、恢复进度
radio-group|单选组|基础、卡片、禁用、异常|描述、字段集与动态校验
resizable|可调尺寸|分栏拖动|纵向与拖动柄独立示例
scroll-area|滚动区域|纵向列表|横向滚动
select|选择器|基础、分组、多选、禁用、异常|长列表滚动、触发器对齐
separator|分隔线|基础分隔|菜单、列表独立示例
sheet|侧边面板|资料编辑、四个方向|隐藏关闭图标
sidebar|侧边导航||折叠轨道、嵌套、分组、快捷键、移动端
skeleton|骨架屏|头像、卡片、文本、表单、表格|动态加载切换（业务扩展）
slider|滑块|单值、范围、多节点、纵向、受控、禁用|带刻度与输入框联动（业务扩展）
spinner|加载指示器|基础加载与组合|尺寸、徽标、输入框、空状态
switch|开关|基础、描述、卡片、小号、禁用、异常|动态校验联动（业务扩展）
table|表格|基础与数据两种形态、筛选合计、排序、拖动列宽|冻结列
tabs|标签页|基础、线型、纵向、禁用、图标、从右到左、纵向线型、卡片、计数、滚动|溢出菜单（业务扩展）
textarea|多行文本|基础、禁用、输入计数、校验、按钮|字段说明
toast|轻提示||类型、撤销动作、异步结果
toggle|切换按钮|图标、描边、文字、尺寸、禁用|受控状态联动（业务扩展）
toggle-group|切换按钮组|描边与格式切换|尺寸、间距、纵向、禁用、自定义
tooltip|文字提示|基础、四向、快捷键|禁用按钮提示
trace|执行轨迹||状态、折叠、来源、工具调用、分组
typography|排版|标题、段落、表格、引用、列表|行内代码、引导语与辅助文字
popconfirm|气泡确认|普通确认、危险操作、简短询问|本地扩展，不计入官方分母
tag|标签|输入、删除、多选、语义色、11 种彩色、描边|本地扩展，不计入官方分母`.split('\n').map(r=>r.trim().split('|'))
export default function Coverage(){
 const [q,Q]=useState(''),[scope,S]=useState('全部')
 const visible=rows.filter(([id,label,a,b])=>[id,label,a,b].join(' ').toLowerCase().includes(q.trim().toLowerCase())&&(scope==='全部'||(scope==='缺独立页'?!demos[id]:scope==='本轮扩充'?extended.includes(id)||['data-table','code-block'].includes(id):['tag','popconfirm'].includes(id))))
 const official=rows.filter(([id])=>!['tag','popconfirm'].includes(id)),count=official.filter(([id])=>demos[id]).length
 return <article className="ce-audit"><h1>组件形态对照</h1><p>2026-12-25 · 官方目录 {official.length} 类，其中 {count} 类有本地示例，{official.length-count} 类缺独立页。另有 2 类本地扩展。</p><p className="dim">按组件页与具名示例核对，非像素或完整度评分。右栏为待补或待单独验证的代表形态；仅其他页面出现的组合不计入本页。数据表格与代码块是本地实现。</p><Input aria-label="检索形态" placeholder="按组件或场景检索，例如：多选、校验、滚动" value={q} onChange={e=>Q(e.target.value)}/><div className="ce-mode">{['全部','缺独立页','本轮扩充','本地扩展'].map(v=><button key={v} aria-pressed={scope===v} onClick={()=>S(v)}>{v}</button>)}<small>{visible.length} 项</small></div><div className="ce-audit-head"><b>组件</b><b>可查看的形态</b><b>待补或复核</b></div>{visible.map(([id,label,a,b])=><div className="ce-audit-row" key={id}>{demos[id]?<a href={'#nova/'+id}>{label}</a>:<b>{label}</b>}<span>{a||'缺独立示例'}</span><span className="dim">{b}</span></div>)}</article>
}
