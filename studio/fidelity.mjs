import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const api=JSON.parse(readFileSync(new URL('nova-api.json',import.meta.url),'utf8'))
const nova=new Set(Object.values(api.modules).flat())
const present=x=>typeof x==='string'&&x.trim().length>0
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const contract=JSON.parse(readFileSync(new URL('../router.json',import.meta.url),'utf8')).designContract
export function verifyFidelity(doc={},strict=false){
 const errors=[]
 if(!['html-renovation','mastergo-to-html'].includes(doc?.route))errors.push('未知保真路线')
 const index=(list,label)=>{
  const map=new Map()
  if(!Array.isArray(list)||!list.length){errors.push(`${label} 缺清单`);return map}
  for(const row of list){if(!present(row?.id)||map.has(row.id))errors.push(`${label} 缺 ID 或 ID 重复`);else map.set(row.id,row)}
  return map
 }
 const pair=(left,right,label,check)=>{
  const s=index(left,label+' 源'),t=index(right,label+' 目标')
  for(const [id,item] of s){if(!t.has(id))errors.push(`${label} 缺目标 ${id}`);else check(item,t.get(id),id)}
  for(const id of t.keys())if(!s.has(id))errors.push(`${label} 多出 ${id}`)
  return s.size
 }
 const checkRoles=strict===true||doc?.contractVersion!==undefined
 if(checkRoles&&doc?.contractVersion!==contract.version)errors.push('缺少或不支持的 contractVersion')
 const counts={components:pair(doc?.source?.components,doc?.target?.components,'组件',(a,b,id)=>{
  if(checkRoles){
   const role=a.designRole
   if(!present(a.basis)||!present(b.bindingRef))errors.push(`${id} 缺角色依据或绑定证据`)
   if(role==='extension'){
    if(!present(a.expectedExport)||!nova.has(a.expectedExport)||!present(a.reviewRef)||!Array.isArray(b.exports)||!b.exports.includes(a.expectedExport))errors.push(`${id} 扩展角色缺批准依据或导出不符`)
   }else if(!present(role)||!Object.hasOwn(contract.roles,role))errors.push(`${id} 未决设计角色`)
   else if(!Array.isArray(b.exports)||!b.exports.includes(contract.roles[role][0]))errors.push(`${id} ${role} 应复用 ${contract.roles[role][0]}`)
  }
  if(!['direct','wrap','compose'].includes(b.implementation)||!Array.isArray(b.exports)||!b.exports.length||!b.exports.every(n=>nova.has(n))||!present(b.proof))errors.push(`${id} 缺真实 Nova 对账`)
 }), views:pair(doc?.source?.views,doc?.target?.views,'视口与状态',(a,b,id)=>{
  for(const field of ['width','height','dpr','scrollX','scrollY'])if(!finite(a[field])||(['width','height','dpr'].includes(field)&&a[field]<=0)||a[field]!==b[field])errors.push(`${id} ${field} 不一致`)
  pair(a.anchors,b.anchors,id+' 锚点',(x,y,n)=>{
   if(!(x.parent===null||present(x.parent))||x.parent!==y.parent||!Number.isInteger(x.order)||x.order<0||x.order!==y.order)errors.push(`${id}/${n} 父级或顺序变动`)
   const rect=r=>Array.isArray(r)&&r.length===4&&r.every(finite)&&r[2]>=0&&r[3]>=0
   if(!rect(x.rect)||!rect(y.rect)||x.rect.some((v,i)=>Math.abs(v-y.rect[i])>.5))errors.push(`${id}/${n} 坐标或尺寸偏差 > 0.5 CSS px，或未测量`)
   const styles=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length&&Object.values(o).every(present)
   if(!styles(x.style)||!styles(y.style)||Object.keys(x.style).length!==Object.keys(y.style).length||Object.keys(x.style).some(k=>!Object.hasOwn(y.style,k)||x.style[k]!==y.style[k]))errors.push(`${id}/${n} 锁定样式不一致或未测量`)
  })
 })}
 for(const field of ['outside','interaction','review'])if(doc?.evidence?.[field]?.status!=='pass'||!present(doc.evidence[field].ref))errors.push(`缺有效的 ${field} 验收记录`)
 if(!Array.isArray(doc?.unresolved)||doc.unresolved.length)errors.push('存在未决项，或未声明')
 return {status:errors.length?'blocked':'declared-pass',counts,errors,scope:'校验两份清单及声明证据；不认证原始名单完整性、组件真实渲染或证据真实性'}
}
// 可直接传给浏览器 evaluate；只读取显式标记的锚点，不能代替源清单盘点。
export function captureFidelityView({id,styleKeys}){
 const nodes=[...document.querySelectorAll('[data-ce-anchor]')];
 const list=nodes.map(n=>({n,parent:n.parentElement?.closest('[data-ce-anchor]')||null}));
 const orders=new Map();
 const anchors=list.map(({n,parent})=>{
  const order=orders.get(parent)||0;orders.set(parent,order+1);
  const r=n.getBoundingClientRect(),s=getComputedStyle(n);
  const keys=Object.hasOwn(styleKeys,n.dataset.ceAnchor)?styleKeys[n.dataset.ceAnchor]:[];
  return {id:n.dataset.ceAnchor,parent:parent?.dataset.ceAnchor??null,order,rect:[r.x,r.y,r.width,r.height],style:Object.fromEntries(keys.map(k=>[k,s.getPropertyValue(k)]))};
 });
 return {id,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollX,scrollY,anchors};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{const report=verifyFidelity(JSON.parse(readFileSync(process.argv[2],'utf8')),process.argv.includes('--strict'));console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=2}
 catch(e){console.error(e.message);process.exitCode=2}
}
