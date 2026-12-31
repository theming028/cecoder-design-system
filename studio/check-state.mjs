import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const local=f=>fileURLToPath(new URL(f,import.meta.url)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ce-state-')),page=path.join(tmp,'state.html'),shell=path.join(tmp,'shell.html')
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({offline:true}),errors=[];p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message))
try{
 for(const args of [[page],[shell,local('state-workspace.json')]])execFileSync(process.execPath,[local('page.mjs'),local('state-demo.js'),...args])
 await p.goto(pathToFileURL(page).href)
 const phase=(r,s)=>r.locator(`[data-phase="${s}"]`).waitFor(),btn=(r,name)=>r.getByRole('button',{name,exact:true}),choose=async(r,name)=>{await r.getByRole('combobox').click();await r.getByRole('option',{name,exact:true}).click();await r.getByRole('listbox').waitFor({state:'hidden'})}
 await phase(p,'ready');await p.evaluate(()=>document.fonts.ready.then(()=>true))
 const matrix=[]
 for(const [name,s] of Object.entries({'正常编辑':'ready','首次加载':'loading','暂无数据':'empty','搜索无结果':'no-results','无查看权限':'denied','数据不完整':'partial','只读':'readonly','提交中':'submitting','提交失败':'submit-error','保存成功':'success','加载失败':'error'})){
  if(s!=='ready')await choose(p,name)
  await phase(p,s)
  for(const width of [320,390,612,692,1024]){
   await p.setViewportSize({width,height:800})
   let light
   for(const theme of ['light','dark']){
    const key=`${s}/${width}/${theme}`
    const sample=await p.evaluate(async theme=>{
     const root=document.documentElement
     root.classList.toggle('dark',theme==='dark')
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
     const box=document.querySelector('article'),host=box.querySelector('[data-slot=page-state]'),text=box.querySelector('textarea')
     const nodes=[host,...box.querySelectorAll('button,textarea,[role=status],[role=alert]')]
     const bad=nodes.filter(n=>{const r=n.getBoundingClientRect(),b=box.getBoundingClientRect();return !r.width||!r.height||r.left<b.left-1||r.right>b.right+1||getComputedStyle(n).visibility==='hidden'||n.scrollWidth>n.clientWidth+1})
     return {state:host.dataset.phase,background:getComputedStyle(box).backgroundColor,foreground:getComputedStyle(host).color,overflow:root.scrollWidth-innerWidth,bad:bad.map(n=>n.tagName+':'+n.textContent.slice(0,24)),field:text?(text.disabled?'disabled':text.readOnly?'readonly':'edit'):'absent',controls:box.querySelectorAll('input,button,textarea').length,role:host.querySelector('[role=alert],[role=status]')?.role??null}
    },theme)
    assert.equal(sample.state,s,key);assert(sample.overflow<=1,key);assert.deepEqual(sample.bad,[],key)
    assert.equal(sample.field,['loading','empty','no-results','denied','error'].includes(s)?'absent':['partial','readonly'].includes(s)?'readonly':s==='submitting'?'disabled':'edit',key)
    if(s==='denied')assert.equal(sample.controls,0,key)
    assert.equal(sample.role,s==='ready'?null:['error','submit-error','denied'].includes(s)?'alert':'status',key)
    if(theme==='light')light=sample
    else {assert.notEqual(sample.background,light.background,key);assert.notEqual(sample.foreground,light.foreground,key)}
    matrix.push({width,theme,...sample})
   }
  }
  if(s==='denied')assert.equal(await p.locator('article input,article button').count(),0)
  if(s==='partial'||s==='readonly'){assert(await p.locator('textarea').evaluate(n=>n.readOnly));assert.equal(await btn(p,'保存').count(),0)}
  if(s==='submitting')assert(await btn(p,'保存中…').isDisabled())
 }
 assert.equal(new Set(matrix.map(m=>`${m.state}/${m.width}/${m.theme}`)).size,110)
 if(process.env.CE_STATE_REPORT)fs.writeFileSync(process.env.CE_STATE_REPORT,JSON.stringify(matrix,null,2),{flag:'wx'})
 console.log('PASS 110 state/width/theme combinations')
 await btn(p,'重试').press('Enter');await phase(p,'loading');await phase(p,'ready')
 for(const width of [1440,1360]){
  await p.setViewportSize({width,height:900});await p.goto(pathToFileURL(shell).href);const r=p.frameLocator('#process-slot iframe'),field=r.locator('textarea'),search=r.getByLabel('搜索交付记录'),click=name=>btn(r,name).click()
  await field.fill('   ');await click('保存');await r.getByText('请填写交付说明').waitFor();assert(await field.evaluate(n=>n===document.activeElement));await field.fill('未丢失的输入');await search.fill('未匹配');await phase(r,'no-results');await click('清空条件');assert(await search.evaluate(n=>n===document.activeElement));assert.equal(await field.inputValue(),'未丢失的输入')
  // Record the transient render inside the frame, before the driver can miss the 650 ms window.
  await r.locator('[data-slot=page-state]').evaluate(host=>{
   const observer=new MutationObserver(()=>{
    if(host.dataset.phase!=='submitting')return
    host.dataset.observedLock=String(host.querySelector('textarea')?.disabled)
    observer.disconnect()
   })
   observer.observe(host,{attributes:true,attributeFilter:['data-phase']})
  })
  await click('模拟提交失败')
  await phase(r,'submit-error');assert.equal(await r.locator('[data-slot=page-state]').getAttribute('data-observed-lock'),'true');assert.equal(await field.inputValue(),'未丢失的输入');await btn(r,'重新提交').evaluate(n=>{n.click();n.click()});await phase(r,'success');await r.getByText('本次已保存 1 次').waitFor();assert.equal(await field.inputValue(),'未丢失的输入');assert(await r.locator('body').evaluate(n=>n.scrollWidth<=innerWidth+1))
 }
 assert.deepEqual(errors,[]);if(process.argv[2])fs.copyFileSync(shell,process.argv[2],fs.constants.COPYFILE_EXCL);console.log('PASS 11 phases, 5 widths, light/dark, keyboard, retry, isolation, double submit, two shells')
}finally{await b.close();fs.rmSync(tmp,{recursive:true,force:true})}
