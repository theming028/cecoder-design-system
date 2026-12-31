import React,{useRef,useState} from 'react'

// Inputs are real browser/design exports, never a DOM-to-canvas approximation.
export function PixelReview({width,onResult}){
 const [status,set]=useState(''),canvas=useRef(),form=useRef(),seq=useRef(0)
 async function compare(){
  const tick=++seq.current,files=Array.from(form.current.querySelectorAll('input'),x=>x.files[0]);onResult(null);canvas.current.hidden=true;set('')
  if(files.some(x=>!x))return
  const images=[]
  try{
   for(const f of files){
    const h=new DataView(await f.slice(0,24).arrayBuffer())
    if(h.byteLength<24||h.getUint32(0)!==0x89504e47||h.getUint32(4)!==0x0d0a1a0a||h.getUint32(16)!==width||h.getUint32(20)!==900||f.size>12000000)throw Error(`请使用两张 ${width} × 900 的 1× PNG，每张不超过 12 MB。`)
    images.push(await createImageBitmap(f))
   }
   if(tick!==seq.current||!canvas.current)return
   const c=canvas.current,ctx=c.getContext('2d',{willReadFrequently:true});c.width=width;c.height=900
   const [a,b]=images.map(im=>{ctx.fillStyle='white';ctx.fillRect(0,0,width,900);ctx.drawImage(im,0,0);return ctx.getImageData(0,0,width,900)})
   let changed=0,band;const bands=[]
   for(let y=0;y<900;y++){
    let left=width,right=-1,count=0
    for(let x=0;x<width;x++){
     const i=4*(y*width+x),p=a.data,q=b.data
     if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>8){left=Math.min(left,x);right=x;count++;q[i]=227;q[i+1]=48;q[i+2]=86}else q[i]=q[i+1]=q[i+2]=210+Math.round(q[i+1]*.17)
    }
    if(!count){band=null;continue}
    if(!band){band={top:y,left,right,bottom:y,count:0};bands.push(band)}
    band.bottom=y;band.count+=count;band.left=Math.min(left,band.left);band.right=Math.max(right,band.right);changed+=count
   }
   ctx.putImageData(b,0,0);c.hidden=false
   const percent=+(100*changed/(width*900)).toFixed(3)
   set(`变化 ${changed} 像素（${percent}%） · ${bands.length} 个连续行区间`);onResult({source:'手动上传截图，未核验来源',width,height:900,threshold:8,changed,percent,bands})
  }catch(e){if(seq.current===tick)set(e.message)}finally{images.forEach(x=>x.close())}
 }
 return <details ref={form}><summary>截图差异 · {width} × 900 PNG</summary><p>使用相同视口、主题、滚动位置的两张 1× 截图。原型翻新重点核对错位与缺失；设计稿还原可用设计导出图作基准。红色表示任一 RGB 通道差值超过 8，透明区域以白底合成。差异率不等于不合格率。</p>{['参照图','实现图'].map(label=><label className="block my-2" key={label}>{label} <input type="file" accept="image/png" aria-label={label} onChange={compare}/></label>)}<p role="status">{status}</p><canvas hidden ref={canvas} className="max-w-full"/></details>
}
