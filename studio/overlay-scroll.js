// Keep native scrolling and keyboard/touch behavior; draw only the thumbs outside layout.
const root=document.documentElement
const thumbs=new Map()
let frame=0,drag=null,hovered=null
function queue(){if(!frame)frame=requestAnimationFrame(draw)}
const sizes=new ResizeObserver(queue)
function scheduleHide(entry){
 clearTimeout(entry.timer)
 entry.timer=setTimeout(()=>{
  if(drag?.entry===entry||hovered===entry)return
  entry.active=false
  for(const bar of entry.bars)bar.removeAttribute('data-visible')
  entry.timer=setTimeout(()=>{
   sizes.unobserve(entry.el);entry.bars.forEach(bar=>bar.remove());thumbs.delete(entry.el)
  },320)
 },950)
}
function wake(el){
 if(!el||el.nodeType!==1||el.matches('.ce-thumb'))return
 if(el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)return
 if(el!==root&&!/(auto|scroll)/.test(getComputedStyle(el).overflow))return
 let entry=thumbs.get(el)
 if(!entry){entry={el,bars:[]};thumbs.set(el,entry);sizes.observe(el)}
 entry.active=true;scheduleHide(entry);queue()
}
function makeBar(entry,x){
 const bar=document.createElement('div');bar.className='ce-thumb';bar.dataset.axis=x?'x':'y';bar.setAttribute('aria-hidden','true')
 bar.onpointerenter=()=>{hovered=entry;clearTimeout(entry.timer)}
 bar.onpointerleave=()=>{hovered=null;scheduleHide(entry)}
 const offset=x?'scrollLeft':'scrollTop',coord=x?'clientX':'clientY'
 bar.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();e.stopPropagation();bar.setPointerCapture(e.pointerId)
  drag={entry,at:e[coord],start:entry.el[offset],ratio:bar.ratio};bar.dataset.drag=''
 }
 bar.onpointermove=e=>{if(drag&&bar.hasPointerCapture(e.pointerId))entry.el[offset]=drag.start+(e[coord]-drag.at)*drag.ratio}
 bar.onlostpointercapture=()=>{drag=null;delete bar.dataset.drag;scheduleHide(entry)}
 bar.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();entry.el.scrollBy({left:e.deltaX||(x?e.deltaY:0),top:x?0:e.deltaY,behavior:'instant'})}
 document.body.append(bar);entry.bars.push(bar);return bar
}
function draw(){
 frame=0
 for(const entry of thumbs.values()){
  const {el}=entry,doc=el===root,r=doc?{top:0,left:0}:el.getBoundingClientRect(),c=getComputedStyle(el)
  const left=r.left+el.clientLeft,top=r.top+el.clientTop,w=el.clientWidth,h=el.clientHeight
  for(const x of [false,true]){
   const span=x?w:h,max=(x?el.scrollWidth:el.scrollHeight)-span,axis=x?'x':'y'
   let bar=entry.bars.find(b=>b.dataset.axis===axis)
   if(!el.isConnected||max<=1||span<18||!w||!h||(!doc&&!/auto|scroll/.test(x?c.overflowX:c.overflowY))||(doc&&c.overflowY==='hidden'&&!x)){
    if(bar)bar.hidden=true;continue
   }
   const track=span-6,length=Math.min(track-2,Math.max(24,track*span/(span+max))),travel=track-length
   const pos=x?(c.direction==='rtl'?max+el.scrollLeft:el.scrollLeft):el.scrollTop
   const delta=3+travel*Math.min(1,Math.max(0,pos/max)),small=x&&h<=40
   const px=x?left+delta:left+w-12,py=x?top+h-(small?6:12):top+delta
   if(!bar)bar=makeBar(entry,x)
   bar.hidden=px<0||py<0||px>=innerWidth||py>=innerHeight
   bar.ratio=max/travel;bar.toggleAttribute('data-small',small)
   bar.style.left=px+'px';bar.style.top=py+'px';bar.style[x?'width':'height']=length+'px';
   if(entry.active&&!bar.hasAttribute('data-visible')){
    // Commit the initial opacity before the first reveal, without replaying on scroll.
    void getComputedStyle(bar).opacity
    bar.setAttribute('data-visible','')
   }
  }
 }
}
function underPointer(e){
 if(drag||e.target.closest?.('.ce-thumb'))return
 for(let el=e.target;el&&el!==document.body;el=el.parentElement){
  if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)wake(el)
 }
 if(e.clientX>innerWidth-24||e.clientY>innerHeight-24)wake(root)
}
document.addEventListener('pointerover',underPointer,{passive:true})
let lastMove=-Infinity
document.addEventListener('pointermove',e=>{
 if(drag||e.timeStamp-lastMove<100)return
 lastMove=e.timeStamp
 if(e.clientX>innerWidth-24||e.clientY>innerHeight-24)wake(root)
 else if(!hovered)underPointer(e)
},{passive:true})
document.addEventListener('scroll',e=>{wake(e.target===document?root:e.target);queue()},{capture:true,passive:true})
window.addEventListener('resize',queue)
window.addEventListener('hashchange',()=>{hovered=null;for(const item of thumbs.values())scheduleHide(item);queue()})
root.classList.add('ce-overlay')
requestAnimationFrame(()=>wake(root))
