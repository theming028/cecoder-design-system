import {useState} from 'react'
import {Tag,TagInput,tagColors} from '../nova/tag'
export function TagDemo(){
 const [tags,setTags]=useState(['交互设计','组件库']),[selected,select]=useState(['设计'])
 return <div className="ce-examples">
 <section><strong>基础与描边</strong><div><Tag>默认</Tag><Tag outline>描边</Tag><Tag tone="info">进行中</Tag><Tag tone="success">已完成</Tag><Tag tone="warning">待确认</Tag><Tag tone="error">已阻塞</Tag></div></section>
 <section><strong>彩色标签</strong><div>{(Object.keys(tagColors) as (keyof typeof tagColors)[]).map(color=><Tag key={color} color={color}>{tagColors[color]}</Tag>)}</div></section>
 <section><strong>可选标签</strong><div>{['产品','设计','研发','测试'].map(s=><Tag key={s} selected={selected.includes(s)} onToggle={()=>select(selected.includes(s)?selected.filter(v=>v!==s):[...selected,s])}>{s}</Tag>)}</div></section>
 <section><strong>输入与删除</strong><TagInput value={tags} onChange={setTags}/><small>回车或逗号添加，点击叉号删除。输入为空时按退格删除最后一项。</small></section>
 </div>
}
