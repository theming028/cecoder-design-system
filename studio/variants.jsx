import React,{useState} from 'react';
import {Button,Input,Textarea,Select,SelectContent,SelectGroup,SelectItem,SelectLabel,SelectTrigger,SelectValue} from './controls';
import {Combobox,ComboboxContent,ComboboxInput,ComboboxList,ComboboxEmpty,ComboboxItem} from './nova/combobox';
import {PasswordInput} from './nova/input';
import {InputGroup,InputGroupInput,InputGroupAddon,InputGroupButton} from './nova/input-group';
import {X,Search} from 'lucide-react';
const departments=['设计部','研发部','产品部','测试部'];
export function Variant({slug,variant:v}){
 const [text,set]=useState('设计部');
 if(slug==='button')return <Button data-migration={v} variant={({primary:'default',text:'ghost',dashed:'outline'})[v]||v} className={v==='dashed'?'border-dashed':''}>{({primary:'主要按钮',secondary:'次要按钮',outline:'描边按钮',dashed:'虚线按钮',text:'文字按钮'})[v]}</Button>;
 if(slug==='input')return <div className="max-w-xs" data-migration={v}>{v==='textarea'?<Textarea placeholder="补充说明"/>:['clearable','affix'].includes(v)?<InputGroup><InputGroupInput aria-label={v==='affix'?'部门搜索':'部门名称'} value={text} onChange={e=>set(e.target.value)}/>{v==='affix'?<InputGroupAddon><Search/></InputGroupAddon>:text&&<InputGroupAddon align="inline-end"><InputGroupButton aria-label="清空" size="icon-xs" onClick={()=>set('')}><X/></InputGroupButton></InputGroupAddon>}</InputGroup>:(v==='password'?<PasswordInput placeholder="请输入密码"/>:<Input type="text" placeholder="请输入名称"/>)}</div>;
 if(slug!=='select')return null;
 if(v==='remote')return null;
 if(['search','clearable'].includes(v))return <div className="max-w-xs" data-migration={v}><Combobox items={departments} defaultValue={v==='clearable'?departments[0]:null}><ComboboxInput placeholder="搜索部门" showClear={v==='clearable'}/><ComboboxContent><ComboboxEmpty>无匹配项</ComboboxEmpty><ComboboxList>{item=><ComboboxItem key={item} value={item}>{item}</ComboboxItem>}</ComboboxList></ComboboxContent></Combobox></div>;
 const options=departments.map(x=><SelectItem key={x} value={x}>{x}</SelectItem>);
 return <Select multiple={v==='multiple'}><SelectTrigger aria-label={v==='multiple'?'多选部门':v==='group'?'按分组选择部门':'选择部门'} data-migration={v}><SelectValue placeholder="选择部门">{x=>Array.isArray(x)?x.length?`${x.length}项 · ${x.join('、')}`:'选择部门':x||'选择部门'}</SelectValue></SelectTrigger><SelectContent>{v==='group'?<><SelectGroup><SelectLabel>产品与设计</SelectLabel>{options[0]}{options[2]}</SelectGroup><SelectGroup><SelectLabel>工程与质量</SelectLabel>{options[1]}{options[3]}</SelectGroup></>:options}</SelectContent></Select>
}
