import React,{useState,useEffect,useRef,Fragment} from 'react'
import {format,addMonths,startOfMonth} from 'date-fns'
import {ChevronLeft,ChevronRight,GripVertical,LoaderCircle,PanelLeft} from 'lucide-react'
import {Calendar,CalendarDayButton} from './calendar'
import {Button} from './button'
import {Input} from './input'
import {Accordion,AccordionItem,AccordionTrigger,AccordionContent} from './accordion'
const items=['项目概览','团队成员','版本记录','权限设置']
const Act=({children,...props})=><Button type="button" size="sm" variant="outline" {...props}>{children}</Button>
const date=d=>format(d,'yyyy-MM-dd')
function Day(props){return <CalendarDayButton {...props} data-iso={date(props.day.date)}/>}
const marked=d=>d.getDate()===15?<i className="c2-mark" aria-label="版本发布"/>:null
export function ProjectCalendar({variant:v,dateCellRender=marked,onChange}){
 const [month,M]=useState(()=>startOfMonth(new Date())),[value,S]=useState(),[detail,D]=useState(false),year=v==='年视图'&&!detail,range=v==='范围选择',mini=v==='面板模式'
 function change(next){S(next);onChange?.(next)}
 return <div className={'c2-date '+(mini?'c2-mini':'')}><div className="c2-line"><Act aria-label="上一页" onClick={()=>M(addMonths(month,year?-12:-1))}><ChevronLeft/></Act><span>{format(month,year?'yyyy 年':mini?'yyyy.MM':'yyyy 年 M 月')}</span><Act aria-label="下一页" onClick={()=>M(addMonths(month,year?12:1))}><ChevronRight/></Act>{detail&&<Act onClick={()=>D(false)}>全年</Act>}{!mini&&!year&&<Act onClick={()=>{const now=new Date();M(startOfMonth(now));change(range?{from:now,to:now}:now)}}>今天</Act>}</div>
 {year?<div className="c2-year">{Array.from({length:12},(_,i)=><Act key={i} onClick={()=>{M(new Date(month.getFullYear(),i,1));D(true)}}>{i+1} 月</Act>)}</div>:<Calendar month={month} onMonthChange={M} hideNavigation classNames={{month_caption:'hidden'}} showOutsideDays={false} weekStartsOn={1} components={{DayButton:Day}} formatters={v==='自定义单元格'?{formatDay:d=><>{d.getDate()}{dateCellRender(d)}</>}:undefined} mode={range?'range':'single'} min={range?1:undefined} selected={value} onSelect={change}/>}
 {!year&&<div className="c2-line"><output>{!value?'请选择日期':range?date(value.from)+' 至 '+(value.to?date(value.to):'…'):date(value)}</output>{value&&<Act onClick={()=>change(undefined)}>清空</Act>}{v==='自定义单元格'&&<small>每月 15 日发布</small>}</div>}</div>
}
export function Showcase({variant:v,slides=items.slice(0,3),interval=3000}){
 const [n,N]=useState(0),[play,P]=useState(false),[style,T]=useState('dot'),[side,L]=useState('bottom'),count=slides.length
 useEffect(()=>{if(!play||count<2)return;const id=setInterval(()=>N(i=>(i+1)%count),interval);return()=>clearInterval(id)},[play,interval,count])
 const go=i=>{P(false);N((i+count)%count)}
 if(!count)return <p>暂无内容</p>
 return <div className="c2-show" role="region" aria-label="项目轮播" onFocusCapture={e=>{if(!e.target.closest('[data-play]'))P(false)}} onKeyDown={e=>{if(e.target.tagName==='SELECT')return;const k=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(e.key);if(k>=0){e.preventDefault();go(n+(k<2?-1:1))}}}>
 <div className="c2-stage">{slides.map((x,i)=>{const d=i-n,card=v==='卡片轮播',shift=card?((d+count+1)%count)-1:d;return <div key={x} className="c2-slide" aria-hidden={i!==n} style={{transform:v==='淡入轮播'?'none':card?`translateX(${shift*35}%) scale(${d?.66:.85})`:`translate${v==='垂直轮播'?'Y':'X'}(${d*100}%)`,opacity:v==='淡入轮播'&&d?0:card&&d?.6:1,zIndex:d?0:1}}>{x}</div>})}</div>
 <div className="c2-dots" data-side={side} data-kind={style}>{slides.map((x,i)=><button type="button" key={x} aria-label={'第 '+(i+1)+' 张'} aria-pressed={n===i} onClick={()=>go(i)}><i/></button>)}</div>
 <div className="c2-line"><Act aria-label="上一张" onClick={()=>go(n-1)}><ChevronLeft/></Act><output aria-live={play?'off':'polite'}>{n+1} / {count}</output><Act aria-label="下一张" onClick={()=>go(n+1)}><ChevronRight/></Act><Act data-play="" onClick={()=>P(!play)}>{play?'暂停':'播放'}</Act></div>
 {v==='指示器样式'&&<div className="c2-line"><select aria-label="指示器样式" value={style} onChange={e=>T(e.target.value)}><option value="dot">圆点</option><option value="line">线条</option><option value="slider">滑块</option></select><select aria-label="指示器位置" value={side} onChange={e=>L(e.target.value)}>{['top','bottom','left','right'].map((x,i)=><option key={x} value={x}>{['顶部','底部','左侧','右侧'][i]}</option>)}</select></div>}</div>
}
function Fold({variant:v}){const [left,L]=useState(true),[saved,S]=useState([]);return <>{v==='图标位置'&&<Act onClick={()=>L(!left)}>{left?'图标居右':'图标居左'}</Act>}<Accordion multiple={v!=='手风琴'} className={v==='图标位置'&&left?'c2-left':''}>{items.slice(0,3).map((x,i)=><AccordionItem key={x} value={x} disabled={v==='禁用项'&&i===1}><div className="c2-head"><AccordionTrigger>{x}</AccordionTrigger>{v==='额外操作'&&<Act aria-pressed={saved.includes(i)} onClick={()=>S(saved.includes(i)?saved.filter(j=>i!==j):[...saved,i])}>{saved.includes(i)?'取消关注':'关注'}</Act>}</div><AccordionContent>{['设计系统组件库','设计、研发、测试','最近一次发布：正式版'][i]}</AccordionContent></AccordionItem>)}</Accordion></>}
const root={name:'林青',text:'请确认本次发布范围。',children:[{name:'程远',text:'已核对组件清单。',children:[{name:'夏宁',text:'回归通过。'}]}]}
export function Thread({variant:v,node=root,align='left'}){
 const [like,L]=useState(false),[reply,R]=useState(false),[draft,D]=useState(''),[posts,P]=useState([]),trigger=useRef(null)
 function close(){R(false);D('');trigger.current?.focus()}
 return <article className="c2-post"><div className="c2-line"><span aria-hidden="true">{node.name[0]}</span><strong>{node.name}</strong><time>{node.time||'10:20'}</time></div><p>{node.text}</p>{v==='操作区评论'&&<><div className="c2-line" style={{justifyContent:align==='right'?'flex-end':'flex-start'}}><Act aria-pressed={like} onClick={()=>L(!like)}>{like?'已赞':'点赞'}</Act><button type="button" aria-expanded={reply} ref={trigger} onClick={()=>reply?close():R(true)}>回复</button></div>{reply&&<form className="c2-line" onSubmit={e=>{e.preventDefault();if(!draft.trim())return;P([...posts,{name:'我',text:draft.trim(),time:format(new Date(),'HH:mm')}]);close()}}><Input aria-label="回复内容" autoFocus value={draft} onChange={e=>D(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing)close()}}/><Act type="submit" disabled={!draft.trim()}>发送</Act><Act onClick={close}>取消</Act></form>}</>}{(v==='嵌套回复'?node.children||[]:posts).map((child,i)=><Thread key={i} variant="嵌套回复" node={child}/>)}</article>
}
function Description({variant:v}){return <dl className="c2-desc" data-mode={v}>{[['项目','组件库'],['负责人','林青'],['状态','已发布'],['权限','可编辑']].map(([k,x])=><div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>}
function ProjectList({variant:v}){const [busy,B]=useState(v==='loading'),[empty,E]=useState(false),[selected,S]=useState('');return <><div aria-busy={busy}>{busy?<div role="status" className="c2-line"><LoaderCircle className="animate-spin" size={16}/>加载中</div>:empty?<p>暂无数据</p>:<ul className={'c2-list c2-list-'+v}>{items.map(x=><li key={x}>{v==='hoverable'?<button type="button" aria-pressed={selected===x} onClick={()=>S(x)}>{x}</button>:x}</li>)}</ul>}</div>{v==='loading'&&<div className="c2-line"><Act onClick={()=>{B(!busy);E(false)}}>{busy?'完成加载':'重新加载'}</Act>{!busy&&<Act onClick={()=>E(!empty)}>{empty?'恢复':'清空'}</Act>}</div>}</>}
export const content={calendar:ProjectCalendar,carousel:Showcase,collapse:Fold,comment:Thread,descriptions:Description,list:ProjectList}
