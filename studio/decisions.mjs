// CECoder 使用版：按目录查决策；+ 为组合，- 表示无直接 Nova 等价。候选不是复用证明。
import {readFileSync} from 'node:fs'
const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const catalog=load('catalog.json'),api=load('nova-api.json').modules
const lines=`affix|-|滚动到阈值吸附|永久固定栏|上下边界、滚动父级及遮挡
alert|Alert|页内持续提示|短暂消息|语义级别、关闭后内容位置
anchor|-|页内目录定位|路由切换|哈希、焦点与吸顶偏移
auto-complete|Combobox|输入联想补全|纯自由输入|输入法、空结果及选后回填
avatar|Avatar|实体头像|内容图片|加载失败回退与替代名
back-top|Button|返回滚动容器顶部|返回上页|出现阈值与目标滚动容器
badge|Badge|附属计数或状态|可操作分类标签|零值、溢出及播报
breadcrumb|Breadcrumb|层级路径导航|流程步骤|当前项不可误跳、上级可达
button|Button|执行命令|导航或弹层选项|主次危险、禁用及防重复
calendar|Calendar|直接浏览日期网格|输入日期弹层|跨月、不可选日期和键盘
card|Card|独立内容块|仅背景容器|标题层级、内部动作不冒泡
carousel|Carousel|轮播内容|普通横滚|边界、暂停和键盘切换
cascader|Select+Select|多级关联选择|独立多选|父值变化清除失效子值、路径回写
checkbox|Checkbox|可并存的勾选值|即时二态设置|半选、全选及提交值
collapse|Accordion|分组折叠内容|切换互斥面板|单开多开、焦点及隐藏内容
color-picker|Input|选择色值|颜色示意|格式、透明度及取消复原
comment|Avatar+Textarea|带作者的评论与回复|纯只读描述|线程归属、提交失败保留输入
config-provider|-|全局配置上下文|视觉容器|主题、方向和浮层继承
date-picker|Popover+Calendar|弹出选择日期|常驻日历|区间边界、格式、清空及焦点
descriptions|-|键值详情|可编辑表单|字段对应、长值换行和空值
divider|Separator|分区分隔|容器描边|方向、装饰语义与间距
drawer|Sheet|侧边任务面板|居中对话|方向、遮罩、滚动锁与焦点
dropdown|DropdownMenu|命令列表|字段选值|逐项动作、禁用和关闭还焦
empty|Empty|无内容反馈|加载中或失败|空数据与无结果区分、恢复入口
form|Field+Input+Button|成组输入提交|只读详情|字段关联、校验定位与提交去重
grid|-|响应式行列结构|数据表格|列轨、跨列及阅读顺序
icon|-|语义或装饰图形|图标操作按钮|资源、尺寸、可访问名及对齐
image|AspectRatio|有比例约束的图片|实体头像|原资源、裁切、替代文本及失败
input|Input|单行自由输入|联想或多行|输入法、只读、占位与清空
input-number|Input|数值编辑|保留前导零的编号|步长、精度、上下限和空值
input-tag|Input+Tag|录入多个标签|静态标签组|去重、退格删除及超长滚动
layout|-|页面骨架|单个内容块|固定区、滚动区与源断点
link|-|跳转目的地|执行命令|href、打开方式和键盘访问
list|Item|同构条目集合|列间比较表|业务键、选中及条目动作
mentions|Combobox|正文内触发实体引用|整字段补全|光标位置、实体标识和撤销
menu|NavigationMenu|导航入口集合|临时动作菜单|活动路由、子级与焦点
message|-|短时轻反馈|持久告警|消失时机、去重和播报
modal|Dialog|居中对话任务|侧边面板|焦点约束、取消和返回
notification|-|可停留的事件通知|字段错误|关闭、堆叠与关联操作
page-header|PageHeader|页面标题与主操作|重复条目标题|标题级别、返回路径与窄屏操作
pagination|Pagination|分页定位|流程步骤|总数、末页、筛选后重置
popconfirm|Popover+Button|就地低风险确认|不可逆高风险操作|取消无副作用、确认一次与还焦
popover|Popover|锚定交互内容|纯提示|翻转、内部操作及外部关闭
portal|-|跨容器渲染|独立业务控件|宿主、主题继承及卸载
progress|Progress|量化任务进展|不定时等待|上下界、失败、完成与播报
radio|RadioGroup|可见互斥选项|多项勾选|组名、方向键与单值回写
rate|Button|分级评分|只读指标|键盘步进、清空及只读
resize-box|-|可拖拽调宽高|固定分隔线|最小最大、键盘调整与复位
result|Card|任务终态与下一步|暂无记录|结果语义与下一步可达
select|Select|从选项回写值|执行菜单命令|选项顺序、选中、清空与键盘
skeleton|Skeleton|占位内容轮廓|真实空值|加载完成替换、布局稳定
slider|Slider|范围拖动输入|只读进度|步长、双端边界和方向键
space|-|子项等距排列|栅格定位|方向、换行与末项间距
spin|Spinner|不确定时长等待|可量化进度|忙碌播报、结束与重试
statistic|Card|指标值与单位|页面标题|格式、精度、零值及趋势语义
steps|Badge+Separator|有序任务阶段|导航路径|当前、已完成、错误与可跳转边界
switch|Switch|二态设置开关|批量勾选|生效时机、失败回滚及键盘
table|Table|按列比较多行|无列关系条目|行键、表头、排序筛选及横滚
tabs|Tabs|关联面板切换|模式值或链接|选中面板、方向键及关闭后焦点
tag|Tag|分类标签|附属计数|颜色语义、移除与禁用
time-picker|Input|录入时刻|时长数字|时分秒精度、边界与清空
timeline|Separator+Badge|按时间展示事件|可执行步骤|顺序、时间格式及长内容
tooltip|Tooltip|非交互补充提示|可点击面板|悬停、聚焦、Esc 与可读性
transfer|Checkbox+Button|双列表迁移|单列表多选|移入移出、禁用、顺序与去重
tree|Collapsible+Item|递归节点展开|平级列表|父子关联、键盘导航、懒加载
tree-select|Popover+Collapsible|树形选值回写|仅浏览树|路径、父子选中及清空
trigger|Popover|通用浮层触发关系|已明确菜单或提示|触发方式、锚点及销毁
typography|-|文本层级与阅读|仅凭字号推断标题|标题辖域、行高、省略和换行
upload|Input|文件选择与上传|链接下载|原生文件权限、限制、取消和失败
verification-code|InputOTP|分格验证码|普通账号编号|粘贴、退格、长度与过期
watermark|-|非交互水印|业务图片|覆盖范围、滚动与点击穿透`
const bySlug=new Map(catalog.map(c=>[c.slug,c]))
export const decisions=new Map()
for(const line of lines.split('\n')){
 const [slug,targets,when,exclude,verify]=line.split('|'),c=bySlug.get(slug)
 if(!c||decisions.has(slug)||!verify||!exclude||!when||!c.states?.length||!c.variants?.length)throw Error('目录契约异常 '+slug)
 const candidates=targets==='-'?[]:targets.split('+')
 const source=candidates.map(n=>{const key=Object.keys(api).find(k=>api[k].includes(n));if(!key)throw Error('未导出 '+n);return 'studio/nova/'+key+'.tsx'})
 decisions.set(slug,{when,exclude,verify,candidates,source, variants:c.variants,states:c.states,kind:c.kind})
}
if(decisions.size!==catalog.length)throw Error('组件目录有未覆盖项')
