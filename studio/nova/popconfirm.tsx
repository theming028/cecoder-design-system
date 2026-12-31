'use client'
import {useState} from 'react'
import {Popover as BasePopover} from '@base-ui/react/popover'
import {CircleHelp,TriangleAlert} from 'lucide-react'
import {Button} from './button'
import {Popover,PopoverTrigger,PopoverContent,PopoverTitle,PopoverDescription} from './popover'

type Props={trigger:string,title:string,description?:string,danger?:boolean,confirmText?:string,cancelText?:string,side?:'top'|'bottom'|'left'|'right',onConfirm:()=>void,onCancel?:()=>void}
export function Popconfirm({trigger,title,description,danger,confirmText='确认',cancelText='取消',side='top',onConfirm,onCancel}:Props){
 const [open,setOpen]=useState(false)
 return <Popover open={open} onOpenChange={setOpen}>
  <PopoverTrigger render={<Button type="button" variant={danger?'destructive':'outline'}/>}>{trigger}</PopoverTrigger>
  <PopoverContent side={side} sideOffset={8} data-confirm="true" className="max-w-[calc(100vw-24px)]">
   <BasePopover.Arrow className="ce-confirm-arrow" aria-hidden="true"><svg width="16" height="8" viewBox="0 0 16 8"><path d="M0 8 8 0 16 8Z" fill="var(--popover)"/><path d="M0 8 8 .5 16 8" fill="none" stroke="var(--border)"/></svg></BasePopover.Arrow>
   <PopoverTitle className="flex items-center gap-2">{danger?<TriangleAlert size={16} className="text-destructive"/>:<CircleHelp size={16} className="text-primary"/>}{title}</PopoverTitle>
   {description&&<PopoverDescription>{description}</PopoverDescription>}
   <div className="ce-pop-actions"><Button type="button" size="sm" variant="outline" onClick={()=>{setOpen(false);onCancel?.()}}>{cancelText}</Button><Button type="button" size="sm" variant={danger?'destructive':'default'} onClick={()=>{setOpen(false);onConfirm()}}>{confirmText}</Button></div>
  </PopoverContent>
 </Popover>
}
