import React,{useState} from 'react';
import {PageHeader} from './nova/page-header';
import {Button} from './nova/button';
import {Tag} from './nova/tag';
import {Tabs,TabsList,TabsTrigger} from './nova/tabs';
import {Plus,Upload} from 'lucide-react';
export function PageHeaderDemo(){
 const [n,mode]=useState(0),[msg,report]=useState(''),[narrow,shrink]=useState(false),[busy,lock]=useState(false);
 const act=(id,label,icon)=>({id,label,icon,onClick:()=>report(label+' · 仅演示，未提交')});
 const title=['资产总览','任务详情','项目设置','工作任务','资产管理'][n];
 return <div className="panel" data-header-demo="true"><div className="flex flex-wrap gap-2 mb-4">{['主次操作','返回与状态','面包屑','更多操作','底部页签'].map((s,i)=><Button key={s} aria-pressed={i===n} variant={n===i?'default':'outline'} onClick={()=>{mode(i);report('');lock(false)}}>{s}</Button>)}</div>
 <div className="rounded-xl border p-4 bg-background" style={{maxWidth:narrow?390:692,margin:'0 auto'}}><PageHeader level={3} title={title} description={['集中查看项目文件与采集进度','由项目负责人审核','维护项目成员和访问范围','当前工作空间的任务','管理团队资产与采集记录'][n]} onBack={n===1?()=>report('返回任务列表'):undefined} status={n===1?<Tag tone="info">待审批</Tag>:null} breadcrumbs={n===2?[{label:'工作空间',onClick:()=>report('返回工作空间')},{label:'项目设置'}]:[]} primary={{...act('main',['从任务采集','审批','保存设置','新建任务','新建资产'][n],n===0||n>2?<Plus/>:null),busy}} actions={n===0?[act('local','从本地采集',<Upload/>)]:n===3?[act('batch','批量处理'),act('export','导出列表'),act('copy','复制链接'),{...act('archive','归档'),disabled:true}]:[]} footer={n===4?<Tabs defaultValue="files" onValueChange={v=>report(v==='files'?'全部资产':'采集记录')}><TabsList variant="line" aria-label="资产视图"><TabsTrigger value="files">全部资产</TabsTrigger><TabsTrigger value="history">采集记录</TabsTrigger></TabsList></Tabs>:null}/></div>
 <div className="flex flex-wrap gap-2 mt-4"><Button variant="outline" aria-pressed={narrow} onClick={()=>shrink(!narrow)}>{narrow?'恢复常规宽度':'预览窄栏'}</Button><Button variant="outline" aria-pressed={busy} onClick={()=>lock(!busy)}>{busy?'恢复主操作':'模拟提交中'}</Button></div><p role="status" className="dim mt-3">{msg||'点击页头操作查看反馈 · 不提交业务数据'}</p><p className="dim mt-2">离线调用：PageHeader · 标题必填，主操作最多一个。工作空间已提供路径时传 shellBreadcrumb: true。</p></div>
}
