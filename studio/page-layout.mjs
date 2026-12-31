// Layout roles are internal annotations, not a new component vocabulary.
const roles=[
 ['workspace','main.cecoder-layout-content:has(> .pane)'],
 ['main','main,[role=main]'],
 ['heading','.cecoder-page-header,.page-header,.page-head,header:has(h1),header:has(h2)'],
 ['title','h1,.cecoder-page-header-title,.page-title'],
 ['subtitle','.cecoder-page-header-subtitle,.page-subtitle'],
 ['filters','.cecoder-filter-bar,.filter-bar,.filters,.search-form,form[role=search]'],
 ['actions','.cecoder-filter-actions,.cecoder-page-header-extra,.form-actions,.actions,.toolbar,.page-actions'],
 ['field','.cecoder-filter-item,.form-item,.field,label:has(input:not([type=checkbox],[type=radio]),textarea,select)'],
 ['check','label:has(input[type=checkbox],input[type=radio])'],
 ['form','form'],['pager','.cecoder-table-pagination,[data-component=pagination]'],
 ['bar','.stageHead,.cecoder-card-header,.section-header'],['sectionTitle','.cecoder-card-header-title,.stageHead>.title,main>h2,form>h2'],
 ['panel','.cecoder-card,.sectionCard,.stageWrap,.panel,.card'],['pane','main>.pane'],['tableWrap','.cecoder-table-container,.table-wrap'],['stats','.cecoder-stats,.metrics'],['table','table']
]
const names={workspace:'工序工作台',main:'内容区',heading:'页头',title:'主标题',subtitle:'辅助说明',filters:'筛选区',actions:'操作区',field:'表单字段',check:'勾选项',form:'编辑表单',pager:'分页区',bar:'区块标题栏',sectionTitle:'区块标题',panel:'内容分组',pane:'文档区',tableWrap:'表格容器',stats:'指标区',table:'数据表'}
export function pagePlan(root){
 const counts={}
 const main=root.querySelector('main,[role=main]'),shell=!!main&&!!root.querySelector('aside,header.cecoder-top-nav,header.cecoder-layout-header')
 function annotate(n,item){
  if(item.keepVisibility)return
  if(n.matches('.cecoder-body:has(> aside.cecoder-sidenav):has(> main.cecoder-main)'))item.localShell='body'
  if(n.matches('.cecoder-body > aside.cecoder-sidenav:has(.cecoder-menu)'))item.localShell='rail'
  if(n.matches('.cecoder-sidenav > .cecoder-menu'))item.localShell='menu'
  if(n.closest('aside,nav,dialog,[role=dialog],[hidden],.cecoder-top-nav,.cecoder-layout-header,.cecoder-drawer-mask,.cecoder-modal-mask')||(shell&&!main.contains(n)))return
  const role=roles.find(([,selector])=>n.matches(selector))?.[0]
  if(!role||item.mode==='review')return
  item.region=role;counts[role]=(counts[role]||0)+1
 }
 function finish(){
  const kind=counts.workspace?'工序工作台':counts.table||counts.filters?'列表与筛选':counts.form?'表单编辑':counts.panel||counts.heading||counts.title?'内容详情':'未识别'
  return {kind,shell,counts,regions:Object.entries(counts).map(([key,count])=>names[key]+' × '+count),available:kind!=='未识别'}
 }
 return {annotate,finish}
}
export function pageEvidence(root){
 const active=Array.from(root.querySelectorAll('[data-region]')).filter(n=>n.getClientRects().length&&n.clientWidth)
 const overflow=active.filter(n=>n.scrollWidth>n.clientWidth+2&&getComputedStyle(n).overflowX==='visible').map(n=>n.dataset.region)
 const strips=active.filter(n=>n.matches('[data-region=filters],[data-region=form]')).map(n=>({region:n.dataset.region,width:n.clientWidth,columns:getComputedStyle(n).gridTemplateColumns.split(' ').filter(x=>parseFloat(x)>0).length,gap:getComputedStyle(n).gap}))
 const main=active.find(n=>['main','workspace'].includes(n.dataset.region))||root
 const usableWidth=main.clientWidth,cramped=usableWidth<Math.min(root.clientWidth,280)
 return {mode:root.classList.contains('ce-reflow')?'reflow':'geometry',visibleRegions:active.length,usableWidth,cramped,overflow,strips}
}
export const pageSample=`<style>.page-header{display:block}.filters{display:flex;gap:2px}.filters select{width:90px}.filters input{width:430px}main{padding:2px}table{width:1100px}</style>
<main><div class="page-header"><div><h1>工序任务</h1><p class="page-subtitle">设计交付组 · 本周待办</p></div><button type="button" data-open-target="#instructions">查看说明</button></div>
<section id="instructions" hidden role="dialog" aria-label="处理说明"><h2>处理说明</h2><p>核对设计和开发进度后再分配工序。</p><button data-close>关闭</button></section>
<form class="filters"><label>任务名称<input placeholder="输入任务名称" name="query"></label><label>负责人<select name="owner"><option>全部</option><option>陈晓</option><option>林川</option></select></label><label>状态<select name="status"><option>全部</option><option>进行中</option><option>待评审</option></select></label><div class="actions"><button type="submit">校验条件</button></div></form>
<section class="panel"><h2 class="cecoder-card-header-title">任务清单</h2><table><thead><tr><th>工序</th><th>负责人</th><th>状态</th></tr></thead><tbody><tr><td>登录页交互走查</td><td>陈晓</td><td>进行中</td></tr><tr><td>消息中心视觉验收</td><td>林川</td><td>待评审</td></tr></tbody></table></section></main>`
