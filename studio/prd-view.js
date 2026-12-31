// components: PageState, PageHeader, ListToolbar, DataList, Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter, DetailGroup, Button, Textarea, Tag
function App(){
 const d=brief,p=d.permissions,f=d.filter,a=d.approval,first=d.fields[0].id
 const [data,save]=React.useState(d.rows),[query,type]=React.useState(''),[state,filter]=React.useState(''),[page,go]=React.useState(1),[id,open]=React.useState(null),[reject,ask]=React.useState(false),[reason,write]=React.useState(''),[error,warn]=React.useState(''),[message,notify]=React.useState('')
 const field=React.useRef(null),trigger=React.useRef(null),heading=React.useRef(null),row=data.find(r=>r.id===id),pending=a&&row&&row[f.id]===a.pending
 const matches=data.filter(r=>(!state||r[f.id]===state)&&(!query.trim()||d.search.some(k=>String(r[k]??'').toLowerCase().includes(query.trim().toLowerCase()))))
 const current=Math.min(page,Math.max(1,Math.ceil(matches.length/d.pageSize)))
 const reset=()=>{type('');filter('');go(1);notify('')}
 function close(){open(null);warn('');write('');ask(false);requestAnimationFrame(()=>{(trigger.current?.isConnected?trigger.current:heading.current)?.focus()})}
 function commit(key){
  if(!p.view||!pending||!p[key]||reject!==(key==='reject'))return
  if(reject&&a.reasonRequired&&!reason.trim()){warn('请填写驳回理由');field.current?.focus();return}
  save(data.map(r=>r.id===id?{...r,[f.id]:a[key],reason:reject?reason.trim():''}:r));notify(row[first]+' · '+a[key]+'（模拟）');close()
 }
 const columns=d.fields.filter(x=>!x.detailOnly).map(x=>({id:x.id,label:x.label,render:r=>x.id===f?.id?h(Tag,null,r[x.id]):r[x.id]??'—'}))
 columns.push({id:'$detail',label:'操作',render:r=>h(Button,{variant:'ghost','aria-label':'查看详情 '+r[first],onClick:e=>{trigger.current=e.currentTarget;open(r.id)}},'查看详情')})
 const toolbar=h(ListToolbar,{title:'记录',total:matches.length,search:d.search.length?{value:query,placeholder:'搜索'+d.fields.filter(x=>d.search.includes(x.id)).map(x=>x.label).join('、'),onChange:v=>{type(v);go(1);notify('')}}:undefined,filter:f?{label:d.fields.find(x=>x.id===f.id).label,value:state,options:['',...f.values].map(value=>({value,label:value||'全部'})),onChange:v=>{filter(v);go(1);notify('')}}:undefined})
 const phase=!p.view?'denied':!matches.length?(query.trim()||state?'no-results':'empty'):!a||(!p.approve&&!p.reject)?'readonly':'ready'
 const panel=h('section',{className:'prd-panel'},p.view&&toolbar,h(PageState,{state:phase,onClear:reset,description:phase==='no-results'?'试试其他关键词或筛选条件。':undefined},matches.length>0&&h(DataList,{label:d.title,rows:matches.slice((current-1)*d.pageSize,current*d.pageSize),columns,rowKey:r=>r.id,pager:{page:current,size:d.pageSize,total:matches.length,onChange:go}})))
 return h('main',{id:'prd-page'},h('style',null,`body{background:var(--color-bg-2);margin:0}#prd-page{max-width:1080px;margin:auto;padding:clamp(12px,3vw,24px);display:grid;grid-template-columns:minmax(0,1fr);gap:16px;color:var(--foreground);font:14px/1.5 var(--ce-font)}.prd-panel{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:16px;background:var(--card);border:1px solid var(--border);border-radius:10px;min-width:0}.prd-panel td:first-child{white-space:normal;overflow-wrap:anywhere;min-width:120px}.prd-panel td,.prd-panel th{padding:8px;text-align:left}.prd-reason{display:grid;gap:6px}.prd-reason [role=alert]{color:var(--destructive)}#prd-page [role=status]:empty{display:none}`),
 h('div',{ref:heading,tabIndex:-1},h(PageHeader,{title:d.title,description:d.role+' · 模拟数据，仅本地预览，刷新后恢复',shellBreadcrumb:!!d.workspace})),message&&h(PageState,{state:'success',message}),panel,
 p.view&&h(Dialog,{open:!!row,onOpenChange:v=>{if(!v)close()}},row&&h(DialogContent,{style:{maxHeight:'85vh',overflowY:'auto'}},
 h(DialogHeader,null,h(DialogTitle,null,reject?'驳回申请':'查看详情'),h(DialogDescription,null,'模拟操作，不提交业务系统。')),
 h(DetailGroup,{title:String(row[first]??'记录'),items:[...d.fields.slice(1).map(x=>({...x,value:row[x.id]})),...(row.reason?[{id:'reason',label:'驳回理由',value:row.reason}]:[])]}),
 reject&&h('div',{className:'prd-reason'},h('label',{htmlFor:'prd-reason'},a.reasonRequired?'驳回理由（必填）':'驳回理由'),h(Textarea,{id:'prd-reason',ref:field,autoFocus:true,required:a.reasonRequired,value:reason,'aria-invalid':!!error,'aria-describedby':error?'prd-error':undefined,onChange:e=>{write(e.target.value);warn('')}}),error&&h('span',{id:'prd-error',role:'alert'},error)),
 h(DialogFooter,null,h(Button,{variant:'outline',onClick:close},'取消'),pending&&p.reject&&h(Button,{variant:reject?'default':'outline',onClick:()=>reject?commit('reject'):ask(true)},reject?'确认驳回':'驳回'),pending&&p.approve&&!reject&&h(Button,{onClick:()=>commit('approve')},'通过')))))
}
