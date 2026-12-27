import {chromium} from 'playwright-core'
import {transformSync} from 'esbuild'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const local=name=>fileURLToPath(new URL(name,import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'records-')),input=path.join(dir,'app.js'),out=input+'.html',shell=path.join(dir,'workspace.html')
const code=fs.readFileSync(local('records-demo.jsx'),'utf8').replace(/^import .*$/gm,'').replace('export function RecordsDemo','function App')
fs.writeFileSync(input,'// components: ListToolbar, DataList, MetricGroup, FilterGroup, DirectoryNav, Button\n// title: 资产列表 · 组合示例\n'+transformSync(code,{loader:'jsx'}).code)
for(const args of [[out],[shell,local('asset-workspace.json')]])execFileSync(process.execPath,[local('page.mjs'),input,...args])
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({offline:true}),errors=[];p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(out).href)
 const q=x=>p.locator(x),btn=name=>p.getByRole('button',{name,exact:true}),click=name=>btn(name).click(),search=q('.ce-lt-search input'),rows=q('tbody tr'),count=async n=>assert.equal(await rows.count(),n)
 await search.waitFor()
 for(const dark of [false,true]){
 await p.evaluate(d=>document.documentElement.classList.toggle('dark',d),dark)
 for(const width of [320,390,612,692,1024]){
 await p.setViewportSize({width,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.ce-lt,.ce-records,.ce-metrics')].every(n=>n.scrollWidth<=n.clientWidth+1)),String(width));assert.equal((await search.boundingBox()).height,32)
 }}
 await search.fill('未知');await search.dispatchEvent('keydown',{key:'Enter',isComposing:true});await count(3);await search.press('Enter');await p.getByText('未找到匹配记录').waitFor();assert.equal(await q('.ce-lt-heading span').innerText(),'0');await click('清空搜索');assert(await search.evaluate(n=>document.activeElement===n))
 const menu=q('[role=menu]'),choose=async name=>{await q('.ce-lt-filter').click();await p.getByRole('menuitemradio',{name}).click();await menu.waitFor({state:'hidden'})}
 await choose('待采集');await count(2);await choose('全部状态');await count(3)
 await q('.ce-lt-filter').click();await p.waitForFunction(()=>document.activeElement?.closest('[role=menu]'));assert(await p.getByRole('menuitemradio',{name:'不可用'}).isDisabled());await p.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 await p.getByRole('checkbox',{name:'选择本页'}).click();await click('下一页');await click('核对名称');assert.match(await q('output').innerText(),/需求说明、接口清单、验收记录/);await click('取消选择');await p.waitForFunction(()=>document.activeElement===document.querySelector('.ce-lt-search input'))
 await click('更新日期');await click('更新日期');assert.match(await rows.first().innerText(),/测试报告/);await click('查看汇总');assert.match(await q('output').innerText(),/6 条/)
 await click('模拟加载');assert(await search.isDisabled());await click('结束加载');await click('模拟失败');await click('重试');await count(3)
 await q('summary').click();await click('折叠资产目录');await q('.ce-directory input').fill('待采');await q('.ce-directory li li button').click();await count(2);await click('重置');await q('.ce-filters input').fill('小林');await click('查询');assert.equal(await q('.ce-lt-heading span').innerText(),'3');await click('展开');await q('.ce-filters [role=combobox]').click();await p.getByRole('option',{name:'接口清单'}).click();await click('查询');await count(1);await click('重置');await click('更新日期 请选择日期');await q('[data-slot=calendar]').waitFor();await p.keyboard.press('Escape')
 for(const width of [1440,1360]){await p.setViewportSize({width,height:900});await p.goto(pathToFileURL(shell).href);const frame=p.frameLocator('#process-slot iframe');await frame.getByText('下一页').click();await frame.getByText('测试报告').waitFor();assert(await frame.locator('body').evaluate(n=>n.scrollWidth<=innerWidth+1))}
 await p.goto(pathToFileURL(local('index.html')).href+'#catalog/table');await q('.ce-record-demo').waitFor();await click('查看汇总');assert.deepEqual(errors,[])
 if(process.argv[2])fs.copyFileSync(shell,process.argv[2],fs.constants.COPYFILE_EXCL)
 console.log('PASS records: 5 widths, two themes, offline interactions, two shell widths, catalog')
}finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
