import { Skeleton } from "../nova/skeleton"

export function SkeletonDemo() {
  return (
    <div className="flex max-w-full items-center gap-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="space-y-2 min-w-0 [&>*]:max-w-full">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  )
}

