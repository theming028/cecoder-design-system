import fs from 'node:fs'
const text=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const router=JSON.parse(text('../router.json'))
const [id,...args]=process.argv.slice(2)
const rule=router.studioRules.find(r=>r.id===id)
function stop(reason){console.error(reason);process.exit(2)}
if(!rule)stop('任务：'+router.studioRules.map(r=>r.id).join(' '))
const sections=text('WORKFLOW.md').split(/^## /m).slice(1)
const catalog=JSON.parse(text('catalog.json')),api=JSON.parse(text('nova-api.json')).modules
const fidelity=['html-renovation','mastergo-to-html'].includes(id)
const wanted=new Set(fidelity?['保真换件',rule.workflow]:['资产与优先级',rule.workflow]),items=[]
const optional={prd:'P5-D',state:'P5-E',offline:'P4-F+',accept:'验收与构建',decision:'页面决策与高频交互',sort:'P5-C2',mapping:'P5-C ·'}
for(const term of args){
 if(Object.hasOwn(optional,term)){
  if((term==='prd'&&id!=='new-page')||(['decision','sort','mapping'].includes(term)&&id!=='html-renovation'))stop('任务与章节不匹配：'+term)
  wanted.add(optional[term]);continue
 }
 const c=catalog.find(c=>c.slug===term||c.label===term)
 const modules=Object.entries(api).filter(([k,v])=>k===term||v.includes(term))
 if(!c&&!modules.length)stop('未找到组件或章节：'+term)
 items.push({component:c,source:modules.map(([k])=>'studio/nova/'+k+'.tsx'),exports:modules.flatMap(([,v])=>v)})
}
console.log(JSON.stringify({route:id,baseline:rule.baseline,requires:rule.requires,produce:rule.produce,verify:rule.verify,assets:rule.read,items,scope:'仅查询规范，未验证材料、实现或权限。组合装配另查 process-shell。'}))
for(const prefix of wanted){const section=sections.find(s=>s.startsWith(prefix));if(!section)stop('缺失章节 '+prefix);console.log('## '+section.trim())}
