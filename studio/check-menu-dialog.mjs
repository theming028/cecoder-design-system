import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1440,height:960},locale:'zh-CN'});p.setDefaultTimeout(4000);await p.context().setOffline(true)
 const failures=[];p.on('pageerror',e=>failures.push(e.message))
 const go=async n=>{await p.goto(new URL('index.html#nova/'+n,import.meta.url).href);await L(`[data-official=${n}]`).waitFor()},L=s=>p.locator(s).first(),eq=(x,y,n)=>{console.log(n,x);if(x!==y)failures.push([n,x,y])},style=(l,k)=>l.evaluate((e,k)=>getComputedStyle(e)[k],k)
 for(const n of ['dropdown-menu','select','combobox','context-menu','menubar','native-select']){
  await go(n);await L('.preview '+(n==='combobox'?'input':n==='context-menu'?'[data-slot=context-menu-trigger]':'button')).click({button:n==='context-menu'?'right':'left'})
  const item='[role^=menuitem]:not([role=menubar]>*),[role=option]';await L(item).waitFor();await p.waitForTimeout(250)
  const gaps=await p.locator(item).evaluateAll(a=>a.flatMap(e=>{const x=e.nextElementSibling;return x?.matches('[role^=menuitem],[role=option]')&&e.offsetHeight&&x.offsetHeight?[x.getBoundingClientRect().top-e.getBoundingClientRect().bottom]:[]}));if(gaps.length)eq([...new Set(gaps)].join(','),'2',n+'间距')
  const lines=await p.locator('[data-slot$=menu-separator],[data-slot=menubar-separator],[data-slot=select-separator]').evaluateAll(es=>es.map(e=>{const root=e.closest('[role=menu],[role=listbox]')||e.parentElement;const i=root.querySelector('[role^=menuitem],[role=option]');return i?e.getBoundingClientRect().width-i.getBoundingClientRect().width:0}));if(lines.length)eq([...new Set(lines)].join(','),'0',n+'分隔宽差')
  await p.keyboard.press('Escape');await p.waitForTimeout(200)
 }
 await go('navigation-menu');await L('.preview button').click();const nav=p.locator('[data-slot=navigation-menu-content] [data-slot=navigation-menu-link]');await nav.first().waitFor();await nav.first().screenshot({animations:'disabled'});eq(await nav.evaluateAll(a=>Number((a[1].getBoundingClientRect().top-a[0].getBoundingClientRect().bottom).toFixed(2))),2,'导航间距');await p.keyboard.press('Escape');
 await go('table');eq(await p.locator('.ce-col svg').evaluateAll(es=>[...new Set(es.map(e=>e.getBoundingClientRect().width))].join(',')),'12','表头图标');await L('.ce-table-action').hover();eq(await style(L('.ce-table-action'),'textDecorationLine'),'none','表格文字')
 await go('checkbox');const card=L('[data-slot=field-label]:has(>[data-slot=field])');if(!await card.locator('[aria-checked=true]').count())await card.click();await card.screenshot({animations:'disabled'});eq(await style(card,'borderColor'),'rgb(207, 224, 255)','卡片边框')
 await go('tag');const tag=L('.ce-tag-input [data-slot=tag]');eq(await tag.evaluate(e=>{const a=e.getBoundingClientRect(),r=e.parentElement.getBoundingClientRect();return [a.left-r.left,a.top-r.top,r.bottom-a.bottom].join(',')}),'4,4,4','标签左上下面距含边框');const colors=async()=>eq(await p.locator('[data-palette]').evaluateAll(es=>new Set(es.map(e=>getComputedStyle(e).backgroundColor).filter(x=>x!=='rgba(0, 0, 0, 0)')).size),11,'彩色标签');await colors()
 await go('button');for(const k of ['rounded','circle']){const l=L(`[data-icon-shape=${k}]`);await l.click();eq(await l.evaluate(e=>[e.offsetWidth,e.offsetHeight].join(',')),'32,32',k);console.log(await style(l,'borderRadius'))}const link=L('[data-ce-button=link]');await link.hover();eq(await style(link,'textDecorationLine'),'none','链接按钮')
 await go('dialog');const buttons=p.locator('.ce-samples section button');eq(await buttons.count(),10,'扩展弹窗');for(const [i,t] of (await buttons.all()).entries()){
  await t.click();const panel=L(i<6?'[data-slot=alert-dialog-content]':'[data-slot=dialog-content]');await panel.waitFor();if(i>=8)eq(await panel.locator('.ce-dialog-scroll').evaluate(e=>e.scrollHeight>e.clientHeight),true,'滚动');if(i<6)await panel.locator('[data-slot=alert-dialog-action]').click();else await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'})
 }
 await go('popconfirm');for(const t of await p.locator('.ce-samples section button').all()){const panel=L('[data-confirm=true]');for(const mode of ['escape','cancel','ok']){await t.click();await panel.waitFor();if(mode==='escape')await p.keyboard.press('Escape');else await panel.locator('.ce-pop-actions button').nth(mode==='ok'?1:0).click();await panel.waitFor({state:'hidden'})}console.log('气泡确认',await L('.ce-samples output').innerText())}
 await p.goto(new URL('index.html#tokens',import.meta.url).href);await p.getByRole('button',{name:'深色',exact:true}).click();await go('tag');await colors();assert.deepEqual(failures,[])
}finally{await b.close()}
