// Self-contained: also evaluated in the browser by audit.mjs. Never read selectors from the manifest.
export function mappingProof({rows,formal=false}){
 const root=document.getElementById('rendered')||document.body
 const selectors={tree:'div:has(nav[data-slot=directory-nav] button)',dropdown:'div:has(button[aria-haspopup=menu])',modal:'dialog.ce-flow-dialog:not(.ce-flow-drawer):has(form button)',drawer:'dialog.ce-flow-drawer:has(form button)',button:'button[data-slot=button]',input:'input[data-slot=input]',select:'button[data-slot=select-trigger][role=combobox]',checkbox:'[data-slot=checkbox][role=checkbox]',switch:'[data-slot=switch][role=switch]',slider:'[data-slot=slider]:has([data-slot=slider-track]):has([data-slot=slider-thumb] input[type=range])',radio:'input[type=radio]',table:'table[data-slot=table]',form:'form',alert:'[data-slot=alert]',avatar:'[data-slot=avatar]',card:'[data-slot=card]',statistic:'[data-slot=card]',empty:'[data-slot=empty]',tag:':has([data-slot=tag])',pagination:'nav[data-slot=pagination]:has(button)',progress:':has([role=progressbar])',skeleton:':has([data-slot=skeleton])',tabs:':has([role=tablist]):has([role=tab])',breadcrumb:'nav',link:'a[href]',collapse:'section:has(button[aria-expanded])',message:'section:has([role=status])',comment:'article',list:'section,ul',steps:'div.flex',badge:'span:has([aria-hidden])','input-number':'input[type=number][data-slot=input]','date-picker':'input[type=date][data-slot=input]','time-picker':'input[type=time][data-slot=input]','color-picker':'input[type=color][data-slot=input]',upload:'input[type=file][data-slot=input]'}
 const nodes=new Map(),issues=[],items=[]
 for(const el of root.querySelectorAll('[data-origin]'))nodes.set(el.dataset.origin,el)
 for(const row of rows){
  const {id,slug,variant}=row,el=nodes.get(id),fail=reason=>issues.push(reason+'：'+id)
  if(row.mode==='review'||!el){items.push({id,route:'待映射'});continue}
  const start=issues.length,adapter=['radio','date-picker','time-picker','color-picker','upload','input-number'].includes(slug)||row.native===true
  const route=adapter?'原生适配':['button','input','select','checkbox','switch','slider','table','alert','avatar','card','empty'].includes(slug)?'Nova 组件':'组合实现'
  if(el.dataset.ceComponent!==slug||el.dataset.ceVariant!==variant)fail('目标标记不符')
  let selector=Object.hasOwn(selectors,slug)?selectors[slug]:null
  if(slug==='input'&&variant==='textarea')selector='textarea[data-slot=textarea]'
  if(row.native&&slug==='select')selector='select'
  if(row.native&&slug==='checkbox')selector='input[type=checkbox]'
  if(!selector||!el.matches(selector))fail('实现结构不符')
  if(slug==='button'){
   const variantName=row.part?'ghost':({primary:'default',text:'ghost',dashed:'outline'})[variant]||variant
   if(el.dataset.ceButton!==variantName||(variant==='dashed')!==el.classList.contains('border-dashed'))fail('按钮实现变体不符')
  }
  if(slug==='pagination'){
   if(variant==='simple'&&(!el.querySelector('span[aria-live]')||el.querySelector('[aria-current=page]')))fail('简洁分页结构错误')
   if(variant==='total'&&el.querySelector(':scope > span')?.textContent!==`共 ${row.detail?.total} 条`)fail('总条数丢失')
   if(variant==='jumper'&&!el.querySelector('input[data-slot=input][inputmode=numeric]'))fail('跳转输入缺失')
   if(variant==='size-changer'&&!el.querySelector('button[role=combobox][data-slot=select-trigger]'))fail('页容量选择缺失')
  }
  if(slug==='form'&&['inline','horizontal'].includes(variant)&&(!el.classList.contains('ce-form-'+variant)||!el.querySelector(':scope > label')||getComputedStyle(el).display!==(variant==='inline'?'flex':'grid')))fail('表单布局不符')
  if(slug==='table'&&variant==='sortable'){
   const cols=row.detail?.columns,heads=el.tHead?.rows[0]?.cells
   if(!cols?.length||el.tBodies?.[0]?.rows.length!==row.detail?.rowCount||el.querySelectorAll('th[aria-sort]').length!==cols?.length||el.querySelectorAll('th[aria-sort=ascending],th[aria-sort=descending]').length>1)fail('排序表格结构不符')
   else for(const c of cols){const h=heads?.[c.index],button=h?.querySelector(':scope > button[data-slot=button][type=button]:enabled');if(!button||button.textContent.trim()!==c.label||!['ascending','descending','none'].includes(h.getAttribute('aria-sort')))fail('排序列操作或方向丢失')}
  }
  if(slug==='table'&&variant==='stripe'&&(!el.classList.contains('ce-stripe')||!el.querySelector(':scope > tbody > tr')))fail('斑马纹结构丢失')
  if(slug==='input'&&variant==='clearable'&&!el.parentElement?.querySelector(':scope > button[data-slot=button][aria-label]'))fail('清空按钮丢失')
  if(slug==='select'&&['multiple','group'].includes(variant)){
   const host=el.closest('.ce-choice-field')
   if(!host||!el.querySelector('[data-slot=select-value]')||el.getAttribute('aria-description')!==(variant==='multiple'?'可多选':'分组单选'))fail('选项结构不符')
   if(row.constraints?.required&&(!host?.querySelector('input[required].ce-choice-validity')||el.getAttribute('aria-required')!=='true'))fail('选择必填丢失')
  }
  if(slug==='alert'&&el.dataset.tone!==variant)fail('提示语义不符')
  if(slug==='input'&&el.type!==(variant==='textarea'?'textarea':variant==='password'?'password':row.type||'text'))fail('输入类型不符')
  if(slug==='upload'&&el.multiple!==(variant==='multiple'))fail('文件多选不符')
  if(row.constraints){
   if(row.constraints.disabled&&!el.matches(el.matches('input,textarea,button,select')?':disabled': '[aria-disabled=true],[data-disabled]'))fail('禁用状态丢失')
   if(row.constraints.required&&el.matches('input,textarea,select')&&!el.required)fail('必填丢失')
   for(const key of ['min','max','step','pattern','minlength','maxlength','accept','placeholder','readonly'])if(row.constraints[key]!=null&&el.matches('input,textarea')&&el.getAttribute(key)!==row.constraints[key])fail('字段约束丢失 '+key)
  }
  if(formal&&adapter)fail('原生适配未升级')
  items.push({id,route,tag:el.localName,slot:el.dataset.slot||null,verified:issues.length===start})
 }
 return {items,issues}
}
export function constraints(n){
 const facts={disabled:n.matches(':disabled,[aria-disabled=true]'),required:!!n.required}
 if(n.matches('input,textarea'))for(const k of ['min','max','step','pattern','minlength','maxlength','accept','placeholder','readonly'])if(n.hasAttribute(k))facts[k]=k==='readonly'?'':n.getAttribute(k)
 return facts
}
