import React,{useState,useEffect,useRef,useId} from 'react'
import {Button} from './button'
import {Checkbox} from './checkbox'
import {Input} from './input'
import {Tag} from './tag'
import {Popover,PopoverTrigger,PopoverContent,PopoverTitle} from './popover'
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem} from './dropdown-menu'
// Component layout is included through theme.css.
const toggle=(a,x)=>a.includes(x)?a.filter(v=>v!==x):[...a,x]
const act=(text,fn,props={})=><Button type="button" variant="outline" onClick={fn} {...props}>{text}</Button>
const groupData={产品:['需求','设计'],技术:['前端','测试']}
const delay=(ms,signal)=>new Promise((resolve,reject)=>{const timer=setTimeout(resolve,ms);signal.addEventListener('abort',()=>{clearTimeout(timer);reject(new Error('取消'))},{once:true})})
async function localSearch(q,{signal,retry}){await delay(q==='设计'?700:180,signal);if(q==='失败'&&!retry)throw Error();return ['设计部','产品部','研发部','测试部'].filter(x=>q==='失败'||x.includes(q))}
export function RemoteSelect({load=localSearch,onChange,disabled=false}){
 const [q,Q]=useState(''),[open,O]=useState(false),[rows,R]=useState([]),[index,I]=useState(-1),[msg,M]=useState(''),[retry,T]=useState(0),id=useId(),seq=useRef(0)
 useEffect(()=>{const key=++seq.current;R([]);I(-1);M('');if(!q.trim()||!open||disabled)return;const c=new AbortController();M('加载中');const timer=setTimeout(async()=>{try{const data=await load(q.trim(),{signal:c.signal,retry});if(key!==seq.current||c.signal.aborted)return;R(data);M(data.length?'':'无匹配项')}catch{if(key===seq.current&&!c.signal.aborted)M('加载失败')}},150);return()=>{clearTimeout(timer);c.abort()}},[q,open,retry,load,disabled])
 const pick=x=>{Q(x);O(false);onChange?.(x)}
 return <div className="p0" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))O(false)}}><Input disabled={disabled} aria-label="远程搜索部门" role="combobox" aria-autocomplete="list" aria-controls={id} aria-expanded={open} aria-activedescendant={index>=0?id+'-'+index:undefined} value={q} placeholder="搜索部门" onChange={e=>{Q(e.target.value);T(0);O(true);onChange?.(null)}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape')O(false);if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();O(true);if(rows.length)I(index<0?(e.key==='ArrowDown'?0:rows.length-1):(index+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length)}if(e.key==='Enter'&&index>=0&&rows[index]){e.preventDefault();pick(rows[index])}}}/><div role="listbox" id={id} aria-label="搜索结果" hidden={!open||!rows.length}>{rows.map((x,i)=><div key={x} id={id+'-'+i} role="option" aria-selected={index===i} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(x)}>{x}</div>)}</div><output>{msg}</output>{msg==='加载失败'&&act('重试',e=>{e.currentTarget.parentElement.querySelector('input').focus();T(retry+1)})}{load===localSearch&&<small>本地模拟 · 输入“失败”可体验重试</small>}</div>
}
export function WindowList({items,render,height=36,viewport=216,tree=false}){
 const [scroll,S]=useState(0),first=Math.max(0,Math.min(Math.floor(scroll/height)-2,Math.max(0,items.length-Math.ceil(viewport/height)-2))),last=Math.min(items.length,first+Math.ceil(viewport/height)+4)
 return <div className="p0-window" role={tree?'tree':'table'} aria-label={tree?'虚拟目录':'虚拟任务'} aria-rowcount={tree?undefined:items.length} tabIndex={0} style={{height:viewport}} onScroll={e=>S(e.currentTarget.scrollTop)} onKeyDown={e=>{if(!tree||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const root=e.currentTarget,i=Number(e.target.closest('[data-index]')?.dataset.index??-1),j=Math.max(0,Math.min(items.length-1,e.key==='Home'?0:e.key==='End'?items.length-1:i+(e.key==='ArrowDown'?1:-1)));root.scrollTop=j*height;S(root.scrollTop);requestAnimationFrame(()=>root.querySelector(`[data-index="${j}"]`)?.focus())}}><div role="presentation" style={{height:height*items.length,position:'relative'}}>{items.slice(first,last).map((x,k)=>{const i=first+k;return <div key={i} className="p0-row" role={tree?'treeitem':'row'} tabIndex={tree?-1:undefined} data-index={i} aria-level={tree?x.level:undefined} aria-expanded={tree?x.expanded:undefined} aria-rowindex={tree?undefined:i+1} style={{position:'absolute',top:i*height,height,width:'100%'}}>{render(x,i)}</div>})}</div></div>
}
const many=Array.from({length:10000},(_,i)=>'任务 '+(i+1))
import {BranchIcon,LeafIcon} from './tree-marks'
export function VirtualTree(){const [open,O]=useState(true),[selected,S]=useState('');return <div className="p0" onKeyDown={e=>{if(e.target.dataset.index==='0'&&['ArrowRight','ArrowLeft'].includes(e.key))O(e.key==='ArrowRight');if(e.key==='Enter'&&e.target.dataset.index)e.target.querySelector('button')?.click()}}><WindowList tree items={[{name:'项目目录',level:1,expanded:open},...(open?many.map(name=>({name,level:2})):[])]} render={(x,i)=><button type="button" tabIndex={-1} aria-pressed={i?selected===x.name:undefined} onClick={()=>i?S(x.name):O(!open)} className="ce-tree-virtual" style={{paddingLeft:i?36:8}}>{i?<LeafIcon/>:<BranchIcon/>}{x.name}</button>}/><output>{selected}</output></div>}
export function CheckGroups({groups=groupData,strict=false,popup=false,cascade=false,linked=true,value,defaultValue=[],onChange}){
 const [local,L]=useState(defaultValue),ids=value??local,[active,A]=useState(Object.keys(groups)[0]),[open,O]=useState(false)
 function change(next){if(value===undefined)L(next);onChange?.(next)}
 const [closed,fold]=useState([])
 const leaf=x=><label key={x}><Checkbox aria-label={x} checked={ids.includes(x)} onCheckedChange={()=>change(toggle(ids,x))}/>{x}</label>
 const panel=<div className="p0"><div className={cascade?'p0-split':''}>{!Object.keys(groups).length&&'暂无选项'}<div>{Object.entries(groups).map(([g,list])=>{const count=list.filter(x=>ids.includes(x)).length,all=strict?ids.includes(g):!!list.length&&count===list.length;return <div key={g} className={cascade?'':'ce-directory'} data-lines={!cascade}><div className="line">{!cascade&&<button type="button" className="ce-branch-toggle" aria-label={'展开或收起'+g} aria-expanded={!closed.includes(g)} onClick={()=>fold(toggle(closed,g))}><BranchIcon/></button>}{linked&&<Checkbox aria-label={g} disabled={!list.length} checked={all} indeterminate={!strict&&count>0&&!all} onCheckedChange={()=>change(strict?toggle(ids,g):all?ids.filter(x=>!list.includes(x)):[...new Set([...ids,...list])])}/>}{cascade?act(g,()=>A(g),{'aria-pressed':g===active}):<span>{g}</span>}</div>{!cascade&&!closed.includes(g)&&<div className="ce-children">{list.map(leaf)}</div>}</div>})}</div>{cascade&&<div>{groups[active]?.map(leaf)}</div>}</div></div>
 const tags=<div className="line">{ids.map(x=><Tag key={x} tone="info" onRemove={()=>change(toggle(ids,x))}>{x}</Tag>)}</div>
 return <div className="p0">{cascade||popup?<Popover open={open} onOpenChange={O}><PopoverTrigger render={<Button variant="outline"/>}>选择小组</PopoverTrigger><PopoverContent><PopoverTitle>项目分组</PopoverTitle>{panel}</PopoverContent></Popover>:panel}{tags}</div>
}
export function MoveTree({options=groupData,allowDrop=()=>true,onChange,lines=false}){
 const [data,D]=useState(options),[current,C]=useState(''),drag=useRef(null),[msg,M]=useState('')
 function move(from,to,x){if(!data[from]?.includes(x)||!data[to]||from===to||data[to].includes(x)||!allowDrop({from,to,item:x})){M('无法移到此处');return}const next={...data,[from]:data[from].filter(v=>v!==x),[to]:[...data[to],x]};D(next);onChange?.(next);M(`${x} 已移至 ${to}`)}
 return <div className="p0 ce-directory" data-lines={lines}>{Object.entries(data).map(([g,items])=><details open key={g}><summary onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const src=drag.current;if(src)move(src.g,g,src.x)}}><BranchIcon/>{g}</summary><div className="ce-children">{items.map(x=><div key={x} className="line"><button type="button" aria-pressed={current===x} draggable={!lines} onDragStart={e=>{drag.current={g,x};e.dataTransfer.setData('text/plain',x)}} onDragEnd={()=>drag.current=null} onClick={()=>C(x)}><LeafIcon/>{x}</button>{!lines&&<DropdownMenu><DropdownMenuTrigger aria-label={'移动'+x}>移动</DropdownMenuTrigger><DropdownMenuContent>{Object.keys(data).filter(t=>t!==g).map(t=><DropdownMenuItem key={t} onClick={()=>move(g,t,x)}>{t}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}</div>)}</div></details>)}<output>{msg}</output></div>
}
export function SortedTransfer({items=['设计组','研发组','产品组'],simple=false,value,defaultValue=[],onChange}){
 const [list,L]=useState(defaultValue),ids=value??list,drag=useRef(null)
 function update(next){if(value===undefined)L(next);onChange?.(next)}
 function move(i,j){if(i==null||i===j||j<0||j>=ids.length)return;const a=[...ids];a.splice(j,0,...a.splice(i,1));update(a)}
 return <div className="p0 p0-split">{[items.filter(x=>!ids.includes(x)),ids].map((bucket,k)=><section key={k}><b>{k?'已选':'待选'}</b>{!bucket.length&&<p>暂无选项</p>}{bucket.map((x,i)=><div key={x} draggable={!!k&&!simple} onDragStart={e=>{drag.current=i;e.dataTransfer.setData('text/plain',x)}} onDragOver={e=>e.preventDefault()} onDragEnd={()=>drag.current=null} onDrop={e=>{e.preventDefault();if(k&&!simple)move(drag.current,i)}}>{act(x,()=>update(toggle(ids,x)),{'aria-label':(k?'移回':'移入')+x})}{k&&!simple?<>{act('↑',()=>move(i,i-1),{disabled:!i,'aria-label':'上移'+x})}{act('↓',()=>move(i,i+1),{disabled:i===ids.length-1,'aria-label':'下移'+x})}</>:null}</div>)}</section>)}</div>
}
function Thumb({file}){const [url,U]=useState('');useEffect(()=>{const s=URL.createObjectURL(file);U(s);return()=>URL.revokeObjectURL(s)},[file]);return url&&<img width="56" height="56" style={{objectFit:'cover'}} src={url} alt={file.name}/>}
const mockRequest=async(files,{signal,retry})=>{await delay(500,signal);if(!retry)throw Error()}
export function FilePreview({card=false,custom=false,request=mockRequest,maxBytes=10485760,onChange}){
 const [files,F]=useState([]),[msg,M]=useState(''),[busy,B]=useState(false),ref=useRef(null),attempt=useRef(0)
 useEffect(()=>()=>ref.current?.abort(),[])
 function update(next){F(next);onChange?.(next);M('');attempt.current=0}
 async function send(){if(ref.current||!files.length)return;const c=new AbortController();ref.current=c;B(true);M('上传中');try{await request(files,{signal:c.signal,retry:attempt.current++});if(!c.signal.aborted)M('上传完成')}catch{if(!c.signal.aborted)M('上传失败，请重试')}finally{if(ref.current===c){ref.current=null;B(false)}}}
 return <div className="p0"><label>{custom?'选择文件':'选择图片'}<Input type="file" disabled={busy} multiple accept={custom?undefined:'image/png,image/jpeg,image/webp'} onChange={e=>{const next=[...e.target.files];e.target.value='';if(!next.length)return;if(next.some(f=>f.size>maxBytes||(!custom&&!['image/png','image/jpeg','image/webp'].includes(f.type))))return M('文件类型或大小不符合要求');update(next)}}/></label><div className={card?'p0-cards':''}>{files.map((f,i)=><div key={i} className={card?'':'line'}>{!custom&&<Thumb file={f}/>}<span>{f.name}</span>{act('移除',()=>update(files.filter((_,j)=>j!==i)),{disabled:busy})}</div>)}</div>{custom&&<>{busy?act('取消上传',()=>{ref.current?.abort();ref.current=null;B(false);M('已取消')}):act(msg.includes('失败')?'重试':'上传',send,{disabled:!files.length||msg==='上传完成'})}{request===mockRequest&&<small>本地模拟 · 首次失败可重试，不发送文件</small>}</>}<output>{msg}</output></div>
}
const data=Array.from({length:30},(_,i)=>({id:i,name:`任务 ${i+1}`,hours:(i*7)%30+1,status:i%2?'进行中':'已完成',children:[{name:`子任务 ${i+1}`,hours:1,status:'待处理'}]}))
export function AdvancedTable({variant:v,rows=v==='virtualized'?many:data,onSelectionChange}){
 const [sort,S]=useState(0),[filter,F]=useState(''),[selected,C]=useState([]),[expanded,E]=useState([]),[single,R]=useState(false),group=useId()
 function choose(ids){C(ids);onSelectionChange?.(ids)}
 if(v==='virtualized')return rows.length ? <WindowList key={rows.length} items={rows} render={(x,i)=><><span role="cell">{typeof x==='string'?x:x.name}</span><span role="cell">{rows===many?(i%2?'进行中':'已完成'):x.status}</span></>}/> : <div role="status">暂无任务</div>
 const visible=rows.filter(x=>!filter||x.status===filter);if(sort)visible.sort((a,b)=>(a.hours-b.hours)*sort)
 const selection=v==='row-selection',tree=v==='tree',fixed=v==='fixed'
 return <div className="p0">{selection&&act(single?'改为多选':'改为单选',()=>{R(!single);choose([])})}<div className={'p0-grid '+v} tabIndex={0} role="region" aria-label="任务列表"><table><thead><tr>{selection&&<th>{single?'选择':<Checkbox aria-label="全选任务" disabled={!visible.length} checked={!!visible.length&&selected.length===visible.length} indeterminate={!!selected.length&&selected.length<visible.length} onCheckedChange={()=>choose(selected.length===visible.length?[]:visible.map(x=>x.id))}/>}</th>}<th>任务</th><th aria-sort={sort===1?'ascending':sort===-1?'descending':undefined}>{v==='sortable'?<button type="button" onClick={()=>S(sort===1?-1:1)}>工时 {sort===1?'↑':sort===-1?'↓':'↕'}</button>:'工时'}</th>{fixed&&<><th>负责人</th><th>所属项目</th><th>迭代</th></>}<th>{v==='filterable'?<DropdownMenu><DropdownMenuTrigger>{filter||'状态'}</DropdownMenuTrigger><DropdownMenuContent>{['','已完成','进行中'].map(x=><DropdownMenuItem key={x} onClick={()=>F(x)}>{x||'全部'}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>:'状态'}</th></tr></thead><tbody>{visible.map(x=>{const open=expanded.includes(x.id);return <React.Fragment key={x.id}><tr>{selection&&<td>{single?<input type="radio" name={group} aria-label={x.name} checked={selected.includes(x.id)} onChange={()=>choose([x.id])}/>:<Checkbox aria-label={x.name} checked={selected.includes(x.id)} onCheckedChange={()=>choose(toggle(selected,x.id))}/>}</td>}<td>{v==='expanded'||tree&&x.children?.length?<button type="button" aria-expanded={open} onClick={()=>E(toggle(expanded,x.id))}>{open?'−':'＋'} {x.name}</button>:x.name}</td><td>{x.hours}</td>{fixed&&<><td>设计组</td><td>工作空间</td><td>第 3 期</td></>}<td>{x.status}</td></tr>{open&&(tree?x.children.map(c=><tr key={c.name}><td style={{paddingLeft:32}}>{c.name}</td><td>{c.hours}</td><td>{c.status}</td></tr>):<tr><td colSpan={3}>任务详情 · {x.name} · 预计 {x.hours} 小时</td></tr>)}</React.Fragment>})}{!visible.length&&<tr><td colSpan={fixed?6:selection?4:3}>暂无任务</td></tr>}</tbody></table></div>{selection&&<output>已选 {selected.length} 项</output>}</div>
}
export function AdvancedVariant({slug:s,variant:v}){
 const supported={table:'default stripe borderless sortable filterable fixed expanded tree row-selection virtualized',transfer:'sortable simple',tree:'checkable line draggable virtualized','tree-select':'strict checkable',upload:'picture-card picture-list custom-request',cascader:'multiple checkable',select:'remote'}
 if(!supported[s]?.split(' ').includes(v))return null
 let el
 if(s==='table')el=<AdvancedTable variant={v}/>
 if(s==='select'&&v==='remote')el=<RemoteSelect/>
 if(s==='tree')el=v==='checkable'?<CheckGroups/>:v==='virtualized'?<VirtualTree/>:<MoveTree lines={v==='line'}/>
 if(s==='tree-select')el=<CheckGroups popup strict={v==='strict'}/>
 if(s==='transfer')el=<SortedTransfer simple={v==='simple'}/>
 if(s==='cascader')el=<CheckGroups cascade linked={v==='checkable'}/>
 if(s==='upload')el=<FilePreview card={v==='picture-card'} custom={v==='custom-request'}/>
 return el?<div className="p0" data-migration={v}>{el}</div>:null
}
