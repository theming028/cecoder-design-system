import assert from 'node:assert/strict'
import {plan} from './route.mjs'
import {chromium} from 'playwright-core'
const valid=[['html-renovation','html'],['new-page','brief'],['mastergo-to-html','page','access','frame'],['process-shell','html','trusted'],['review','scope']]
let checks=0
for(const [id,...flags] of valid){
 const ok=plan(id,...flags);assert.equal(ok.status,'declared');assert.equal(ok.steps.length,1);assert(!ok.steps[0].read.some(s=>s.includes('legacy')));checks++
 for(const flag of flags){const r=plan(id,...flags.filter(x=>x!==flag));assert.equal(r.status,'blocked');assert.equal(r.missing.length,1);checks++}
 const combo=plan(id,...flags,'mount');if(['review','process-shell'].includes(id))assert.equal(combo.status,'clarify');else{assert.deepEqual(combo.steps.map(x=>x.id),[id,'process-shell']);assert.equal(combo.steps[1].requiresBeforeStart.length,2)}checks++
}
for(const args of [[],['html-renovation','html','frame'],['legacy'],['review','scope','html-renovation']]){assert.equal(plan(...args).status,'clarify');checks++}
console.log('route cases',checks)
const browser=await chromium.launch({channel:'chrome'}),p=await browser.newPage({offline:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000)
try{
 await p.goto(new URL('../00-从这里开始.html',import.meta.url).href);await p.waitForURL('**/index.html#start')
 for(const [i,title] of ['翻新已有原型','从需求新建页面','还原高保真设计稿','接入公共工作空间'].entries()){
  await p.getByRole('button',{name:new RegExp(title)}).first().click();await p.waitForFunction(id=>document.querySelector('pre')?.innerText.includes('按 '+id+' 路线'),valid[i][0]);const text=await p.locator('pre').first().innerText();assert(text.includes('SKILL.md')&&text.includes('router.json')&&text.includes(valid[i][0])&&text.includes('另存'),text);const toggle=p.getByRole('checkbox',{name:/精简说明/})
  await p.locator('article input:not([type=file])').first().fill('脱敏材料'+i)
  await p.locator('article textarea').first().fill('业务约束'+i)
  await toggle.check()
  const compact=await p.locator('pre').first().innerText()
  for(const token of ['脱敏材料'+i,'业务约束'+i,'context.mjs '+valid[i][0],'另存','未验证','SKILL.md'])assert(compact.includes(token),token)
  assert(compact.length<text.length)
  if(i===2)assert(compact.includes('等我确认'))
  await toggle.uncheck();assert((await p.locator('pre').first().innerText()).includes('业务约束'+i))
  console.log(title,valid[i][0])
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
