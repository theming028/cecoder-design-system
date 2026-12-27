import React,{useState} from 'react'
import {DirectoryNav} from './nova/records'
import {Button} from './nova/button'
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './nova/dropdown-menu'

const attrs=(n,key)=>n.getAttribute('data-ce-'+key)||n.getAttribute('data-'+key)
const conflict=n=>['component','variant'].some(k=>n.hasAttribute('data-ce-'+k)&&n.hasAttribute('data-'+k)&&n.getAttribute('data-ce-'+k)!==n.getAttribute('data-'+k))
const scripted=n=>[n,...n.querySelectorAll('*')].some(e=>e.getAttributeNames().some(a=>a.startsWith('on')))
const outside=n=>[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())
export function navigation(n){
 const slug=attrs(n,'component')||(n.matches('ul[role=tree]')?'tree':null)
 if(!['tree','dropdown'].includes(slug)||!n.matches('ul,div,nav,section'))return
 const variant=attrs(n,'variant')||(slug==='tree'?'default':'click')
 const review={kind:'unknown',mode:'review',slug,variant,reason:'导航结构、选中项或动作需要确认'}
 const draft=detail=>({slug,kind:slug,variant,mode:'draft',consume:true,reason:'静态导航 · 仅本地切换',detail})
 if(conflict(n)||scripted(n)||outside(n)||n.matches('[aria-disabled=true],[disabled],[aria-multiselectable=true]')||n.querySelector('[data-component],[data-ce-component],[href],[name],[data-open-target],[data-action],input,select,textarea,form,script'))return review
 if(slug==='dropdown'){
  const [trigger,menu]=n.children
  if(variant!=='click'||n.children.length!==2||!trigger.matches('button:not([disabled]):not([aria-disabled=true]):not([hidden])')||trigger.children.length||!trigger.textContent.trim()||trigger.closest('form')||trigger.matches('[aria-expanded=true]')||!menu.matches('[role=menu][hidden]')||!menu.id||trigger.getAttribute('aria-controls')!==menu.id||outside(menu))return review
  if([...n.getRootNode().querySelectorAll('[id]')].filter(el=>el.id===menu.id).length!==1)return review
  const options=[...menu.children]
  if(options.filter(o=>o.getAttribute('aria-checked')==='true').length!==1||options.some(o=>!o.matches('[role=menuitemradio]:not([hidden])')||o.children.length||!o.textContent.trim()||!['false','true'].includes(o.getAttribute('aria-checked'))))return review
  return draft({label:trigger.textContent.trim(),options:options.map(o=>({label:o.textContent.trim(),disabled:o.matches('[disabled],[aria-disabled=true]')})),current:options.findIndex(o=>o.getAttribute('aria-checked')==='true')})
 }
 if(!n.matches('ul[role=tree]')||!['default','line'].includes(variant)||n.querySelector('[aria-disabled=true],[disabled],[hidden],[aria-hidden=true]'))return review
 let current,invalid=false,seq=0;const expanded=[]
 function parse(parent){return [...parent.children].map(li=>{
  const group=li.firstElementChild,label=[...li.childNodes].filter(c=>c.nodeType===3).map(c=>c.textContent).join('').trim(),id='node-'+ ++seq
  if(!li.matches('li[role=treeitem]')||!label||li.children.length>1||group&&(!group.matches('ul[role=group]')||!group.children.length||outside(group)||!['true','false'].includes(li.getAttribute('aria-expanded')))||!group&&li.hasAttribute('aria-expanded'))invalid=true
  if(li.getAttribute('aria-selected')==='true'){if(current)invalid=true;current=id}
  if(li.getAttribute('aria-expanded')==='true')expanded.push(id)
  return {id,label,children:group&&!invalid?parse(group):undefined}
 })}
 const items=parse(n);return invalid||!items.length?review:draft({items,current,expanded,label:n.getAttribute('aria-label')||'目录'})
}
export function overlayMapping(n,flow){
 const slug=attrs(n,'component');if(!['drawer','modal'].includes(slug))return
 const variant=attrs(n,'variant')||'default',valid=flow?.action==='overlay'&&!flow.manual&&!conflict(n)&&!scripted(n)&&!n.querySelector('form,[data-action],[role=dialog]')&&n.matches('[role=dialog],dialog')&&!!n.querySelector('button[data-close]:not(:disabled)')&&(variant==='default'||slug==='drawer'&&variant==='no-footer'&&!n.querySelector('footer,button[type=submit]'))&&(flow.type==='抽屉')===(slug==='drawer')
 return {slug,variant,kind:valid?slug:'unknown',mode:valid?'draft':'review',reason:valid?'已绑定本地弹层入口和关闭动作':'弹层入口、关闭动作或结构需复核'}
}
export function NavigationDraft({item,attrs}){
 const d=item.detail,[current,set]=useState(d.current),[expanded,expand]=useState(d.expanded),[query,search]=useState('')
 if(item.kind==='tree')return <div {...attrs}><DirectoryNav items={d.items} current={current} expanded={expanded} onExpand={expand} onSelect={set} query={query} onQuery={search} label={d.label} lines={item.variant==='line'}/></div>
 return <div {...attrs}><DropdownMenu><DropdownMenuTrigger render={<Button type="button" variant="outline"/>}>{d.label}：{d.options[current].label}</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuRadioGroup value={String(current)} onValueChange={v=>set(Number(v))}>{d.options.map((o,i)=><DropdownMenuRadioItem key={i} closeOnClick disabled={o.disabled} value={String(i)}>{o.label}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu></div>
}
