import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const url=x=>new URL(x,import.meta.url),b=await chromium.launch({channel:'chrome'}),ctx=await b.newContext({offline:true,viewport:{width:1600,height:1000}}),results=[],errors=[]
ctx.on('page',p=>{p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message))})
const btn=(p,name)=>p.getByRole('button',{name,exact:true}),widths=[1440,1024,768,692,390,320]
async function measure(p){return p.locator('#rendered').evaluate(root=>{
 const stage=root.closest('.ce-stage'),get=r=>root.querySelector(`[data-region=${r}]`),box=n=>n&&[n.clientWidth,n.scrollWidth,getComputedStyle(n).gap,getComputedStyle(n).paddingLeft],group=get('filters')||get('form');return {w:stage.clientWidth,overflow:stage.scrollWidth-stage.clientWidth,main:box(get('main')||get('workspace')||root),field:box(get('field')),grid:group&&getComputedStyle(group).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length,instances:root.querySelectorAll('[data-origin]').length,side:[...root.querySelectorAll('[data-source-tag=aside]')].map(n=>[n.offsetLeft,n.offsetWidth]),regions:[...root.querySelectorAll('[data-region]')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2&&getComputedStyle(n).overflowX==='visible').map(n=>n.dataset.region)}
})}
try{
 for(const name of ['list','form','./fixtures/task-list-self-contained.html','./fixtures/test-workbench-prd/index.html']){
 const p=await ctx.newPage();await p.goto(url('index.html#transform').href);const mode=p.getByLabel('渲染方式',{exact:true}),width=p.getByLabel('画布宽度',{exact:true}),check=btn(p,'实例对账'),save=btn(p,'导出 HTML 草稿')
 if(name==='list')await btn(p,'载入旧版重构示例（非保真）').click()
 if(name.startsWith('.')){
 const buffer=fs.readFileSync(url(name));await p.locator('input[type=file]').first().setInputFiles({name:'source.html',mimeType:'text/html',buffer});await p.waitForFunction(n=>document.querySelector('textarea').value.length===n,buffer.toString().replace(/\r/g,'').length)
 const fields=p.locator('fieldset textarea');for(let i=0;i<await fields.count();i++)await fields.nth(i).fill('验证内容'+i)
 if(name.includes('task-list'))for(const [key,v] of [['总条数','23'],['每页条数','10'],['当前页','1']])await p.locator('fieldset').getByLabel(key).fill(v)
 }
 const ids=()=>p.locator('#rendered [data-origin]').evaluateAll(ns=>ns.map(n=>n.dataset.origin)),orig=await ids();await mode.selectOption('geometry');await check.click();assert(await save.isEnabled());const before=name.startsWith('.')?await measure(p):null
 await mode.selectOption('reflow');assert(await save.isDisabled());assert.deepEqual(await ids(),orig);await check.click();assert(await save.isEnabled());const [file]=await Promise.all([p.waitForEvent('download'),save.click()]);const tmp=url('.page-'+process.pid+'.html');fs.writeFileSync(tmp,fs.readFileSync(await file.path()),{flag:'wx'})
 try{
 const draft=await ctx.newPage();await draft.goto(tmp.href);await draft.locator('#rendered.ce-reflow').waitFor()
 for(const w of widths){await width.selectOption(String(w));await draft.setViewportSize({width:w,height:900});if(name==='list'&&w===692)await draft.screenshot({path:url('p4c-692.png').pathname.replace(/^\/(?=[A-Z]:)/i,''),clip:{x:0,y:0,width:692,height:560},animations:'disabled'});const a=await measure(p),d=await measure(draft);console.log(name,w,a.overflow,a.grid,a.regions,a.main);assert(a.main[0]>=280&&d.main[0]>=280);assert.deepEqual(a.regions,[]);assert.deepEqual(d.regions,[]);assert.equal(a.w,w);assert.equal(a.overflow,0);assert.equal(d.overflow,0);assert.equal(a.grid,d.grid);assert.equal(d.instances,orig.length);if(before&&w===1440)assert.deepEqual(a.side,before.side);if(name==='form')assert.equal(a.grid,w<600?1:2);if(name==='list'){assert.equal(a.field[2],'8px');assert.equal(a.main[3],w>900?'24px':w<600?'12px':'16px');if(w<400)assert.equal(a.grid,1)}results.push({name,preview:a,offline:d})}
 if(name==='list'){await btn(draft,'查看说明').click();await draft.locator('dialog[open]').waitFor();await draft.keyboard.press('Escape');await draft.locator('dialog[open]').waitFor({state:'hidden'});await draft.locator('[data-slot=select-trigger]').first().click();await draft.getByRole('option',{name:'林川'}).click();assert.equal(await draft.locator('input[name=owner]').inputValue(),'林川')}
 if(name==='form'){await btn(draft,'确认分配').click();assert(await draft.locator('input[required]').first().evaluate(n=>!n.validity.valid))}
 await p.locator('.ce-quality button').first().click();const [report]=await Promise.all([p.waitForEvent('download'),btn(p,'下载验收报告').click()]);const r=JSON.parse(fs.readFileSync(await report.path()));assert.equal(r.layout.page.mode,'reflow');assert.equal(r.issues.length,0);assert.equal(r.text.missing.length,0);await mode.selectOption('geometry');assert.equal(await p.locator('#rendered.ce-reflow').count(),0);assert.equal(await btn(p,'下载验收报告').count(),0);await draft.close()
 }finally{fs.unlinkSync(tmp)}await p.close()
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(url('p4c-results.json'),JSON.stringify({results,errors},null,2))
}finally{console.log(errors);await b.close()}
