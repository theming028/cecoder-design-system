import {useState} from 'react'
import {Popconfirm} from '../nova/popconfirm'
export function PopconfirmDemo(){
 const [message,set]=useState(''),cancel=()=>set('操作已取消')
 return <div className="ce-samples"><section><strong>就地确认</strong><div>
 <Popconfirm trigger="提交审核" title="确认提交审核？" description="提交后，审核人员将收到通知。" confirmText="提交" onConfirm={()=>set('已提交审核')} onCancel={cancel}/>
 <Popconfirm trigger="移除成员" title="移除这位成员？" danger side="bottom" description="该成员将失去项目访问权限。" confirmText="移除" onConfirm={()=>set('已移除成员')} onCancel={cancel}/>
 </div></section><section><strong>简短询问</strong><div><Popconfirm trigger="停止同步" title="确定停止自动同步？" side="right" confirmText="停止" onConfirm={()=>set('已停止自动同步')} onCancel={cancel}/></div></section><output>{message||'示例仅更新本地状态。'}</output></div>
}
