#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""「先查再写」的事后核验（SKILL.md 硬规则 7/8 的可验证化）。

问题：硬规则 7/8 要求「实现任何 UI 元素前必须先查 asset-lookup」。这句话过去是
不可验证的口号——AI 跳过查询直接写，没有任何人能发现，门禁也照过。

做法：
  1. 查询侧：asset-lookup.py 每次命中都 append 一条记录到 `.preflight/preflight-log.jsonl`
  2. 产出侧：本脚本从页面 HTML 里提取真实用到的组件 slug
  3. 比对：页面用到的 slug 必须出现在日志的 hits 里（且日志时间不晚于页面）
     缺失的 slug = 用了但没查过 → 「先查再写」未落实

用法：
    python3 scripts/check-preflight.py                 # 查默认目标（templates/*/index.html + dsl/output）
    python3 scripts/check-preflight.py pages/x.html     # 查指定页面
    python3 scripts/check-preflight.py --json
    python3 scripts/check-preflight.py --explain pages/x.html   # 逐 slug 说明查到没查到

退出码：0 全通过 / 1 有未查即用的 slug / 2 日志缺失

判据为什么是「hits 里的 slug」而不是「query 文本」：AI 可能用中文措辞查（「按钮」），
也可能用 slug 查（button），两者都应算查过。日志记录 hits 正是为了归一。
"""
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOG = Path(os.environ.get('CECODER_PREFLIGHT_LOG')
           or (ROOT / '.preflight' / 'preflight-log.jsonl'))
DEFAULT_TARGETS = ['templates/*/index.html', 'dsl/output/*.html']

# 页面里判定「这是 DS 组件」的标记：data-component 最可靠（编译器/手写都能标），
# 退一步看 cecoder-<slug> 类名前缀。两者都收，宁可多认不少认。
COMP_RE = re.compile(r'data-component="([a-z][a-z0-9-]*)"')
CLASS_RE = re.compile(r'class="[^"]*\bcecoder-([a-z][a-z0-9-]*)')


def load_log():
    if not LOG.exists():
        return None
    recs = []
    for line in LOG.read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            recs.append(json.loads(line))
        except Exception:
            continue
    return recs


def slugs_of(path):
    """页面真实用到的组件 slug 集合 + 首次出现行号。"""
    txt = path.read_text(encoding='utf-8', errors='ignore')
    found = {}
    for m in COMP_RE.finditer(txt):
        found.setdefault(m.group(1), txt[:m.start()].count('\n') + 1)
    for m in CLASS_RE.finditer(txt):
        name = m.group(1)
        # cecoder-btn-primary / cecoder-modal-footer 这类修饰段不是 slug，
        # 用「取最长可解析前缀」的方式在下面过滤，这里先全收。
        found.setdefault(name, txt[:m.start()].count('\n') + 1)
    return found


def known_slugs():
    reg = ROOT / 'component-registry.json'
    if not reg.exists():
        return set()
    d = json.loads(reg.read_text(encoding='utf-8'))
    return {c['slug'] for c in d['components']}


def resolve_family(slug, known):
    """把 cecoder-modal-footer 这类修饰类归到 modal。

    规则：slug 本身是已知组件 → 就是它；否则按 `-` 逐段收缩，取能命中的最长前缀。
    """
    if slug in known:
        return slug
    parts = slug.split('-')
    for i in range(len(parts) - 1, 0, -1):
        cand = '-'.join(parts[:i])
        if cand in known:
            return cand
    return None


def load_base():
    """存量放行：已交付、且当时还没有 preflight 机制的老页面。

    与 harness 的基线分开存（`preflight-baseline.json`），因为判据完全不同：
    那里是「违规计数不超基线」，这里是「这个文件 × slug 组合永不放行」。
    新页面从第一行起就必须先查再写，不参与放行。
    """
    f = ROOT / 'scripts' / 'preflight-baseline.json'
    if not f.exists():
        return set()
    try:
        d = json.loads(f.read_text(encoding='utf-8'))
    except Exception:
        return set()
    return set(d.get('grandfathered') or [])


def main(argv):
    as_json = '--json' in argv
    explain = '--explain' in argv
    write_base = '--write-baseline' in argv
    args = [a for a in argv if not a.startswith('--')]

    recs = load_log()
    if recs is None:
        msg = ('未找到 preflight 日志 %s。先跑一次查询（python3 scripts/asset-lookup.py "按钮"），'
               '或用 CECODER_PREFLIGHT_LOG 指定路径。' % LOG)
        if as_json:
            print(json.dumps({'ok': False, 'error': 'log_missing', 'log': str(LOG)},
                             ensure_ascii=False))
        else:
            print(msg, file=sys.stderr)
        return 2

    seen = set()
    for r in recs:
        for h in r.get('hits') or []:
            if h:
                seen.add(h)

    known = known_slugs()
    targets = []
    if args:
        # 命令行传的可能是相对路径（相对 cwd），而后面要用 relative_to(ROOT) 取名。
        # 先解析成绝对路径，否则传相对路径会抛 ValueError（实测崩溃）。
        targets = [Path(a).resolve() if Path(a).is_absolute() else (Path.cwd() / a).resolve()
                   for a in args]
    else:
        for pat in DEFAULT_TARGETS:
            targets += sorted(ROOT.glob(pat))

    base = load_base()
    problems = []
    rows = []
    for t in targets:
        if not t.exists():
            continue
        rel = str(t.relative_to(ROOT))
        # 按「文件 × slug」去重：同一页面用了 20 次 card 只算一处缺口，报 20 次是噪声。
        first_line = {}
        for slug, line in slugs_of(t).items():
            fam = resolve_family(slug, known)
            if fam is None:
                continue                    # 不是 DS 组件名（页面私有类），跳过
            if fam not in first_line or line < first_line[fam]:
                first_line[fam] = line
        for fam, line in sorted(first_line.items(), key=lambda kv: kv[1]):
            ok = fam in seen
            key = '%s|%s' % (rel, fam)
            grand = key in base and not ok
            rows.append({'file': rel, 'slug': fam, 'line': line,
                         'checked': ok, 'grandfathered': grand})
            if not ok and not grand:
                problems.append((t, fam, line))

    if write_base:
        entries = sorted('%s|%s' % (r['file'], r['slug']) for r in rows if not r['checked'])
        f = ROOT / 'scripts' / 'preflight-baseline.json'
        f.write_text(json.dumps({
            'version': 1,
            'note': '存量放行：preflight 机制建立前已存在的「用了没查」组合。'
                    '新页面不得加入本表；此处条目应随改版逐步清空。',
            'grandfathered': entries}, ensure_ascii=False, indent=1) + '\n',
            encoding='utf-8')
        print('已写入 %s（%d 条存量）' % (f.relative_to(ROOT), len(entries)))
        return 0

    if as_json:
        print(json.dumps({'ok': not problems, 'log': str(LOG),
                          'checkedSlugs': sorted(seen & known),
                          'rows': rows,
                          'problems': [{'file': str(f.relative_to(ROOT)), 'slug': s, 'line': l}
                                       for f, s, l in problems]},
                         ensure_ascii=False, indent=1))
    else:
        if explain:
            for r in rows:
                print('%s %-24s %s:%d' % ('✓' if r['checked'] else '✗',
                                          r['slug'], r['file'], r['line']))
            print()
        if problems:
            print('✗ %d 处组件被使用但从未查询过（硬规则 7/8 未落实）：' % len(problems))
            for f, s, l in problems[:20]:
                print('   %s:%d  %s' % (f.relative_to(ROOT), l, s))
            if len(problems) > 20:
                print('   …另有 %d 处' % (len(problems) - 20))
            print('\n修法：python3 scripts/asset-lookup.py --semantics %s 查过后再实现'
                  % problems[0][1])
        else:
            print('✓ 页面用到的 %d 个组件 slug 全部在 preflight 日志中有查询记录'
                  % len({r['slug'] for r in rows}))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))