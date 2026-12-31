import { Badge, RemovableBadge } from "../nova/badge"
import { useState } from 'react'

export function BadgeDemo() {
  const [shown, setShown] = useState(true)
  return (
    <div className="flex w-full flex-wrap justify-center gap-2">
      <Badge>徽标</Badge>
      <Badge variant="secondary">次要</Badge>
      <Badge variant="destructive">危险</Badge>
      <Badge variant="outline">描边</Badge>
      {shown ? <RemovableBadge label="可删除徽标" onRemove={()=>setShown(false)}/> : <button type="button" className="text-primary" onClick={()=>setShown(true)}>恢复徽标</button>}
    </div>
  )
}

