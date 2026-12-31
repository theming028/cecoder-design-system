// Explicit adapters only. Catalog membership is not evidence of renderability.
import { businessMatch, businessVariants } from './renovation-business.mjs'
const adapters = new Map(Object.entries({
 ...businessVariants,tree:['default','line'],dropdown:['click'],modal:['default'],drawer:['default','no-footer'],skeleton:['paragraph'],progress:['line'],link:['default'],breadcrumb:['default'],collapse:['基础折叠'],message:['success'],
 button:['primary','secondary','outline','dashed','text'], input:['default','password','textarea','clearable'],
 'input-number':['embed'], checkbox:['default'], radio:['default'], select:['single','multiple','group'],
 slider:['single'], switch:['circle'], upload:['default','multiple'], form:['vertical','horizontal','inline'],
 alert:['info','success','warning','error'], table:['default','borderless','row-selection','stripe','sortable'], 'color-picker':['default'], 'date-picker':['date'], 'time-picker':['panel']
}))
const legacyHints = new Map(Object.entries({
 'tag/light':'default','badge/status':'状态徽标','card/default':'基础卡片','list/basic':'default',
 'comment/default':'基础评论','tag/outline':'bordered','collapse/default':'基础折叠',
 'empty/default':'默认空状态','tag/dot':'default','tag/success':'default', 'tag/warning':'default','tag/danger':'default'
}))
export function makeRegistry(catalog){
 const entries=catalog.flatMap(({slug,label,target,variants,states})=>variants.map(variant=>({
  slug,label,variant,target,states,mode:adapters.get(slug)?.includes(variant)?'draft':'review',route:'#catalog/'+slug
 })))
 const keys=new Set(entries.map(x=>x.slug+'/'+x.variant))
 if(entries.length!==295||keys.size!==295||new Set(entries.map(x=>x.slug)).size!==71)throw Error('翻新目录数量或唯一性异常')
 for(const [slug,variants] of adapters)for(const v of variants)if(!keys.has(slug+'/'+v))throw Error('翻新规则未注册 '+slug+'/'+v)
 return {version:1,scope:'静态结构草稿；review 仅作目录参考，不代表自动迁移。',entries}
}
export const slugOf=kind=>kind==='textarea'?'input':kind
export function infer(n,kind,type,registry){
 const role=n.getAttribute('role'),has=c=>n.classList.contains('cecoder-'+c),tag=n.localName
 let slug=slugOf(kind),variant,reason='原生标签 / 类型',review=false
 const suggest=(s,v,r)=>{slug=s;variant=v;reason=r;review=true}
 const explicit=n.getAttribute('data-ce-component')||n.getAttribute('data-component'),v=n.getAttribute('data-ce-variant')||n.getAttribute('data-variant')
 if((n.dataset.ceComponent&&n.dataset.component&&n.dataset.ceComponent!==n.dataset.component)||(n.dataset.ceVariant&&n.dataset.variant&&n.dataset.ceVariant!==n.dataset.variant))return {kind:'unknown',mode:'review',reason:'两套组件或变体标注冲突'}
 if(kind==='input'&&(role==='combobox'||n.hasAttribute('list')||['image','month','week','datetime-local'].includes(type)))return {kind:'unknown',mode:'review',reason:'复合输入或特殊类型需专门适配，不降级为普通输入框'}
 if(!kind){
  const result=businessMatch(n,explicit,v,legacyHints)
  if(result)return result
 }
 if(!kind && (has('alert')||role==='alert'||explicit==='alert') && ['section','div','aside'].includes(tag))kind='alert'
 if(!kind&&!explicit&&!n.hasAttribute('onclick')&&!n.hasAttribute('tabindex')){
  if(has('table-pagination')&&n.querySelector(':scope > .cecoder-pagination'))return null
  if((role==='tab'||role==='tablist'||has('tabs-ink'))&&n.parentElement?.closest('.cecoder-tabs'))return null
 }
 if(!kind && (explicit||n.hasAttribute('data-ce-variant'))){
  const s=explicit
  const hint=s==='avatar'&&['circle','square'].includes(v)&&n.querySelector('.cecoder-avatar-text')?'文字头像':legacyHints.get(s+'/'+v)
  if(hint&&registry.has(s+'/'+hint))return {kind:'unknown',slug:s,variant:hint,mode:'review',reason:`旧标注 ${s}/${v} · 仅建议，需确认形态与状态`}
  return registry.has(s+'/'+v)?{kind:'unknown',slug:s,variant:v,mode:'review',reason:'显式标注 · 结构待适配'}:{kind:'unknown',mode:'review',reason:`原标注 ${s}/${v} 未注册`}
 }
 if(!kind||kind==='unknown'||kind==='link'){
  if(kind==='link')suggest('link','default','链接目标待绑定')
  else if(role==='dialog'||has('modal')||has('drawer'))suggest(has('drawer')?'drawer':'modal','default','弹层触发与关闭待绑定')
  else if(role==='tab'||role==='tablist'||has('tabs'))suggest('tabs','line','标签与面板关系待确认')
  else if(has('pagination')||has('table-pagination'))suggest('pagination','default','页码与数据源待绑定')
  else if(has('alert')||role==='alert')suggest('alert',['warning','error','success'].find(x=>has('alert-'+x))||'info','提示语义待确认')
  else if(has('message'))suggest('message',['success','warning','error','info'].find(x=>has('message-'+x))||'normal','消息生命周期待绑定')
  else if(tag==='select')suggest('select',n.multiple?'multiple':'group','多选或分组规则待确认')
  else if(role==='combobox')suggest('select','search','选项来源待确认')
  else if(tag==='input'&&type==='range')suggest('slider','single','滑块边界或步长不支持')
  else if(role==='img'&&n.classList.contains('dot'))suggest('badge','状态徽标','状态圆点 · 请确认语义与颜色')
  else if(role==='group'&&!n.hasAttribute('tabindex')&&!n.hasAttribute('onclick'))return null
  else if(kind||role||n.hasAttribute('onclick')||n.hasAttribute('tabindex')||Array.from(n.classList).some(x=>/(^|[-_])(btn|select|dropdown|picker|switch|modal|input|pagination|tabs?)([-_]|$)/i.test(x)))return {kind:'unknown',reason:'交互或类名线索不足',mode:'review'}
  else return null
 }else{
  variant=adapters.get(slug)?.[0]
  if(kind==='alert'){
   slug='alert';variant=adapters.get('alert').find(x=>has('alert-'+x))||'info';reason='提示语义'
  }else if(kind==='button'){
   const matches=adapters.get('button').filter(v=>has('btn-'+v))
   if(matches.length>1)return {kind:'unknown',reason:'按钮变体冲突',mode:'review'}
   variant=matches[0]||'primary';reason=matches.length?'按钮样式类':role==='button'?'按钮角色 · 默认样式':'原生按钮 · 默认样式'
  }else if(kind==='textarea')variant='textarea'
  else if(kind==='input'&&type==='password')variant='password'
  else if(kind==='select'){
   const grouped=!!n.querySelector('optgroup')
   variant=n.multiple?'multiple':grouped?'group':'single'
   if(n.size>1||((grouped||n.multiple)&&(!n.options.length||n.hasAttribute('form')||n.hasAttribute('onchange')||n.querySelector('hr,script,template')||[...n.querySelectorAll('optgroup')].some(g=>!g.label.trim()||!g.children.length)||[...n.options].some(o=>!o.label.trim()))))review=true
   reason=review?'列表框或动态选项需复核':n.multiple?'原生多选及初始选择集':grouped?'静态选项分组':'原生单选'
  }
  else if(kind==='form'){
   const hints=['horizontal','inline','vertical'].filter(k=>has('form-'+k)||n.classList.contains('form-'+k)||v===k)
   if(hints.length>1)return {kind:'unknown',mode:'review',reason:'表单布局冲突'}
   variant=hints[0]||'vertical'
   if(variant!=='vertical'&&(!n.querySelector(':scope > label')||[...n.children].some(e=>!e.matches('label,button,input[type=hidden]')||(e.localName==='label'&&(e.children.length!==1||!e.firstElementChild.matches('input:not([type=hidden]),select,textarea'))))))review=true
  }
  else if(kind==='input'&&['search','text'].includes(type)&&(v==='clearable'||has('input-clearable')||n.dataset.clearable==='true'))variant='clearable'
  else if(kind==='upload'&&n.multiple)variant='multiple'
  else if(kind==='switch')reason='开关角色'
 }
 if(explicit||v){
  if((explicit&&explicit!==slug)||!registry.has((explicit||slug)+'/'+(v||variant)))return {kind:'unknown',mode:'review',reason:'指定组件或变体与源结构不一致'}
  if(v&&variant!==v){if(kind!=='button'&&kind!=='alert')review=true;variant=v}
  reason='显式标注 · '+reason
 }
 const entry=registry.get(slug+'/'+variant)
 if(!entry)return {kind:'unknown',mode:'review',reason:'目录未匹配'}
 if(entry.mode!=='draft')review=true
 return {kind:review?(kind==='link'?'link':'unknown'):kind,slug,variant,reason,mode:review?'review':'draft'}
}
