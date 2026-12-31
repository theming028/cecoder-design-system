import {
  Select,
  SelectItem, SelectContent, SelectTrigger, SelectValue,
} from "../nova/select"

export function NativeSelectDemo() {
  return (
    <Select items={{todo:"待处理","in-progress":"进行中",done:"已完成",cancelled:"已取消"}}><SelectTrigger aria-label="选择状态"><SelectValue placeholder="选择状态"/></SelectTrigger><SelectContent>
      
      <SelectItem value="todo">待处理</SelectItem>
      <SelectItem value="in-progress">进行中</SelectItem>
      <SelectItem value="done">已完成</SelectItem>
      <SelectItem value="cancelled">已取消</SelectItem>
    </SelectContent></Select>
  )
}

