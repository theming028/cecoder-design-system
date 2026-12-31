import {patterns,getPattern} from './patterns.mjs';
const [id='--list',width='692']=process.argv.slice(2);
if(id==='--list')for(const [k,p] of Object.entries(patterns))console.log(k,p.name,p.when);
else try{
 if(id==='--inventory'){
  const {readFileSync}=await import('node:fs'),m=JSON.parse(readFileSync(width,'utf8'))
  if(m.mappingVersion!==1||!Array.isArray(m.source)||!m.evidence?.layout?.page||m.mode==='mastergo')throw Error('需要翻新源清单')
  const {decide}=await import('./design-decision.mjs')
  console.log(JSON.stringify(decide({rows:m.source,page:m.evidence.layout.page,width:m.designDecision?.width,locked:m.evidence.layout.mode==='geometry'||m.evidence.layout.mode==='structure'})))
 }else console.log(JSON.stringify(getPattern(id,Number(width))))
}catch(e){console.error(e.message);process.exitCode=1}
