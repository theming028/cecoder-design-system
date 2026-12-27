import {patterns,layout,getPattern} from './patterns.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';
const api=Object.values(JSON.parse(fs.readFileSync(new URL('nova-api.json',import.meta.url))).modules).flat();
assert.equal(Object.keys(patterns).length,10);assert.throws(()=>getPattern('unknown'));for(const w of [319,9000,NaN,350.5])assert.throws(()=>layout(w));
for(const p of Object.values(patterns))for(const name of p.ui.split(' '))assert(api.includes(name),name);
const b=await chromium.launch({channel:'chrome'});try{const p=await b.newPage({offline:true,viewport:{width:1440,height:960}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);await p.goto(new URL('index.html#start',import.meta.url).href);const press=name=>p.getByRole('button',{name:new RegExp(name)}).first().click(),prompt=()=>p.locator('pre').first().innerText();await press('从需求新建页面');for(const [id,pat] of Object.entries(patterns)){
 await p.locator(`[data-pattern="${id}"]`).click();for(const w of [390,612,692,1024]){await p.locator(`[data-width="${w}"]`).click();assert((await prompt()).includes(`pattern.mjs ${id} ${w}`));assert.equal(await p.locator('.pp-canvas>div').count(),pat.blocks.length);assert((await p.locator('.pp-info').innerText()).includes(pat.check));assert(await p.locator('.pp-canvas').evaluate(n=>n.scrollWidth<=n.clientWidth+1),id)}
}
for(const name of ['还原高保真设计稿','接入公共工作空间','翻新已有原型']){await press(name);await p.locator('.pattern-picker').waitFor({state:'detached'});assert.equal(await p.locator('.pattern-picker').count(),0);assert(!(await prompt()).includes('pattern.mjs'))}
assert((await prompt()).includes('--slots'));await press('从需求新建页面');await p.setViewportSize({width:390,height:820});for(const id of Object.keys(patterns)){await p.locator(`[data-pattern="${id}"]`).click();assert(await p.locator('.pattern-picker').evaluate(n=>n.scrollWidth<=n.clientWidth+1),id)}assert.deepEqual(errors,[]);console.log('P5-A PASS: 40 combinations, 10 mobile panels, Nova names, route isolation')
}finally{await b.close()}
