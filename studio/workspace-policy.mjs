import fs from 'node:fs';
const css=fs.readFileSync(new URL('base.css',import.meta.url),'utf8');
export const family=css.match(/--ce-font:([^;}]+)/)[1];
export const fontRule=`:root{--ce-font:${family}!important}html,body,body *,body *::before,body *::after{font-family:var(--ce-font)!important}`;
export function inspectUI(expected){
 const errors=[],warnings=[],norm=s=>s.replace(/[\s"']/g,'').toLowerCase();
 // Resolve CSS family aliases in the same browser as the audited element.
 const probe=document.createElement('span');
 probe.style.setProperty('font-family',expected,'important');
 document.body.appendChild(probe);
 const resolvedFamily=getComputedStyle(probe).fontFamily;
 probe.remove();
 const slots={...Object.fromEntries(['page-state','form-section','detail-group','sticky-actions','resource-picker','task-status-panel','ai-result-panel'].map(k=>[k,[k]])),'list-toolbar':['list-toolbar'],'data-list':['data-list'],'metric-group':['metric-group'],'filter-group':['filter-group'],'directory-nav':['directory-nav'],'page-header':['page-header'],button:['button'],select:['select-trigger','combobox-input'],input:['input','textarea','input-group-control'],table:['table'],progress:['progress'],pagination:['pagination'],tabs:['tabs'],breadcrumb:['breadcrumb'],avatar:['avatar']};
 for(const n of document.querySelectorAll('body,body *')){
  if(!n.getClientRects().length||getComputedStyle(n).visibility==='hidden')continue;
  const key=n.dataset.origin||n.id||n.localName;
  if((n.matches('input,button,textarea,select')||[...n.childNodes].some(x=>x.nodeType===3&&x.textContent.trim()))&&norm(getComputedStyle(n).fontFamily)!==norm(resolvedFamily))errors.push('字体不符 '+key);
  if(n.matches('select,input[type=date],input[type=time],input[type=datetime-local]'))errors.push('原生控件需替换或复核 '+key);
  if(n.matches('[data-origin]')){
   const kind=n.dataset.ceComponent,list=slots[kind];
   if(list&&!list.some(s=>n.dataset.slot===s||n.querySelector(`[data-slot="${s}"]`)))errors.push('缺少 Nova 结构 '+key+' '+kind);
   if(!list)warnings.push('组合结构人工核对 '+key);
  }
  if(n.matches('button,input,textarea,[role=combobox]')&&!n.closest('[data-origin]'))warnings.push('未绑定实例 '+key);
 }
 return {errors,warnings};
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function configure(shell,html,c){
 const valid=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=50;
 if(!c||!valid(c.primary)||c.secondary!=null&&!valid(c.secondary)||!Array.isArray(c.breadcrumb)||!c.breadcrumb.length||!c.breadcrumb.every(valid)||!['embedded','shell'].includes(c.crumbOwner))throw Error('请提供 primary、可选 secondary、breadcrumb 数组及 crumbOwner: embedded/shell');
 let count=0;
 shell=shell.replace(/<button type="button" class="nav(?: is-active| is-disabled)?"[^>]*>[\s\S]*?<\/button>/g,btn=>{
 const name=btn.replace(/<[^>]*>/g,'').trim();if(name!==c.primary)return btn.replace('nav is-active','nav');
 if(!['我的','空间','管理','资产'].includes(name))throw Error('不支持的菜单');count++;return btn.replace(/^<button[^>]*>/,'<button type="button" class="nav is-active" aria-current="page">');});
 if(count!==1)throw Error('一级菜单不唯一或不存在');
 if(c.secondary){let hits=0;shell=shell.replace(/<div class="mg-item"[^>]*>[\s\S]*?<\/div>/g,item=>{if(item.replace(/<[^>]*>/g,'').trim()!==c.secondary)return item;hits++;return item.replace('class="mg-item"','class="mg-item is-active" aria-current="page"')});if(hits!==1)throw Error('二级菜单不唯一或不存在')}
 if(!/<\/head>|<body\b/i.test(html))throw Error('需要完整 HTML，包含 head 或 body');
 html=html.replace(/<\/head>|<body\b/i,t=>`<style>${fontRule}</style>`+t);
 const frame=/<iframe title="工序执行区域"[^>]*><\/iframe>/;
 if(!frame.test(shell))throw Error('模板插槽失配');
 if(c.crumbOwner==='shell')shell=shell.replace(frame,t=>`<div style="height:100%;display:grid;grid-template-rows:48px minmax(0,1fr);border:1px solid #e5e5e5;border-bottom:none;box-sizing:border-box"><nav aria-label="面包屑" style="display:flex;align-items:center;padding:0 20px;border-bottom:1px solid #eee;white-space:nowrap;overflow:auto;font-size:14px">${c.breadcrumb.map(escape).join(' / ')}</nav>${t}</div>`);
 shell=shell.replace('</head>',`<style>${fontRule}</style></head>`);
 return {shell,html};
}
