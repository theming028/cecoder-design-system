import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const local=name=>fileURLToPath(new URL(name,import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-panels-')),out=path.join(dir,'draft.html'),shell=path.join(dir,'shell.html')
for(const args of [[out],[shell,local('draft-workspace.json')]])execFileSync(process.execPath,[local('page.mjs'),local('review-draft.js'),...args])
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({offline:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000)
 await p.goto(pathToFileURL(out).href);await p.locator('textarea').waitFor()
 for(const w of [320,390,612,692,1024]){await p.setViewportSize({width:w,height:600});for(const d of [false,true])assert(await p.evaluate(d=>{document.documentElement.classList.toggle('dark',d);return document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1},d))}
 for(const width of [1440,1360]){
 await p.setViewportSize({width,height:850});await p.goto(pathToFileURL(shell).href);const f=p.frameLocator('#process-slot iframe'),btn=name=>f.getByRole('button',{name,exact:true}),click=name=>btn(name).click(),source=f.locator('textarea')
 await click('生成建议');await f.getByText('请填写原文').waitFor();assert(await source.evaluate(n=>document.activeElement===n));await source.fill('保留原文')
 await f.getByRole('checkbox',{name:/需求说明/}).click();assert(await f.getByRole('checkbox',{name:/验收记录/}).isDisabled());await click('生成建议');await click('停止');await f.getByText('已停止，未修改原文').waitFor();await click('模拟失败');await f.getByText('模拟失败，输入已保留').waitFor();await click('重试');await f.getByText(/摘要：保留原文/).waitFor();await click('采纳建议');assert(await btn('已采纳').isDisabled());assert.equal(await source.inputValue(),'保留原文');await source.fill('修改后');assert.equal(await btn('已采纳').count(),0)
 }
 assert.deepEqual(errors,[]);if(process.argv[2])fs.copyFileSync(shell,process.argv[2],fs.constants.COPYFILE_EXCL);console.log('PASS panels: responsive, sticky, validation, selection, stop, fail, retry, accept, invalidate')
}finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
