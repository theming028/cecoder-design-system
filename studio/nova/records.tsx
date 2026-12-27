import * as React from 'react'
import {Button} from './button'
import {Input} from './input'
import {Checkbox} from './checkbox'
import {Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from './table'
import {Pagination} from './pagination'
import {PageState} from './page-state'
import {Select,SelectTrigger,SelectValue,SelectItem,SelectContent} from './select'
import {Calendar} from './calendar'
import {Popover,PopoverTrigger,PopoverContent} from './popover'
import {ChevronRight,Folder,FolderOpen,File,ArrowDown,ArrowUp,ArrowUpDown} from 'lucide-react'

type Item={id:string;label:string}
function unique(items:Item[]){
 if(items.some(x=>!x.id?.trim()||!x.label?.trim())||new Set(items.map(x=>x.id)).size!==items.length)throw Error('名称和唯一 ID 必填')
}
type ListProps<T>={label:string;rows:T[];rowKey:(row:T)=>string;columns:(Item&{render:(row:T)=>React.ReactNode;sortable?:boolean})[];
 sort?:{id:string;desc:boolean};onSort?:(v:{id:string;desc:boolean})=>void;
 selection?:{ids:string[];onChange:(ids:string[])=>void;label:(row:T)=>string;disabled?:(row:T)=>boolean};
 pager?:{page:number;size:number;total:number;onChange:(page:number)=>void};
 busy?:boolean;error?:string;retry?:()=>void;filtered?:boolean;toolbar?:React.ReactNode}
// rows is the current page. Never sort or slice a partial server result here.
export function DataList<T>({label,rows,rowKey,columns,selection:s,sort,onSort,pager:p,busy,error,retry,filtered,toolbar}:ListProps<T>){
 unique(columns)
 const keys=rows.map(r=>rowKey(r)),selected=new Set(s?.ids),enabled=keys.filter((_,i)=>!s?.disabled?.(rows[i])),count=enabled.filter(k=>selected.has(k)).length
 if(!label?.trim()||!columns.length||keys.some(k=>!k?.trim())||new Set(keys).size!==keys.length)throw Error('DataList 名称、列或行主键无效')
 if(p&&(![p.page,p.size,p.total].every(Number.isSafeInteger)||p.size<1||p.total<0||p.page<1||p.page>Math.max(1,Math.ceil(p.total/p.size))))throw Error('分页参数无效')
 function change(ids:string[],checked:boolean){const next=new Set(selected);for(const id of ids)checked?next.add(id):next.delete(id);s?.onChange([...next])}
 return <section aria-label={label} data-slot="data-list" className="ce-records" aria-busy={!!busy}>{toolbar}
 {busy||error||!rows.length?<PageState state={busy?'loading':error?'error':filtered?'no-results':'empty'} message={busy?undefined:error} onRetry={retry}/>:<>
 <Table aria-label={label}><TableHeader><TableRow>{s&&<TableHead><Checkbox aria-label="选择本页" checked={!!count&&count===enabled.length} indeterminate={count>0&&count<enabled.length} disabled={!enabled.length} onCheckedChange={v=>change(enabled,v)}/></TableHead>}
 {columns.map(c=><TableHead key={c.id} scope="col" aria-sort={sort?.id===c.id?(sort.desc?'descending':'ascending'):undefined}>{c.sortable&&onSort?<Button type="button" variant="ghost" onClick={()=>onSort({id:c.id,desc:sort?.id===c.id&&!sort.desc})}>{c.label}{sort?.id!==c.id?<ArrowUpDown/>:sort.desc?<ArrowDown/>:<ArrowUp/>}</Button>:c.label}</TableHead>)}</TableRow></TableHeader>
 <TableBody>{rows.map((r,i)=><TableRow key={keys[i]} data-state={s&&selected.has(keys[i])?'selected':undefined}>{s&&<TableCell><Checkbox disabled={s.disabled?.(r)} aria-label={'选择 '+s.label(r)} checked={selected.has(keys[i])} onCheckedChange={v=>change([keys[i]],v)}/></TableCell>}{columns.map(c=><TableCell key={c.id}>{c.render(r)}</TableCell>)}</TableRow>)}</TableBody></Table>
 {p&&<Pagination><Button type="button" variant="outline" disabled={p.page===1} onClick={()=>p.onChange(p.page-1)}>上一页</Button><span aria-live="polite">{p.page} / {Math.ceil(p.total/p.size)}</span><Button type="button" variant="outline" disabled={p.page*p.size>=p.total} onClick={()=>p.onChange(p.page+1)}>下一页</Button></Pagination>}</>}
 </section>
}
type Metric=Item&{value:number|string|null;unit?:string;trend?:string;description?:string;onClick?:()=>void}
export function MetricGroup({items}:{items:Metric[]}){
 unique(items)
 return <div data-slot="metric-group" className="ce-metrics"><div>{items.map(m=>{
 const body=<><span>{m.label}</span><strong>{m.value??'—'}{m.value!=null&&<small>{m.unit}</small>}</strong>{m.trend&&<span>{m.trend}</span>}{m.description&&<small>{m.description}</small>}</>
 return m.onClick?<Button key={m.id} variant="outline" type="button" onClick={m.onClick}>{body}</Button>:<div key={m.id}>{body}</div>
 })}</div></div>
}
type Values=Record<string,string>
type Filter=Item&({type:'text'|'date'}|{type:'select';options:{value:string;label:string}[]})
function dateText(d:Date){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function FilterGroup({fields,value,applied,onChange,onApply,onReset,limit=2}:{fields:Filter[];value:Values;applied:Values;onChange:(v:Values)=>void;onApply:(v:Values)=>void;onReset:()=>void;limit?:number}){
 const [open,toggle]=React.useState(false),id=React.useId()
 unique(fields)
 if(!Number.isInteger(limit)||limit<1)throw Error('筛选显示数无效')
 return <section data-slot="filter-group" aria-label="筛选条件" className="ce-filters"><div id={id}>{fields.slice(0,open?undefined:limit).map(f=>{
 const v=value[f.id]??'',set=(next:string)=>onChange({...value,[f.id]:next}),name=id+'-'+f.id
 return <div key={f.id}><span id={name}>{f.label}</span>{f.type==='select'?<Select value={v} onValueChange={x=>{if(x!=null)set(x)}}><SelectTrigger type="button" aria-labelledby={name}><SelectValue>{f.options.find(o=>o.value===v)?.label||'请选择'}</SelectValue></SelectTrigger><SelectContent alignItemWithTrigger={false}>{f.options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>:f.type==='date'?<Popover><PopoverTrigger render={<Button variant="outline" type="button"/>} aria-label={f.label+' '+(v||'请选择日期')}>{v||'请选择日期'}</PopoverTrigger><PopoverContent className="w-auto"><Calendar mode="single" selected={v?new Date(v+'T12:00:00'):undefined} onSelect={d=>set(d?dateText(d):'')}/></PopoverContent></Popover>:<Input aria-labelledby={name} value={v} onChange={e=>set(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();onApply(value)}}}/>}</div>
 })}</div><footer><span role="status">已生效 {fields.filter(f=>applied[f.id]?.trim()).length} 项</span>{fields.length>limit&&<Button type="button" variant="ghost" aria-expanded={open} aria-controls={id} onClick={()=>toggle(!open)}>{open?'收起':'展开'}</Button>}<Button variant="outline" type="button" onClick={onReset}>重置</Button><Button type="button" onClick={()=>onApply(value)}>查询</Button></footer></section>
}
type Entry=Item&{children?:Entry[]}
export function DirectoryNav({items,current,expanded,onExpand,onSelect,query,onQuery,label='目录',lines=true}:{label?:string;lines?:boolean;items:Entry[];current?:string;expanded:string[];onExpand:(v:string[])=>void;onSelect:(id:string)=>void;query:string;onQuery:(q:string)=>void}){
 const term=query.trim().toLowerCase(),seen:Item[]=[],opened=new Set(expanded)
 function walk(nodes:Entry[]):React.ReactNode[]{return nodes.flatMap(n=>{
 seen.push(n)
 const children=n.children?walk(n.children):[],show=term?!!children.length:opened.has(n.id),Icon=n.children?(show?FolderOpen:Folder):File
 if(term&&!children.length&&!n.label.toLowerCase().includes(term))return []
 return [<li key={n.id}><div>{!!children.length&&<Button type="button" variant="ghost" aria-label={(show?'折叠':'展开')+n.label} aria-expanded={show} disabled={!!term} onClick={()=>{show?opened.delete(n.id):opened.add(n.id);onExpand([...opened])}}><ChevronRight style={{transform:show?'rotate(90deg)':undefined}}/></Button>}<Button type="button" variant="ghost" aria-current={current===n.id?'page':undefined} onClick={()=>onSelect(n.id)}><Icon/><span>{n.label}</span></Button></div>{show&&!!children.length&&<ul style={lines?undefined:{borderLeft:'none'}}>{children}</ul>}</li>]
 })}
 const tree=walk(items);unique(seen)
 return <nav data-slot="directory-nav" aria-label={label} className="ce-directory"><Input aria-label="搜索目录" placeholder="搜索目录" value={query} onChange={e=>onQuery(e.currentTarget.value)}/>{tree.length?<ul>{tree}</ul>:<span role="status">{term?'无匹配目录':'暂无目录'}</span>}</nav>
}
