import * as React from 'react'
import {X,Check} from 'lucide-react'

export const tagColors={blue:'蓝色',cyan:'青色',green:'绿色',lime:'青柠',yellow:'黄色',gold:'金色',orange:'橙色',red:'红色',magenta:'品红',pinkpurple:'粉紫',purple:'紫色'} as const
type TagProps={children:React.ReactNode,color?:keyof typeof tagColors,tone?:'info'|'success'|'warning'|'error',outline?:boolean,onRemove?:()=>void,selected?:boolean,onToggle?:()=>void}
export function Tag({children,color,tone,outline,onRemove,selected,onToggle}:TagProps){
 const style=color?{'--tag-bg':color==='blue'?'var(--ce-selected)':`var(--${color}-1)`,'--tag-fg':color==='blue'?'var(--ce-info-fg)':`var(--${color}-9)`} as React.CSSProperties:undefined
 const attrs={'data-slot':'tag','data-palette':color,style,'data-tone':selected?'info':tone,'data-outline':outline}
 if(onToggle)return <button type="button" {...attrs} aria-pressed={selected} onClick={onToggle}>{selected&&<Check size={13}/>}{children}</button>
 return <span {...attrs}>{children}{onRemove&&<button type="button" aria-label={`删除标签 ${children}`} onClick={onRemove}><X size={13}/></button>}</span>
}
export function TagInput({value:controlled,defaultValue=[],onChange:notify,disabled=false,readOnly=false}:{value?:string[],defaultValue?:string[],onChange?:(v:string[])=>void,disabled?:boolean,readOnly?:boolean}){
 const [local,setLocal]=React.useState(defaultValue),value=controlled??local
 function onChange(next:string[]){if(disabled||readOnly)return;if(controlled===undefined)setLocal(next);notify?.(next)}
 const [text,setText]=React.useState(''),[hint,setHint]=React.useState('')
 const input=React.useRef<HTMLInputElement>(null)
 React.useLayoutEffect(()=>{const el=input.current?.parentElement;if(el&&document.activeElement===input.current)el.scrollLeft=el.scrollWidth},[value.length])
 function remove(i:number){onChange(value.filter((_,j)=>j!==i));setHint('');input.current?.focus()}
 function add(){const v=text.trim();if(!v)return;if(value.includes(v)){setHint('标签已存在');return}onChange([...value,v]);setText('');setHint('')}
 return <div><div className="ce-tag-input" onClick={()=>input.current?.focus()}>{value.map((v,i)=><Tag key={v} tone="info" onRemove={disabled||readOnly?undefined:()=>remove(i)}>{v}</Tag>)}<input disabled={disabled} readOnly={readOnly} ref={input} aria-label="输入标签" placeholder="输入后按回车" value={text} onChange={e=>{setText(e.target.value);setHint('')}} onKeyDown={e=>{if(disabled||readOnly||e.nativeEvent.isComposing||e.keyCode===229)return;if(['Enter',',','，'].includes(e.key)){e.preventDefault();add()}else if(e.key==='Backspace'&&!text&&value.length&&!e.repeat)remove(value.length-1)}}/></div><small role="status">{hint}</small></div>
}
