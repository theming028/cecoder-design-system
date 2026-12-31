const text=x=>typeof x==='string'&&!!x.trim()
export function validatePlan(m,catalog){
 const errors=[],add=s=>errors.push(s),seen=new Set(),mods=new Set(),instances=new Set(),unique=id=>{if(!text(id)||seen.has(id))add('节点 ID 空缺或重复：'+String(id));seen.add(id)}
 if(m?.mode!=='mastergo'||m.designVersion!==1||m.registryVersion!==1)return ['请选择 P4-D MasterGo 清单，不能使用翻新清单']
 const {documentId,documentPageId,frameId,width,height,dpr,canvas,modules,source}=m
 if(![documentId,documentPageId,frameId,m.state,m.theme].every(text)||canvas?.state!=='ready'||canvas.documentId!==documentId||canvas.documentPageId!==documentPageId||canvas.selectedFrameId!==frameId)add('文件、页面或选中画板与就绪记录不一致')
 if(![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=16000)||![1,2].includes(dpr)||width*height*dpr*dpr>20000000)add('画板须为正整数尺寸、1× 或 2×，总像素不超过 2000 万')
 if(!Array.isArray(m.fonts)||!m.fonts.length||!m.fonts.every(text))add('缺少字体清单')
 if(!Array.isArray(modules)||!modules.length||!Array.isArray(source)||!source.length)return [...errors,'缺少模块或实例清单']
 for(const a of modules){if(!a){add('模块格式错误');continue}unique(a.id);mods.add(a.id);if(!text(a.name)||![a.x,a.y,a.width,a.height].every(Number.isFinite)||a.x<0||a.y<0||a.width<=0||a.height<=0||a.x+a.width>width||a.y+a.height>height)add('模块边界无效：'+a.id)}
 const known=new Map(catalog.map(c=>[c.slug,c.variants]))
 for(const a of source){if(!a){add('实例格式错误');continue}unique(a.id);instances.add(a.moduleId);if(!mods.has(a.moduleId)||!text(a.label)||!text(a.state)||!known.get(a.slug)?.includes(a.variant)||!['direct','wrap','compose'].includes(a.reuse))add('模块归属、状态或组件映射无效：'+a.id)}
 for(const a of modules)if(a&&!instances.has(a.id)&&!text(a.staticReason))add('模块无实例，需说明静态内容：'+a.id)
 if(!Array.isArray(m.unresolved)||!Array.isArray(m.conflicts)||!Array.isArray(m.assets)||!Array.isArray(m.tokens))add('缺少资源、变量、冲突或待确认清单')
 return errors
}
export function releaseIssues(m){
 const errors=[]
 if(!m.planApproved||m.planApproved!==true)errors.push('拆分与映射未经确认')
 if(m.unresolved?.length)errors.push('存在未解决项')
 if(m.conflicts?.some(x=>!text(x?.nodeId)||!text(x?.decision)||x?.confirmed!==true))errors.push('存在未确认的规范冲突')
 return errors
}
export function pixels(a,b,box,dpr){
 const left=Math.floor(box.x*dpr),top=Math.floor(box.y*dpr),right=Math.ceil((box.x+box.width)*dpr),bottom=Math.ceil((box.y+box.height)*dpr)
 let changed=0,peak=0
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=(y*a.width+x)*4;let delta=0
  for(let c=0;c<4;c++)delta=Math.max(delta,Math.abs(a.data[i+c]-b.data[i+c]))
  peak=Math.max(delta,peak);if(delta>8)changed++
 }
 return {changed,total:(right-left)*(bottom-top),peak}
}
