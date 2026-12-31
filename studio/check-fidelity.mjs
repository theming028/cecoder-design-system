import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright-core';
import {PNG} from 'pngjs';
import {captureFidelityView,verifyFidelity} from './fidelity.mjs';
import {family} from './workspace-policy.mjs';

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-fidelity-'));
const f=n=>path.join(dir,n),write=(n,s)=>fs.writeFileSync(f(n),s);
const run=(script,...args)=>spawnSync(process.execPath,[fileURLToPath(new URL(script,import.meta.url)),...args],{encoding:'utf8'});
const keys={screen:['display','background-color','padding-top'],bar:['display','gap','flex-direction'],save:['display','width','height']};
const template=`<!doctype html><html lang="zh-CN"><head><!-- ce:head --><meta charset="utf-8"><style>
html,body{margin:0;background:#eff2f8;font:14px ${family}}main{display:block;padding:20px;background:#eff2f8} .bar{display:flex;gap:12px;align-items:center}.label{color:#263047;font:14px ${family}}.slot{display:block;width:100px;height:32px}.slot>button{width:100%;height:100%;display:block;margin:0;padding:0;border:1px solid #4772a9;background:#fff;color:#223455}
@media(max-width:500px){.bar{flex-direction:column;align-items:flex-start}}
</style></head><body><main data-ce-anchor="screen"><div class="bar" data-ce-anchor="bar"><span class="label">保留栏目</span><div class="slot" data-ce-anchor="save" data-origin="save" data-ce-component="button" data-ce-variant="primary" data-ce-slot="save">CONTROL</div></div><div class="label" id="result">未保存</div></main><!-- ce:mount --></body></html>`;
const fn=`()=>document.querySelector('#result').textContent='已保存'`;
const app=`// components: Button\nconst slots={save:['Button',{type:'button',onClick:${fn}},'保存']};`;
function outside(a,b,r){
 const src=PNG.sync.read(a),out=PNG.sync.read(b);assert.equal(src.width,out.width);assert.equal(src.height,out.height);
 let changed=0;
 for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){
  if(x>=Math.floor(r[0])&&x<Math.ceil(r[0]+r[2])&&y>=Math.floor(r[1])&&y<Math.ceil(r[1]+r[3]))continue;
  const i=(y*src.width+x)*4;if([0,1,2,3].some(k=>src.data[i+k]!==out.data[i+k]))changed++;
 }
 return changed;
}
const browser=await chromium.launch({channel:'chrome'});
const summary=[];
try{
 for(const route of ['html-renovation','mastergo-to-html']){
  const source=route+'-source.html',layout=route+'-layout.html',result=route+'-out.html';
  write(source,template.replace('CONTROL','<button type="button">保存</button>').replace('<!-- ce:mount -->',`<script>document.querySelector('button').onclick=${fn}</script>`));
  write(layout,template.replace('CONTROL',''));write('app.js',app);
  const build=run('page.mjs','--slots',f(layout),f('app.js'),f(result));assert.equal(build.status,0,build.stderr);
  assert.notEqual(run('page.mjs','--slots',f(layout),f('app.js'),f(result)).status,0,'禁止覆盖');
  const view=side=>({components:side==='source'?[{id:'save'}]:[{id:'save',implementation:'direct',exports:['Button'],proof:'test trace'}],views:[]});
  const doc={route,source:view('source'),target:view('target'),evidence:Object.fromEntries(['outside','interaction','review'].map(k=>[k,{status:'pass',ref:'test evidence'}])),unresolved:[]};
  for(const [width,height] of route==='html-renovation'?[[390,240],[760,240]]:[[760,240]]){
   const a=await browser.newPage({viewport:{width,height}}),b=await browser.newPage({viewport:{width,height}});
   try{
    await a.goto(pathToFileURL(f(source)).href);await b.goto(pathToFileURL(f(result)).href);
    await b.waitForFunction(()=>window.readCECoderSlots?.().save==='Button');
    assert.equal(await b.locator('button[data-slot=button]').count(),1);
    const views=await Promise.all([a,b].map(p=>p.evaluate(captureFidelityView,{id:'default-'+width,styleKeys:keys})));
    const images=await Promise.all([a,b].map(p=>p.screenshot({animations:'disabled'})));
    assert.equal(outside(...images,views[0].anchors.find(x=>x.id==='save').rect),0,'组件外像素变化');
    for(const [i,p] of [a,b].entries()){
     await p.getByRole('button',{name:'保存'}).focus();await p.keyboard.press('Enter');assert.equal(await p.locator('#result').textContent(),'已保存');
     (i===0?doc.source:doc.target).views.push(views[i]);
    }
   }finally{await a.close();await b.close()}
  }
  assert.equal(verifyFidelity(doc).status,'declared-pass',JSON.stringify(verifyFidelity(doc)));
  assert.equal(verifyFidelity(doc,true).status,'blocked');
  doc.contractVersion=1;
  Object.assign(doc.source.components[0],{designRole:'action',basis:'Enter 保存并更新结果'});
  doc.target.components[0].bindingRef='evidence.txt#save';
  assert.equal(verifyFidelity(doc,true).status,'declared-pass');
  const negative=[
   d=>d.source.components[0].designRole='choice',d=>d.target.components[0].exports=['DropdownMenu'],
   d=>delete d.source.components[0].basis,d=>delete d.target.components[0].bindingRef,
   d=>d.source.components[0].designRole='extension',d=>d.contractVersion=2,
   d=>d.target.components.pop(),d=>d.target.components.push(d.target.components[0]),
   d=>d.target.components[0].exports=['NotNova'],d=>delete d.target.components[0].proof,
   d=>d.target.views[0].anchors[1].parent=null,d=>d.target.views[0].anchors[1].order=9,
   d=>d.target.views[0].anchors[1].rect[0]+=1,d=>d.target.views[0].anchors[0].style.display='grid',
   d=>delete d.evidence.interaction,d=>d.unresolved.push('not reviewed')
  ];
  for(const mutate of negative){const d=structuredClone(doc);mutate(d);assert.equal(verifyFidelity(d).status,'blocked')}
  if(route==='html-renovation'){
   write('evidence.txt','Synthetic fixture only: browser replay and same-frame comparison above.');
   for(const e of Object.values(doc.evidence))e.ref='evidence.txt';
   doc.target.adapter='slots';write('fidelity.json',JSON.stringify(doc));
   const manifest={mode:'renovation',source:[{id:'save',slug:'button',variant:'primary',mode:'draft'}],mappingVersion:1,registryVersion:1,dormantControls:0,unresolved:[],evidence:Object.fromEntries(['business','interaction','visual','accessibility'].map(k=>[k,{status:'pass',file:'evidence.txt'}]))};
   write('inventory.json',JSON.stringify(manifest));
   const audit=output=>run('audit.mjs',f('inventory.json'),f(output),f('fidelity.json'),'default-390');
   const good=audit(result);assert.equal(good.status,0,good.stdout+good.stderr);
   write('drift.html',fs.readFileSync(f(result),'utf8').replace('padding:20px','padding:21px'));
   const drift=audit('drift.html');assert.equal(drift.status,1,drift.stdout+drift.stderr);assert.match(drift.stdout,/坐标或尺寸偏差/);
  }
  summary.push({route,viewCount:doc.source.views.length,componentOutsideChangedPixels:0,behavior:'原页与结果均可用 Enter 保存',negative:negative.length,liveFormalAudit:route==='html-renovation'});
 }
 write('fake.js',"// components: Button\nconst slots={save:['FakeButton',{},'保存']};");
 const fake=run('page.mjs','--slots',f('html-renovation-layout.html'),f('fake.js'),f('fake.html'));assert.equal(fake.status,0,fake.stderr);
 const p=await browser.newPage();const error=p.waitForEvent('pageerror');await p.goto(pathToFileURL(f('fake.html')).href);assert.match((await error).message,/真实|Nova/);assert.equal(await p.locator('button').count(),0);await p.close();
 assert.equal(run('audit.mjs',f('unused.json'),f('fake.html')).status,1,'无对账不得进入正式审计');
 write('type.js',`// components: Button, Input, Textarea, Select, SelectTrigger, SelectValue, SelectContent, SelectItem
 function App(){return h('main',{style:{padding:20,width:400}},h('h2',{className:'font-semibold'},'组件标题'),h('label',{className:'font-medium',htmlFor:'probe'},'字段标签'),h(Input,{id:'probe',placeholder:'WWWW WWWW'}),h(Textarea,{id:'comment',placeholder:'备注'}),h(Button,{id:'submit'},'提交'),h('table',null,h('thead',null,h('tr',null,h('th',{id:'col'},'列标题')))),h(Select,null,h(SelectTrigger,{id:'select'},h(SelectValue,{placeholder:'请选择'})),h(SelectContent,null,h(SelectItem,{value:'v'},'已选值'))));}`);
 const typeBuild=run('page.mjs',f('type.js'),f('type.html'));assert.equal(typeBuild.status,0,typeBuild.stderr);
 const typography=[];
 for(const dark of [false,true]){
  const p=await browser.newPage({viewport:{width:480,height:340}});
  try{
   await p.goto(pathToFileURL(f('type.html')).href);await p.locator('#probe').hover();await p.evaluate(()=>document.fonts.ready);
   if(dark)await p.evaluate(()=>document.documentElement.classList.add('dark'));
   const get=()=>p.evaluate(()=>({
    weights:[...document.querySelectorAll('h2,label,#submit,#select,th')].map(x=>getComputedStyle(x).fontWeight),
    colors:['#probe','#comment','#select'].map((s,i)=>getComputedStyle(document.querySelector(s),i===2?null:'::placeholder').color)
   }));
   const after=await get(),target=dark?'rgb(134, 134, 134)':'rgb(134, 134, 134)';
   assert.deepEqual(after.weights,['500','400','500','400','400']);assert.deepEqual(after.colors,[target,target,target]);
   const control=p.locator('#probe'),now=PNG.sync.read(await control.screenshot({animations:'disabled'}));
   const prior=await p.addStyleTag({content:'#probe::placeholder{color:var(--muted-foreground)}'});
   const old=PNG.sync.read(await control.screenshot({animations:'disabled'}));
   // Measure the probe with the active platform font and the input's actual inset.
   const [left,right]=await control.evaluate(e=>{
    const style=getComputedStyle(e),ctx=document.createElement('canvas').getContext('2d');
    ctx.font=style.font;
    const start=parseFloat(style.borderLeftWidth)+parseFloat(style.paddingLeft);
    return [Math.floor(start)-1,Math.ceil(start+ctx.measureText(e.placeholder).width)+1];
   });
   assert(left>5&&right<now.width/2,'占位文字应位于输入框左半部');
   const changedRows=[];
   for(let y=0;y<now.height;y++){
    let count=0;
    for(let x=0;x<now.width;x++){const i=(y*now.width+x)*4;if([0,1,2].some(k=>now.data[i+k]!==old.data[i+k])){assert(x>=left&&x<right&&y>3&&y<now.height-4,'占位差异不应碰到边框或右侧');count++}}
    if(count)changedRows.push([y,count]);
   }
   assert(changedRows.length>0);await prior.evaluate(n=>n.remove());
   await p.locator('#select').click();await p.getByRole('option',{name:'已选值'}).click();assert.notEqual((await get()).colors[2],target);
   typography.push({theme:dark?'dark':'light',placeholder:target,weights:after.weights,changedRows:[changedRows[0][0],changedRows.at(-1)[0]],changedPixels:changedRows.reduce((n,[,c])=>n+c,0)});
  }finally{await p.close()}
 }
 console.log(JSON.stringify({summary,typography,fakeRejected:true,missingEvidenceRejected:true}));
}finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
