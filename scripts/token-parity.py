#!/usr/bin/env python3
"""token-parity.py · 以 colors_and_type.css 为唯一值真源，校验/修复所有声明副本。

背景（2026-10-26 冗余盘点结论）：同一份 130 个亮色色板值此前手抄在 7 个文件里，
且无任何脚本守卫，已实测产生 --shadow2-down 三处异值、templates/_shared/tokens.css
缺 19 个变量等漂移。本脚本把「副本」变成「可验证缓存」。

值真源      ： colors_and_type.css      （唯一，不得由其它文件反推）
受控声明副本 ： tokens.md  CECoder-DESIGN.md  docs/CECoder-DESIGN.md
受控实现副本 ： templates/_shared/tokens.css
受控可视副本 ： tokens-visual.html  docs/CECoder-DESIGN.html
              （注意：这两个 HTML 只校验值覆盖面，**不回写**；改值后需手工同步，
                否则会出现「校验通过但页面仍是旧值」的假绿）
机器生成产物 ： design-tokens-projection.md  design-tokens.json   （由 scripts/gen-design-projection.py 产出）

用法：
    python3 scripts/token-parity.py                 # 只校验，报告漂移
    python3 scripts/token-parity.py --write         # 修复：CSS→副本（单向，绝不反向写 CSS）
    python3 scripts/token-parity.py --json          # 机器可读结果

安全边界：本脚本永不修改 colors_and_type.css；写入方向恒为 实现层 → 声明/模板副本。
"""
import json
import os
import re
import sys
import hashlib
import collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SSOT = 'colors_and_type.css'
MD_COPIES = ['tokens.md', 'CECoder-DESIGN.md', 'docs/CECoder-DESIGN.md']
CSS_COPY = 'templates/_shared/tokens.css'
VIEW_COPIES = ['tokens-visual.html', 'docs/CECoder-DESIGN.html']
TWIN_PAIR = ('CECoder-DESIGN.md', 'docs/CECoder-DESIGN.md')

PALETTES = ['cecoderblue', 'red', 'green', 'orange', 'yellow', 'gold', 'purple',
            'pinkpurple', 'magenta', 'cyan', 'blue', 'lime', 'gray']


def path(p):
    return os.path.join(ROOT, p)


def read(p):
    with open(path(p), encoding='utf-8') as fh:
        return fh.read()


def sha1(p):
    return hashlib.sha1(open(path(p), 'rb').read()).hexdigest()


# ---------- 1. 解析唯一真源 ----------
def parse_ssot():
    """返回 (light{name:(r,g,b)}, dark{name:(r,g,b)}, 其它 token 的原文值)"""
    raw = read(SSOT)
    cut = raw.rfind('暗色模式')
    light_txt, dark_txt = raw[:cut], raw[cut:]

    def grab(block):
        ch = {}
        other = {}
        for name, val in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;{}]+?)[;]', block):
            v = re.sub(r'\s+', ' ', val.strip())
            m = re.match(r'^(\d{1,3}), (\d{1,3}), (\d{1,3})$', v)
            if m:
                ch[name[2:]] = tuple(int(x) for x in m.groups())
            else:
                other[name[2:]] = v
        return ch, other

    lc, lo = grab(light_txt)
    dc, do = grab(dark_txt)
    return lc, dc, lo, do, raw


def hx(rgb):
    return '#%02X%02X%02X' % rgb


# ---------- 2. 声明副本中的色板矩阵定位（按行名替换 10 个 hex 格） ----------
ROW_PATTERNS = {
    'tokens.md': r'^\|\s*\*\*(%s)\b[^|]*\|\*((?:[^|]*\|){10})\s*$',
    'CECoder-DESIGN.md': r'^  (%s):\s*\[([^\]]*)\]\s*$',
    'docs/CECoder-DESIGN.md': r'^  (%s):\s*\[([^\]]*)\]\s*$',
    'tokens-visual.html': None,     # 可视副本只校验不重写（值散布在 style 内联）
    'docs/CECoder-DESIGN.html': None,
}


def check_matrix(fn, lc, text=None):
    """返回该文件里可核对的 (token, 副本值, 真源值) 差异列表。
    text 可传内存文本（--selftest 用），不传则读盘 —— 注入测试因此无需碰真实文件。"""
    diffs = []
    if text is None:
        text = read(fn)
    # 按色板行精确定位；可视副本（.html）只统计覆盖面
    if fn == 'tokens.md':
        # 严格限定在 §1.1 亮色表内；否则 §1.2 暗色 gray 行会被误判为亮色差异
        body = text
        if '### 1.1' in body and '### 1.2' in body:
            body = body.split('### 1.1', 1)[1].split('### 1.2', 1)[0]
        for line in body.splitlines():
            m = re.match(r'^\|\s*\*\*(%s)\b' % '|'.join(PALETTES), line)
            if not m:
                continue
            pal = m.group(1).lower()
            cells = re.findall(r'#[0-9A-Fa-f]{6}', line)
            for i, c in enumerate(cells[:10]):
                want = hx(lc[f'{pal}-{i+1}'])
                if c.upper() != want:
                    diffs.append((f'{pal}-{i+1}', c.upper(), want))
    elif fn in ('CECoder-DESIGN.md', 'docs/CECoder-DESIGN.md'):
        for line in text.splitlines():
            m = re.match(r'^  (%s):\s*\[([^\]]*)\]' % '|'.join(PALETTES), line)
            if not m:
                continue
            pal = m.group(1).lower()
            cells = [c.strip().strip('"').upper() for c in m.group(2).split(',')]
            for i, c in enumerate(cells[:10]):
                want = hx(lc[f'{pal}-{i+1}'])
                if c != want:
                    diffs.append((f'{pal}-{i+1}', c, want))
    else:  # 可视副本：只统计是否含全部权威值
        body = text.upper()
        missing = [k for k in (f'{p}-{i}' for p in PALETTES for i in range(1, 11))
                   if hx(lc[k]) not in body]
        diffs.append(('(coverage)', f'{130-len(missing)}/130 值在场', f'缺 {len(missing)} 个'))
    return diffs


def write_matrix(fn, lc):
    """单向：用 SSOT 覆盖 md 副本里的 130 个色板 hex"""
    text = read(fn)

    def sub_tokens(m):
        pal = m.group(1).lower()
        prefix = m.group(0)[:m.group(0).index('|', 1)]
        cells = [hx(lc[f'{pal}-{i+1}']) for i in range(10)]
        head = re.match(r'^\|\s*\*\*[^|]*\*\*', m.group(0)).group(0)
        return head + ' ' + ' | '.join(cells) + ' |'

    if fn == 'tokens.md':
        # 与 check_matrix 同样限定在 §1.1 亮色表内，防止把暗色 gray 行覆写成亮色值
        head, body, tail = '', text, ''
        if '### 1.1' in text and '### 1.2' in text:
            pre, rest = text.split('### 1.1', 1)
            mid, post = rest.split('### 1.2', 1)
            head, body, tail = pre + '### 1.1', mid, '### 1.2' + post
        pat = r'^\|\s*\*\*(%s)\s+[^*]*\*\*\s*((?:\|[^|]*){10})\|' % '|'.join(PALETTES)
        out = re.sub(pat, sub_tokens, body, flags=re.M)
        n = len(re.findall(pat, body, flags=re.M))
        out = head + out + tail
        changed = out != text
        if changed:
            open(path(fn), 'w', encoding='utf-8').write(out)
        return changed, n

    def sub_yaml(m):
        pal = m.group(1).lower()
        cells = ', '.join('"%s"' % hx(lc[f'{pal}-{i+1}']) for i in range(10))
        return '  %s: [%s]' % (m.group(1), cells)

    out = re.sub(r'^  (%s):\s*\[[^\]]*\]' % '|'.join(PALETTES), sub_yaml, text, flags=re.M)
    changed = out != text
    if changed:
        open(path(fn), 'w', encoding='utf-8').write(out)
    return changed, len(re.findall(r'^  (?:%s):' % '|'.join(PALETTES), text, re.M))


# ---------- 3. 具名 token 值核对（非色板：阴影/遮罩/圆角/间距/动效…） ----------
NAMED_WATCH = [
    'shadow-none', 'shadow-special', 'shadow1-down', 'shadow2-down', 'shadow3-down',
    'color-mask-bg', 'color-spin-layer-bg', 'color-tooltip-bg', 'color-menu-dark-bg',
    'color-menu-light-bg', 'color-menu-dark-hover',
    'border-radius-none', 'border-radius-small', 'border-radius-medium',
    'border-radius-large', 'border-radius-xl', 'border-radius-circle',
    'spacing-1', 'spacing-22', 'line-height-base', 'font-size-body-3', 'font-size-caption',
    'transition-duration-1', 'transition-duration-loading',
    'transition-timing-function-standard', 'transition-timing-function-spring',
    'z-index-affix', 'z-index-popup', 'z-index-modal', 'z-index-notification',
    'color-bg-1', 'color-text-1', 'color-border-2', 'color-secondary',
]


def norm(v):
    return re.sub(r'\s+', '', str(v)).lower()


def canon(v):
    """比较用归一：去 markdown 强调/反引号、去掉值后面的括注（如 `#1F1F1F (gray-10)`），
    但保留 rgba()/cubic-bezier() 这类函数本体，避免把真实差异抹平。"""
    s = str(v).strip().strip('`').replace('**', '').replace('`', '')
    s = re.sub(r'^(#\w{3,8}|\d*\.?\d+(?:px|em|rem|%|s|ms|deg)?)\s+\([^()]*\)$', r'\1', s)
    s = re.sub(r'^(rgb|rgba)\(([^()]*)\)\s+\([^()]*\)$', r'\1(\2)', s)
    s = re.sub(r'\s*,\s*', ',', s)
    return s.strip().lower()


def check_named(fn, lo, lc, text=None):
    """核对文档里以 `--token: value` 或表格形式声明的具名值（text 同 check_matrix）"""
    if text is None:
        text = read(fn)
    diffs = []
    for name in NAMED_WATCH:
        want = lo.get(name)
        if want is None:
            continue
        # 展开 rgb(var(--x)) 与 var(--x)
        for _ in range(3):
            m = re.match(r'^rgb\(var\(--([a-z0-9-]+)\)\)$', want)
            if m and m.group(1) in lc:
                want = hx(lc[m.group(1)])
                break
            m2 = re.match(r'^var\(--([a-z0-9-]+)\)$', want)
            if m2 and m2.group(1) in lo:
                want = lo[m2.group(1)]
                continue
            break
        # 结构式取值：只认真正承载取值的两种载体 ——
        #   (a) Markdown 表格行，且 token 名在首列；
        #   (b) YAML 键值行。
        # 早先靠正则宽松匹配，被自己写进散文里的 `center|up|down` 反引号片段
        # 误捕成「值 = up」，出现 6 条假差异，故改为按行切列。
        cands = []
        for line in text.splitlines():
            st = line.strip()
            if st.startswith('|'):
                cells = [c.strip().strip('`').strip() for c in st.strip('|').split('|')]
                if len(cells) >= 2 and cells[0].lstrip('-') == name:
                    cands.append(cells[1])
            else:
                my = re.match(r'^\s*%s:\s*"?([^",\n#]+?)"?\s*(?:#.*)?$' % re.escape(name), line)
                if my:
                    cands.append(my.group(1).strip())

        def looks_like_css_value(s):
            # 锚定已由 token 名完成，这里只需排除说明性文字：首轮实测出现过
            # 「端 / 令牌」这类误捕；同时必须放行 `0 8px 20px rgba(...)` 复合阴影值
            if not s or len(s) > 90:
                return False
            if re.search(r'[一-鿿→—※·（）]', s):
                return False
            return bool(re.search(r'[#a-z0-9]', s))

        found = next((c for c in cands if looks_like_css_value(c)), None)
        if found is None:
            continue
        # 文档允许写色板引用形式（如 `gray-2`）代替展开值，等价则不算差异
        probe = found
        mref = re.fullmatch(r'([a-z]+)-(\d{1,2})', found.strip().lower())
        if mref and mref.group(1) in lc and f'{mref.group(1)}-{mref.group(2)}' in lc:
            probe = hx(lc['%s-%s' % (mref.group(1), mref.group(2))])
        if canon(probe) != canon(want) and canon(probe) != canon(want).replace('#', ''):
            diffs.append((name, found, want))
    return diffs


def write_named(fn, diffs):
    """单向修复 md 副本里的具名值：仅在同时含 token 名与该错误值的行内替换"""
    if not diffs:
        return 0
    lines = read(fn).splitlines(True)
    n = 0
    for name, found, want in diffs:
        for i, ln in enumerate(lines):
            if (('--' + name) in ln or ('`%s`' % name) in ln or ('%s:' % name) in ln) and found in ln:
                lines[i] = ln.replace(found, want)
                n += 1
    open(path(fn), 'w', encoding='utf-8').write(''.join(lines))
    return n


# ---------- 4. 模板 token 副本：作用域感知的子集完整性 + 值一致 ----------
DARK_MARK = '暗色模式'


def split_scopes(text):
    """:root 段与暗色段分开取，避免亮色基准被暗色同名变量覆盖成假差异"""
    i = text.rfind(DARK_MARK)
    return (text[:i], text[i:]) if i > 0 else (text, '')


def scope_vars(text):
    return {n[2:]: re.sub(r'\s+', ' ', v.strip())
            for n, v in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;{}]+?)[;]', text)}


def css_scopes():
    """返回 (真源 root, 真源 dark, 副本 root, 副本 dark)"""
    sr, sd = split_scopes(read(SSOT))
    cr, cd = split_scopes(read(CSS_COPY))
    return scope_vars(sr), scope_vars(sd), scope_vars(cr), scope_vars(cd)


def check_css_copy():
    sr, sd, cr, cd = css_scopes()
    missing = sorted(set(sr) - set(cr))
    dmissing = sorted(set(sd) - set(cd))
    badval = sorted([(k, cr[k], sr[k]) for k in set(cr) & set(sr) if norm(cr[k]) != norm(sr[k])])
    dbad = sorted([(k, cd[k], sd[k]) for k in set(cd) & set(sd) if norm(cd[k]) != norm(sd[k])])
    # 真源已删除的变量若仍留在副本里，同样是漂移；不报出来就会成为藏污之处
    extra = sorted(set(cr) - set(sr))
    dextra = sorted(set(cd) - set(sd))
    return {'vars': len(cr) + len(cd), 'missing': missing, 'badval': badval,
            'dmissing': dmissing, 'dbadval': dbad,
            'extra_only_here': extra, 'dextra_only_here': dextra}


SENTINEL = '由 scripts/token-parity.py --write 从'
DARK_SEL = "body[cecoder-theme='dark'], [cecoder-theme='dark'] {"


def _fix_in(text, name, want):
    """只在给定的作用域切片内替换该变量的值"""
    return re.sub(r'(--%s\s*:\s*)[^;\n]+(;)' % re.escape(name),
                  lambda m: m.group(1) + want + m.group(2), text, count=1)


def _diff_against_ssot():
    """重新算一遍副本与真源的差。写入流程必须用它，而不是 main() 里的旧快照：
    先清 sentinel 块再按快照判断，会把上一轮补进来的变量清掉又不补回（实测丢过 27 个）。"""
    sr, sd, cr, cd = css_scopes()
    return {'missing': sorted(set(sr) - set(cr)), 'dmissing': sorted(set(sd) - set(cd)),
            'badval': [(k, cr[k], sr[k]) for k in set(cr) & set(sr) if norm(cr[k]) != norm(sr[k])],
            'dbadval': [(k, cd[k], sd[k]) for k in set(cd) & set(sd) if norm(cd[k]) != norm(sd[k])],
            'extra_only_here': sorted(set(cr) - set(sr)),
            'dextra_only_here': sorted(set(cd) - set(sd))}


def write_css_copy():
    """异值修复严格按作用域切片；缺失变量补回对应作用域；真源已退役的变量从副本摘除。
    （早期版本用全文 count=1 替换，会让暗色异值覆盖亮色基准，两次运行互相打架。）
    幂等：sentinel 块先清 **并落盘**，再从磁盘状态重算差集 —— 若在内存里清理却拿清理前
    的磁盘快照算差，会把上一轮补进来的变量清掉又不补回（实测先后丢过 27 个、33 个）。
    永不反向写 CSS 真源。"""
    sr, sd, _, _ = css_scopes()
    raw = read(CSS_COPY)
    stripped = re.sub(r'\n*:root \{\n/\* ── [^\n]*%s[\s\S]*?\n\}\n' % re.escape(SENTINEL), '\n', raw)
    stripped = re.sub(r'\n*%s\n/\* ── [^\n]*%s[\s\S]*?\n\}\n'
                      % (re.escape(DARK_SEL), re.escape(SENTINEL)), '\n', stripped)
    if stripped != raw:
        open(path(CSS_COPY), 'w', encoding='utf-8').write(stripped)
    rep = _diff_against_ssot()          # 基于已落盘的清理后状态
    raw = read(CSS_COPY)
    i = raw.rfind(DARK_MARK)
    i = raw.rfind('/*', 0, i) if i > 0 else len(raw)
    root_part, dark_part = raw[:i], raw[i:]
    fixes = 0
    for name, _c, want in rep['badval']:
        new = _fix_in(root_part, name, want)
        if new != root_part:
            root_part, fixes = new, fixes + 1
    for name, _c, want in rep['dbadval']:
        new = _fix_in(dark_part, name, want)
        if new != dark_part:
            dark_part, fixes = new, fixes + 1
    raw = root_part + dark_part
    pruned = 0
    for scope in ('extra_only_here', 'dextra_only_here'):
        for name in rep[scope]:
            new = re.sub(r'\s*--%s\s*:\s*[^;]+;' % re.escape(name), '', raw, count=1)
            if new != raw:
                raw, pruned = new, pruned + 1

    if rep['missing']:
        blk = ('\n\n:root {\n/* ── %d 个 :root 变量%s %s 单向补齐（勿手改；要改值请改 %s） ── */\n%s\n}\n'
               % (len(rep['missing']), SENTINEL, SSOT, SSOT,
                  '\n'.join('  %s: %s;' % ('--' + k, sr[k]) for k in rep['missing'])))
        j = raw.rfind(DARK_MARK)
        j = raw.rfind('/*', 0, j) if j > 0 else len(raw)
        raw = raw[:j] + blk + '\n' + raw[j:]
    if rep['dmissing']:
        raw += ('\n\n%s\n/* ── %d 个暗色变量%s %s 单向补齐（勿手改） ── */\n%s\n}\n'
                % (DARK_SEL, len(rep['dmissing']), SENTINEL, SSOT,
                   '\n'.join('  %s: %s;' % ('--' + k, sd[k]) for k in rep['dmissing'])))
    open(path(CSS_COPY), 'w', encoding='utf-8').write(raw)
    return fixes, len(rep['missing']) + len(rep['dmissing']), pruned


# ---------- 5. 主流程 ----------
def selftest():
    """两类用例固化：注入漂移必须报错 + 干净态必须 0 差异。
    全程用内存文本注入，不碰任何真实文件（check_matrix/check_named 均支持 text=）。"""
    fails = []

    def expect(cond, name):
        print(('  ✓ ' if cond else '  ✗ ') + name)
        if not cond:
            fails.append(name)

    lc, dc, lo, do, _ = parse_ssot()
    expect(len(lc) >= 130 and 'gray-10' in lc, '真源解析：亮色通道阶 ≥130 且含 gray-10')
    expect(len(dc) >= 130, '真源解析：暗色通道阶 ≥130')

    real = read('tokens.md')
    expect(check_matrix('tokens.md', lc, text=real) == [],
           'tokens.md 色板：干净态 0 差异')
    expect(check_named('tokens.md', lo, lc, text=real) == [],
           'tokens.md 具名值：干净态 0 差异')
    expect(check_named('CECoder-DESIGN.md', lo, lc) == [],
           'CECoder-DESIGN.md 具名值：干净态 0 差异')

    # 注入①：亮色表里改一个 hex（内存文本，不落盘）
    bad = real.replace(hx(lc['gray-1']), '#ABCDEF', 1)
    d = check_matrix('tokens.md', lc, text=bad)
    expect(any(x[0] == 'gray-1' and x[1] == '#ABCDEF' for x in d),
           '注入 gray-1 错值 → 必须报色板差异')
    # 注入②：复合阴影值换错（验证值校验器放行复合形态且能抓真错）
    bad2 = re.sub(r'(\|\s*`--shadow1-down`\s*\|\s*)[^|]+',
                  r'\g<1>0 9px 99px rgba(9,9,9,0.9) |', real, count=1)
    nd = check_named('tokens.md', lo, lc, text=bad2)
    expect(any(x[0] == 'shadow1-down' and '9px 99px' in x[1] for x in nd),
           '注入 shadow1-down 错值 → 必须报具名差异')
    # 注入③：把某行 hex 换成暗色值（历史上真实发生过的错位形态）
    bad3 = real.replace(hx(lc['lime-1']), hx(dc['lime-1']), 1)
    expect(len(check_matrix('tokens.md', lc, text=bad3)) == 1,
           '注入暗色值冒充亮色 → 恰好 1 条差异')

    expect(not fails, '全部用例通过')
    return 1 if fails else 0


def main():
    if '--selftest' in sys.argv:
        print('token-parity --selftest')
        return selftest()
    write = '--write' in sys.argv
    asjson = '--json' in sys.argv
    lc, dc, lo, do, _ = parse_ssot()
    res = {'ssot': SSOT, 'ssot_channel_tokens': len(lc), 'ssot_named_tokens': len(lo),
           'dark_channel_tokens': len(dc), 'checks': {}, 'repairs': {}}
    problems = 0

    for fn in MD_COPIES:
        d = check_matrix(fn, lc)
        nd = check_named(fn, lo, lc)
        res['checks'][fn] = {'palette_diffs': d, 'named_diffs': nd}
        problems += len(d) + len(nd)
        if write and d:
            changed, nn = write_matrix(fn, lc)
            res['repairs'][fn] = {'rewrote_palette_rows': changed, 'rows': nn}
        if write and nd:
            res['repairs'].setdefault(fn, {})['named_line_fixes'] = write_named(fn, nd)

    copy = check_css_copy()
    res['checks'][CSS_COPY] = copy
    ex = len(copy.get('extra_only_here', [])) + len(copy.get('dextra_only_here', []))
    problems += (len(copy['missing']) + len(copy['badval']) + len(copy['dmissing'])
                 + len(copy['dbadval']) + ex)
    if write and (copy['missing'] or copy['badval'] or copy['dmissing']
                  or copy['dbadval'] or ex):
        f, m, pr = write_css_copy()
        res['repairs'][CSS_COPY] = {'value_fixes': f, 'vars_appended': m, 'vars_pruned': pr}

    for fn in VIEW_COPIES:
        d = check_matrix(fn, lc)
        res['checks'][fn] = {'coverage': d}
        # 「缺 0 个」不是问题：早前的子串判断把满覆盖也算成差异，导致恒有 2 条
        for x in d:
            m = re.search(r'缺 (\d+) 个', x[2])
            if m and int(m.group(1)) > 0:
                problems += int(m.group(1))

    twin = sha1(TWIN_PAIR[0]) == sha1(TWIN_PAIR[1])
    if write and not twin:
        import shutil
        shutil.copyfile(path(TWIN_PAIR[0]), path(TWIN_PAIR[1]))
        res['repairs']['twin_docs'] = 'resynced from repo root'
        twin = True
    res['checks']['twin_docs_identical'] = twin
    # 只在修复之后按最终状态计数：早先「先 +1 再 -1」会在其它差异为 0 时输出 -1
    problems += 0 if twin else 1

    res['problems'] = problems
    if asjson:
        print(json.dumps(res, ensure_ascii=False, indent=1))
    else:
        print('值真源 %s：%d 个通道色板阶 + %d 个具名 token（暗色 %d 阶）'
              % (SSOT, len(lc), len(lo), len(dc)))
        for k, v in res['checks'].items():
            if k == 'twin_docs_identical':
                print(('  ✓ 双份规范副本字节一致' if v else '  ✗ 双份规范副本已发散') + '  ' + ' ↔ '.join(TWIN_PAIR))
                continue
            line = '  %s' % k
            if isinstance(v, dict):
                pd = v.get('palette_diffs') or []
                nd = v.get('named_diffs') or []
                ms = v.get('missing') or []
                bv = v.get('badval') or []
                dms = v.get('dmissing') or []
                dbv = v.get('dbadval') or []
                cov = v.get('coverage') or []
                if pd or nd:
                    line += '  ✗ 色板差异 %d / 具名差异 %d' % (len(pd), len(nd))
                    for x in (pd + nd)[:6]:
                        line += '\n      %s: 副本=%s 真源=%s' % x
                elif ms or bv or dms or dbv:
                    line += '  ✗ :root 缺 %d / 异值 %d；暗色缺 %d / 异值 %d' % (
                        len(ms), len(bv), len(dms), len(dbv))
                    for x in (bv + dbv)[:6]:
                        line += '\n      %s: 模板=%s 真源=%s' % x
                    if ms:
                        line += '\n      缺: ' + ', '.join('--' + m for m in ms[:20])
                elif cov:
                    line += '  ' + ' / '.join('%s=%s(真源 %s)' % x for x in cov)
                else:
                    line += '  ✓ 与真源一致'
            print(line)
        if res['repairs']:
            print('已修复:', json.dumps(res['repairs'], ensure_ascii=False))
        print('\n合计待处理差异: %d' % problems)
    return 1 if problems and not write else 0


if __name__ == '__main__':
    sys.exit(main())
