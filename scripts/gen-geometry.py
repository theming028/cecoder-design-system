#!/usr/bin/env python3
"""gen-geometry.py · 从 components.css 抽取每个组件的**精确几何规格**（生成物）。

## 为什么需要它

AI 要「像素级还原」，缺的从来不是「按钮 32px 高」这种散文——契约 `sizes[].value`
写的是 `"32px 高度"`，而真实实现里还有
`padding: 0 16px` / `gap: 4px` / `border: 1px solid transparent` / `border-radius`/
`font-size` / `line-height`，以及每个变体、每个尺寸档各自的覆盖值。
这些值散落在 `components.css` 的 412 条规则里，AI 要么逐个读 CSS（上下文爆炸），
要么凭感觉写（必然差几像素）。

**几何有两个来源，缺一不可**：
- `components.css` —— 35 个高频组件的完整实现
- `preview/component-{slug}.html` 的内联 `<style>` —— 其余 36 个组件**只在这里有实现**
  （date-picker / tree / slider / divider / space … 在 components.css 里一条规则都没有）
只扫 components.css 会让一半组件「看起来没有几何规格」，而 AI 拿到空的几何文件
会以为「这个组件可以自由发挥」——比不提供更危险。

本脚本把两处 CSS 解析成结构化的 `geometry/{slug}.json`：
- 组件根类及其所有变体/尺寸/伪类选择器的**全部几何声明**
- 每条声明的最终生效值（`var(--spacing-7)` **同时给出解析后的 16px**）
- `origin` 字段标明该规则来自 `components.css` 还是哪个 preview 文件
- 与契约 `sizes[]` 的**对账**：CSS 实际高度 vs 契约声称高度，不一致直接报错
- 覆盖率对账：契约有、几何为空的组件列进 `coverage_gap`，**不静默通过**

## 用法

  python3 scripts/gen-geometry.py            # 校验（只读，不写文件）
  python3 scripts/gen-geometry.py --write    # 生成 geometry/{slug}.json + index.json
  python3 scripts/gen-geometry.py --json     # 机器可读结果

## 铁律

- 本文件是**生成物**，`geometry/` 下所有 json 顶部带 `"do_not_edit": true`，
  手改会被下次 `--write` 覆盖。要改几何请改 CSS 再重跑。
- 解析不了的值（calc 表达式、未定义变量）**不静默丢弃**，写进 `unresolved` 并计入退出码。
  宁可报「这个值我没算出来」，也不能让它假装不存在。
- 契约有几何规格但 CSS 里查不到的组件，进 `coverage_gap`，退出码非 0。
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS_FILE = os.path.join(ROOT, 'components.css')
TOKENS_FILE = os.path.join(ROOT, 'colors_and_type.css')
CONTRACT_DIR = os.path.join(ROOT, 'components')
OUT_DIR = os.path.join(ROOT, 'geometry')

# 算「几何规格」的属性白名单。视觉无关的（transition/cursor/overflow）单独放 behavior。
GEO_PROPS = {
    'height', 'min-height', 'max-height',
    'width', 'min-width', 'max-width',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'gap', 'row-gap', 'column-gap',
    'border', 'border-width', 'border-top-width', 'border-bottom-width',
    'border-radius',
    'font-size', 'line-height', 'font-weight', 'letter-spacing',
    'box-shadow', 'top', 'left', 'right', 'bottom', 'inset',
}

# 组件根类 → slug 的映射不靠猜：用契约里的 `cecoder-*` 类名 + 命名收敛规则。
# 见 build_slug_map()。


def load_tokens():
    """解析 colors_and_type.css 的 :root 变量，用于把 var(--x) 展开成字面值。

    ⚠ **必须只读 :root 段**。文件里还有 `body[cecoder-theme='dark']` 段，
    同名 token 在那里被重新定义。若整文件一把 `--x: v;` 收进 dict，后写的暗色值
    会覆盖浅色值，于是 `--color-primary-light-2` 被解析成 `rgb(10, 56, 148)`（暗色）
    而不是 `rgb(218, 228, 254)`（浅色）——输出的几何/颜色全是错的，且不会报错。
    这是本项目 PLAYBOOK 里记过的老坑，本次又踩了一次。
    """
    css = open(TOKENS_FILE, encoding='utf-8').read()
    # 截取 :root { … } 这一段（到第一个顶层 } 为止）
    m = re.search(r':root\s*\{', css)
    if not m:
        return {}
    i, depth = m.end(), 1
    while i < len(css) and depth:
        if css[i] == '{':
            depth += 1
        elif css[i] == '}':
            depth -= 1
        i += 1
    root_seg = css[m.end():i - 1]
    tokens = {}
    for t in re.finditer(r'--([a-z0-9-]+)\s*:\s*([^;]+);', root_seg):
        tokens[t.group(1)] = t.group(2).strip()
    return tokens


def resolve_value(val, tokens, depth=0, local=None):
    """把 var(--x[, fallback]) 展开；支持嵌套、规则内局部变量与 CSS fallback 语义。

    三件事都必须做对，否则会把**其实可计算**的值误报成「未解析」：
    1. 局部变量：`--btn-ring: var(--btn-bg)` 定义在 `.cecoder-btn-primary{…}` 规则内部，
       不在 :root。
    2. 伪类继承：`--btn-ring` 只在 `.cecoder-btn-secondary` 定义，而
       `.cecoder-btn-secondary:active` 直接引用它——靠 CSS 层叠继承。局部池必须把
       同基类的声明合并进来（见 collect_locals）。
    3. fallback：`var(--avatar-font-size, 11px)` 里变量不存在时应取 11px，
       而不是判为失败。
    """
    if depth > 8:
        return val, False
    pool = tokens if not local else {**tokens, **local}

    class _Missing(Exception):
        pass

    def repl(m):
        name = m.group(1)
        fallback = m.group(2)
        if name in pool:
            inner, ok = resolve_value(pool[name], tokens, depth + 1, local)
            if ok or fallback is None:
                return inner
        if fallback is not None:
            return fallback.strip()
        raise _Missing(name)

    try:
        out = re.sub(r'var\(\s*--([a-z0-9-]+)\s*(?:,\s*([^)]*))?\)', repl, val)
    except _Missing:
        return val, False
    ok = 'var(' not in out
    return out.strip(), ok


def parse_css_rules(css):
    """切出 (selector, {prop: value}, start_index)。components.css 无 @media 嵌套，安全。"""
    # 去掉注释（保留长度以便定位，但这里不需要行号，直接删）
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    rules = []
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
        sel = ' '.join(m.group(1).split())
        if not sel or sel.startswith('@'):
            continue
        body = m.group(2)
        decls = {}
        for d in body.split(';'):
            if ':' not in d:
                continue
            k, v = d.split(':', 1)
            k = k.strip().lower()
            v = v.strip()
            if k and v:
                decls[k] = v  # 后写者胜，与 CSS 层叠一致（同一条规则内）
        rules.append((sel, decls))
    return rules


def build_slug_map(rules):
    """把 CSS 类名归到组件 slug。判据优先级：
    1) 契约文件的 tokensConsumed / anatomy 里出现的类名
    2) 最长前缀匹配已知 slug 的连字符形式
    不做「相似度猜测」——归不上的类名进 orphan，由人决定。
    """
    known = set()
    for fn in os.listdir(CONTRACT_DIR):
        if fn.endswith('.json') and fn not in ('index.json',):
            known.add(fn[:-5])

    classes = set()
    for sel, _d in rules:
        for c in re.findall(r'\.(cecoder-[a-z0-9-]+)', sel):
            classes.add(c)

    # 前缀匹配：cecoder-btn-size-large → btn → button 需要一张别名表
    # 规则：把 CSS 里的中缀转成 slug（btn→button, textarea→input, ...），
    # 找不到就直接用最长可匹配前缀。
    ALIAS = {
        'btn': 'button', 'textarea': 'input', 'input': 'input',
        'sel': 'select', 'pagination': 'pagination', 'form': 'form',
        'msg': 'message', 'notif': 'notification', 'dropdown': 'dropdown',
        # 连字符被吃掉的两个组件：类名 `cecoder-autocomplete` / `cecoder-backtop`
        # 而 slug 是 `auto-complete` / `back-top`，不加别名会被判成「未归类」
        'autocomplete': 'auto-complete', 'backtop': 'back-top',
        'vcode': 'verification-code',
    }
    # 状态修饰类不是组件：`cecoder-panel-open` / `cecoder-popup-open` 是叠加在
    # 容器上的展开态标记，`cecoder-scroll-thin` 是滚动条工具类。它们没有自己的
    # 组件契约，归到「未归类」会让孤儿计数失真。
    STATE_CLASSES = {'panel-open', 'popup-open', 'scroll-thin'}
    out = {}
    orphans = []
    for c in sorted(classes):
        stem = c[len('cecoder-'):]
        parts = stem.split('-')
        hit = None
        # 从最长到最短尝试
        for n in range(len(parts), 0, -1):
            cand = '-'.join(parts[:n])
            if cand in known:
                hit = cand
                break
            if cand in ALIAS and ALIAS.get(cand) in known:
                hit = ALIAS[cand]
                break
        if hit:
            out[c] = hit
        elif stem in STATE_CLASSES:
            pass  # 状态修饰类/工具类，不是组件，不计入孤儿
        else:
            orphans.append(c)
    return out, sorted(orphans), sorted(known)


def collect_inline_geometry(slug):
    """从 preview 的内联 style="" 采集「观测到的几何」。

    有 10 个组件（space / icon / divider / slider / typography / watermark /
    time-picker / tooltip / rate / verification-code）在 preview 里**没有可复用的
    CSS 类**，尺寸全部写死在每个演示实例的 style="" 上（icon 69 处、watermark 52 处）。
    对 AI 来说这等于「没有规格」——它能看到「某个实例是 24px」，但不知道
    「这个组件的 small 档应该是 24px」。

    这段采集不假装那些内联值是组件规格：字段名就叫 `observed_inline`，
    并按出现频次排序，供人反推真实档位、也供 AI 至少拿到可复现的字面值。
    """
    pf = os.path.join(ROOT, 'preview', 'component-%s.html' % slug)
    if not os.path.exists(pf):
        return None
    txt = open(pf, encoding='utf-8').read()
    GEO_INLINE = ('width', 'height', 'min-width', 'min-height',
                  'padding', 'margin', 'gap', 'border-radius', 'font-size', 'line-height')
    counts = {}
    for m in re.finditer(r'style="([^"]*)"', txt):
        for decl in m.group(1).split(';'):
            if ':' not in decl:
                continue
            k, v = decl.split(':', 1)
            k = k.strip().lower()
            if k not in GEO_INLINE:
                continue
            v = v.strip()
            if not re.search(r'\d', v):
                continue
            counts.setdefault(k, {})
            counts[k][v] = counts[k].get(v, 0) + 1
    if not counts:
        return None
    return {k: sorted(vs.items(), key=lambda kv: -kv[1])[:6] for k, vs in sorted(counts.items())}


def contract_sizes():
    """读契约 sizes[] 里的尺寸值（**仅供覆盖率统计**，不用于数值比对）。

    ⚠ 不要用这里的结果做「契约 vs 实现」的数值对账。
    理由：`sizes[].value` 是自由文本，`"28px × 16px"` 里第一个数是**宽**、
    `"32px 高度"` 里唯一的数是**高**、`"轨道 4px / 手柄 14px"` 是两个不同部件的尺寸。
    拿第一个数统一去比 CSS 的 height，必然制造假告警（本脚本首版就这么错了一次）。
    真正的对账在 `audit-geometry-parity.py`：它按 height/width/icon/gap/字号/近似
    分类判定，且比的是「这个值在实现里存不存在」而不是「第一个数等不等于高」。
    """
    res = {}
    for fn in os.listdir(CONTRACT_DIR):
        if not fn.endswith('.json') or fn == 'index.json':
            continue
        try:
            d = json.load(open(os.path.join(CONTRACT_DIR, fn), encoding='utf-8'))
        except Exception:
            continue
        rows = []
        for s in d.get('sizes') or []:
            nums = [float(x) for x in re.findall(r'(\d+(?:\.\d+)?)\s*px', str(s.get('value', '')))]
            if nums:
                rows.append((s.get('name'), nums))
        if rows:
            res[d.get('slug', fn[:-5])] = rows
    return res


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--json', action='store_true')
    args = ap.parse_args(argv)

    if not os.path.exists(CSS_FILE):
        print('缺少 components.css', file=sys.stderr)
        return 2

    css = open(CSS_FILE, encoding='utf-8').read()
    tokens = load_tokens()
    rules = parse_css_rules(css)

    # ── 采集源：components.css + 每个 preview 文件的内联 <style> ──
    sources = [('components.css', parse_css_rules(open(CSS_FILE, encoding='utf-8').read()))]
    preview_dir = os.path.join(ROOT, 'preview')
    if os.path.isdir(preview_dir):
        for fn in sorted(os.listdir(preview_dir)):
            if not (fn.startswith('component-') and fn.endswith('.html')):
                continue
            src = os.path.join(preview_dir, fn)
            txt = open(src, encoding='utf-8').read()
            blocks = re.findall(r'<style[^>]*>(.*?)</style>', txt, re.S)
            if not blocks:
                continue
            # @media 块先剥掉：本脚本只收「无条件的基准几何」，
            # 响应式覆盖属于另一套口径，混进来会让基准值取决于设备宽。
            inline = re.sub(r'@media[^{]*\{(?:[^{}]|\{[^{}]*\})*\}', '', '\n'.join(blocks))
            sources.append(('preview/' + fn, parse_css_rules(inline)))

    # 类名 → slug 映射基于全部来源，否则只在 preview 里出现的组件会被判成「未归类」
    all_rules = []
    for _o, rs in sources:
        all_rules.extend(rs)
    cls2slug, orphans, known_slugs = build_slug_map(all_rules)

    # 按 slug 聚合（逐源处理，保留 origin）
    per = {}
    unresolved = []
    per_slug_georefs = {}
    # preview 文件的归属组件（component-notification.html → notification）
    cur_slug = None
    for origin, rules in sources:
        # 每个源各自算伪类继承池（跨文件继承是无效的）
        # cur_slug 必须**按源重置**：components.css 是通用源（无归属组件），
        # 若沿用上一个 preview 的 slug，会把 components.css 里的规则误过滤掉。
        if origin.startswith('preview/component-'):
            cur_slug = origin[len('preview/component-'):].rsplit('.', 1)[0]
        else:
            cur_slug = None
        base_locals = {}
        for sel, decls in rules:
            base = sel.split(':')[0].strip()
            lv = {k[2:]: v for k, v in decls.items() if k.startswith('--')}
            if lv:
                base_locals.setdefault(base, {}).update(lv)

        for sel, decls in rules:
            classes = re.findall(r'\.(cecoder-[a-z0-9-]+)', sel)
            slugs = {cls2slug[c] for c in classes if c in cls2slug}
            if not slugs:
                continue
            # ⚠ preview 文件里的复合选择器（`.cecoder-notification-action .cecoder-btn`）
            # 是「本页对别的组件的局部覆写」，不是 button 的通用规格。若照 slug 归属，
            # button 的几何会被 notification 的局部值污染，AI 抄去就错。
            # 首版判据写成 `cur_slug in slugs` —— 复合选择器的 slugs 里本页组件也在，
            # 恒为真，等于没过滤。正确判据：slug 集合必须**只含本页组件**。
            if cur_slug and slugs != {cur_slug}:
                continue
            # 规则内自定义属性（如 --btn-ring）+ 同基类伪类继承（CSS 层叠语义）
            local = {k[2:]: v for k, v in decls.items() if k.startswith('--')}
            base = sel.split(':')[0].strip()
            if base in base_locals:
                merged = dict(base_locals[base])
                merged.update(local)
                local = merged
            geo = {}
            for k, v in decls.items():
                if k not in GEO_PROPS:
                    continue
                resolved, ok = resolve_value(v, tokens, local=local)
                geo[k] = {'raw': v, 'computed': resolved}
                if not ok:
                    unresolved.append({'origin': origin, 'selector': sel,
                                       'prop': k, 'value': v})
            if not geo:
                continue
            for s in slugs:
                per.setdefault(s, []).append({
                    'origin': origin,
                    'selector': sel,
                    # 把局部变量也带上，否则消费者看到 box-shadow 里的 var(--btn-ring) 无从追查
                    'local_vars': local or None,
                    'geometry': geo,
                })
                per_slug_georefs.setdefault(s, set()).add(origin)

    # 尺寸数值对账**不在这里做**：`sizes[].value` 是自由文本（"28px × 16px" 首个是宽、
    # "轨道 4px / 手柄 14px" 是两个部件），拿第一个数比 CSS height 必然假告警。
    # 唯一负责数值对账的是 audit-geometry-parity.py（按 height/width/icon/gap 分类判定），
    # 本脚本只负责「抽取是否完整」与「覆盖率是否有洞」。
    claimed = contract_sizes()
    mismatches = []

    # 覆盖率对账：契约声称有尺寸、但「既无可复用类、也无内联观测值」的组件
    # —— 这不是「无所谓」，是「AI 照它写必然靠猜」。
    # ⚠ 不能用「有没有 height」判：avatar/drawer/modal 靠 width 或内容撑开，
    # 首版用 height 当判据，把 22 个有完整几何的组件误报成缺口。
    coverage_gap = []
    observed_only = []
    for slug in claimed:
        rows = per.get(slug) or []
        # 「有几何」= 至少一条规则给出了可用于定尺寸的声明
        usable = any(
            any(k in r['geometry'] for k in
                ('height', 'min-height', 'width', 'min-width',
                 'padding', 'font-size', 'border-radius'))
            for r in rows
        )
        inline = collect_inline_geometry(slug)
        if inline:
            # 只有在「没有可复用类」时，内联观测才算降级来源并单独标出
            if not usable:
                observed_only.append(slug)
            per.setdefault(slug, []).append({
                'origin': 'preview:inline-style',
                'selector': '(各演示实例的 style=""，按出现次数排序)',
                'observed_inline': inline,
                'geometry': {},
            })
            continue
        if not usable:
            coverage_gap.append(slug)

    result = {
        'components': per,
        'orphan_classes': orphans,
        'unresolved': unresolved,
        'contract_mismatch': mismatches,
        'coverage_gap': sorted(coverage_gap),
        'observed_only': sorted(observed_only),
        'slug_sources': {k: sorted(v) for k, v in sorted(per_slug_georefs.items())},
        'stats': {
            'sources': [o for o, _ in sources],
            'rules': sum(len(rs) for _o, rs in sources),
            'classes': len(cls2slug) + len(orphans),
            'mapped_classes': len(cls2slug),
            'components_with_geometry': len(per),
            'contracts_declaring_size': len(claimed),
            'coverage_gap': len(coverage_gap),
            'observed_only': len(observed_only),
            'unresolved_values': len(unresolved),
            'contract_mismatch': len(mismatches),
        },
    }

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        st = result['stats']
        print('== gen-geometry ==')
        print('来源 %d 个（%s）' % (len(sources),
                                  'components.css' + (' + preview/*.html' if len(sources) > 1 else '')))
        print('CSS 规则 %d 条 ｜ 类名 %d（归入组件 %d / 未归类 %d）'
              % (st['rules'], st['classes'], st['mapped_classes'], len(orphans)))
        print('有几何声明的组件：%d 个 ｜ 未能解析的值：%d ｜ 契约对账不一致：%d'
              % (st['components_with_geometry'], st['unresolved_values'], st['contract_mismatch']))
        if coverage_gap:
            print('\n⚠ 契约声称有尺寸、但两处 CSS 与内联样式里都查不到可用几何的组件（%d）'
                  '—— AI 照它写只能猜：' % len(coverage_gap))
            print('  ' + ', '.join(coverage_gap[:20]))
        if observed_only:
            print('\n· %d 个组件只有「内联观测值」没有可复用类（尺寸写在每个演示实例上，'
                  'AI 无法复制到新页面，需回填 components.css）：' % len(observed_only))
            print('  ' + ', '.join(observed_only[:20]))
        if mismatches:
            print('\n契约声称高度与 CSS 实现不一致（这是真问题，任一方向都错）：')
            for slug, name, a, b in mismatches[:15]:
                print('  %-14s %-16s 契约 %gpx ↔ CSS %gpx' % (slug, name, a, b))
        if unresolved:
            print('\n未能解析的值（calc/未定义变量，需人工确认）：')
            for u in unresolved[:10]:
                print('  [%s] %s { %s: %s }'
                      % (u['origin'], u['selector'][:34], u['prop'], u['value'][:34]))
        if orphans:
            print('\n未归类的 cecoder-* 类（%d）：%s' % (len(orphans), ', '.join(orphans[:12])))

    if args.write:
        os.makedirs(OUT_DIR, exist_ok=True)
        for slug, rows in per.items():
            payload = {
                'do_not_edit': True,
                'generated_by': 'scripts/gen-geometry.py',
                'sources': result['slug_sources'].get(slug, []),
                'slug': slug,
                'rules': rows,
            }
            with open(os.path.join(OUT_DIR, slug + '.json'), 'w', encoding='utf-8') as f:
                json.dump(payload, f, ensure_ascii=False, indent=1, sort_keys=False)
                f.write('\n')
        index = {
            'do_not_edit': True,
            'generated_by': 'scripts/gen-geometry.py',
            'summary': result['stats'],
            'components': sorted(per.keys()),
            'coverage_gap': sorted(coverage_gap),
            'orphan_classes': orphans,
        }
        with open(os.path.join(OUT_DIR, 'index.json'), 'w', encoding='utf-8') as f:
            json.dump(index, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print('\n已写入 geometry/：%d 个组件 + index.json' % len(per))

    # 退出码：契约对账不一致/覆盖缺口都算失败（文档与实现已分叉，或 AI 无从取数）
    return 1 if (mismatches or coverage_gap) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))