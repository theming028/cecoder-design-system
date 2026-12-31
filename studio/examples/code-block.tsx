import {useState} from 'react'
import {Button} from '../nova/button'
export function CodeBlockDemo(){
 const [diff,D]=useState(false),[wrap,W]=useState(false),[msg,M]=useState('复制'),[lines,L]=useState(true)
 const text=['/* 任务面板 */','.task-panel {',...(diff?['-  padding: 8px;','+  padding: 20px;']:['  padding: 20px;']),'  background: var(--card);','  border: 1px solid var(--border);','  font-family: var(--ce-font);','}'].join('\n')
 return <div className="ce-data"><div><b>任务面板样式</b><Button size="xs" variant="outline" onClick={()=>{D(!diff);M('复制')}}>{diff?'源文件':'差异'}</Button><Button size="xs" variant="outline" aria-pressed={lines} onClick={()=>L(!lines)}>行号</Button><Button size="xs" variant="outline" aria-pressed={wrap} onClick={()=>W(!wrap)}>换行</Button><Button size="xs" variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(text);M('已复制')}catch{M('请手动复制')}}}>{msg}</Button></div><pre style={{whiteSpace:wrap?'pre-wrap':'pre',overflow:'auto'}}>{text.split('\n').map((s,i)=><span key={i} style={{display:'block',background:s.startsWith('+')?'var(--green-1)':s.startsWith('-')?'var(--red-1)':undefined,color:s.startsWith('+')?'var(--green-8)':s.startsWith('-')?'var(--red-8)':undefined}}>{lines&&<span className="select-none mr-4">{i+1}</span>}{s}</span>)}</pre></div>
}
