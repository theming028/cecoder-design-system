import React,{useState} from 'react'
import catalog from './catalog.json'
import {validatePlan,releaseIssues} from './mastergo-plan.mjs'
import {Button} from './nova/button'
import {download} from './transform'
const blank={mode:'mastergo',designVersion:1,registryVersion:1,documentId:'',documentPageId:'',frameId:'',canvas:{state:'',documentId:'',documentPageId:'',selectedFrameId:''},width:null,height:null,dpr:1,theme:'',state:'',fonts:[],tokens:[],assets:[],modules:[{id:'',name:'',x:0,y:0,width:null,height:null}],source:[{id:'',moduleId:'',label:'',slug:'',variant:'',state:'',reuse:''}],conflicts:[],unresolved:[],planApproved:false,referencePng:'',evidence:Object.fromEntries(['business','interaction','visual','accessibility'].map(k=>[k,{status:'pending',file:''}]))}
export function MasterGoReview(){
 const [result,set]=useState(null),seq=React.useRef(0)
 async function load(e){const f=e.target.files[0],i=++seq.current;set(null);if(!f)return
 try{if(f.size>4000000)throw Error();const m=JSON.parse(await f.text());if(i!==seq.current)return;const errors=validatePlan(m,catalog);set(errors.length?{errors}:{errors:[],m,review:releaseIssues(m)})}catch{if(i===seq.current)set({errors:['文件格式有误，请选择不超过 4 MB 的 JSON 清单。']})}}
 return <section className="panel my-4 grid gap-3" aria-label="设计清单预检"><b>设计清单预检</b><p className="dim">先由 AI 读取真实画板并填写清单，再在这里检查模块边界和组件映射。离线检查不连接 MasterGo，也不能证明画板已授权或视觉已通过。</p>
 <div className="line"><Button variant="outline" onClick={()=>download('mastergo-plan.json',JSON.stringify(blank,null,2))}>下载空白清单</Button><label>导入设计清单 <input type="file" accept=".json" onChange={load}/></label></div>
 {result?.errors.length>0&&<div role="alert" className="text-destructive">清单阻断 · {result.errors.length} 项{result.errors.slice(0,15).map((s,i)=><p key={i}>{s}</p>)}</div>}
 {result?.m&&<><b>清单结构匹配 · 尚未验证 HTML</b><p>{result.m.width} × {result.m.height} · {result.m.dpr}× · {result.m.theme} · {result.m.state} · {result.m.source.length} 个实例</p>
 {result.m.modules.map(a=><details key={a.id}><summary>{a.name} · {a.width} × {a.height}</summary>{result.m.source.filter(x=>x.moduleId===a.id).map(x=><p key={x.id}>{x.label} → {x.slug} / {x.variant} · {x.state} · {x.reuse}</p>)}{a.staticReason&&<p>{String(a.staticReason)}</p>}</details>)}
 {result.review.map(x=><p key={x} className="text-destructive">{x}</p>)}</>}
 </section>
}
