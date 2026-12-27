import React,{useState,useRef} from 'react'
import {Button} from './button'
import {AdvancedVariant} from './advanced-business'
import {Tag} from './tag'
import {Input} from './input'
import {Checkbox} from './checkbox'
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './select'
import {Popover,PopoverContent,PopoverTrigger,PopoverTitle} from './popover'

// 值均为稳定的叶节点 ID 数组。受控时由调用方提交值；非受控只读取一次 defaultValue。
function useList({value,defaultValue=[],onChange,disabled}){
 const [local,set]=useState(defaultValue)
 return [value===undefined?local:value,next=>{if(disabled)return;if(value===undefined)set(next);onChange?.(next)}]
}
const toggle=(list,id)=>list.includes(id)?list.filter(x=>x!==id):[...list,id]
const groups={产品:['需求','设计'],技术:['前端','测试']}
export function Cascade({options=groups,withPath=false,...props}){
 const [path,commit]=useList(props),[parent,child]=path,items=options[parent]||[]
 return <div className="line">{[Object.keys(options),items].map((list,i)=><Select key={i?parent||'-':'root'} disabled={props.disabled||!list.length} value={list.includes(path[i])?path[i]:null} onValueChange={x=>commit(i?[parent,x]:[x])}><SelectTrigger aria-label={i?'小组':'部门'}><SelectValue placeholder={i?'小组':'部门'}/></SelectTrigger><SelectContent>{list.map(x=><SelectItem value={x} key={x}>{x}</SelectItem>)}</SelectContent></Select>)}{withPath&&items.includes(child)&&<Input readOnly aria-label="完整路径" value={path.join(' / ')}/>}</div>
}
import {BranchIcon,LeafIcon} from './tree-marks'
export function Directory({options=groups,popup=false,multiple=false,search=false,clearable=false,showIcon=true,showLine=true,...props}){
 const [ids,commit]=useList(props),[open,setOpen]=useState(false),[q,Q]=useState('')
 const branches=Object.entries(options).map(([g,a])=>[g,a.filter(x=>x.includes(q.trim())||g.includes(q.trim()))]).filter(([,a])=>a.length)
 const body=<div className="ce-directory" data-lines={showLine} style={{maxHeight:260,overflow:'auto',overflowWrap:'anywhere'}}>{search&&<Input aria-label="搜索目录" disabled={props.disabled} value={q} onChange={e=>Q(e.target.value)}/>}{!branches.length&&<p role="status">无匹配项</p>}{branches.map(([g,children])=><details key={g} open><summary><BranchIcon folder={showIcon}/>{g}</summary><div className="ce-children">{children.map(x=><div key={x}><Button type="button" variant="ghost" disabled={props.disabled} aria-pressed={ids.includes(x)} onClick={()=>{commit(multiple?toggle(ids,x):[x]);if(!multiple)setOpen(false)}}>{showIcon&&<LeafIcon/>}{x}</Button></div>)}</div></details>)}</div>
 if(!popup)return body
 return <div className="line"><Popover open={open} onOpenChange={next=>{Q('');setOpen(next)}}><PopoverTrigger render={<Button type="button" disabled={props.disabled} variant="outline"/>}>{multiple&&ids.length?ids.map((x,i)=><React.Fragment key={x}>{i?'、':''}<Tag tone="info">{x}</Tag></React.Fragment>):ids.join('、')||'选择小组'}</PopoverTrigger><PopoverContent><PopoverTitle>项目目录</PopoverTitle>{body}</PopoverContent></Popover>{clearable&&ids.length>0&&<Button type="button" variant="ghost" disabled={props.disabled} onClick={()=>commit([])}>清空</Button>}</div>
}
export function Transfer({items=['设计组','研发组','产品组'],search=false,oneWay=false,...props}){
 const [ids,commit]=useList(props),[checked,C]=useState([]),[q,Q]=useState(['',''])
 const bucket=right=>items.filter(x=>ids.includes(x)===right&&x.includes(q[Number(right)].trim()))
 function move(right){const moving=bucket(!right).filter(x=>checked.includes(x));commit(right?[...ids,...moving]:ids.filter(x=>!moving.includes(x)));C([])}
 return <div><div className="p0 p0-split">{[false,true].map(right=><fieldset key={String(right)} style={{maxHeight:240,overflow:'auto',minWidth:0}}><legend>{right?'已选':'待选'}</legend>{search&&<Input aria-label={right?'搜索已选':'搜索待选'} value={q[Number(right)]} disabled={props.disabled} onChange={e=>{Q(right?[q[0],e.target.value]:[e.target.value,q[1]]);C(checked.filter(x=>ids.includes(x)!==right))}}/>}{bucket(right).map(x=><label key={x} style={{display:'flex',gap:8,minHeight:32,alignItems:'center',overflowWrap:'anywhere'}}>{right&&oneWay?<Button type="button" disabled={props.disabled} aria-label={'移除'+x} variant="ghost" onClick={()=>commit(ids.filter(i=>i!==x))}>移除</Button>:<Checkbox aria-label={x} checked={checked.includes(x)} disabled={props.disabled} onCheckedChange={()=>C(toggle(checked,x))}/>} {x}</label>)}{!bucket(right).length&&<span>暂无选项</span>}{!(right&&oneWay)&&<Button type="button" variant="outline" disabled={props.disabled||!bucket(right).some(x=>checked.includes(x))} onClick={()=>move(!right)}>{right?'移回':'移入'}</Button>}</fieldset>)}</div></div>
}
export function LocalFiles({multiple=false,drag=false,maxBytes=10485760,request,...props}){
 const [files,commit]=useList(props),[message,M]=useState(''),[busy,B]=useState(false),lock=useRef(false)
 function pick(list){if(lock.current||props.disabled||!list.length)return;const next=Array.from(list);if(!multiple&&next.length>1)return M('仅允许单个文件');if(next.some(f=>f.size>maxBytes))return M('文件超过大小限制');commit(next);M('已在本地选择，尚未上传')}
 async function send(){if(lock.current||!files.length||props.disabled)return;lock.current=true;B(true);M('上传中');try{await request(files);M('上传完成')}catch{M('上传失败，请重试')}finally{lock.current=false;B(false)}}
 return <div style={{minWidth:0,overflowWrap:'anywhere'}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag)pick(e.dataTransfer.files)}}><label>{drag?'拖放或选择文件':'选择文件'}<Input type="file" multiple={multiple} disabled={props.disabled||busy} onChange={e=>{pick(e.target.files);e.target.value=''}}/></label>{files.map((f,i)=><div key={i}>{f.name}<Button type="button" variant="ghost" disabled={props.disabled||busy} onClick={()=>{commit(files.filter((_,j)=>i!==j));M('')}}>移除</Button></div>)}{request&&<Button type="button" disabled={!files.length||busy||props.disabled} onClick={send}>上传</Button>}<output>{message}</output></div>
}
export function BusinessVariant({slug,variant:v}){
 const controls={cascader:{default:<Cascade/>, 'with-path':<Cascade withPath/>},tree:{default:<Directory/>},'tree-select':{single:<Directory popup/>,multiple:<Directory popup multiple/>,search:<Directory popup search/>,clearable:<Directory popup clearable/>},transfer:{default:<Transfer/>,search:<Transfer search/>, 'one-way':<Transfer oneWay/>},upload:{default:<LocalFiles/>,multiple:<LocalFiles multiple/>,drag:<LocalFiles drag/>}}
 const control=controls[slug]?.[v];return control?<div data-migration={v}>{control}</div>:<AdvancedVariant slug={slug} variant={v}/>
}
