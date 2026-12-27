import * as React from 'react'
import {Button} from './button'
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator} from './dropdown-menu'

export function StatusText({value,labels}:{value:string|string[],labels:Record<string,string>}){
 const codes=Array.isArray(value)?value:[value]
 const names=codes.map(c=>Object.hasOwn(labels,c)&&labels[c]?.trim()?labels[c]:'状态待确认')
 return <span data-slot="status-text" data-unmapped={names.includes('状态待确认')||undefined}>{names.join('、')||'—'}</span>
}
type Action={id:string,label:string,disabled?:boolean,danger?:boolean,onClick:(trigger:HTMLElement)=>void}
export function CompactActions({items,label,limit=1}:{items:Action[],label:string,limit?:1|2}){
 const ref=React.useRef<HTMLButtonElement>(null)
 if(!label?.trim()||new Set(items.map(a=>a.id)).size!==items.length||items.some(a=>!a.label?.trim()||!a.id||typeof a.onClick!=='function'))throw Error('操作需要行名称、唯一 id、名称与回调')
 const safe=items.filter(a=>!a.danger),danger=items.filter(a=>a.danger)
 const visible=safe.slice(0,limit),more=safe.slice(limit)
 const entry=(a:Action)=><DropdownMenuItem key={a.id} disabled={a.disabled} className={a.danger?'ce-row-danger':undefined} onClick={()=>{const el=ref.current;if(el)requestAnimationFrame(()=>{if(el.isConnected)a.onClick(el)})}}>{a.label}</DropdownMenuItem>
 return <div data-slot="compact-actions">{visible.map(a=><Button key={a.id} type="button" size="xs" variant="link" disabled={a.disabled} onClick={e=>a.onClick(e.currentTarget)}>{a.label}</Button>)}
 {!!(more.length+danger.length)&&<DropdownMenu><DropdownMenuTrigger render={<Button type="button" variant="ghost" size="xs" ref={ref}/>} aria-label={`${label} 更多操作`}>更多</DropdownMenuTrigger><DropdownMenuContent align="end">{more.map(entry)}{!!more.length&&!!danger.length&&<DropdownMenuSeparator/>}{danger.map(entry)}</DropdownMenuContent></DropdownMenu>}
 </div>
}
// Keep the original table and headers in the accessibility tree at all widths.
export function AdaptiveList({children}:{children:React.ReactNode}){
 return <div data-slot="adaptive-list">{children}</div>
}
