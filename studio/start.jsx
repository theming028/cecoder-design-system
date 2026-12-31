import React, {useState, useRef} from 'react';
import {Button,Textarea,Input} from './.generated.js';
import {Copy,ArrowUpRight,Check,FileCode,PanelsTopLeft,PenTool,FileText} from 'lucide-react';
import {toast} from 'sonner';
import prdExample from './prd-example.json';
import {planPRD} from './prd-plan.mjs';
import {sample,download} from './transform';
import {studioRules} from '../router.json';
const flows={
 transform:{icon:FileCode,title:'翻新已有原型',who:'产品经理 · HTML',link:'打开翻新示例',need:'脱敏后的 HTML。若页面依赖其他文件，附完整资源目录和关键操作录屏或说明。',label:'原型文件名',hint:'例如：任务列表.html',example:['工序分配.html','输入任务名称，选设计部，勾选同步通知。名称为空时阻止提交；仅模拟提交。'],task:'按保真换件迁移。原型是业务、布局与视觉基准。保留容器、间距、样式、滚动、断点与业务行为，不套版或重排。逐个盘点可见及隐藏控件、弹层和状态，在原位替换真实 Nova 组件；组件外样式保留，替换后重新核对业务事件。按相同视口、DPR、状态对照，执行 studio/fidelity.mjs；无等价组件或无法验证的实例逐项阻断，不只换颜色或贴标记。',result:'独立 HTML、源控件与新组件对照清单、交互测试结果和未解决项',checks:['按钮、输入框、下拉和弹层逐个对照，没有漏换或只改颜色。','实际执行主流程，核对输入值、校验、提交结果与原型一致。','测试空数据、报错、禁用和键盘操作，确认旧样式没有残留。'],fix:'请保留已经通过的区域。对照源清单逐项列出仍沿用原视觉的实例，替换组件结构并重测业务行为，不要只添加 CSS。'},
 fresh:{icon:FileText,title:'从需求新建页面',who:'产品经理 · PRD',need:'一段需求或 PRD，说明给谁用、要完成什么、哪些数据需要展示。',label:'需求文件名或页面名称',hint:'例如：工序审批列表',example:['工序审批列表','部门负责人可按状态筛选，查看详情后通过或驳回；驳回必填理由。用模拟数据。'],task:'先列角色、主任务和字段。每个动作写清权限、校验、结果和失败恢复；影响流程的缺口先问。按主任务选一种页面骨架，明确主操作和可折叠内容。按照 CECoder Studio 主题和 Cecoder UI 实例化组件，主次操作分明。模拟数据需显式标注，未经确认不得新增业务规则。只读列表或单级审批按 P5-D 自行整理清单并用 studio/prd.mjs 预检和生成；不适用时按需求定制。',result:'可操作 HTML、需求与组件映射、关键状态和待确认项',checks:['主任务明显，字段和角色权限与需求一致。','走完主操作并测试校验、空态、失败和恢复。','模拟结果与真实业务已标明，未新增未确认的规则。'],fix:'按原需求逐条核对缺失的字段、权限和状态，只补缺口并重新验证。'},
 mastergo:{icon:PenTool,title:'还原高保真设计稿',who:'设计师 · MasterGo',link:'查看还原规则',need:'有访问权限的 MasterGo 页面链接（含 page_id）、目标画板名及交互说明。先在 AI 工作区连接 MasterGo。',label:'设计稿链接与画板名称',hint:'粘贴真实链接，并写明要还原的 Frame',task:'先确认 MasterGo 文件、页面和目标画板，读取图层、组件、变量、字体、资源与参考图。缺少权限或未绑定目标时先停下询问。核对 ready、documentId、documentPageId 和选中 Frame。先提交 PLAN.md 和组件映射等我确认，再整理 COMPONENTS.md 和 mastergo-plan.json，保持原稿布局和风格，逐实例替换真实 Nova 组件。记录组件外布局、同帧差异和交互证据，执行 studio/fidelity.mjs；正式视觉审计按 P4-D 执行 audit.mjs。设计系统与原稿冲突时列出差异让我确认。按原尺寸、同 DPR 截图比对并修正。',result:'HTML、节点到组件映射、同尺寸对比图和残余差异',checks:['文件、画板、字体与视口匹配。','逐模块对照原稿，确认间距、图标、层级与状态。','真实控件可操作；未定义状态单列，不能用整页图片代替。'],fix:'请按同一画板尺寸重新截图，仅修复偏差区域。给出节点、目标值、当前值和修复后证据。'},
 space:{icon:PanelsTopLeft,title:'接入公共工作空间',who:'业务部门 · 工序页',link:'打开公共模板',need:'可信的部门单页 HTML，样式和脚本应内嵌；准备一条最重要的操作路径。',label:'部门页面文件名',hint:'例如：测试执行.html',example:['测试执行.html','左侧和 AI 助手保持不变。中间显示测试用例，点击执行后可查看结果。'],task:'以 studio/space.html 为公共外壳，只装配 #process-slot iframe。用 studio/mount.mjs 从独立部门 HTML 生成新文件，不修改原模板、左侧导航、右侧助手或全局样式。检查 1440px 下中栏 692px，并验证拖动右栏后内容可用。不得伪造真实服务。',result:'独立工序页、装配后的完整 HTML 和尺寸、交互检查记录',checks:['在相同视口下两侧与原模板一致。','中间页面可独立滚动，弹层不遮挡两侧，调整宽度后可操作。','关键业务可走通，演示外壳与生产服务边界明确。'],fix:'只修复工序插槽内部的溢出、滚动和样式冲突，禁止修改外壳。重新核对两侧尺寸。'}
};
function CopyBlock({text,label}){
 const ref=useRef(null);
 async function copy(){try{await navigator.clipboard.writeText(text);toast.success('已复制，请粘贴到能读取项目文件的 AI 对话中')}catch{const r=document.createRange();r.selectNodeContents(ref.current);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);toast('已选中文字，请按 Ctrl+C 或 ⌘C')}}
 return <div className="mt-3"><pre ref={ref} className="select-text">{text}</pre><Button onClick={copy} className="mt-3"><Copy/>{label}</Button></div>
}
import {PatternPicker,patternInstruction} from './pattern-picker';
function BriefCheck(){
 const [status,report]=useState('');const seq=useRef(0)
 async function check(e){const file=e.target.files?.[0],v=++seq.current;if(!file)return;e.target.value='';report('');try{if(file.size>2097152)throw Error();const plan=planPRD(JSON.parse(await file.text()));if(v===seq.current)report(plan.issues?.join('；')||`清单可生成 · ${plan.role} · ${plan.fields.length} 个字段 · ${plan.actions.join(' / ')||'无查看权限'} · 尚未验收页面`)}catch{if(v===seq.current)report('请提供 2 MB 以内的有效需求 JSON')}}
 return <details className="panel my-3"><summary className="cursor-pointer">需求清单预检 · 只读列表 / 单级审批</summary><p className="dim my-2">直接把 PRD 发给 AI 即可。这里可选检查 AI 整理的清单，仅在本地读取。</p><div className="line"><Button variant="outline" onClick={()=>download('需求示例.json',JSON.stringify(prdExample,null,2))}>下载审批示例</Button><Input type="file" aria-label="检查需求清单" accept=".json" onChange={check}/></div><p role="status">{status}</p></details>
}
import {Upgrade} from './upgrade'
export default function Start({mode}){
 return mode==='upgrade'?<Upgrade/>:<StartForm mode={mode}/>
}
function StartForm({mode}){
 const [layouts,setLayouts]=useState({});
 const key=Object.hasOwn(flows,mode)?mode:'transform',f=flows[key];
 const [values,set]=useState({}),[checks,tick]=useState({});const [name='',note='']=values[key]||[];
 const change=(a,b)=>{set({...values,[key]:[a,b]});tick({...checks,[key]:[]})};const done=checks[key]||[];
 const allowPatterns=key==='fresh',layout=layouts[key]||{id:'',width:692};
 const route=studioRules.find(r=>r.start===key).id
 const [short,shorten]=useState(false)
 const recognition=['transform','mastergo'].includes(key)?`先按实例 ID 盘点，运行 node studio/context.mjs ${route} --nodes nodes.json --compact，按实际行为核实候选，列出待确认项。无法运行时按 SKILL.md 手工比对。\n`:''
 const compact=`请使用 CECoder Studio，${f.title}。先读 SKILL.md 和 router.json，按 ${route} 路线执行，按需用 node studio/context.mjs ${route} 查规范。\n${recognition}材料：${name.trim()||'随消息提供，缺少时先问'}。${note.trim()?'\n要求：'+note.trim():''}\n${key==='mastergo'?'先核对画板、权限与资源，提交计划和组件映射等我确认。锁定原画板布局与风格，仅原位替换所有组件。':key==='space'?'仅装配已确认可信的独立页面，保留公共框架。':key==='transform'?'锁定原型布局与风格、保留业务，只在原位逐实例替换真实组件，不只换样式。':'先确认角色、字段、操作和权限，不编造业务规则。'}${allowPatterns?patternInstruction(layout):''}\n使用 Studio 字体与 Nova 组件；按指定范围交付；保真换件不换框架，只有明确要求才另存装配版。另存，不上传或提交业务数据。交付：${f.result}。未验证项单列。`
 const prompt=`请使用 CECoder Design System Studio，${f.title}。\n输入：${name.trim()||'本次随消息提供的材料（如未收到请先向我索取）'}。\n${note.trim()?'业务要求：'+note.trim()+'\n':''}先读设计系统根目录 SKILL.md 和 router.json，按 ${studioRules.find(r=>r.start===key).id} 路线读取所需规范。若无法访问文件，请说明缺少什么，不要凭印象套用。\n${f.task}\n${recognition}${allowPatterns?patternInstruction(layout)+'\n':''}统一使用 Studio --ce-font 和 Nova 组件。按需用 node studio/page.mjs --list 查询具名组件，不解析编译包。保真换件优先按工作流使用 --slots 原位挂载或按原布局组合，正式审计须传保真对账及视口状态 ID。保真换件保留源框架，只有明确要求才按 P4-E 另存装配版。\n请另存新文件，不覆盖原件，不向生产系统提交数据。交付：${f.result}。逐条报告已验证、未验证和需要我确认的事项。`;
 return <><div className="eyebrow mb-2">Quick start / CECoder Studio</div><h1>你手上有什么材料？</h1><p className="dim my-3">解压使用版 → 用 AI 打开解压后的整个文件夹 → 选择下方场景，复制任务说明，连同材料一起发送。无需安装开发工具即可浏览。</p>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(flows).map(([k,x])=><button key={k} aria-pressed={key===k} className={'panel tile '+(key===k?'!border-primary !bg-accent':'')} onClick={()=>location.hash='start/'+k}><div className="line mb-3"><x.icon size={19}/><small>{x.who}</small>{key===k&&<Check size={16} className="ml-auto"/>}</div><strong>{x.title}</strong></button>)}</div>
 {key==='transform'&&<section className="my-5 rounded-xl bg-muted p-5"><strong>想把 AI 生成的 HTML 做成高保真页面？</strong><p className="dim my-2">保留业务流程，按 CECoder 重新设计视觉。可以导入自己的 HTML，也可以先体验审批案例。下方的原位换件适合已定稿、需要锁定原样式的页面。</p><div className="line"><Button onClick={()=>location.hash='start/upgrade'}>HTML 高保真翻新 <ArrowUpRight/></Button><Button variant="outline" onClick={()=>location.hash='transform'}>打开翻新示例</Button><Button variant="outline" onClick={()=>download('工序分配.html','<!doctype html><meta charset="UTF-8">'+sample)}>下载示例原型</Button></div></section>}
 {key==='fresh'&&<BriefCheck/>}
 {allowPatterns&&<PatternPicker value={layout} onChange={v=>{setLayouts({...layouts,[key]:v});tick({...checks,[key]:[]})}}/>}
 <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"><article className="min-w-0"><h2>01　准备材料</h2><p>{f.need}</p><p className="dim mt-2">让 AI 确认能读到根目录 SKILL.md，并能运行 Node.js。只打开本页可以浏览示例、复制任务说明，但不会连接 AI、上传附件或生成页面。正式自动审计不随使用版提供。</p>{key==='mastergo'&&<p className="dim mt-2">右栏打开设计链接不等于已连接实时画布。若读不到目标图层，先确认当前对话已绑定画板；不要用旧 HTML 或整页截图冒充读取结果。</p>}{f.link&&key!=='transform'&&<Button variant="outline" className="mt-3" onClick={()=>location.hash=key}>{f.link}<ArrowUpRight/></Button>}
 <h2>02　生成任务说明</h2><div className="grid gap-3"><label>{f.label}<Input value={name} onChange={e=>change(e.target.value,note)} className="mt-2" placeholder={f.hint}/></label><label>必须保留的操作或限制<Textarea className="mt-2" value={note} onChange={e=>change(name,e.target.value)} placeholder="例如：驳回必须填写理由，不改变原审批权限。"/></label>{f.example&&<button className="text-primary text-left w-fit" onClick={()=>change(...f.example)}>填入示例要求</button>}</div><label className="flex gap-2 items-center mt-3"><input type="checkbox" checked={short} onChange={e=>shorten(e.target.checked)}/>精简说明（仅当 AI 能读取完整文件夹时使用）</label><CopyBlock text={short?compact:prompt} label="复制任务说明"/><p className="dim mt-2">上面只生成文字，不会上传附件。复制后与材料一起发送给 AI。</p></article>
 <aside className="min-w-0"><h2>03　收到结果后怎么验收？</h2><div className="panel"><b>应收到：{f.result}</b><div className="my-4 border-t"/>{f.checks.map((t,i)=><label key={i} className="flex gap-3 my-4 items-start"><input className="mt-1 accent-primary" type="checkbox" checked={done.includes(i)} onChange={()=>tick({...checks,[key]:done.includes(i)?done.filter(x=>x!==i):[...done,i]})}/>{t}</label>)}<small>人工自查 {done.length} / 3 · 刷新后重置，不代表系统签核</small></div>
 <h2>结果不符合预期？</h2><p className="dim">附上问题截图，写明操作步骤、当前结果和预期结果，再发下面这段话。</p><CopyBlock text={f.fix+' 请另存修订版，列出改动范围及未验证项。'} label="复制返修说明"/></aside></div></>
}
