import React,{useRef,useState} from 'react'
import {Button} from './nova/button'
import tokens from './fixtures/test-workbench-prd/colors_and_type.css' with {type:'text'}
import components from './fixtures/test-workbench-prd/components.css' with {type:'text'}
import {captureLayout} from './renovation-layout.mjs'
import {pageEvidence} from './page-layout.mjs'

// Fixed srcdoc only. Never parse a supplied HTML string in a live frame.
const blank=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">`
const allowed=new Set('main header footer aside section article nav address div p span ul ol li dl dt dd h1 h2 h3 h4 h5 h6 form fieldset legend label input select option optgroup textarea button a small strong b i em sup sub u pre code br hr wbr blockquote q s del ins time mark kbd abbr figure figcaption table thead tbody tfoot th td tr caption col colgroup img details summary progress meter dialog svg path circle rect ellipse line polyline polygon g'.split(' '))
const keep=new Set('id class style role title type placeholder checked disabled selected multiple readonly required hidden open width height colspan rowspan alt dir lang viewBox fill stroke stroke-width stroke-linejoin stroke-linecap d x y x1 x2 y1 y2 r rx ry cx cy points transform opacity'.split(' '))
function sheet(doc,css){const el=doc.createElement('style');el.textContent=css;doc.head.append(el)}
// Parse without attaching any original sheet. Keep only local style declarations.
function localDeclarations(style){
 const out=[]
 for(const prop of ['gap','padding','margin','flex','border','background','grid-template','overflow','place-items',...style]){
  const v=style.getPropertyValue(prop)
  if(!v||/[\\@{}]|url\s*\(|image\s*\(|image-set\s*\(|src\s*\(|paint\s*\(|element\s*\(|:\/\//i.test(v)||v.includes('/*'))continue
  if(prop==='content'||prop==='cursor'||prop==='behavior'||!/^[-\w]+$/.test(prop))continue
  out.push(`${prop}:${v}${style.getPropertyPriority(prop)?'!important':''}`)
 }
 return out.join(';')
}
function localSheet(css){
 const sheet=new CSSStyleSheet();sheet.replaceSync(css)
 function rules(list){return Array.from(list,r=>{
  if(r instanceof CSSMediaRule&&/^[\w\s():.,-]+$/.test(r.conditionText))return `@media ${r.conditionText}{${rules(r.cssRules)}}`
  if(!(r instanceof CSSStyleRule)||/[{}@\\]/.test(r.selectorText))return ''
  return `${r.selectorText}{${localDeclarations(r.style)}}`
 }).join('\n')}
 return rules(sheet.cssRules)
}
function copy(node,doc,after=false){
 if(node.nodeType===3)return doc.createTextNode(node.data)
 if(node.nodeType!==1)return null
 const t=node.localName
 if(!allowed.has(t))return null
 const el=node.namespaceURI==='http://www.w3.org/2000/svg'?doc.createElementNS(node.namespaceURI,t):doc.createElement(t)
 for(const {name,value} of node.attributes){
  if(name==='style')el.style.cssText=localDeclarations(node.style)
  else if(['fill','stroke'].includes(name)&&!/^[\w#.,% ()-]+$/.test(value))continue
  else if(keep.has(name)||/^(aria-|data-)/.test(name))el.setAttribute(name,value)
  if(t==='img'&&name==='src'&&/^data:image\/(png|gif|webp|jpeg);base64,/i.test(value))el.src=value
 }
 if(t==='input'&&!['password','file','hidden','image'].includes(node.type)){el.value=node.value;el.checked=node.checked}
 for(const child of node.childNodes){const next=copy(child,doc,after);if(next)el.append(next)}
 if(t==='textarea')el.value=node.value
 if(t==='select')el.selectedIndex=node.selectedIndex
 return el
}
function buildFrames(before,after,source,root,data){
 const template=document.createElement('template');template.innerHTML=source
 const fragment=template.content,layout=captureLayout(fragment,[])
 for(const n of fragment.querySelectorAll('*')){
  n.removeAttribute('data-q-ref');const item={};layout.bind(n,item);if(item.layoutId)n.dataset.qRef=item.layoutId
 }
 for(const n of fragment.querySelectorAll('style,link[rel~=stylesheet]')){
  if(n.closest('svg'))continue
  const file=n.getAttribute('href')?.replace(/^\.\//,'');const css=n.localName==='style'?n.textContent:file==='components.css'?components:file==='colors_and_type.css'?tokens:''
  if(css&&(!n.media||/^[\w\s():.,-]+$/.test(n.media)))sheet(before,localSheet(n.media?`@media ${n.media}{${css}}`:css))
 }
 for(const n of fragment.childNodes){const el=copy(n,before);if(el)before.body.append(el)}
 sheet(after,document.getElementById('ce-studio-theme').textContent);after.documentElement.classList.toggle('dark',document.documentElement.classList.contains('dark'))
 const viewport=after.createElement('div'),stage=after.createElement('div');viewport.className='ce-viewport ce-export';stage.className='ce-stage';viewport.append(stage);after.body.append(viewport)
 if(data.layout&&!data.structureOnly)sheet(after,data.layout.css)
 stage.append(copy(root,after,true))
 for(const doc of [before,after]){sheet(doc,'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}');doc.body.inert=true}
 return fragment
}
const norm=s=>s.replace(/\s+/g,' ').trim()
function textCheck(fragment,root,data){
 const walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT),expected=new Map(),options=[]
 function visit(nodes){for(const x of nodes){if(x.options)options.push(...x.options.map(o=>o[0]));if(x.kids)visit(x.kids)}}visit(data.tree)
 let n,total=0,merged=0
 while((n=walker.nextNode())){
   if(n.parentElement?.closest('style,script,noscript,template,title,svg,option,textarea'))continue
   const str=norm(n.data);if(!str)continue
   if(str==='×'&&n.parentElement?.matches('button.cecoder-tabs-tab-close-btn'))merged++
   const key=str==='‹'?'上一页':str==='›'?'下一页':str
   total++;if(!expected.has(key))expected.set(key,{first:total,count:0});expected.get(key).count++
 }
 const output=norm(root.textContent),missing=[]
 for(const [key,{first,count}] of expected){let pos=0,found=0;while(found<count){const i=output.indexOf(key,pos);if(i===-1)break;pos=i+key.length;found++}if(found<count)missing.push({textIndex:first,short:count-found})}
 const sourceOptions=Array.from(fragment.querySelectorAll('option'),o=>o.label)
 return {total,missing,expectedClose:merged,independentClose:root.querySelectorAll('button[data-file-close]:not(:disabled)').length,options:sourceOptions.length,optionMismatch:JSON.stringify(sourceOptions)!==JSON.stringify(options),filtered:data.content.icons.filter(x=>x.filtered).length}
}
function dimensions(before,after,data){
 const expected=new Set(),unpaired=[]
 function visit(nodes){for(const x of nodes){if(x.layoutId&&!x.id&&!x.media)expected.add(String(x.layoutId));if(x.kids)visit(x.kids)}}visit(data.tree)
 const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}
 const nodes=[]
 for(const src of before.querySelectorAll('body [data-q-ref]')){
  const id=src.dataset.qRef,dst=after.querySelector(`[data-geo="${id}"]`)
  if(!expected.has(id)||!src.matches('div,header,main,aside,nav,section,article,footer,ul,ol,form'))continue
  let depth=0;for(let parent=src.parentElement;parent&&parent!==before.body;parent=parent.parentElement)depth++
  if(depth>2)continue
  if(!dst){if(rect(src)[2])unpaired.push(id);continue}
  const a=rect(src),b=rect(dst);if(!a[2]&&!b[2])continue
  const delta=b.map((v,i)=>v-a[i]);const outside=a[0]+a[2]-before.documentElement.clientWidth
  const note=outside>0&&b[2]>0&&b[0]>=0&&b[0]+b[2]<=after.documentElement.clientWidth?`原型右侧越界 ${outside} px，翻新后已收回视口，请确认内容可达`:undefined
  nodes.push({id,note,region:src.closest('header,aside,main,footer,nav')?.localName||'body',tag:src.localName,before:a,after:b,delta,peak:Math.max(...delta.map(Math.abs))})
 }
 const stage=after.querySelector('.ce-stage'),overflow=Math.max(0,stage.scrollWidth-stage.clientWidth)
 return {nodes,unpaired,overflow,threshold:2,drift:nodes.filter(x=>x.peak>2).sort((a,b)=>b.peak-a.peak)}
}
function styleCheck(root){
 const styles=[],tokens=new Set(),bad=new Set()
 for(const [index,el] of [root,...root.querySelectorAll('*')].entries()){
  const css=getComputedStyle(el)
  for(const prop of el.style){const v=el.style.getPropertyValue(prop)
   if(prop.startsWith('--'))continue
   if(/color|background|shadow|border|fill|stroke/.test(prop)&&/(#[\da-f]{3,8}\b|(?:rgb|hsl|oklch)a?\(|^(?:red|blue|black|white|green)$)/i.test(v))styles.push({index,prop})
   for(const m of v.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)){tokens.add(m[1]);if(!css.getPropertyValue(m[1]).trim())bad.add(m[1])}
  }
 }
 for(const key of ['--background','--foreground','--primary','--border','--radius']){tokens.add(key);if(!getComputedStyle(root).getPropertyValue(key).trim())bad.add(key)}
 return {hardcoded:styles,checked:tokens.size,unresolved:[...bad]}
}
function inspectFrames(before,after,fragment,root,data,width,structure){
 const layout=dimensions(before,after,data),text=textCheck(fragment,root,data),style=styleCheck(root)
 const flows=data.interactions||[],pending=flows.filter(x=>x.reason),script=!!fragment.querySelector('script'),unbound=Array.from(fragment.querySelectorAll('button')).filter(x=>!x.closest('[hidden],[style*="display:none"],[style*="display: none"],form,[data-component=tabs],[data-component=collapse],[data-component=message],[data-component=pagination]')&&!x.matches('[data-open-target],[aria-controls],[disabled],[data-close]')).length
 const issues=structure.issues.map(s=>s.split('：')[0]),blocked=issues.length>0
 const contentRisk=text.missing.length||text.optionMismatch||text.filtered||data.content.unhandled||data.risks.some(x=>x.includes('未移植')&&!x.startsWith('script'))
 const nativeCount=structure.proof?.items.filter(x=>x.route==='原生适配').length||0
 const notes=data.layout?.notes.length||0
 const checks=[
  ['组件结构',blocked?'阻断':nativeCount||data.dormantControls?'复核':'通过',`${data.rows.length} 个候选 · ${issues.length} 项异常 · ${nativeCount} 个原生适配 · ${data.dormantControls||0} 个未激活控件`],
  ['布局偏差',!layout.nodes.length?'未测':layout.drift.length||layout.overflow>2||notes||layout.unpaired.length?'复核':'通过',`${layout.nodes.length} 个浅层锚点 · ${layout.unpaired.length} 个未配对 · ${layout.drift.length} 处超 2 px · 横溢 ${layout.overflow} px · ${notes} 条布局提示`],
  ['内容保留',contentRisk?'复核':'通过',`${text.total} 段静态文字 · ${text.missing.length} 组疑似缺失 · ${text.options} 项选项${text.optionMismatch?'（不一致）':''} · ${text.filtered} 个图标有过滤`],
  ['交互绑定',pending.length||script||unbound||flows.some(x=>x.manual)||text.expectedClose!==text.independentClose?'复核':flows.length||text.expectedClose?'通过':'未测',`${flows.filter(x=>!x.reason&&!x.manual).length} 组声明式绑定 · ${flows.filter(x=>x.manual).length} 组补录预览${text.expectedClose?' · 独立关闭 '+text.independentClose+'/'+text.expectedClose:''} · ${pending.length} 组待绑定 · ${unbound} 个未确认按钮${script?' · 脚本未执行':''}`],
  ['设计变量',style.unresolved.length||style.hardcoded.length?'复核':'通过',`${style.checked} 个变量 · ${style.unresolved.length} 个未解析 · ${style.hardcoded.length} 处行内颜色字面值`]
 ].map(([name,state,detail])=>({name,state,detail}))
 if(data.reflow){
  const proof=pageEvidence(after.getElementById('rendered'));layout.page={...proof,kind:data.page.kind}
  checks[1]={name:'页面重构',state:!proof.visibleRegions?'未测':layout.overflow>2||proof.cramped||proof.overflow.length||notes||layout.unpaired.length?'复核':'通过',detail:`${data.page.kind} · 主区 ${proof.usableWidth} px${proof.cramped?'（过窄）':''} · ${proof.visibleRegions} 个可见区域 · 画布横溢 ${layout.overflow} px · ${proof.overflow.length} 处区域溢出 · ${layout.drift.length} 处原型位置差异仅供参考`}
 }
 return {version:'P4-C',at:new Date().toISOString(),width,height:900,verdict:blocked?'阻断':checks.every(x=>x.state==='通过')?'自动检查通过':'待人工复核',checks,issues,layout,text,style,pending:pending.map(x=>({key:x.key,type:x.type,reason:x.reason})),scope:'当前静态快照；不代表全页像素一致、交互实测或全部样式合规。'}
}
function Frame({title,onReady}){
 const host=useRef(null)
 return <div className="ce-q-view"><b>{title}</b><div ref={host} className="ce-q-window"><iframe title={title} tabIndex={-1} sandbox="allow-same-origin" srcDoc={blank} onLoad={e=>onReady(e.currentTarget)}/></div></div>
}
import {PixelReview} from './pixel-review'
export function Quality({data,source,width,check,download}){
 const [pixels,record]=useState(null)
 const [run,start]=useState(0),[report,set]=useState(null),[error,fail]=useState(''),frames=useRef([]),[zoom,scale]=useState(0)
 const w=width||document.querySelector('.ce-preview .ce-stage')?.clientWidth||1440
 function ready(index,frame){
  frames.current[index]=frame;if(!frames.current[0]||!frames.current[1])return
  const pair=frames.current
  try{
   const [before,after]=pair.map(x=>x.contentDocument),root=document.getElementById('rendered')
   for(const f of pair){f.style.width=w+'px';f.style.height='900px'}
   const fragment=buildFrames(before,after,source,root,data),result=inspectFrames(before,after,fragment,root,data,w,check())
   set(result)
  }catch{fail('对照未完成，请重新检查。未生成验收结论。')}
 }
 const section=useRef(null)
 React.useLayoutEffect(()=>{
  if(!run)return
  const size=()=>{for(const f of frames.current){if(!f?.isConnected)continue;const host=f.parentElement,k=zoom||Math.min(1,host.clientWidth/w);f.style.transform=`scale(${k})`;host.style.height=(zoom?520:Math.ceil(900*k)+2)+'px'}}
  const obs=new ResizeObserver(size);obs.observe(section.current);size();return ()=>obs.disconnect()
 },[report,run,zoom,w])
 return <section ref={section} className="panel ce-quality my-3" aria-label="质量验收">
  <div className="line"><b>翻新质量验收</b><Button type="button" onClick={()=>{frames.current=[];record(null);set(null);fail('');start(run+1)}}>{run?'重新检查':'对照并检查'}</Button>
  {report&&<><Button variant="outline" onClick={()=>download('quality-report.json',JSON.stringify({...report,pixels:pixels??'未测'},null,2))}>下载验收报告</Button><strong data-state={report.verdict}>{report.verdict}</strong></>}</div>
  <p className="dim">独立于草稿导出。仅对照当前静态快照，页面操作后请重新检查。原型不执行脚本，不加载外部资源。</p>
  {error&&<p role="alert">{error}</p>}
  {!!run&&<><div className="line"><span>{w} × 900 px</span><Button variant="outline" onClick={()=>scale(zoom?0:1)}>{zoom?'适应宽度':'原始尺寸'}</Button></div>
   <div className="ce-q-pair" key={run}><Frame title="翻新前 · 静态原型" onReady={f=>ready(0,f)}/><Frame title="翻新后 · 当前快照" onReady={f=>ready(1,f)}/></div></>}
  {report&&<><PixelReview width={report.width} onResult={record}/><div className="ce-q-list">{report.checks.map(x=><div key={x.name}><b>{x.name}</b><strong data-state={x.state}>{x.state}</strong><span>{x.detail}</span></div>)}</div>
   <details><summary>查看差异明细 · 坐标与尺寸按 px 取整</summary>
   {report.layout.unpaired.map(id=><p key={id}>未配对布局节点 #{id}</p>)}
   {report.style.hardcoded.slice(0,20).map((x,i)=><p key={i}>渲染节点 #{x.index} · {x.prop} 使用颜色字面值</p>)}
   {report.layout.drift.slice(0,20).map(x=><p key={x.id}>{x.region} / {x.tag} #{x.id} · X / Y / 宽 / 高：{x.before.join(' / ')} → {x.after.join(' / ')}{x.note&&' · '+x.note}</p>)}
   {report.text.missing.slice(0,20).map(x=><p key={x.textIndex}>源文本 #{x.textIndex} · 少 {x.short} 处</p>)}
   {report.style.unresolved.map(x=><p key={x}>未解析变量 {x}</p>)}
   {report.pending.map(x=><p key={x.key}>{x.key} · {x.type} · {x.reason}</p>)}
   {report.issues.length>0&&<p>{[...new Set(report.issues)].join('、')}</p>}
   <p className="dim">布局只测前三层可配对容器。文字按规范化片段查找，重复、动态或折叠内容需人工核对。变量只检查核心变量和行内样式。完整数据见报告。</p></details></>}
 </section>
}
