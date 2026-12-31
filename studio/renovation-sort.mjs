// Only static local data; a sortable table marker alone does not identify a column.
export function sortable(n,variant){
 const marked='th[data-sortable=true],th[data-sort-type],th[aria-sort],th.sortable'
 if(variant!=='sortable'&&!n.querySelector(marked)&&!n.matches('.table-sortable,[data-sortable=true]'))return
 const stop=reason=>({kind:'unknown',slug:'table',variant:'sortable',mode:'review',reason})
 if(n.closest('[data-remote],[data-server-side],[data-pagination],[data-page-size],[data-sort-mode]:not([data-sort-mode=local])')||n.parentElement?.querySelector(':scope > .cecoder-pagination,:scope > [data-component=pagination],:scope > [data-ce-component=pagination]'))return stop('请确认排序作用于全量数据还是当前页')
 if((variant&&variant!=='sortable')||n.matches('.table-striped,.table-borderless,.cecoder-table-stripe,[data-stripe=true],[aria-disabled=true],[data-remote],[data-server-side],[data-sortable=false],[data-pagination],[data-page-size],[aria-rowcount]')||n.querySelector('table,tfoot,caption,[colspan],[rowspan],[hidden],[aria-hidden=true],thead button,thead input,thead a,thead [role],thead [tabindex],tbody th,tbody [aria-expanded]'))return stop('排序与复合结构、分页或禁用配置冲突')
 if([n,...n.querySelectorAll('*')].some(el=>el.getAttributeNames().some(a=>a.startsWith('on'))||el.matches('[data-sort-url],[data-sort-key],[data-sort-order],[data-sort-value],[data-sort-method],[data-sort-field],[data-sort-function],[data-sort-by],[data-sort-mode]:not([data-sort-mode=local])')||el.style.display==='none'||el.style.visibility==='hidden'))return stop('自定义排序或隐藏内容需要复核')
 const head=n.tHead,body=n.tBodies[0]
 if(head?.rows.length!==1||n.tBodies.length!==1||!body.rows.length)return stop('排序需要单行表头和一组完整数据')
 const headers=[...head.rows[0].cells],rows=[...body.rows]
 if(headers.some(h=>h.localName!=='th')||rows.some(r=>r.cells.length!==headers.length))return stop('排序表格列数不一致')
 const columns=[];let initial=null
 for(const [index,h] of headers.entries()){
  if(!h.matches(marked))continue
  const label=h.textContent.trim(),direction=h.getAttribute('aria-sort')||'none'
  if(!label||h.children.length||h.matches('[aria-disabled=true],[data-sortable=false],[data-component],[data-ce-component]')||!['none','ascending','descending'].includes(direction))return stop('排序列标题或方向不明确')
  if(direction!=='none'){
   if(initial)return stop('多列初始排序须确认优先级')
   initial={index,direction}
  }
  const cells=rows.map(r=>r.cells[index])
  if(cells.some(c=>c.children.length||!c.textContent.trim()))return stop('排序列包含控件、空值或复杂数据')
  const values=cells.map(c=>c.textContent.trim()),numeric=s=>/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s)&&Number.isFinite(+s)&&Math.abs(+s)<=Number.MAX_SAFE_INTEGER
  const type=h.dataset.sortType||(values.every(numeric)?'number':values.every(v=>!/[0-9]/.test(v))?'text':null)
  if(!['number','text'].includes(type)||type==='number'&&!values.every(numeric))return stop('排序类型不明确，需确认 number 或 text')
  const collator=new Intl.Collator('zh-CN'),cmp=type==='number'?(a,b)=>Number(values[a])-Number(values[b]):(a,b)=>collator.compare(values[a],values[b])
  const order=sign=>rows.map((_,i)=>i).sort((a,b)=>sign*cmp(a,b)||a-b)
  const column={index,label,type,ascending:order(1),descending:order(-1)}
  if(direction!=='none'&&column[direction].some((v,i)=>v!==i))return stop('初始排序标注与实际行顺序不一致')
  columns.push(column)
 }
 if(!columns.length)return stop('缺少可识别的排序列')
 return {kind:'table',slug:'table',variant:'sortable',mode:'draft',reason:'静态本地排序 · 整行稳定移动',detail:{columns,initial,rowCount:rows.length}}
}
