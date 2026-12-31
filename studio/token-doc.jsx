import React,{useState} from 'react';
import {tokens} from './.generated.json';
import {Input} from './nova/input';
const families={cyan:'青',green:'绿',lime:'青柠',yellow:'黄',gold:'金',orange:'橙',red:'红',magenta:'洋红',pinkpurple:'粉紫',purple:'紫',gray:'中性灰'};
const groups={semantic:'功能色',text:'文字色',bg:'背景色',border:'边框',fill:'填充色',data:'数据色',component:'组件专用',font:'字体与字号',spacing:'间距',radius:'圆角',shadow:'阴影',motion:'动效',z:'层级'};
const themes={'ce-regular':'常规字重 400 · 正文、按钮、标签、导航与表格','ce-medium':'中粗字重 500 · 页面、区块及组件标题','ce-placeholder':'输入框、文本域和下拉的占位提示；不代替独立标签','ce-scroll-size':'悬浮滚动条滑块厚度','ce-tag-input-gap':'输入框内标签间距','ce-font-body':'默认正文字号','ce-control-border':'单选、复选未选描边','ce-description-gap':'控件与下方说明间距','ce-page-selected-border':'当前页描边','ce-menu-item-gap':'相邻菜单项垂直间距','ce-card-selected-border':'选中卡片外框','ce-empty-container':'空状态图标容器边长','ce-empty-icon-size':'空状态图标边长','ce-selected':'分页选中底色','ce-float-padding':'浮窗内容内间距','ce-primary-hover':'主按钮悬停','ce-primary-active':'主按钮按下','ce-button-secondary':'次要按钮底色','ce-button-danger-hover':'危险按钮悬停背景','ce-button-danger':'危险按钮底色','ce-button-danger-fg':'危险按钮文字',primary:'主操作、选中状态和进度指示','primary-foreground':'主操作上的文字和图标',ring:'键盘焦点环',accent:'品牌浅色强调','accent-foreground':'强调文字','ce-trigger-active':'按钮按下、下拉展开','ce-hover':'白底控件悬停与菜单项高亮','ce-field-padding':'输入、选择与日期控件左右内间距',secondary:'次要操作背景','secondary-foreground':'次要操作文字',destructive:'删除等危险操作',foreground:'正文',background:'内容区与输入框底色',card:'卡片表面',popover:'浮层表面',muted:'弱强调区域','muted-foreground':'辅助说明',border:'内容分隔与容器边界',input:'输入控件描边'};
const surfaces={
 'color-bg-1':'页面画布 · 承托内容面板，例如设计变量页底色',
 'color-bg-2':'内容容器 · 卡片、表格主体、表单和输入框',
 'color-bg-3':'轻量分区 · 表头、次级容器与嵌套内容',
 'color-bg-4':'交互反馈 · 所有白底控件悬停使用 #F7F7F7，按下使用 #F2F2F2',
 'color-bg-5':'强分区 · 分段切换器轨道、强调衬底',
 'color-bg-popup':'浮层表面 · 弹窗、下拉菜单、气泡卡片，与内容区用边界区分',
 'color-bg-white':'固定白色 · 仅用于不随深色模式反转的白色细节'
};
function current(k,t,read,dark){
 if(surfaces[k])return {usage:surfaces[k],light:read(k),dark:read(k)};
 if(k==='font-family'||k==='code-family')return {usage:k==='font-family'?'页面与组件统一字体':'变量名称和代码示例沿用页面字体',light:read('ce-font'),dark:read('ce-font')};
 if(t.group==='shadow'){const v=k==='shadow-none'?'none':read(k);return {usage:t.usage,light:v,dark:v}}
 const m=k.match(/^color-(primary|link)(?:-light)?(?:-(\d+|hover))?$/);
 if(m){const i=m[2]==='hover'?7:Number(m[2]||6),step=(dark?[0,950,900,800,700,600,500,400,300,200,100]:[0,50,100,200,300,500,600,700,800,900,950])[i];const v=read('blue-'+step);return {...t,light:v,dark:v,usage:`${m[1]==='link'?'链接':'主色'} · 品牌蓝 ${step} · 旧版兼容映射；品牌基色为蓝 600。当前主操作与链接读取 --primary，悬停与按下读取 --ce-primary-hover / --ce-primary-active。`}}
 return t
}
const entries=Object.entries(tokens).filter(([k,t])=>!(/^(blue|cecoderblue)-/.test(k))&&t.group!=='shadow').concat(['none','menu','dialog'].map((key,i)=>['shadow-'+key,{group:'shadow',usage:['普通按钮、输入框和卡片不使用投影','下拉菜单、子菜单、选择器与浮出面板','弹窗、确认框和抽屉使用较深投影，无外框'][i]}])).sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}));
function ink(hex){const l=hex.match(/\w\w/g).map(x=>parseInt(x,16)/255).reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);return l>.179?'#000':'#fff'}
function value(t,dark){const v=dark?t.dark:t.light;return v||'未声明'}
function resolve(v,dark){return String(v).replace(/rgb\(var\(--([\w-]+)\)\)/g,(m,k)=>tokens[k]?value(tokens[k],dark):m)}
export default function TokenDoc({dark,setDark}){
 const [q,Q]=useState(''),[msg,M]=useState(''),[active,A]=useState('base');
 const match=(...a)=>a.join(' ').toLowerCase().includes(q.trim().toLowerCase().replace(/^--/,''));
 const copy=async v=>{try{await navigator.clipboard.writeText(v);M('已复制 '+v)}catch{M('请手动复制：'+v)}};
 const css=getComputedStyle(document.documentElement),read=k=>css.getPropertyValue('--'+k).trim().replace(/^#([0-9a-f]{3})$/i,(_,s)=>'#'+[...s].map(c=>c+c).join('')).replace(/^#[0-9a-f]{6}$/i,s=>s.toUpperCase());
 const palette=[['品牌蓝',[50,100,200,300,400,500,600,700,800,900,950].map(i=>['blue-'+i,read('blue-'+i),i])],...Object.entries(families).map(([k,name])=>[name,entries.filter(([id,t])=>t.group==='family'&&id.startsWith(k+'-')).map(([id,t])=>[id,value(t,dark),id.split('-').pop(),t])])].map(([name,a])=>[name,a.filter(([k,v,i,t])=>match(name,k,v,t?.usage,'基础色'))]).filter(([,a])=>a.length);
 const sections=[['theme','当前主题',Object.entries(themes).map(([k,usage])=>[k,{usage},read(k)])],...Object.entries(groups).map(([key,name])=>[key,name,entries.filter(([,t])=>t.group===key).map(([k,t])=>{const v=current(k,t,read,dark);return [k,v,value(v,dark)]})])].map(([id,title,rows])=>[id,title,rows.filter(([k,t,v])=>match(title,k,t.usage,t.when,v,t.aliases))]).filter(([,rows])=>rows.length);
 const nav=[...(palette.length?[['base','基础色']]:[]),...sections];
 return <div className="token-doc"><article><h1>设计变量</h1><p className="dim">先按用途选择主题变量，再查对应色阶。品牌蓝以 <b>#3770F7</b> 为基准，点击色块复制色值，点击变量名复制标识。</p>
 <div className="token-tools"><Input aria-label="查找变量" placeholder="搜索变量、色值或使用场景" value={q} onChange={e=>{Q(e.target.value);M('')}}/><div>{['浅色','深色'].map((x,i)=><button key={x} aria-pressed={dark===!!i} onClick={()=>{setDark(!!i);M('')}}>{x}</button>)}</div><span role="status">{msg}</span></div>
 {!nav.length&&<p>没有匹配的变量。<button onClick={()=>Q('')}>清空搜索</button></p>}
 {!!palette.length&&<section id="td-base"><h2>基础色</h2><p className="dim">品牌蓝以 600 为基准，按 OKLab 色彩空间向白、黑两端插值，明暗主题共用一套色阶。其余 11 组基础色随主题切换。色块文字自动选择对比度更高的黑色或白色。</p>
 {palette.map(([name,a])=><div className="tone-line" key={name}><b>{name}</b><div>{a.map(([k,v,i,t])=><button className="tone" key={k} style={{background:v,color:/^#[\da-f]{6}$/i.test(v)?ink(v):undefined}} title={'--'+k+' · '+(t?.when||'品牌蓝')} onClick={()=>copy(v)}><strong>{i}</strong><span>{v}</span></button>)}</div></div>)}
 <p className="dim">品牌蓝 50–200 用于轻量背景和边界，300–500 用于辅助描边及焦点，600 保留为品牌基色，浅色主操作与链接使用 600 / 800 / 900，深色主操作使用 #5497FF / 400 / 300 配 950 文字。700–950 也用于高强调文字与深色衬底。</p></section>}
 {sections.map(([id,title,rows])=><section key={id} id={'td-'+id}><h2>{title} <small>{rows.length}</small></h2>{id==='theme'?<p className="dim">直接读取当前页面的主题变量。背景色、字体、投影和品牌蓝遵循当前规范，其他源变量供迁移核对。</p>:null}{id==='bg'&&<p className="dim">画布承托白色内容区，嵌套与交互层逐步加深。浅色下，容器和弹窗共用白底；固定白色不随模式切换。</p>}<div className="token-scroll"><table><thead><tr><th>变量</th><th>默认值 · {dark?'深色':'浅色'}</th><th>用法</th></tr></thead><tbody>{rows.map(([k,t,v])=>{const c=resolve(v,dark);return <tr key={k}><td><button onClick={()=>copy('--'+k)}>--{k}</button></td><td>{CSS.supports('color',c)&&!c.includes('var(')&&<i style={{background:c}}/>}<code>{v}</code></td><td>{t.when?<details><summary>{t.usage}</summary>{t.when}{t.never&&<p>避免：{t.never}</p>}</details>:t.usage}</td></tr>})}</tbody></table></div></section>)}
 </article><aside><b>本页目录</b>{nav.map(([id,title])=><button key={id} aria-current={id===active?'location':undefined} onClick={()=>{A(id);document.getElementById('td-'+id).scrollIntoView()}}>{title}</button>)}</aside></div>
}
