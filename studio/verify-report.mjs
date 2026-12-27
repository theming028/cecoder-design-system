import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const scripts=JSON.parse(fs.readFileSync(path.join(cwd,'package.json'),'utf8')).scripts
const files=scripts.test.split(/\s*&&\s*/).map(command=>{
  const match=/^node ([\w-]+\.mjs)$/.exec(command)
  if(!match) throw Error('未识别测试命令：'+command)
  return match[1]
})
const dir=fs.mkdtempSync(path.join(cwd,'..','..','P6-A-verify-'))
console.log(dir)
const report={started:new Date().toISOString(),node:process.version,platform:process.platform,status:'running',steps:['build.mjs',...files].map(file=>({file,status:'pending'}))}
if(process.argv.includes('--real')){
  report.release='blocked'
  report.steps.push({file:'check-p3h.mjs',args:['--decision'],status:'pending',evidence:'real-pages.json'})
}
function save(){
  const dest=path.join(dir,'report.json')
  fs.writeFileSync(dest+'.tmp',JSON.stringify(report,null,2))
  fs.renameSync(dest+'.tmp',dest)
}
for(const step of report.steps){
  step.log=step.file+'.log'
  const env={...process.env}
  if(step.file==='check-state.mjs'){
    step.matrix='state-matrix.json'
    env.CE_STATE_REPORT=path.join(dir,step.matrix)
  }
  if(step.evidence)env.CE_REAL_REPORT=dir
  step.status='running';save()
  const start=Date.now(),fd=fs.openSync(path.join(dir,step.log),'wx')
  let result
  try{result=spawnSync(process.execPath,[step.file,...(step.args||[])],{cwd,env,stdio:['ignore',fd,fd]})}
  finally{fs.closeSync(fd)}
  step.ms=Date.now()-start
  step.exit=result.status
  if(result.error||result.signal)step.error=result.error?.message||result.signal
  step.status=result.status===0&&!step.error?'passed':'failed'
  console.log(step.status,step.file,step.ms+'ms')
  if(step.status==='failed'){
    process.exitCode=result.status||1
    for(const next of report.steps)if(next.status==='pending')next.status='skipped'
    break
  }
  save()
}
report.status=report.steps.every(s=>s.status==='passed')?'passed':'failed'
report.finished=new Date().toISOString();save()
