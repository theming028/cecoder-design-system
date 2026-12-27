import {useState} from 'react'
import {CircleHelp,Trash2,TriangleAlert,Share2,Plus,Star,Search,Settings,Download} from 'lucide-react'
import {Button,IconButton} from './button'
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription,DialogHeader,DialogFooter,DialogClose} from './dialog'
import {AlertDialog,AlertDialogTrigger,AlertDialogContent,AlertDialogTitle,AlertDialogDescription,AlertDialogHeader,AlertDialogMedia,AlertDialogFooter,AlertDialogAction,AlertDialogCancel} from './alert-dialog'

export function IconSamples(){
 const [result,set]=useState('')
 return <div className="ce-samples">{(['rounded','circle'] as const).map(shape=><section key={shape}><strong>{shape==='circle'?'圆形':'圆角矩形'}</strong><div>{[Plus,Search,Star,Settings,Download].map((Icon,i)=>{
  const label=['新建','搜索','收藏','设置','下载'][i]
  return <IconButton shape={shape} key={label} label={label} disabled={i===4} variant={(['default','outline','secondary','ghost','outline'] as const)[i]} onClick={()=>set('已点击：'+label)}><Icon size={16}/></IconButton>
 })}</div></section>)}<output>{result}</output></div>
}
const prompts=[
 {name:'普通询问',title:'提交本次修改？',text:'提交后，项目成员可以看到最新版本。',action:'提交'},
 {name:'紧凑确认',title:'切换工作空间？',text:'当前草稿已自动保存。',action:'切换',small:true},
 {name:'带图标确认',title:'分享项目？',text:'拥有链接的团队成员将可以查看此项目。',action:'分享',icon:Share2},
 {name:'紧凑询问',title:'允许发送通知？',text:'仅在有人提及你时提醒。',action:'允许',icon:CircleHelp,small:true},
 {name:'删除确认',title:'删除这份草稿？',text:'草稿及其历史记录将被永久删除，无法恢复。',action:'确认删除',danger:true,icon:Trash2,small:true},
 {name:'危险告警',title:'强制停止发布？',text:'当前部署将被中断，可能导致服务暂时不可用。请确认已安排回滚。',action:'强制停止',danger:true,icon:TriangleAlert}
]
export function DialogSamples({confirmOnly=false}:{confirmOnly?:boolean}){
 const [current,set]=useState(''),[result,report]=useState('')
 return <div className="ce-samples"><section><strong>操作确认与告警</strong><div>{prompts.map(({name,title,text,action,small,danger,icon:Icon})=><AlertDialog key={name} open={current===name} onOpenChange={open=>set(open?name:'')}>
  <AlertDialogTrigger render={<Button variant={danger?'destructive':'outline'}/>}>{name}</AlertDialogTrigger>
  <AlertDialogContent size={small?'sm':'default'}><AlertDialogHeader>
   {Icon&&<AlertDialogMedia style={{color:danger?'var(--ce-button-danger-fg)':'var(--primary)',background:danger?'var(--ce-button-danger)':'var(--ce-selected)'}}><Icon/></AlertDialogMedia>}
   <AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{text}</AlertDialogDescription>
  </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={()=>report('已取消：'+name)}>取消</AlertDialogCancel><AlertDialogAction variant={danger?'destructive':'default'} onClick={()=>{set('');report('已确认：'+action)}}>{action}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
 </AlertDialog>)}</div></section>
 {!confirmOnly&&<section><strong>关闭方式与长内容</strong><div>{['自定义关闭','无关闭图标','固定底栏','滚动正文'].map((name,i)=><Dialog key={name}>
  <DialogTrigger render={<Button variant="outline"/>}>{name}</DialogTrigger><DialogContent showCloseButton={i>=2} style={{maxHeight:'90dvh',overflow:'auto'}}>
  <DialogHeader><DialogTitle>{['项目分享','版本发布完成','发布前检查','更新记录'][i]}</DialogTitle><DialogDescription>{['仅限项目成员访问。','版本已保存，可在历史记录中查看。','逐项核对后，再确认发布。','按时间倒序展示最近的变更。'][i]}</DialogDescription></DialogHeader>
  {i>=2&&<div className="ce-dialog-scroll" tabIndex={0}>{Array.from({length:18},(_,j)=><p key={j}>{i===2?`检查项 ${j+1} · ${['确认访问范围和成员权限','核对关键操作与异常提示','验证回滚版本与发布窗口'][j%3]}`:`版本 2.${18-j} · ${['优化表头拖动与筛选体验','调整表单的键盘焦点顺序','完善空状态与错误提示'][j%3]}`}</p>)}</div>}
  {i!==3&&<DialogFooter>{i===2&&<DialogClose render={<Button variant="outline"/>}>取消</DialogClose>}<DialogClose render={<Button variant={i===0?'outline':'default'}/>} onClick={()=>report(['已关闭分享面板','已阅读发布结果','已确认发布'][i])}>{['完成分享设置','知道了','确认发布'][i]}</DialogClose></DialogFooter>}
  </DialogContent></Dialog>)}</div></section>}
 <output>{result||'仅演示交互，不执行实际业务操作。'}</output></div>
}
