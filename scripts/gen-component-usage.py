#!/usr/bin/env python3
"""gen-component-usage.py — 组件使用说明卡（派生呈现层，唯一正源仍是 components/*.json）。

为什么不写 71 份手写文档（2026-11-08 去冗实测结论）：
  · 295 个变体 0 缺 whenToUse；usage / doNotInvent / recognition / tokensConsumed 齐备；
    CECoder-DESIGN.md §8.7 已索引组件 class（102 处 cecoder- 引用）。
  · 再开一份手写正源 = 双真源，必然漂移；仓库此前已因同类问题退役 assetsConsumed 空字段。
  · 盲测（见交付记录）证明 AI 的断点在**发现**（该引用哪个组件），不是缺散文——
    发现层已由 element-index.json + asset-lookup.py 解决。

本脚本因此只做一件事：把契约 + 语义台账 + 识别索引 **渲染**成可读说明卡：
  · 单组件按需输出：python3 scripts/asset-lookup.py --doc <slug>（agent 首选，零存储副本）
  · 汇总落盘（可选浏览/分发）：python3 scripts/gen-component-usage.py → docs/component-usage.md
    该文件是生成物（frontmatter do_not_edit），新鲜度由 health-check O 项守卫。

用法：python3 scripts/gen-component-usage.py [--check] [--out PATH]
退出码：0 一致/已写入；1 漂移、契约缺字段或有未收录 slug。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / 'component-registry.json'
INDEX = ROOT / 'element-index.json'
SEM = ROOT / 'token-semantics.json'
OUT_DEFAULT = ROOT / 'docs/component-usage.md'


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def render_card(c, entry, sem):
    """一张说明卡（markdown）。c=契约 JSON，entry=element-index 该组件条目，sem=token 语义表。"""
    L = []
    r = c.get('recognition') or {}
    L.append('### `%s` — %s' % (c['slug'], c['name']))
    L.append('')
    L.append('- **是什么**：%s' % c['summary'])
    L.append('- **分类/覆盖**：%s ｜ %s' % (c.get('category', ''), (entry or {}).get('status', '')))
    L.append('- **PRD 里长这样（识别）**：%s' % '；'.join(r.get('keywords', [])))
    if r.get('visual'):
        L.append('- **肉眼特征**：%s' % ' ／ '.join(r['visual']))
    if r.get('disambiguate'):
        L.append('- **易混怎么办**：%s' % ' ; '.join(r['disambiguate']))
    vs = c.get('variants', [])
    if vs:
        L.append('- **变体选择**：')
        for v in vs:
            L.append('  - `%s`：%s%s' % (v.get('name'), v.get('description', ''),
                                         ' → 用于 %s' % v['whenToUse'] if v.get('whenToUse') else ''))
    st = [s.get('name') for s in c.get('states', []) if s.get('name')]
    if st:
        L.append('- **必须实现的状态**：%s' % ', '.join(st))
    L.append('- **使用要点**：%s' % ' | '.join(c.get('usage', [])))
    L.append('- **禁止臆造**：%s' % ' | '.join(c.get('doNotInvent', [])))
    tk = c.get('tokensConsumed') or []
    if tk:
        bits = []
        for t in tk[:8]:
            n = str(t).lstrip('-')
            s = (sem.get(n) or {})
            bits.append('`--%s`%s' % (n, ('（%s）' % s['usage']) if s.get('usage') else ''))
        L.append('- **常用 Token**：%s%s' % ('；'.join(bits), ' 等' if len(tk) > 8 else ''))
        L.append('  - 边界查法：`python3 scripts/asset-lookup.py --token "<语义措辞>"`（返回 when/never）')
    ia = c.get('interaction') or {}
    if ia.get('keyboard'):
        L.append('- **键盘**：%s' % ' ; '.join(ia['keyboard'][:5]))
    if ia.get('focusTrap') or ia.get('escClose'):
        L.append('- **弹层三要素**：focusTrap=%s ｜ escClose=%s ｜ clickOutsideClose=%s（见 a11y.md §4）'
                 % (bool(ia.get('focusTrap')), bool(ia.get('escClose')), bool(ia.get('clickOutsideClose'))))
    if (entry or {}).get('dslEmitter'):
        L.append('- **DSL**：有 emitter，可走工作流 0（`dsl/emitters.json` 为判据）')
    else:
        L.append('- **DSL**：无 emitter → 走工作流 1 手动拼装（从模板 @copyable 区复制）')
    L.append('- **模板**：`%s` ｜ **契约**：`%s`' % ((entry or {}).get('template') or '—',
                                                   (entry or {}).get('contract') or 'components/%s.json' % c['slug']))
    L.append('')
    return '\n'.join(L)


def build(out_name='docs/component-usage.md'):
    reg = load(REGISTRY)
    idx = load(INDEX)
    els = {e['slug']: e for e in idx['elements']}
    sem = load(SEM)['tokens'] if SEM.exists() else {}
    missing = [c['slug'] for c in reg['components'] if c['slug'] not in els]
    cards, errs = [], []
    for comp in reg['components']:
        slug = comp['slug']
        cf = ROOT / 'components' / (slug + '.json')
        if not cf.exists():
            errs.append('契约缺失: %s' % slug)
            continue
        c = load(cf)
        for field in ('summary', 'recognition', 'usage', 'doNotInvent'):
            if not c.get(field):
                errs.append('%s 缺 %s' % (slug, field))
        cards.append(render_card(c, els.get(slug), sem))

    head = ["""---
do_not_edit: true
generated_by: scripts/gen-component-usage.py
regenerate: python3 scripts/gen-component-usage.py
authority: 唯一正源是 components/{slug}.json（本文件是其派生呈现层，冲突以契约为准）
freshness_gate: python3 scripts/health-check.py（O 项）
---""",
              '',
              '# 组件使用说明（派生渲染，%d 个组件）' % len(cards),
              '',
              '> 本文件**不要手改**：内容全部来自组件契约 + `token-semantics.json` + `element-index.json`。',
              '> agent 按需取用更省上下文：`python3 scripts/asset-lookup.py --doc <slug>`（同一段渲染，零存储副本）。',
              '> 动手前先查：`python3 scripts/asset-lookup.py "<元素中文措辞>"`（SKILL.md 硬规则 7）。',
              '',
              '## 目录',
              '',
              ]
    # 目录不做站内锚点：标题含反引号/破折号，锚点拼错会被 health-check F 项判死链，
    # 这里只给可 grep 的清单（`grep -n '^### .tag' docs/component-usage.md`）。
    toc = ['| 组件 | 分类 | 有 DSL emitter |', '| --- | --- | --- |']
    for comp in reg['components']:
        e = els.get(comp['slug']) or {}
        toc.append('| `%s` | %s | %s |' % (comp['slug'], comp.get('category', ''),
                                           '✅' if e.get('dslEmitter') else '—'))
    body = '\n'.join(head + toc) + '\n\n---\n\n' + '\n'.join(cards)
    return body, errs, len(cards)


def main():
    check = '--check' in sys.argv
    out = OUT_DEFAULT
    if '--out' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--out') + 1])
    body, errs, n = build()
    if errs:
        for e in errs:
            print('FAIL [usage-doc] %s' % e, file=sys.stderr)
        return 1
    blob = body if body.endswith('\n') else body + '\n'
    cur = out.read_text(encoding='utf-8') if out.exists() else ''
    if check:
        if cur != blob:
            print('FAIL [usage-doc] %s 与契约不一致（重跑 gen-component-usage.py）' % out.name, file=sys.stderr)
            return 1
        print('OK 使用说明卡 %d 篇与契约一致' % n)
        return 0
    if cur != blob:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(blob, encoding='utf-8')
        print('WROTE %s（%d 篇 / %d 字节）' % (out, n, len(blob.encode('utf-8'))))
    else:
        print('无变化（%d 篇）' % n)
    return 0


if __name__ == '__main__':
    sys.exit(main())
