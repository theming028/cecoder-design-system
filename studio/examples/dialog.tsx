import { Button } from "../nova/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../nova/dialog"
import { Field, FieldGroup } from "../nova/field"
import { Input } from "../nova/input"
import { Label } from "../nova/label"

import {useId,useState} from 'react'
export function DialogDemo() {
  const [open,setOpen]=useState(false), [profile,save]=useState(['佩德罗·杜阿尔特','@佩德罗']), id=useId()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" />}>打开弹窗</DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>编辑资料</DialogTitle>
            <DialogDescription>在这里编辑个人资料，完成后点击保存。</DialogDescription>
          </DialogHeader>
          <form id={id} onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);save([String(d.get('name')),String(d.get('username'))]);setOpen(false)}}>
          <FieldGroup>
            <Field>
              <Label htmlFor="name-1">姓名</Label>
              <Input id="name-1" name="name" required defaultValue={profile[0]} />
            </Field>
            <Field>
              <Label htmlFor="username-1">用户名</Label>
              <Input id="username-1" name="username" required defaultValue={profile[1]} />
            </Field>
          </FieldGroup>
          </form>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>取消</DialogClose>
            <Button form={id} type="submit">保存更改</Button>
          </DialogFooter>
        </DialogContent>
    </Dialog>
  )
}

