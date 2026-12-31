import * as React from 'react'
import { ArrowLeft, Ellipsis, LoaderCircle } from 'lucide-react'
import { Button } from './button'
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbPage, BreadcrumbSeparator } from './breadcrumb'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './dropdown-menu'

type Action = { id:string; label:string; onClick:()=>void; disabled?:boolean; busy?:boolean; icon?:React.ReactNode }
type Props = Omit<React.ComponentPropsWithoutRef<'header'>,'title'|'onClick'|'children'> & {
 title:string; description?:React.ReactNode; status?:React.ReactNode; level?:1|2|3;
 onBack?:()=>void; backLabel?:string; breadcrumbs?:{label:string;onClick?:()=>void}[];
 primary?:Action; actions?:Action[]; footer?:React.ReactNode; shellBreadcrumb?:boolean;
}
function action(a:Action,primary=false){return <Button type="button" key={a.id} variant={primary?'default':'outline'} disabled={!!(a.busy||a.disabled)} aria-busy={a.busy||undefined} onClick={a.onClick}>{a.busy?<LoaderCircle aria-hidden className="ce-ph-spin"/>:a.icon}<span>{a.label}</span></Button>}
export function PageHeader({title,description,status,level=1,onBack,backLabel='返回',breadcrumbs=[],primary,actions=[],footer,shellBreadcrumb=false,className='',...props}:Props){
 const Heading=level===3?'h3':level===2?'h2':'h1';
 const id=React.useId();
 if(!title?.trim())throw Error('PageHeader 需要非空标题');
 const all=primary?[primary,...actions]:actions;
 if(new Set(all.map(a=>a.id)).size!==all.length||all.some(a=>!a.id?.trim()||!a.label?.trim()||typeof a.onClick!=='function'))throw Error('PageHeader 操作须提供唯一 id、label 和 onClick');
 const visible=actions.slice(0,primary?1:2),more=actions.slice(visible.length);
 return <header {...props} className={'ce-ph '+className} aria-labelledby={id} data-slot="page-header">
 {!shellBreadcrumb&&breadcrumbs.length>0&&<Breadcrumb aria-label="页面路径"><BreadcrumbList>{breadcrumbs.map(({label,onClick},i)=><React.Fragment key={i}>{i>0&&<BreadcrumbSeparator/>}<BreadcrumbItem>{i===breadcrumbs.length-1?<BreadcrumbPage>{label}</BreadcrumbPage>:onClick?<button type="button" onClick={onClick}>{label}</button>:<span>{label}</span>}</BreadcrumbItem></React.Fragment>)}</BreadcrumbList></Breadcrumb>}
 <div className="ce-ph-row"><div className="ce-ph-left">{onBack&&<Button type="button" className="ce-ph-back" variant="ghost" aria-label={backLabel} onClick={onBack}><ArrowLeft aria-hidden/></Button>}
 <div className="ce-ph-copy"><div className="ce-ph-line"><Heading id={id}>{title}</Heading>{status!=null&&<div className="ce-ph-status">{status}</div>}</div>{description!=null&&<div className="ce-ph-desc">{description}</div>}</div></div>
 {!!all.length&&<div className="ce-ph-actions" role="group" aria-label="页面操作">{more.length>0&&<DropdownMenu><DropdownMenuTrigger render={<Button type="button" variant="outline" className="ce-ph-more"/>} aria-label="更多操作" showArrow={false}><Ellipsis aria-hidden/></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4}>{more.map(a=><DropdownMenuItem key={a.id} disabled={!!(a.busy||a.disabled)} onClick={a.onClick}>{a.icon}{a.label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}{visible.map(a=>action(a))}{primary&&action(primary,true)}</div>}</div>
 {footer!=null&&<div className="ce-ph-footer">{footer}</div>}
 </header>
}
