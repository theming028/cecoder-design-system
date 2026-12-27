"use client"

import * as React from "react"
const Link = "a"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDashedIcon,
} from "lucide-react"

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "../nova/navigation-menu"

const components: { title: string; href: string; description: string }[] = [
  {
    title: "确认弹窗",
    href: "/docs/primitives/alert-dialog",
    description:
      "展示重要信息并要求用户做出选择。",
  },
  {
    title: "悬浮卡片",
    href: "/docs/primitives/hover-card",
    description:
      "悬停时预览链接内容。",
  },
  {
    title: "进度条",
    href: "/docs/primitives/progress",
    description:
      "显示任务的完成进度。",
  },
  {
    title: "滚动区域",
    href: "/docs/primitives/scroll-area",
    description: "在有限空间内滚动浏览内容。",
  },
  {
    title: "标签页",
    href: "/docs/primitives/tabs",
    description:
      "切换不同的内容面板。",
  },
  {
    title: "文字提示",
    href: "/docs/primitives/tooltip",
    description:
      "鼠标悬停或键盘聚焦时显示说明。",
  },
]

export function NavigationMenuDemo() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>快速开始</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="w-96">
              <ListItem href="/docs" title="简介">可复用的界面组件。</ListItem>
              <ListItem href="/docs/installation" title="安装">安装依赖并组织应用目录。</ListItem>
              <ListItem href="/docs/primitives/typography" title="排版">标题、段落、列表等文字样式。</ListItem>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem className="hidden md:flex">
          <NavigationMenuTrigger>组件</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-[400px] gap-2 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
              {components.map((component) => (
                <ListItem
                  key={component.title}
                  title={component.title}
                  href={component.href}
                >
                  {component.description}
                </ListItem>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>带图标</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-[200px]">
              <li>
                <NavigationMenuLink
                  render={
                    <Link href="#" className="flex-row items-center gap-2" />
                  }
                >
                  <CircleAlertIcon />待规划</NavigationMenuLink>
                <NavigationMenuLink
                  render={
                    <Link href="#" className="flex-row items-center gap-2" />
                  }
                >
                  <CircleDashedIcon />待处理</NavigationMenuLink>
                <NavigationMenuLink
                  render={
                    <Link href="#" className="flex-row items-center gap-2" />
                  }
                >
                  <CircleCheckIcon />已完成</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            render={<Link href="/docs" />}
            className={navigationMenuTriggerStyle()}
          >文档</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}

function ListItem({
  title,
  children,
  href,
  ...props
}: React.ComponentPropsWithoutRef<"li"> & { href: string }) {
  return (
    <li {...props}>
      <NavigationMenuLink render={<Link href={href} />}>
        <div className="flex flex-col gap-1 text-sm">
          <div className="leading-none font-medium">{title}</div>
          <div className="line-clamp-2 text-muted-foreground">{children}</div>
        </div>
      </NavigationMenuLink>
    </li>
  )
}

