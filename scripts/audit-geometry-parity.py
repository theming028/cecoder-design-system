#!/usr/bin/env python3
"""audit-geometry-parity.py · 契约声称的尺寸 vs CSS 实际实现的尺寸（只读审计）。

## 为什么单独做这件事

`gen-geometry.py` 只抽取「CSS 里有什么」。但像素级还原的真正风险在另一端：
**契约写着 28px，CSS 里根本没有 28px**。AI 照契约写 → 差 16px；
AI 照 CSS 写 → 与契约冲突。两种都坏，而现有门禁一条都没管。

已知实例（本脚本首次运行即暴露）：
  switch 契约 28×16 / 40×22  ↔  components.css 只实现 44×22（单档）
  avatar 契约 28/32/36       ↔  preview 内联硬编码 24/32/40/48
  drawer 契约 250px 宽       ↔  preview 出现 300/360/420

## 判定口径

对每个组件：
1. 解析契约 `sizes[].value` 里的全部 px 数值（`28px × 16px` → [28,16]）
2. 从 components.css + preview 内联 <style> + preview 内联 style="" 收集全部 px 数值
3. 逐个契约值判定：
   - `found`     该值在实现里出现
   - `missing`   该值在任何实现里都没出现（AI 无法据此落地）
4. 只有**全部**契约值都 missing 才升级为 `total_mismatch`（真正无从落地）
   部分 missing 记 `partial`，供人判断（可能是计算得来的非字面值，如 padding+font 撑高）

## 已知噪声（不要当 bug 修）

- `height` 由 `padding` + `line-height` + `border` 撑出来的组件，契约写总高而实现里没有
  这个字面值。这类属「算出来的」，本脚本按 `partial` 记录，需人工确认而非一律判错。
- 百分比/auto/vh 尺寸不计入。

## 用法
  python3 scripts/audit-geometry-parity.py            # 人读报告
  python3 scripts/audit-geometry-parity.py --json
  python3 scripts/audit-geometry-parity.py --strict   # 有 total_mismatch 即退出码 1
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTRACT_DIR = os.path.join(ROOT, 'components')
CSS_FILE = os.path.join(ROOT, 'components.css')
PREVIEW_DIR = os.path.join(ROOT, 'preview')

PX = re.compile(r'(\d+(?:\.\d+)?)\s*px')

# slug → CSS 类名中缀别名。与 gen-geometry.py 的 ALIAS 必须保持同源；
# 两边不一致会让「抽取」和「对账」看到不同的组件，比没有更坏。
ALIAS = {
    'button': ['btn'],
    'select': ['sel'],
    'input': ['input', 'textarea'],
    'message': ['msg'],
    'notification': ['notif'],
    'auto-complete': ['autocomplete'],
    'back-top': ['backtop'],
}


def collect_impl_px(slug):
    """收集某组件在实现里出现过的所有 px 数值（含来源标注）。

    ⚠ 类名不等于 slug：`button` 组件的类名是 `.cecoder-btn`，`select` 是 `.cecoder-sel`。
    首版直接用 slug 拼正则 → button 一条规则都没匹配上 → 误判成「契约尺寸在实现里完全
    找不到」。必须复用 gen-geometry.py 的别名表，而不是另写一套前缀猜测。
    """
    vals = {}
    # 该 slug 可能对应的 CSS 类名前缀（含别名）
    prefixes = ALIAS.get(slug, [slug])
    if slug not in [slug]:
        pass
    alt = [slug] + prefixes
    cls_pat = re.compile(r'\.cecoder-(%s)(?=[-:,\s{]|$)' %
                         '|'.join(re.escape(a) for a in dict.fromkeys(alt)))

    # 1) components.css：只取涉及该组件类名的规则
    if os.path.exists(CSS_FILE):
        css = open(CSS_FILE, encoding='utf-8').read()
        css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
            sel = ' '.join(m.group(1).split())
            if not cls_pat.search(sel):
                continue
            for n in PX.findall(m.group(2)):
                vals.setdefault(float(n), 'components.css')
    # 2) preview 内联 <style>（只取该组件的规则，避免把同页别的组件的值算进来）
    pf = os.path.join(PREVIEW_DIR, 'component-%s.html' % slug)
    if os.path.exists(pf):
        t = open(pf, encoding='utf-8').read()
        blocks = '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', t, re.S))
        blocks = re.sub(r'/\*.*?\*/', '', blocks, flags=re.S)
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', blocks):
            sel = ' '.join(m.group(1).split())
            if not cls_pat.search(sel):
                continue
            for n in PX.findall(m.group(2)):
                vals.setdefault(float(n), 'preview:<style>')
        # 3) 内联 style=""
        for m in re.finditer(r'style="([^"]*)"', t):
            for n in PX.findall(m.group(1)):
                vals.setdefault(float(n), 'preview:inline-style')
        # 4) SVG 的 width/height 属性 —— 必收，否则「图标尺寸写在 svg 属性上」的组件
        #    （rate 星形、icon）会被判成「实现里没有该值」。
        #    首版只扫 CSS 与 style=""，导致把已改好的 rate 24px 仍报成缺失。
        for m in re.finditer(r'<svg\b[^>]*>', t):
            for n in re.findall(r'\b(?:width|height)="(\d+(?:\.\d+)?)"', m.group(0)):
                vals.setdefault(float(n), 'preview:svg-attr')
    return vals


def classify_dim(value_text):
    """判断契约里这个尺寸值描述的是哪种量。

    混在一起比会制造大量假阳性：`typography` 的 14/16/18 是**字号**，
    `tree` 的 32 是**行高**，`popover` 的 320 是 **max-width**，
    `result` 的 92 写着「约」。这些值「在实现里找不到」未必是缺陷。
    """
    v = str(value_text)
    if '约' in v or '≈' in v or '默认' in v or '自适应' in v or '由内容决定' in v:
        return 'approximate'
    if re.search(r'字号|font-?size', v, re.I):
        return 'font_size'
    if re.search(r'宽度|width', v, re.I):
        return 'width'
    if re.search(r'行高|高度|height', v, re.I):
        return 'height'
    if re.search(r'图标|icon', v, re.I):
        return 'icon'
    if re.search(r'间距|gap', v, re.I):
        return 'gap'
    return 'unknown'


def contract_px_by_size(slug):
    """契约 sizes[] → [(name, [px...], kind)]"""
    f = os.path.join(CONTRACT_DIR, slug + '.json')
    if not os.path.exists(f):
        return []
    d = json.load(open(f, encoding='utf-8'))
    out = []
    for s in d.get('sizes') or []:
        val = str(s.get('value', ''))
        nums = [float(x) for x in PX.findall(val)]
        if nums:
            out.append((s.get('name'), nums, classify_dim(val)))
    return out


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--strict', action='store_true')
    args = ap.parse_args(argv)

    slugs = []
    for fn in sorted(os.listdir(CONTRACT_DIR)):
        if fn.endswith('.json') and fn != 'index.json':
            slugs.append(fn[:-5])

    report = []
    for slug in slugs:
        claimed = contract_px_by_size(slug)
        if not claimed:
            continue
        impl = collect_impl_px(slug)
        if not impl:
            report.append({'slug': slug, 'level': 'no_impl',
                           'claimed': [[n, v, k] for n, v, k in claimed],
                           'missing': [v for _n, vs, _k in claimed for v in vs],
                           'impl_count': 0})
            continue
        all_claimed = [v for _n, vs, _k in claimed for v in vs]
        missing = [v for v in all_claimed if v not in impl]
        # 只有「精确的 height/width/icon」型尺寸才算可判定；approximate 与 font_size
        # 不参与 mismatch 定级（前者本就非字面值，后者与高度无关）。
        strict_vals = [v for _n, vs, k in claimed if k in ('height', 'width', 'icon', 'gap')
                       for v in vs]
        strict_missing = [v for v in strict_vals if v not in impl]
        row = {
            'slug': slug,
            'claimed': [[n, v, k] for n, v, k in claimed],
            'missing': missing,
            'strict_missing': strict_missing,
            'impl_sample': sorted(impl)[:12],
            'impl_count': len(impl),
        }
        if not missing:
            row['level'] = 'ok'
        elif strict_vals and len(strict_missing) == len(strict_vals):
            row['level'] = 'total_mismatch'
        elif not strict_vals:
            # 契约只描述了近似/字号，无法用「值是否存在」判断
            row['level'] = 'unverifiable'
        else:
            row['level'] = 'partial'
        report.append(row)

    stats = {}
    for r in report:
        stats[r['level']] = stats.get(r['level'], 0) + 1

    if args.json:
        print(json.dumps({'stats': stats, 'rows': report}, ensure_ascii=False, indent=2))
    else:
        print('== audit-geometry-parity ==')
        print('检查 %d 个声明了尺寸的组件' % len(report))
        print('  ok %d ｜ partial %d ｜ total_mismatch %d ｜ unverifiable %d ｜ no_impl %d'
              % (stats.get('ok', 0), stats.get('partial', 0),
                 stats.get('total_mismatch', 0), stats.get('unverifiable', 0),
                 stats.get('no_impl', 0)))

        bad = [r for r in report if r['level'] in ('total_mismatch', 'no_impl')]
        if bad:
            print('\n★ 契约的精确尺寸在实现里完全找不到 —— AI 照契约写必然错：')
            for r in bad:
                cl = ' / '.join('%s=%s[%s]' % (n, ','.join('%g' % v for v in vs), k)
                                for n, vs, k in r['claimed'])
                impl = ('实现里见到的值：%s' % ', '.join('%g' % v for v in r['impl_sample'])
                        if r['impl_sample'] else '实现里完全没有该组件的几何')
                print('  %-16s 契约 %s' % (r['slug'], cl))
                print('  %-16s %s' % ('', impl))

        part = [r for r in report if r['level'] == 'partial']
        if part:
            print('\n· 部分值对不上（可能由 padding/line-height 撑出，需人工确认）：%d 个'
                  % len(part))
            for r in part[:12]:
                print('  %-16s 缺 %s' % (r['slug'], ', '.join('%g' % v for v in r['missing'])))

    if args.strict and (stats.get('total_mismatch') or stats.get('no_impl')):
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))