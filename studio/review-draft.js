// components: PageHeader, FormSection, Field, FieldLabel, Textarea, ResourcePicker, AIResultPanel, StickyActions
// title: 资料摘要核对
function App(){
 const [source,edit]=React.useState(''),[files,pick]=React.useState([]),[status,set]=React.useState('idle'),[accepted,accept]=React.useState(false),[fail,simulate]=React.useState(false)
 const busy=status==='running',field=React.useRef(null),[error,warn]=React.useState('')
 const items=[{id:'a',label:'需求说明',path:'资料 / 产品'},{id:'b',label:'验收记录',path:'资料 / 测试'},{id:'c',label:'归档资料',disabled:true}]
 const reset=()=>{set('idle');accept(false);warn('')}
 function run(){if(!source.trim()){warn('请填写原文');field.current?.focus();return}warn('');accept(false);set('running')}
 React.useEffect(()=>{if(!busy)return;const timer=setTimeout(()=>{set(fail?'failed':'done');simulate(false)},900);return ()=>clearTimeout(timer)},[busy,fail])
 const message={idle:'等待生成',running:'本地模拟生成中',failed:'模拟失败，输入已保留',done:accepted?'已采纳，未写入原文':'请核对以下建议',stopped:'已停止，未修改原文'}[status]
 return h('main',{style:{display:'grid',gridTemplateColumns:'minmax(0,1fr)',padding:16,gap:20}},
 h(PageHeader,{title:'资料摘要核对',description:'模拟数据 · 本地拼接示例，不调用模型、不上传文件，刷新即恢复',shellBreadcrumb:true}),
 h(FormSection,{title:'输入内容',disabled:busy},h(Field,null,h(FieldLabel,{htmlFor:'draft'},'原文'),h(Textarea,{id:'draft',ref:field,value:source,disabled:busy,'aria-invalid':!!error,'aria-describedby':error?'warning':undefined,onChange:e=>{edit(e.target.value);reset()}}),error&&h('span',{role:'alert',id:'warning'},error))),
 h(ResourcePicker,{title:'参考资料（可选）',items:items.map(x=>({...x,disabled:busy||x.disabled})),value:files,max:1,onChange:v=>{pick(v);reset()}}),
 h(AIResultPanel,{title:'生成结果',status,message,original:source,result:'摘要：'+source.trim()+(files.length?'\n参考：'+items.find(x=>x.id===files[0]).label:''),accepted,onAccept:()=>accept(true),onStop:()=>set('stopped'),onRetry:()=>{simulate(false);run()}}),
 h(StickyActions,{busy,hint:accepted?'已采纳建议':'仅本地预览',primary:{id:'run',label:'生成建议',onClick:()=>{simulate(false);run()}},actions:[{id:'fail',label:'模拟失败',onClick:()=>{simulate(true);run()}}]}))
}
