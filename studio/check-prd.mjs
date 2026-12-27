import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {planPRD} from './prd-plan.mjs'
const local=f=>fileURLToPath(new URL(f,import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'prd-')),tmp=f=>path.join(dir,f),example=JSON.parse(fs.readFileSync(local('prd-example.json')))
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({offline:true}),errors=[];p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message))
function generate(name,d){const file=tmp(name+'.html');fs.writeFileSync(tmp('brief.json'),JSON.stringify(d));execFileSync(process.execPath,[tmp('prd.mjs'),tmp('brief.json'),file],{stdio:'pipe'});assert.deepEqual(JSON.parse(fs.readFileSync(file+'.mapping.json')),planPRD(d));return file}
try{
 for(const f of 'prd.mjs prd-plan.mjs prd-view.js page.mjs workspace-policy.mjs base.css nova-api.json nova-runtime.js nova-runtime.css space.html'.split(' '))fs.copyFileSync(local(f),tmp(f))
 for(const bad of [{role:''},{task:''},{permissions:{view:true}},{mock:false},{unresolved:['权限']},{approval:{}},{search:['unknown']},{pageSize:0},{workspace:{}},{fields:[]},{rows:[example.rows[0],example.rows[0]]},{workflow:'多级'}])assert.equal(planPRD({...example,...bad}).state,'clarify')
 assert.throws(()=>generate('blocked',{...example,mock:false}));assert(!fs.existsSync(tmp('blocked.html')))
 await p.goto(new URL('index.html#start/fresh',import.meta.url).href);const checker=p.getByLabel('检查需求清单');await checker.setInputFiles(local('prd-example.json'));await p.getByText(/清单可生成/).waitFor({state:'attached'});await checker.setInputFiles(tmp('brief.json'));await p.getByText(/仅支持明确授权/).waitFor({state:'attached'})
 const file=generate('approval',example);assert.throws(()=>generate('approval',example))
 for(const width of [1440,1360]){
 await p.setViewportSize({width,height:900});await p.goto(pathToFileURL(file).href);const r=p.frameLocator('#process-slot iframe'),rows=r.locator('tbody tr'),button=name=>r.getByRole('button',{name,exact:true}),click=name=>button(name).click(),search=r.locator('.ce-lt-search input'),dialog=r.getByRole('dialog')
 await search.waitFor();assert.equal(await rows.count(),4);assert(await r.locator('body').evaluate(n=>n.scrollWidth<=innerWidth+1));await search.fill('林晓');assert.equal(await rows.count(),1);await search.fill('不存在');await click('清空条件');assert.equal(await rows.count(),4)
 const filter=async name=>{await r.locator('.ce-lt-filter').click();await r.getByRole('menuitemradio',{name,exact:true}).click();await r.getByRole('menu').waitFor({state:'hidden'})}
 await filter('待审批');assert.equal(await rows.count(),2);await click('查看详情 任务看板优化');await click('驳回');await dialog.locator('textarea').fill('   ');await click('确认驳回');await dialog.getByRole('alert').waitFor();await dialog.locator('textarea').fill('补充用例');await click('确认驳回');await dialog.waitFor({state:'hidden'});assert.equal(await rows.count(),1);await click('查看详情 知识库目录调整');await click('通过');await dialog.waitFor({state:'hidden'});await r.getByText('未找到匹配记录').waitFor();await filter('已驳回');await click('查看详情 任务看板优化');await dialog.getByText('补充用例').waitFor();assert.equal(await button('通过').count(),0);await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
 }
 const list={...example,pattern:'list',title:'发布记录',task:'查看记录',workspace:null,permissions:{view:true},approval:undefined,rows:example.rows.map(({reason,...r})=>r),pageSize:2}
 const readOnly=generate('list',list);await p.goto(pathToFileURL(readOnly).href);await p.getByText('下一页').click();await p.getByText('项目归档提醒').click();await p.getByRole('button',{name:'查看详情 项目归档提醒'}).click();await p.getByRole('dialog').waitFor();assert.equal(await p.getByRole('button',{name:'通过'}).count(),0);await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'hidden'})
 for(const width of [320,390,612,692,1024]){await p.setViewportSize({width,height:760});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width))}
 const denied=generate('denied',{...list,permissions:{view:false}});assert(!fs.readFileSync(denied,'utf8').includes('任务看板优化'));await p.goto(pathToFileURL(denied).href);await p.getByText('暂无查看权限').waitFor()
 await p.goto(pathToFileURL(generate('empty',{...list,rows:[]})).href);await p.getByText('暂无数据').waitFor();assert.deepEqual(errors,[]);console.log('PASS PRD: 12 blockers, offline shell x2, approval, read-only, denied, empty, mobile, no overwrite')
}finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
