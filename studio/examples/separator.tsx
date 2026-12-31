import { Separator } from "../nova/separator"

export function SeparatorDemo() {
  return (
    <div className="flex max-w-sm flex-col gap-4 text-sm">
      <div className="flex flex-col gap-1.5">
        <div className="leading-none font-medium">cecoder 设计系统</div>
        <div className="text-muted-foreground">设计系统的基础</div>
      </div>
      <Separator />
      <div>一组可定制、可扩展的界面组件。</div>
    </div>
  )
}

