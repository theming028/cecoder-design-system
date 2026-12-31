const text=x=>typeof x==='string'&&!!x.trim(),unique=a=>new Set(a).size===a.length
const extra=(o,keys)=>Object.keys(o).filter(k=>!keys.split(' ').includes(k))
export function planPRD(d){
 const issues=[],stop=()=>({state:'clarify',issues:[...new Set(issues)]})
 if(!d||typeof d!=='object')return {state:'clarify',issues:['缺少需求清单']}
 for(const [key,name] of Object.entries({title:'页面名称',role:'使用角色',task:'主任务及结果'}))if(!text(d[key]))issues.push('请确认'+name)
 if(!['approval','list'].includes(d.pattern))issues.push('自动生成仅覆盖只读列表和单级审批，其他模式按原需求定制')
 if(d.mock!==true)issues.push('仅支持明确授权的模拟数据')
 if(!Array.isArray(d.unresolved)||d.unresolved.length)issues.push('请先确认未决项：'+(d.unresolved||'未提供 unresolved'))
 const approval=d.pattern==='approval',p=d.permissions,a=d.approval,f=d.filter
 if(typeof p?.view!=='boolean'||approval&&[p?.approve,p?.reject].some(x=>typeof x!=='boolean'))issues.push('请明确查看权限及各审批动作权限')
 if(p&&extra(p,approval?'view approve reject':'view').length)issues.push('存在未支持的权限，不能忽略')
 if(!approval&&a)issues.push('只读列表不含审批操作')
 if(p?.view===false&&(p.approve||p.reject))issues.push('无查看权限与允许审批冲突')
 if(d.workspace&&d.workspace.secondary!=null&&!text(d.workspace.secondary))issues.push('请确认二级菜单名称')
 const unknown=extra(d,'title role task pattern mock workspace fields search filter pageSize permissions approval rows unresolved')
 if(unknown.length)issues.push('尚未适配：'+unknown.join('、'))
 if(!Array.isArray(d.fields)||!d.fields.length||d.fields.some(x=>!text(x?.id)||!/^\w+$/.test(x.id)||['id','reason','__proto__','constructor','prototype'].includes(x.id)||!text(x.label)||extra(x,'id label detailOnly').length||x.detailOnly!=null&&typeof x.detailOnly!=='boolean')||!unique(d.fields.map(x=>x.id))||d.fields[0].detailOnly)issues.push('字段需唯一 id、名称，首列为可见记录名')
 if(!Number.isSafeInteger(d.pageSize)||d.pageSize<1)issues.push('请确认每页条数')
 if(!Array.isArray(d.rows)||d.rows.some(r=>!text(r?.id))||!unique(d.rows.map(r=>r.id)))issues.push('请提供带唯一字符串 id 的模拟记录，可为空数组')
 if(d.workspace!==null&&(!text(d.workspace?.primary)||d.workspace.crumbOwner!=='shell'||!Array.isArray(d.workspace.breadcrumb)||!d.workspace.breadcrumb.length||!d.workspace.breadcrumb.every(text)||extra(d.workspace,'primary secondary breadcrumb crumbOwner').length))issues.push('请确认工作空间菜单及路径，独立页面填 null')
 if(issues.length)return stop()
 const ids=d.fields.map(x=>x.id)
 if(d.rows.some(r=>!(text(r[ids[0]])||Number.isFinite(r[ids[0]]))))issues.push('记录名称不能为空')
 if(!Array.isArray(d.search)||!unique(d.search)||d.search.some(k=>!ids.includes(k)))issues.push('请确认搜索字段，无搜索请填 []')
 if(f!==null&&(!ids.includes(f?.id)||!Array.isArray(f.values)||!f.values.length||!f.values.every(text)||!unique(f.values)||extra(f,'id values').length))issues.push('筛选字段与可选值不完整，无筛选请填 null')
 if(approval&&(!a||!f||!Array.isArray(f.values)||typeof a.reasonRequired!=='boolean'||![a.pending,a.approve,a.reject].every(v=>text(v)&&f.values.includes(v))||!unique([a.pending,a.approve,a.reject])||extra(a,'pending approve reject reasonRequired').length))issues.push('需明确待处理与两种结果状态、驳回理由规则')
 if(issues.length)return stop()
 for(const r of d.rows){
  if(ids.some(k=>!Object.hasOwn(r,k)||!(r[k]===null||typeof r[k]==='string'||Number.isFinite(r[k])))||Object.keys(r).some(k=>!ids.includes(k)&&k!=='id'&&!(approval&&k==='reason'))||f&&!f.values.includes(r[f.id])||r.reason!=null&&typeof r.reason!=='string'||approval&&r[f.id]===a.reject&&a.reasonRequired&&!text(r.reason))issues.push('记录字段、状态或理由与需求不符：'+r.id)
 }
 if(issues.length)return stop()
 const actions=p.view?['详情',...(p.approve?['通过']:[]),...(p.reject?['驳回']:[])]:[]
 return {state:'ready',title:d.title,role:d.role,task:d.task,pattern:d.pattern,permissions:p,workspace:d.workspace,scope:d.workspace?'workspace':'standalone',mock:true,actions,fields:d.fields.map(x=>[x.id,x.label,x.detailOnly?'详情':'列表与详情']),states:p.view?['ready','empty',...(d.search.length||f?['no-results']:[]),...(p.approve||p.reject?['success']:['readonly'])]:['denied'],components:p.view?['PageState','PageHeader','ListToolbar','DataList','Dialog','DetailGroup',...(p.reject?['Textarea']:[])]:['PageHeader','PageState'],filter:f,search:d.search,pageSize:d.pageSize,transitions:approval&&p.view?Object.fromEntries(['approve','reject'].filter(k=>p[k]).map(k=>[k,{from:a.pending,to:a[k],reasonRequired:k==='reject'&&a.reasonRequired}])):{},verification:'仅清单校验，未验证页面行为或生产权限'}
}
