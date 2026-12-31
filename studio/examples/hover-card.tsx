import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../nova/avatar"
import { Button } from "../nova/button"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "../nova/hover-card"

export function HoverCardDemo() {
  return (
    <HoverCard>
      <HoverCardTrigger
        delay={10}
        closeDelay={100}
        render={<Button variant="link" />}
      >悬停查看</HoverCardTrigger>
      <HoverCardContent className="flex w-64 flex-col gap-0.5">
        <div className="font-semibold">前端开发组</div>
        <div>由平台团队创建并维护的前端应用框架。</div>
        <div className="mt-1 text-xs text-muted-foreground">加入时间：2021 年 12 月</div>
      </HoverCardContent>
    </HoverCard>
  )
}

