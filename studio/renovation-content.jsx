import React from 'react'

const shapes = new Set('svg g path circle rect ellipse line polyline polygon title desc'.split(' '))
const attrs = new Set('viewBox preserveAspectRatio width height x y x1 y1 x2 y2 rx ry cx cy r d points transform opacity fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity fill-opacity fill-rule clip-rule vector-effect role aria-label aria-hidden'.split(' '))
const paint = /^(none|currentcolor|transparent|#[a-f\d]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,% /+-]+\))$/i
const dimension = v => /^\d+(?:\.\d+)?(?:px|em|rem|%)?$/.test(v) ? v : undefined
function shape(n,entry){
  if(!shapes.has(n.localName)){entry.filtered=true;return null}
  const props={}
  for(const {name,value} of n.attributes){
    if(!attrs.has(name)||(['fill','stroke'].includes(name)&&!paint.test(value))){
      if(!['xmlns','id','class'].includes(name))entry.filtered=true
      continue
    }
    props[name.startsWith('aria-')?name:name.replace(/-([a-z])/g,(_,s)=>s.toUpperCase())]=value
  }
  const children=['title','desc'].includes(n.localName)?[n.textContent]:Array.from(n.children,c=>shape(c,entry)).filter(Boolean)
  return {tag:n.localName,props,children}
}
function drawShape(x,key,extra){
  if(typeof x==='string')return x
  return React.createElement(x.tag,{...x.props,...extra,key},x.children.map((v,i)=>drawShape(v,i)))
}
export const formats=new Set('em i u s del ins mark b strong small sub sup kbd samp var code pre q abbr time cite bdi bdo br wbr hr ol dl dt dd blockquote h1 h2 h3 h4 h5 h6 caption tfoot'.split(' '))
export function contentTracker(root,files,risks){
  const report={icons:[],images:[],hidden:0,formats:0,cells:0,characters:0}
  const source=root.querySelectorAll('svg:not(svg svg),img').length
  function read(n,item){
    const tag=n.localName
    item.concealed=n.hasAttribute('hidden')||n.style.display==='none'
    if(item.concealed)report.hidden++
    if(n.getAttribute('aria-hidden')==='true')item.decorative=true
    if(formats.has(tag))report.formats++
    if(tag==='td'||tag==='th')report.cells++
    if(tag==='svg'){
      const entry={id:'icon-'+(report.icons.length+1),filtered:false}
      report.icons.push(entry)
      const tree=shape(n,entry)
      if(entry.filtered)risks.push(entry.id+' · 部分 SVG 内容已过滤，请核对')
      tree.props.width=dimension(tree.props.width)||'1em'
      tree.props.height=dimension(tree.props.height)||'1em'
      item.media={id:entry.id,tree}
    }else if(tag==='img'){
      const id='image-'+(report.images.length+1),raw=n.getAttribute('src')||''
      const src=files?.[id]||(/^data:image\/(png|jpeg|gif|webp);base64,[a-z\d+/]+={0,2}$/i.test(raw)?raw:null)
      const alt=n.getAttribute('alt')??'',name=/^data:/i.test(raw)?'内嵌图片':raw.split(/[?#]/)[0].split(/[\\/]/).pop()?.slice(-80)
      report.images.push({id,name,alt,status:files?.[id]?'已补录':src?'内嵌':'缺失'})
      item.media={id,src,alt,width:dimension(n.getAttribute('width')),height:dimension(n.getAttribute('height'))}
    }
  }
  function finish(){
    report.unhandled=Math.max(0,source-report.images.length-report.icons.length)
    if(report.unhandled)risks.push(`${report.unhandled} 个图像未进入重建树，请检查复合组件或不支持的容器`)
    return report
  }
  return {read,finish,report}
}
export function mediaNode(x){
  const {tree,id,src,alt,width,height}=x.media
  const props={'data-media':id,'data-geo':x.layoutId}
  if(tree)return drawShape(tree,id,props)
  return src?<img {...props} src={src} alt={alt} width={width} height={height}/>:<span {...props} className="text-destructive">缺图 · {alt||id}</span>
}
export async function localImage(file){
  if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)||file.size>5242880)throw Error('请选择 5 MB 以内的 PNG、JPEG、GIF 或 WebP')
  const image=new Image()
  image.src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('读取失败'));reader.readAsDataURL(file)})
  await image.decode()
  return image.src
}
export function mediaIssues(report){
  const nodes=new Map(Array.from(document.querySelectorAll('#rendered [data-media]'),n=>[n.dataset.media,n]))
  const issues=report.unhandled?['未还原图像 '+report.unhandled+' 个']:[]
  for(const {id,status} of [...report.images,...report.icons]){
    const n=nodes.get(id)
    if(!n||status==='缺失'||(n.tagName==='IMG'&&(!n.complete||!n.naturalWidth)))issues.push('图像待补齐：'+id)
  }
  return issues
}
