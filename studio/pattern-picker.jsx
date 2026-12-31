import React from 'react';
import {patterns,layout} from './patterns.mjs';
import {Button} from './nova/button';
const widths=[390,612,692,1024];
export function patternInstruction({id,width}){return id?`采用 P5-A「${patterns[id].name}」作为布局参考。执行 node studio/pattern.mjs ${id} ${width} 仅读此模式；${width}px 是业务区参考宽度，按实际容器适配。示例不作为业务要求，不改变原有功能。${id==='process'?'按 P4-E 核对菜单并装配完整工作空间。':''}`:'按主任务从 node studio/pattern.mjs --list 选一个 P5-A 模式，只读所选规则；信息不足先询问。'}
function Block({row:[kind,title,...items],spec}){
 const cells=(arr,n,draw=x=>x)=><div className="pp-cells" style={{gridTemplateColumns:`repeat(${n},minmax(0,1fr))`}}>{arr.map((x,i)=><div key={x}>{draw(x,i)}</div>)}</div>;
 const lines=<div className="pp-lines"><i/><i/><i/></div>;
 const table=arr=><div className="pp-table">{cells(arr,arr.length)}{[1,2,3].map(n=><div key={n}>{cells(arr,arr.length,()=> <i/>)}</div>)}</div>;
 const fields=kind==='fields'||kind==='form';
 return <div className={'pp-'+kind}>
 {kind==='bar'&&<><strong>{title}</strong>{items[0]&&<b>{items[0]}</b>}</>}
 {kind==='filters'&&<><span>{title}</span>{items.map(x=><span key={x}>{x}</span>)}</>}
 {kind==='tabs'&&[title,...items].map(x=><span key={x}>{x}</span>)}
 {kind==='table'&&table([title,...items])}
 {kind==='pager'&&<span>‹　1　2　3　›</span>}
 {kind==='stats'&&cells([title,...items],spec.stats,(x,i)=><>{x}<strong>{[128,24,9,3][i]}</strong></>)}
 {kind==='bars'&&<><strong>{title}</strong>{items.map((x,i)=><div key={x}>{x}<i style={{width:i?'34%':'66%'}}/></div>)}</>}
 {kind==='split'&&<>{spec.split?<div className="pp-tree">{title}{lines}</div>:<b>{title} ›</b>}<div><strong>{items[0]}</strong>{table(items.slice(1))}</div></>}
 {fields&&<><strong>{title}</strong>{cells(items,spec.fields,x=><>{x}<i/></>)}</>}
 {kind==='text'&&<><strong>{title}</strong>{lines}</>}
 {kind==='actions'&&<><span>{title}</span><b>{items[0]}</b></>}
 {kind==='settings'&&<><strong>{title}</strong>{items.map(x=><div key={x}>{x}<i/></div>)}</>}
 {kind==='steps'&&(spec.width<600?<span>2 / 3　{items[0]}</span>:cells([title,...items],3,(x,i)=><span>{i+1}　{x}</span>))}
 {kind==='compare'&&(spec.split?cells([title,...items],2,x=><><strong>{x}</strong>{lines}</>):<><div className="pp-tabs"><span>{title}</span><span>{items[0]}</span></div>{lines}</>)}
 </div>
}
export function PatternPicker({value,onChange}){
 const {id,width}=value,pat=patterns[id],spec=layout(width);
 return <section className="pattern-picker panel my-5" aria-label="页面布局模式"><div className="pp-head"><strong>页面布局模式</strong><span className="dim">按主任务选择 · 仅作为布局参考</span></div>
 <div className="pp-choices">{[['',{name:'自动判断'}],...Object.entries(patterns)].map(([key,p])=><Button key={key} data-pattern={key} aria-pressed={id===key} variant={key===id?'default':'outline'} onClick={()=>onChange({...value,id:key})}>{p.name}</Button>)}</div>
 {pat&&<div className="pp-wrap"><div><div className="pp-head"><b>结构示意</b>{widths.map(w=><Button size="sm" key={w} data-width={w} aria-pressed={w===width} variant={w===width?'secondary':'ghost'} onClick={()=>onChange({...value,width:w})}>{w}</Button>)}</div><div className="pp-canvas" style={{maxWidth:width,padding:spec.padding,gap:spec.gap}}>{pat.blocks.map((row,i)=><Block row={row} spec={spec} key={i}/>)}</div></div>
 <div className="pp-info"><strong>{pat.name}</strong><p>{pat.when}</p><b>布局 · {width}px 业务区</b><p>内边距 {spec.padding}px · 区块间距 {spec.gap}px</p><p>{pat.narrow}</p><b>避免</b><p>{pat.avoid}</p><b>组件参考</b><p>{pat.ui.split(' ').join(' · ')}</p><b>验收</b><p>{pat.check}</p></div></div>}
 </section>
}
