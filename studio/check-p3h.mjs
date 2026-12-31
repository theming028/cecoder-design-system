import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const url=p=>new URL(p,import.meta.url),browser=await chromium.launch({channel:'chrome'}),ctx=await browser.newContext({offline:true,viewport:{width:1600,height:1000}}),errors=[],results=[]
ctx.on('page',p=>{p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message))})
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function verify(p,task){
 const root=p.locator('#rendered')
 if(task){
  const triggers=root.locator('.ce-supplement button');await root.locator('.ce-supplement summary').click();assert.equal(await triggers.count(),5)
  for(let i=0;i<5;i++){
   const t=triggers.nth(i);await t.click();const dialog=root.locator('dialog[open]');await dialog.waitFor();assert.equal(await t.getAttribute('aria-controls'),await dialog.getAttribute('id'));assert.equal(await dialog.getAttribute('aria-label'),await t.innerText());if(i%2)await p.keyboard.press('Escape');else await btn(dialog,'关闭').first().click();await dialog.waitFor({state:'hidden'});assert(await t.evaluate(n=>document.activeElement===n))
  }
  await root.locator('.ce-supplement summary').click()
 }else{
  const tabs=root.locator('[data-ce-component=tabs]'),close=tabs.locator('[data-file-close]');assert.equal(await close.count(),3);await close.nth(1).click();assert.match(await tabs.innerText(),/验证内容1/);await close.first().click();assert.match(await tabs.innerText(),/验证内容3/);await close.first().click();assert.equal(await tabs.getByRole('tab').count(),0);await btn(tabs,'恢复全部文件').click();assert.equal(await close.count(),3)
 }
}
import {execFileSync} from 'node:child_process'
import {fileURLToPath as decisionPath} from 'node:url'
import {join} from 'node:path'
const shellChecks=[],decisionMode=process.argv.includes('--decision')
const output=decisionMode&&process.env.CE_REAL_REPORT,baseline=process.env.CE_REAL_BASELINE
const evidence={release:'blocked',visualApproval:'pending',browser:browser.version(),samples:[]}
function compareShot(name,shot){
 fs.writeFileSync(join(output,name),PNG.sync.write(shot),{flag:'wx'})
 if(!baseline)return {name,status:'candidate'}
 const ref=PNG.sync.read(fs.readFileSync(join(baseline,name)))
 assert.equal(ref.width,shot.width);assert.equal(ref.height,shot.height)
 let changed=0
 for(let i=0;i<ref.data.length;i+=4){for(let k=0;k<4;k++)if(Math.abs(ref.data[i+k]-shot.data[i+k])>8){changed++;break}}
 return {name,status:changed?'changed':'matched',changed}
}
try{
 for(const task of [false,true]){
  const path=task?'./fixtures/task-list-self-contained.html':'./fixtures/test-workbench-prd/index.html',p=await ctx.newPage();await p.goto(url('index.html#transform').href)
  const buffer=fs.readFileSync(url(path));await p.locator('input[type=file]').first().setInputFiles({name:'source.html',mimeType:'text/html',buffer});await p.waitForFunction(n=>document.querySelector('textarea').value.length===n,buffer.toString().replace(/\r/g,'').length)
  if(decisionMode){
   await p.getByLabel('渲染方式',{exact:true}).selectOption('reflow');await p.getByLabel('画布宽度',{exact:true}).selectOption('692');await btn(p,'实例对账').click();assert(await btn(p,'导出 HTML 草稿').isDisabled());
   const [d]=await Promise.all([p.waitForEvent('download'),btn(p,'下载源清单').click()]);const inv=JSON.parse(fs.readFileSync(await d.path(),'utf8')),decision=inv.designDecision;
   assert.deepEqual(JSON.parse(execFileSync(process.execPath,[decisionPath(url('pattern.mjs')),'--inventory',await d.path()],{encoding:'utf8'})),decision)
   if(output)evidence.samples.push({path,pattern:decision.id,usableWidth:decision.width,originalExportBlocked:true,pending:decision.pending.map(id=>({id,reason:inv.source.find(row=>row.id===id)?.reason||'待确认'})),native:inv.source.filter(row=>row.native).map(row=>row.id),supplement:task?'测试分页 23/10/1，补录 5 个弹层入口':'测试文字替代缺失内容',shots:[]})
   console.log(path,decision.id,decision.width,decision.pending);assert.equal(decision.id,task?'list':'process');assert.equal(decision.pending.length,task?1:2);assert(decision.width>0&&decision.width<=692)
  }
  const fields=p.locator('fieldset textarea');for(let i=0;i<await fields.count();i++)await fields.nth(i).fill('验证内容'+i)
  if(task){for(const [key,v] of [['总条数','23'],['每页条数','10'],['当前页','1']])await p.locator('fieldset').getByLabel(key).fill(v);const boxes=p.locator('section').filter({has:p.getByText('补录弹层入口',{exact:true})}).last().locator('input[type=checkbox]');assert.equal(await boxes.count(),5);for(let i=0;i<5;i++)await boxes.nth(i).check()}
  await verify(p,task);await btn(p,'实例对账').click();const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'导出 HTML 草稿').click()]);const tmp=url('.p3h-'+process.pid+'.html');fs.writeFileSync(tmp,fs.readFileSync(await file.path()),{flag:'wx'})
  try{
   const draft=await ctx.newPage(),source=await browser.newPage({offline:true,javaScriptEnabled:false});await draft.goto(tmp.href);await source.goto(url(path).href);await verify(draft,task)
   const shell=await ctx.newPage();await shell.setViewportSize({width:1440,height:900});await shell.goto(url('space.html').href);const slot=shell.locator('#process-slot iframe');await slot.waitFor();await shell.evaluate(()=>document.fonts.ready);const box=await slot.boundingBox();assert(box.x>0&&box.x+box.width<1440&&box.width>100);const capture=async()=>PNG.sync.read(await shell.screenshot({animations:'disabled'})),warm=await capture(),before=await capture();await slot.evaluate((el,html)=>el.srcdoc=html,fs.readFileSync(tmp,'utf8'));await shell.frameLocator('#process-slot iframe').locator('#rendered').waitFor();assert.deepEqual(await slot.boundingBox(),box);const after=await capture(),counts=[0,0,0],peak=[0,0,0];for(let y=0;y<900;y++)for(let x=0;x<1440;x++){const off=(y*1440+x)*4,region=x<Math.floor(box.x)?0:x>=Math.ceil(box.x+box.width)?2:1,delta=Math.max(...[0,1,2].map(i=>Math.abs(before.data[off+i]-after.data[off+i])));if(delta)counts[region]++;peak[region]=Math.max(peak[region],delta)}console.log('shell',box,counts,peak);assert(peak[0]<=8&&peak[2]<=8&&counts[1]>0);shellChecks.push({path,box,counts,peak});
   if(output){
    const sample=evidence.samples.at(-1),frame=shell.frameLocator('#process-slot iframe')
    sample.shell1440={box,counts,peak}
    for(const width of [1440,1360]){
     await shell.setViewportSize({width,height:900})
     await frame.locator('#rendered').evaluate(async n=>{await n.ownerDocument.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
     const geometry=await slot.boundingBox()
     assert.equal(geometry.width,width-748)
     assert(await frame.locator('html').evaluate(n=>n.scrollWidth<=innerWidth+1))
     sample.shots.push(compareShot(`${sample.pattern}-${width}.png`,await capture()))
    }
   }
   await shell.close()
   if(decisionMode){for(const width of [320,390,612,692,1440]){await draft.setViewportSize({width,height:900});assert(await draft.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width))}}
   else for(const width of [1440,768,390,320]){
    for(const q of [source,draft])await q.setViewportSize({width,height:900});await p.getByLabel('画布宽度',{exact:true}).selectOption(String(width));await p.locator('.ce-quality button').first().click();await btn(p,'下载验收报告').waitFor()
    const shots=await Promise.all([source,draft].map(q=>q.screenshot({animations:'disabled'})));const [a,b]=shots.map(x=>PNG.sync.read(x));let changed=0;for(let i=0;i<a.data.length;i+=4)if([0,1,2].some(c=>Math.abs(a.data[i+c]-b.data[i+c])>8))changed++
    await p.locator('.ce-quality summary').filter({hasText:'截图差异'}).click();for(const [i,label] of ['参照图','实现图'].entries())await p.getByLabel(label,{exact:true}).setInputFiles({name:'shot.png',mimeType:'image/png',buffer:shots[i]});await p.locator('.ce-quality canvas').waitFor();const [download]=await Promise.all([p.waitForEvent('download'),btn(p,'下载验收报告').click()]);const report=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(report.pixels.changed,changed);assert.equal(report.pending.length,0);assert.equal(report.issues.length,0);assert.equal(report.text.missing.length,0);assert.equal(report.layout.overflow,0)
    const header=await draft.locator('[data-shell]').first().evaluate(n=>Array.from(n.children,x=>{const r=x.getBoundingClientRect();return [Math.round(r.x),Math.round(r.right)]}));assert(header.at(-1)[1]<=width);console.log(path,width,report.layout.drift.map(n=>n.delta),header,report.pixels.percent);results.push({path,width,header,drift:report.layout.drift,pixels:report.pixels,verdict:report.verdict})
   }
   await draft.close();await source.close();await p.close()
  }finally{fs.unlinkSync(tmp)}
 }
 assert.deepEqual(errors,[])
 if(output){
  fs.writeFileSync(join(output,'real-pages.json'),JSON.stringify(evidence,null,2),{flag:'wx'})
  const changed=evidence.samples.flatMap(s=>s.shots).filter(s=>s.status==='changed')
  assert.deepEqual(changed,[],'视觉回归差异：'+JSON.stringify(changed))
 }
 if(!decisionMode)fs.writeFileSync(url('p3h-results.json'),JSON.stringify({results,shellChecks,errors},null,2))
}finally{console.log(errors);await browser.close()}
