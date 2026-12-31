import {useState} from 'react'
import {ArrowUpDown,ArrowUp,ArrowDown,Filter,ChevronDown} from 'lucide-react'
import {TableHead} from './table'
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './dropdown-menu'

type Column<T>={name:string,width:number,min?:number,value?:(row:T)=>string|number}
export function useColumns<T>(rows:T[],columns:Column<T>[],reset=()=>{},initial=''){
 const [widths,W]=useState<Record<string,number>>({}),[filters,F]=useState<Record<string,string>>({}),[sort,S]=useState({key:initial,dir:1})
 const selected=columns.find(c=>c.name===sort.key)?.value
 const filtered=rows.filter(r=>columns.every(c=>!c.value||!filters[c.name]||'='+String(c.value(r))===filters[c.name]))
 if(selected)filtered.sort((a,b)=>sort.dir*String(selected(a)).localeCompare(String(selected(b)),'zh-CN',{numeric:true}))
 const sizes=columns.map(c=>widths[c.name]??c.width)
 const header=columns.map(({name,value,min=104,width},i)=>{
  const size=sizes[i],active=sort.key===name,Icon=active?(sort.dir===1?ArrowUp:ArrowDown):ArrowUpDown
  const resize=(x:number)=>W(prev=>({...prev,[name]:Math.min(700,Math.max(min,Math.round(x)))}))
  return <TableHead key={name} style={{width:size}} aria-sort={active?(sort.dir===1?'ascending':'descending'):undefined}>
   <div className="ce-col">{value?<><button type="button" aria-label={name+'排序'} onClick={()=>{S({key:name,dir:active?-sort.dir:1});reset()}}>{name}<Icon size={12}/></button>
   <DropdownMenu><DropdownMenuTrigger aria-label={'筛选'+name} className={filters[name]?'text-primary':''}><Filter size={12}/></DropdownMenuTrigger>
   <DropdownMenuContent align="start"><DropdownMenuRadioGroup value={filters[name]||''} onValueChange={v=>{F({...filters,[name]:v});reset()}}>
   {['',...new Set(rows.map(r=>'='+String(value(r))))].map(v=><DropdownMenuRadioItem closeOnClick key={v} value={v}>{v?(v.slice(1)||'（空值）'):'全部'}</DropdownMenuRadioItem>)}
   </DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu></>:name}</div>
   <span className="ce-grip" role="separator" aria-orientation="vertical" tabIndex={0} aria-label={'调整'+name+'列宽'} aria-valuenow={size} aria-valuemin={min} aria-valuemax={700}
    onDoubleClick={()=>resize(width)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resize(size+(e.key==='ArrowLeft'?-8:8))}}}
    onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.dataset.origin=String(e.clientX-size);e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))resize(e.clientX-Number(e.currentTarget.dataset.origin))}}/>
  </TableHead>
 })
 return {filtered,header,tableProps:{className:'ce-grid',style:{width:sizes.reduce((x,y)=>x+y,0)}},clear:()=>{F({});reset()}}
}
export function RowActions({actions}:{actions:{label:string,run:()=>void}[]}){
 return <div className="ce-actions">{actions.slice(0,3).map(a=><button type="button" className="ce-table-action" key={a.label} onClick={a.run}>{a.label}</button>)}
 {actions.length>3&&<DropdownMenu><DropdownMenuTrigger className="ce-table-action">更多<ChevronDown size={12}/></DropdownMenuTrigger><DropdownMenuContent align="end">{actions.slice(3).map(a=><DropdownMenuItem key={a.label} onClick={a.run}>{a.label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}
 </div>
}
