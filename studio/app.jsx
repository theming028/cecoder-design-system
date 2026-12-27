import React, { useState, useEffect } from "react";
import './overlay-scroll.js';
import { createRoot } from "react-dom/client";
import { Toaster, toast } from "sonner";
import {
  Box,
  ArrowUpRight,
  Sun,
  Moon,
  PanelsTopLeft,
  Layers,
  ScanLine,
  Workflow,
  Plus,
  Search,
} from "lucide-react";
import {
  Button,
  Input,
  Badge,
  TooltipProvider,
  Switch,
  Progress,
} from "./.generated.js";
import { Demo, Pick } from "./demo";
import { Transform, Render, download } from "./transform";
import { routes } from "./.generated.json";
import Start from './start.jsx';
import {Gallery,Preview,officialName} from './gallery';
import {Variant} from './variants';
import {BusinessVariant} from './nova/business-controls';
import {P1Variant,p1Controls} from './nova/p1-business';
import {FoundationVariant,foundation} from './nova/p2-foundation';
import {FeedbackVariant,feedback} from './nova/p2-feedback';
import {StructureVariant,structures} from './nova/p2-layout';
import {NavigationVariant,navigation} from './nova/p2-navigation';
import {InputVariant,inputs} from './nova/p2-input';
import {DisplayVariant,displays} from './nova/p2-display';
import {demos} from './.generated.gallery';
const nav = {
  start: '快速开始',
  home: "总览",
  nova: "组件",
  catalog: "业务映射",
  tokens: "设计变量",
  space: "公共模板",
  transform: "原型翻新",
  mastergo: "设计还原",
  guide: "交付规范",
};
const go = (x) => (location.hash = x);
const cats = {
  "data-entry": "数据输入",
  "data-display": "数据展示",
  general: "通用",
  feedback: "反馈",
  navigation: "导航",
  layout: "布局",
  other: "其他",
};
function Example() {
  let [v, V] = useState("进行中"),
    [sw, W] = useState(true);
  return (
    <div className="panel bg-background text-foreground shadow-xl">
      <div className="line">
        <span className="font-semibold text-base">工序执行</span>
        <Badge variant="secondary">设计组</Badge>
        <Button
          size="sm"
          className="ml-auto"
          onClick={() => toast("已添加示例任务")}
        >
          <Plus />
          新建任务
        </Button>
      </div>
      <div className="my-5 flex gap-3">
        <Input placeholder="搜索任务" aria-label="搜索任务" />
        <Pick value={v} onChange={V} />
      </div>
      <div className="line">
        <span>交互走查</span>
        <Badge className="ml-auto" variant="secondary">
          {v}
        </Badge>
      </div>
      <Progress
        className="mt-3 mb-5"
        value={v === "已完成" ? 100 : v === "待处理" ? 0 : 64}
      />
      <label className="line dim">
        <Switch checked={sw} onCheckedChange={W} />
        自动同步进度
      </label>
    </div>
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow !text-blue-200">
            CECoder / Design System · Preview
          </div>
          <h1 className="mt-4 mb-3">
            一套组件，
            <br />
            两种设计工作流。
          </h1>
          <p>
            原型翻新保留业务，设计还原忠于画稿。用 Cecoder UI
            构建工序页面，接入统一的工作空间。
          </p>
          <div className="line mt-6">
            <Button
              className="bg-white text-slate-900 hover:bg-blue-50"
              onClick={() => go("start")}
            >
              第一次使用 <ArrowUpRight />
            </Button>
            <Button
              className="text-white bg-white/10 hover:bg-white/20"
              onClick={() => go("space")}
            >
              查看模板
            </Button>
          </div>
        </div>
        <Example />
      </section>
      <h2>从工作场景开始</h2>
      <div className="gridcards">
        {[
          [
            "transform",
            Workflow,
            "产品经理",
            "导入 HTML，查看实例对账，导出翻新草稿。",
          ],
          [
            "mastergo",
            ScanLine,
            "设计师",
            "读取 MasterGo 节点，逐模块核对视觉差异。",
          ],
          [
            "space",
            PanelsTopLeft,
            "工序开发",
            "保留工作空间双侧框架，仅替换中间内容。",
          ],
        ].map(([k, I, r, d]) => (
          <button className="panel tile" key={k} onClick={() => go('start/'+k)}>
            <div className="line dim">
              <I size={19} />
              {r}
              <ArrowUpRight className="ml-auto" size={16} />
            </div>
            <h2>{nav[k]}</h2>
            <p className="dim">{d}</p>
          </button>
        ))}
      </div>
      <h2>资产索引</h2>
      <div className="gridcards">
        {[
          ["71", "组件示例", "catalog"],
          ["295", "旧版变体条目", "catalog"],
          ["342", "源设计变量", "tokens"],
        ].map(([n, t, k]) => (
          <button key={t} className="panel tile line" onClick={() => go(k)}>
            <b className="text-2xl">{n}</b>
            {t}
            <ArrowUpRight size={16} className="ml-auto" />
          </button>
        ))}
      </div>
      <p className="dim mt-5">
        预览版 · 组件示例不代表全变体、业务事件或视觉回归已通过。
      </p>
    </>
  );
}
const stringify = (v) =>
  typeof v === "string" ? v : JSON.stringify(v, null, 2);
const zhLabel=k=>({"top": "顶部", "bottom": "底部", "default": "默认", "active": "激活", "info": "信息", "success": "成功", "warning": "警告", "error": "错误", "banner": "横幅", "hover": "悬停", "focus": "聚焦", "vertical": "垂直", "horizontal": "水平", "affix": "吸顶", "custom-option": "自定义选项", "custom-trigger": "自定义触发器", "disabled": "禁用", "selected": "已选中", "custom-separator": "自定义分隔符", "ellipsis": "省略", "current": "当前", "primary": "主要", "secondary": "次要", "outline": "描边", "dashed": "虚线", "text": "文字", "loading": "加载中", "multiple": "多选", "checkable": "可勾选", "with-path": "显示路径", "group": "分组", "controlled": "受控", "checked": "已勾选", "indeterminate": "半选", "expanded": "已展开", "preset": "预设", "date": "日期", "range": "范围", "month": "月份", "year": "年份", "week": "周", "quarter": "季度", "shortcuts": "快捷选项", "with-text": "带文字", "empty": "空状态", "no-footer": "无底栏", "click": "点击", "contextMenu": "右键菜单", "inline": "行内", "row": "行", "col": "列", "responsive-col": "响应式列", "line": "线型", "filled": "填充", "iconfont": "字体图标", "password": "密码", "clearable": "可清空", "textarea": "多行文本", "embed": "内嵌", "button": "按钮", "with-format": "格式化", "with-suffix": "带后缀", "side": "侧边", "mixed": "混合", "sider-collapsible": "可折叠侧栏", "sider-dark": "深色侧栏", "sider-light": "浅色侧栏", "with-icon": "带图标", "hoverable-off": "无悬停效果", "grid": "网格", "hoverable": "可悬停", "custom-prefix": "自定义前缀", "pop": "弹出", "collapse": "折叠", "dark": "深色", "light": "浅色", "normal": "常规", "simple": "简洁", "confirm": "确认", "back": "返回", "breadcrumb": "面包屑", "extra": "附加操作", "footer": "底栏", "size-changer": "切换每页数量", "jumper": "跳转", "total": "总数", "danger": "危险", "no-arrow": "无箭头", "circle": "圆形", "steps": "分步", "buffer": "缓冲", "half": "半星", "readonly": "只读", "character": "字符", "grading": "分级", "404": "404", "403": "403", "500": "500", "single": "单选", "search": "搜索", "remote": "远程搜索", "paragraph": "段落", "title": "标题", "avatar": "头像", "image": "图片", "custom": "自定义", "marks": "刻度", "tooltip": "文字提示", "with-split": "带分隔符", "dot": "圆点", "wrap": "包裹", "prefix-suffix": "前后缀", "count-up": "数字递增", "card": "卡片", "value-tone": "数值色调", "clickable": "可点击", "wait": "等待", "process": "进行中", "finish": "完成", "round": "圆角", "borderless": "无边框", "stripe": "斑马纹", "sortable": "可排序", "filterable": "可筛选", "fixed": "固定", "row-selection": "行选择", "tree": "树形", "virtualized": "虚拟滚动", "subtle": "弱强调", "capsule": "胶囊", "bordered": "带边框", "solid": "实底", "closable": "可关闭", "panel": "面板", "12hours": "十二小时制", "step": "步长", "custom-dot": "自定义节点", "pending": "待处理", "mini": "迷你", "one-way": "单向", "draggable": "可拖动", "strict": "严格模式", "drag": "拖拽", "picture-card": "图片卡片", "picture-list": "图片列表", "custom-request": "自定义请求", "dragging": "拖动中", "masked": "遮码"})[k]||k;
function Catalog({ slug }) {
  let [q, Q] = useState(""),
    r =
      routes.find((x) => x.slug === slug) ||
      routes.find((x) => x.slug === "button");
  return (
    <div className="catalog">
      <aside className="railnav">
        <Input
          placeholder="查找 71 个组件"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        {Object.entries(cats).map(([k, title]) => {
          let a = routes.filter(
            (x) =>
              x.category === k &&
              [x.name, x.label, x.slug, x.target, ...x.sem.aliases]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
          );
          return (
            a.length > 0 && (
              <div key={k}>
                <div className="eyebrow mt-5 mb-2 px-2">
                  {title} / {a.length}
                </div>
                {a.map((x) => (
                  <button
                    key={x.slug}
                    className={x === r ? "active" : ""}
                    onClick={() => go("catalog/" + x.slug)}
                  >
                    {x.label}
                    
                  </button>
                ))}
              </div>
            )
          );
        })}
      </aside>
      <article className="min-w-0">
        <div className="eyebrow mb-3">组件 / {cats[r.category]}</div>
        <h1>
          {r.label} 
        </h1>
        <p className="my-4">{r.sem.purpose}</p>
        <div className="line mb-4">
          <Badge variant="secondary">{r.kind}</Badge>
          <code>{r.target}</code>
          <a
            className="ml-auto text-primary"
            href={"../preview/component-" + r.slug + ".html"}
          >
            旧版参照 ↗
          </a>
        </div>
        {r.slug==='table'&&<RecordsDemo/>}
        <section key={r.slug} data-demo={r.slug}>
          {r.slug==='page-header'?<PageHeaderDemo/>:['tree','tree-select','transfer','cascader','upload'].includes(r.slug)?<div className="panel spec"><BusinessVariant key={r.slug} slug={r.slug} variant={r.slug==='tree-select'?'single':'default'}/></div>:['affix','back-top','timeline','steps','page-header'].includes(r.slug)?<div className="panel spec"><div className="c1 ce-nav-demo">{React.createElement(navigation[r.slug],{slug:r.slug,variant:({'back-top':'默认',affix:'top',timeline:'vertical',steps:'clickable','page-header':'back'})[r.slug]})}</div></div>:demos[officialName(r)]?<Preview name={officialName(r)}/>:<div className="panel spec"><div><Demo s={r.slug}/></div></div>}
        </section>
        <h2>迁移参照 · {r.variants.length} 个源变体</h2>
        <small>
          以下为旧版契约，不代表 Cecoder UI 同名属性。上方为新实现的代表态。
        </small>
        {r.variants.map((x) => (
          <div className="facts" key={x.name}>
            <b>{zhLabel(x.name)}</b>
            <div>
              {x.description}
              <p className="dim">{x.whenToUse}</p>
              {foundation[r.slug]?<FoundationVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:feedback[r.slug]?<FeedbackVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:structures[r.slug]?<StructureVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:navigation[r.slug]?<NavigationVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:inputs[r.slug]?<InputVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:displays[r.slug]?<DisplayVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:p1Controls[r.slug]?<P1Variant key={r.slug+x.name} slug={r.slug} variant={x.name}/>:(r.slug==='table'||x.name!==(r.slug==='tree-select'?'single':'default'))&&<BusinessVariant key={r.slug+x.name} slug={r.slug} variant={x.name}/>}
              {['button','input','select'].includes(r.slug)&&<div className="mt-3"><Variant key={r.slug+x.name} slug={r.slug} variant={x.name}/></div>}
            </div>
          </div>
        ))}
        <h2>状态与行为</h2>
        <div className="line mb-4">
          {r.states.map((x) => (
            <Badge variant="outline" key={x.name}>
              {zhLabel(x.name)}
            </Badge>
          ))}
        </div>
        {Object.entries({
          选型与反例: r.sem,
          尺寸与解剖: { sizes: r.sizes, anatomy: r.anatomy },
          交互与键盘: r.interaction,
          无障碍: r.a11y,
          状态明细: r.states,
          源变量依赖: r.tokensConsumed,
          组件完整契约: r,
        }).map(([k, v]) => (
          <details key={k}>
            <summary>{k}</summary>
            <pre>{stringify(v)}</pre>
          </details>
        ))}
      </article>
    </div>
  );
}
import TokenDoc from "./token-doc";
function Space() {
  const [example, E] = useState(false);
  let [src, S] = useState("");
  return (
    <>
      <h1>工作空间 · 公共模板</h1>
      <p className="dim my-4">
        基于 Cecoder 2.0 / #space · 1440 px：一级导航 60，二级栏 288，工序区
        692，助手 400。中栏自适应，两侧为演示外壳。
      </p>
      <div className="line mb-4">
        <Button asChild>
          <a href="space.html" target="_blank">
            打开原尺寸模板 ↗
          </a>
        </Button>
        <a href="space.html" download>
          下载空模板
        </a>
        <Input
          type="file"
          className="max-w-xs"
          accept=".html"
          aria-label="填入部门 HTML"
          onChange={async (e) => {
            let f = e.target.files[0];
            if (f) {
              S(await f.text());
              E(true);
            }
          }}
        />
        {src && (
          <Button variant="outline" onClick={() => E(!example)}>
            {example ? "清空" : "预览部门内容"}
          </Button>
        )}
      </div>
      <div className="border rounded-xl overflow-auto">
        <iframe
          key={String(example) + src.length}
          title="公共模板"
          src="space.html"
          width="1440"
          height="960"
          onLoad={(e) => {
            if (example)
              e.target.contentDocument.querySelector(
                "#process-slot iframe",
              ).srcdoc = src;
          }}
        />
      </div>
      <p className="mt-4">
        只放入可信的自包含 HTML。工序入口：#process-slot
        iframe；默认空白，不继承外壳样式。导航和 AI 服务未绑定生产系统。
      </p>
    </>
  );
}
import {MasterGoReview} from './mastergo-review';
import {RecordsDemo} from './records-demo';
import {PageHeaderDemo} from './page-header-demo';
function Guide({ mg }) {
  let list = mg
    ? [
        [
          "绑定设计稿",
          "在对话里提供带 page_id 的 MasterGo 链接，选择顶层 Frame。仅连接服务不代表已打开稿件。",
        ],
        [
          "拆分页面",
          "核对文件、页面、图层 ID 和画板尺寸。获取图层树、变量、组件库、原图，按区域确认布局和资源映射。",
        ],
        [
          "迁移到组件",
          "先识别组件实例和属性，再选官方组件、组合或扩展。保留目标画稿的间距、层级与资源。设计稿与系统冲突时单独记录并确认。",
        ],
        [
          "视觉验收",
          "固定字体、视口和 DPR，逐模块与原稿对比；复核 hover、focus、空错载与键盘操作。无真实稿件不得标为通过。",
        ],
      ]
    : [
        [
          "01 / 边界",
          "原型是业务依据，不是像素基线。设计稿才是还原路线的视觉依据。公共模板只替换中间工序。",
        ],
        [
          "02 / 实现",
          "React 19 + Tailwind 4 + Cecoder Base UI / Nova。新组件以 nova/ 为准，ui/ 仅用于兼容旧装配。官方为直接使用源组件，组合为多单元拼装，扩展为自建行为。保留旧库作为只读迁移参照。",
        ],
        [
          "03 / 翻新",
          "盘点源实例及隐藏状态，记录操作结果和权限；移除旧 CSS，按业务域分组重排；重新接线，不执行来源脚本。未识别项单独升级，不能整页降级。",
        ],
        [
          "04 / 放行",
          "所有源实例有唯一经验证的映射；业务流程、操作权限、组件交互、对比度及视觉比对通过。无数据、无截图和未测试均不能算通过。",
        ],
        [
          "05 / 已知限制",
          "当前支持静态 HTML 子集。动态 SPA、自定义控件、业务逻辑仍需人工适配；示例不等于生产实现。",
        ],
      ];
  return (
    <article className="doc max-w-3xl">
      <div className="eyebrow mb-3">
        {mg ? "Design to code" : "Release criteria"}
      </div>
      <h1>{mg ? "MasterGo → HTML" : "交付规范"}</h1>
      {mg && <MasterGoReview />}
      {list.map(([t, d]) => (
        <div className="border-b py-2" key={t}>
          <h2>{t}</h2>
          <p>{d}</p>
        </div>
      ))}
      <h2>交给 AI 的任务说明</h2>
      <pre>
        {mg
          ? "根据当前已确认的 MasterGo 画板，按 studio/WORKFLOW.md 分模块还原。输出节点映射、HTML、同尺寸截图和未解决差异。"
          : "使用 CECoder Studio 翻新我提供的 HTML。保留业务、数据和操作结果，不继承旧视觉。按源实例逐项对账。输出独立 HTML、映射表及未通过的测试。"}
      </pre>
      <div className="line mt-5">
        <a href="catalog.json" download>
          下载组件映射
        </a>
        <a href="../home.html">旧版首页 ↗</a>
        <a href="../tokens-visual.html">旧版变量 ↗</a>
        <a href="WORKFLOW.md" download>
          下载执行规范
        </a>
      </div>
      <h2>页面模式 · 旧版参照</h2>
      <div className="gridcards">
        {Object.entries({
          "list-page": "列表页",
          "detail-page": "详情页",
          "form-page": "表单页",
          dashboard: "看板",
          "config-page": "配置页",
          "result-page": "结果页",
          workbench: "工作台",
        }).map(([x, t]) => (
          <a
            key={x}
            className="panel tile"
            href={"../templates/" + x + "/index.html"}
          >
            {t} ↗
          </a>
        ))}
      </div>
    </article>
  );
}
function App() {
  const syncMappingTheme=()=>{
    const route=location.hash.slice(1).split('/')[0];
    document.documentElement.classList.toggle('ce-mapped-theme',route==='catalog'||route==='tokens');
    return location.hash.slice(1);
  };
  let [hash, H] = useState(syncMappingTheme),
    [dark, D] = useState(false);
  useEffect(() => {
    window.onhashchange = () => {
      H(syncMappingTheme());
      scrollTo(0, 0);
    };
  }, []);
  let [k, slug] = hash.split("/");
  if (!nav[k]) k = "home";
  return (
    <>
      <header className="top">
        <button className="brand" onClick={() => go("home")}>
          <Box className="mark size-8" />
          CECoder
        </button>
        <nav className="nav">
          {Object.entries(nav).map(([id, t]) => (
            <button
              key={id}
              className={k === id ? "on" : ""}
              onClick={() => go(id)}
            >
              {t}
            </button>
          ))}
        </nav>
        <Button
          size="icon"
          variant="ghost"
          className="ml-auto"
          aria-label="切换主题"
          onClick={() => {
            D(!dark);
            document.documentElement.classList.toggle("dark");
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </Button>
      </header>
      <main className="page">
        {
          {
            start: <Start mode={slug} />,
            home: <Home />,
            nova: <Gallery slug={slug}/>,
            catalog: <Catalog slug={slug} />,
            tokens: <TokenDoc dark={dark} setDark={d=>{document.documentElement.classList.toggle("dark",d);D(d)}} />,
            space: <Space />,
            transform: <Transform />,
            mastergo: <Guide mg />,
            guide: <Guide />,
          }[k]
        }
      </main>
    </>
  );
}
const payload = document.getElementById("payload");
createRoot(document.getElementById("root")).render(
  <TooltipProvider>
    {payload ? <Render data={JSON.parse(payload.textContent)} /> : <App />}
    <Toaster position="top-right" offset={20} mobileOffset={12} />
  </TooltipProvider>,
);
