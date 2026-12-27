// Developer adapter for reviewed layouts only. Mount static nodes BEFORE application listeners.
import React from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {Button,IconButton} from './nova/button'
import {Input} from './nova/input'
import {Textarea} from './nova/textarea'
import {Select,SelectTrigger,SelectContent,SelectValue,SelectItem} from './nova/select'
export function inplace({staticNodes,delegated,choices,describe,theme}){
 const live=new Map(),seen=new WeakSet(),failures=[]
 function attach(e,phase){
  if(!e.isConnected||seen.has(e)||e.closest('[data-ce-live]'))return
  const select=e.localName==='select',button=e.localName==='button'
  if(!['button','input','textarea','select'].includes(e.localName)||e.type==='file'||e.querySelector('button,input,select,textarea,a[href]')||e.hasAttribute('onclick')||select&&(e.multiple||e.size>1||e.querySelector('optgroup')))return
  const cfg=describe(e,phase);if(!cfg)return
  const host=document.createElement('span'),ref=React.createRef(),root=createRoot(host),label=e.getAttribute('aria-label')||e.title||e.textContent.trim(),kind=select?'Select':button?(cfg.icon&&label?'IconButton':'Button'):e.localName==='input'?'Input':'Textarea'
  host.dataset.ceLive=kind;host.style.display='contents';e.before(host);seen.add(e)
  const rec={e,host,kind,phase,ref,root,label};live.set(host,rec)
  function Control(){
   const [,refresh]=React.useReducer(v=>v+1,0)
   React.useLayoutEffect(()=>{if(!select)return;const obs=new MutationObserver(refresh);obs.observe(e,{subtree:true,attributes:true,characterData:true,childList:true});e.addEventListener('change',refresh);return()=>{obs.disconnect();e.removeEventListener('change',refresh)}},[])
   const common={ref,'data-ce-part':cfg.part||'control',disabled:e.disabled}
   if(select)return <Select value={e.value} disabled={e.disabled} onValueChange={v=>{if(v==null||v===e.value)return;e.value=v;for(const name of ['input','change'])e.dispatchEvent(new Event(name,{bubbles:true}));refresh()}}><SelectTrigger {...common} aria-label={e.getAttribute('aria-label')||e.title||e.name}><SelectValue>{e.selectedOptions[0]?.textContent}</SelectValue></SelectTrigger><SelectContent className="ce-choice-surface" align="start" alignItemWithTrigger={false}>{[...e.options].map((o,i)=><SelectItem key={i} value={o.value} disabled={o.disabled}>{o.textContent}</SelectItem>)}</SelectContent></Select>
   if(!button)return e.localName==='textarea'?<Textarea {...common} defaultValue={e.value}/>:<Input {...common} type={e.type} defaultValue={e.value}/>
   const C=kind==='IconButton'?IconButton:Button
   return <C {...common} {...(C===IconButton?{label}:{})} type={e.type} variant={cfg.variant||'ghost'} dangerouslySetInnerHTML={{__html:e.innerHTML}}/>
  }
  try{
   flushSync(()=>root.render(<Control/>));const node=ref.current
   if(!node)throw Error('missing ref')
   if(select){e.dataset.ceBridge='';e.hidden=true;return}
   for(const {name,value} of e.attributes){if(name==='class')node.classList.add(...e.classList);else if(!name.startsWith('on')&&!name.startsWith('data-ce-'))node.setAttribute(name,value)}
   if(!button)node.value=e.value
   e.remove()
  }catch(err){failures.push([kind,err.message]);root.unmount();host.remove();live.delete(host)}
 }
 const scan=()=>{
  for(const [host,r] of live)if(!host.isConnected||r.kind==='Select'&&!r.e.isConnected){live.delete(host);r.root.unmount();host.remove()}
  for(const e of document.querySelectorAll(delegated))attach(e,'delegated')
  for(const e of document.querySelectorAll(choices))attach(e,'choice')
  theme?.()
 }
 for(const e of document.querySelectorAll(staticNodes))attach(e,'static')
 let queued=false
 const observer=new MutationObserver(ms=>{if(queued||!ms.some(m=>!m.target.closest?.('[data-ce-live]')&&(m.type==='attributes'||[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1))))return;queued=true;requestAnimationFrame(()=>{queued=false;scan()})})
 observer.observe(document.body,{subtree:true,childList:true});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});scan()
 return ()=>({failures,instances:[...live.values()].filter(r=>r.ref.current?.isConnected).map(r=>({kind:r.kind,phase:r.phase,id:r.ref.current.id,part:r.ref.current.dataset.cePart,laidOut:!!r.ref.current.getClientRects().length}))})
}
