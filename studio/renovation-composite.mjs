import {sortable} from './renovation-sort.mjs'
// Work only on inert template nodes. Never copy arbitrary attributes to the output.
export function prepare(root){
 const targets=new Map(),refs=new Map(),special=new Map(),groups=new Map(),owned=new Set(),selection=new Map(),parts=new Map()
 const ids=new Map()
 for(const el of root.querySelectorAll('[id]'))ids.set(el.id,ids.has(el.id)?null:el)
 for(const a of root.querySelectorAll('a[href^="#"]')){
  const ref=a.getAttribute('href').slice(1)||(a.dataset.jump?'view-'+a.dataset.jump:'')
  const dest=ids.get(ref)
  if(!ref||!dest||!dest.matches('div,section,main,article')||dest.parentElement?.closest('[hidden],[aria-hidden=true]')||dest.matches('[aria-hidden=true]')||dest.style.display==='none')continue
  const key=targets.get(dest)||'ce-target-'+(targets.size+1)
  targets.set(dest,key);refs.set(a,key)
 }
 for(const wrap of root.querySelectorAll('div[data-component=table],div[data-component=input][data-variant=textarea]')){
  const table=wrap.dataset.component==='table',nodes=wrap.querySelectorAll(table?'table':'textarea'),v=wrap.dataset.variant||'default'
  if(nodes.length!==1||wrap.matches('[onclick],[role],[tabindex]')||nodes[0].matches('[hidden],[data-component],[data-ce-component]')||nodes[0].closest('[hidden]')!==wrap.closest('[hidden]'))continue
  if(table&&!['default','borderless','row-selection','stripe','sortable'].includes(v))continue
  owned.add(wrap);nodes[0].dataset.ceVariant=v;nodes[0].dataset.ceComponent=wrap.dataset.component
 }
 for(const t of root.querySelectorAll('table')){
  if((t.dataset.ceVariant||t.dataset.variant)!=='row-selection')continue
  const all=[...t.querySelectorAll('input[type=checkbox]')],head=all.filter(x=>x.closest('thead')),body=all.filter(x=>x.closest('tbody'))
  if(head.length!==1||!body.length||body.length+1!==all.length||t.querySelector('table')||all.some(x=>x.disabled||x.closest('[aria-hidden=true]')||(x.closest('[hidden]')&&!targets.has(x.closest('[hidden]')))||x.closest('tr')?.querySelectorAll('input[type=checkbox]').length!==1))continue
  groups.set(t,{selected:body.map(x=>x.checked)})
  for(const [i,x] of [head[0],...body].entries()){
   selection.set(x,i-1);const label=x.closest('label[data-component=checkbox]');if(label)owned.add(label)
  }
 }
 for(const el of root.querySelectorAll('[data-component=collapse],[data-component=message]')){
  const msg=el.dataset.component==='message'
  const controls=el.querySelectorAll(msg?':scope > button.cecoder-message-close-btn':':scope > .cecoder-collapse-item > button.cecoder-collapse-item-header')
  const body=el.querySelector(':scope > .cecoder-collapse-item > .cecoder-collapse-item-content')
  if(controls.length!==1||(!msg&&(!body||el.children.length!==1||body.hidden||!controls[0].hasAttribute('aria-expanded'))))continue
  special.set(el,{expanded:msg||controls[0].getAttribute('aria-expanded')==='true'});parts.set(controls[0],msg?'dismiss':'expand');if(!msg)parts.set(body,'body')
 }
 return {targets,refs,special,groups,owned,selection,parts}
}
export function composite(n,kind,ctx,params){
 const {targets,refs,special,groups,owned}=ctx,slug=n.dataset.component||n.dataset.ceComponent,v=n.dataset.variant||n.dataset.ceVariant
 const draft=(kind,variant,detail,reason='结构与交互已匹配')=>({kind,slug:kind,variant,mode:'draft',reason,detail})
 const wait=(slug,variant,reason)=>({kind:'unknown',slug,variant,reason,mode:'review'})
 if(owned.has(n))return {kind:null}
 if(refs.has(n)&&!n.hasAttribute('onclick')&&!n.hasAttribute('target')&&(!slug||slug==='link')&&(!v||v==='default'))return draft('link','default',{target:refs.get(n)},'页内目标唯一')
 if(targets.has(n)&&!slug&&!n.hasAttribute('role')&&!n.hasAttribute('onclick')&&n.tabIndex===-1)return {kind:null}
 if(kind==='table'&&((n.dataset.component&&n.dataset.ceComponent&&n.dataset.component!==n.dataset.ceComponent)||(n.dataset.variant&&n.dataset.ceVariant&&n.dataset.variant!==n.dataset.ceVariant)))return wait('table',v,'表格标注冲突')
 if(kind==='table'&&(!slug||slug==='table')){
  const sorted=sortable(n,v)
  if(sorted)return sorted
  if(v==='stripe'||n.matches('.table-striped,.cecoder-table-stripe,[data-stripe=true]')){
   if((v&&v!=='stripe')||n.matches('.table-borderless,.cecoder-table-borderless')||n.querySelector('table,[aria-sort],[rowspan],th button,th input')||!n.querySelector(':scope > tbody > tr'))return wait('table','stripe','表格存在复合结构或冲突')
   return draft('table','stripe',{},'交替行底色')
  }
  if(v==='row-selection')return groups.has(n)?draft('table',v,groups.get(n)):wait('table',v,'需要一个全选框和可识别的行选择框')
  if(v==='borderless')return draft('table',v,{})
 }
 if(kind)return
 if(slug==='skeleton'&&v==='paragraph'&&n.matches('div')&&!n.textContent.trim()&&n.children.length===1){
  const lines=n.querySelectorAll(':scope > .cecoder-skeleton-paragraph > .cecoder-skeleton-line:empty');if(lines.length&&lines.length===n.firstElementChild.children.length&&!n.querySelector('[data-component],[data-ce-component],button,input,[onclick]'))return {...draft(slug,v,{count:lines.length}),consume:true}
 }
 if(slug==='progress'&&v==='line'&&n.matches('div')&&!n.querySelector('[data-component],[data-ce-component],button,input,[onclick]')){
  const width=n.querySelector('.cecoder-progress-inner')?.style.width;if(width&&/^\d+(\.\d+)?%$/.test(width)&&parseFloat(width)<=100&&width===n.textContent.trim())return {...draft(slug,v,{value:parseFloat(width)}),consume:true}
 }
 if(n.matches('span.dot[role=img][aria-label]')&&n.getAttribute('aria-label').trim()&&!n.children.length&&!n.textContent.trim()&&!slug&&n.matches('.dot-danger,.dot-warning'))return draft('badge','状态徽标',{tone:n.matches('.dot-danger')?'error':'warning'})
 if(slug==='breadcrumb'&&v==='default'&&n.matches('nav')&&n.textContent.trim())return draft(slug,v,{})
 if(special.has(n)&&((slug==='message'&&v==='success')||(slug==='collapse'&&['default','基础折叠'].includes(v))))return draft(slug,slug==='collapse'?'基础折叠':v,special.get(n))
 if(slug==='list'&&['basic','default'].includes(v)&&!n.children.length&&!n.textContent.trim()){
  const lines=(params?.lines||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  return {...(lines.length?draft('list','default',{lines},'手动补充静态列表'):wait('list','default','列表为空，请按行提供真实内容')),fields:['列表内容（每行一项）']}
 }
 if(slug==='tabs'&&v==='line'&&n.children.length===1&&n.firstElementChild.matches('[role=tablist]')){
  const nodes=[...n.firstElementChild.children].filter(x=>!x.matches('.cecoder-tabs-ink:empty'))
  if(!nodes.length||nodes.filter(x=>x.getAttribute('aria-selected')==='true').length!==1||nodes.some(x=>!x.matches('span[role=tab]')||x.children.length!==1||!x.firstElementChild.matches('button.cecoder-tabs-tab-close-btn:not([disabled])')||x.querySelector('[onclick],[data-component],[data-ce-component]')||x.hasAttribute('aria-controls')))return
  const labels=nodes.map(n=>[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join('').trim());if(labels.some(x=>!x))return
  const panels=labels.map((_,i)=>params?.['panel'+i]||'')
  return {...(panels.every(t=>t.trim())?draft('tabs','line',{labels,panels,current:nodes.findIndex(x=>x.getAttribute('aria-selected')==='true'),files:true},'手动补充文件面板 · 可关闭与恢复'):wait('tabs','line','缺少文件面板，请逐项提供文本')),fields:labels,consume:true}
 }
}
