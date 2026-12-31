import { Button } from "../nova/button"
import { Input } from "../nova/input"
import { Label } from "../nova/label"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../nova/sheet"

import {useId,useState} from 'react'
export function SheetDemo() {
  const [open,setOpen]=useState(false), [profile,save]=useState(['佩德罗·杜阿尔特','@佩德罗']), id=useId()
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="outline" />}>打开</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>编辑资料</SheetTitle>
          <SheetDescription>在这里编辑个人资料，完成后点击保存。</SheetDescription>
        </SheetHeader>
        <form id={id} className="grid flex-1 auto-rows-min gap-6" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);save([String(d.get('name')),String(d.get('username'))]);setOpen(false)}}>
          <div className="grid gap-3">
            <Label htmlFor="sheet-demo-name">姓名</Label>
            <Input id="sheet-demo-name" name="name" required defaultValue={profile[0]} />
          </div>
          <div className="grid gap-3">
            <Label htmlFor="sheet-demo-username">用户名</Label>
            <Input id="sheet-demo-username" name="username" required defaultValue={profile[1]} />
          </div>
        </form>
        <SheetFooter>
          <SheetClose render={<Button variant="outline" />}>关闭</SheetClose>
          <Button form={id} type="submit">保存更改</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

