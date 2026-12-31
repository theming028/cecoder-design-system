const Image = "img"

import { AspectRatio } from "../nova/aspect-ratio"

import cover from '../assets/cover.webp'

export function AspectRatioDemo() {
  return (
    <AspectRatio ratio={16 / 9} className="w-full max-w-sm rounded-lg bg-muted">
      <Image
        src={cover}
        alt="风景照片"
        style={{position:"absolute",inset:0,height:"100%",width:"100%"}}
        className="rounded-lg object-cover grayscale dark:brightness-20"
      />
    </AspectRatio>
  )
}

