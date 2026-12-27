import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-sort-')),out=path.join(dir,'sorted.html')
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({offline:true}),errors=[]
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500)
const button=name=>p.getByRole('button',{name,exact:true}),save=button('导出 HTML 草稿'),root=p.locator('#rendered')
async function check(html){await p.locator('textarea').first().fill(html);await button('实例对账').click()}
const sample=`<h1>任务核对</h1><p>模拟数据 · 点击负责人或待核对项排序，再点两次恢复原始顺序。备注仅保留在本次页面内。</p>
<table><thead><tr><th>任务</th><th aria-sort="none">负责人</th><th data-sort-type="number">待核对项</th><th>备注</th></tr></thead><tbody>
<tr><td>接口清单</td><td>张宁</td><td>12</td><td><input aria-label="接口备注" value="需复测"></td></tr>
<tr><td>验收记录</td><td>陈晨</td><td>2</td><td><input aria-label="验收备注" value="待确认"></td></tr>
<tr><td>交互规范</td><td>李安</td><td>2</td><td><input aria-label="交互备注" value="待评审"></td></tr>
<tr><td>归档资料</td><td>王明</td><td>0</td><td><input aria-label="归档备注" value="已归档"></td></tr>
</tbody></table>`
async function exercise(){
 const rows=root.locator('tbody tr'),quantity=root.getByRole('button',{name:'待核对项'}),owner=root.getByRole('button',{name:'负责人'})
 await quantity.waitFor();const original=await rows.evaluateAll(rs=>rs.map(r=>r.cells[0].textContent));assert.equal(original.length,4)
 const order=async ids=>{assert.deepEqual(await rows.evaluateAll(rs=>rs.map(r=>[...r.cells].slice(0,3).map(c=>c.textContent).concat(r.querySelector('input').value))),ids.map(i=>[['接口清单','张宁','12','已核对'],['验收记录','陈晨','2','待确认'],['交互规范','李安','2','待评审'],['归档资料','王明','0','已归档']][i]))}
 await root.getByLabel('接口备注').fill('已核对');await quantity.press('Enter');await order([3,1,2,0]);assert(await quantity.evaluate(n=>n===document.activeElement&&n.closest('th').ariaSort==='ascending'))
 await quantity.press('Space');await order([0,1,2,3]);assert.equal(await root.locator('th[aria-sort=descending]').count(),1);await quantity.click();await order([0,1,2,3]);assert.equal(await root.locator('th[aria-sort=none]').count(),2)
 await owner.click();await order([1,2,3,0]);await owner.click();await order([0,3,2,1]);await quantity.click();await order([3,1,2,0]);assert.equal(await root.locator('th[aria-sort=ascending]').count(),1)
}
try{
 await p.goto(new URL('index.html#transform',import.meta.url).href)
 const negatives=[['<table>','<table data-remote>'],['<table>','<table data-page-size="20">'],['<td>12','<td>12个'],['<td>2','<td>'],['<th>任务','<th colspan="2">任务'],['aria-sort="none"','aria-sort="ascending"'],['<td>12','<td><input value="12">'],['<th>任务','<th onclick="void 0">任务']]
 for(const [a,v] of negatives){await check(sample.replace(a,v));assert(await save.isDisabled(),v)}
 await check(sample);assert(await save.isEnabled(),(await p.locator('main').innerText()).slice(-450));await exercise()
 const [download]=await Promise.all([p.waitForEvent('download'),save.click()]);await download.saveAs(out)
 await root.locator('th button').first().evaluate(n=>n.remove());await save.click();assert(await save.isDisabled())
 await p.goto(pathToFileURL(out).href);await exercise()
 for(const width of [320,390,612,692,1024]){await p.setViewportSize({width,height:720});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width))}
 assert.deepEqual(errors,[]);if(process.argv[2])fs.copyFileSync(out,process.argv[2],fs.constants.COPYFILE_EXCL)
 console.log('PASS preview + offline: numeric, Chinese, ties, row state, Enter/Space, reset, 8 blockers, tamper gate, 5 widths')
}finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
