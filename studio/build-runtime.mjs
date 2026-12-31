import fs from 'node:fs';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {fontRule} from './workspace-policy.mjs';
const dir=fileURLToPath(new URL('.',import.meta.url)),out=(f,s)=>fs.writeFileSync(new URL(f,import.meta.url),s);
const groups=`page-header list-toolbar records work-panels page-state adaptive-list accordion alert alert-dialog aspect-ratio avatar badge breadcrumb button button-group calendar card carousel checkbox collapsible combobox command context-menu dialog drawer dropdown-menu empty field hover-card input input-group input-otp item kbd label menubar native-select navigation-menu pagination popover progress radio-group scroll-area select separator sheet skeleton slider spinner switch table tabs tag textarea toggle toggle-group tooltip`.split(' ').filter(x=>x!=='native-select');
const exportsByModule={},names=new Set();
for(const mod of groups){
 const result=await build({absWorkingDir:dir,entryPoints:[`nova/${mod}.tsx`],metafile:true,format:'esm',write:false,jsx:'automatic',logLevel:'silent'});
 const list=Object.values(result.metafile.outputs)[0].exports.filter(k=>/^[A-Z]/.test(k));
 for(const key of list){if(names.has(key))throw Error('重复导出 '+key);names.add(key)}
 if(list.length)exportsByModule[mod]=list;
}
const probe=JSON.stringify(exportsByModule);const prior=new URL('nova-api.json',import.meta.url);
if(fs.existsSync(prior))for(const name of Object.values(JSON.parse(fs.readFileSync(prior)).modules).flat())if(!names.has(name))throw Error('破坏 v1 API: '+name);
const code=`import React from 'react';import {createRoot} from 'react-dom/client';${Object.entries(exportsByModule).map(([mod,list])=>`import {${list.join(',')}} from './nova/${mod}';`).join('\n')}
const ui=Object.freeze({${[...names].join(',')}});const roots=new WeakMap();function mount(App,node=document.getElementById('root')){if(!node)throw Error('需要挂载节点');if(!roots.has(node))roots.set(node,createRoot(node));const root=roots.get(node);root.render(React.createElement(App));return ()=>{root.unmount();roots.delete(node)}}
window.CECoder=Object.freeze({version:1,React,h:React.createElement,ui,mount});`;
const built=await build({absWorkingDir:dir,stdin:{contents:code,resolveDir:dir,loader:'jsx'},bundle:true,write:false,jsx:'automatic',minify:true,define:{'process.env.NODE_ENV':'"production"'},logOverride:{'import-is-undefined':'error'}});
out('nova-runtime.js',built.outputFiles[0].text);out('nova-runtime.css',fs.readFileSync(new URL('.generated.css',import.meta.url),'utf8')+'\n'+fontRule+'\n');out('nova-api.json',JSON.stringify({version:1,modules:exportsByModule},null,2)+'\n');console.log('Nova v1',Object.keys(exportsByModule).length,'modules',names.size,'exports');
