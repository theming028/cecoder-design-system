import React, { useState as state } from "react";
import { createPortal } from "react-dom";
import * as U from "./.generated.js";
import { toast } from "sonner";
import { Star, CheckCircle2, Layers, Plus, ArrowUp, Inbox } from "lucide-react";
export function Pick({
  items = ["全部状态", "待处理", "进行中", "已完成"],
  value,
  onChange,
  disabled,
  label = "状态",
}) {
  return (
    <U.Select disabled={disabled} value={value} onValueChange={onChange}>
      <U.SelectTrigger aria-label={label} className="min-w-32 bg-background">
        <U.SelectValue placeholder={label} />
      </U.SelectTrigger>
      <U.SelectContent>
        {items.map((x, i) => (
          <U.SelectItem key={i} value={x}>
            {x}
          </U.SelectItem>
        ))}
      </U.SelectContent>
    </U.Select>
  );
}
const Avatar = () => (
    <U.Avatar>
      <U.AvatarFallback>邵</U.AvatarFallback>
    </U.Avatar>
  ),
  crumbs = (
    <U.Breadcrumb>
      <U.BreadcrumbList>
        <U.BreadcrumbItem>工作空间</U.BreadcrumbItem>
        <U.BreadcrumbSeparator />
        <U.BreadcrumbItem>
          <U.BreadcrumbPage>工序执行</U.BreadcrumbPage>
        </U.BreadcrumbItem>
      </U.BreadcrumbList>
    </U.Breadcrumb>
  );
import {Tabs,TabsList,TabsTrigger,TabsContent} from './nova/tabs';
import {Combobox,ComboboxInput,ComboboxContent,ComboboxList,ComboboxItem,ComboboxEmpty} from "./nova/combobox";
export function Demo({ s }) {
  let [n, N] = state(1),
    [v, V] = state(""),
    [a, A] = state(false),
    [date, D] = state(new Date()),
    [tags, T] = state(["需求", "设计"]);
  let btn = <U.Button onClick={() => N(n + 1)}>新建任务 {n}</U.Button>,
    cal = (
      <U.Calendar
        className="rounded-lg border bg-background"
        mode="single"
        selected={date}
        onSelect={D}
      />
    ),
    tree = (
      <U.Collapsible defaultOpen>
        <U.CollapsibleTrigger style={{minHeight:24}}>项目目录 ⌄</U.CollapsibleTrigger>
        <U.CollapsibleContent className="pl-5">
          {["设计", "研发"].map((x) => (
            <U.Button
              variant={v === x ? "secondary" : "ghost"}
              onClick={() => V(x)}
              key={x}
            >
              {x}
            </U.Button>
          ))}
        </U.CollapsibleContent>
      </U.Collapsible>
    );
  switch (s) {
    case "button":
      return (
        <div className="line">
          {btn}
          <U.Button variant="outline" onClick={() => N(1)}>
            重置
          </U.Button>
          <U.Button disabled>提交</U.Button>
        </div>
      );
    case "input":
      return (
        <U.Input
          aria-label="名称"
          placeholder="输入任务名称"
          className="w-64 bg-background"
        />
      );
    case "select":
      return <Pick value={v} onChange={V} />;
    case "cascader":
      return (
        <div className="line">
          <Pick items={["产品", "技术"]} label="部门" value={v} onChange={V} />
          <Pick
            key={v}
            disabled={!v}
            label="小组"
            items={v === "产品" ? ["需求", "设计"] : ["前端", "测试"]}
          />
        </div>
      );
    case "alert":
      return (
        <U.Alert>
          <Inbox />
          <U.AlertTitle>版本已更新</U.AlertTitle>
          <U.AlertDescription>刷新后查看最新的任务状态。</U.AlertDescription>
        </U.Alert>
      );
    case "avatar":
      return <Avatar />;
    case "badge":
    case "tag":
      return (
        <div className="line">
          <U.Badge>进行中</U.Badge>
          <U.Badge variant="secondary">已归档</U.Badge>
          <U.Badge variant="outline">待确认</U.Badge>
        </div>
      );
    case "breadcrumb":
      return crumbs;
    case "calendar":
      return cal;
    case "card":
    case "result":
    case "statistic":
      return (
        <U.Card className="w-64">
          <U.CardHeader>
            <U.CardDescription>本周工序</U.CardDescription>
            <U.CardTitle className="line">
              {s === "result" ? (
                <>
                  <CheckCircle2 />
                  提交成功
                </>
              ) : s === "statistic" ? (
                "1,248"
              ) : (
                "设计走查"
              )}
            </U.CardTitle>
          </U.CardHeader>
        </U.Card>
      );
    case "carousel":
      return (
        <U.Carousel className="w-44">
          <U.CarouselContent>
            {["设计", "实现", "验收"].map((x) => (
              <U.CarouselItem key={x}>
                <div className="panel bg-background text-center">{x}</div>
              </U.CarouselItem>
            ))}
          </U.CarouselContent>
          <U.CarouselPrevious />
          <U.CarouselNext />
        </U.Carousel>
      );
    case "checkbox":
      return (
        <label className="line">
          <U.Checkbox />
          同步通知负责人
        </label>
      );
    case "collapse":
      return (
        <U.Accordion className="w-60" type="single" collapsible>
          <U.AccordionItem value="task">
            <U.AccordionTrigger>执行记录</U.AccordionTrigger>
            <U.AccordionContent>已完成设计评审</U.AccordionContent>
          </U.AccordionItem>
        </U.Accordion>
      );
    case "time-picker":
      return <div className="line">{[24,60].map((count,i)=><Pick key={count} items={Array.from({length:count},(_,n)=>String(n).padStart(2,'0'))} label={i?'分钟':'小时'} value={v?.split?.(':')[i]||undefined} onChange={val=>{const parts=(v||'00:00').split(':');parts[i]=val;V(parts.join(':'))}}/>)}</div>;
    case "input-number":
    case "color-picker":
    case "upload":
      return (
        <U.Input
          aria-label={({"input-number":"数字输入","color-picker":"选择颜色",upload:"上传文件"})[s]||"输入内容"}
          type={
            {
              "input-number": "number",

              "color-picker": "color",
              upload: "file",
            }[s]
          }
        />
      );
    case "comment":
      return (
        <div className="line">
          <Avatar />
          <U.Textarea aria-label="评论" placeholder="添加评论" />
        </div>
      );
    case "config-provider":
      return (
        <U.TooltipProvider delayDuration={60}>
          <U.Tooltip>
            <U.TooltipTrigger>悬停查看上下文配置</U.TooltipTrigger>
            <U.TooltipContent>延时 100 ms</U.TooltipContent>
          </U.Tooltip>
        </U.TooltipProvider>
      );
    case "descriptions":
      return (
        <dl className="grid grid-cols-2 gap-3">
          <dt>负责人</dt>
          <dd>设计组</dd>
          <dt>优先级</dt>
          <dd>P1</dd>
        </dl>
      );
    case "divider":
      return (
        <div className="w-56">
          基础信息
          <U.Separator className="my-3" />
          更多设置
        </div>
      );
    case "drawer":
      return (
        <U.Sheet>
          <U.SheetTrigger asChild>
            <U.Button>打开抽屉</U.Button>
          </U.SheetTrigger>
          <U.SheetContent>
            <U.SheetHeader>
              <U.SheetTitle>任务详情</U.SheetTitle>
              <U.SheetDescription>工序执行记录</U.SheetDescription>
            </U.SheetHeader>
          </U.SheetContent>
        </U.Sheet>
      );
    case "dropdown":
      return (
        <U.DropdownMenu>
          <U.DropdownMenuTrigger asChild>
            <U.Button variant="outline">{v || "更多操作"} ⌄</U.Button>
          </U.DropdownMenuTrigger>
          <U.DropdownMenuContent>
            {["编辑", "复制", "归档"].map((x) => (
              <U.DropdownMenuItem key={x} onSelect={() => V(x)}>
                {x}
              </U.DropdownMenuItem>
            ))}
          </U.DropdownMenuContent>
        </U.DropdownMenu>
      );
    case "empty":
      return (
        <U.Empty>
          <Inbox />
          <U.EmptyTitle>暂无任务</U.EmptyTitle>
          <U.EmptyDescription>新建任务后在此查看</U.EmptyDescription>
        </U.Empty>
      );
    case "form":
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            toast("已提交示例");
          }}
        >
          <U.Field>
            <U.FieldLabel htmlFor="task">任务名称</U.FieldLabel>
            <U.Input required id="task" />
            <U.Button>提交</U.Button>
          </U.Field>
        </form>
      );
    case "grid":
    case "layout":
    case "space":
      return (
        <div
          className={
            s === "layout"
              ? "grid grid-cols-[1fr_2fr_1fr] gap-1"
              : s === "space"
                ? "flex gap-4"
                : "grid grid-cols-3 gap-3"
          }
        >
          {["导航", "执行区", "助手"].map((x) => (
            <div className="p-4 bg-accent rounded-md" key={x}>
              {x}
            </div>
          ))}
        </div>
      );
    case "icon":
      return (
        <div className="line">
          <Inbox />
          <Layers />
          <Plus />
          <CheckCircle2 />
        </div>
      );
    case "image":
      return (
        <div className="w-52">
          <U.AspectRatio ratio={16 / 9}>
            <img
              className="rounded-xl"
              alt="山峰示意"
              src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Cpath fill='%23acdcff' d='M0 0H160V90H0Z'/%3E%3Cpath fill='%23056acb' d='M0 90L60 20 100 70 135 44 160 90Z'/%3E%3C/svg%3E"
            />
          </U.AspectRatio>
        </div>
      );
    case "input-tag":
      return (
        <div className="line">
          {tags.map((x) => (
            <button key={x} onClick={() => T(tags.filter((t) => t !== x))}>
              <U.Badge>{x} ×</U.Badge>
            </button>
          ))}
          <U.Input
            placeholder="回车添加"
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.target.value) {
                T([...new Set([...tags, e.target.value])]);
                e.target.value = "";
              }
            }}
          />
        </div>
      );
    case "anchor":
    case "link":
      return (
        <U.Button asChild variant="link">
          <a href="#tokens">查看设计变量</a>
        </U.Button>
      );
    case "list":
      return (
        <U.Item variant="outline">
          <U.ItemTitle>需求评审</U.ItemTitle>
          <U.Badge>待确认</U.Badge>
        </U.Item>
      );
    case "auto-complete":
    case "mentions":
      {const items=s==='mentions'?['@设计师','@负责人']:['研发部','设计部'];
      return <Combobox items={items}><ComboboxInput placeholder={s==='mentions'?'输入 @':'输入部门'}/><ComboboxContent><ComboboxEmpty>无匹配项</ComboboxEmpty><ComboboxList>{x=><ComboboxItem key={x} value={x}>{x}</ComboboxItem>}</ComboboxList></ComboboxContent></Combobox>}
    case "menu":
      return (
        <U.NavigationMenu>
          <U.NavigationMenuList>
            {["项目", "资源", "团队"].map((x) => (
              <U.NavigationMenuItem key={x}>
                <U.NavigationMenuLink asChild active={v === x}>
                  <button onClick={() => V(x)}>{x}</button>
                </U.NavigationMenuLink>
              </U.NavigationMenuItem>
            ))}
          </U.NavigationMenuList>
        </U.NavigationMenu>
      );
    case "message":
    case "notification":
      return (
        <U.Button
          onClick={() =>
            toast.success("保存成功", {
              description:
                s === "notification" ? "工作空间配置已同步" : undefined,
            })
          }
        >
          触发提醒
        </U.Button>
      );
    case "modal":
      return (
        <U.Dialog>
          <U.DialogTrigger asChild>
            <U.Button>打开对话框</U.Button>
          </U.DialogTrigger>
          <U.DialogContent>
            <U.DialogTitle>保存变更？</U.DialogTitle>
            <U.DialogDescription>提交后将更新工序。</U.DialogDescription>
            <U.DialogClose asChild>
              <U.Button>确认</U.Button>
            </U.DialogClose>
          </U.DialogContent>
        </U.Dialog>
      );
    case "page-header":
      return (
        <div className="line">
          {crumbs}
          {btn}
        </div>
      );
    case "pagination":
      return (
        <U.Pagination>
          <U.PaginationContent>
            {[1, 2, 3].map((i) => (
              <U.PaginationItem key={i}>
                <U.PaginationLink
                  href="#"
                  isActive={n === i}
                  onClick={(e) => {
                    e.preventDefault();
                    N(i);
                  }}
                >
                  {i}
                </U.PaginationLink>
              </U.PaginationItem>
            ))}
          </U.PaginationContent>
        </U.Pagination>
      );
    case "popover":
    case "date-picker":
    case "tree-select":
    case "popconfirm":
    case "trigger":
      return (
        <U.Popover open={a} onOpenChange={A}>
          <U.PopoverTrigger asChild>
            <U.Button variant="outline">
              {v ||
                (s === "date-picker"
                  ? date?.toLocaleDateString() || "选择日期"
                  : "点击展开")}
            </U.Button>
          </U.PopoverTrigger>
          <U.PopoverContent className="w-auto">
            {s === "date-picker" ? (
              cal
            ) : s === "tree-select" ? (
              tree
            ) : s === "popconfirm" ? (
              <U.Button
                onClick={() => {
                  V("已确认");
                  A(false);
                }}
              >
                确认归档
              </U.Button>
            ) : (
              "仅成员可编辑"
            )}
          </U.PopoverContent>
        </U.Popover>
      );
    case "portal":
      return (
        <>
          <U.Button onClick={() => A(!a)}>切换挂载</U.Button>
          {a &&
            createPortal(
              <button
                className="fixed bottom-8 right-8 bg-accent p-4"
                onClick={() => A(false)}
              >
                挂载到 body · 关闭
              </button>,
              document.body,
            )}
        </>
      );
    case "progress":
      return <U.Progress className="w-64" value={63} />;
    case "radio":
      return (
        <U.RadioGroup defaultValue="a">
          <label className="line">
            <U.RadioGroupItem value="a" />
            自动
          </label>
          <label className="line">
            <U.RadioGroupItem value="b" />
            手动
          </label>
        </U.RadioGroup>
      );
    case "rate":
      return (
        <div className="line">
          {[1, 2, 3, 4, 5].map((i) => (
            <button aria-label={i + "星"} key={i} onClick={() => N(i)}>
              <Star fill={n >= i ? "var(--gold-6)" : "transparent"} />
            </button>
          ))}
        </div>
      );
    case "resize-box":
      return (
        <div className="resize overflow-auto panel w-52">
          拖动右下角调整尺寸
        </div>
      );
    case "skeleton":
      return (
        <div className="grid gap-3">
          <U.Skeleton className="h-5 w-52" />
          <U.Skeleton className="h-5 w-32" />
        </div>
      );
    case "slider":
      return <U.Slider className="w-64" defaultValue={[40]} />;
    case "spin":
      return <U.Spinner className="size-6" />;
    case "steps":
    case "timeline":
      return (
        <div className={s === "steps" ? "line" : "grid gap-2"}>
          {["创建", "审核", "完成"].map((x, i) => (
            <button className="line" onClick={() => N(i)} key={x}>
              <U.Badge variant={i === n ? "default" : "secondary"}>
                {i + 1}
              </U.Badge>
              {x}
              <U.Separator className="max-w-5" />
            </button>
          ))}
        </div>
      );
    case "switch":
      return (
        <label className="line">
          <U.Switch />
          自动保存
        </label>
      );
    case "table":
      return (
        <U.Table>
          <U.TableHeader>
            <U.TableRow>
              <U.TableHead>工序</U.TableHead>
              <U.TableHead>状态</U.TableHead>
            </U.TableRow>
          </U.TableHeader>
          <U.TableBody>
            <U.TableRow>
              <U.TableCell>交互走查</U.TableCell>
              <U.TableCell>进行中</U.TableCell>
            </U.TableRow>
          </U.TableBody>
        </U.Table>
      );
    case "tabs":
      return (
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">任务</TabsTrigger>
            <TabsTrigger value="b">记录</TabsTrigger>
          </TabsList>
          <TabsContent value="a">待处理 3 项</TabsContent>
          <TabsContent value="b">已有 6 条记录</TabsContent>
        </Tabs>
      );
    case "tooltip":
      return (
        <U.Tooltip>
          <U.TooltipTrigger asChild>
            <U.Button variant="outline">悬停或聚焦</U.Button>
          </U.TooltipTrigger>
          <U.TooltipContent>查看详情</U.TooltipContent>
        </U.Tooltip>
      );
    case "transfer":
      return (
        <div className="line">
          <div className="panel">
            {!a && <label><U.Checkbox aria-label="选择设计组" checked={!!v} onCheckedChange={V} /> 设计组</label>}
          </div>
          <U.Button aria-label={a ? '移回设计组' : '移入设计组'} disabled={!v && !a} onClick={() => A(!a)}>
            {a ? "←" : "→"}
          </U.Button>
          <div className="panel">{a ? "设计组" : "已选 0"}</div>
        </div>
      );
    case "tree":
      return tree;
    case "typography":
      return (
        <>
          <h2>工序执行</h2>
          <p>正文 · 14 px</p>
          <small>辅助信息 · 12 px</small>
        </>
      );
    case "verification-code":
      return (
        <U.InputOTP maxLength={6}>
          <U.InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <U.InputOTPSlot key={i} index={i} />
            ))}
          </U.InputOTPGroup>
        </U.InputOTP>
      );
    case "watermark":
      return (
        <div className="text-muted-foreground -rotate-12 select-none">
          CECoder · 内部资料
        </div>
      );
    case "affix":
    case "back-top":
      return (
        <div className="h-36 w-56 overflow-auto border rounded-md">
          <div className="sticky top-0 bg-muted p-2">工序记录</div>
          {Array.from({ length: 9 }, (_, i) => (
            <p key={i}>步骤 {i + 1}</p>
          ))}
          <U.Button
            aria-label="回到顶部"
            className="sticky bottom-0"
            onClick={(e) => (e.currentTarget.parentNode.scrollTop = 0)}
          >
            <ArrowUp />
          </U.Button>
        </div>
      );
    default:
      throw Error(s);
  }
}
