import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-map-')),out=path.join(dir,'export.html')
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({offline:true}),errors=[]
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000)
const btn=name=>p.getByRole('button',{name,exact:true}),save=btn('导出 HTML 草稿'),q=s=>p.locator('#rendered '+s)
const check=async html=>{await p.locator('textarea').first().fill(html);await btn('实例对账').click()}
const sample=`<form class="form-horizontal"><label>关键词<input type="search" name="q" value="任务" data-clearable="true" required maxlength="6"></label><label>成员<select multiple name="person" required aria-label="成员"><optgroup label="开发"><option value="a" selected>张三</option><option value="b">李四</option></optgroup><optgroup label="设计" disabled><option value="c">王五</option></optgroup></select></label><label>部门<select name="dept" aria-label="部门" required><option value="">请选择</option><optgroup label="部门列表"><option value="ux">设计部</option></optgroup></select></label><button type="reset">重置条件</button></form><form data-variant="inline"><label>编号<input name="no"></label><button>查询</button></form><table class="table-striped"><thead><tr><th>任务</th></tr></thead><tbody><tr><td>校对</td></tr><tr><td>复核</td></tr></tbody></table>`
async function exercise(){
 const form=q('form').first(),choices=q('[role=combobox]'),field=q('input[name=q]'),data=()=>form.evaluate(f=>Array.from(new FormData(f))),valid=()=>form.evaluate(f=>f.checkValidity())
 await field.waitFor();assert.deepEqual(await data(),[['q','任务'],['person','a'],['dept','']]);assert.equal(await valid(),false)
 const option=name=>p.getByRole('option',{name,exact:true})
 await choices.last().click();await option('设计部').click();await p.getByRole('listbox').waitFor({state:'hidden'});assert(await valid())
 await choices.first().click();assert(await option('王五').isDisabled());await option('张三').click();assert.equal(await valid(),false);await option('李四').click();await option('张三').click();await p.keyboard.press('Escape');await p.getByRole('listbox').waitFor({state:'hidden'});assert.deepEqual(await data(),[['q','任务'],['person','a'],['person','b'],['dept','ux']]);assert(await valid())
 await q('.ce-clear-field button').click();assert.equal(await field.inputValue(),'');assert(await field.evaluate(n=>document.activeElement===n));assert.equal(await valid(),false)
 await q('button[type=reset]').click();await p.waitForFunction(()=>document.querySelector('#rendered input[name=q]').value==='任务');assert.deepEqual(await data(),[['q','任务'],['person','a'],['dept','']])
 await p.mouse.move(1,1);assert(await p.evaluate(()=>document.getElementById('ce-studio-theme').textContent.includes('ce-stripe')));const colors=await q('tbody tr').evaluateAll(rows=>rows.map(n=>getComputedStyle(n).backgroundColor));assert.notEqual(colors[0],colors[1])
}
try{
 await p.goto(new URL('index.html#transform',import.meta.url).href)
 for(const html of ['<select multiple size=4><option>A</option></select>','<select multiple onchange="x()"><option>A</option></select>','<form class="form-inline form-horizontal"><label>部门<input></label></form>','<table data-variant="stripe" data-ce-variant="borderless"><tr><td>1</td></tr></table>','<input type="password" data-variant="clearable">','<select multiple data-variant="single"><option>A</option></select>']){await check(html);assert(await save.isDisabled(),html)}
 const pager=(v,extra='')=>`<nav data-component="pagination" data-variant="${v}" data-total="51" data-page-size="10" data-current="3" ${extra}></nav>`
 for(const extra of ['', 'data-page-sizes="10,10"','data-page-sizes="15,30"']){await check(pager('size-changer',extra));assert(await save.isDisabled())}
 await check(['total','simple','jumper','size-changer'].map(v=>pager(v,v==='size-changer'?'data-page-sizes="10,20,50"':'')).join(''));assert(await save.isEnabled(),(await p.locator('main').innerText()).slice(-500))
 const nav=v=>q(`nav[data-ce-variant="${v}"]`),jump=nav('jumper').locator('input');await jump.fill('7');assert(await btn('跳转').isDisabled());await jump.fill('6');await jump.press('Enter');assert.equal(await nav('jumper').locator('[aria-current]').innerText(),'6')
 await nav('simple').getByText('下一页').click();assert.match(await nav('simple').innerText(),/4 \/ 6/);assert.match(await nav('total').innerText(),/共 51 条/)
 await nav('size-changer').getByRole('combobox').click();await p.getByRole('option',{name:'20 条/页'}).click();assert.match(await nav('size-changer').innerText(),/1 \/ 3/)
 await check(sample);assert(await save.isEnabled(),(await p.locator('main').innerText()).slice(-650));await exercise()
 const [file]=await Promise.all([p.waitForEvent('download'),save.click()]);await file.saveAs(out)
 await q('.ce-clear-field button').evaluate(n=>n.remove());await save.click();assert(await save.isDisabled())
 await p.goto(pathToFileURL(out).href);await exercise()
 for(const width of [320,390,612,692]){await p.setViewportSize({width,height:850});assert(await q('form').first().evaluate(f=>f.scrollWidth<=f.clientWidth+1),String(width))}
 assert.deepEqual(errors,[]);console.log('P5-C PASS ten variants, nine blockers, reset, validation, FormData, tamper gate, offline replay')
}finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
