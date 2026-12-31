import tokens from './fixtures/test-workbench-prd/colors_and_type.css' with {type:'text'}
import components from './fixtures/test-workbench-prd/components.css' with {type:'text'}

// Never attach a source sheet. Only emit geometry for generated node identifiers.
const geom=new Set(('display flex-direction flex-wrap flex-grow flex-shrink flex-basis order grid-template-columns grid-template-rows grid-auto-columns grid-auto-rows grid-auto-flow grid-column-start grid-column-end grid-row-start grid-row-end column-gap row-gap justify-content justify-items justify-self align-content align-items align-self width min-width max-width height min-height max-height box-sizing overflow-x overflow-y scrollbar-gutter aspect-ratio').split(' '))
for(const side of ['top','bottom','left','right'])for(const prop of ['padding','margin'])geom.add(prop+'-'+side)
const measure=/^(?:display|grid-template-|flex-direction|flex-wrap|width|height|column-gap|row-gap|padding-|margin-)/
const safe=v=>v.length<=360&&/^[a-zA-Z0-9.,%+*/() _-]+$/.test(v)&&![...v.matchAll(/([\w-]+)\(/g)].some(m=>!['repeat','minmax','fit-content','min','max','clamp','calc','var'].includes(m[1]))&&!/\b(?:inherit|revert|revert-layer|initial|unset)\b/i.test(v)
const rewrite=v=>v.replace(/--([\w-]+)/g,'--p3d-$1').replace(/(\d*\.?\d+)(?:d|s|l)?vw\b/g,'$1cqw').replace(/(\d*\.?\d+)(?:d|s|l)?vh\b/g,'calc(var(--ce-stage-height) * $1 / 100)')
const score=s=>(s.match(/#[\w-]+/g)||[]).length*100+(s.match(/[.:\[]/g)||[]).length*10+(s.match(/(?:^|\s|>)[a-z]+/gi)||[]).length
export function captureLayout(root,errors){
 const sheets=[],sources=[],skipped=new Set(),map=new Map(),records=[],variables=new Map(),breakpoints=new Set()
 let serial=0,meaningful=false
 for(const node of root.querySelectorAll('link[rel~=stylesheet],style')){
  if(node.closest('svg'))continue
  const file=node.getAttribute('href')?.replace(/^\.\//,'')
  let css=node.localName==='style'?node.textContent:file==='colors_and_type.css'?tokens:file==='components.css'?components:null
  if(css==null){skipped.add('未加载外部样式表');continue}
  if(/@import\b/i.test(css))skipped.add('未加载 CSS 导入')
  const sheet=new CSSStyleSheet();try{sheet.replaceSync(css);sheets.push({sheet,media:node.media});if(file)sources.push(file)}catch{skipped.add('样式表解析失败')}
 }
 function record(nodes,style,specificity,media){
  const decl=[]
  // CSSOM leaves longhands blank for shorthands that use unresolved variables.
  for(const k of ['padding','margin','gap','flex','flex-flow','grid-column','grid-row','grid-template','overflow','place-content','place-items','place-self']){
   const v=style.getPropertyValue(k).trim();if(v.includes('var(')&&safe(v))decl.push([k,rewrite(v),style.getPropertyPriority(k)==='important'])
  }
  for(const k of style){
   const v=style.getPropertyValue(k).trim();if(!v)continue
   if(k==='position'&&['absolute','fixed','sticky'].includes(v)){
    if(v==='sticky'){skipped.add('吸顶定位按普通文档流预览');continue}
    // Confine overlays to their own canvas, never the Studio window.
    if(v==='fixed')decl.push(['position','absolute',false]);else continue
    for(const side of ['top','left','right','bottom']){const val=style.getPropertyValue(side);if(val&&safe(val))decl.push([side,rewrite(val),false])}
    if(style.transform==='translateX(-50%)')decl.push(['transform','translateX(-50%)',false]);continue
   }
   if(!geom.has(k)&&!k.startsWith('--'))continue
   if(!safe(v)||!/^([a-z-]+|--[\w-]+)$/.test(k))continue
   if(k.startsWith('--')){variables.set(k,rewrite(v));decl.push(['--p3d-'+k.slice(2),rewrite(v),style.getPropertyPriority(k)==='important']);continue}
   if(k==='display'&&!/^(?:none|block|inline|inline-block|grid|inline-grid|flex|inline-flex|contents|flow-root)$/.test(v))continue
   if(k.startsWith('grid-')&&/repeat\(\s*\d{4,}/i.test(v))continue
   decl.push([k,rewrite(v),style.getPropertyPriority(k)==='important'])
  }
  if(!decl.length)return
  for(const el of nodes){
   if(el&&el.matches('script,style,link,meta,svg,svg *,template,head,title'))continue
   if(el&&!map.has(el))map.set(el,++serial)
   const id=el?map.get(el):0
   for(const [key,v,important] of decl){
    if(measure.test(key)&&key!=='display'||key==='display'&&/grid|flex/.test(v)||['padding','margin','gap','flex','grid-template'].includes(key))meaningful=true
    records.push({id,key,v,media,rank:specificity+(important?100000:0)})
   }
  }
 }
 function visit(rules,media=''){
  if(media&&!/^(?:screen\s+and\s+)?\(\s*(?:min|max)-width\s*:\s*\d+(?:\.\d+)?(?:px|em|rem)\s*\)(?:\s+and\s+\(\s*(?:min|max)-width\s*:\s*\d+(?:\.\d+)?(?:px|em|rem)\s*\))?$/i.test(media)){if(/width/i.test(media))skipped.add('复杂媒体查询需复核');return}
  media=media.replace(/^screen\s+and\s+/i,'');if(media)breakpoints.add(media)
  for(const r of rules){
   if(r instanceof CSSMediaRule){visit(r.cssRules,media?media+' and '+r.conditionText:r.conditionText);continue}
   if(!(r instanceof CSSStyleRule))continue
   for(const selector of r.selectorText.split(/,(?![^()]*\))/)){
    const s=selector.trim();if(/\[hidden\]|::|:(hover|active|focus|visited|target|has\()/.test(s))continue
    if([':root','html','body','html body'].includes(s)){record([null],r.style,score(s),media);continue}
    let nodes;try{nodes=root.querySelectorAll(s.replace(/^(?:html\s+)?body\s+(?:>\s*)?/,''))}catch{continue}
    if(nodes.length)record(nodes,r.style,score(s),media)
   }
  }
 }
 for(const {sheet,media} of sheets)visit(sheet.cssRules,media||'')
 for(const el of root.querySelectorAll('[style]'))record([el],el.style,10000,'')
 const active=new Map(),visibilityControlled=new Set(records.filter(r=>r.key==='display'&&r.v==='none').map(r=>r.id))
 function bind(n,item){const id=map.get(n);if(id){active.set(id,item);item.layoutId=id;if(visibilityControlled.has(id))item.keepVisibility=true}}
 function finish(){
  if(!meaningful){for(const note of skipped)errors.push(note);return null}
  const list=records.filter(x=>!x.id||active.has(x.id)).sort((a,b)=>a.rank-b.rank)
  const used=new Set(),scan=v=>{for(const m of v.matchAll(/--p3d-([\w-]+)/g))used.add(m[1])}
  for(const x of list)if(!x.key.startsWith('--'))scan(x.v)
  for(const key of used)scan(variables.get('--'+key)||'')
  const buckets=[];let block=null
  for(const {id,key,v,media,rank} of list){
   if(key.startsWith('--')&&!used.has(key.slice(6)))continue
   if(!block||block.media!==media||block.rank!==rank){block={media,rank,rules:new Map()};buckets.push(block)}
   if(!block.rules.has(id))block.rules.set(id,new Map());block.rules.get(id).set(key,v)
  }
  const css=buckets.map(({media,rules})=>{
   const body=[...rules].map(([id,values])=>{
    const item=active.get(id),selector=!id?'#rendered.ce-layout':item.id&&item.mode!=='review'?`#rendered.ce-layout [data-origin="${item.id}"]`:`#rendered.ce-layout [data-geo="${id}"]`
    const props=[...values].map(([k,v])=>`${k}:${v}!important`).join(';');return `${selector}{${props}}`
   }).join('\n');return media?`@container ce-stage ${media}{${body}}`:body
  }).join('\n')
  for(const key of used)if(!variables.has('--'+key))skipped.add('未解析布局变量：--'+key)
  for(const note of skipped)errors.push(note)
  return {css,count:active.size,breakpoints:[...breakpoints],sources,notes:[...skipped]}
 }
 return {bind,finish}
}
