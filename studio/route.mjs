import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const router=JSON.parse(readFileSync(new URL('../router.json',import.meta.url),'utf8'))
export function plan(id,...flags){
 const rule=router.studioRules.find(r=>r.id===id),mount=flags.includes('mount')
 if(!rule||flags.some(x=>!Object.hasOwn(rule.requires,x)&&x!=='mount')||(mount&&!['html-renovation','mastergo-to-html','new-page','prototype-upgrade'].includes(id)))return {status:'clarify',choices:router.studioRules.map(r=>[r.id,Object.keys(r.requires)]),reason:'确认单一任务及其材料标记；仅生成类任务可追加 mount'}
 const step=r=>({id:r.id,baseline:r.baseline,read:[router.studioGuide+' §'+r.workflow,...(r.components?router.componentAssets:[]),...r.read],produce:r.produce,verify:r.verify})
 const missing=Object.entries(rule.requires).filter(([key])=>!flags.includes(key)).map(([,label])=>label)
 const steps=[step(rule)]
 if(mount){const shell=router.studioRules.find(r=>r.id==='process-shell');steps.push({...step(shell),requiresBeforeStart:Object.values(shell.requires)})}
 return {status:missing.length?'blocked':'declared',missing,steps}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const result=plan(...process.argv.slice(2));console.log(JSON.stringify(result,null,2));if(result.status!=='declared')process.exitCode=2}
