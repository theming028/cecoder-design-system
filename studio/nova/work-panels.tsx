import * as React from 'react'
import {Button} from './button'
import {FieldSet,FieldLegend,FieldGroup} from './field'
import {Input} from './input'
import {Checkbox} from './checkbox'
import {Progress} from './progress'
import {PageState} from './page-state'
import {Spinner} from './spinner'

type Entry={id:string;label:string}
type Group={title:string;children:React.ReactNode;disabled?:boolean}
export function FormSection({title,children,disabled}:Group){
 return <FieldSet className="ce-work" disabled={disabled}><FieldLegend>{title}</FieldLegend><FieldGroup data-slot="form-section" className="ce-work-grid">{children}</FieldGroup></FieldSet>
}
export function DetailGroup({title,items}:{title:string;items:(Entry&{value:React.ReactNode})[]}){
 return <section className="ce-work" data-slot="detail-group" aria-label={title}><h3>{title}</h3><dl className="ce-work-grid">{items.map(x=><div key={x.id}><dt>{x.label}</dt><dd>{x.value??'—'}</dd></div>)}</dl></section>
}
type Action=Entry&{onClick:()=>void;disabled?:boolean}
export function StickyActions({primary,actions=[],busy=false,hint}:{primary:Action;actions?:Action[];busy?:boolean;hint?:React.ReactNode}){
 return <footer data-slot="sticky-actions" className="ce-work ce-work-bar" aria-busy={busy}><span role="status">{hint}</span>{[...actions,primary].map(a=><Button type="button" key={a.id} disabled={busy||a.disabled} variant={a===primary?'default':'outline'} onClick={a.onClick}>{busy&&a===primary&&<Spinner/>}{a.label}</Button>)}</footer>
}
type FileOption=Entry&{path?:string;disabled?:boolean}
export function ResourcePicker({items,value,onChange,max,title='选择资源'}:{items:FileOption[];value:string[];onChange:(ids:string[])=>void;max?:number;title?:string}){
 const [q,set]=React.useState(''),shown=items.filter(x=>[x.label,x.path].some(v=>v?.toLowerCase().includes(q.trim().toLowerCase())))
 if((max!=null&&(!Number.isInteger(max)||max<1))||new Set(items.map(x=>x.id)).size!==items.length)throw Error('资源数量限制或 ID 无效')
 return <section className="ce-work" data-slot="resource-picker" aria-label={title}><h3>{title}</h3><Input value={q} aria-label="搜索资源" placeholder="搜索名称或路径" onChange={e=>set(e.currentTarget.value)}/><span role="status">已选 {value.length}{max!=null?' / '+max:''}</span><ul>{shown.map(x=>{
 const selected=value.includes(x.id)
 return <li key={x.id}><label><Checkbox aria-label={[x.label,x.path].filter(Boolean).join(' ')} checked={selected} disabled={x.disabled||(!selected&&max!=null&&value.length>=max)} onCheckedChange={v=>onChange(v?[...value,x.id]:value.filter(id=>id!==x.id))}/><span>{x.label}<small>{x.path}</small></span></label></li>
 })}</ul>{!shown.length&&<span role="status">{q?'无匹配资源':'暂无资源'}</span>}</section>
}
type Task={title:string;status:'idle'|'running'|'failed'|'done'|'stopped'|'denied';message:string;progress?:number;onRetry?:()=>void;onStop?:()=>void}
export function TaskStatusPanel({title,status,message,progress,onRetry,onStop}:Task){
 const active=status==='running',failed=status==='failed'
 if(progress!=null&&(!Number.isFinite(progress)||progress<0||progress>100))throw Error('进度应在 0 到 100 之间')
 return <section data-slot="task-status-panel" className="ce-work" aria-label={title}><h3>{title}</h3>{failed||status==='denied'||status==='done'?<PageState state={failed?'error':status==='denied'?'denied':'success'} message={message} onRetry={failed?onRetry:undefined}/>:<div role="status">{active&&<Spinner/>}{message}</div>}{active&&progress!=null&&<Progress aria-label={title} value={progress}/>}{active&&onStop&&<Button type="button" variant="outline" onClick={onStop}>停止</Button>}{status==='stopped'&&onRetry&&<Button type="button" variant="outline" onClick={onRetry}>重试</Button>}</section>
}
type Result=Task&{original:string;result?:string;accepted?:boolean;onAccept?:(result:string)=>void}
export function AIResultPanel({original,result,accepted,onAccept,...task}:Result){
 const ready=task.status==='done'&&!!result?.trim()
 return <section className="ce-work" data-slot="ai-result-panel"><TaskStatusPanel {...task}/>{task.status!=='denied'&&<><DetailGroup title="内容核对" items={[{id:'source',label:'原文',value:original},{id:'suggestion',label:'生成建议',value:ready?result:null}]}/>{ready&&onAccept&&<Button type="button" disabled={accepted} onClick={()=>onAccept(result!)}>{accepted?'已采纳':'采纳建议'}</Button>}</>}</section>
}
