import React,{useState} from 'react'
import * as U from './controls'

export const interactionSample=`<main style="display:grid;gap:16px;padding:20px">
<h2>需求评审</h2>
<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-open-target="#create">新建需求</button><button type="button" data-open-target="#info">查看详情</button><button type="button" aria-controls="tips" aria-expanded="false">筛选说明</button></div>
<section id="tips" hidden>输入标题关键词筛选，清空后恢复全部结果。</section>
<input type="search" placeholder="搜索需求" data-filter-target="#records">
<ul id="records" data-page-size="2"><li>登录 · 短信验证</li><li>订单 · 取消订单</li><li>登录 · 设备管理</li><li>通知 · 到期提醒</li><li>登录 · 密码重置</li></ul>
<div id="create" role="dialog" hidden aria-label="新建需求"><h3>新建需求</h3><label>需求名称<input required placeholder="填写需求名称"></label><label>优先级<select><option>普通</option><option>紧急</option></select></label><div><button data-close>取消</button><button type="submit">确认</button></div></div>
<div id="info" class="cecoder-drawer-mask" hidden><div role="dialog" aria-label="需求详情"><h3>需求详情</h3><p>短信验证 · 待评审</p><button data-close>关闭</button></div></div></main>`

export function bindings(root,launchers={}){
 const ids=new Map(),map=new Map(),report=[],overlays=new Map()
 for(const n of root.querySelectorAll('[id]'))ids.set(n.id,ids.has(n.id)?null:n)
 const hidden=n=>n.hidden||n.style.display==='none'
 const parentsHidden=n=>{for(let p=n.parentElement;p;p=p.parentElement)if(hidden(p))return true;return false}
 const add=(type,label,reason)=>{const entry={key:'ce-flow-'+(report.length+1),type,label,reason};report.push(entry);return entry}
 for(const n of root.querySelectorAll('[id]')){
   if(!hidden(n)||parentsHidden(n)||!n.matches('div,section,aside,dialog'))continue
   const body=n.matches('[role=dialog],dialog')?n:n.querySelector(':scope > [role=dialog]')
   if(!body)continue
   const drawer=n.matches('.cecoder-drawer-mask,[data-drawer],[data-component=drawer],[data-ce-component=drawer]')||body.matches('.cecoder-drawer')
   const entry=add(drawer?'抽屉':'弹窗',body.getAttribute('aria-label')||body.querySelector('h2,h3')?.textContent||n.id,'无唯一静态入口')
   overlays.set(n,entry)
 }
 for(const n of root.querySelectorAll('button[data-open-target],button[aria-controls],input[data-filter-target]')){
   if(parentsHidden(n)||hidden(n))continue
   const ref=n.dataset.openTarget??n.dataset.filterTarget, id=ref==null?n.getAttribute('aria-controls'):ref.startsWith('#')?ref.slice(1):null
   if(n.parentElement?.matches('[data-component=dropdown],[data-ce-component=dropdown]')&&ids.get(id)?.parentElement===n.parentElement)continue
   const dest=ids.get(id),entry=overlays.get(dest),label=n.getAttribute('aria-label')||n.textContent.trim()||n.placeholder||'未命名'
   if(entry){
     if(n.localName!=='button'||n.disabled||n.getAttribute('aria-disabled')==='true')continue
     delete entry.reason;map.set(n,{action:'open',key:entry.key});map.set(dest,{action:'overlay',...entry});continue
   }
   if(dest&&!parentsHidden(dest)&&!map.has(dest)&&!dest.contains(n)){
     if(n.matches('button[aria-expanded]')&&dest.matches('section,div,article')&&!dest.hasAttribute('role')&&!dest.querySelector('input,select,textarea,button,a,[role]')){
       const {key}=add('展开收起',label);map.set(n,{action:'toggle',key,initial:n.getAttribute('aria-expanded')==='true'});map.set(dest,{action:'panel',key,initial:n.getAttribute('aria-expanded')==='true'});continue
     }
     if(n.matches('input[data-filter-target]')&&['search','text'].includes(n.type)&&dest.matches('ul,ol')&&!hidden(dest)&&dest.children.length&&[...dest.children].every(x=>x.matches('li')&&!hidden(x)&&!x.children.length)&&!dest.hasAttribute('data-component')){
       const {key}=add('筛选与分页',label),size=Number(dest.dataset.pageSize)
       map.set(n,{action:'query',key,initial:n.value});map.set(dest,{action:'results',key,initial:n.value,size:Number.isSafeInteger(size)&&size>0?size:dest.children.length});continue
     }
   }
   add('待绑定',label,'目标缺失、重复或结构不支持')
 }
 for(const [dest,entry] of overlays){
   if(!entry.reason||ids.get(dest.id)!==dest)continue
   entry.supplement=true
   if(launchers[entry.key]!==true)continue
   delete entry.reason;entry.manual=true
   map.set(dest,{action:'overlay',...entry})
 }
 return {map,report}
}

export function Overlay({flow,children}){
 const [notice,setNotice]=useState(''),drawer=flow.type==='抽屉'
 return <dialog {...flow.origin} id={flow.key} aria-label={flow.label} data-concealed="" className={'ce-flow-dialog '+(drawer?'ce-flow-drawer':'')} onClose={e=>{setNotice('');e.currentTarget.querySelector('form')?.reset()}} onClick={e=>{const d=e.currentTarget;if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}}>
  <form onSubmit={e=>{e.preventDefault();e.stopPropagation();setNotice('本地校验通过，未提交或修改业务数据。')}} onChange={()=>setNotice('')}>
   {!flow.hasClose&&<U.Button type="button" variant="outline" onClick={e=>e.currentTarget.closest('dialog').close()}>关闭</U.Button>}
   {children}<p role="status" className="dim">{notice||'仅本地预览，不提交业务数据。'}</p>
  </form>
 </dialog>
}
export function fieldInfo(n){
 const label=n.closest('.cecoder-form-item')?.querySelector('.cecoder-form-label')
 return {type:n.type,step:n.step||undefined,minLength:n.minLength>=0?n.minLength:undefined,maxLength:n.maxLength>=0?n.maxLength:undefined,name:n.name||undefined,value:n.value,checked:n.checked,placeholder:n.placeholder,disabled:n.matches(':disabled'),required:n.required||!!label?.matches('.cecoder-form-label-required'),label:n.getAttribute('aria-label')||label?.textContent.trim()||n.placeholder||undefined,readOnly:n.readOnly,min:n.min,max:n.max,pattern:n.getAttribute('pattern')??undefined}
}
import {ChoiceField} from './renovation-fields'
export function overlayControl(x,c,origin){
 const f=x.field||{},attrs={...origin,step:f.step,minLength:f.minLength,maxLength:f.maxLength,name:f.name,disabled:f.disabled,required:f.required,'aria-label':f.label,defaultValue:f.value,placeholder:f.placeholder,readOnly:f.readOnly,min:f.min,max:f.max,pattern:f.pattern}
 switch(x.tag){
  case 'button':return <U.Button {...origin} type={x.close?'button':x.reset?'reset':'submit'} disabled={f.disabled} variant={x.close?'outline':'default'} aria-label={f.label} onClick={x.close?e=>e.currentTarget.closest('dialog').close():undefined}>{c}</U.Button>
  case 'input':return ['radio','checkbox'].includes(f.type)?<input {...attrs} aria-label={undefined} defaultChecked={f.checked} type={f.type}/>:f.type?<U.Input {...attrs} type={f.type}/>:null
  case 'textarea':return <U.Textarea {...attrs}/>
  case 'select':return <ChoiceField x={{...x,label:f.label||f.name||'请选择',props:{...f,multiple:x.multiple}}} attrs={origin}/>
 }
}
export function Results({item,query,children}){
 const [index,set]=useState(0),{size,key}=item.flow,term=query.trim().toLowerCase()
 const rows=children.filter((_,i)=>item.kids[i]?.tag==='li'&&item.kids[i].kids.join('').toLowerCase().includes(term))
 const count=Math.ceil(rows.length/size),Tag=item.tag
 return <section id={key} data-flow-results=""><Tag start={Tag==='ol'?index*size+1:undefined}>{rows.slice(index*size,index*size+size)}</Tag><div className="line"><U.Button type="button" variant="outline" disabled={!index} onClick={()=>set(index-1)}>上一页</U.Button><output aria-live="polite">{rows.length?`${index+1} / ${count} · 共 ${rows.length} 条`:'无匹配结果'}</output><U.Button type="button" variant="outline" disabled={index+1>=count} onClick={()=>set(index+1)}>下一页</U.Button></div></section>
}
