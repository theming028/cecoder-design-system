import * as React from 'react'
import {Button} from './button'
import {Spinner} from './spinner'
import {AlertCircle,CheckCircle2,Inbox,SearchX,LockKeyhole,Info} from 'lucide-react'

const states={
 ready:null,
 loading:['正在加载…',Spinner],
 empty:['暂无数据',Inbox],
 'no-results':['未找到匹配记录',SearchX],
 error:['加载失败',AlertCircle],
 denied:['暂无查看权限',LockKeyhole],
 partial:['仅显示部分数据',Info],
 success:['操作成功',CheckCircle2],
 submitting:['正在提交…',Spinner],
 'submit-error':['提交失败',AlertCircle],
 readonly:['仅可查看',LockKeyhole]
} as const

type Props={state:keyof typeof states;message?:string;description?:string;children?:React.ReactNode;onRetry?:()=>void;onClear?:()=>void;onBack?:()=>void}
// Blocking states unmount records. Partial and mutation feedback preserve the editor subtree.
export function PageState({state,message,description,children,onRetry,onClear,onBack}:Props){
 const host=React.useRef<HTMLDivElement>(null),restore=React.useRef(false)
 React.useLayoutEffect(()=>{
  if(restore.current){restore.current=false;if(document.activeElement===document.body)host.current?.focus()}
 },[state])
 if(!Object.hasOwn(states,state))throw Error('PageState 状态未定义')
 const spec=states[state],Icon=spec?.[1],busy=state==='loading'||state==='submitting'
 const blocked=['loading','denied','error','empty','no-results'].includes(state)
 const urgent=['error','denied','submit-error'].includes(state)
 const action=state==='no-results'?onClear:state==='denied'?onBack:['error','partial','submit-error'].includes(state)?onRetry:undefined
 const label=state==='no-results'?'清空条件':state==='denied'?'返回':state==='submit-error'?'重新提交':'重试'
 return <div ref={host} tabIndex={-1} data-slot="page-state" className="ce-feedback" data-phase={state} data-blocked={blocked}>
  {spec&&Icon&&<div className="ce-feedback-note">
   <div role={urgent?'alert':'status'} aria-atomic="true"><Icon aria-hidden/><div><strong>{message?.trim()||spec[0]}</strong>{description&&<p>{description}</p>}</div></div>
   {action&&<Button variant="outline" type="button" onClick={()=>{restore.current=true;action()}}>{label}</Button>}
  </div>}
  {!blocked&&<div className="ce-feedback-content" aria-busy={busy}>{children}</div>}
 </div>
}
