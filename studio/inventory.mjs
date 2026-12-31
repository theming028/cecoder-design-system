// 仅供已授权的隔离浏览器 page.evaluate(captureInventory, state) 使用。只读，不自动点击。
export function captureInventory(state){
 if(typeof state!=='string'||!state.trim())throw Error('需要业务状态名')
 const rows=[],gaps=[],seen=new Map()
 function visit(root,prefix){
  for(const e of root.querySelectorAll('*')){
   const tag=e.localName,attr=k=>e.getAttribute(k),role=attr('role')||'',type=attr('type')||'',popup=attr('aria-haspopup'),css=getComputedStyle(e),rect=e.getBoundingClientRect()
   const parent=e.parentElement, path=(seen.get(parent)||prefix)+'/'+tag+':'+(Array.prototype.indexOf.call((parent||root).children,e)+1)
   seen.set(e,path)
   if(e.shadowRoot)visit(e.shadowRoot,path+'::shadow')
   if(['iframe','canvas','object'].includes(tag))gaps.push({path,reason:'嵌入或绘制内容需独立核对'})
   if(['script','style','template','meta','head','link','title','noscript'].includes(tag)||type==='hidden')continue
   const hidden=!rect.width||!rect.height||css.visibility!=='visible'||e.closest('[hidden]')!==null
   const group=e.closest('[role=listbox],[role=menu],[role=tablist],[role=dialog],dialog,form,table,[role=grid],[role=tree]')
   let slug,reason,review=false
   const set=(s,r,q=false)=>{slug=s;reason=r;review=q}
   if(role==='tab'||role==='tablist')set('tabs',role)
   else if(role==='menu'||role.startsWith('menuitem'))set('dropdown',role,true)
   else if(role==='listbox'||role==='option'||tag==='option')set('select','选项或列表，核对所属字段',true)
   else if(tag==='select')set('select','原生选择',e.multiple)
   else if(role==='switch')set('switch',role)
   else if(role==='checkbox'||type==='checkbox')set('checkbox','勾选')
   else if(role==='radio'||type==='radio')set('radio','单选')
   else if(tag==='input'&&e.list)set('auto-complete','关联候选列表')
   else if(role==='combobox')set(tag==='input'&&!e.readOnly?'auto-complete':'select','组合框，核对编辑及回写',true)
   else if(popup==='menu'||popup==='true')set('dropdown','菜单触发，需验证命令',true)
   else if(popup==='listbox')set('select','选项触发，需验证回写',true)
   else if(popup==='dialog'||tag==='dialog'||role==='dialog')set('modal','核对弹窗、抽屉或锚定面板',true)
   else if(tag==='a'&&e.hasAttribute('href'))set('link','链接目的地')
   else if(tag==='button'||role==='button'||tag==='input'&&['button','submit','reset','image'].includes(type))set('button','需验证动作、图标与弹层',true)
   else if(tag==='input'||tag==='textarea'||role==='textbox'||e.matches('[contenteditable=true]'))set(({number:'input-number',file:'upload',range:'slider',date:'date-picker',time:'time-picker',color:'color-picker'})[type]||'input','字段类型 '+(type||tag),tag!=='input'||type==='password')
   else if(tag==='summary'||tag==='details')set('collapse','展开关系')
   else if(tag==='table'||role==='grid')set('table','表格结构',role==='grid')
   else if(tag==='form'||role==='form')set('form','字段容器')
   else if(/^h[1-6]$/.test(tag)||role==='heading')set('typography','标题层级 '+(attr('aria-level')||tag))
   else if(e.hasAttribute('onclick')||e.hasAttribute('tabindex')||e.hasAttribute('aria-expanded')||css.cursor==='pointer'&&parent&&getComputedStyle(parent).cursor!=='pointer')set(null,'自绘或焦点入口',true)
   else if(!hidden&&e.childElementCount===0&&e.textContent.trim()&&parseFloat(css.fontSize)>parseFloat(getComputedStyle(document.body).fontSize))set('typography','大字需区分标题、指标或正文',true)
   else continue
   rows.push({path,id:e.id||null,tag,role,slug,reason,review,hidden,group:group&&group!==e?seen.get(group):null,controls:attr('aria-controls'),expanded:attr('aria-expanded'),disabled:e.matches(':disabled,[aria-disabled=true]'),box:[rect.x,rect.y,rect.width,rect.height]})
  }
 }
 visit(document,'')
 return {state,rows,gaps,scope:'布局框候选，非可见性证明；委托、遮挡、关闭的 Shadow DOM 与未到达分支需外部查漏。路径仅本快照有效。'}
}
