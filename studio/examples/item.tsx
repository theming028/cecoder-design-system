import { BadgeCheckIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "../nova/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "../nova/item"

export function ItemDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Item variant="outline">
        <ItemContent>
          <ItemTitle>基础列表项</ItemTitle>
          <ItemDescription>包含标题和描述的列表项。</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="outline" size="sm">操作</Button>
        </ItemActions>
      </Item>
      <Item variant="outline" size="sm" render={<a href="#" />}>
        <ItemMedia>
          <BadgeCheckIcon className="size-5" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>个人资料已通过验证。</ItemTitle>
        </ItemContent>
        <ItemActions>
          <ChevronRightIcon className="size-4" />
        </ItemActions>
      </Item>
    </div>
  )
}

