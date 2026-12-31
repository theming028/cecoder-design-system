import * as React from 'react'
import {ListToolbar} from './nova/list-toolbar'
import {DataList,MetricGroup,DirectoryNav,FilterGroup} from './nova/records'
import {Button} from './nova/button'

const assets=['需求说明','接口清单','验收记录','交互规范','项目计划','测试报告'].map((name,i)=>({id:String(i),name,owner:i%2?'小林':'小陈',state:i%3?'已入库':'待采集',date:`2026-12-0${i+1}`}))
const options=['','已入库','待采集','不可用'].map(value=>({value,label:value||'全部状态',disabled:value==='不可用'}))
const fields=[{id:'owner',label:'负责人',type:'text'},{id:'date',label:'更新日期',type:'date'},{id:'name',label:'文件名称',type:'select',options:[{value:'',label:'全部文件'},...assets.map(x=>({value:x.name,label:x.name}))]}]
export function RecordsDemo(){
 const [q,type]=React.useState(''),[term,submit]=React.useState(''),[state,filter]=React.useState(''),[ids,select]=React.useState([]),[page,go]=React.useState(1),[sort,order]=React.useState(),[draft,edit]=React.useState({}),[applied,apply]=React.useState({}),[expanded,expand]=React.useState(['all']),[query,search]=React.useState(''),[note,notify]=React.useState(''),[mode,setMode]=React.useState('')
 const reset=()=>{go(1);select([]);notify('')},change=v=>{filter(v);reset()},busy=mode==='busy'
 const rows=assets.filter(a=>(!state||a.state===state)&&a.name.includes(term.trim())&&fields.every(({id})=>!applied[id]||a[id].includes(applied[id].trim())))
 if(sort)rows.sort((a,b)=>a[sort.id].localeCompare(b[sort.id],'zh-CN')*(sort.desc?-1:1))
 const cols=[['name','文件名称'],['owner','负责人'],['state','状态'],['date','更新日期']].map(([id,label])=>({id,label,sortable:id==='date',render:a=>a[id]}))
 cols.push({id:'action',label:'操作',render:a=><Button variant="ghost" onClick={()=>notify(`${a.name} · ${a.owner} · ${a.date}`)}>查看</Button>})
 return <div className="ce-record-demo"><output>资产列表 · 模拟数据，仅本地演示。{note}</output>
 <MetricGroup items={['全部资产','已入库','待采集','异常'].map((label,i)=>({id:String(i),label,value:[6,4,2,0][i],onClick:i<3?()=>change(i?label:''):undefined}))}/>
 <details><summary>目录与高级筛选</summary><DirectoryNav items={[{id:'all',label:'资产目录',children:[{id:'已入库',label:'已入库'},{id:'待采集',label:'待采集'}]}]} current={state||'all'} expanded={expanded} onExpand={expand} query={query} onQuery={search} onSelect={v=>change(v==='all'?'':v)}/>
 <FilterGroup fields={fields} value={draft} applied={applied} onChange={edit} onApply={v=>{apply(v);reset()}} onReset={()=>{edit({});apply({});change('');type('');submit('')}}/></details>
 <DataList label="资产记录" rows={rows.slice((page-1)*3,page*3)} rowKey={a=>a.id} columns={cols} sort={sort} onSort={v=>{order(v);go(1)}} pager={{page,size:3,total:rows.length,onChange:go}} busy={busy} error={mode==='error'?'加载失败':''} retry={()=>setMode('')} filtered={rows.length<assets.length} selection={{ids,onChange:select,label:r=>r.name}}
 toolbar={<ListToolbar title="全部资产" total={rows.length} busy={busy||mode==='error'} search={{value:q,placeholder:'搜索文件，回车查询',onChange:type,onSubmit:v=>{submit(v);reset()}}} filter={{label:'状态',value:state,options,onChange:change}} primary={{label:'查看汇总',onClick:()=>notify(`当前匹配 ${rows.length} 条`)}} selection={{count:ids.length,onClear:()=>select([]),actions:[{id:'check',label:'核对名称',onClick:()=>notify(assets.filter(a=>ids.includes(a.id)).map(a=>a.name).join('、'))}]}}/>}/>
 <div><Button variant="ghost" onClick={()=>setMode(busy?'':'busy')}>{busy?'结束加载':'模拟加载'}</Button><Button variant="ghost" onClick={()=>setMode('error')}>模拟失败</Button></div></div>
}
