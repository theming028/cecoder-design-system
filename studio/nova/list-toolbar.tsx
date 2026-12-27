import * as React from 'react'
import {Search,X,ChevronDown,LoaderCircle,SlidersHorizontal} from 'lucide-react'
import {Input} from './input'
import {Button} from './button'
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './dropdown-menu'

type Action={label:string;onClick:()=>void;disabled?:boolean;busy?:boolean;icon?:React.ReactNode}
type Props=Omit<React.ComponentPropsWithoutRef<'section'>,'title'> & {
 title:string;total?:number;level?:2|3;busy?:boolean;
 search?:{value:string;onChange:(v:string)=>void;placeholder?:string;onSubmit?:(v:string)=>void};
 filter?:{label:string;value:string;options:{value:string;label:string;disabled?:boolean}[];onChange:(v:string)=>void};
 primary?:Action;selection?:{count:number;onClear:()=>void;actions:(Action&{id:string})[]};
}
export function ListToolbar({title,total,level=2,busy=false,search,filter,primary,selection,className='',...props}:Props){
 const heading=React.useId(),field=React.useRef<HTMLInputElement>(null),root=React.useRef<HTMLElement>(null),Heading=level===2?'h2':'h3';
 const pick=filter?.options.find(x=>x.value===filter.value);
 if(!title?.trim()||[total,selection?.count].some(x=>x!==undefined&&(!Number.isSafeInteger(x)||x<0)))throw Error('ListToolbar 标题或数量无效');
 if(filter&&(!pick||new Set(filter.options.map(x=>x.value)).size!==filter.options.length))throw Error('ListToolbar 筛选值不存在或重复');
 if(selection&&new Set(selection.actions.map(x=>x.id)).size!==selection.actions.length)throw Error('批量操作 ID 重复');
 if([...(primary?[primary]:[]),...(selection?.actions||[])].some(a=>!a.label?.trim()||typeof a.onClick!=='function')||selection&&(!selection.actions.every(a=>a.id?.trim())||typeof selection.onClear!=='function'))throw Error('ListToolbar 操作缺少名称、ID 或回调');
 if(search&&(typeof search.value!=='string'||typeof search.onChange!=='function')||filter&&(!filter.label?.trim()||typeof filter.onChange!=='function'||filter.options.some(o=>!o.label?.trim())))throw Error('ListToolbar 查询配置无效');
 const action=(a:Action,key:string,main=false)=><Button type="button" key={key} disabled={busy||a.disabled||a.busy} aria-busy={a.busy||undefined} variant={main?'default':'outline'} onClick={a.onClick}>{a.busy?<LoaderCircle aria-hidden className="ce-ph-spin"/>:a.icon}<span>{a.label}</span></Button>;
 return <section {...props} ref={root} className={'ce-lt '+className} data-slot="list-toolbar" aria-labelledby={heading} aria-busy={busy}>
 <div className="ce-lt-row"><div className="ce-lt-heading"><Heading id={heading} tabIndex={-1}>{title}</Heading>{total!==undefined&&<span aria-live="polite" aria-atomic="true">{total}</span>}</div>
 {(search||filter||primary)&&<div className="ce-lt-tools">
 {search&&<div className="ce-lt-search"><Search aria-hidden size={15}/><Input ref={field} value={search.value} disabled={busy} placeholder={search.placeholder||'搜索'} aria-label={search.placeholder||'搜索'} onChange={e=>search.onChange(e.currentTarget.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing||e.keyCode===229)return;if(e.key==='Enter'){e.preventDefault();search.onSubmit?.(e.currentTarget.value)}}}/>{search.value&&<Button variant="ghost" type="button" disabled={busy} aria-label="清空搜索" onClick={()=>{search.onChange('');search.onSubmit?.('');field.current?.focus()}}><X aria-hidden size={14}/></Button>}</div>}
 {filter&&<DropdownMenu><DropdownMenuTrigger showArrow={false} disabled={busy} render={<Button type="button" variant="outline"/>} aria-label={`${filter.label}：${pick?.label}`} className="ce-lt-filter" data-filtered={filter.value!==''}><SlidersHorizontal size={14} aria-hidden/><span>{filter.value===''?filter.label:pick?.label}</span><ChevronDown aria-hidden size={14}/></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4} className="ce-lt-menu"><DropdownMenuRadioGroup value={filter.value} onValueChange={v=>filter.onChange(String(v))}>{filter.options.map(o=><DropdownMenuRadioItem closeOnClick key={o.value} value={o.value} disabled={o.disabled}>{o.label}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>}
 {primary&&action(primary,'primary',true)}</div>}
 </div>
 {selection&&selection.count>0&&<div className="ce-lt-batch" role="group" aria-label="批量操作"><span role="status">已选 {selection.count} 项</span><Button type="button" variant="ghost" disabled={busy} onClick={()=>{selection.onClear();requestAnimationFrame(()=>{if(root.current&&!root.current.querySelector('.ce-lt-batch'))(field.current||root.current.querySelector<HTMLElement>('[tabindex="-1"]'))?.focus()})}}>取消选择</Button>{selection.actions.map(a=>action(a,a.id))}</div>}
 </section>
}
