import {chromium} from 'playwright-core'
import {mappingProof} from './mapping-proof.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({offline:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000)
const btn=name=>p.getByRole('button',{name,exact:true}),save=btn('导出 HTML 草稿'),check=async html=>{await p.locator('textarea').first().fill(html);await btn('实例对账').click()},results=[]
try{
 await p.goto(new URL('index.html#transform',import.meta.url).href)
 for(const html of ['<input role=combobox>','<input list=names>','<button data-ce-variant="outline" data-variant="text">冲突</button>','<select multiple size=5><option>A</option></select>']){await check(html);assert(await save.isDisabled());results.push('review')}
 for(const [html,attr] of [['<button>保存</button>','data-slot'],['<button>确认</button>','data-ce-button'],['<input required>','required'],['<input disabled>','disabled'],['<input maxlength=3>','maxlength'],['<select><option>A</option></select>','role'],['<input type=range>','track'],['<button data-open-target="#d">详情</button><div hidden role=dialog id=d><input required></div>','overlay']]){
  await check(html);assert(await save.isEnabled(),html);await p.locator('#rendered').evaluate((root,k)=>{if(k==='track')root.querySelector('[data-slot=slider-track]').remove();else if(k==='overlay')root.querySelector('dialog input').removeAttribute('required');else root.querySelector('[data-origin]').removeAttribute(k)},attr);await save.click();assert(await save.isDisabled(),attr);results.push(attr)
 }
 await check('<input type=radio><button type=button>完成</button><section hidden><input></section>');assert(await save.isEnabled());const [f]=await Promise.all([p.waitForEvent('download'),btn('下载源清单').click()]);const m=JSON.parse(fs.readFileSync(await f.path(),'utf8'));assert.equal(m.dormantControls,1);assert.equal(m.mappingVersion,1);const r=await p.evaluate(mappingProof,{rows:m.source,formal:true});assert.equal(r.issues.length,1);assert.match(r.issues[0],/原生适配/);assert.deepEqual(errors,[]);console.log('P4-B PASS',results.length,'negative cases + hidden inventory + formal native block')
}finally{await b.close()}
