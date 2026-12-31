import React,{useState} from 'react'
import {Pagination} from './nova/pagination'
import {Input} from './nova/input'
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './nova/select'
import {Button} from './nova/button'
import {Table,TableHead,TableBody} from './nova/table'
import {ArrowUpDown,ArrowUp,ArrowDown} from 'lucide-react'
const Sorting=React.createContext(null)
export function SortHead({columnIndex,children,...attrs}){
 const {sort,set}=React.useContext(Sorting),active=sort?.index===columnIndex,direction=active?sort.direction:'none'
 const Icon=!active?ArrowUpDown:direction==='ascending'?ArrowUp:ArrowDown
 const next=direction==='none'?'ascending':direction==='ascending'?'descending':null
 return <TableHead {...attrs} scope="col" aria-sort={direction}><Button type="button" variant="ghost" onClick={()=>set(next?{index:columnIndex,direction:next}:null)}>{children}<Icon aria-hidden size={14}/></Button></TableHead>
}
export function SortBody({children,...attrs}){
 const {sort,columns}=React.useContext(Sorting)
 const order=sort&&columns.find(c=>c.index===sort.index)[sort.direction]
 return <TableBody {...attrs}>{order?order.map(i=>children[i]):children}</TableBody>
}
import {Skeleton} from './nova/skeleton'
import {Progress} from './nova/progress'
import {Checkbox} from './nova/checkbox'
const Disclosure=React.createContext(null),Selection=React.createContext(null)
function DisclosureRoot({attrs,item,children}){
 const [open,set]=useState(item.detail.expanded),message=item.kind==='message',id=React.useId()
 return <Disclosure.Provider value={{open,set,id}}><section {...attrs} className="grid gap-2">
 {message&&!open&&<Button type="button" variant="outline" onClick={()=>set(true)}>恢复消息</Button>}
 <div role={message?'status':undefined} className={message?'ce-success rounded-md p-3':''} hidden={message&&!open}>{children}</div></section></Disclosure.Provider>
}
export function CompositeBody({children}){const state=React.useContext(Disclosure);return state?<div id={state.id} hidden={!state.open}>{children}</div>:children}
export function CompositeAction({part,attrs,children}){const state=React.useContext(Disclosure);return <Button {...attrs} type="button" variant="ghost" aria-controls={state&&part==='expand'?state.id:undefined} aria-expanded={state&&part==='expand'?state.open:undefined} onClick={()=>state?.set(!state.open)}>{children}</Button>}
function TableDraft({attrs,item,children}){
 const [values,set]=useState(item.detail.selected||[])
 const [sort,sortBy]=useState(item.detail.initial)
 if(item.variant==='sortable')return <Sorting.Provider value={{sort,set:sortBy,columns:item.detail.columns}}><Table {...attrs}>{children}</Table></Sorting.Provider>
 return <Selection.Provider value={{values,set}}><Table {...attrs} className={item.variant==='borderless'?'[&_tr]:border-0':item.variant==='stripe'?'ce-stripe':''}>{children}</Table></Selection.Provider>
}
export function CompositeCheckbox({item,attrs}){
 const group=React.useContext(Selection),i=item.rowIndex
 if(!group)return <Checkbox {...attrs} aria-label={item.label} defaultChecked={item.checked}/>
 const {values,set}=group,all=values.every(Boolean)
 return <Checkbox {...attrs} name={item.props.name} value={item.props.defaultValue} required={item.props.required} aria-label={item.label==='input'?(i<0?'全选':`选择第 ${i+1} 行`):item.label} checked={i<0?all:values[i]} indeterminate={i<0&&!all&&values.some(Boolean)} onCheckedChange={value=>set(old=>old.map((v,j)=>i<0||i===j?value:v))}/>
}
function Files({attrs,data}){
 const [ids,setIds]=useState(()=>data.labels.map((_,i)=>i)),[active,set]=useState(data.current)
 const host=React.useRef(null)
 function close(i){const rest=ids.filter(x=>x!==i);setIds(rest);if(active===i)set(rest[Math.min(ids.indexOf(i),rest.length-1)]??0);requestAnimationFrame(()=>host.current?.querySelector('[role=tab][aria-selected=true], [data-restore]')?.focus())}
 return <section {...attrs} ref={host}>{ids.length>0&&<Tabs value={String(active)} onValueChange={v=>set(Number(v))}><TabsList variant="line" className="max-w-full overflow-x-auto">{ids.map(i=><span key={i} className="inline-flex shrink-0 items-center"><TabsTrigger value={String(i)} onKeyDown={e=>{if(e.key==='Delete'){e.preventDefault();close(i)}}}>{data.labels[i]}</TabsTrigger><Button type="button" variant="ghost" className="size-6 p-0" data-file-close={i} aria-label={'关闭 '+data.labels[i]} onClick={()=>close(i)}>×</Button></span>)}</TabsList>{ids.map(i=><TabsContent key={i} value={String(i)} className="whitespace-pre-wrap">{data.panels[i]}</TabsContent>)}</Tabs>}
 {ids.length<data.labels.length&&<Button data-restore="" type="button" variant="outline" onClick={()=>{setIds(data.labels.map((_,i)=>i));set(data.current)}}>恢复全部文件</Button>}</section>
}
import {Tag} from './nova/tag'
import {Avatar,AvatarFallback} from './nova/avatar'
import {Card,CardContent} from './nova/card'
import {Empty,EmptyDescription} from './nova/empty'
import {Tabs,TabsList,TabsTrigger,TabsContent} from './nova/tabs'
function Pager({data,attrs}){
 const variant=attrs['data-ce-variant'],[page,go]=useState(data.current),[size,resize]=useState(data.pageSize),[target,edit]=useState(String(data.current))
 const count=data.sizes?Math.max(1,Math.ceil(data.total/size)):data.count,start=Math.max(1,Math.min(page-2,count-4))
 const set=n=>{go(n);edit(String(n))},valid=/^[1-9]\d*$/.test(target)&&Number(target)<=count
 return <Pagination {...attrs} className="flex-wrap items-center gap-1">
 {variant==='total'&&<span>共 {data.total} 条</span>}
 {data.sizes&&<Select value={size} onValueChange={n=>{if(data.sizes.includes(n)){resize(n);set(1)}}}><SelectTrigger type="button" aria-label="每页数量"><SelectValue>{size} 条/页</SelectValue></SelectTrigger><SelectContent alignItemWithTrigger={false}>{data.sizes.map(n=><SelectItem key={n} value={n}>{n} 条/页</SelectItem>)}</SelectContent></Select>}
 <Button type="button" variant="outline" disabled={page===1} onClick={()=>set(page-1)}>上一页</Button>
 {variant==='simple'?<span aria-live="polite">{page} / {count}</span>:Array.from({length:Math.min(5,count)},(_,i)=>start+i).map(n=><Button type="button" key={n} aria-current={n===page?'page':undefined} variant={n===page?'default':'ghost'} onClick={()=>set(n)}>{n}</Button>)}
 <Button type="button" variant="outline" disabled={page===count} onClick={()=>set(page+1)}>下一页</Button>
 {variant==='jumper'&&<><Input aria-label="目标页码" inputMode="numeric" style={{width:72}} value={target} aria-invalid={!valid} onChange={e=>edit(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(valid)set(Number(target))}}}/><Button type="button" variant="outline" disabled={!valid} onClick={()=>set(Number(target))}>跳转</Button></>}
 <output className="text-muted-foreground">{variant!=='simple'&&`${page} / ${count}`}{data.total!=null&&!['total','simple'].includes(variant)?` · 共 ${data.total} 条`:''} · 仅预览页码</output></Pagination>
}
function Toggle({data,children}){
 const [selected,set]=useState(data.checked)
 return <button type="button" aria-pressed={selected} disabled={data.disabled} onClick={()=>set(!selected)}><Tag selected={selected} tone={data.tone}>{children}</Tag></button>
}
export function BusinessDraft({item:x,attrs,children}){
 const d=x.detail, dot=<span aria-hidden="true" className="inline-block size-2 rounded-full" style={{backgroundColor:({error:'var(--destructive)',warning:'var(--orange-7)',success:'var(--green-7)'})[d.tone]||'var(--primary)'}}/>
 if(d.files)return <Files attrs={attrs} data={d}/>
 if(d.lines)return <ul {...attrs} className="divide-y">{d.lines.map((line,i)=><li className="py-2" key={i}>{line}</li>)}</ul>
 switch(x.kind){
 case 'skeleton':return <div {...attrs} aria-busy="true" className="grid gap-2">{Array.from({length:d.count},(_,i)=><Skeleton key={i} className="h-4 w-full"/>)}</div>
 case 'progress':return <div {...attrs} className="flex items-center gap-2"><Progress aria-label="进度" value={d.value}/><span>{d.value}%</span></div>
 case 'table':return <TableDraft attrs={attrs} item={x}>{children}</TableDraft>
 case 'breadcrumb':return <nav {...attrs} aria-label={x.label} className="flex flex-wrap gap-2">{children}</nav>
 case 'collapse':case 'message':return <DisclosureRoot attrs={attrs} item={x}>{children}</DisclosureRoot>
 case 'link':return <a {...attrs} href={'#'+d.target} className="text-primary" onClick={e=>{e.preventDefault();const dest=document.getElementById(d.target);if(!dest)return;for(let node=dest;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;dest.focus();dest.scrollIntoView({block:'center'})}}>{children}</a>
 case 'pagination':return <Pager data={d} attrs={attrs}/>
 case 'tag':return <span {...attrs}>{x.variant==='checkable'?<Toggle data={d}>{children}</Toggle>:<Tag tone={d.tone} outline={x.variant==='bordered'}>{d.dot&&dot}{children}</Tag>}</span>
 case 'badge':return <span {...attrs} className="inline-flex items-center gap-2" aria-label={x.label}>{dot}{children?.length?children:x.label}</span>
 case 'avatar':return <Avatar {...attrs} className={d.square?'rounded-md after:rounded-md':''}><AvatarFallback className={d.square?'rounded-md':''}>{children}</AvatarFallback></Avatar>
 case 'card':case 'statistic':return <Card {...attrs}><CardContent>{children}</CardContent></Card>
 case 'list':return <section {...attrs} className="grid gap-2 divide-y">{children}</section>
 case 'comment':return <article {...attrs} className="grid gap-2 border-b py-3">{children}</article>
 case 'empty':return <Empty {...attrs}><EmptyDescription>{children}</EmptyDescription></Empty>
 case 'steps':return <div {...attrs} className="flex flex-wrap items-center gap-3">{children}</div>
 case 'tabs':return <Tabs {...attrs} defaultValue={String(d.current)}><TabsList variant="line">{d.labels.map((t,i)=><TabsTrigger key={i} value={String(i)}>{t}</TabsTrigger>)}</TabsList>{d.panels.map((t,i)=><TabsContent key={i} value={String(i)}>{t}</TabsContent>)}</Tabs>
 default:return null
 }
}
