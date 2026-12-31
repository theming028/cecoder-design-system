import fs from "node:fs";
import { makeRegistry } from './renovation-rules.mjs';
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const json = (x) => JSON.parse(fs.readFileSync(x, "utf8")),
  write = (x, v) => fs.writeFileSync(x, JSON.stringify(v, null, 2));
const routes = `affix 吸顶 sticky
alert 警告提示 alert
anchor 锚点 nav+link
auto-complete 自动补全 input+datalist
avatar 头像 avatar
back-top 回到顶部 button+scroll
badge 徽标 badge
breadcrumb 面包屑 breadcrumb
button 按钮 button
calendar 日历 calendar
card 卡片 card
carousel 轮播 carousel
cascader 级联选择 select+select
checkbox 复选框 checkbox
collapse 折叠面板 accordion
color-picker 颜色选择 input+color
comment 评论 avatar+textarea
config-provider 全局配置 context
date-picker 日期选择 popover+calendar
descriptions 描述列表 dl+grid
divider 分割线 separator
drawer 抽屉 sheet
dropdown 下拉菜单 dropdown-menu
empty 空状态 empty
form 表单 field+input+button
grid 栅格 css-grid
icon 图标 lucide-react
image 图片 aspect-ratio+img
input 输入框 input
input-number 数字输入 input+number
input-tag 标签输入 input+tag
layout 布局 css-grid
link 链接 button+anchor
list 列表 item
mentions 提及 input+datalist
menu 导航菜单 navigation-menu
message 消息 sonner
modal 对话框 dialog
notification 通知 sonner
page-header 页头 breadcrumb+button
pagination 分页 pagination
popconfirm 气泡确认 popconfirm
popover 气泡 popover
portal 传送门 react-dom
progress 进度条 progress
radio 单选 radio-group
rate 评分 button+star
resize-box 可调尺寸 css-resize
result 结果页 card+icon
select 选择器 select
skeleton 骨架屏 skeleton
slider 滑动输入 slider
space 间距 flex
spin 加载 spinner
statistic 统计数值 card+number
steps 步骤条 badge+separator
switch 开关 switch
table 表格 table
tabs 标签页 tabs
tag 标签 tag
time-picker 时间选择 input+time
timeline 时间轴 separator+badge
tooltip 文字提示 tooltip
transfer 穿梭框 checkbox+button
tree 树形控件 collapsible+list
tree-select 树选择 popover+collapsible
trigger 触发器 popover
 typography 排版 css-type
upload 上传 input+file
verification-code 验证码 input-otp
watermark 水印 css-overlay`
  .split("\n")
  .map((row) => {
    let [slug, label, target] = row.trim().split(" "),
      c = json("contracts/components/" + slug + ".json"),
      sem = json("contracts/semantics/" + slug + ".json");
    return {
      slug,
      label,
      target,
      kind: target.includes("+")
        ? "组合"
        : fs.existsSync("ui/" + target + ".tsx")
          ? "官方"
          : "扩展",
      ...c,
      sem,
    };
  });
if (
  new Set(routes.map((x) => x.slug)).size !== 71 ||
  routes.flatMap((x) => x.variants).length !== 295
)
  throw Error("contract drift");
write(
  "catalog.json",
  routes.map(({ slug, label, target, kind, variants, states }) => ({
    slug,
    label,
    target,
    kind,
    variants: variants.map((v) => v.name),
    states: states.map((s) => s.name || s),
  })),
);
write('component-aliases.json', Object.fromEntries(routes.map(({slug,sem})=>[slug, sem.aliases])));
write('renovation-registry.json', makeRegistry(json('catalog.json')));
console.log(Object.groupBy(routes, (x) => x.kind)["官方"].length, "direct");
fs.writeFileSync(
  ".generated.js",
  // Compatibility surface for app, demo and start only. New components use Nova.
  Object.entries({
    accordion:'Accordion,AccordionContent,AccordionItem,AccordionTrigger',
    alert:'Alert,AlertDescription,AlertTitle',
    'aspect-ratio':'AspectRatio',avatar:'Avatar,AvatarFallback',badge:'Badge',
    breadcrumb:'Breadcrumb,BreadcrumbItem,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator',
    button:'Button',calendar:'Calendar',card:'Card,CardDescription,CardHeader,CardTitle',
    carousel:'Carousel,CarouselContent,CarouselItem,CarouselNext,CarouselPrevious',
    checkbox:'Checkbox',collapsible:'Collapsible,CollapsibleContent,CollapsibleTrigger',
    dialog:'Dialog,DialogClose,DialogContent,DialogDescription,DialogTitle,DialogTrigger',
    'dropdown-menu':'DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger',
    empty:'Empty,EmptyDescription,EmptyTitle',field:'Field,FieldLabel',
    'input-otp':'InputOTP,InputOTPGroup,InputOTPSlot',input:'Input',item:'Item,ItemTitle',
    'navigation-menu':'NavigationMenu,NavigationMenuItem,NavigationMenuLink,NavigationMenuList',
    pagination:'Pagination,PaginationContent,PaginationItem,PaginationLink',
    popover:'Popover,PopoverContent,PopoverTrigger',progress:'Progress',
    'radio-group':'RadioGroup,RadioGroupItem',select:'Select,SelectContent,SelectItem,SelectTrigger,SelectValue',
    separator:'Separator',sheet:'Sheet,SheetContent,SheetDescription,SheetHeader,SheetTitle,SheetTrigger',
    skeleton:'Skeleton',slider:'Slider',spinner:'Spinner',switch:'Switch',
    table:'Table,TableBody,TableCell,TableHead,TableHeader,TableRow',
    tabs:'Tabs,TabsContent,TabsList,TabsTrigger',textarea:'Textarea',
    tooltip:'Tooltip,TooltipContent,TooltipProvider,TooltipTrigger',
  }).map(([file,names]) => `export {${names}} from './ui/${file}.tsx'`)
    .join("\n"),
);
const entries=fs.readdirSync('examples').filter(n=>n.endsWith('.tsx')).map(f=>f.slice(0,-4));
fs.writeFileSync('.generated.gallery.js',entries.map((name,i)=>`import {${fs.readFileSync('examples/'+name+'.tsx','utf8').match(/export function (\w+)/)[1]} as D${i}} from './examples/${name}'`).join('\n')+'\nexport const demos={'+entries.map((n,i)=>`'${n}':D${i}`).join(',')+'};export const meta='+JSON.stringify(json('preview-layout.json'))+';');
const tokens = json("contracts/design-tokens.json").tokens;
const palette = ['light','dark'].map(mode => `:root${mode==='dark'?'.dark':''}{${Object.entries(tokens).filter(([k])=>/^(gray|red|green|gold|cyan|lime|magenta|orange|pinkpurple|purple|yellow)-\d+$/.test(k)).map(([k,v])=>`--${k}:${v[mode]};`).join('')}}`).join('\n');
fs.writeFileSync('.generated.palette.css',palette);
fs.writeFileSync(".generated.json", JSON.stringify({ routes, tokens }));
execFileSync(
  process.execPath,
  [
    "node_modules/@tailwindcss/cli/dist/index.mjs",
    "-i",
    "theme.css",
    "-o",
    ".generated.css",
    "--minify",
  ],
  { stdio: "inherit" },
);
const bundle = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ["app.jsx"],
  metafile: true,
  logOverride: { 'import-is-undefined': 'error' },
  loader: { '.ttf':'dataurl', '.jpg':'dataurl', '.png':'dataurl', '.webp':'dataurl' },
  alias: { cn: path.resolve("utils.ts") },
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const legacyConsumers = new Set(['app.jsx', 'demo.jsx', 'start.jsx']);
for (const [source, module] of Object.entries(bundle.metafile.inputs)) {
  for (const dep of module.imports) {
    const internal = source === '.generated.js' || source.startsWith('ui/');
    if ((dep.path.startsWith('ui/') && !internal) ||
        (dep.path === '.generated.js' && !legacyConsumers.has(source))) {
      throw Error(`新增旧组件依赖 ${source} → ${dep.path}，请改用 nova/`);
    }
  }
}
await import('./build-runtime.mjs');
let script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
fs.writeFileSync(
  "index.html",
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CECoder Design System</title><style id="ce-studio-theme">${fs.readFileSync(".generated.css", "utf8")}</style><body><div id="root"></div><script id="app">${script}</script></body></html>`,
);

// Rebuild the offline before/after example from the exact Nova runtime in this kit.
const example = '.generated.upgraded.html';
fs.rmSync(example,{force:true});
execFileSync(process.execPath,['page.mjs','approval.js',example]);
fs.renameSync(example,'upgraded.html');
