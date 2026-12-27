import React,{useState,useRef,useEffect} from 'react'
import {Select,SelectTrigger,SelectValue,SelectContent,SelectGroup,SelectLabel,SelectItem} from './nova/select'
import {Input} from './nova/input'
import {Button} from './nova/button'
import {X} from 'lucide-react'

function useReset(ref,reset){
 useEffect(()=>{const form=ref.current?.closest('form');if(!form)return
  const restore=e=>queueMicrotask(()=>{if(!e.defaultPrevented)reset()})
  form.addEventListener('reset',restore);return ()=>form.removeEventListener('reset',restore)
 },[ref,reset])
}
export function ClearField({x,attrs,onChange}){
 const ref=useRef(null),{defaultValue='',...props}=x.props,[value,set]=useState(defaultValue)
 const change=v=>{set(v);onChange?.(v)}
 useReset(ref,()=>change(defaultValue))
 return <span className="ce-clear-field"><Input {...attrs} {...props} type={x.type} ref={ref} value={value} onChange={e=>change(e.currentTarget.value)}/><Button type="button" aria-label={'清空'+x.label} variant="ghost" hidden={!value} disabled={props.disabled||props.readOnly} onClick={()=>{change('');ref.current?.focus()}}><X aria-hidden/></Button></span>
}
export function ChoiceField({x,attrs}){
 const ref=useRef(null),[ids,set]=useState(x.selected),{name,disabled,required,multiple=false}=x.props
 const [dialog,setDialog]=useState(null)
 React.useLayoutEffect(()=>{setDialog(ref.current?.closest('dialog')||null)},[])
 useReset(ref,()=>set(x.selected))
 const invalid=required&&!disabled&&(!ids.length||(!multiple&&ids[0]===0&&!x.options[0][1]&&x.groups[0].label===null))
 const values=ids.map(i=>'v'+i),option=i=><SelectItem key={i} disabled={x.options[i][2]} value={'v'+i}>{x.options[i][0]}</SelectItem>
 return <span className="ce-choice-field" ref={ref}>
 {ids.map(i=>!x.options[i][2]&&<input key={i} type="hidden" disabled={disabled} name={name} value={x.options[i][1]}/>)}
 {required&&<input className="ce-choice-validity" tabIndex={-1} aria-label={x.label} disabled={disabled} required value={invalid?'':'valid'} onChange={()=>{}} onInvalid={e=>{e.preventDefault();ref.current?.querySelector('button')?.focus()}}/>}
 <Select multiple={multiple} disabled={disabled} value={multiple?values:values[0]??null} onValueChange={v=>set([].concat(v??[]).map(k=>Number(k.slice(1))).sort((a,b)=>a-b))}>
 <SelectTrigger {...attrs} type="button" aria-label={x.label} aria-required={required} aria-invalid={!!invalid} aria-description={multiple?'可多选':x.variant==='group'?'分组单选':undefined}><SelectValue>{ids.map(i=>x.options[i][0]).join('、')||'请选择'}</SelectValue></SelectTrigger>
 <SelectContent portalContainer={dialog||undefined} alignItemWithTrigger={false}>{x.groups.map((g,i)=>g.label===null?g.indices.map(option):<SelectGroup key={'g'+i}><SelectLabel>{g.label}</SelectLabel>{g.indices.map(option)}</SelectGroup>)}</SelectContent>
 </Select></span>
}
