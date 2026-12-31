"use client"

import * as React from "react"

import { Calendar } from "../nova/calendar"

import {addDays,format,startOfMonth} from 'date-fns'
import type {DateRange} from 'react-day-picker'
import {Select,SelectContent,SelectTrigger,SelectValue,SelectItem} from '../nova/select'
const modes=['年月选择','基础单选','双月范围','多选','快捷日期','日期与时间','预约禁用','显示周数','大号日期']
const times=Array.from({length:48},(_,i)=>`${String(Math.floor(i/2)).padStart(2,'0')}:${i%2?'30':'00'}`)
const fmt=(d?:Date)=>d?format(d,'yyyy年M月d日'):'请选择日期'
export function CalendarDemo(){
 const [mode,setMode]=React.useState(0),[today]=React.useState(()=>new Date()),[date,setDate]=React.useState<Date|undefined>(today),[month,setMonth]=React.useState(today),[time,setTime]=React.useState('10:30')
 const [multi,setMulti]=React.useState<Date[]|undefined>([today,addDays(today,2)])
 const [range,setRange]=React.useState<DateRange|undefined>({from:addDays(startOfMonth(today),9),to:addDays(startOfMonth(today),15)})
 const booked=[3,4,5,12,13].map(n=>addDays(today,n))
 const common={className:'rounded-lg border',month,onMonthChange:setMonth}
 return <div className="ce-calendar-demo">
 <div className="ce-mode" role="group" aria-label="日历形态">{modes.map((m,i)=><button type="button" key={m} aria-pressed={i===mode} onClick={()=>{setMode(i);setMonth(i===2?range?.from||today:i===6?today:date||today);if(i===6)setDate(today)}}>{m}</button>)}</div>
 {mode===2?<Calendar {...common} mode="range" numberOfMonths={2} selected={range} onSelect={setRange} showOutsideDays={false}/>:mode===3?<Calendar {...common} mode="multiple" selected={multi} onSelect={setMulti}/>:<Calendar {...common} mode="single" selected={date} onSelect={setDate} captionLayout={mode===0?'dropdown':'label'} showWeekNumber={mode===7} disabled={mode===6?booked:undefined} modifiersClassNames={{disabled:'ce-booked'}} className={common.className+(mode===8?' ce-large-days':'')}/>}
 {mode===4&&<div className="ce-mode">{[0,1,3,7,14].map((n,i)=><button key={n} onClick={()=>{const d=addDays(new Date(),n);setDate(d);setMonth(d)}}>{['今天','明天','三天后','一周后','两周后'][i]}</button>)}</div>}
 {mode===5&&<Select value={time} onValueChange={v=>v&&setTime(v)}><SelectTrigger aria-label="选择时间"><SelectValue/></SelectTrigger><SelectContent>{times.map(t=><SelectItem value={t} key={t}>{t}</SelectItem>)}</SelectContent></Select>}
 <output aria-live="polite">{mode===2?`${fmt(range?.from)} 至 ${range?.to?fmt(range.to):'请选择结束日期'}`:mode===3?`已选 ${multi?.length||0} 天`:fmt(date)+(mode===5?' '+time:mode===6?' · 划线日期已约满':'')}</output>
 </div>
}

