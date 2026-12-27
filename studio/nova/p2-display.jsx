import React,{useState,useEffect,useRef,useId} from 'react'
import {Bell,CheckCircle2,TriangleAlert,CircleX,Info,Inbox,Search,UserRound,ImageOff,Expand} from 'lucide-react'
import {Avatar,AvatarImage,AvatarFallback,AvatarGroup,AvatarGroupCount} from './avatar'
import {Button} from './button'
import {Badge} from './badge'
import {Alert,AlertTitle,AlertDescription} from './alert'
import {Card,CardHeader,CardTitle,CardDescription,CardAction,CardContent,CardFooter} from './card'
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription} from './dialog'
import {Empty,EmptyHeader,EmptyTitle,EmptyDescription,EmptyMedia,EmptyContent} from './empty'
import {Skeleton} from './skeleton'
import {Separator} from './separator'
import {Tag} from './tag'
import cover from '../assets/cover.webp'
import portrait from '../assets/avatar-1.jpg'
import second from '../assets/avatar-2.png'
import third from '../assets/avatar-3.png'

const action=(label,run,props={})=><Button type="button" variant="outline" onClick={run} {...props}>{label}</Button>
const members=[['林青',portrait],['程远',second],['夏宁',third],['李航'],['周乐']]
export function PersonAvatar({name,src,square=false,icon=false,size=32}){
 const chars=Array.from(name.trim()).slice(0,size>=32?2:1)
 return <Avatar role="img" aria-label={name} style={{width:size,height:size,borderRadius:square?8:'50%'}}>{src&&<AvatarImage src={src} alt=""/>}<AvatarFallback style={{fontSize:Math.round(size*(chars.length===1?.42:.31)),borderRadius:'inherit'}}>{icon?<UserRound size={16}/>:chars.join('')}</AvatarFallback></Avatar>
}
export function People({items=members,maxCount=3}){
 const [all,A]=useState(false),limit=Math.max(0,maxCount),n=all?items.length:limit
 return <div className="d2-line"><AvatarGroup>{items.slice(0,n).map(([name,src])=><PersonAvatar key={name} name={name} src={src}/>)}{items.length>n&&<AvatarGroupCount>+{items.length-n}</AvatarGroupCount>}</AvatarGroup>{items.length>limit&&action(all?'收起':'展开全部',()=>A(!all),{'aria-expanded':all})}</div>
}
function PortraitDemo({variant:v}){
 if(v==='组合头像')return <People/>
 if(v==='图标头像')return <PersonAvatar icon name="访客"/>
 if(v==='图片头像')return <div className="d2-line"><PersonAvatar name="林青" src={portrait}/><PersonAvatar name="程远" square src={second}/></div>
 return <div className="d2-line"><PersonAvatar name="李"/><PersonAvatar name="李航"/><PersonAvatar name="项目负责人" size={40}/></div>
}
const statusColors={成功:'var(--green-7)',处理中:'var(--primary)',失败:'var(--red-7)',警告:'var(--orange-7)',默认:'var(--muted-foreground)'}
export function CountBadge({count,maxCount=99,dot=false,position='top-right',offset=[0,0],color=dot?'var(--red-7)':'var(--blue-700)'}){
 const [vertical,horizontal]=position.split('-')
 return <span className="d2-bell" role="img" aria-label={dot?'有新通知':`${count} 条通知`}><Bell size={22}/>{(dot||count>0)&&<span aria-hidden="true" data-dot={dot} style={{[vertical]:offset[1],[horizontal]:offset[0],backgroundColor:color}}>{dot?null:count>maxCount?maxCount+'+':count}</span>}</span>
}
function BadgeDemo({variant:v}){
 const [count,C]=useState(100),[alternate,A]=useState(false)
 if(v==='状态徽标')return <div className="d2-line">{Object.entries(statusColors).map(([s,c])=><span className="d2-status" key={s}><i style={{background:c}}/>{s}</span>)}</div>
 if(v==='数字徽标')return <div className="d2-line"><CountBadge count={count}/>{[0,99,100].map(n=><Button type="button" key={n} aria-pressed={count===n} variant="outline" onClick={()=>C(n)}>{n}</Button>)}</div>
 if(v==='自定义颜色')return <div className="d2-line">{['--blue-700','--purple-8','--green-8'].map((k,i)=><Badge key={k} style={{background:`var(${k})`,color:i?'var(--color-bg-1)':'var(--color-bg-white)'}}>{['待处理','评审中','已发布'][i]}</Badge>)}</div>
 return <div className="d2-line"><CountBadge dot position={alternate?'bottom-left':'top-right'} offset={alternate?[2,1]:[-1,-1]}/>{v==='位置偏移'&&action('切换位置',()=>A(!alternate))}</div>
}
const alerts={info:[Info,'有新版本','可在设置中查看更新内容。'],success:[CheckCircle2,'保存成功','修改已保存到本地。'],warning:[TriangleAlert,'容量不足','存储空间剩余不足 10%。'],error:[CircleX,'同步失败','请检查网络后重试。'],banner:[Info,'维护公告','今晚 22:00 开始例行维护。']}
function AlertDemo({variant:v}){const [Icon,title,desc]=alerts[v];return <Alert variant={v==='banner'?'info':v} className={v==='banner'?'d2-banner':''}><Icon/><AlertTitle>{title}</AlertTitle><AlertDescription>{desc}</AlertDescription></Alert>}
export function Placeholder({variant:v='custom'}){
 const show=part=>v===part||v==='custom'
 return <div className="d2-placeholder" role="status" aria-label="加载中">{show('image')&&<Skeleton className="d2-block"/>}<div className="d2-line">{show('avatar')&&<Skeleton className="d2-round"/>}{show('title')&&<Skeleton className="d2-title"/>}</div>{show('paragraph')&&[100,90,62].map(w=><Skeleton key={w} className="d2-bar" style={{width:w+'%'}}/>)}</div>
}
function SkeletonDemo({variant}){const [loading,L]=useState(true);return <div><div aria-busy={loading}>{loading?<Placeholder variant={variant}/>:<p>内容已加载</p>}</div>{action(loading?'完成加载':'重新加载',()=>L(!loading))}</div>}
function ProjectCard({variant:v}){
 const [loading,L]=useState(v==='加载卡片'),[extra,E]=useState(false),[fav,F]=useState(false),[done,D]=useState(false)
 return <Card className={'d2-card '+(v==='无边框卡片'?'d2-plain':v==='悬浮卡片'?'d2-lift':'')} tabIndex={v==='悬浮卡片'?0:undefined}>{v==='图文卡片'&&<img src={cover} alt="项目封面"/>}<CardHeader><CardTitle>工作空间</CardTitle>{v==='基础卡片'&&<CardAction>{action(extra?'收起':'详情',()=>E(!extra),{'aria-expanded':extra})}</CardAction>}{v==='图文卡片'&&<CardDescription>查看项目进展与协作记录</CardDescription>}</CardHeader><CardContent aria-busy={loading}>{loading?<Placeholder variant="paragraph"/>:done?'评审已完成':'还有 3 项任务等待评审。'}{extra&&<p>负责人：林青</p>}</CardContent>{v==='加载卡片'&&<CardFooter>{action(loading?'完成加载':'重新加载',()=>L(!loading))}</CardFooter>}{v==='操作区卡片'&&<CardFooter className="d2-line">{action(fav?'取消收藏':'收藏',()=>F(!fav),{'aria-pressed':fav})}{action(done?'重新打开':'完成评审',()=>D(!done))}</CardFooter>}</Card>
}
function EmptyDemo({variant:v}){
 const [added,A]=useState(false)
 if(added)return <div className="d2-line"><output>任务已创建</output>{action('撤销',()=>A(false))}</div>
 return <Empty><EmptyHeader>{v==='自定义图片'?<img width="104" src={cover} alt="项目占位图"/>:<EmptyMedia variant="icon">{v==='自定义图标'?<Search/>:<Inbox/>}</EmptyMedia>}<EmptyTitle>暂无任务</EmptyTitle><EmptyDescription>添加任务后会显示在这里。</EmptyDescription></EmptyHeader>{v==='带操作'&&<EmptyContent>{action('新建任务',()=>A(true))}</EmptyContent>}</Empty>
}
export function LocalImage({src=cover,alt='项目封面',lazy=false,fit='cover',position='center',width=240,height=130,onRetry}){
 const [failed,F]=useState(false),[visible,V]=useState(!lazy),ref=useRef(null)
 useEffect(()=>F(false),[src]);useEffect(()=>{if(!lazy||!window.IntersectionObserver){V(true);return}const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){V(true);io.disconnect()}});io.observe(ref.current);return()=>io.disconnect()},[lazy])
 return <div className="d2-image" ref={ref} style={{width,height}}>{failed?<div role="status"><ImageOff size={18}/>加载失败{onRetry&&action('重试',onRetry)}</div>:visible?<img src={src} alt={alt} loading={lazy?'lazy':'eager'} onError={()=>F(true)} style={{objectFit:fit,objectPosition:position}}/>:<Placeholder variant="image"/>}</div>
}
function ImageDemo({variant:v}){
 const [retry,R]=useState(false),[fit,F]=useState('cover'),[right,P]=useState(false)
 if(v==='可预览图片'||v==='标题描述')return <Dialog><DialogTrigger className="d2-preview" aria-label="预览图片"><img src={cover} alt="项目封面"/><Expand size={16}/></DialogTrigger><DialogContent className="d2-dialog"><DialogTitle>{v==='标题描述'?'项目封面':'图片预览'}</DialogTitle><img src={cover} alt="项目大图"/>{v==='标题描述'&&<DialogDescription>工作空间的封面预览</DialogDescription>}</DialogContent></Dialog>
 if(v==='加载失败')return <LocalImage src={retry?cover:'data:image/png;base64,AA=='} onRetry={()=>R(true)}/>
 if(v==='适配裁切')return <div><LocalImage fit={fit} position={right?'right':'left'} width={148}/><div className="d2-line">{Object.entries({cover:'铺满',contain:'完整',fill:'拉伸',none:'原始', 'scale-down':'缩小'}).map(([mode,text])=><Button type="button" key={mode} aria-pressed={fit===mode} variant="outline" onClick={()=>F(mode)}>{text}</Button>)}{action('切换对齐',()=>P(!right))}</div></div>
 return <LocalImage lazy={v==='懒加载'}/>
}
export function Heading({level=2,children}){const H='h'+Math.min(6,Math.max(1,level));return <H className="d2-heading">{children}</H>}
function TextDemo({variant:v}){
 const [open,O]=useState(false),[level,L]=useState(2),id=useId()
 if(v==='title')return <><Heading level={level}>工作空间</Heading><div className="d2-line">{[1,2,3,4,5,6].map(n=><Button key={n} type="button" variant="outline" aria-pressed={level===n} onClick={()=>L(n)}>{n} 级</Button>)}</div></>
 if(v==='text')return <div className="d2-line">{['正文','辅助文字','成功','警告','错误'].map((x,i)=><span key={x} style={{color:['var(--foreground)','var(--muted-foreground)','var(--green-9)','var(--orange-9)','var(--red-9)'][i]}}>{x}</span>)}</div>
 return <><div id={id} className={open?'d2-copy':'d2-copy d2-cut'}>{'设计评审结束后，请在工作空间中逐项核对修改建议，并将处理结果同步给项目成员。'.repeat(4)}</div>{action(open?'收起':'展开全文',()=>O(!open),{'aria-expanded':open,'aria-controls':id})}</>
}
function TagDemo({variant:v}){
 const [active,A]=useState(false),ref=useRef(null)
 if(v==='closable')return <div ref={ref}><TagRemoval removed={active} onChange={next=>{A(next);requestAnimationFrame(()=>ref.current?.querySelector('button')?.focus())}}/></div>
 if(v==='checkable')return <Tag selected={active} onToggle={()=>A(!active)}>待评审</Tag>
 if(v==='solid')return <span data-slot="tag" className="d2-solid">已确认</span>
 return <Tag tone="info" outline={v==='bordered'}>设计稿</Tag>
}
function TagRemoval({removed,onChange}){return removed?action('恢复标签',()=>onChange(false)):<Tag onRemove={()=>onChange(true)}>需求</Tag>}
function DividerDemo({variant:v}){
 const [align,A]=useState('center')
 if(v==='vertical')return <div className="d2-line"><span>设计</span><Separator orientation="vertical"/><span>研发</span></div>
 if(v==='horizontal')return <Separator/>
 return <><div className="d2-divider"><Separator style={{flex:align==='left'?1:4}}/><span>分组</span><Separator style={{flex:align==='right'?1:4}}/></div><div className="d2-line">{Object.entries({left:'靠左',center:'居中',right:'靠右'}).map(([a,x])=><Button key={a} type="button" variant="outline" aria-pressed={align===a} onClick={()=>A(a)}>{x}</Button>)}</div></>
}
export const displays={avatar:PortraitDemo,badge:BadgeDemo,card:ProjectCard,alert:AlertDemo,empty:EmptyDemo,image:ImageDemo,skeleton:SkeletonDemo,typography:TextDemo,tag:TagDemo,divider:DividerDemo}
export function DisplayVariant({slug,variant}){const Demo=displays[slug];return <div className="d2" data-migration={variant}><Demo variant={variant}/></div>}
