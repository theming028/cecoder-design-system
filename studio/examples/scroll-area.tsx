import * as React from "react"

import { ScrollArea } from "../nova/scroll-area"
import { Separator } from "../nova/separator"

const tags = Array.from({ length: 50 }).map(
  (_, i, a) => `1.2.0 测试版 · ${a.length - i}`
)

export function ScrollAreaDemo() {
  return (
    <ScrollArea className="h-72 w-48 rounded-md border">
      <div className="p-4">
        <h2 className="mb-4 text-sm leading-none font-medium">标签</h2>
        {tags.map((tag) => (
          <React.Fragment key={tag}>
            <div className="text-sm">{tag}</div>
            <Separator className="my-2" />
          </React.Fragment>
        ))}
      </div>
    </ScrollArea>
  )
}

