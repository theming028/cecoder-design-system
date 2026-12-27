import {patterns,layout} from './patterns.mjs'
// Advisory only: a component hint must never become a new business fact.
export function decide({route='html-renovation',page={},rows=[],width,task,locked=false}){
 if(locked||!['new-page','html-renovation'].includes(route))return {state:'locked',reason:'保留已确认设计、公共框架或局部范围'}
 const c=page.counts||{},main=rows.filter(x=>x.scope==='page'),has=slug=>main.some(x=>x.slug===slug),list=!!(c.table||c.filters||has('table')||has('list')),pending=rows.filter(r=>r.mode==='review').map(r=>r.id)
 if(task&&!Object.hasOwn(patterns,task))throw Error('未知主任务')
 const signals=[]
 if(c.workspace)signals.push(['process','工序区与文档区并存'])
 if(has('tree')&&list)signals.push(['directory','目录与结果列表并存'])
 const searchable=list&&c.filters&&(c.pager||has('pagination')||c.table)
 if(searchable)signals.push(['list','筛选区与分页或表格并存，优先查找记录；统计作为辅助'])
 if(c.stats||main.filter(x=>x.slug==='statistic').length>1)signals.push(['overview','存在成组指标'])
 if(list&&!searchable)signals.push(['list','存在筛选区或记录列表'])
 if(c.form&&!c.filters)signals.push(['form','存在独立编辑表单'])
 if(!signals.length&&(c.panel||c.heading||c.title))signals.push(['detail','只识别到标题或内容分组'])
 const id=task||signals[0]?.[0]
 if(!id)return {state:'clarify',reason:'缺少任务依据：谁使用、主要操作是什么、结果如何确认？',pending}
 const candidates=signals.map(([k])=>k).filter(k=>k!==id),pattern=patterns[id],size=Number.isInteger(width)&&width>=320&&width<=7680?layout(width):null
 const components=pattern.ui.split(' ').filter(x=>!['Table','Input','Select','Pagination','Button'].includes(x)).slice(0,4)
 const question=!task&&(id==='detail'||(c.form&&list&&!c.filters)||id==='overview'&&list)
 return {state:question?'clarify':'suggest',id,name:pattern.name,reason:task?'已指定主任务':signals[0][1],alternatives:candidates,components,
  priority:question?'确认首要任务后再重排：查看概况、查找记录还是编辑内容？':pattern.when,
  width:size?.width??null,adapt:!size?'先量实际内容区宽度，不按整页推断':size.width<880?pattern.narrow:pattern.avoid,
  preserve:page.shell?'保留公共区域；只改业务内容，不重复加导航':'保留字段、数据、权限及操作顺序',check:pattern.check,pending}
}
