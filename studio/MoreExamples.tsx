import {useState} from 'react'
import {Button} from './nova/button'
import {Input,PasswordInput} from './nova/input'
import {Textarea} from './nova/textarea'
import {Switch} from './nova/switch'
import {Checkbox} from './nova/checkbox'
import {Badge} from './nova/badge'
import {Slider} from './nova/slider'
import {Progress} from './nova/progress'
import {Skeleton} from './nova/skeleton'
import {Tabs,TabsList,TabsTrigger,TabsContent} from './nova/tabs'
import {Select,SelectTrigger,SelectContent,SelectItem,SelectGroup,SelectLabel,SelectValue} from './nova/select'
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription,SheetTrigger} from './nova/sheet'
import {Tooltip,TooltipTrigger,TooltipContent} from './nova/tooltip'
import {RadioGroup,RadioGroupItem} from './nova/radio-group'
import {Accordion,AccordionItem,AccordionTrigger,AccordionContent} from './nova/accordion'
import {Toggle} from './nova/toggle'
import {InputOTP,InputOTPGroup,InputOTPSlot} from './nova/input-otp'
import {Plus,LoaderCircle,Check,Settings,User,Code2,AppWindow} from 'lucide-react'
import {DirectionProvider} from '@base-ui/react/direction-provider'
const tabCopy:Record<string,string>={概览:'当前有 12 个活跃项目，3 项任务待处理。',分析:'本周完成 16 项任务，较上周增加 4 项。',报告:'周报已生成，等待评审。',账户:'管理个人资料与登录方式。',密码:'上次更新密码：30 天前。',通知:'仅接收与你相关的通知。',首页:'当前工作空间：设计系统。',预览:'欢迎使用工作空间',代码:'<h1>欢迎使用工作空间</h1>',需求:'已确认 8 条需求。',设计:'2 份设计稿待评审。',开发:'已合并 4 个改动。'}
const options=['产品部','设计部','研发部','测试部','运营部','市场部']
function Picker({mode}:{mode:string}){return <Select multiple={mode==='多选'} disabled={mode==='禁用'}><SelectTrigger aria-label={mode} aria-invalid={mode==='校验失败'}><SelectValue placeholder="选择部门"/></SelectTrigger><SelectContent>{['业务团队','技术团队'].map((g,i)=><SelectGroup key={g}><SelectLabel>{g}</SelectLabel>{options.slice(i*3,i*3+3).map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectGroup>)}</SelectContent></Select>}
function Submit(){const [busy,B]=useState(false);return <Button disabled={busy} onClick={()=>{B(true);setTimeout(()=>B(false),1400)}}>{busy?<><LoaderCircle className="animate-spin"/>处理中</>:<>提交任务</>}</Button>}
function Examples({name:n}:{name:string}){
 const [v,V]=useState([40]),[text,T]=useState(''),[on,O]=useState(false),[ids,S]=useState(['产品部'])
 const group=(label:string,body:React.ReactNode)=><section key={label}><strong>{label}</strong><div className="ce-example-row">{body}</div></section>
 const sides=['top','right','bottom','left'] as const
 const labels=['上方','右侧','下方','左侧']
 switch(n){
 case 'input':return <>{group('必填与校验',<><Input aria-label="项目名称" required value={text} onChange={e=>T(e.target.value)} placeholder="项目名称，至少两个字" aria-invalid={text.trim().length<2}/>{text.trim().length<2&&<small role="alert">请至少输入两个字</small>}</>)}{group('禁用与只读',<><Input disabled placeholder="暂无编辑权限"/><Input aria-label="只读项目名称" readOnly value="只读项目名称"/></>)}{group('密码与显隐',<PasswordInput aria-label="示例密码" placeholder="输入示例内容"/>)}{group('文件选择',<Input type="file" aria-label="选择文件"/>)}</>
 case 'textarea':return <>{group('字数限制与提交',<><Textarea placeholder="输入备注" maxLength={80} value={text} onChange={e=>{T(e.target.value);O(false)}} aria-invalid={!!text&&!text.trim()}/><small>{text.length} / 80</small><Button disabled={!text.trim()} onClick={()=>O(true)}>{on?'已记录':'提交'}</Button></>)}{group('禁用',<Textarea disabled placeholder="当前不可编辑"/>)}</>
 case 'button':return group('图标、圆角、加载与禁用',<><Button><Plus/>新建</Button><Button variant="outline" className="rounded-full">筛选</Button><Submit/><Button disabled>不可用</Button></>)
 case 'badge':return group('图标、加载与状态色',<><Badge><Check/>已验证</Badge><Badge variant="secondary"><LoaderCircle className="animate-spin"/>处理中</Badge><Badge className="bg-[var(--green-1)] text-[color:var(--green-8)]">已发布</Badge></>)
 case 'select':return ['分组','多选','禁用','校验失败'].map(m=>group(m,<Picker mode={m}/>))
 case 'native-select':return ['分组','禁用','校验失败'].map(m=>group(m,<Picker mode={m}/>))
 case 'checkbox':return <>{group('全选与部分选择',<><label><Checkbox checked={ids.length===3} indeterminate={ids.length>0&&ids.length<3} onCheckedChange={x=>S(x?options.slice(0,3):[])}/>全部</label>{options.slice(0,3).map(x=><label key={x}><Checkbox checked={ids.includes(x)} onCheckedChange={b=>S(b?[...ids,x]:ids.filter(a=>a!==x))}/>{x}</label>)}</>)}{group('必选校验',<label><Checkbox checked={on} aria-invalid={!on} onCheckedChange={O}/>{on?'已同意':'请勾选使用协议'}</label>)}</>
 case 'switch':return <>{group('选择卡片与说明',<label className="ce-choice"><Switch checked={on} onCheckedChange={O}/><span>自动保存<br/><small>{on?'已开启，离开时保留草稿':'关闭后需手动保存'}</small></span></label>)}{group('小号、禁用与异常',<><Switch size="sm" aria-label="小号开关"/><Switch disabled defaultChecked aria-label="不可更改"/><Switch aria-invalid aria-label="异常状态"/></>)}</>
 case 'radio-group':return group('卡片选择、禁用与校验',<RadioGroup>{['私有','团队可见','公开'].map((a,i)=><label className="ce-choice" key={a}><RadioGroupItem value={a} disabled={i===2} aria-invalid={i===1}/>{a}</label>)}</RadioGroup>)
 case 'slider':return <>{group('双滑块范围',<Slider defaultValue={[25,70]}/>)}{group('多节点',<Slider defaultValue={[10,40,80]}/>)}{group('垂直',<div style={{height:160}}><Slider orientation="vertical" defaultValue={[45]}/></div>)}{group('禁用',<Slider disabled defaultValue={[60]}/>)}{group(`受控数值 · ${v[0]}`,<Slider value={v} onValueChange={x=>V(Array.isArray(x)?x:[x])}/>)}</>
 case 'progress':return group(`处理进度 · ${v[0]}%`,<><Progress aria-label="进度" value={v[0]}/><Button variant="outline" onClick={()=>V([Math.max(0,v[0]-10)])}>减少</Button><Button variant="outline" onClick={()=>V([Math.min(100,v[0]+10)])}>增加</Button></>)
 case 'sheet':return group('四向侧栏',sides.map((s,i)=><Sheet key={s}><SheetTrigger render={<Button variant="outline"/>}>{labels[i]}</SheetTrigger><SheetContent side={s}><SheetHeader><SheetTitle>筛选条件</SheetTitle><SheetDescription>选择部门后关闭侧栏</SheetDescription></SheetHeader><Picker mode="分组"/></SheetContent></Sheet>))
 case 'tooltip':return group('四向提示与快捷键',sides.map((s,i)=><Tooltip key={s}><TooltipTrigger render={<Button variant="outline"/>}>{labels[i]}</TooltipTrigger><TooltipContent side={s}>保存草稿 · ⌘S</TooltipContent></Tooltip>))
 case 'accordion':return group('多项展开、禁用与卡片',<Accordion multiple defaultValue={['0','1']} className="rounded-lg border px-4">{['账户信息','安全设置','管理员设置'].map((x,i)=><AccordionItem key={x} value={String(i)} disabled={i===2}><AccordionTrigger>{x}</AccordionTrigger><AccordionContent>{i?'管理登录设备与验证方式。':'更新头像和显示名称。'}</AccordionContent></AccordionItem>)}</Accordion>)
 case 'tabs':return [
  ['线型','概览','分析','报告'],['纵向','账户','密码','通知'],['禁用','首页','无权限'],['图标','预览','代码'],['从右到左','概览','分析','报告'],
  ['纵向线型','个人信息','安全','偏好'],['卡片式','需求','设计','开发'],['带计数','待处理','进行中','已完成'],['横向滚动','概览','需求分析','设计评审','代码生成','自动测试','发布检查','监控告警','操作记录']
 ].map(([kind,...names])=>{
  const vertical=kind.startsWith('纵向'),rtl=kind==='从右到左'
  const list=<TabsList aria-label={kind} variant={kind.includes('线型')?'line':'default'}>{names.map((x,i)=><TabsTrigger key={x} value={x} disabled={x==='无权限'}>{kind==='图标'&&(i?<Code2/>:<AppWindow/>)}{x}{kind==='带计数'&&<Badge variant="secondary">{[3,5,12][i]}</Badge>}</TabsTrigger>)}</TabsList>
  return group(kind,<DirectionProvider direction={rtl?'rtl':'ltr'}><div className={kind==='卡片式'?'ce-tab-card':'w-full min-w-0'} dir={rtl?'rtl':'ltr'}><Tabs orientation={vertical?'vertical':'horizontal'} defaultValue={names[0]}>{kind==='横向滚动'?<div className="ce-tab-strip">{list}</div>:list}{names.map((x,i)=><TabsContent key={x} value={x} className="text-muted-foreground text-sm py-2">{kind==='带计数'?`${x}任务 ${[3,5,12][i]} 项`:(tabCopy[x]||`${x} · 暂无新记录`)}</TabsContent>)}</Tabs></div></DirectionProvider>)
 })
 case 'input-otp':return <>{group('四位验证码与校验',<><InputOTP aria-label="四位验证码" maxLength={4} pattern="[0-9]*" value={text} onChange={T} aria-invalid={text.length!==4}><InputOTPGroup>{[0,1,2,3].map(i=><InputOTPSlot index={i} key={i}/>)}</InputOTPGroup></InputOTP><small>{text.length===4?'输入完成':'请输入四位数字'}</small></>)}{group('禁用',<InputOTP aria-label="禁用验证码" disabled maxLength={4}><InputOTPGroup>{[0,1,2,3].map(i=><InputOTPSlot index={i} key={i}/>)}</InputOTPGroup></InputOTP>)}</>
 case 'toggle':return group('描边、尺寸、禁用',<><Toggle variant="outline" size="sm">小号</Toggle><Toggle size="lg">大号</Toggle><Toggle disabled>禁用</Toggle></>)
 case 'skeleton':return ['卡片','文本','表单','表格'].map((x,i)=>group(x,<div style={{width:'100%',display:'grid',gap:10}}>{!i&&<Skeleton className="w-full h-24"/>}{Array.from({length:i===3?4:2},(_,j)=><div key={j} style={{display:'flex',gap:12}}>{Array.from({length:i===3?3:1},(_,k)=><Skeleton key={k} style={{width:i===1&&j?'65%':'100%',height:i===2?32:14}}/>)}</div>)}</div>))
 default:return null
 }
}
export const extended='input textarea button badge select native-select checkbox switch radio-group slider progress sheet tooltip accordion tabs input-otp toggle skeleton'.split(' ')
export function MoreExamples({name}:{name:string}){return extended.includes(name)?<><h2>更多形态</h2><div className="ce-examples ce-more" data-more={name}><Examples key={name} name={name}/></div></>:null}
