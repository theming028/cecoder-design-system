import fs from "node:fs";
import {PNG} from 'pngjs';
import {family,inspectUI} from './workspace-policy.mjs';
import {validatePlan,releaseIssues,pixels} from './mastergo-plan.mjs';
async function reviewDesign(p,m,file,errors){
  const mismatches=await p.evaluate(({modules,source,theme,state,frameId})=>{
    const issues=[],root=document.documentElement;
    if(root.dataset.frame!==frameId||root.dataset.theme!==theme||root.dataset.state!==state)issues.push('frame, theme or state mismatch');
    const nodes=[...document.querySelectorAll('[data-module]')];
    if(nodes.length!==modules.length)issues.push('module count mismatch');
    for(const a of modules){
      const found=nodes.filter(n=>n.dataset.module===a.id),r=found[0]?.getBoundingClientRect();
      if(found.length!==1||['x','y','width','height'].some(k=>Math.abs(r[k]-a[k])>0.5))issues.push('module geometry mismatch '+a.id);
    }
    for(const n of document.querySelectorAll('[data-origin]')){
      const row=source.find(x=>x.id===n.dataset.origin);
      if(!row||n.closest('[data-module]')?.dataset.module!==row.moduleId||n.dataset.ceState!==row.state||!n.checkVisibility({opacityProperty:true,visibilityProperty:true})||!n.getBoundingClientRect().width||!n.getBoundingClientRect().height)issues.push('instance visibility, module or state mismatch '+n.dataset.origin);
    }
    return issues;
  },m);
  errors.push(...mismatches);
  const ref=m.referencePng;
  if(typeof ref!=='string'||!ref.trim()){errors.push('missing referencePng');return null}
  const actual=PNG.sync.read(await p.screenshot({animations:'disabled',scale:'device'}));
  let baseline;
  try{
    const bytes=fs.readFileSync(path.resolve(path.dirname(file),ref));
    if(bytes.readUInt32BE(16)!==m.width*m.dpr||bytes.readUInt32BE(20)!==m.height*m.dpr)throw Error();
    baseline=PNG.sync.read(bytes);
    if(actual.width!==baseline.width||actual.height!==baseline.height)throw Error();
  }catch{errors.push('missing, invalid or wrong-size reference PNG');return null}
  const full=pixels(baseline,actual,{x:0,y:0,width:m.width,height:m.height},m.dpr);
  const modules=m.modules.map(a=>({id:a.id,...pixels(baseline,actual,a,m.dpr)}));
  if(full.changed)errors.push('pixel differences require review: '+full.changed);
  return {full,modules};
}
import {mappingProof} from './mapping-proof.mjs';
const supported = new Set(JSON.parse(fs.readFileSync(new URL('renovation-registry.json',import.meta.url))).entries.filter(x=>x.mode==='draft').map(x=>x.slug+'/'+x.variant));
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const allowed = new Set(
  JSON.parse(fs.readFileSync(new URL("catalog.json", import.meta.url))).map(
    (r) => r.slug,
  ),
);
const variants = new Set(JSON.parse(fs.readFileSync(new URL('catalog.json', import.meta.url))).flatMap(c=>c.variants.map(v=>c.slug+'/'+v)));
function check(src, out, version) {
  let issues = [];
  if (!src.length) issues.push("empty inventory");
  if(version != null && version!==1) issues.push('unknown registry version');
  for (let { id, slug, variant, mode } of src) {
    if (mode==='review') issues.push('pending review '+id);
    if ((version===1 || variant!=null) && (!variants.has(slug+'/'+variant) || out.find(x=>x.id===id)?.variant!==variant)) issues.push('variant mismatch '+id);
    if (
      !id ||
      !allowed.has(slug) ||
      src.filter((s) => s.id === id).length !== 1
    )
      issues.push("invalid source " + id);
    let found = out.filter((x) => x.id === id);
    if (found.length !== 1 || found[0].slug !== slug)
      issues.push("missing, duplicate or mismatch " + id);
  }
  for (let x of out)
    if (!src.some((s) => s.id === x.id)) issues.push("extra " + x.id);
  return issues;
}
if (process.argv[2] === "--selftest") {
  let x = ["button", "select", "input"].map((slug, id) => ({
    slug,
    id: String(id),
  }));
  for (let o of [
    [],
    x.slice(1),
    [...x, x[0]],
    x.map((t) => ({ ...t, slug: "button" })),
  ])
    assert(check(x, o).length);
  assert(check([], []).length);
  assert(!check(x, x).length);
  const button = [{id:'btn',slug:'button',variant:'text'}];
  assert(!check(button,button,1).length);
  assert(check(button,[{...button[0],variant:'primary'}],1).length);
  assert(check(x,x,1).length);
  assert(check([{...button[0],mode:'review'}],button,1).length);
  console.log('10 audit cases passed');
} else {
  const [, , file, html, fidelityFile, viewId] = process.argv;
  if (!file || !html || !fidelityFile || (fidelityFile!=='--legacy'&&!viewId)){
    console.log(JSON.stringify({metadataChecksPassed:false,errors:['用法：node studio/audit.mjs 清单.json result.html 对账.json 视口状态ID；旧版回放显式传 --legacy']}));
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(file));
  const design=manifest.mode==='mastergo',legacy=fidelityFile==='--legacy';
  const {verifyFidelity,captureFidelityView}=await import('./fidelity.mjs');
  let evidence,lockedView;
  if(!legacy){
    evidence=JSON.parse(fs.readFileSync(fidelityFile));
    const gate=verifyFidelity(evidence,true);
    if(!gate.errors.length){
      if(evidence.route!==(design?'mastergo-to-html':'html-renovation'))gate.errors.push('保真对账路线不匹配');
      if(!Array.isArray(manifest.source)||JSON.stringify(manifest.source.map(x=>x?.id).sort())!==JSON.stringify(evidence.source.components.map(x=>x.id).sort()))gate.errors.push('审计清单与保真组件实例不一致');
      lockedView=evidence.source.views.find(v=>v.id===viewId);
      if(!lockedView||(design&&['width','height','dpr'].some(k=>lockedView[k]!==manifest[k])))gate.errors.push('待核验视口不存在或与画板规格不匹配');
      for(const key of ['outside','interaction','review']){
        const proof=path.resolve(path.dirname(fidelityFile),evidence.evidence[key].ref.split('#')[0]);
        if(!fs.statSync(proof,{throwIfNoEntry:false})?.isFile()||!fs.statSync(proof).size)gate.errors.push('缺少保真证据文件 '+key);
      }
    }
    if(gate.errors.length){console.log(JSON.stringify({metadataChecksPassed:false,errors:gate.errors}));process.exit(1)}
  }
  if(design){
    const issues=validatePlan(manifest,JSON.parse(fs.readFileSync(new URL('catalog.json',import.meta.url))));
    if(issues.length){console.log(JSON.stringify({metadataChecksPassed:false,errors:issues}));process.exit(1)}
  }
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const view=lockedView||(design?manifest:{width:1440,height:960,dpr:1});
    const p = await b.newPage({viewport:{width:view.width,height:view.height},deviceScaleFactor:view.dpr});
    await p.route(/^https?:/, (r) => r.abort());
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(pathToFileURL(html).href);
    await p.evaluate(() => document.fonts.ready);
    if(!legacy){
      await p.evaluate(({scrollX:x,scrollY:y})=>window.scrollTo({left:x,top:y,behavior:'instant'}),lockedView);
      const live=await p.evaluate(captureFidelityView,{id:viewId,styleKeys:Object.fromEntries(lockedView.anchors.map(a=>[a.id,Object.keys(a.style)]))});
      errors.push(...verifyFidelity({...evidence,source:{...evidence.source,views:[lockedView]},target:{...evidence.target,views:[live]}}).errors);
      const slots=await p.evaluate(()=>typeof window.readCECoderSlots==='function'?window.readCECoderSlots():null);
      if(evidence.target.adapter==='slots'||slots){
        const slotsById=slots||{};
        for(const r of evidence.target.components)if(!Object.hasOwn(slotsById,r.id)||!r.exports.includes(slotsById[r.id]))errors.push('缺少插槽组件真实挂载 '+r.id);
        for(const id of Object.keys(slotsById))if(!evidence.target.components.some(r=>r.id===id))errors.push('多出插槽组件 '+id);
      }
    }
    const out = await p
      .locator("[data-origin]")
      .evaluateAll((ns) =>
        ns.map((n) => ({ id: n.dataset.origin, slug: n.dataset.ceComponent, variant: n.dataset.ceVariant })),
      );
    errors.push(...check(manifest.source, out, manifest.registryVersion));
    if(manifest.mode==='renovation'){
      if(manifest.registryVersion!==1||manifest.mappingVersion!==1)errors.push('missing P4-B inventory; remap source');
      for(const r of manifest.source)if(r.mode!=='draft'||!supported.has(r.slug+'/'+r.variant))errors.push('unverified mapping '+r.id);
      if(manifest.dormantControls!==0)errors.push('unreviewed hidden controls');
      const proof=await p.evaluate(mappingProof,{rows:manifest.source,formal:true});
      errors.push(...proof.issues);
      if(proof.items.some(x=>!x.verified))errors.push('incomplete implementation proof');
      if(await p.locator('[data-unmapped],.ce-supplement').count())errors.push('unmapped or preview-only launchers');
    }
    if (
      !["renovation", "mastergo"].includes(manifest.mode) ||
      !Array.isArray(manifest.unresolved) ||
      manifest.unresolved.length
    )
      errors.push("invalid mode or unresolved inventory");
    const ui=await p.evaluate(inspectUI,family);
    errors.push(...ui.errors);
    let comparison;
    if(design){
      errors.push(...releaseIssues(manifest));
      comparison=await reviewDesign(p,manifest,file,errors);
    }
    for (let key of ["business", "interaction", "visual", "accessibility"]) {
      let e = manifest.evidence?.[key],
        f = path.resolve(path.dirname(file), e?.file || ".");
      if (
        e?.status !== "pass" ||
        !fs.existsSync(f) ||
        !fs.statSync(f).isFile() ||
        !fs.statSync(f).size
      )
        errors.push("missing evidence " + key);
    }
    console.log(
      JSON.stringify({
        metadataChecksPassed: !errors.length,
        scope:legacy?'historical-regression-only':'selected-view-live-check-and-evidence-references',
        view:legacy?undefined:viewId,
        errors,
        instances: out.length,
        comparison,ui,
      }),
    );
    if (errors.length) process.exitCode = 1;
  } finally {
    await b.close();
  }
}
