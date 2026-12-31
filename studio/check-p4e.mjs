import {chromium} from 'playwright-core';
import {family,inspectUI,configure} from './workspace-policy.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const shell=read('space.html'),config=JSON.parse(read('asset-workspace.json'));
const sample='<html><head></head><body><p>业务</p></body></html>';
for(const patch of [{primary:'未知'},{secondary:'未知'},{breadcrumb:[]},{crumbOwner:'x'}])assert.throws(()=>configure(shell,sample,{...config,...patch}));
const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage({viewport:{width:1440,height:760}}),errors=[];p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
 await p.setContent('<button style="font-family:Arial" data-origin="bad" data-ce-component="button">错误</button><select><option>选项</option></select>');
 const bad=await p.evaluate(inspectUI,family);for(const key of ['字体','原生','Nova'])assert(bad.errors.some(s=>s.includes(key)));
 const example=configure(shell,sample,{primary:'空间',secondary:'工作任务',breadcrumb:['空间','工作任务'],crumbOwner:'shell'});const fixture=new URL(`.workspace-test-${process.pid}.html`,import.meta.url);fs.writeFileSync(fixture,example.shell,{flag:'wx'});try{await p.goto(fixture.href,{timeout:20000})}finally{fs.unlinkSync(fixture)};assert.equal(await p.locator('.mg-item.is-active').count(),1);assert.equal(await p.locator('#process-slot nav').innerText(),'空间 / 工作任务');
 if(process.argv[2]){
 await p.goto(pathToFileURL(process.argv[2]).href);const f=p.frameLocator('#process-slot iframe'),q=s=>f.locator(s);await q('main').waitFor();assert.equal((await p.locator('button.nav.is-active').innerText()).trim(),config.primary);assert.equal(await q('[data-module=crumb]').count(),1);assert.equal((await q('[data-module=crumb]').innerText()).replace(/\s/g,''),config.breadcrumb.join('/'));
 const frame=p.frames().find(x=>x.parentFrame()===p.mainFrame());for(const width of [1440,1360]){await p.setViewportSize({width,height:760});assert.equal(await frame.evaluate(()=>innerWidth),width-748);const pos=await q('[data-module=crumb]').boundingBox();await q('main').evaluate(m=>m.scrollTop=0);await q('main').evaluate(m=>m.scrollTop=500);assert.equal(await q('main').evaluate(m=>m.scrollTop>0&&m.clientWidth===m.scrollWidth),true);assert.deepEqual(await q('[data-module=crumb]').boundingBox(),pos);await q('[data-slot=select-trigger]').click();await q('[role=option]').first().waitFor();const ui=await frame.evaluate(inspectUI,family);assert.deepEqual(ui.errors,[]);await p.keyboard.press('Escape');await q('[role=option]').first().waitFor({state:'hidden'});console.log(width,'ok; review',ui.warnings.length)}
 }
 assert.deepEqual(errors,[]);console.log('P4-E config + UI gates passed');
}finally{await b.close()}
