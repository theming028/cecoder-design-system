import type {DropdownProps} from 'react-day-picker'
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './select'
export function CalendarSelect({options=[],value,onChange,disabled,'aria-label':label}:DropdownProps){
 const entries=options.map(o=>({...o,value:String(o.value)}))
 return <Select items={entries} disabled={disabled} value={String(value)} onValueChange={v=>{if(v!=null)onChange?.({target:{value:v}} as React.ChangeEvent<HTMLSelectElement>)}}>
 <SelectTrigger size="sm" className="gap-1 px-1" aria-label={label}><SelectValue/></SelectTrigger>
 <SelectContent alignItemWithTrigger={false}>{entries.map(o=><SelectItem key={o.value} disabled={o.disabled} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>
}
