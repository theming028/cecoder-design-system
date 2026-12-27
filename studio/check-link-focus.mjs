import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1440,height:960}});p.setDefaultTimeout(4000);await p.context().setOffline(true)
const L=s=>p.locator(s).first(), go=async n=>{await p.goto(new URL('index.html#nova/'+n,import.meta.url).href);await L(`[data-official=${n}]`).waitFor()},css=(l,k)=>l.evaluate((e,k)=>getComputedStyle(e)[k],k),snap=async l=>PNG.sync.read(await l.screenshot({animations:'disabled'})).data
const errors=[],eq=(n,x,y)=>{console.log(n,x);if(x!==y)errors.push([n,x,y])}
await go('table');const more=L('.ce-actions [aria-haspopup]');await more.scrollIntoViewIfNeeded();const geom=()=>more.evaluate(e=>{const range=document.createRange();range.selectNodeContents(e.firstChild);const x=e.querySelector('svg').getBoundingClientRect(),r=range.getBoundingClientRect();return [r.x,r.y,x.x,x.y,e.offsetWidth].join(',')});const before=await geom()
const color=async(l,k,v)=>{await snap(l);eq(k,await css(l,'color'),v);eq('透明',await css(l,'backgroundColor'),'rgba(0, 0, 0, 0)')}
for(const l of [L('.ce-table-action'),more]){await l.hover();await color(l,'悬停','rgb(35, 75, 171)');await p.mouse.down();await color(l,'按下','rgb(24, 55, 130)');await p.mouse.up()}
await L('[data-slot=dropdown-menu-content]').waitFor();eq('更多文字、箭头和宽度',await geom(),before);await p.mouse.move(0,0);await color(more,'已展开','rgb(24, 55, 130)');await p.keyboard.press('Escape');await L('[role=menu]').waitFor({state:'hidden'});eq('收起位置',await geom(),before)
await go('button');const danger=L('[data-ce-button=destructive]');await danger.hover();const shot=await snap(danger);eq('危险悬停像素',shot.toString('hex',4*(dangerWidth(await danger.boundingBox())+6),4*(dangerWidth(await danger.boundingBox())+6)+3),await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--red-2').trim().slice(1).toLowerCase()));function dangerWidth({width,height}){return Math.ceil(width)*Math.floor(height/2)}
await go('tabs');eq('未选页签',await css(L('.ce-tab-card [role=tab][aria-selected=false]'),'backgroundColor'),'rgb(247, 247, 247)')
await go('dropdown-menu');eq('下拉箭头',await p.locator('.preview button svg').count(),1)
await go('command');const group=L('.preview [data-slot=input-group]'),border=await css(group,'borderColor');await L('.preview input').click();await snap(group);eq('命令搜索框边框',await css(group,'borderColor'),border);eq('命令附加边框',await group.evaluate(e=>getComputedStyle(e,'::after').content),'none')
for(const n of ['input','textarea']){await go(n);const el=L('.preview '+n);await el.click();await p.mouse.move(1,1);const prev=await snap(el);await el.hover();const next=await snap(el);eq(n+'焦点悬停底色',await css(el,'backgroundColor'),'rgb(255, 255, 255)');eq(n+'像素变化',Buffer.compare(prev,next),0)}assert.deepEqual(errors,[])
}finally{await b.close()}
