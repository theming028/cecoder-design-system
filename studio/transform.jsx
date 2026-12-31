import React, { useState } from "react";
import * as U from "./controls";
import {navigation,overlayMapping,NavigationDraft} from './renovation-navigation';
import {ClearField,ChoiceField} from './renovation-fields';
import { infer, slugOf } from './renovation-rules.mjs';
import {mappingProof,constraints} from './mapping-proof.mjs';
import {decide} from './design-decision.mjs';
import {pagePlan,pageSample} from './page-layout.mjs';
import registry from './renovation-registry.json';
const index = new Map(registry.entries.map(x=>[x.slug+'/'+x.variant,x]));
const draftCount = registry.entries.filter(x=>x.mode==='draft').length;
import { toast } from "sonner";
import { Alert } from './nova/alert';
import { BusinessDraft, CompositeAction, CompositeCheckbox, CompositeBody, SortHead, SortBody } from './renovation-view';
import { prepare, composite } from './renovation-composite.mjs';
import { Quality } from './renovation-quality';
import { bindings, interactionSample, Overlay, fieldInfo, overlayControl, Results } from './renovation-actions';
import { contentTracker, formats, mediaNode, localImage, mediaIssues } from './renovation-content';
import { captureLayout } from './renovation-layout.mjs';
function readChoices(n,item){
 item.options=Array.from(n.options,o=>[o.label,o.value,o.disabled||!!o.closest('optgroup[disabled]')]);
 item.idx=n.selectedIndex;
 item.selected=Array.from(n.selectedOptions,o=>o.index);
 item.groups=Array.from(n.children,g=>g.localName==='option'?{label:null,indices:[g.index]}:{label:g.label,indices:Array.from(g.querySelectorAll('option'),o=>o.index)});
}
export const sample = `<h1>工序分配</h1><form><label>任务名称<input name="name" required placeholder="输入名称"></label><label>部门<select name="team"><option value="dev">开发部</option><option value="ux">设计部</option></select></label><label><input type="checkbox" name="notify"> 同步通知</label><button>确认分配</button></form>`;
const layoutSample=`<style>
:root{--space:16px}
.workspace{display:grid;grid-template-columns:200px minmax(0,1fr) 260px;gap:var(--space);padding:20px;align-items:start}
.workspace section{display:grid;gap:12px;padding:16px}
.actions{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
@media(max-width:1180px){.workspace{grid-template-columns:200px minmax(0,1fr)}.notes{grid-column:1/-1}}
@media(max-width:880px){.workspace{grid-template-columns:1fr}}
</style>
<div class="workspace">
<section data-component="card" data-variant="default"><strong>任务队列</strong><p>登录体验优化</p><p>权限申请流程</p></section>
<section data-component="card" data-variant="default"><div class="actions"><strong>工序分配</strong><button type="button">保存草稿</button></div><label>任务名称<input value="登录体验优化"></label><label>补充说明<textarea>检查失败提示与重试流程</textarea></label></section>
<section class="notes" data-component="card" data-variant="default"><strong>验收要求</strong><p>确认键盘操作与错误提示。</p></section>
</div>`;
export function inspect(html, pagination = {}) {
  const doc = document.createElement("template");
  doc.innerHTML = html;
  const ctx=prepare(doc.content),plan=pagePlan(doc.content);
  let rows = [],
    risks = [],
    sn = 0, overlaySeq=0, dormantControls=0;
  const geometry=captureLayout(doc.content,risks);
  const tracker=contentTracker(doc.content,pagination.files,risks);
  const dormant=new WeakSet(),inside=new WeakSet(),actions=bindings(doc.content,pagination.launchers);
  function walk(n) {
    if (n.nodeType === 3) {
      const value=n.textContent;
      if(!value.trim()&&!n.parentElement?.closest('pre,code')&&(!n.previousSibling||!n.nextSibling||n.parentElement?.matches('table,thead,tbody,tfoot,tr,ul,ol')))return null;
      tracker.report.characters+=value.length;
      return value;
    }
    if (n.nodeType !== 1) return null;
    let tag = n.localName,
      role = n.getAttribute("role"),
      type = tag === 'input' || tag === 'button' ? n.type : 'text';
    if (["style", "title", "meta", "link", "base", "head"].includes(tag))
      return null;
    if (
      [
        "script",
        "iframe",
        "object",
        "canvas",
        "template",
        "source",
        "video",
        "audio",
        "embed",
      ].includes(tag)
    ) {
      risks.push(tag + " 未移植");
      return null;
    }
    if(tag==='svg'||tag==='img'){
      const media={tag};tracker.read(n,media);geometry.bind(n,media);return media;
    }
    if (
      n.getAttributeNames().some((k) => k.startsWith("on")) ||
      n.hasAttribute("action") ||
      n.hasAttribute("href")
    )
      risks.push(tag + " 事件或跳转待绑定");
    const flow=actions.map.get(n);
    // Keep inactive subtrees as inert content, not live controls in the parent form.
    if(dormant.has(n.parentElement)||(!ctx.targets.has(n)&&(n.hidden||n.style.display==='none'))){
      dormant.add(n);
      const item={tag,dormant:true,props:{},title:n.getAttribute('title')||undefined};
      tracker.read(n,item);
      item.flow=flow;
      const layer=overlayMapping(n,flow);
      if(layer){
        const id='layer-'+(rows.length+1);
        rows.push({...layer,id,scope:'overlay',tag,label:flow?.label||n.id||layer.slug});
        if(layer.mode==='draft')flow.origin={'data-origin':id,'data-ce-component':layer.slug,'data-ce-variant':layer.variant};
      }
      if(flow?.action==='overlay'){
        inside.add(n);item.flow.hasClose=!!n.querySelector('button[data-close]:not(:disabled)');
      }else if(inside.has(n.parentElement)&&!item.concealed){
        inside.add(n);item.liveField=true;
        item.close=n.hasAttribute('data-close');item.reset=type==='reset';item.multiple=n.multiple;
      }else if(item.concealed&&flow?.action!=='panel')risks.push('未绑定的隐藏区只保留静态内容');
      if(tag==='select')readChoices(n,item);
      if(!item.liveField&&tag==='input'&&!['password','file','hidden'].includes(type))item.field={type,name:n.name,value:n.value,checked:n.checked,placeholder:n.placeholder,disabled:n.disabled};
      if(item.liveField&&['button','textarea','select','input'].includes(tag)&&(tag!=='input'||['text','number','radio','checkbox','email','date','search','tel','url','time'].includes(type)))item.field=fieldInfo(n);
      if(['input','button','select','textarea'].includes(tag)&&type!=='hidden'){
        if(!item.liveField)dormantControls++;
        else {
          const kind=tag==='input'?({checkbox:'checkbox',radio:'radio',number:'input-number',date:'date-picker',time:'time-picker'}[type]||'input'):tag;
          const mapped=infer(n,kind,type,index);
          item.id='overlay-'+ ++overlaySeq;
          const variant=tag==='button'?(item.close?'outline':'primary'):mapped?.variant;
          const ok=item.field&&mapped?.mode==='draft'&&mapped.variant!=='clearable'&&!(tag==='button'&&mapped.reason.includes('显式')&&variant!==mapped.variant);
          item.variant=variant;item.fieldSlug=slugOf(kind);
          rows.push({id:item.id,kind,slug:item.fieldSlug,variant,tag,type,mode:ok?'draft':'review',scope:'overlay',native:['radio','checkbox'].includes(kind),constraints:constraints(n),label:n.getAttribute('aria-label')||n.placeholder||n.textContent.trim().slice(0,48)||tag,reason:ok?'弹层内控件':'弹层字段或变体不支持'});
        }
      }
      if(tag==='input')item.kids=['password','file','hidden'].includes(type)?[]:[n.value||n.placeholder];
      else item.kids=Array.from(n.childNodes,walk).filter(Boolean);
      if(tag==='td'||tag==='th')item.cell={colSpan:n.colSpan,rowSpan:n.rowSpan};
      return item;
    }
    let kind =
      {
        button: "button",
        textarea: "textarea",
        select: "select",
        form: "form",
        table: "table",
        a: "link",
        input:
          {
            checkbox: "checkbox",
            radio: "radio",
            number: "input-number",
            date: "date-picker",
            time: "time-picker",
            file: "upload",
            color: "color-picker",
            reset: "button",
            submit: "button",
            button: "button",
            range: "slider",
            hidden: "hidden",
          }[type] || "input",
      }[tag] ||
      {
        button: "button",
        switch: "switch",
        combobox: "unknown",
        tab: "unknown",
        dialog: "unknown",
      }[role];
    if (typeof kind !== 'string') kind = undefined;
    if (role === 'switch' && (tag === 'button' || type === 'checkbox')) kind = 'switch';
    if (kind === 'slider' && (n.step === 'any' || Number(n.max || 100) <= Number(n.min || 0) || !Number.isFinite(Number(n.min || 0)) || !Number.isFinite(Number(n.max || 100)) || (n.step && !(Number(n.step)>0)))) kind = 'unknown';
    // Native select structure is validated by infer; overlay fields use a separate contract.
    const nextId='src-'+(sn+1);
    const blankPager=!kind && !n.children.length && !n.textContent.trim() && (n.classList.contains('cecoder-pagination')||n.dataset.component==='pagination'||n.dataset.ceComponent==='pagination') && ['total','pageSize','current'].every(k=>n.dataset[k]==null);
    if(blankPager && pagination[nextId])Object.assign(n.dataset,pagination[nextId]);
    const match = kind === 'hidden' ? null : navigation(n) ?? composite(n,kind,ctx,pagination[nextId]) ?? infer(n,kind,type,index);
    if(blankPager && match?.slug==='pagination'){
      match.editablePager=true;
      if(pagination[nextId] && match.mode==='draft')match.reason='手动提供分页参数 · 未连接列表数据';
    }
    if(match) kind=match.kind;
    if (kind === 'unknown' || (kind==='link'&&match.mode!=='draft'))
      risks.push((n.textContent.trim() || tag).slice(0, 35) + " 需人工映射");
    let item = {
      tag,
      flow,target:ctx.targets.get(n), initiallyHidden:!!n.hidden,
      part:ctx.parts.get(n),rowIndex:ctx.selection.get(n),
      kind,
      type,
      label:
        n.getAttribute("aria-label") ||
        (kind==='button' && tag==='input' && n.value) ||
        (kind==='button' && n.textContent.trim().slice(0,48)) ||
        n.placeholder ||
        n.getAttribute("name") ||
        n.textContent.trim().slice(0, 48) ||
        tag,
      props: {
        name: n.getAttribute("name") || undefined,
        required: !!n.required,
        disabled: !!n.disabled || n.matches(':disabled') || n.getAttribute('aria-disabled') === 'true',
        step: n.step || undefined,
        multiple: n.multiple || undefined,
        accept: n.accept || undefined,
        minLength: n.minLength >= 0 ? n.minLength : undefined,
        maxLength: n.maxLength >= 0 ? n.maxLength : undefined,
        placeholder: n.placeholder,
        defaultValue: n.value,
        readOnly: n.readOnly,
        min: n.min,
        max: n.max,
        pattern: n.getAttribute("pattern") ?? undefined,
      },
      checked: n.checked ?? (n.getAttribute('aria-checked') === 'true'),
    };
    if(kind==='table'&&match?.variant==='sortable'){
      ctx.sortNodes??=new WeakMap();
      ctx.sortNodes.set(n.tBodies[0],{sortBody:true});
      for(const {index} of match.detail.columns)ctx.sortNodes.set(n.tHead.rows[0].cells[index],{columnIndex:index});
    }
    Object.assign(item,ctx.sortNodes?.get(n));
    if (kind && kind !== "hidden") {
      item.id = "src-" + ++sn;
      item.variant = match?.variant;
      item.detail = match?.detail;
      if (kind==='pagination') risks.push('页码仅本地切换，需接入列表数据源');
      rows.push({ id: item.id, kind, label: item.label, ...match, tag, type, constraints:constraints(n),part:item.part,scope:'page',
        original: {slug:n.getAttribute('data-ce-component')||n.getAttribute('data-component'),
          variant:n.getAttribute('data-ce-variant')||n.getAttribute('data-variant'),state:n.getAttribute('data-state')} });
    }
    tracker.read(n,item);
    item.title=n.getAttribute('title')||undefined;
    if(tag==='td'||tag==='th')item.cell={colSpan:n.colSpan,rowSpan:n.rowSpan,scope:n.scope||undefined};
    if(tag==='ol')item.list={start:n.start,reversed:n.reversed};
    item.mode=match?.mode;
    geometry.bind(n,item);
    plan.annotate(n,item);
    const region=['brand','brandText','brandTitle','brandSub','topActions','cecoder-top-nav-brand','cecoder-top-nav-name','cecoder-top-nav-sub','cecoder-layout-header','cecoder-top-nav'].find(k=>n.classList.contains(k));
    if(region&&n.closest('header'))item.shell=region;
    if(kind==='pagination'||kind==='tabs'||match?.consume)return item;
    if (tag === "select") {
      readChoices(n,item);
    } else if ((tag === "input" && type === "password") || type === "file")
      delete item.props.defaultValue;
    else if (tag !== "textarea")
      item.kids = Array.from(n.childNodes).filter(child=>!(kind==='badge' && child.nodeType===1 && child.matches('span.cecoder-badge-status-dot:empty:not([aria-label]):not([role]):not([tabindex]):not([onclick])') && !child.textContent)).map(walk).filter(Boolean);
    return item;
  }
  let tree = Array.from(doc.content.childNodes, walk).filter(Boolean);
  const layout=geometry.finish();
  const page=plan.finish();
  return { tree, rows, dormantControls, layout,page,reflow:page.available&&pagination.reflow===true, interactions:actions.report, content:tracker.finish(), risks: [...new Set(risks)] };
}
export function Render({ data, preview=false, width=1440 }) {
  const layout=(data.layout||data.reflow) && !data.structureOnly;
  let [result, R] = useState("");
  const [values,setValues]=useState({});
  const change=(key,value)=>setValues(prev=>({...prev,[key]:value}));
  function draw(x, i) {
    if (typeof x === 'string') return x;
    let node=x.media?mediaNode(x):renderItem(x,i);
    if(node==null)return null;
    if(x.flow?.action==='overlay')return <Overlay key={x.flow.key} flow={x.flow}>{node}</Overlay>;
    if(x.flow?.action==='panel')return <section key={x.flow.key} id={x.flow.key} data-flow-panel="" hidden={!(values[x.flow.key]??x.flow.initial)}>{node}</section>;
    if(x.decorative||x.title)node=React.cloneElement(node,{...(x.decorative?{'aria-hidden':true}:{}),...(x.title?{title:x.title}:{})});
    if(x.concealed&&!x.target){
      const attrs={hidden:true,style:{display:'none'},'data-concealed':''};
      node=typeof node.type==='string'?React.cloneElement(node,attrs):<div {...attrs}>{node}</div>;
    }
    if(x.part==='body')node=<CompositeBody>{node}</CompositeBody>;
    if(x.target)node=x.initiallyHidden?<details id={x.target} tabIndex={-1}><summary>展开关联内容</summary>{node}</details>:React.cloneElement(node,{id:x.target,tabIndex:-1});
    return <React.Fragment key={x.id || i}>{node}</React.Fragment>;
  }
  function renderItem(x,i) {
    let { tag: t, kind: k, props: p, type } = x,
      c = x.kids?.map(draw),
      id = {
        "data-origin": x.id,
        "data-region":data.reflow?x.region:undefined,
        "data-ce-component": slugOf(k),
        "data-ce-variant": x.variant,
      },
      label = { "aria-label": x.label };
    if(x.liveField&&['input','button','select','textarea'].includes(t))return overlayControl(x,c,{...id,'data-ce-component':x.fieldSlug});
    const f=x.flow,current=f&&(values[f.key]??f.initial);
    if(f?.action==='results')return <Results key={current} item={x} query={current}>{c}</Results>;
    if(k==='input'&&x.variant==='clearable')return <ClearField x={x} attrs={{...id,...label,'aria-controls':f?.action==='query'?f.key:undefined}} onChange={f?.action==='query'?v=>change(f.key,v):undefined}/>;
    if(f?.action==='query'&&k==='input')return <U.Input {...id} {...label} {...p} type={type} aria-controls={f.key} onChange={e=>change(f.key,e.target.value)}/>;
    if(k==='button'&&x.part)return <CompositeAction part={x.part} attrs={{...id,...label,disabled:p.disabled}}>{c}</CompositeAction>;
    if(k==='checkbox'&&x.rowIndex!=null)return <CompositeCheckbox item={x} attrs={id}/>;
    if(k==='tree'||k==='dropdown')return <NavigationDraft item={x} attrs={id}/>;
    if(x.detail)return <BusinessDraft item={x} attrs={id}>{c}</BusinessDraft>;
    switch (k) {
      case 'alert':
        return <Alert {...id} variant={x.variant}>{c}</Alert>;
      case "button":
        return (
          <U.Button
            {...id}
            {...label}
            variant={({primary:'default',text:'ghost',dashed:'outline'})[x.variant] || x.variant}
            className={x.variant==='dashed'?'border-dashed':undefined}
            name={p.name}
            value={p.defaultValue}
            type={
              f ? 'button' : type === "reset"
                ? "reset"
                : type === "button"
                  ? "button"
                  : "submit"
            }
            disabled={p.disabled}
            aria-controls={f?.key} aria-expanded={f?.action==='toggle'?current:undefined} aria-haspopup={f?.action==='open'?'dialog':undefined}
            onClick={e=>{
              if(f?.action==='toggle')change(f.key,!current);
              else if(f?.action==='open')e.currentTarget.closest('#rendered').querySelector('dialog#'+f.key)?.showModal();
              else if(type==='button')toast('示例操作 · 未连接业务');
            }}
          >
            {t === "input" ? p.defaultValue : c}
          </U.Button>
        );
      case "input":
      case "input-number":
      case "time-picker":
      case "date-picker":
      case "upload":
      case "color-picker":
      case "hidden":
        return <U.Input {...id} {...label} {...p} type={type} />;
      case "checkbox":
        return (
          <U.Checkbox
            {...id}
            {...label}
            name={p.name}
            value={p.defaultValue}
            defaultChecked={x.checked}
            disabled={p.disabled}
            required={p.required}
          />
        );
      case "radio":
        return (
          <input
            {...id}
            {...p}
            type="radio"
            defaultChecked={x.checked}
            className="accent-primary"
          />
        );
      case "switch":
        return <U.Switch {...id} {...label} name={p.name} value={p.defaultValue} required={p.required} disabled={p.disabled} defaultChecked={x.checked} />;
      case "slider":
        return (
          <U.Slider
            {...id}
            {...label}
            min={Number(p.min || 0)}
            max={Number(p.max || 100)}
            step={Number(p.step || 1)}
            disabled={p.disabled}
            defaultValue={[+p.defaultValue]}
            name={p.name}
          />
        );
      case "textarea":
        return <U.Textarea {...id} {...p} {...label} />;
      case "select":
        return <ChoiceField x={x} attrs={id}/>;
      case "table":
        return <U.Table {...id}>{c}</U.Table>;
      case "form":
        return (
          <form
            {...id}
            className={'grid gap-4 panel ce-form-'+x.variant}
            onSubmit={(e) => {
              e.preventDefault();
              R("已通过本地校验，未提交至业务系统");
            }}
          >
            {c}
          </form>
        );
      case "unknown":
      case "link":
        return (
          <div key={i} data-geo={x.layoutId}>
            <span data-unmapped={x.id} className="text-destructive">
              待映射：{x.id} · {c?.length ? t : x.label}
            </span>
            {t==='table'?<U.Table>{c}</U.Table>:c}
          </div>
        );
    }
    if(['br','wbr','hr'].includes(t))return React.createElement(t,{'data-geo':x.layoutId});
    let Tag = formats.has(t)||((x.dormant||x.concealed)&&['table','thead','tbody','tr','th','td'].includes(t))?t:
      {
        pre:'pre',code:'code',
        thead: U.TableHeader,
        tbody: x.sortBody?SortBody:U.TableBody,
        tr: U.TableRow,
        th: x.columnIndex!=null?SortHead:U.TableHead,
        td: U.TableCell,
        label: "label",
        h1: "h2",
        h2: "h2",
        h3: "h3",
        p: "p",
        span: "span",
        b: "b",
        strong: "strong",
        small: "small",
        li: "li",
        ul: "ul",
      }[t] || "div";
    return (
      <Tag
        key={i}
        data-geo={x.layoutId}
        {...x.cell} {...x.list} {...(Tag===SortHead?{columnIndex:x.columnIndex}:{})}
        data-local-shell={data.reflow?x.localShell:undefined}
        data-region={data.reflow?x.region:undefined}
        data-shell={layout?x.shell:undefined}
        data-source-tag={layout?t:undefined}
        className={
          layout ? undefined : Tag === "label" ? "line" : Tag === "div" ? "grid gap-3" : undefined
        }
      >
        {c}
      </Tag>
    );
  }
  const content=<div data-framed={data.reflow&&data.page.shell?'':undefined} className={data.reflow?'ce-layout ce-reflow'+(!data.page.counts.main&&!data.page.counts.workspace?' ce-flat':''):layout?'ce-layout':'grid gap-4 max-w-4xl mx-auto p-5'} id="rendered">
    {data.tree.map(draw)}
    {data.interactions?.some(x=>x.manual)&&<details className="ce-supplement"><summary>补录入口 · 仅预览</summary><div className="grid gap-2">{data.interactions.filter(x=>x.manual).map(x=><U.Button key={x.key} type="button" variant="outline" aria-controls={x.key} aria-haspopup="dialog" onClick={e=>e.currentTarget.closest('#rendered').querySelector('#'+x.key)?.showModal()}>{x.label}</U.Button>)}</div></details>}
    {result && <p>{result}</p>}
  </div>;
  if(!layout)return content;
  return <div className={preview?'ce-viewport ce-preview':'ce-viewport ce-export'}>
    <style>{data.layout?.css}</style>
    <div className="ce-stage" style={preview&&width?{width}:undefined}>{content}</div>
  </div>;
}
export function download(name, content) {
  let url = URL.createObjectURL(
      new Blob([content], { type: "text/html;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function reconcile(data) {
  const expected = new Map(), counts = new Map(), issues = [];
  if (!data.rows.length) issues.push('空清单');
  const variants = new Map();
  for (const {id,kind,slug,variant,mode} of data.rows) {
    if (!id || expected.has(id)) issues.push('源标识重复或为空：'+id);
    if (mode!=='draft' || slug!==slugOf(kind) || index.get(slug+'/'+variant)?.mode!=='draft') issues.push('待映射：'+id);
    expected.set(id,slugOf(kind));
    variants.set(id,variant);
  }
  for (const el of document.querySelectorAll('#rendered [data-origin]')) {
    const {origin:id,ceComponent} = el.dataset;
    counts.set(id,(counts.get(id)||0)+1);
    if (!expected.has(id)) issues.push('额外输出：'+id);
    else if (expected.get(id)!==ceComponent) issues.push('类型不符：'+id);
    else if (variants.get(id)!==el.dataset.ceVariant) issues.push('变体不符：'+id);
  }
  let unique=0;
  for (const id of expected.keys()) {
    if (counts.get(id)===1) unique++;
    else if (counts.has(id)) issues.push('重复输出：'+id);
    else if (expected.get(id)!=='unknown') issues.push('缺少输出：'+id);
  }
  for(const row of data.rows){
    if(row.kind!=='link'||row.mode!=='draft')continue;
    const target=row.detail?.target;
    if(!target||!document.getElementById('rendered')?.contains(document.getElementById(target))||document.querySelector(`#rendered [data-origin="${row.id}"]`)?.getAttribute('href')!=='#'+target)issues.push('页内目标不符：'+row.id);
  }
  if(data.content)issues.push(...mediaIssues(data.content));
  const root=document.getElementById('rendered');
  for(const entry of data.interactions||[]){
    if(entry.reason)continue;
    if(root?.querySelectorAll('#'+entry.key).length!==1||!root?.querySelector('[aria-controls="'+entry.key+'"]'))issues.push('交互目标缺失：'+entry.label);
  }
  const proof=mappingProof({rows:data.rows});
  issues.push(...proof.issues);
  const ok=!issues.length;
  const status=ok?'结构通过，仍需交互与视觉验收':`阻断 · ${issues.length} 项 · ${issues.slice(0,5).join('，')}`;
  return {ok,issues,proof,dormantControls:data.dormantControls,message:`${unique} / ${data.rows.length} 有唯一输出节点 · ${status}`};
}
function exportPage(d, audit, update) {
  const current = reconcile(d);
  update(current);
  if (!audit?.ok || !current.ok) return null;
  return (
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CECoder · 翻新草稿</title><style id="ce-studio-theme">' +
    document.getElementById("ce-studio-theme").textContent +
    '</style><body><div id="root"></div><script type="application/json" id="payload">' +
    JSON.stringify(d).replaceAll("<", "\\u003c") +
    '</script><script id="app">' +
    document.getElementById("app").textContent +
    "</script></body></html>"
  );
}
export function Transform() {
  const [width,setWidth]=useState(1440);
  const [text, S] = useState(sample),
    [data, D] = useState(() => inspect(sample)),
    [audit, A] = useState(''), [pager, setPager] = useState({});
  const version=React.useRef(0);
  const [usable,measure]=useState(null);
  React.useLayoutEffect(()=>{
    const root=document.getElementById('rendered'),main=root?.querySelector('[data-region=workspace],[data-region=main]')||(!data.page.shell&&root);
    if(!main){measure(null);return}
    const update=()=>measure(main.clientWidth),observer=new ResizeObserver(update);update();observer.observe(main);return ()=>observer.disconnect();
  },[data,width]);
  const decision=decide({page:data.page,rows:data.rows,width:usable,locked:!data.reflow&&!!(data.layout||data.structureOnly)});
  function run(s, params={}) {
    version.current++;
    S(s);
    setPager(params);
    D(inspect(s,params));
    A("");
  }
  return (
    <>
      <h1>原型组件盘点 · 映射草稿</h1>
      <a className="text-primary" href="#start/upgrade">想按 CECoder 重做页面视觉？打开 HTML 高保真翻新 →</a>
      <p className="dim my-3">
        本地静态解析 ·
        不执行原脚本，不上传文件。请先去除敏感信息。这里仅用于盘点和试配：预览与导出不保留完整源样式、动态内容或业务事件，不是保真换件成品。
      </p>
      <div className="line">
        <U.Input
          className="max-w-sm"
          type="file"
          accept=".html,.htm"
          onChange={async (e) => {
            let f = e.target.files[0];
            if (f) run(await f.text());
          }}
        />
        <U.Button variant="outline" onClick={() => run(sample)}>
          载入示例
        </U.Button>
        <U.Button variant="outline" onClick={()=>run(pageSample,{reflow:true})}>载入旧版重构示例（非保真）</U.Button>
        <U.Button variant="outline" onClick={()=>run(layoutSample)}>载入分栏示例</U.Button>
        <U.Button variant="outline" onClick={()=>run(interactionSample)}>载入交互示例</U.Button>
      </div>
      <U.Textarea
        className="my-4 max-h-60 font-mono"
        value={text}
        onChange={(e) => run(e.target.value)}
      />
      {data.rows.filter(x=>x.fields).map(x=><fieldset className="panel my-3 grid gap-2" key={x.id}>
        <legend>补充{x.slug==='list'?'列表':'文件页签'} · {x.id}</legend>
        <p className="dim">源文件缺少静态内容。仅填写脱敏文本，内容将随草稿和清单导出。</p>
        {x.fields.map((title,i)=>{const field=x.slug==='list'?'lines':'panel'+i;return <label key={field}>{title}<U.Textarea value={pager[x.id]?.[field]??''} onChange={e=>run(text,{...pager,[x.id]:{...pager[x.id],[field]:e.target.value}})}/></label>})}
      </fieldset>)}
      {data.rows.filter(x=>x.editablePager).map(x=><fieldset className="panel my-3" key={x.id}>
        <legend>分页参数 · {x.id}</legend>
        <p className="dim">原型没有静态页码。请按实际数据填写，仅供本地预览，不会筛选或刷新列表。</p>
        <div className="line">{Object.entries({total:'总条数',pageSize:'每页条数',current:'当前页'}).map(([field,label])=><label key={field}>{label}
          <U.Input type="number" min={field==='total'?0:1} step="1" value={pager[x.id]?.[field]??''} onChange={e=>run(text,{...pager,[x.id]:{...pager[x.id],[field]:e.target.value}})}/>
        </label>)}</div>
        {pager[x.id]&&x.mode==='review'&&<p className="text-destructive">请填写完整整数，当前页不能超过总页数。</p>}
      </fieldset>)}
      <div className="line">
        <U.Button onClick={() => run(text,pager)}>解析并重建</U.Button>
        <U.Button
          variant="outline"
          disabled={!audit?.ok}
          onClick={() => {
            const page = exportPage(data, audit, A);
            if (page) download("CECoder-draft.html", page);
          }}
        >
          导出 HTML 草稿
        </U.Button>
        <U.Button
          variant="outline"
          onClick={() =>
            download(
              "inventory.json",
              JSON.stringify(
                {
                  mode: "renovation", content:data.content, interactions:data.interactions,
                  registryVersion: registry.version, mappingVersion:1,dormantControls:data.dormantControls,
                  source: data.rows.map(x=>({...x,slug:x.slug || 'unknown'})),
                  unresolved: [...data.risks,...(data.dormantControls?[`未激活的隐藏控件 ${data.dormantControls} 个`]:[]),...mappingProof({rows:data.rows,formal:true}).issues,...data.rows.filter(r=>r.mode==='review').map(r=>'待映射 '+r.id), "待复核动态状态与业务事件"],
                  designDecision:decision,
                  evidence: { structure: reconcile(data), layout:{mode:data.reflow?'reflow':data.structureOnly?'structure':data.layout?'geometry':'basic',page:data.page,nodes:data.layout?.count||0,breakpoints:data.layout?.breakpoints||[],notes:data.layout?.notes||[],previewWidth:width||'auto'} },
                },
                null,
                2,
              ),
            )
          }
        >
          下载源清单
        </U.Button>
        <U.Button
          variant="outline"
          onClick={() => A(reconcile(data))}
        >
          实例对账
        </U.Button>
      </div>
      <p className="my-3">
        {audit?.message || `已识别 ${data.rows.length} 个候选实例 · 请先执行实例对账`}
      </p>
      <section className="panel my-3 grid gap-2" aria-label="强制映射检查"><b>组件映射 · {data.rows.filter(x=>x.scope==='page').length} 个页面实例 · {data.rows.filter(x=>x.scope==='overlay').length} 个弹层实例</b>
        <p className="dim">未激活的隐藏控件 {data.dormantControls} 个，未计入已映射。原生适配仅供草稿，不作为正式组件验收依据。</p>
        {audit?.proof&&<><div className="line">{['Nova 组件','组合实现','原生适配','待映射'].map(k=><span key={k}>{k} {audit.proof.items.filter(x=>x.route===k).length}</span>)}</div>
        {audit.issues.map((s,i)=><p key={i} className="text-destructive">{s}</p>)}
        <details><summary>逐实例核对实现</summary>{audit.proof.items.map((x,i)=><p key={x.id}>{x.id} · {data.rows[i].slug||'未知'} / {data.rows[i].variant||'未定'} → {x.route} · {x.slot||x.tag||'缺少输出'} · {x.verified?'结构匹配':'待处理'}</p>)}</details></>}
      </section>
      {data.interactions.some(x=>x.supplement)&&<section className="panel my-3 grid gap-2"><b>补录弹层入口</b><p className="dim">以下弹层缺少静态触发按钮。勾选后，在预览和离线草稿右下角生成独立入口，不关联业务行，也不提交数据。重新解析会重置预览状态。</p>{data.interactions.filter(x=>x.supplement).map(x=><label key={x.key}><input type="checkbox" checked={!!x.manual} onChange={e=>run(text,{...pager,launchers:{...pager.launchers,[x.key]:e.target.checked}})}/> {x.type} · {x.label}</label>)}</section>}
      <section className="panel my-3 grid gap-2" aria-label="内容清单">
        <b>内容清单</b>
        <p className="dim">原始文本 {data.content.characters} 字符（含空白） · 格式 {data.content.formats} · 单元格 {data.content.cells} · 隐藏区 {data.content.hidden} · SVG {data.content.icons.length} · 图片 {data.content.images.length}</p>
        {data.content.hidden>0&&<p>隐藏内容会随草稿导出，请先确认已脱敏。</p>}
        {data.content.images.length>0&&<p className="dim">不加载外部地址。缺图或解码失败会阻止导出，请补录本地图片后重新对账。</p>}
        {data.content.images.map(({id,alt,name,status})=><label key={id} className="line">{id} · {alt||name||'无描述'} · {status}
          <input type="file" aria-label={'补录 '+id} accept="image/png,image/jpeg,image/gif,image/webp" onChange={async e=>{
            const input=e.currentTarget,file=input.files[0],start=version.current;if(!file)return;input.value='';
            try{const src=await localImage(file);if(input.isConnected&&start===version.current)run(text,{...pager,files:{...pager.files,[id]:src}})}catch{toast('请选择可解码的 PNG、JPEG、GIF 或 WebP（不超过 5 MB）')}
          }}/></label>)}
      </section>
      {!!data.interactions.length&&<details className="panel my-3"><summary>交互清单 · 本地绑定 {data.interactions.filter(x=>!x.reason).length} · 待绑定 {data.interactions.filter(x=>x.reason).length}</summary>
        <p className="dim my-3">仅列出声明了目标的交互与识别到的隐藏弹层。表单只做本地校验；脚本生成的数据和操作需另行接入。</p>
        {data.interactions.map(x=><div className="facts" key={x.key}><b>{x.type} · {x.label}</b><span>{x.reason||'本地预览'}</span></div>)}
      </details>}
      <details className="panel my-3" data-decision={decision.id||'clarify'}><summary className="cursor-pointer">设计建议 · {decision.name||(decision.state==='locked'?'保留布局':'待确认')}{decision.state==='clarify'&&decision.id?'（需确认主任务）':''} · {decision.reason}</summary>
        {decision.id&&<div className="grid gap-2 mt-3"><b>{decision.priority}</b><p>{decision.preserve}。{decision.width?`当前内容区 ${decision.width}px · `:''}{decision.adapt}</p><p>候选组件（未自动替换）：{decision.components.join(' / ')}</p><p>验收：{decision.check}</p></div>}
      </details>
      {(data.layout||data.page.available)&&<div className="ce-geometry-bar">
        <div><b>布局预览 · {data.page.kind}</b><p className="dim">{data.reflow?'按内容区宽度重排，保留阅读和操作顺序':`${data.layout?.count||0} 个布局节点`} · 导出跟随窗口宽度</p></div>
        <label>渲染方式 <select aria-label="渲染方式" value={data.reflow?'reflow':data.structureOnly?'structure':'geometry'} onChange={e=>{const reflow=e.target.value==='reflow';setPager({...pager,reflow});D({...data,reflow,structureOnly:e.target.value==='structure'});A('')}}><option value="geometry">{data.layout?'保留布局':'基础预览'}</option><option value="reflow" disabled={!data.page.available}>CECoder 页面重构</option><option value="structure">仅看结构</option></select></label>
        <label>画布宽度 <select aria-label="画布宽度" disabled={!!data.structureOnly} value={width} onChange={e=>setWidth(Number(e.target.value))}>{[1440,1180,1024,880,768,692,390,320,0].map(w=><option key={w} value={w}>{w===692?'692 px · 工序区':w?`${w} px`:'自适应'}</option>)}</select></label>
      </div>}
      {data.page.available&&<p className="dim">{data.reflow?'重构范围':'可重构区域'}：{data.page.regions.join(' · ')}。{data.page.shell?'外部公共框架不变；窄屏下原型自带的任务侧栏可转为横向导航。':''}切换模式会重置预览操作，请重新对账。</p>}
      <Quality key={`${version.current}-${width}-${!!data.structureOnly}-${data.reflow}`} data={data} source={text} width={width} check={()=>reconcile(data)} download={download}/>
      <div className="panel" style={{minWidth:0,maxWidth:'100%'}}>
        <Render key={JSON.stringify(data)} data={data} preview width={width} />
      </div>
      <h2>源实例清单</h2>
      <p className="dim my-3">目录 {registry.entries.length} 项 · 静态草稿规则 {draftCount} 项 · 本次可生成 {data.rows.filter(x=>x.mode==='draft').length} 个 · 待确认 {data.rows.filter(x=>x.mode==='review').length} 个</p>
      <U.Button variant="outline" onClick={()=>download('renovation-registry.json',JSON.stringify(registry,null,2))}>下载变体目录</U.Button>
      {data.rows.map((x) => (
        <div className="facts" key={x.id}>
          <b>
            {x.id} · {x.slug || '未知'}{x.variant && ' / '+x.variant}
          </b>
          <div>{x.label}<p className={x.mode==='review'?'text-destructive':'dim'}>{x.mode==='review'?'待确认':'结构草稿'} · {x.reason}</p></div>
        </div>
      ))}
      {data.risks.map((x) => (
        <p className="text-destructive" key={x}>
          {x}
        </p>
      ))}
    </>
  );
}
