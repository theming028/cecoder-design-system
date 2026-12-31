// components: PageHeader, PageState, Button, Textarea, Input, Field, FieldLabel, Select, SelectContent, SelectTrigger, SelectItem, SelectValue
// title: 交付说明 · 状态与恢复
function App(){
 const scenarios={ready:'正常编辑',loading:'首次加载',empty:'暂无数据','no-results':'搜索无结果',error:'加载失败',denied:'无查看权限',partial:'数据不完整',readonly:'只读',submitting:'提交中','submit-error':'提交失败',success:'保存成功'}
 const [phase,set]=React.useState('ready'),[text,edit]=React.useState('已核对任务清单，待补充验收记录。'),[invalid,warn]=React.useState(false),[query,search]=React.useState(''),[count,tally]=React.useState(0)
 const lock=React.useRef(false),field=React.useRef(null),timer=React.useRef(),lookup=React.useRef(null),heading=React.useRef(null)
 React.useEffect(()=>()=>clearTimeout(timer.current),[])
 const busy=phase==='submitting'||lock.current,readOnly=['partial','readonly'].includes(phase)
 function change(v){if(lock.current||!Object.hasOwn(scenarios,v))return;warn(false);search(v==='no-results'?'采购申请':'');set(v)}
 function settle(next,done){if(lock.current)return;lock.current=true;set(next);timer.current=setTimeout(()=>{lock.current=false;set(done);if(done==='success')tally(n=>n+1);requestAnimationFrame(()=>heading.current?.focus())},650)}
 function save(fail=false){if(lock.current||readOnly||['denied','loading','empty','no-results','error'].includes(phase))return;if(!text.trim()){warn(true);field.current?.focus();return}settle('submitting',fail?'submit-error':'success')}
 const description={error:'暂时无法读取交付说明，重试后恢复当前草稿。',empty:'当前项目还没有交付记录。','no-results':'换个关键词，或清空条件查看全部记录。',partial:'附件信息暂不可用，补齐前仅可查看。',readonly:'可以查看和复制内容，不能修改。',denied:'请联系项目负责人确认访问权限。','submit-error':'内容已保留，请核对后重新提交。',submitting:'请勿重复提交。',success:'仅更新本次模拟状态，不写入业务系统。'}[phase]
 return h('main',{id:'state-demo'},
 h('style',null,`body{margin:0;background:var(--color-bg-2)}#state-demo{margin:auto;max-width:820px;display:grid;grid-template-columns:minmax(0,1fr);gap:16px;padding:clamp(12px,3vw,24px);color:var(--foreground);font:14px/1.5 var(--ce-font)}#state-demo article{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:16px;min-width:0}#state-demo .demo-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#state-demo small{font-size:12px;color:var(--muted-foreground)}#state-demo .demo-end{justify-content:flex-end;margin-top:16px}#state-demo h2{font:600 16px/24px var(--ce-font);margin:0 0 14px}#state-demo textarea{min-height:124px;resize:vertical}#state-demo #required-note{color:var(--destructive)}#state-demo .demo-line small{margin-right:auto}`),
 h('div',{ref:heading,tabIndex:-1},h(PageHeader,{title:'交付说明',description:'状态演练 · 全部使用模拟数据，刷新后恢复',shellBreadcrumb:true})),
 h('div',{className:'demo-line'},h('span',null,'预览状态'),h(Select,{value:phase,disabled:lock.current,onValueChange:change},h(SelectTrigger,{'aria-label':'预览状态'},h(SelectValue,null,scenarios[phase])),h(SelectContent,{alignItemWithTrigger:false},Object.entries(scenarios).map(([value,label])=>h(SelectItem,{key:value,value},label)))),h(Button,{variant:'ghost',disabled:lock.current,onClick:()=>change('ready')},'恢复正常')),
 h('article',null,phase!=='denied'&&h('div',{style:{marginBottom:16}},h(Input,{ref:lookup,'aria-label':'搜索交付记录',placeholder:'搜索交付记录',value:query,disabled:busy||['loading','partial','readonly','empty','error','submit-error'].includes(phase),onChange:e=>{const q=e.currentTarget.value;search(q);set('工作空间交付核对'.includes(q.trim())?'ready':'no-results')}})),
 h(PageState,{state:phase,description,onRetry:phase==='submit-error'?()=>save():()=>settle('loading','ready'),onClear:()=>{change('ready');lookup.current?.focus()}},
 h('h2',null,'工作空间交付核对'),h(Field,null,h(FieldLabel,{htmlFor:'delivery'},'交付说明（必填）'),h(Textarea,{id:'delivery',ref:field,value:text,readOnly,disabled:busy,required:true,'aria-invalid':invalid,'aria-describedby':invalid?'required-note':undefined,onChange:e=>{edit(e.currentTarget.value);warn(false);if(['success','submit-error'].includes(phase))set('ready')}}),invalid&&h('span',{role:'alert',id:'required-note'},'请填写交付说明')),
 !readOnly&&h('div',{className:'demo-line demo-end'},h('small',null,'本次已保存 '+count+' 次'),h(Button,{variant:'outline',disabled:busy,onClick:()=>save(true)},'模拟提交失败'),h(Button,{disabled:busy,onClick:()=>save()},busy?'保存中…':'保存')))),
 h('small',null,'试一试：修改说明 → 模拟提交失败 → 重新提交。检查输入内容是否保留。'))
}
