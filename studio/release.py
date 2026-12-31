"""Studio: preview in memory by default; write only on explicit request."""
import argparse, hashlib, io, json, os, re, subprocess, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
S = ROOT / 'studio'
COMMON = '''WORKFLOW.md index.html space.html route.mjs context.mjs recognition.mjs component-aliases.json decisions.mjs inventory.mjs catalog.json base.css brand.css
nova-api.json nova-runtime.css nova-runtime.js page.mjs pattern.mjs patterns.mjs design-decision.mjs fidelity.mjs
renovation-registry.json mapping-proof.mjs page-layout.mjs page-layout.css mastergo-plan.mjs audit.mjs
mount.mjs workspace-policy.mjs asset-workspace.json approval-workspace.json approval.js prototype.html upgraded.html upgrade-example.md
prd.mjs prd-view.js prd-plan.mjs prd-example.json state-demo.js state-workspace.json
review-draft.js draft-workspace.json LICENSE-Geist.txt LICENSE-shadcn.txt THIRD-PARTY-NOTICES.txt utils.ts'''
DEV = '''release.py package.json package-lock.json verify-report.mjs build.mjs build-runtime.mjs
check-p3h.mjs preview-layout.json variant-matrix.json controls.ts MoreExamples.tsx aspect.webp
geist.woff2 evilrabbit.png maxleiter.png shadcn.png overlay-scroll.js renovation-business.mjs
renovation-composite.mjs renovation-layout.mjs renovation-rules.mjs renovation-sort.mjs
app.jsx upgrade.jsx Coverage.jsx demo.jsx gallery.jsx mastergo-review.jsx page-header-demo.jsx pattern-picker.jsx
pixel-review.jsx records-demo.jsx renovation-actions.jsx renovation-content.jsx renovation-fields.jsx
renovation-navigation.jsx renovation-quality.jsx renovation-view.jsx start.jsx token-doc.jsx transform.jsx variants.jsx
cecoder-states.css pattern-picker.css renovation-actions.css renovation-fields.css renovation-quality.css shadcn.css theme.css token-doc.css'''

def require(ok, msg):
    if not ok: raise ValueError(msg)

def read(name):
    p = ROOT / name
    require(p.is_file() and p.resolve() == p and '..' not in Path(name).parts and not Path(name).is_absolute(), name)
    return p.read_bytes()

def assemble(profile):
    pkg = json.loads(read('studio/package.json'))
    v = pkg['version']
    lock = json.loads(read('studio/package-lock.json'))
    require(re.fullmatch(r'\d+\.\d+\.\d+(?:-beta\.\d+)?', v) and v == lock['version'] == lock['packages']['']['version'], '版本号不一致')
    names = {'SKILL.md','router.json','00-从这里开始.html'}
    names.update('studio/'+n for n in COMMON.split())
    groups = {'nova':{'.jsx','.tsx','.css'},'assets':{'.jpg','.png','.ttf','.webp'}}
    if profile == 'dev':
        names.update('studio/'+n for n in DEV.split())
        groups.update(ui={'.tsx','.ts'},examples={'.tsx'})
        names.update(['studio/contracts/design-tokens.json','studio/fixtures/test-workbench-prd/colors_and_type.css','studio/fixtures/test-workbench-prd/components.css'])
        for item in json.loads(read('studio/catalog.json')):
            for folder in ['components','semantics']: names.add('studio/contracts/'+folder+'/'+item['slug']+'.json')
        for cmd in pkg['scripts']['test'].split('&&'):
            m = re.fullmatch(r'node ([\w-]+\.mjs)',cmd.strip())
            require(m,cmd);names.add('studio/'+m[1])
    for group,ext in groups.items():
        files=[p for p in (S/group).iterdir() if p.suffix in ext and not p.name.startswith('.')]
        require(files,group)
        names.update(p.relative_to(ROOT).as_posix() for p in files)
    router=json.loads(read('router.json'))
    for entry in [router['studioGuide'],router['entryDoc'],*router['componentAssets'],*(n for rule in router['studioRules'] for n in rule['read'])]:
        require(entry in names or (entry.endswith('/') and any(n.startswith(entry) for n in names)), '缺失路由资源 '+entry)
    data={n:read(n) for n in sorted(names)}
    for name,content in data.items():
        if name.endswith('.mjs'):
            for dep in re.findall(r'''(?:from\s*|import\s*\()['"]\./([\w.-]+\.mjs)['"]''',content.decode()):
                require('studio/'+dep in data,name+' 缺失 '+dep)
    meta={'profile':profile,'scope':'Studio 离线使用，不含构建和审计依赖' if profile=='use' else 'Studio 开发与标准回归，需 npm ci 和 Chrome，不含内部原型', 'version':v,'api':json.loads(data['studio/nova-api.json'])['version'],'sha256':{k:hashlib.sha256(b).hexdigest() for k,b in data.items()}}
    data['release.json']=json.dumps(meta,ensure_ascii=False,indent=2).encode()
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w') as z:
        for name,b in data.items(): z.writestr(zipfile.ZipInfo(name),b,compress_type=zipfile.ZIP_DEFLATED)
    return f'CECoder-Studio-{v}-{profile}.zip',buf.getvalue(),data

def check(blob,data):
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        require(z.namelist()==list(data) and all(z.read(n)==b for n,b in data.items()),'包内容与源码不一致')

def smoke(blob):
    with tempfile.TemporaryDirectory(prefix='ce-kit-') as d:
        with zipfile.ZipFile(io.BytesIO(blob)) as z:z.extractall(d)
        def node(*args):return subprocess.check_output(['node',*args],cwd=d,encoding='utf8')
        require('PageState' in node('studio/page.mjs','--list','PageState'),'PageState')
        node('studio/route.mjs','new-page','brief','mount')
        for case in ['new-page prd DataList','process-shell','review state PageState','mastergo-to-html Button','html-renovation mapping table']:
            result=node('studio/context.mjs',*case.split())
            require(json.loads(result.splitlines()[0])['route']==case.split()[0] and '## ' in result,case)
        catalog=json.loads((Path(d)/'studio/catalog.json').read_bytes())
        for route in ['html-renovation','mastergo-to-html','prototype-upgrade']:
            ctx=node('studio/context.mjs',route,*[c['slug'] for c in catalog])
            header=json.loads(ctx.splitlines()[0]);contract=header['designContract']
            require('## 设计基础与组件决策' in ctx and len(header['items'])==len(catalog),route)
            css=''.join((Path(d)/'studio'/n).read_text(encoding='utf8') for n in ['base.css','brand.css'])
            foundation=contract['foundations']
            for token in [foundation['font'],*foundation['surface'].values(),*[row[2] for row in foundation['type'].values()]]:
                require(token+':' in css,'缺 Token '+token)
            for c,item in zip(catalog,header['items']):
                decision=item['decision']
                require(item['component']['slug']==c['slug'] and all(decision[k] for k in ['when','exclude','verify','states','variants']) and all((Path(d)/p).is_file() for p in item['source']),c['slug'])
        node('--input-type=module','-e',"import {captureInventory} from './studio/inventory.mjs'; if(typeof captureInventory!=='function')process.exit(1)")
        (Path(d)/'layout.html').write_text('<!doctype html><html><head><!-- ce:head --></head><body><main><div data-ce-slot="save" data-origin="save" data-ce-component="button" data-ce-variant="primary"></div></main><!-- ce:mount --></body></html>',encoding='utf8')
        (Path(d)/'slots.js').write_text("// components: Button\nconst slots={save:['Button',{type:'button'},'Save']};",encoding='utf8')
        node('studio/page.mjs','--slots','layout.html','slots.js','out.html')
        require(b'readCECoderSlots' in (Path(d)/'out.html').read_bytes(),'slots')
        node('studio/pattern.mjs','list','692')
        node('studio/prd.mjs','studio/prd-example.json','approval.html')
        node('studio/page.mjs','studio/state-demo.js','state.html','studio/state-workspace.json')
        for f in ['approval.html','state.html']:
            require(b'process-slot' in (Path(d)/f).read_bytes(),f)
        require((Path(d)/'approval.html.mapping.json').is_file(),'mapping')

def verify_evidence(folder, expected):
    report=json.loads((folder/'report.json').read_bytes())
    steps=report['steps']
    require(report['status']=='passed' and report.get('release')!='blocked','报告未通过或已阻断')
    require([s['file'] for s in steps]==expected and len(set(expected))>=15,'构建或测试组缺失')
    for step in steps:
        require(step['status']=='passed' and step['exit']==0 and (folder/(step['file']+'.log')).stat().st_size>0,step['file'])
    rows=json.loads((folder/'state-matrix.json').read_bytes())
    phases='ready loading empty no-results error denied partial success submitting submit-error readonly'.split()
    keys={(phase,w,t) for phase in phases for w in [320,390,612,692,1024] for t in ['dark','light']}
    require(len(rows)==110 and {(x['state'],x['width'],x['theme']) for x in rows}==keys and all(not x['bad'] and x['overflow']<=1 for x in rows),'状态矩阵缺失或异常')

def gate(profile, blob):
    # Never reuse a report from another working tree or an earlier run.
    _,dev,data=assemble('dev')
    version=json.loads(data['release.json'])['version']
    require('-beta.' in version,'稳定版需另行完成人工签核，当前仅允许 beta')
    deps=S/'node_modules'
    require(deps.is_dir(),'请在开发版 studio 目录安装依赖')
    tests=['build.mjs']+[c.split()[1] for c in json.loads(data['studio/package.json'])['scripts']['test'].split('&&')]
    with tempfile.TemporaryDirectory(prefix='ce-verify-') as tmp:
        root=Path(tmp)/'kit';studio=root/'studio'
        with zipfile.ZipFile(io.BytesIO(dev)) as z:z.extractall(root)
        link=studio/'node_modules'
        subprocess.run(['node','-e',"require('fs').symlinkSync(process.argv[1],'node_modules',process.platform==='win32'?'junction':'dir')",str(deps)],cwd=studio,check=True)
        try:
            run=subprocess.run(['node','verify-report.mjs'],cwd=studio)
            folder,=Path(tmp).glob('P6-A-verify-*')
            if run.returncode:
                for step in json.loads((folder/'report.json').read_bytes())['steps']:
                    if step['status']=='failed':print((folder/step['log']).read_text(encoding='utf8',errors='replace')[-1200:])
                run.check_returncode()
            verify_evidence(folder,tests)
            for n,b in data.items():require((root/n).read_bytes()==b,'重建产物不一致，先在源码重新构建：'+n)
        finally:
            if os.name=='nt': os.rmdir(link)
            else: link.unlink()
    require(dev==assemble('dev')[1] and blob==assemble(profile)[1],'验收期间源码改变，请重新验证')
    print('PASS isolated beta gate: rebuild, tests, 110 cases, source match')

if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('profile',choices=['use','dev']);cli.add_argument('--write',action='store_true');cli.add_argument('--validate',action='store_true');args=cli.parse_args()
    name,blob,data=assemble(args.profile);check(blob,data);smoke(blob)
    dest=ROOT.parent/name
    if args.write:require(not dest.exists(),'同版本禁止覆盖：'+name)
    if args.write or args.validate:gate(args.profile,blob)
    if args.write:
        with dest.open('xb') as f:f.write(blob)
        check(dest.read_bytes(),data)
    print('written' if args.write else 'preview',name,len(data),'files',sum(map(len,data.values())),'raw bytes',len(blob),'zip bytes')
