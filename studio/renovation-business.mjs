export const businessVariants={pagination:['default','size-changer','jumper','total','simple'],tag:['default','bordered','checkable'],badge:['状态徽标'],avatar:['文字头像'],card:['基础卡片'],list:['default'],comment:['基础评论'],statistic:['card'],empty:['默认空状态'],tabs:['line'],steps:['horizontal']}
const text=n=>n.textContent.trim()
const number=s=>/^[1-9]\d*$/.test(s)&&Number.isSafeInteger(+s)?+s:null
function pager(n){
 const {total,pageSize,current}=n.dataset
 if(!n.children.length&&!text(n)){
  if(!/^\d+$/.test(total)||!Number.isSafeInteger(+total)||!number(pageSize)||!number(current))return
  const count=Math.max(1,Math.ceil(+total/+pageSize));if(+current>count)return
  return {current:+current,count,total:+total,pageSize:+pageSize}
 }
 const children=[...n.children],pages=children.filter(x=>number(text(x))),active=pages.filter(x=>x.matches('[aria-current=page],.cecoder-pagination-item-active'))
 if(children.some(x=>!x.matches('button:not([disabled]):not([aria-disabled=true])')||x.children.length||x.hasAttribute('onclick')||x.hasAttribute('data-component')||x.hasAttribute('data-ce-component'))||!pages.length||active.length!==1||pages.some((x,i)=>number(text(x))!==i+1))return
 if(children.length!==pages.length+2||!['上一页','下一页'].every((v,i)=>children.at(i?-1:0).getAttribute('aria-label')===v))return
 if(total!=null||current!=null||pageSize!=null)return
 return {current:+text(active[0]),count:pages.length,static:true}
}
export function businessMatch(n,explicit,v,hints){
 const slug=explicit||(n.classList.contains('cecoder-pagination')?'pagination':null)
 if(!Object.hasOwn(businessVariants,slug)||!['div','section','article','nav','ul','ol','span','aside'].includes(n.localName))return
 const raw=v||'default',variant=slug==='avatar'&&['circle','square'].includes(raw)&&n.querySelector('.cecoder-avatar-text')?'文字头像':hints.get(slug+'/'+raw)||raw
 if(!businessVariants[slug].includes(variant))return
 const review=reason=>({slug,variant,kind:'unknown',mode:'review',reason})
 const draft=(detail={},reason='源标注 · 静态结构')=>({slug,variant,kind:slug,mode:'draft',reason,detail})
 if(n.hasAttribute('onclick')||n.getAttribute('role')==='button')return review('需确认触发行为')
 if(slug==='pagination'){
  const detail=pager(n)
  if(variant!=='default'&&(!detail||detail.static||n.matches('[disabled],[aria-disabled=true],[onchange]')))return review('分页变体需要明确总数、每页条数、当前页和可用状态')
  if(variant==='size-changer'){
   const sizes=(n.dataset.pageSizes||'').split(',').map(s=>number(s.trim()))
   if(sizes.length<2||sizes.includes(null)||!sizes.includes(detail.pageSize)||new Set(sizes).size!==sizes.length)return review('每页条数选项缺失、冲突或不含当前值')
   detail.sizes=sizes
  }else if(n.hasAttribute('data-page-sizes'))return review('每页选项与分页变体冲突')
  return detail?draft(detail,'分页 · 本地页码，不联动数据源'):review('分页缺少完整页码或数据 · 需提供总数、每页条数与当前页')
 }
 if(!text(n)&&slug!=='badge')return review('缺少静态内容，需提供运行时数据')
 if(slug==='tabs'){
  const [head,...panels]=n.children,items=[...(head?.children||[])]
  if(!head?.matches('[role=tablist]')||!items.length||items.length!==panels.length||items.filter(x=>x.getAttribute('aria-selected')==='true').length!==1||new Set(panels.map(x=>x.id)).size!==panels.length||items.some((x,i)=>!x.matches('span[role=tab]')||!text(x)||x.children.length||!panels[i].id||!panels[i].matches('[role=tabpanel]')||x.getAttribute('aria-controls')!==panels[i].id||panels[i].children.length||!text(panels[i])||x.matches('[aria-disabled=true]'))||n.querySelector('[onclick],[data-component],[data-ce-component]'))return review('标签与纯文本面板须一一对应，复杂面板需绑定')
  return draft({labels:items.map(text),panels:panels.map(text),current:items.findIndex(x=>x.getAttribute('aria-selected')==='true')},'页签与面板已按 ID 对齐')
 }
 if(slug==='steps'&&(!n.children.length||[...n.children].some(x=>!x.matches('.cecoder-steps-item')||!text(x))))return review('步骤结构不完整')
 if(['tag','badge','avatar'].includes(slug)&&n.querySelector('button,a,input,select,textarea,[role=button],img,[onclick]'))return review('内部交互或图片需单独适配')
 if(slug==='badge'&&!text(n)&&!n.getAttribute('aria-label'))return review('状态点缺少文字或可访问名称')
 const tokens=[raw,n.dataset.state,n.className,...[...n.querySelectorAll('.cecoder-badge-status-dot')].map(x=>x.className)].join(' ')
 const tone=['danger','error','warning','success','info'].find(t=>new RegExp('(?:^|[- ])'+t+'(?: |$)').test(tokens))
 return draft({tone:tone==='danger'?'error':tone,dot:raw==='dot',square:raw==='square'||n.classList.contains('cecoder-avatar-square'),checked:n.getAttribute('aria-pressed')==='true'||n.dataset.state==='checked'||n.classList.contains('cecoder-tag-checked'),disabled:n.getAttribute('aria-disabled')==='true'||n.dataset.state==='disabled'},raw===variant?'源标注 · 静态结构':`旧标注 ${slug}/${raw} · 静态适配`)
}
