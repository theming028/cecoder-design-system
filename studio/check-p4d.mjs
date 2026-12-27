import assert from 'node:assert/strict';
import {fontRule} from './workspace-policy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {PNG} from 'pngjs';
import {validatePlan,releaseIssues} from './mastergo-plan.mjs';
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',import.meta.url)));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-p4d-'));
const file=x=>path.join(dir,x);
const m={mode:'mastergo',designVersion:1,registryVersion:1,documentId:'synthetic',documentPageId:'page',frameId:'frame',canvas:{state:'ready',documentId:'synthetic',documentPageId:'page',selectedFrameId:'frame'},width:100,height:60,dpr:2,theme:'light',state:'default',fonts:['Arial'],tokens:[],assets:[],modules:[{id:'bar',name:'test',x:10,y:5,width:80,height:40}],source:[{id:'b',moduleId:'bar',label:'Test',slug:'button',variant:'text',state:'default',reuse:'direct'}],conflicts:[],unresolved:[],planApproved:true,referencePng:'ref.png',evidence:{}};
for(const k of ['business','interaction','visual','accessibility']){fs.writeFileSync(file(k+'.txt'),'Synthetic fixture only');m.evidence[k]={file:k+'.txt',status:'pass'}}
assert.deepEqual(validatePlan(m,catalog),[]);
for(const mutate of [x=>x.mode='renovation',x=>x.canvas.state='unbound',x=>x.canvas.documentPageId='other',x=>x.canvas.selectedFrameId='other',x=>x.modules[0].x=21,x=>x.source[0].id='bar',x=>x.source[0].variant='bogus',x=>x.source[0].moduleId='unknown',x=>x.dpr=3,x=>x.fonts=[]]){const v=structuredClone(m);mutate(v);assert(validatePlan(v,catalog).length)}
for(const patch of [{planApproved:false},{conflicts:[{}]},{unresolved:['?']}])assert(releaseIssues({...m,...patch}).length);
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage();p.setDefaultTimeout(5000);
 await p.goto(new URL('index.html#mastergo',import.meta.url).href);
 const panel=p.getByRole('region',{name:'设计清单预检'});
 const [download]=await Promise.all([p.waitForEvent('download'),panel.getByText('下载空白清单').click()]);
 assert.equal(JSON.parse(fs.readFileSync(await download.path())).planApproved,false);
 for(const [v,label] of [[{},'清单阻断'],[m,'清单结构匹配']]){
 await panel.locator('input').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))});await panel.getByText(label,{exact:false}).waitFor();}
}finally{await b.close()}
const html='<!doctype html><html data-frame="frame" data-theme="light" data-state="default"><style>'+fontRule+'body{margin:0}section{position:absolute;left:10px;top:5px;width:80px;height:40px}button{display:block;background:black;border:0;padding:0;width:100%;height:100%}</style><section data-module="bar"><button data-slot="button" aria-label="Test" data-origin="b" data-ce-component="button" data-ce-variant="text" data-ce-state="default"></button></section></html>';
fs.writeFileSync(file('test.html'),html);
function run(pass){fs.writeFileSync(file('plan.json'),JSON.stringify(m));const r=spawnSync(process.execPath,[fileURLToPath(new URL('audit.mjs',import.meta.url)),file('plan.json'),file('test.html'),'--legacy'],{encoding:'utf8'});assert.equal(r.status,pass?0:1,r.stdout+r.stderr);return JSON.parse(r.stdout)}
for(const d of [1,2]){
 m.dpr=d;const img=new PNG({width:100*d,height:60*d});img.data.fill(255);
 for(let y=5*d;y<45*d;y++)for(let x=10*d;x<90*d;x++){const i=(y*img.width+x)*4;img.data.fill(0,i,i+3)}
 fs.writeFileSync(file('ref.png'),PNG.sync.write(img));assert.equal(run(true).comparison.modules[0].total,3200*d*d);
 img.data[0]=0;img.data[(5*d*img.width+10*d)*4]=9;fs.writeFileSync(file('ref.png'),PNG.sync.write(img));const {full,modules}=run(false).comparison;assert.equal(full.changed,2);assert.equal(modules[0].changed,1);
}
m.dpr=1;assert(run(false).errors.some(x=>x.includes('wrong-size')));
fs.rmSync(dir,{recursive:true});console.log('P4-D synthetic: 13 plan gates, UI import/download, 1x/2x exact and altered, size rejection passed');
