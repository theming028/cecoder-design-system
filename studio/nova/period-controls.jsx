import React,{useState,useRef,useEffect} from 'react'
import {format,addDays,startOfWeek} from 'date-fns'
import {CalendarDays,Clock3,ChevronLeft,ChevronRight} from 'lucide-react'
import {Button} from './button'
import {Calendar} from './calendar'
import {Popover,PopoverTrigger,PopoverContent,PopoverTitle} from './popover'

const pad=n=>String(n).padStart(2,'0'), dateText=d=>format(d,'yyyy-MM-dd')
const dayRange=(a,b)=>({from:a,to:b})
const titles={date:'选择日期',range:'选择日期范围',month:'选择月份',quarter:'选择季度',year:'选择年份',week:'选择周',shortcuts:'快捷日期'}
function dateLabel(v,d){
 if(!d)return titles[v]
 if(d.from)return dateText(d.from)+' 至 '+dateText(d.to)
 if(v==='quarter')return `${d.getFullYear()} 年第 ${Math.floor(d.getMonth()/3)+1} 季度`
 return format(d,v==='year'?'yyyy年':v==='month'?'yyyy年M月':'yyyy-MM-dd')
}
export function PeriodPicker({variant:v='date',value,defaultValue=null,onChange,disabled=false}){
 const [local,L]=useState(defaultValue),saved=value===undefined?local:value,[open,O]=useState(false),[pending,P]=useState(null),[year,Y]=useState(new Date().getFullYear())
 const change=next=>{if(value===undefined)L(next);onChange?.(next);O(false);P(null)}
 const base=saved?.from||saved||new Date(),heading=titles[v],period=['month','year','quarter'].includes(v),start=v==='year'?Math.floor(year/12)*12:year
 const selectDay=d=>{if(v==='range'){if(!pending){P(d);return}change(d<pending?dayRange(d,pending):dayRange(pending,d))}else if(v==='week'){const from=startOfWeek(d,{weekStartsOn:1});change(dayRange(from,addDays(from,6)))}else change(d)}
 return <Popover open={open} onOpenChange={next=>{P(null);Y(base.getFullYear());O(next)}}><PopoverTrigger render={<Button type="button" disabled={disabled} variant="outline" className="p1-trigger"/>}><CalendarDays size={16}/>{dateLabel(v,saved)}</PopoverTrigger><PopoverContent align="start" className="p1-panel w-auto"><PopoverTitle>{heading}</PopoverTitle>
 {period?<><div className="p1-between"><Button type="button" variant="ghost" size="icon" aria-label="上一组" onClick={()=>Y(year-(v==='year'?12:1))}><ChevronLeft/></Button><span>{v==='year'?`${start} – ${start+11}`:`${year} 年`}</span><Button type="button" variant="ghost" size="icon" aria-label="下一组" onClick={()=>Y(year+(v==='year'?12:1))}><ChevronRight/></Button></div><div className="p1-periods">{Array.from({length:v==='quarter'?4:12},(_,i)=>{const d=new Date(v==='year'?start+i:year,v==='quarter'?3*i:v==='year'?0:i,1),text=v==='month'?`${i+1}月`:v==='year'?`${start+i}年`:`第${i+1}季度`;return <Button type="button" key={i} aria-pressed={!!saved&&dateLabel(v,d)===dateLabel(v,saved)} variant="ghost" onClick={()=>change(d)}>{text}</Button>})}</div></>:<>
 <Calendar defaultMonth={base} weekStartsOn={1} numberOfMonths={v==='range'?2:1} showOutsideDays={false} mode={v==='range'||v==='week'?'range':'single'} selected={pending?{from:pending,to:undefined}:saved||undefined} onSelect={(_,day)=>selectDay(day)} />
 {v==='range'&&<output>{pending?dateText(pending)+' · 请选择结束日期':'请选择起始日期'}</output>}{v==='shortcuts'&&<div className="p1-line">{['昨天','今天','明天'].map((s,i)=><Button type="button" key={s} variant="outline" onClick={()=>change(addDays(new Date(),i-1))}>{s}</Button>)}</div>}</>}
 </PopoverContent></Popover>
}
const clock=a=>a.map(pad).join(':')
function Column({name,values,selected,onPick}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,active=el.querySelector('[aria-pressed=true]');if(active)el.scrollTop=active.offsetTop-(el.clientHeight-active.offsetHeight)/2},[selected])
 return <div><span>{name}</span><div className="p1-column" role="group" aria-label={name} ref={ref}>{values.map((x,i)=><button type="button" tabIndex={selected===x?0:-1} aria-pressed={selected===x} key={x} onKeyDown={e=>{const j=({ArrowUp:i-1,ArrowDown:i+1,Home:0,End:values.length-1})[e.key];if(j===undefined)return;e.preventDefault();const k=Math.max(0,Math.min(values.length-1,j));onPick(values[k]);ref.current.children[k].focus()}} onClick={()=>onPick(x)}>{typeof x==='number'?pad(x):x}</button>)}</div></div>
}
export function ClockPicker({variant:v='panel',value,defaultValue,onChange,disabled=false,steps=[2,15,10]}){
 const range=v==='range',twelve=v==='12hours',confirm=range||v==='confirm',initial=range?[[8,0,0],[18,0,0]]:[[8,0,0]]
 const [local,L]=useState(defaultValue===undefined?(v==='clearable'?initial:null):defaultValue),saved=value===undefined?local:value,[draft,D]=useState(saved||initial),[open,O]=useState(false),[side,S]=useState(0)
 const a=draft[side],invalid=range&&clock(draft[0])>clock(draft[1]),commit=next=>{if(value===undefined)L(next);onChange?.(next)}
 function pick(i,x){const next=draft.map(t=>t.slice());next[side][i]=x;D(next);if(!confirm)commit(next)}
 const show=t=>twelve?(t[0]>=12?'下午 ':'上午 ')+clock([t[0]%12||12,...t.slice(1)]):clock(t)
 return <div className="p1-line"><Popover open={open} onOpenChange={next=>{if(next){D(saved||initial);S(0)}O(next)}}><PopoverTrigger render={<Button type="button" disabled={disabled} variant="outline" className="p1-trigger"/>}><Clock3 size={16}/>{saved?saved.map(show).join(' 至 '):range?'选择时间范围':'选择时间'}</PopoverTrigger><PopoverContent align="start" className="p1-panel w-auto"><PopoverTitle>{range?'选择时间范围':'选择时间'}</PopoverTitle>
 {range&&<div className="p1-line">{['开始','结束'].map((x,i)=><Button type="button" key={x} variant={i===side?'default':'outline'} onClick={()=>S(i)}>{x}</Button>)}</div>}
 <div className="p1-clock">{['时','分','秒'].map((name,i)=>{const unit=v==='step'?Math.max(1,Math.floor(steps[i]||1)):1,limit=i===0?twelve?12:24:60,values=Array.from({length:Math.ceil(limit/unit)},(_,j)=>j*unit+(twelve&&!i?1:0));return <Column key={i} name={name} values={values} selected={twelve&&!i?a[0]%12||12:a[i]} onPick={x=>pick(i,twelve&&!i?x%12+(a[0]>=12?12:0):x)}/>})}{twelve&&<Column name="时段" values={['上午','下午']} selected={a[0]>=12?'下午':'上午'} onPick={x=>pick(0,a[0]%12+(x==='下午'?12:0))}/>}</div>
 <output>{draft.map(show).join(' 至 ')}</output>{invalid&&<span role="alert">结束时间不能早于开始时间</span>}
 <div className="p1-line">{confirm&&<Button type="button" variant="outline" onClick={()=>O(false)}>取消</Button>}<Button type="button" disabled={invalid} onClick={()=>{if(confirm||!saved)commit(draft);O(false)}}>{confirm?'确认':'完成'}</Button></div></PopoverContent></Popover>{v==='clearable'&&saved&&<Button type="button" variant="ghost" disabled={disabled} onClick={()=>commit(null)}>清空</Button>}</div>
}
