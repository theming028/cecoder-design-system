// components: PageHeader, Button, Tabs, TabsList, TabsTrigger, Table, TableHeader, TableRow, TableHead, TableBody, TableCell, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Textarea, Tag, Empty
// title: 工作任务审批
function App(){
 const [data,save]=React.useState([
  ['校对设备巡检手册','林晓','12/26 10:20',1,'','核对新版手册中的巡检周期和负责人联系方式。'],
  ['复核工单分派规则','唐宁','12/26 09:15',1,'','核对紧急工单的分派流程。'],
  ['归档培训签到记录','苏雨','12/25 16:30',2,'','归档本月培训记录。'],
  ['补充仓库盘点清单','秦川','12/25 14:10',3,'请补充签字页','提交库存盘点资料。'],
  ['确认值班交接表','周南','12/24 17:30',2,'','确认本周交接信息。']]);
 const [status,filter]=React.useState(0),[id,show]=React.useState(-1),[reject,setReject]=React.useState(false),[reason,type]=React.useState(''),[error,warn]=React.useState(false),[message,notify]=React.useState('');
 const names=['全部','待审批','已通过','已驳回'],row=data[id],rows=data.map((r,i)=>({r,i})).filter(({r})=>!status||r[3]===status),field=React.useRef(null),trigger=React.useRef(null),heading=React.useRef(null);
 function close(){show(-1);setReject(false);type('');warn(false);requestAnimationFrame(()=>{(trigger.current?.isConnected?trigger.current:heading.current)?.focus()})}
 function submit(next){if(row?.[3]!==1)return;if(next===3&&!reason.trim()){warn(true);field.current?.focus();return}save(data.map((r,i)=>i!==id?r:[...r.slice(0,3),next,next===3?reason.trim():'',r[5]]));notify(row[0]+' · '+names[next]);close()}
 const btn=(label,variant,onClick,key=label)=>h(Button,{variant,onClick,key},label);
 return h('main',{id:'review-page'},
  h('style',null,`body{margin:0;overflow:auto;background:var(--color-bg-2);font-size:14px}#review-page{padding:22px 18px;display:grid;gap:14px;grid-template-columns:minmax(0,1fr);max-width:1080px;margin:auto}#review-page p{color:var(--muted-foreground)}#review-page table{width:100%}#review-page td,#review-page th{text-align:left;padding:8px 5px;font-size:13px}#review-page td:first-child{white-space:normal}#review-page [role=status]{color:var(--primary)}.task-review p{line-height:1.65}.task-review [role=alert]{color:var(--destructive)}.task-review textarea{margin:8px 0}`),
  h('div',{ref:heading,tabIndex:-1},h(PageHeader,{title:'工作任务审批',description:'负责人视图 · 模拟数据，刷新后恢复初始记录',shellBreadcrumb:true})), 
  h(Tabs,{value:status,onValueChange:v=>{filter(v);notify('')}},h(TabsList,{variant:'line','aria-label':'按状态筛选'},...names.map((n,i)=>h(TabsTrigger,{key:i,value:i},n+' '+data.filter(r=>!i||r[3]===i).length)))),
  rows.length?h(Table,null,h(TableHeader,null,h(TableRow,null,...['工作任务','提交人','提交时间','状态','操作'].map(n=>h(TableHead,{key:n},n)))),h(TableBody,null,...rows.map(({r,i})=>h(TableRow,{key:i},...r.slice(0,3).map((v,j)=>h(TableCell,{key:j},v)),h(TableCell,null,h(Tag,{tone:['','info','success','danger'][r[3]]},names[r[3]])),h(TableCell,null,btn('详情','link',e=>{trigger.current=e.currentTarget;show(i);notify('')})))))):h(Empty,null,'暂无'+names[status]+'的任务',btn('查看全部','link',()=>filter(0))),
  h('div',{role:'status'},message),
  h(Dialog,{open:!!row,onOpenChange:v=>{if(!v)close()}},row&&h(DialogContent,{className:'task-review'},h(DialogHeader,null,h(DialogTitle,null,reject?'驳回任务':'任务详情'),h(DialogDescription,null,row[1]+' 提交于 '+row[2])),h('strong',null,row[0]),h('p',null,row[5]),row[4]&&h('p',null,'驳回理由：'+row[4]),
   reject&&h('div',null,h('label',{htmlFor:'reason'},'驳回理由（必填）'),h(Textarea,{id:'reason',ref:field,required:true,autoFocus:true,value:reason,'aria-invalid':error,'aria-describedby':error?'reason-error':undefined,onChange:e=>{type(e.target.value);warn(false)}}),error&&h('div',{id:'reason-error',role:'alert'},'请输入驳回理由，不能只输入空格。')),
   h(DialogFooter,null,row[3]!==1?btn('关闭','outline',close):reject?[btn('取消','outline',()=>{setReject(false);warn(false)}),btn('确认驳回','destructive',()=>submit(3))]:[btn('驳回','outline',()=>setReject(true)),btn('通过','default',()=>submit(2))]))));
}
