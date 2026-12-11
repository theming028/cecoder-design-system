#!/usr/bin/env python3
"""rule-lint.py · 把规范里「无机判」的硬性条文落成静态检查（v1）。

设计口径：
- 只读不改。分级沿用 preview-audit.py 的 P0/P1/P2 语义（阻断/P1/P2 建议）。
- 目标默认是**生成的页面**（templates/*/index.html、dsl/output/*.html），不是
  preview/component-*.html —— 单组件模板对「页面级组合规则」天然不适用；
  单组件模板仍由 preview-audit.py 管辖。
- 对比度带「已知例外清单」（来源：CECoder-DESIGN.md §2.5 / Known Gaps #8：
  text-3、primary/danger/success/warning 白字为体系已知低对比例外），
  未知违例才升级 P1 —— 避免首扫满屏红淹没真问题。

对应条文（可追溯）：
  patterns.md §9.1 混用旧版 class            -> mixed_legacy_class        P0
  patterns.md §9.4 页面超过一个 primary 按钮  -> multiple_primary_buttons   P1
  patterns.md §9.2 表格单元格堆叠 >2 主操作   -> table_cell_action_overflow P1
  patterns.md §9.3 弹窗套弹窗超过两层         -> nested_overlay_overflow    P1
  patterns.md §9.5 自定义 div 模拟组件        -> custom_component_simulacrum P2
  tokens.md §10 R-2 间距不写魔法数字          -> spacing_off_grid(P1)/spacing_not_token(P2)
  craft.md「transition 必须显式指定(不依赖 all)」-> transition_all          P1
  a11y.md §1 对比度 4.5:1 / 3:1              -> contrast_fail(P1) / contrast_known_exception(P2)
  a11y.md §4 焦点环不得移除                  -> focus_ring_removed         P1
  a11y.md §3 表单控件无障碍命名              -> missing_aria_label         P2
"""
import json
from collections import Counter
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SSOT = os.path.join(ROOT, 'colors_and_type.css')

DEFAULT_TARGETS = ['templates/*/index.html', 'dsl/output/*.html']

# patterns.md §9.1 点名的旧版 class；出现即与 cecoder-* 判混用
LEGACY_CLASSES = {'btn', 'data-table', 'form-item', 'modal', 'tag', 'table', 'input'}

# 已知低对比例外（来源见模块 docstring）。键为 (fg, bg) 的 token 归一化对。
KNOWN_CONTRAST_EXCEPTIONS = {
    ('color-text-3', 'bg'),                      # text-3 灰字做说明文字
    ('white', 'color-primary-6'),                # 主按钮白字 4.36:1
    ('white', 'color-danger-6'),
    ('white', 'color-success-6'),
    ('white', 'color-warning-6'),
    ('color-text-4', 'bg'),                      # 禁用态（1.4.3 豁免）
}
# HTML void 元素：只有开始标签，若入栈会破坏 endtag 配对
VOID_ELEMENTS = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
                 'link', 'meta', 'param', 'source', 'track', 'wbr'}
# 弹层容器=组件类名精确匹配：cecoder-drawer-content/header 等部件类
# 曾因 startswith 前缀误吞而虚报嵌套深度（mobile.html 实测抓到）
OVERLAY_CONTAINER_CLASSES = {'cecoder-modal', 'cecoder-drawer'}

# ---- 纠偏指路（AI 消费层 2026-11-08）----
# 护栏过去只报「违规是什么」，AI 收到后仍不知道该改成什么；此处为高频 code 附「下一步命令」。
GUIDANCE_MAP = {
    'contrast_fail': '颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<文字层级/hover/分割线>"；'
                     '层级规则见 tokens.md §2 与 design-tokens-projection.md 长表',
    'spacing_off_grid': '间距取 --spacing-N 档位（2px 步进）：python3 scripts/asset-lookup.py --token "间距 <px>px 附近档位"',
    'spacing_not_token': '改用 var(--spacing-*)：档位含义查 python3 scripts/asset-lookup.py --token "间距"',
    'custom_component_simulacrum': '疑似自造官方组件：先 python3 scripts/asset-lookup.py "<元素中文措辞>" 命中契约，'
                                   '再从 preview/component-{slug}.html 的 @copyable 区复制',
    'orphan_cecoder_class': '该 cecoder-* 类名系统里没有出处：python3 scripts/asset-lookup.py "<元素中文措辞>" 找真组件与模板；确需新形态先补契约，不得自造 class',
    'mixed_legacy_class': '类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约 class',
    'multiple_primary_buttons': '每屏仅一个主操作：降级其余为 secondary/outline/text（见 components/button.json usage）',
    'focus_ring_removed': '焦点环配色走 --color-primary-6（见 a11y.md §2）',
    'forbidden_shape_capsule': '契约明令禁止胶囊/额外 shape：python3 scripts/asset-lookup.py --semantics button '
                               '看 anti_patterns「为还原设计稿新增圆形+全圆角 shape」；改用契约已有变体',
    'forbidden_shape_radius': '该圆角契约未实现：python3 scripts/asset-lookup.py --semantics <slug> 查变体；'
                              '圆角只用 --border-radius-small/medium/large（2/4/8px）',
    'native_button_selfdrawn': '按钮禁自绘（r90 起全局强制）：改挂 cecoder-btn + 变体类；'
                               '先 python3 scripts/asset-lookup.py --semantics button 看契约变体与 anti_patterns',
    'form_control_unlabeled': '每个表单控件必须有 label 或 aria-label（占位符不算）：'
                              '见 a11y.md §3；查 python3 scripts/asset-lookup.py --semantics input',
    'overlay_missing_esc': '弹层三要素之一：补 Esc 关闭逻辑（a11y.md §4）',
    'overlay_missing_focus_trap': '弹层三要素之一：补焦点锁定（a11y.md §4）',
    'table_cell_action_overflow': '单元格操作不超过 3 个，超出收进 Dropdown：'
                                  'python3 scripts/asset-lookup.py --semantics dropdown',
    'tabs_too_many': '页签上限 7 个（semantics/tabs.json）：超出改用 Dropdown「更多」收纳或分页；'
                     'python3 scripts/asset-lookup.py --semantics tabs',
    'table_selection_without_header': '表格有行选择时表头必须有全选 checkbox（含半选态）：'
                                      'python3 scripts/asset-lookup.py --semantics table',
    'semantics_card_unreadable': '该语义卡 JSON 已损坏，其 lint 约束本轮失效：'
                                 'python3 scripts/gen-semantics.py --check 看具体报错',
    'modal_danger_as_primary': '危险操作应是弹窗里唯一醒目的按钮：删掉 primary，'
                               '只留 danger；python3 scripts/asset-lookup.py --semantics modal',
    'card_multiple_primary': '一张卡只留一个主操作，其余降为 secondary/text：'
                             'python3 scripts/asset-lookup.py --semantics card',
    'card_nest_too_deep': '卡片不嵌套超过两层：内层改用分割线或区块标题，'
                          'python3 scripts/asset-lookup.py --semantics card',
}
_HEX_RE = re.compile(r'#[0-9a-fA-F]{3,6}\b')


def guide(code, message=''):
    g = GUIDANCE_MAP.get(code)
    if g is None:
        return None
    hx = _HEX_RE.search(message or '')
    if hx:
        g += '；若该色就是设计稿取样值：python3 scripts/asset-lookup.py --hex %s' % hx.group(0)
    return g


# ---- 孤儿 cecoder-* 类名（AI 臆造 DS 类名的机器捕获，2026-11-08）----
# 出处 = 设计系统自己的样式资产；页面内自写 <style> 不算出处（那正是被臆造补写的样式）。
_UNIVERSE_FILES = ['components.css', 'colors_and_type.css', 'scripts/yq-build.py',
                   'task-list-self-contained.html']
_UNIVERSE_GLOBS = ['templates/**/*.css', 'templates/**/*.html', 'preview/*.html',
                   'dsl/output/*.html', 'docs/*.css']
_CLASS_UNIVERSE = None


def class_universe():
    global _CLASS_UNIVERSE
    if _CLASS_UNIVERSE is None:
        import glob as _g
        s = set()
        paths = [os.path.join(ROOT, f) for f in _UNIVERSE_FILES]
        for pat in _UNIVERSE_GLOBS:
            paths += _g.glob(os.path.join(ROOT, pat), recursive=True)
        for fp in paths:
            try:
                with open(fp, encoding='utf-8', errors='ignore') as fh:
                    s.update(re.findall(r'\.([a-zA-Z][\w-]*)', fh.read()))
            except Exception:
                pass
        _CLASS_UNIVERSE = s
    return _CLASS_UNIVERSE


def check_orphan_classes(class_lines, fname, findings):
    """class 属性里出现的 cecoder-* 类名必须在 DS 样式资产里有出处。

    数据源用 HTMLParser 已解析出的 class_lines（只含标签属性，天然排除
    <script> 里的 JS 拼接串——正则版实测把 `cecoder-checkbox'+(checked?` 当成类名）。
    页面自己 <style> 里补写的类名不算出处：臆造 DS 类名并自配样式，渲染结果与系统无关。
    """
    import difflib
    uni = class_universe()
    seen = {}
    for ln, cls in class_lines:
        for c in cls:
            if c.startswith('cecoder-') and c not in uni and c not in seen:
                seen[c] = ln
    for c, ln in sorted(seen.items(), key=lambda kv: kv[1]):
        near = difflib.get_close_matches(c, uni, n=3, cutoff=0.62)
        findings.append(('P1', 'orphan_cecoder_class', fname, ln,
                         '类名 .%s 在 DS 样式资产中查无出处（疑似臆造 cecoder-* 类）｜候选真名: %s'
                         % (c, ', '.join('.' + n for n in near) if near else '无（系统未提供该形态）')))


def p(*a):
    return os.path.join(ROOT, *a)


def load_palette():
    """从值真源读 token -> (#hex)，供对比度计算。返回 (light, dark) 两张表。"""
    raw = open(SSOT, encoding='utf-8').read()
    cut = raw.rfind('暗色模式')
    cut = raw.rfind('/*', 0, cut) if cut > 0 else len(raw)
    out = []
    for scope in (raw[:cut], raw[cut:]):
        table = {}
        for name, val in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;{}]+?)[;]', scope):
            v = re.sub(r'\s+', '', val)
            m = re.match(r'^(\d{1,3}),(\d{1,3}),(\d{1,3})$', v)
            if m:
                table[name[2:]] = '#%02X%02X%02X' % tuple(map(int, m.groups()))
                continue
            mv = re.match(r'^rgb\(var\(--([a-z0-9-]+)\)\)$', v)
            if mv and '--' + mv.group(1) in table:
                table[name[2:]] = table['--' + mv.group(1)]
                continue
            if v.startswith('#'):
                table[name[2:]] = v
        out.append(table)
    return out[0], out[1]


def lum(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(fg, bg):
    a, b = lum(fg), lum(bg)
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


class PageParser(HTMLParser):
    """收集：style 块/内联样式、class 序列、按钮/弹层/表格结构与行号。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.style_blocks = []          # (line, css_text)
        self.inline_styles = []         # (line, style_text, tag)
        self.class_lines = []           # (line, [class, ...])
        self.overlays = []              # (line, kind, depth)
        self.buttons = []               # (line, classlist, overlay_depth, cell_seq)
        self.form_controls = []         # (line, tag, attrs)
        self.depth_overlay = 0
        self.elem_stack = []            # (tag, is_overlay)：精确回退，深度不会只增不减
        self.elems = []                 # 对比度推演用：{tag,classes,inline,parent}
        self.cell_seq = 0               # 每进入一个 td/th 自增，用于「每格操作数」统计
        self.in_table = 0               # cecoder-table 嵌套计数
        self.hidden_depth = 0           # [hidden] 子树计数：不可见主按钮不计入页面 CTA
        self.in_style = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        line = self.getpos()[0]
        cls = (a.get('class') or '').split()
        if tag == 'style':
            self.in_style = line
        if a.get('style'):
            self.inline_styles.append((line, a['style'], tag))
        if cls:
            self.class_lines.append((line, cls))
        low = [c.lower() for c in cls]
        is_overlay = any(c in OVERLAY_CONTAINER_CLASSES for c in low)
        if is_overlay:
            self.depth_overlay += 1
            self.overlays.append((line, 'open', self.depth_overlay))
        if any(c.startswith('cecoder-table') for c in low):
            self.in_table += 1
        if tag in ('td', 'th') and self.in_table:
            self.cell_seq += 1               # 单元格序号：仅在 cecoder-table 内计数
        if any(c.startswith('cecoder-btn') for c in low):
            self.buttons.append((line, low, self.depth_overlay, self.cell_seq,
                                 self.hidden_depth > 0))
        if tag in ('input', 'select', 'textarea') and a.get('type') != 'hidden':
            self.form_controls.append((line, tag, a))
        if 'hidden' in a:
            self.hidden_depth += 1
            hides = True
        else:
            hides = False
        parent = self.elem_stack[-1] if self.elem_stack else None
        in_hidden = self.hidden_depth > 0
        self.elems.append({'tag': tag, 'classes': set(low), 'inline': a.get('style') or '',
                           'parent': parent, 'void': tag in VOID_ELEMENTS, 'line': line,
                           'attrs': a, 'in_hidden': in_hidden, 'hides': hides})
        if 'hidden' in a:
            self.hidden_depth += 1
        if tag not in VOID_ELEMENTS:
            self.elem_stack.append(len(self.elems) - 1)

    def handle_endtag(self, tag):
        if tag == 'style' and self.in_style is not None:
            self.in_style = None
        if tag == 'table' and self.in_table:
            self.in_table -= 1
        if self.elem_stack:
            idx = self.elem_stack.pop()
            e = self.elems[idx] if idx < len(self.elems) else {'classes': ()}
            if e.get('hides'):
                self.hidden_depth -= 1
            if any(c in OVERLAY_CONTAINER_CLASSES for c in e.get('classes', ())):
                self.depth_overlay -= 1

    def handle_data(self, data):
        if self.in_style is not None:
            self.style_blocks.append((self.in_style, data))


def iter_css(css_text):
    """粗粒度提取 (selectors, body)；够 lint 用，不做完整 CSS 解析。"""
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css_text):
        yield m.group(1).strip(), m.group(2)


def norm_color(v, table):
    """把 color 声明值归一成 hex 或关键词，供对比度与例外匹配。"""
    v = (v or '').strip().rstrip(';').strip()
    if v.startswith('var(--'):
        name = v[5:-1].lstrip('-')
        return name, table.get(name)
    m = re.match(r'^#([0-9A-Fa-f]{6})$', v)
    if m:
        return v.lower(), v.upper()
    if v.lower() in ('#fff', 'white'):
        return 'white', '#FFFFFF'
    return v.lower(), None


def check_contrast(pairs, table, findings, fname):
    for line, fg_raw, bg_raw, where in pairs:
        fg_name, fg = norm_color(fg_raw, table)
        bg_name, bg = norm_color(bg_raw, table)
        if not fg or not bg:
            continue
        key = (fg_name, 'bg' if bg_name in ('bg', 'white') else bg_name)
        known = key in KNOWN_CONTRAST_EXCEPTIONS or \
            (fg_name, bg_name) in KNOWN_CONTRAST_EXCEPTIONS
        try:
            ratio = contrast(fg, bg)
        except Exception:
            continue
        if ratio >= 4.5:
            continue
        large = ratio >= 3.0
        if known:
            if not large:
                findings.append(('P2', 'contrast_known_exception', fname, line,
                                 '%s on %s = %.2f:1（体系已知例外，见 CECoder-DESIGN §2.5）'
                                 % (fg_raw.strip(), bg_raw.strip(), ratio)))
            continue
        findings.append(('P1', 'contrast_fail', fname, line,
                         '%s on %s = %.2f:1（%s）'
                         % (fg_raw.strip(), bg_raw.strip(), ratio,
                            '仅达大字号线' if large else '低于 3:1')))


def collect_contrast_pairs(parser, table):
    """显式同块 color+background 对（不做继承推断，控制误报）。"""
    pairs = []
    for line, css in parser.style_blocks:
        for sel, body in iter_css(css):
            fg = re.search(r'(?<![-\w])color\s*:\s*([^;]+)', body)
            bg = re.search(r'background(?:-color)?\s*:\s*([^;]+)', body)
            if fg and bg and not re.search(r'gradient|url\(', bg.group(1)):
                pairs.append((line, fg.group(1), bg.group(1), 'style:' + sel[:40]))
    for line, st, tag in parser.inline_styles:
        fg = re.search(r'(?<![-\w])color\s*:\s*([^;]+)', st)
        bg = re.search(r'background(?:-color)?\s*:\s*([^;]+)', st)
        if fg and bg and not re.search(r'gradient|url\(', bg.group(1)):
            pairs.append((line, fg.group(1), bg.group(1), 'inline<' + tag + '>'))
    return pairs



# ---------- a11y §1 对比度：级联推演（②号裁决，覆盖 class 间接取值） ----------

def parse_rules(css):
    """顶层规则抽取：整块跳过 @media/@supports/@keyframes；忽略状态伪类选择器。"""
    rules = []
    i, n = 0, len(css)
    while i < n:
        b = css.find('{', i)
        if b < 0:
            break
        sel = css[i:b].strip()
        if sel.startswith('@'):
            depth, j = 1, b + 1
            while j < n and depth:
                if css[j] == '{':
                    depth += 1
                elif css[j] == '}':
                    depth -= 1
                j += 1
            i = j
            continue
        e = css.find('}', b)
        if e < 0:
            break
        if not re.search(r':(hover|focus|active|checked|disabled|visited|placeholder)', sel):
            decls = {}
            for k, v in re.findall(r'([a-z-]+)\s*:\s*([^;]+)', css[b + 1:e]):
                decls[k.strip()] = v.strip()
            if decls:
                rules.append((sel, decls))
        i = e + 1
    return rules


_LAST_SEG = re.compile(r'^([a-zA-Z][\w-]*)?((?:\.[\w-]+)*)$')


def rule_matches_last(sel, tag, classes):
    """v2 范围：仅按选择器**末段复合**匹配（后代/子代选择器按其末段算命中），
    已剔除状态伪类。 conservatism > coverage：宁可漏判不误判。"""
    for part in sel.split(','):
        last = part.strip().split()[-1] if part.strip() else ''
        if not last or ':' in last:
            continue
        m = _LAST_SEG.match(last)
        if not m:
            continue
        rtag, clsv = m.group(1), m.group(2)
        clss = [c[1:] for c in re.findall(r'\.[\w-]+', clsv)]
        if rtag and rtag.lower() != tag:
            continue
        if clss and not set(clss).issubset(classes):
            continue
        if not rtag and not clss:
            continue
        return True
    return False


def plain_bg(v):
    v = (v or '').strip()
    if not v or 'gradient' in v or 'url(' in v or 'none' == v:
        return None
    return v


def deep_contrast(html, page_path, parser, table, findings, fname):
    """沿元素树解析有效 color/background（链接的本地 CSS + 页内 style + 内联），
    显式色对逐元素评估；未知违例 P1，已知例外 P2，解析不了的静默跳过。"""
    page_dir = os.path.dirname(os.path.abspath(page_path))
    css_texts = []
    for m in re.finditer(r'<link[^>]+href="([^"]+)"', html):
        href = m.group(1).strip()
        if href.startswith(('http://', 'https://', '//')) or not href.endswith('.css'):
            continue
        fp = os.path.normpath(os.path.join(page_dir, href))
        if os.path.exists(fp):
            css_texts.append(open(fp, encoding='utf-8').read())
    css_texts += [c for _, c in parser.style_blocks]
    rules = []
    for c in css_texts:
        rules += parse_rules(c)

    children, roots = {}, []
    for idx, e in enumerate(parser.elems):
        children.setdefault(e['parent'], []).append(idx)
        if e['parent'] is None:
            roots.append(idx)
    seen = set()
    SKIP = {'style', 'script', 'link', 'meta', 'title', 'head'}
    stack = [(idx, {}) for idx in reversed(roots)]
    while stack:
        idx, inh = stack.pop()
        e = parser.elems[idx]
        eff = dict(inh)
        if e['tag'] not in SKIP:
            for sel, decls in rules:
                if rule_matches_last(sel, e['tag'], e['classes']):
                    eff.update(decls)
            if e['inline']:
                for k, v in re.findall(r'([a-z-]+)\s*:\s*([^;]+)', e['inline']):
                    eff[k.strip()] = v.strip()
        fg = eff.get('color')
        bg = eff.get('background-color') or plain_bg(eff.get('background'))
        if fg and bg:
            key = (re.sub(r'\s', '', fg.lower()), re.sub(r'\s', '', bg.lower()))
            if key not in seen and e['tag'] not in SKIP:
                seen.add(key)
                try:
                    fg_n, fg_hex = norm_color(fg, table)
                    bg_n, bg_hex = norm_color(bg, table)
                except Exception:
                    fg_n = None
                if fg_hex and bg_hex:
                    ratio = contrast(fg_hex, bg_hex)
                    if ratio < 4.5:
                        known = (fg_n, 'bg') in KNOWN_CONTRAST_EXCEPTIONS or \
                            (fg_n, bg_n) in KNOWN_CONTRAST_EXCEPTIONS or \
                            ('white', bg_n) in KNOWN_CONTRAST_EXCEPTIONS
                        lvl = 'P2' if known else ('P1' if ratio >= 3.0 or True else 'P1')
                        findings.append((lvl, 'contrast_deep_' + ('known_exception' if known else 'fail'),
                                         fname, e.get('line', 0),
                                         '<%s> %s on %s = %.2f:1%s'
                                         % (e['tag'], fg[:28], bg[:28], ratio,
                                            '（体系已知例外）' if known else '')))
        for c in reversed(children.get(idx, [])):
            stack.append((c, eff))

def load_exemptions():
    """路径豁免 {code: [路径子串]}（scripts/lint-exemptions.json）+ 页面内联标记。
    演示/ showcase 页可豁免特定 code；业务页面不得套用。"""
    cfg = p('scripts', 'lint-exemptions.json')
    try:
        return json.load(open(cfg, encoding='utf-8')).get('rules', {})
    except Exception:
        return {}


def lint_file(path, table, html=None):
    findings = []
    fname = path if os.path.isabs(path) and not path.startswith(ROOT) \
        else os.path.relpath(path, ROOT)
    if html is None:
        html = open(path, encoding='utf-8').read()
    exempt_codes = set()
    for code, paths in load_exemptions().items():
        if any(s in fname for s in paths):
            exempt_codes.add(code)
    for m in re.finditer(r'<(html|body)\b[^>]*data-lint-exempt="([^"]*)"', html):
        exempt_codes.update(x.strip() for x in m.group(2).split(',') if x.strip())
    html = re.sub(r'/\*\s*DS-INLINE:BEGIN\s*\*/.*?/\*\s*DS-INLINE:END\s*\*/',
                  '/* DS-INLINE（真相源副本，不参与页面级审计） */', html, flags=re.S)
    p = PageParser()
    try:
        p.feed(html)
    except Exception as e:                       # 解析失败本身就是要报告的事实
        findings.append(('P0', 'parse_error', fname, 1, 'HTMLParser 失败: %s' % e))
        return findings

    # --- patterns.md §9.1 混用旧版 class ---
    legacy_used = set()
    for line, cls in p.class_lines:
        for c in cls:
            if c.lower() in LEGACY_CLASSES:
                legacy_used.add(c.lower())
    has_cecoder = any(c.startswith('cecoder-') for _, cls in p.class_lines
                        for c in cls)
    if legacy_used and has_cecoder:
        findings.append(('P0', 'mixed_legacy_class', fname, 1,
                         '页面同时出现旧版 class %s 与 cecoder-*（patterns §9.1）'
                         % ', '.join('.' + c for c in sorted(legacy_used))))

    # --- DS 类名出处校验（AI 消费层 2026-11-08）---
    check_orphan_classes(p.class_lines, fname, findings)

    # --- §9.4 页面主体超过一个 primary 按钮（弹层内的单独计） ---
    # 多视图壳（登录/对话/交接互斥视图）各有一个主按钮是合法的：hidden 子树不计
    page_primary = [ln for ln, _c, d, _s, hid in p.buttons
                    if any(x == 'cecoder-btn-primary' for x in _c)
                    and d == 0 and not hid]
    if len(page_primary) > 1:
        findings.append(('P1', 'multiple_primary_buttons', fname,
                         page_primary[1],
                         '页面主体出现 %d 个 primary 主按钮（行 %s），应只保留 1 个主 CTA'
                         % (len(page_primary),
                            ', '.join(str(x) for x in page_primary))))

    # --- §9.2 表格单元格操作堆叠（按 cell_seq 精确计每格按钮数） ---
    per_cell = Counter(seq for _ln, _c, _d, seq, _hid in p.buttons if seq)
    worst_seq, worst_n = (per_cell.most_common(1)[0] if per_cell else (0, 0))
    if worst_n > 2:
        line = min(ln for ln, _c, _d, seq, _hid in p.buttons if seq == worst_seq)
        findings.append(('P1', 'table_cell_action_overflow', fname, line,
                         '单个表格单元格内出现 %d 个操作按钮（>2，patterns §9.2）' % worst_n))

    # --- §9.3 弹窗套弹窗 ---
    max_depth = max([d for _, k, d in p.overlays], default=0)
    if max_depth > 2:
        findings.append(('P1', 'nested_overlay_overflow', fname, 1,
                         '弹层嵌套深度 %d（>2，patterns §9.3）' % max_depth))

    # --- §9.5 自绘组件 ---
    for line, st, tag in p.inline_styles:
        if tag in ('div', 'span') and 'cursor' in st and 'pointer' in st:
            findings.append(('P2', 'custom_component_simulacrum', fname, line,
                             '可点击 div/span 疑似自绘组件（patterns §9.5：一律用规范组件）'))

    # --- tokens.md R-2 间距魔法数字 ---
    for line, st, tag in p.inline_styles:
        for prop, val in re.findall(
                r'((?:padding|margin|gap)(?:-(?:top|right|bottom|left))?)\s*:\s*([^;]+)', st):
            _spacing_check(findings, fname, line, prop, val, 'inline')
    for line, css in p.style_blocks:
        for sel, body in iter_css(css):
            for prop, val in re.findall(
                    r'((?:padding|margin|gap)(?:-(?:top|right|bottom|left))?)\s*:\s*([^;]+)', body):
                _spacing_check(findings, fname, line, prop, val, sel[:36])

    # --- craft.md transition 显式指定 ---
    for line, css in p.style_blocks:
        for sel, body in iter_css(css):
            if re.search(r'transition\s*:[^;]*\ball\b', body):
                findings.append(('P1', 'transition_all', fname, line,
                                 'transition 使用 all（craft：必须显式指定属性），选择器 %s' % sel[:40]))

    # --- a11y.md §4 焦点环 ---
    all_css = '\n'.join(c for _, c in p.style_blocks)
    if re.search(r'outline\s*:\s*(none|0\b)', all_css) and ':focus' not in all_css:
        findings.append(('P1', 'focus_ring_removed', fname, 1,
                         '存在 outline:none 且全文件无任何 :focus 补偿规则（a11y §4）'))

    # --- a11y.md §3 表单命名（含隐式命名：包裹式 <label>、aria-labelledby） ---
    label_for = set(re.findall(r'<label[^>]*\bfor="([^"]+)"', html))
    def has_label_ancestor(idx):
        cur = p.elems[idx]['parent']
        while cur is not None:
            e = p.elems[cur]
            if e['tag'] == 'label' and not e['attrs'].get('for'):
                return True                       # 包裹式 label = 隐式命名
            cur = e['parent']
        return False
    for idx, e in enumerate(p.elems):
        if e['tag'] not in ('input', 'select', 'textarea'):
            continue
        a = e['attrs']
        if a.get('type') == 'hidden':
            continue
        if a.get('aria-label') or a.get('aria-labelledby'):
            continue
        if a.get('id') and a['id'] in label_for:
            continue
        if has_label_ancestor(idx):
            continue
        findings.append(('P2', 'missing_aria_label', fname, e.get('line', 0),
                         '<%s> 无 label/aria 命名（a11y §3）' % e['tag']))

    # --- a11y.md §1 对比度：显式对（快）+ 级联推演（②号裁决，覆盖 class 间接取值） ---
    check_contrast(collect_contrast_pairs(p, table), table, findings, fname)
    try:
        deep_contrast(html, path, p, table, findings, fname)
    except Exception as e:
        findings.append(('P2', 'contrast_deep_skipped', fname, 1,
                         '级联推演异常跳过（不影响其余检查）: %s' % e))
    check_semantics_lint(html, findings, fname, p)
    if exempt_codes:
        findings = [f for f in findings if f[1] not in exempt_codes]
    return findings


def check_semantics_lint(html, findings, fname, p=None):
    """语义层 lint 块机判：把 semantics/*.json 的 lint 约束变成可执行规则。

    三类来源：
      1. forbidden_shapes   —— 契约明令禁止的形状（button 的 capsule / 8px 圆角）
      2. required_attrs     —— 契约要求的必备属性
      3. 结构化布尔规则      —— 从 anti_patterns 提炼的机判项（见下 CONSISTENCY_RULES）

    这是「反例机判」的落地：AI 读散文容易漏，读不上机判规则必然漏。
    规则名与 GUIDANCE_MAP 的 code 对齐，命中即可给出下一步命令。
    """
    sem_dir = os.path.join(ROOT, 'semantics')
    if not os.path.isdir(sem_dir):
        return
    rules = {}
    # 逐文件容错：单个语义卡解析失败只跳过它自己，不能让全部 lint 规则集体失效。
    # （首版整段包一个 try，任一文件脏掉就静默 return —— 所有约束凭空消失还不报警。）
    skipped = []
    for fn in sorted(os.listdir(sem_dir)):
        if not fn.endswith('.json') or fn in ('index.json', 'lint-registry.json'):
            continue
        try:
            d = json.load(open(os.path.join(sem_dir, fn), encoding='utf-8'))
        except Exception as e:
            skipped.append('%s(%s)' % (fn, e.__class__.__name__))
            continue
        for k, v in (d.get('lint') or {}).items():
            if v is True or v in (False, None):
                rules.setdefault(k, True)
            elif isinstance(v, (int, str)):
                # 取最严阈值（最小 max / 最大 require）
                if k not in rules:
                    rules[k] = v
                elif k.startswith('max') and isinstance(v, int) and isinstance(rules[k], int):
                    rules[k] = min(rules[k], v)
                elif k.startswith('max') and isinstance(v, str) and rules[k].isdigit():
                    rules[k] = min(int(rules[k]), int(v))
    if skipped:
        findings.append(('P2', 'semantics_card_unreadable', fname, 0,
                         '语义卡解析失败已跳过其 lint 约束：%s' % ', '.join(skipped)))
    if not rules:
        return

    # ---- 1. 形状禁令 ----
    shapes = set()
    for fn in os.listdir(sem_dir):
        if not fn.endswith('.json') or fn in ('index.json', 'lint-registry.json'):
            continue
        try:
            d = json.load(open(os.path.join(sem_dir, fn), encoding='utf-8'))
        except Exception:
            continue
        for s in (d.get('lint') or {}).get('forbidden_shapes', []) or []:
            shapes.add(s)
    if 'capsule' in shapes:
        for m in re.finditer(r'border-radius\s*:\s*(9999px|999px|100px|50%)', html):
            findings.append(('P1', 'forbidden_shape_capsule', fname,
                             html[:m.start()].count('\n') + 1,
                             '出现胶囊圆角（契约 doNotInvent 明令禁止；源启仅 square/circle）'))
    for s in shapes:
        if s.startswith('border-radius:'):
            val = s.split(':', 1)[1].strip()
            for m in re.finditer(r'border-radius\s*:\s*' + re.escape(val) + r'\b', html):
                findings.append(('P1', 'forbidden_shape_radius', fname,
                                 html[:m.start()].count('\n') + 1,
                                 '出现契约未实现的圆角 %s（不得为还原设计稿新增 shape）' % val))

    # ---- 2. 结构化规则（需 DOM）----
    if p is None:
        return

    # 2.1 原生 button 自绘：既非 Button 组件，也不是别的 DS 组件的内部标记 → 自绘
    #     判据收窄说明（2026-12-11 r230）：DS 多个组件内部本就用原生 <button> 承载语义
    #     （.cecoder-switch / .cecoder-pagination-item / .cecoder-calendar-nav /
    #      .cecoder-page-header-back …），它们不是"自绘按钮"，只是组件内部的交互承载体。
    #     首版判据「无 cecoder-btn ⇒ 自绘」实测 42 条里 37 条是这类误报（抽查命中率 88%），
    #     故改为：带任一 cecoder-* 类即视为组件内部标记，豁免本检查。
    #     臆造的 cecoder-* 类名不因此漏网——由 check_orphan_classes() 独立拦截（P1），
    #     两条规则职责分离：本条管"有没有挂系统类"，那条管"挂的类是否真实存在"。
    if rules.get('forbid_native_button_selfdrawn'):
        for e in p.elems:
            if e['tag'] != 'button':
                continue
            cls = e['classes']
            if any(c.startswith('cecoder-') for c in cls):
                continue
            # 允许预览壳/纯图标触发器显式声明豁免
            if 'js-allow-native-btn' in cls:
                continue
            findings.append(('P2', 'native_button_selfdrawn', fname, e['line'],
                             '<button> 未挂任何 cecoder-* 类名（自绘按钮，硬规则：按钮禁自绘）'))

    # 2.2 表单控件缺 label：已由 a11y §3 原生 missing_aria_label 覆盖
    #     （含包裹式 <label>、label[for]、aria-labelledby 三种隐式命名），此处不重复检查。

    # 2.3 一屏多个 primary / 2.4 单元格操作数：已由 §9.4 与 §9.2 原生实现覆盖
    #     （见本文件上方 page_primary / table_cell_action_overflow），此处不重复检查，
    #     避免同一违规双报。语义层的 max_primary_per_region / max_actions_per_cell
    #     作为规范化声明保留，实际执法由原生规则承担。

    # 2.5 弹层缺 focus trap / Esc 关闭（只查有弹层容器类的页面）
    if rules.get('require_esc_close') or rules.get('require_focus_trap'):
        if any(c in OVERLAY_CONTAINER_CLASSES for e in p.elems for c in e['classes']):
            # 判据要覆盖三种常见写法：=== / == / !== / != 与 keyCode；只认 `key === 'Escape'`
            # 会漏掉「不是 Escape 就 return」这种最常见的守卫写法（实测漏报）。
            has_esc = re.search(
                r"""key\s*[!=]==?\s*['"]Escape['"]"""      # key === 'Escape' / !== 'Escape'
                r"""|['"]Escape['"]\s*[!=]==?\s*\w"""       # 'Escape' === ev.key
                r"""['"]Esc['"]\s*[!=]==?\s*\w"""           # 旧浏览器 'Esc'
                r"""|keyCode\s*[!=]==?\s*27"""
                r"""|which\s*[!=]==?\s*27""", html)
            # 焦点锁定：accept focus()/focusTrap/焦点循环（tabIndex 首末回环同样算）
            has_trap = re.search(
                r'focus-?trap|focusTrap|\.focus\(\)|tabindex[^\n]{0,80}循环', html, re.I)
            if not has_esc:
                findings.append(('P1', 'overlay_missing_esc', fname, 1,
                                 '页面含弹层但未见 Esc 关闭逻辑（a11y §4 弹层三要素）'))
            if not has_trap:
                findings.append(('P1', 'overlay_missing_focus_trap', fname, 1,
                                 '页面含弹层但未见焦点锁定逻辑（a11y §4 弹层三要素）'))

    # 2.6 弹层嵌套超限
    if rules.get('max_nested_depth'):
        if p.overlays:
            maxd = max(d for _, _, d in p.overlays)
            if maxd > int(rules['max_nested_depth']):
                findings.append(('P1', 'nested_overlay_overflow', fname, 1,
                                 '弹层嵌套 %d 层（上限 %s）' % (maxd, rules['max_nested_depth'])))

    # 2.7 页签数量超限（semantics/tabs.json max_tabs）
    if rules.get('max_tabs'):
        for i, e in enumerate(p.elems):
            if not any(c in ('cecoder-tabs-nav', 'cecoder-tabs-bar', 'cecoder-tabs-header')
                       or c.endswith('-tablist') for c in e['classes']):
                continue
            # 只数该页签容器的直属页签项，避免内层 tablist 重复计
            n = sum(1 for x in p.elems
                    if x['parent'] == i
                    and any(c.startswith('cecoder-tabs-tab') for c in x['classes']))
            if n > int(rules['max_tabs']):
                findings.append(('P2', 'tabs_too_many', fname, e['line'],
                                 '页签 %d 个（上限 %s，超出应收进 Dropdown 或分页）'
                                 % (n, rules['max_tabs'])))

    # 2.8 表格有行选择但表头无全选（semantics/table.json）
    #     必须在**同一张表**内成立才算违规：页面同时有表格和独立勾选框（如表单里的
    #     "同意条款"）时，首版按"全页有 td 且有 checkbox"判断，误报了 demo-form-detail。
    #     现按表逐一取 tbody 侧勾选框与 thead 侧勾选框比对。
    if rules.get('forbid_selection_without_header_checkbox'):
        def _is_box(e):
            return (e['attrs'].get('type') == 'checkbox'
                    or any(c.startswith('cecoder-checkbox') for c in e['classes']))

        def _ancestor_tag(idx, tags):
            cur = p.elems[idx]['parent']
            while cur is not None:
                if p.elems[cur]['tag'] in tags:
                    return cur
                cur = p.elems[cur]['parent']
            return None

        # 表格根 = class 含 cecoder-table 且不是 td/th 上的修饰类
        for ti, te in enumerate(p.elems):
            if not any(c == 'cecoder-table' for c in te['classes']):
                continue
            body_boxes, head_boxes = [], []
            for i, e in enumerate(p.elems):
                if not _is_box(e):
                    continue
                # 归属本表：向上找到的最近 table 索引必须等于 ti
                if _ancestor_tag(i, {'table'}) != ti:
                    continue
                if _ancestor_tag(i, {'thead', 'th'}) is not None:
                    head_boxes.append(i)
                elif _ancestor_tag(i, {'td'}) is not None:
                    body_boxes.append(i)
            if body_boxes and not head_boxes:
                findings.append(('P2', 'table_selection_without_header', fname,
                                 p.elems[body_boxes[0]]['line'],
                                 '表格有行选择但表头无全选 checkbox（semantics/table.json）'))

    def _anc(idx, tag_set):
        cur = p.elems[idx]['parent']
        while cur is not None:
            if p.elems[cur]['tag'] in tag_set:
                return cur
            cur = p.elems[cur]['parent']
        return None

    def _cls_anc(idx, cls):
        """向上找最近的带某 class 的祖先，返回索引或 None（含自身）。"""
        cur = idx
        while cur is not None:
            if cls in p.elems[cur]['classes']:
                return cur
            cur = p.elems[cur]['parent']
        return None

    # 2.9 弹窗内危险操作按钮不得是 primary（semantics/modal.json forbid_danger_as_primary）
    #     anti_patterns 原文：「危险操作确认按钮是蓝色主按钮」。
    #     判据（可机判、不靠中文猜文案）：弹窗 footer 里若存在带 danger 语义的按钮
    #     （cecoder-btn-danger，或 data-variant/aria 明确标 danger），则该弹窗的主按钮
    #     不得是 primary —— 危险动作应当是唯一醒目的按钮，不能再叠一个蓝色主按钮抢焦点。
    if rules.get('forbid_danger_as_primary'):
        def _is_footer(idx):
            return _cls_anc(idx, 'cecoder-modal-footer') is not None

        for mi, me in enumerate(p.elems):
            if 'cecoder-modal' not in me['classes']:
                continue
            btns = [i for i, e in enumerate(p.elems) if e['tag'] == 'button'
                    and _cls_anc(i, 'cecoder-modal') == mi and _is_footer(i)]
            has_danger = any(
                any(c == 'cecoder-btn-danger' for c in p.elems[i]['classes'])
                or (p.elems[i]['attrs'].get('data-variant') or '') == 'danger'
                for i in btns)
            prim = [i for i in btns
                    if any(c == 'cecoder-btn-primary' for c in p.elems[i]['classes'])]
            if has_danger and prim:
                findings.append(('P1', 'modal_danger_as_primary', fname,
                                 p.elems[prim[0]]['line'],
                                 '弹窗 footer 同时有 danger 按钮与 primary 主按钮：'
                                 '危险操作应是唯一醒目按钮（semantics/modal.json）'))

    # 2.10 单卡内 primary 按钮数上限（semantics/card.json max_primary_per_card）
    if rules.get('max_primary_per_card'):
        lim = int(rules['max_primary_per_card'])
        per_card = Counter()
        first_line = {}
        for i, e in enumerate(p.elems):
            if e['tag'] != 'button':
                continue
            if not any(c == 'cecoder-btn-primary' for c in e['classes']):
                continue
            ci = _cls_anc(i, 'cecoder-card')
            if ci is None:
                continue
            per_card[ci] += 1
            first_line.setdefault(ci, e['line'])
        for ci, n in per_card.items():
            if n > lim:
                findings.append(('P2', 'card_multiple_primary', fname, first_line[ci],
                                 '同一卡片内 %d 个 primary 按钮（上限 %d，主次全失；'
                                 'semantics/card.json）' % (n, lim)))

    # 2.11 卡片嵌套深度（semantics/card.json max_nest_depth）
    #      只在 cecoder-card 内部再嵌 cecoder-card 时算深度，非卡片子元素不参与。
    if rules.get('max_nest_depth'):
        lim = int(rules['max_nest_depth'])
        worst, worst_line = 0, 0
        for i, e in enumerate(p.elems):
            if 'cecoder-card' not in e['classes']:
                continue
            d = 1
            cur = e['parent']
            while cur is not None:
                if 'cecoder-card' in p.elems[cur]['classes']:
                    d += 1
                cur = p.elems[cur]['parent']
            if d > worst:
                worst, worst_line = d, e['line']
        if worst > lim:
            findings.append(('P2', 'card_nest_too_deep', fname, worst_line,
                             '卡片嵌套 %d 层（上限 %d，边框线层层堆叠；'
                             'semantics/card.json）' % (worst, lim)))


def _label_fors(p):
    """（保留给未来扩展）收集 label[for] 目标 id。"""
    s = set()
    for e in p.elems:
        if e['tag'] == 'label' and e['attrs'].get('for'):
            s.add(e['attrs']['for'])
    return s


def _spacing_check(findings, fname, line, prop, val, where):
    if 'var(' in val or val.strip() in ('0', 'auto'):
        return
    for m in re.finditer(r'(\d+(?:\.\d+)?)px', val):
        px = float(m.group(1))
        if px == 0:
            continue
        if px % 2:
            findings.append(('P1', 'spacing_off_grid', fname, line,
                             '%s: %s 含 %gpx（非 2px 网格，R-2）｜%s' % (prop, val.strip(), px, where)))
        else:
            findings.append(('P2', 'spacing_not_token', fname, line,
                             '%s: %s 用裸 %gpx 而非 var(--spacing-*)（R-2）｜%s'
                             % (prop, val.strip(), px, where)))
        break


SELFTEST_FIXTURE = """<!doctype html><html><head><style>
.x { transition: all .2s; outline: none; padding: 5px; margin: 16px 0; }
.z { color: #999999; background: #FFFFFF; }
</style></head><body>
<button class="btn cecoder-btn-primary">a</button>
<button class="cecoder-btn-primary">b</button>
<div class="cecoder-modal"><div class="cecoder-modal"><div class="cecoder-modal">x</div></div></div>
<table class="cecoder-table"><tr><td>
<button class="cecoder-btn">1</button><button class="cecoder-btn">2</button><button class="cecoder-btn">3</button>
</td></tr></table>
<div class="cecoder-modal"><div class="cecoder-drawer-content">部件类不算弹层容器</div></div>
<div hidden><button class="cecoder-btn cecoder-btn-primary">隐藏视图的主按钮不计入</button></div>
<div style="cursor:pointer">fake</div>
<button class="cecoder-btn-sm cecoder-btn-status-danger">臆造类名（系统里没有出处）</button>
<input>
</body></html>"""

# selftest 夹具必须命中的 code -> 最少条数（少抓即失败，防守卫悄悄失效）
SELFTEST_EXPECT = {
    'orphan_cecoder_class': 1,
    'mixed_legacy_class': 1, 'multiple_primary_buttons': 1,
    'nested_overlay_overflow': 1, 'table_cell_action_overflow': 1,
    'custom_component_simulacrum': 1, 'spacing_off_grid': 1,
    'spacing_not_token': 1, 'transition_all': 1, 'focus_ring_removed': 1,
    'missing_aria_label': 1, 'contrast_fail': 1,
}


def selftest():
    """合成夹具断言：11 类违例必须全部被抓到，且干净夹具不得误报。
    注入式回归 —— 守卫失效（如解析器改动后 code 静默消失）在这里当场暴露。"""
    light, _ = load_palette()
    found = {}
    fl = lint_file('/selftest-fixture.html', light, html=SELFTEST_FIXTURE)
    for f in fl:
        found[f[1]] = found.get(f[1], 0) + 1
    fails = []
    for code, least in SELFTEST_EXPECT.items():
        ok = found.get(code, 0) >= least
        print(('  ✓ ' if ok else '  ✗ ') + '%-30s 抓到 %d（要求 ≥%d）'
              % (code, found.get(code, 0), least))
        if not ok:
            fails.append(code)
    # 干净夹具：除预期 code 外不得出现别的 code（防误报新增）
    exact_ok = found.get('multiple_primary_buttons', 0) == 1
    print(('  ✓ ' if exact_ok else '  ✗ ')
          + 'hidden 子树里的 primary 不计入（夹具：可见 2 个 → 恰 1 条发现，实得 %d）'
          % found.get('multiple_primary_buttons', 0))
    if not exact_ok:
        fails.append('hidden_primary_excluded')
    extra = set(found) - set(SELFTEST_EXPECT)
    print(('  ✓ ' if not extra else '  ✗ ') + '无预期外的 code 误报'
          + ('：%s' % sorted(extra) if extra else ''))
    if extra:
        fails.append('extra_codes')
    print('selftest：%s' % ('通过' if not fails else '失败 %s' % fails))
    return 1 if fails else 0


def load_baseline(path):
    """{file|slug + '|' + code: 允许条数}。存量白名单：计数不超基线的降为 BASE
    （不计退出码），超出部分按原级别拦截 —— 存量放行、增量拦截。"""
    try:
        return json.load(open(path, encoding='utf-8')).get('entries', {})
    except Exception:
        return {}


def apply_baseline(findings, base):
    used = {}
    out = []
    for f in findings:
        key = '%s|%s' % (f[2], f[1])
        used[key] = used.get(key, 0) + 1
        if f[0] in ('P0', 'P1') and used[key] <= base.get(key, 0):
            out.append(('BASE', f[1], f[2], f[3], f[4] + '（存量基线放行）'))
        else:
            out.append(f)
    return out


def main(argv):
    if '--selftest' in argv:
        return selftest()
    baseline_path = None
    update_baseline = None
    targets = []
    for a in argv[1:]:
        if a.startswith('--baseline='):
            baseline_path = a.split('=', 1)[1]
        elif a.startswith('--update-baseline='):
            update_baseline = a.split('=', 1)[1]
        elif not a.startswith('--'):
            targets.append(a)
    if not targets:
        import glob
        for pat in DEFAULT_TARGETS:
            targets += sorted(glob.glob(p(pat)))
    if not targets:
        print('rule-lint: 无目标文件')
        return 0
    light, dark = load_palette()
    all_findings = []
    for t in targets:
        if not os.path.exists(t):
            all_findings.append(('P0', 'missing_file', t, 0, '目标不存在'))
            continue
        all_findings += lint_file(t, light)
    if update_baseline:
        c = Counter('%s|%s' % (f[2], f[1]) for f in all_findings
                    if f[0] in ('P0', 'P1'))
        json.dump({'version': 1,
                   'generated': __import__('datetime').date.today().isoformat(),
                   'entries': dict(c)},
                  open(update_baseline, 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
        print('基线已写入 %s（%d 个键）' % (update_baseline, len(c)))
        return 0
    if baseline_path:
        all_findings = apply_baseline(all_findings, load_baseline(baseline_path))
    order = {'P0': 0, 'P1': 1, 'P2': 2, 'BASE': 3}
    all_findings.sort(key=lambda f: (order[f[0]], f[1], f[2], f[3]))
    lv = Counter(f[0] for f in all_findings)
    if '--json' in argv:
        # 纯 JSON 输出（harness 依赖解析它）：摘要作为字段，不得再追加任何文本行
        # guide = 纠偏指路（AI 消费层 2026-11-08）：不只惩罚，还给出该引用的资产入口
        print(json.dumps({'summary': {'P0': lv.get('P0', 0), 'P1': lv.get('P1', 0),
                                      'BASE': lv.get('BASE', 0), 'P2': lv.get('P2', 0)},
                          'findings': [{'level': f[0], 'code': f[1], 'file': f[2],
                                        'line': f[3], 'message': f[4],
                                        'guide': guide(f[1], f[4])}
                                       for f in all_findings]}))
    else:
        c = Counter(f[1] for f in all_findings)
        print('rule-lint：扫 %d 个文件，%d 条发现' % (len(targets), len(all_findings)))
        for code, n in c.most_common():
            print('  %-30s %d' % (code, n))
        for f in all_findings:
            if f[0] in ('P0', 'P1'):
                print('  [%s] %s:%s %s\n        %s' % (f[0], f[2], f[3], f[1], f[4]))
                g = guide(f[1], f[4])
                if g:
                    print('        ↳ 指路: %s' % g)
        print('  分级：P0 %d ｜ P1 %d ｜ BASE(存量放行) %d ｜ P2 %d'
              % (lv.get('P0', 0), lv.get('P1', 0), lv.get('BASE', 0), lv.get('P2', 0)))
    hard = lv.get('P0', 0)
    p1 = lv.get('P1', 0)
    return 2 if hard else (1 if p1 else 0)


if __name__ == '__main__':
    sys.exit(main(sys.argv))
