import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "../nova/avatar"

import avatar1 from '../assets/avatar-1.jpg'
import avatar2 from '../assets/avatar-2.png'
import avatar3 from '../assets/avatar-3.png'

export function AvatarDemo() {
  return (
    <div className="flex flex-row flex-wrap items-center gap-6 md:gap-12">
      <Avatar>
        <AvatarImage
          src={avatar1}
          alt="@cecoder"
          className="grayscale"
        />
        <AvatarFallback>陈</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage
          src={avatar3}
          alt="小林"
        />
        <AvatarFallback>林</AvatarFallback>
        <AvatarBadge style={{ backgroundColor: 'var(--green-6)' }} />
      </Avatar>
      <AvatarGroup className="grayscale">
        <Avatar>
          <AvatarImage src={avatar1} alt="@cecoder" />
          <AvatarFallback>陈</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage
            src={avatar2}
            alt="小李"
          />
          <AvatarFallback>李</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage
            src={avatar3}
            alt="小林"
          />
          <AvatarFallback>林</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+3</AvatarGroupCount>
      </AvatarGroup>
    </div>
  )
}

