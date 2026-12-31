import fs from 'node:fs';
import {configure} from './workspace-policy.mjs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const api=JSON.parse(read('nova-api.json')),names=new Set(Object.values(api.modules).flat());
const args=process.argv.slice(2),slotMode=args[0]==='--slots';
const [input,output,config]=slotMode?args.slice(2):args;
const template=slotMode?args[1]:null;
if(input==='--list'){const q=(output||'').toLowerCase();for(const [k,v] of Object.entries(api.modules))if([k,...v].some(x=>x.toLowerCase().includes(q)))console.log(k+': '+v.join(', '));process.exit(0)}
if(!input||!output||!/\.html?$/i.test(output))throw Error('node studio/page.mjs 页面.js 新文件.html [工作空间.json] 或 --list [关键词]');
const code=fs.readFileSync(input,'utf8');const match=code.match(/\bcomponents:\s*([\w, ]+)/);
if(!match)throw Error('首行需声明 // components: Button, Input');
const deps=[...new Set(match[1].split(',').map(x=>x.trim()))];for(const k of deps)if(!names.has(k))throw Error('未导出 '+k+'，请用 --list 查组件名');
const title=(code.match(/^\/\/ title: (.+)$/m)?.[1]||'CECoder').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const slotMount=`
const hosts=new Map();
for(const node of document.querySelectorAll('[data-ce-slot]')){
 const id=node.dataset.ceSlot;
 if(!id||hosts.has(id)||node.closest('[data-ce-slot]')!==node||node.parentElement.closest('[data-ce-slot]')||node.children.length||node.textContent.trim())throw Error('插槽必须是唯一、不嵌套的空容器：'+id);
 hosts.set(id,node);
}
if(!hosts.size||hosts.size!==Object.keys(slots).length)throw Error('插槽数量不一致');
const jobs=[...hosts].map(([id,node])=>{
 if(!Object.hasOwn(slots,id)||!Array.isArray(slots[id]))throw Error('缺少插槽实现：'+id);
 const [name,props,...children]=slots[id];
 if(!${JSON.stringify(deps)}.includes(name))throw Error('插槽必须直接调用已声明的 Nova 导出：'+id);
 const attrs=Object.fromEntries(['data-ce-component','data-ce-variant','data-ce-state'].filter(k=>node.hasAttribute(k)).map(k=>[k,node.getAttribute(k)]));
 return {id,node,name,element:h(ui[name],{...props,...attrs,'data-origin':id},...children)};
});
const committed=new Map();
Object.defineProperty(window,'readCECoderSlots',{value:()=>Object.fromEntries(committed)});
for(const {id,node,name,element} of jobs){
 for(const attr of ['data-origin','data-ce-component','data-ce-variant','data-ce-state'])node.removeAttribute(attr);
 mount(function Slot(){React.useLayoutEffect(()=>{
  if(![...node.querySelectorAll('[data-origin]')].some(el=>el.dataset.origin===id))throw Error('Nova 根节点未暴露实例标识：'+id);
  committed.set(id,name);return ()=>committed.delete(id);
 },[]);return element},node);
}
`;
const script=`(()=>{const {version,React,h,ui,mount}=window.CECoder;if(version!==${api.version})throw Error('Nova API 版本不符');const {${deps.join(',')}}=ui;${deps.map(k=>`if(!${k})throw Error('缺少组件 ${k}')`).join(';')};\n${code}\n${slotMode?slotMount:'mount(App);'}})();`;
new Function(script); // 仅语法预检，构建过程不调用页面脚本
const escape=s=>s.replace(/<\/script/gi,'<\\/script');
let page=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data: blob:;font-src data:;connect-src 'none';form-action 'none';base-uri 'none'"><title>${title}</title><style>${read('nova-runtime.css').replace(/<\/style/gi,'<\\/style')}</style></head><body><div id="root"></div><script>${escape(read('nova-runtime.js'))}</script><script>${escape(script)}</script></body></html>`;
function installSlotCSS(text){
 if(!window.CSSScopeRule)throw Error('插槽版需要支持 CSS @scope 的浏览器');
 const sheet=new CSSStyleSheet();sheet.replaceSync(text);
 const scope='[data-ce-slot] > *';
 function render(r){
  if(r instanceof CSSStyleRule){
   const vars=[...r.style].filter(k=>k.startsWith('--')).map(k=>`${k}:${r.style.getPropertyValue(k)}${r.style.getPropertyPriority(k)?' !important':''};`).join('');
   const roots=r.selectorText.split(',').map(s=>s.trim()).filter(s=>/^(:root(?:\.dark)?|:host|\.dark)$/.test(s));
   const local=vars&&roots.length?`${roots.map(s=>`${s===':host'?':root':s} ${scope}`).join(',')}{${vars}}`:'';
   return local+`@scope (${scope}){${r.cssText}}`;
  }
  if(r.cssRules&&!(r instanceof CSSKeyframesRule))return r.cssText.slice(0,r.cssText.indexOf('{')+1)+[...r.cssRules].map(render).join('')+'}';
  return r.cssText;
 }
 document.getElementById('ce-slot-css').textContent=[...sheet.cssRules].map(render).join('')+`@scope (${scope}){:scope,:scope *{font-family:var(--ce-font)!important}}`;
}
if(slotMode){
 if(config)throw Error('保真插槽版禁止同时套用公共外壳');
 const source=fs.readFileSync(template,'utf8');
 const head='<!-- ce:head -->',body='<!-- ce:mount -->';
 if(source.split(head).length!==2||source.split(body).length!==2||!/<head(?:\s[^>]*)?>\s*<!-- ce:head -->/i.test(source)||! /<!-- ce:mount -->\s*<\/body>/i.test(source))throw Error('布局副本需要在 head 起始与 body 结尾分别标记 ce:head 和 ce:mount');
 const assets=page.slice(page.indexOf('<meta http-equiv'),page.indexOf('<title>'));
 const scoped=`(${installSlotCSS.toString()})(${JSON.stringify(read('nova-runtime.css'))});\n${script}`;
 page=source.replace(head,()=>`${assets}<style id="ce-slot-css"></style>`).replace(body,()=>`<script>${escape(read('nova-runtime.js'))}</script><script>${escape(scoped)}</script>`);
}
if(config){const {shell,html}=configure(read('space.html'),page,JSON.parse(fs.readFileSync(config,'utf8')));if(shell.split('srcdoc=""').length!==2)throw Error('模板插槽异常');page=shell.replace('srcdoc=""',()=>`srcdoc="${html.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')}"`)}
fs.writeFileSync(output,page,{flag:'wx'});console.log(output,'Nova v'+api.version,deps.length,'imports');
