"use client"

import * as React from "react"
import { toast } from "sonner"

const useIsMobile = () => matchMedia("(max-width:767px)").matches
import { Badge } from "../nova/badge"
import { Button } from "../nova/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../nova/drawer"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../nova/field"
import { RadioGroup, RadioGroupItem } from "../nova/radio-group"

const deliveryTimes = [
  {
    value: "asap",
    id: "delivery-asap",
    label: "标准配送",
    description: "25 至 35 分钟 · 立即安排骑手",
    badge: "最快",
  },
  {
    value: "5-00",
    id: "delivery-5-00",
    label: "17:00 – 17:15",
    description: "16:45 开始备餐",
  },
  {
    value: "5-30",
    id: "delivery-5-30",
    label: "17:30 – 17:45",
    description: "适合正在回家的你",
  },
  {
    value: "6-00",
    id: "delivery-6-00",
    label: "18:00 – 18:15",
    description: "热门时段 · 需求较高",
  },
  {
    value: "6-30",
    id: "delivery-6-30",
    label: "18:30 – 18:45",
    description: "打烊前最后一个时段",
  },
]

export function DrawerDemo() {
  const [open, setOpen] = React.useState(false)
  const [deliveryTime, setDeliveryTime] = React.useState("asap")
  const [confirmed, setConfirmed] = React.useState('asap')
  const isMobile = useIsMobile()

  function handleConfirm() {
    const selected = deliveryTimes.find((time) => time.value === deliveryTime)

    if (!selected) {
      return
    }

    setConfirmed(deliveryTime)
    setOpen(false)
    toast("配送时间已确认", {
      description: selected.label,
    })
  }

  return (
    <Drawer
      open={open}
      onOpenChange={next=>{if(next)setDeliveryTime(confirmed);setOpen(next)}}
      showSwipeHandle={isMobile}
      swipeDirection={isMobile ? "down" : "right"}
    >
      <DrawerTrigger render={<Button variant="secondary" />}>打开抽屉</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>选择配送时间</DrawerTitle>
          <DrawerDescription>我们会尽快为你备餐。</DrawerDescription>
        </DrawerHeader>
        <div className="flex-1 scroll-fade overflow-y-auto">
          <RadioGroup
            value={deliveryTime}
            onValueChange={setDeliveryTime}
            className="gap-2"
          >
            {deliveryTimes.map((time) => (
              <FieldLabel key={time.value} htmlFor={time.id}>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldTitle className="flex items-center gap-2">
                      {time.label}
                      {time.badge ? (
                        <Badge variant="secondary">{time.badge}</Badge>
                      ) : null}
                    </FieldTitle>
                    <FieldDescription>{time.description}</FieldDescription>
                  </FieldContent>
                  <RadioGroupItem value={time.value} id={time.id} />
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
        </div>
        <DrawerFooter>
          <Button onClick={handleConfirm} className="h-[34px]">确认配送时间</Button>
          <DrawerClose render={<Button variant="outline" />}>取消</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

