import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../nova/alert-dialog"
import { Button } from "../nova/button"

import {useState} from 'react'
export function AlertDialogDemo() {
  const [open,setOpen]=useState(false),[confirmed,setConfirmed]=useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" />}>打开确认弹窗</AlertDialogTrigger>
      {confirmed&&<output className="ml-3">已确认，仅演示，未删除账户。</output>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确定要删除账户吗？</AlertDialogTitle>
          <AlertDialogDescription>此操作无法撤销。你的账户将从服务器上永久删除。</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={()=>{setConfirmed(true);setOpen(false)}}>确认删除</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

