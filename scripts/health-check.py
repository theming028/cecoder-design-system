#!/usr/bin/env python3
"""CECoder 设计系统 · 仓库自洽健康检查（交付前门禁）。

检查项（与 SKILL.md「交付前质量门禁」/ router.json.machineChecks 对应）：
  A 数量口径对账：components/index.json == component-registry.json == components/*.json == preview/component-*.html（1:1）
  B 文档数字声明：全部 .md 无「72 个」类残留；SKILL.md 含锚点「71 个组件契约」
  C dsl/emitters.json == scripts/yq-build.py 代码能力集（代码为唯一事实源；--write-emitters 再生成）
  D docs/prd-to-dsl.md §5「已实现」人类快照 == 代码能力集，且已链接 dsl/emitters.json
  E preview 模板 @copyable 标记覆盖（71/71：各恰 1 对，end 在 </main> 前）+ 无旧断链残留
  F Markdown 相对链接可解析（`cecoder/` 前缀按 SKILL.md 声明的别名映射到仓库根）
  G HTML（preview 模板 + docs/*.html + templates/*/index.html + 根 home/index/tokens-visual）
    href/src 可浏览器解析（相对所在目录；HTML 内不适用别名，必须真实路径；先剥 <!-- --> 与 <style> 再取引用）
  H router.json 可解析 + entryDoc 与其引用的仓内路径存在
  I 根 docs/ 镜像 parity：落地页（根 index.html）分发的规范副本与 docs/ 一致
    （GETTING-STARTED.html 容许唯一差异 = 链接前缀 ../ → ../cecoder-design-system/）
  J 视觉基线三表对齐：visual-regression 的 TARGET_GLOBS 命中页 == manifest 条目 == 基线 PNG
    （复用 visual-regression 的口径，不在此二重定义；只读文件不启 Chrome）
  K Token 语义台账：CSS 声明 == token-semantics.json == design-tokens.json 投影三方一致，
    usage/group/when 无空、consumers 与契约 tokensConsumed 反向映射一致（AI 消费层 · 语义）
  L 元素识别索引：component-registry 每个 slug 在 element-index.json 有非空 recognition，
    且与契约内字段逐字节一致；pageNodes/dslEmitter/模板路径与 emitters.json 对齐（AI 消费层 · 发现）

已知范围外：`templates/dist/`（build.py 产物，随源模板再生，不单独设门禁）。

用法：python3 scripts/health-check.py [--write-emitters]
退出码：0 全部通过；1 存在失败。
"""
import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FAILS = []
SKIPS = []


def fail(check, msg):
    FAILS.append(f"FAIL [{check}] {msg}")


def skip(check, msg):
    """环境不满足该检查的前提 → 记 SKIP，不记 FAIL。

    用途：同一个脚本既要能跑「完整仓库」（DS 在子目录、基线 PNG 齐备），
    也要能跑「只有 DS 本体的独立仓库」（DS 平铺在根、未带基线图）。
    区分原则：**缺的是前提（目录/文件根本不存在）走 SKIP；
    前提在但内容不对（漂移/失配/陈旧）仍走 FAIL**。否则等于把门禁关死。
    """
    SKIPS.append(f"SKIP [{check}] {msg}")


def read_text(rel):
    return (ROOT / rel).read_text(encoding='utf-8')


def md_files():
    return sorted(ROOT.glob('*.md')) + sorted((ROOT / 'docs').glob('*.md'))


# ---------- emitter 提取（唯一事实源 = yq-build.py） ----------

def extract_emitters():
    src = read_text('scripts/yq-build.py')
    m = re.search(r'EMITTERS = \{(.*?)\n\}', src, re.S)
    if not m:
        raise RuntimeError('yq-build.py 中未找到 EMITTERS 块（结构变更请同步本脚本）')
    emitters = set(re.findall(r'"([^"]+)":\s*emit_', m.group(1)))
    m2 = re.search(r'PAGE_LEVEL = \{([^}]+)\}', src)
    if not m2:
        raise RuntimeError('yq-build.py 中未找到 PAGE_LEVEL 块（结构变更请同步本脚本）')
    return emitters, set(re.findall(r'"([^"]+)"', m2.group(1)))


def emitter_payload(emitters, page_level):
    index = json.loads(read_text('components/index.json'))
    official = [c['slug'] for c in index['components']]
    cov = [s for s in official if s in emitters]
    unc = [s for s in official if s not in emitters]
    return {
        "_comment": "机器生成：DSL 编译器当前能力边界。判据消费方：SKILL.md 工作流 0 决策门 / router.json。一致性由 scripts/health-check.py 校验。",
        "generatedFrom": {
            "emitters": "scripts/yq-build.py（EMITTERS + PAGE_LEVEL）",
            "index": "components/index.json"
        },
        "regenerate": "python3 scripts/health-check.py --write-emitters",
        "componentEmitters": sorted(emitters),
        "pageLevelNodes": sorted(page_level),
        "coveredOfficialSlugs": sorted(cov),
        "uncoveredOfficialSlugs": sorted(unc),
        "counts": {"officialTotal": len(official), "coveredOfficial": len(cov), "uncoveredOfficial": len(unc)}
    }


def write_emitters(emitters, page_level):
    p = ROOT / 'dsl/emitters.json'
    p.write_text(json.dumps(emitter_payload(emitters, page_level), ensure_ascii=False, indent=2),
                 encoding='utf-8')
    print(f"[C] dsl/emitters.json 已再生（emitters={len(emitters)} pageLevel={len(page_level)}）")


# ---------- A 数量口径 ----------

def check_counts():
    index = json.loads(read_text('components/index.json'))
    reg = json.loads(read_text('component-registry.json'))
    idx_slugs = {c['slug'] for c in index['components']}
    reg_slugs = {c['slug'] for c in reg['components']}
    contracts = {p.stem for p in (ROOT / 'components').glob('*.json') if p.stem != 'index'}
    previews = {p.stem.removeprefix('component-') for p in (ROOT / 'preview').glob('component-*.html')}
    named = {'index.json': idx_slugs, 'registry': reg_slugs, 'contracts/': contracts, 'preview/': previews}
    ref = idx_slugs
    for name, s in named.items():
        if s != ref:
            fail('A', f"{name} 与 index.json 不一致：多={sorted(s - ref)} 少={sorted(ref - s)}")
    for c in index['components']:
        if c.get('hasPreview'):
            pv = ROOT / c.get('preview', f"preview/component-{c['slug']}.html")
            if not pv.exists():
                fail('A', f"{c['slug']} hasPreview=true 但 preview 文件缺失：{c.get('preview')}")
        ct = ROOT / c.get('contract', f"components/{c['slug']}.json")
        if not ct.exists():
            fail('A', f"{c['slug']} 契约文件缺失：{c.get('contract')}")
    n = len(idx_slugs)
    print(f"[A] 数量口径：index={len(idx_slugs)} registry={len(reg_slugs)} contracts={len(contracts)} preview={len(previews)}")
    return n


# ---------- B 文档数字声明 ----------

def check_claims():
    for f in md_files():
        for i, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
            if re.search(r'72\s*个', line):
                fail('B', f"{f.relative_to(ROOT)}:{i} 残留「72 个」：{line.strip()[:60]}")
    if '71 个组件契约' not in read_text('SKILL.md'):
        fail('B', 'SKILL.md 缺少锚点「71 个组件契约」')


# ---------- C emitters 一致性 ----------

def check_emitters(emitters, page_level):
    p = ROOT / 'dsl/emitters.json'
    if not p.exists():
        fail('C', 'dsl/emitters.json 不存在（跑 --write-emitters 生成）')
        return
    saved = json.loads(p.read_text(encoding='utf-8'))
    expected = emitter_payload(emitters, page_level)
    for key in ('componentEmitters', 'pageLevelNodes', 'coveredOfficialSlugs',
                'uncoveredOfficialSlugs', 'counts'):
        if saved.get(key) != expected[key]:
            fail('C', f"dsl/emitters.json 字段 {key} 与代码不一致（跑 --write-emitters 再生）")


# ---------- D prd-to-dsl §5 快照 ----------

def check_prd_snapshot(emitters, page_level):
    text = read_text('docs/prd-to-dsl.md')
    if 'dsl/emitters.json' not in text:
        fail('D', 'docs/prd-to-dsl.md 未链接机器事实源 dsl/emitters.json')
    m = re.search(r'\*\*已实现（可编译）\*\*：(.*?)\*\*未实现', text, re.S)
    if not m:
        fail('D', 'docs/prd-to-dsl.md §5 结构变更，未找到「已实现/未实现」分界')
        return
    names = set(re.findall(r'`([^`]+)`', m.group(1)))
    expected = emitters | page_level
    if names != expected:
        fail('D', f"§5 快照与代码不一致：文档多={sorted(names - expected)} 文档缺={sorted(expected - names)}")


# ---------- E @copyable 标记 ----------

def check_markers():
    files = sorted((ROOT / 'preview').glob('component-*.html'))
    ok = 0
    for p in files:
        t = p.read_text(encoding='utf-8')
        rel = p.relative_to(ROOT)
        s = t.count('<!-- @copyable-start -->')
        e = t.count('<!-- @copyable-end -->')
        if s != 1 or e != 1:
            fail('E', f"{rel} 标记数量错误（start×{s} end×{e}，应各 1；跑 add-copyable-marks.py）")
            continue
        if t.index('<!-- @copyable-end -->') > t.index('</main>'):
            fail('E', f"{rel} end 标记不在 </main> 之前")
            continue
        if '../../GETTING-STARTED.html' in t:
            fail('E', f"{rel} 残留旧断链 ../../GETTING-STARTED.html")
            continue
        ok += 1
    print(f"[E] @copyable 标记：{ok}/{len(files)}")
    if ok != len(files):
        fail('E', f"标记覆盖 {ok}/{len(files)} 未达标")


# ---------- F Markdown 相对链接 ----------

MD_LINK = re.compile(r'\[[^\]]*\]\(([^)\s]+)\)')


def check_md_links():
    broken = 0
    for f in md_files():
        for mt in MD_LINK.finditer(f.read_text(encoding='utf-8')):
            raw = mt.group(1)
            if raw.startswith(('http', 'mailto:', 'file:', 'ftp:', '#', '/', '~')):
                continue
            if any(ch in raw for ch in '{*<>'):
                continue
            path = raw.split('#', 1)[0]
            if not path:
                continue
            if path.startswith('cecoder/'):  # SKILL.md 声明的路径别名 → 仓库根
                target = ROOT / path[len('cecoder/'):]
            else:
                target = f.parent / path
            if not target.exists():
                broken += 1
                fail('F', f"{f.relative_to(ROOT)} 断链：({raw}) → {target.relative_to(ROOT) if str(target).startswith(str(ROOT)) else target}")
    if not broken:
        print(f"[F] Markdown 相对链接：全部可解析（{len(md_files())} 个文件）")


# ---------- G HTML href/src ----------

HTML_REF = re.compile(r'(?:href|src)="([^"]+)"')


def check_html_refs():
    files = (sorted((ROOT / 'preview').glob('component-*.html'))
             + sorted((ROOT / 'docs').glob('*.html'))
             + sorted((ROOT / 'templates').glob('*/index.html'))
             + [ROOT / n for n in ('home.html', 'index.html', 'tokens-visual.html')
                if (ROOT / n).exists()])
    broken = 0
    for f in files:
        text = f.read_text(encoding='utf-8')
        # 剥掉注释与 <style> 块：内联样式里的用法示例（如 /* 用法: <link href="x.css"> */）
        # 不是真引用，dist 产物尤其多，否则误报断链
        text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
        text = re.sub(r'<style[^>]*>.*?</style>', '', text, flags=re.S)
        for ref in HTML_REF.findall(text):
            if ref.startswith(('http', 'mailto:', 'javascript:', 'data:', '#')):
                continue
            if any(ch in ref for ch in '{*<>'):
                continue
            path = ref.split('#', 1)[0]
            if not path:
                continue
            if not (f.parent / path).exists():  # HTML 必须浏览器可解析，不适用 cecoder/ 别名
                broken += 1
                fail('G', f"{f.relative_to(ROOT)} 断链：{ref}")
    if not broken:
        print(f"[G] HTML href/src（preview 71 + docs + templates/*/index.html + 根 3 页，已剥注释与 <style>）：全部可解析")


# ---------- H router.json ----------

PATH_TOKEN = re.compile(r'[\w][\w./-]*\.(?:md|json|py|html|css|ya?ml)')


def check_router():
    raw_p = ROOT / 'router.json'
    if not raw_p.exists():
        fail('H', 'router.json 不存在')
        return
    try:
        data = json.loads(raw_p.read_text(encoding='utf-8'))
    except json.JSONDecodeError as e:
        fail('H', f"router.json 解析失败：{e}")
        return
    entry = data.get('entryDoc')
    if not entry or not (ROOT / entry).exists():
        fail('H', f"router.json entryDoc 无效：{entry}")
    raw = raw_p.read_text(encoding='utf-8')
    for mt in PATH_TOKEN.finditer(raw):
        tok = mt.group(0)
        if mt.start() > 0 and raw[mt.start() - 1] == '<':  # <page.yq.yaml> 之类占位符
            continue
        cands = [ROOT / tok, ROOT / 'scripts' / tok, ROOT / 'docs' / tok]
        if not any(c.exists() for c in cands):
            fail('H', f"router.json 引用路径不存在：{tok}")
    print("[H] router.json：解析通过，引用路径齐备")
    check_router_consistency()


def check_router_consistency():
    """H2：router.json ↔ SKILL.md 一致性（SKILL 是权威源，router 是机器副本）。

    过去 [H] 只查「路径存不存在」，不查「内容还对不对」。机器副本一旦落后于
    权威源，AI 读到的是过期规则——它会自信地照旧规则做，比没有规则更危险。
    """
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/check-router-consistency.py'), '--json'],
                        capture_output=True, text=True)
    try:
        data = json.loads(rc.stdout)
    except Exception:
        fail('H', 'router 一致性校验输出无法解析：%s' % (rc.stderr or rc.stdout)[:160])
        return
    probs = data.get('problems') or []
    for pr in probs:
        fail('H', '%s  %s' % (pr['code'], pr['msg']))
    if not probs:
        print("    router↔SKILL 一致：硬规则 %d 条、决策门 slug、工作流引用、脚本齐备"
              % data.get('hardRulesInSkill', 0))


# ---------- I 根 docs/ 镜像 parity ----------

# 仓库根 docs/ 是面向落地页（根 index.html）的分发镜像，历史上漂移过且无守卫
# （GETTING-STARTED.html 的 cecoder/ 死链即由此而来）。规则：
#   - 字节镜像：除链接前缀外必须与 docs/ 同名文件逐字节一致
#   - GETTING-STARTED.html：根版把 href/src 的 ../ 前缀改写为 ../cecoder-design-system/，
#     归一化后必须与 ds 版一致
MIRROR_DOCS = [
    'CECoder-DESIGN.md',
    'CECoder-DESIGN.html',
    '执行方案-PRD到HTML.md',
    'DESIGN-CONTEXT-ROUTING.md',
    '使用指南-Vibe落地cecoder.md',
    '全链路验证-任务清单.md',
]
MIRROR_REWRITE = 'GETTING-STARTED.html'


def check_root_mirrors():
    repo_docs = ROOT.parent / 'docs'
    # 前提判定：本次运行的 ROOT 是不是「DS 位于子目录的完整工作仓」。
    # DS 独立仓（DS 平铺在仓库根）不存在父级 docs/ 镜像层，该契约无从谈起 → SKIP。
    # 注意不能因为「父目录恰好有别的 docs/」就误判：必须父级确为另一个仓库根，
    # 判据取父级有 .git 或父级 docs/ 已经存在。
    ds_is_subdir = (ROOT.parent / 'cecoder-design-system').resolve() == ROOT
    if not repo_docs.is_dir() and not ds_is_subdir:
        skip('I', '当前布局无父级 docs/ 镜像层（DS 独立仓布局），跳过根镜像 parity')
        return
    if not repo_docs.is_dir():
        fail('I', f"根 docs/ 目录缺失：{repo_docs}（落地页镜像契约失效）")
        return
    for name in MIRROR_DOCS:
        src, dst = ROOT / 'docs' / name, repo_docs / name
        if not src.exists():
            fail('I', f"镜像失去源：docs/{name} 不存在")
        elif not dst.exists():
            fail('I', f"根 docs/{name} 镜像缺失（从 cecoder-design-system/docs/ 同步）")
        elif src.read_bytes() != dst.read_bytes():
            fail('I', f"根 docs/{name} 与 cecoder-design-system/docs/{name} 字节漂移（重新同步）")
    src_rw, dst_rw = ROOT / 'docs' / MIRROR_REWRITE, repo_docs / MIRROR_REWRITE
    if src_rw.exists():
        if not dst_rw.exists():
            fail('I', f"根 docs/{MIRROR_REWRITE} 镜像缺失")
        else:
            root_html = dst_rw.read_text(encoding='utf-8')
            normalized = root_html.replace('href="../cecoder-design-system/', 'href="../') \
                                  .replace('src="../cecoder-design-system/', 'src="../')
            if normalized != src_rw.read_text(encoding='utf-8'):
                fail('I', f"根 docs/{MIRROR_REWRITE} 与 docs/ 版漂移"
                          f"（容许差异仅链接前缀 ../ → ../cecoder-design-system/）")
    if not any(f.startswith('FAIL [I]') for f in FAILS):
        print(f"[I] 根 docs/ 镜像：{len(MIRROR_DOCS)} 份字节一致 + {MIRROR_REWRITE}（前缀改写归一后一致）")


def check_baselines():
    """视觉基线三表对齐：目标页 ↔ 基线 PNG ↔ manifest 条目。

    只读文件、不启 Chrome（导入 visual-regression 复用其 TARGET_GLOBS/name_of，
    避免在此二重定义口径）。cmd_baseline 原先整表覆盖写盘，单页重录会静默丢掉
    其余条目；2026-11-02 实测 workbench 的基线 PNG 在、manifest 却缺它那条，
    且当时没有任何守卫能发现 —— 本段补上这一格。
    """
    _dwb = sys.dont_write_bytecode
    sys.dont_write_bytecode = True  # 载入 visual-regression 不得留下 __pycache__（守卫自身不该产生副产物）
    try:
        spec = importlib.util.spec_from_file_location(
            '_vr', str(ROOT / 'scripts' / 'visual-regression.py'))
        vr = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(vr)
    except Exception as exc:
        fail('J', f'无法载入 visual-regression.py：{exc}')
        return
    finally:
        sys.dont_write_bytecode = _dwb
    mf = ROOT / 'visual-baseline' / 'manifest.json'
    if not mf.exists():
        fail('J', 'visual-baseline/manifest.json 不存在（先跑 --baseline 建档）')
        return
    # 前提判定：基线 PNG 是否随仓分发。
    # DS 独立仓按「不推截图」策略发布时，manifest.json 随文本走、PNG 不带 →
    # 三表对齐无从校验，属前提缺失（SKIP）；若带了一部分 PNG（>0 张但缺条目），
    # 那是分发不完整，仍判 FAIL，否则半套基线会静默溜过。
    shipped_pngs = sorted((ROOT / 'visual-baseline').glob('*.png'))
    if not shipped_pngs:
        skip('J', 'visual-baseline/ 未随仓分发 PNG 基线（独立仓不带截图），'
                  '视觉回归需先跑 python3 scripts/visual-regression.py --baseline 建档')
        return
    try:
        entries = json.loads(mf.read_text(encoding='utf-8')).get('entries') or {}
    except json.JSONDecodeError as e:
        fail('J', f'manifest.json 解析失败：{e}')
        return
    pages = vr.iter_pages([])
    if not pages:
        fail('J', 'TARGET_GLOBS 未命中任何页面，基线无从比对')
        return
    names = set()
    for page in pages:
        name = vr.name_of(page)
        names.add(name)
        if name not in entries:
            fail('J', f'{name} 缺 manifest 条目（重录页丢失？跑 --baseline 补）')
        if not (Path(vr.BASE_DIR) / f'{name}.png').exists():
            fail('J', f'{name} 缺基线 PNG：visual-baseline/{name}.png')
    for name, rec in entries.items():
        if name not in names:
            fail('J', f'manifest 条目 {name} 已不在 TARGET_GLOBS 命中集内（陈旧条目）')
        src = rec.get('source')
        if src and not (Path(vr.ROOT) / src).exists():
            fail('J', f'manifest 条目 {name} 的源页不存在：{src}')
    for png in sorted(Path(vr.BASE_DIR).glob('*.png')):
        if png.stem not in names:
            fail('J', f'基线 PNG 无对应目标页：visual-baseline/{png.name}')
    print(f"[J] 视觉基线三表对齐：目标页 {len(names)} = manifest {len(entries)} = PNG {len(names)}")


def check_semantics():
    """K：AI 语义台账覆盖率（token-semantics.json ↔ CSS 真源 ↔ design-tokens.json 投影）。

    口径：CSS **声明**（行首 `--x:`，不含 var() 引用）与台账双向一一对应；
    投影长表 usage/group/when/never 全非空；consumers 与契约 tokensConsumed 反向映射一致。
    本项是「342 条语义不腐烂」的门禁——台账建成后任何人加 token 不写语义即红灯。
    """
    print("[K] Token 语义台账覆盖率...")
    sem_p = ROOT / 'token-semantics.json'
    if not sem_p.exists():
        fail('K', '缺少 token-semantics.json（先运行 scripts/gen-token-semantics.py）')
        return
    css = read_text('colors_and_type.css')
    declared = []
    for line in css.splitlines():
        m = re.match(r'--([a-z0-9][a-z0-9-]*)\s*:(?!:)', line.strip())
        if m:
            declared.append(m.group(1))
    declared = list(dict.fromkeys(declared))
    sem = json.loads(sem_p.read_text(encoding='utf-8'))['tokens']
    for n in declared:
        if n not in sem:
            fail('K', 'CSS 声明的 token 未收录台账: --%s' % n)
        elif not (sem[n] or {}).get('usage'):
            fail('K', '台账 usage 为空: --%s' % n)
    for n in sem:
        if n not in declared:
            fail('K', '台账收录了 CSS 不存在的 token: %s' % n)
    dt_p = ROOT / 'design-tokens.json'
    if dt_p.exists():
        dt = json.loads(dt_p.read_text(encoding='utf-8'))['tokens']
        for n, v in dt.items():
            for f in ('usage', 'group', 'when'):
                if not v.get(f):
                    fail('K', 'design-tokens.json 投影缺 %s 字段: %s（台账与投影需同步再生）' % (f, n))
        # consumers 反向映射一致性
        rev = {}
        for f in sorted((ROOT / 'components').glob('*.json')):
            if f.name == 'index.json':
                continue
            d = json.loads(f.read_text(encoding='utf-8'))
            for t in d.get('tokensConsumed') or []:
                rev.setdefault(str(t).lstrip('-'), []).append(d.get('slug', f.stem))
        for n in declared:
            want = sorted(rev.get(n, []))
            got = sorted((dt.get(n) or {}).get('consumers') or [])
            if want != got:
                fail('K', 'consumers 漂移: --%s 期望 %s 实为 %s（重跑 gen-token-semantics + 投影）'
                     % (n, want, got))
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/gen-token-semantics.py'), '--check'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        fail('K', '台账与生成源不一致: %s' % (rc.stderr.strip() or rc.stdout.strip()))
    print("    台账 %d token，与 CSS 声明双向一致" % len(declared))


def check_ai_index():
    """L：元素识别索引（element-index.json）覆盖率与新鲜度。

    口径：registry 每个 slug 都有 element 且 recognition 三字段非空；识别特征与契约内
    recognition 逐字节一致；pageNodes == emitters.json pageLevelNodes；模板/契约路径存在；
    dslEmitter 标记与 coveredOfficialSlugs 一致。缺失/过期 = AI 发现断点重现，直接阻断。
    """
    print("[L] 元素识别索引覆盖率...")
    idx_p = ROOT / 'element-index.json'
    if not idx_p.exists():
        fail('L', '缺少 element-index.json（先运行 scripts/gen-recognition.py --write）')
        return
    idx = json.loads(idx_p.read_text(encoding='utf-8'))
    reg = json.loads(read_text('component-registry.json'))
    emitters = json.loads(read_text('dsl/emitters.json'))
    covered = set(emitters.get('coveredOfficialSlugs', []))
    els = {e['slug']: e for e in idx['elements']}
    for comp in reg['components']:
        slug = comp['slug']
        e = els.get(slug)
        if e is None:
            fail('L', '索引缺组件 element: %s' % slug)
            continue
        r = e.get('recognition') or {}
        for f in ('keywords', 'visual', 'disambiguate'):
            if not r.get(f):
                fail('L', 'recognition.%s 为空: %s' % (f, slug))
        cpath = ROOT / 'components' / (slug + '.json')
        if not cpath.exists():
            fail('L', '契约路径不存在: %s' % slug)
        else:
            cd = json.loads(cpath.read_text(encoding='utf-8'))
            if cd.get('recognition') != r:
                fail('L', '契约与索引 recognition 漂移: %s（重跑 gen-recognition.py --write）' % slug)
            if (e.get('template') and not (ROOT / e['template']).exists()):
                fail('L', '模板路径不存在: %s -> %s' % (slug, e['template']))
            if bool(e.get('dslEmitter')) != (slug in covered):
                fail('L', 'dslEmitter 标记与 emitters.json 不一致: %s' % slug)
    extra = set(els) - {c['slug'] for c in reg['components']}
    if extra:
        fail('L', '索引含 registry 外 slug: %s' % sorted(extra))
    pn = {n['slug'] for n in idx['pageNodes']}
    if pn != set(emitters.get('pageLevelNodes', [])):
        fail('L', 'pageNodes 与 emitters.json 不一致: 索引 %s vs emitters %s'
             % (sorted(pn), sorted(emitters.get('pageLevelNodes', []))))
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/gen-recognition.py'), '--check'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        fail('L', '识别层与生成源不一致: %s' % (rc.stderr.strip() or rc.stdout.splitlines()[-1:]))
    print("    索引 %d 组件 + %d 页面级节点 + %d 模式" %
          (len(els), len(idx['pageNodes']), len(idx['pagePatterns']) + len(idx['statePatterns'])))


def check_usage_doc():
    """O：组件使用说明卡新鲜度（docs/component-usage.md == 契约派生）。

    口径：说明卡是派生呈现层，正源仍是 components/*.json；契约改了但没再生，
    或有人手改了说明卡，都在这里亮红（防止「文档说得对但和契约不一致」）。
    """
    print("[O] 组件使用说明卡新鲜度...")
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/gen-component-usage.py'), '--check'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        for line in (rc.stderr or rc.stdout).splitlines():
            if line.strip():
                fail('O', line.strip())
    else:
        print("    " + (rc.stdout.strip() or 'ok'))


def check_color_gallery():
    """N：颜色变量画廊覆盖率（tokens-visual.html 的颜色清单块）。

    口径：清单块由 gen-tokens-visual-colors.py 从 CSS 真源再生；任何颜色 token
    没进画廊（未归组）或画廊与真源清单漂移 → 红灯。防止「加了颜色，画廊悄悄漏」。
    """
    print("[N] 颜色变量画廊覆盖率...")
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/gen-tokens-visual-colors.py'), '--check'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        for line in (rc.stderr or rc.stdout).splitlines():
            if line.strip():
                fail('N', line.strip())
    else:
        print("    " + (rc.stdout.strip() or 'ok'))


def check_lookup_quality():
    """M：发现层查询质量回归（asset-lookup 自检用例）。

    口径：ACCEPT_CASES（PRD 措辞 → 期望 slug/token）必须全命中，REJECT_CASES
    （无意义/噪声措辞）必须不误报。识别词条被删改、打分算法退化都会在这里亮红——
    「有索引但查不准」比「没索引」更危险，因为它给出错误的确信。
    """
    print("[M] 发现层查询质量回归...")
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/asset-lookup.py'), '--selftest'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        for line in (rc.stderr or rc.stdout).splitlines():
            if line.strip():
                fail('M', line.strip())
    else:
        print("    " + (rc.stdout.strip() or 'ok'))


def check_component_semantics():
    """P：组件语义层（schema-semantics.md S1–S10）。

    语义层回答「该不该用、不该用改用什么」，与 recognition（「这是什么」）互补。
    71 份 semantics/{slug}.json 必须字段完整、instead 可解析、states ⊆ 契约、
    rules 可判定；index.json 必须与生成源一致（防手改派生视图）。
    """
    print("[P] 组件语义层（反例/搭配/决策优先级）...")
    rc = subprocess.run([sys.executable, str(ROOT / 'scripts/gen-semantics.py'), '--check'],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        for line in (rc.stderr or rc.stdout).splitlines():
            if line.strip():
                fail('P', line.strip())
    else:
        print("    " + (rc.stdout.strip() or 'ok'))


def check_geometry():
    """Q：组件几何层（像素级还原的物理基础）。

    两件事都要查：
      1. `geometry/` 与当前 CSS 是否同步（改过 components.css 却没重建 → 数据过期）
      2. 契约声称的精确尺寸在实现里是否存在（不同源 = AI 照契约写必然错）

    第 2 项不能只靠 harness：health-check 是人工交付前必跑的那一道，
    如果它绿着而 harness 里躺着 P1，等于给了一张假的放行条。
    """
    print("[Q] 组件几何层（精确像素 + 契约↔实现对账）...")
    gen = ROOT / 'scripts/gen-geometry.py'
    audit = ROOT / 'scripts/audit-geometry-parity.py'
    if not gen.exists():
        fail('Q', '缺少 scripts/gen-geometry.py')
        return
    if not audit.exists():
        fail('Q', '缺少 scripts/audit-geometry-parity.py')
        return

    # ① 几何数据是否齐全、无解析失败
    rc = subprocess.run([sys.executable, str(gen)], capture_output=True, text=True)
    out = rc.stdout or ''
    if rc.returncode != 0 and '未能解析' in out:
        fail('Q', '几何抽取存在无法解析的值')
    for ln in out.splitlines():
        if ln.startswith('有几何声明的组件'):
            print("    " + ln.strip())

    # ② 契约尺寸是否真的能在实现里落地（gen-geometry 只核对 -size-* 高度，
    #    覆盖不到 rate/slider 这类「图标尺寸写在 svg 属性上」的情况）
    rc2 = subprocess.run([sys.executable, str(audit), '--json'], capture_output=True, text=True)
    try:
        data = json.loads(rc2.stdout)
    except Exception:
        fail('Q', 'audit-geometry-parity 输出无法解析：%s' % (rc2.stdout or rc2.stderr)[:120])
        data = {}
    for r in data.get('rows') or []:
        if r['level'] != 'total_mismatch':
            continue
        claimed = ' / '.join('%s=%s' % (n, ','.join('%g' % v for v in vs))
                             for n, vs, _k in r['claimed'])
        fail('Q', '%s 契约尺寸 %s 在实现里完全找不到（实现中：%s）'
             % (r['slug'], claimed,
                ', '.join('%g' % v for v in (r.get('impl_sample') or [])[:8]) or '无'))
    st = data.get('stats') or {}
    if st:
        print("    契约尺寸对账：ok %d ｜ 精确值缺失 %d ｜ 近似/字号不可机判 %d"
              % (st.get('ok', 0), st.get('total_mismatch', 0), st.get('unverifiable', 0)))

    # ③ 覆盖率提醒（不失败：这些组件确实没有可复用 CSS，属待补债）
    for ln in out.splitlines():
        if '个组件只有「内联观测值」' in ln:
            print("    ⚠ " + ln.strip())
        elif ln.strip().startswith(('space,', 'tooltip,')):
            print("    ⚠ " + ln.strip())


def main():
    write = '--write-emitters' in sys.argv
    emitters, page_level = extract_emitters()
    if write:
        write_emitters(emitters, page_level)
    print("== CECoder health-check ==")
    check_counts()
    check_claims()
    check_emitters(emitters, page_level)
    check_prd_snapshot(emitters, page_level)
    check_markers()
    check_md_links()
    check_html_refs()
    check_router()
    check_root_mirrors()
    check_baselines()
    check_semantics()
    check_ai_index()
    check_lookup_quality()
    check_color_gallery()
    check_usage_doc()
    check_component_semantics()
    check_geometry()
    if SKIPS:
        print(f"\n== {len(SKIPS)} 项跳过（前提不满足，非失败）==")
        for s in SKIPS:
            print(s)
    if FAILS:
        print(f"\n== {len(FAILS)} 项失败 ==")
        for f in FAILS:
            print(f)
        sys.exit(1)
    print("\n== 全部通过 ✓ ==")


if __name__ == '__main__':
    main()
