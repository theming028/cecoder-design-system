import {useState} from 'react'
import {Input} from '../nova/input'
import {Button} from '../nova/button'
import {Checkbox} from '../nova/checkbox'
import {Table,TableHeader,TableRow,TableBody,TableCell} from '../nova/table'
import {RowActions,useColumns} from '../nova/table-tools'
import {Tag} from '../nova/tag'
const tasks=['登录校验','权限配置','接口联调','交互走查','发布检查','性能优化','文档补齐','异常提示'].map((name,id)=>({name,id,hours:[3,8,6,4,1,12,5,2][id]}))
const toggle=(a:number[],i:number)=>a.includes(i)?a.filter(v=>v!==i):[...a,i]
export function DataTableDemo(){
 const [q,Q]=useState(''),[page,P]=useState(0),[ids,S]=useState<number[]>([]),[done,D]=useState([0,4]),[show,V]=useState(true)
 const [stars,star]=useState<number[]>([]),[note,N]=useState('')
 const rows=tasks.map(t=>({...t,status:done.includes(t.id)?'已完成':'进行中'}))
 const {filtered,header,tableProps,clear}=useColumns(rows,[{name:'选择',width:58,min:54},{name:'任务',width:124,value:r=>r.name},{name:'工时',width:104,value:r=>r.hours},...(show?[{name:'状态',width:104,value:(r:typeof rows[number])=>r.status}]:[]),{name:'操作',width:248,min:240}],()=>P(0),'工时')
 const result=filtered.filter(t=>t.name.includes(q.trim())),current=Math.min(page,Math.max(0,Math.ceil(result.length/4)-1)),slice=result.slice(current*4,current*4+4)
 return <div className="ce-data"><div><Input placeholder="筛选任务" aria-label="筛选任务" value={q} onChange={e=>{Q(e.target.value);P(0)}}/><Button variant="outline" onClick={()=>{V(!show);P(0)}}>{show?'隐藏状态':'显示状态'}</Button><Button variant="outline" onClick={()=>{clear();Q('')}}>清空筛选</Button></div>
 <Table {...tableProps}><TableHeader><TableRow>{header}</TableRow></TableHeader><TableBody>{slice.map(t=>{
 const picked=ids.includes(t.id),fav=stars.includes(t.id),info=`${t.name} · ${t.hours} 小时 · ${t.status}`
 return <TableRow key={t.id}><TableCell><Checkbox aria-label={'选择'+t.name} checked={picked} onCheckedChange={()=>S(toggle(ids,t.id))}/></TableCell><TableCell title={t.name}>{t.name}</TableCell><TableCell>{t.hours} 小时</TableCell>{show&&<TableCell><Tag tone={done.includes(t.id)?'success':'info'}>{t.status}</Tag></TableCell>}
 <TableCell><RowActions actions={[
 {label:done.includes(t.id)?'重开':'完成',run:()=>{D(toggle(done,t.id));N('')}},
 {label:'详情',run:()=>N(info)},
 {label:fav?'取消收藏':'收藏',run:()=>{star(toggle(stars,t.id));N(t.name+(fav?'已取消收藏':'已收藏'))}},
 {label:picked?'取消选择':'选择此行',run:()=>S(toggle(ids,t.id))},
 {label:'复制任务',run:async()=>{try{await navigator.clipboard.writeText(info);N('已复制：'+t.name)}catch{N('请手动复制：'+info)}}}
 ]}/></TableCell></TableRow>})}{!slice.length&&<TableRow><TableCell colSpan={show?5:4}>没有匹配的任务</TableCell></TableRow>}</TableBody></Table>
 {note&&<p role="status">{note}</p>}<div><span>当前结果已选 {result.filter(t=>ids.includes(t.id)).length} 项 · 共 {result.length} 项{ids.some(id=>!result.some(t=>t.id===id))&&`（跨筛选共选 ${ids.length} 项）`}</span><Button size="sm" variant="outline" disabled={!current} onClick={()=>P(current-1)}>上一页</Button><Button size="sm" variant="outline" disabled={(current+1)*4>=result.length} onClick={()=>P(current+1)}>下一页</Button></div></div>
}
