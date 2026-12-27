import { Button } from "../nova/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../nova/tooltip"

export function TooltipDemo() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>悬停查看</TooltipTrigger>
      <TooltipContent>
        <p>添加到库</p>
      </TooltipContent>
    </Tooltip>
  )
}

