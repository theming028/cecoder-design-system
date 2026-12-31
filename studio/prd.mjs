import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {planPRD} from './prd-plan.mjs'
const [input,out]=process.argv.slice(2),local=f=>fileURLToPath(new URL(f,import.meta.url))
if(!input||input==='--help'){console.log('node studio/prd.mjs 需求.json [新页面.html]；省略输出仅预检。格式见 studio/prd-example.json。');process.exit(0)}
const d=JSON.parse(fs.readFileSync(input,'utf8')),plan=planPRD(d)
if(plan.state!=='ready'||!out){console.log(JSON.stringify(plan));process.exit(plan.state==='ready'?0:2)}
const map=out+'.mapping.json'
if(!/\.html$/i.test(out)||[out,map].some(x=>fs.existsSync(x)))throw Error('请用新的 HTML 文件名，页面和映射均不覆盖')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ce-prd-')),file=f=>path.join(tmp,f)
try{
 const view=fs.readFileSync(local('prd-view.js'),'utf8'),brief=d.permissions.view?d:{...d,rows:[]}
 const encoded=JSON.stringify(brief).replaceAll('<','\\u003c').replaceAll('>','\\u003e')
 fs.writeFileSync(file('source.js'),`${view.split('\n')[0]}\n// title: ${d.title.replace(/[\r\n\u2028\u2029]/g,' ')}\nconst brief=${encoded};\n${view.slice(view.indexOf('\n')+1)}`)
 const render=(...opts)=>execFileSync(process.execPath,[local('page.mjs'),file('source.js'),...opts],{stdio:['ignore','pipe','pipe']})
 render(file('standalone.html'))
 if(d.workspace){fs.writeFileSync(file('config.json'),JSON.stringify(d.workspace));render(file('workspace.html'),file('config.json'))}
 fs.copyFileSync(file(d.workspace?'workspace.html':'standalone.html'),out,fs.constants.COPYFILE_EXCL)
 fs.writeFileSync(map,JSON.stringify(plan,null,2),{flag:'wx'});console.log(out,map)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
