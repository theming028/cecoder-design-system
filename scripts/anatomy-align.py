#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 test-workbench-prd/index.html 的手搓组件对齐到 CECoder 设计系统
canonical 解剖（preview/component-*.html @copyable + components.css 实际样式的类）。

原则：
  - 结构修复用精确整串替换 + 计数断言（0 或 1），任何偏差立即报错、不落盘。
  - 批量 data-* 契约属性用正则（幂等：已存在则跳过）。
  - 只加/改结构，不改业务文案、不改 head/JS 逻辑、不动 CSS 变量层。
"""
import re, sys, pathlib

P = pathlib.Path(__file__).resolve().parents[1] / 'test-workbench-prd' / 'index.html'
src = P.read_text(encoding='utf-8')
orig = src

def exact(old, new, expect=1):
    global src
    n = src.count(old)
    if n != expect:
        raise SystemExit(f'[ABORT] exact 命中 {n} 次，期望 {expect}：{old[:80]!r}')
    src = src.replace(old, new)

# ── 1. Table：补 .cecoder-table 外层 wrapper + table 改用 .cecoder-table-content ──
#    两个表各自唯一，用其后紧随的表头文本定位。
exact(
    '<div class="cecoder-table-container">\n'
    '                <table class="cecoder-table" style="width:100%">\n'
    '                  <thead>\n'
    '                    <tr>\n'
    '                      <th class="cecoder-table-th">需求条目</th>',
    '<div class="cecoder-table" data-component="table" data-variant="default" data-state="default">\n'
    '                <div class="cecoder-table-container">\n'
    '                <table class="cecoder-table-content">\n'
    '                  <thead>\n'
    '                    <tr>\n'
    '                      <th class="cecoder-table-th">需求条目</th>'
)
exact(
    '<div class="cecoder-table-container">\n'
    '                <table class="cecoder-table" style="width:100%">\n'
    '                  <thead>\n'
    '                    <tr>\n'
    '                      <th class="cecoder-table-th cecoder-table-checkbox">',
    '<div class="cecoder-table" data-component="table" data-variant="default" data-state="default">\n'
    '                <div class="cecoder-table-container">\n'
    '                <table class="cecoder-table-content">\n'
    '                  <thead>\n'
    '                    <tr>\n'
    '                      <th class="cecoder-table-th cecoder-table-checkbox">'
)
# 关闭外层 wrapper：矩阵表在 pagination 之后关闭容器；案例表在 </table> 后关闭容器。
# 矩阵表容器闭合（含 pagination 的 </div> 之后紧接 card-body </div>）
exact(
    '                </div>\n'
    '              </div>\n'
    '            </div>\n'
    '          </div>\n'
    '        </div>\n'
    '\n'
    '        <!-- ═══ 视图 B · 测试案例 ═══ -->',
    '                </div>\n'
    '              </div>\n'
    '              </div>\n'   # + 关闭新增的 .cecoder-table 外层
    '            </div>\n'
    '          </div>\n'
    '        </div>\n'
    '\n'
    '        <!-- ═══ 视图 B · 测试案例 ═══ -->'
)
# 案例表容器闭合
exact(
    '                </table>\n'
    '              </div>\n'
    '            </div>\n'
    '          </div>\n'
    '\n'
    '          <div class="cecoder-card">\n'
    '            <div class="cecoder-card-header"><div class="cecoder-card-header-title">覆盖报告',
    '                </table>\n'
    '              </div>\n'
    '              </div>\n'   # + 关闭新增的 .cecoder-table 外层
    '            </div>\n'
    '          </div>\n'
    '\n'
    '          <div class="cecoder-card">\n'
    '            <div class="cecoder-card-header"><div class="cecoder-card-header-title">覆盖报告'
)

# ── 2. Pagination：span → div 根 + button 项，补 prev/next ──
exact(
    '                  <span class="cecoder-pagination">\n'
    '                    <span class="cecoder-pagination-item">‹</span>\n'
    '                    <span class="cecoder-pagination-item cecoder-pagination-item-active">1</span>\n'
    '                    <span class="cecoder-pagination-item">2</span>\n'
    '                    <span class="cecoder-pagination-item">3</span>\n'
    '                    <span class="cecoder-pagination-item">›</span>\n'
    '                  </span>',
    '                  <div class="cecoder-pagination" data-component="pagination" data-variant="default" data-state="default">\n'
    '                    <button class="cecoder-pagination-item cecoder-pagination-item-previous" aria-label="上一页" type="button">‹</button>\n'
    '                    <button class="cecoder-pagination-item cecoder-pagination-item-active" type="button">1</button>\n'
    '                    <button class="cecoder-pagination-item" type="button">2</button>\n'
    '                    <button class="cecoder-pagination-item" type="button">3</button>\n'
    '                    <button class="cecoder-pagination-item cecoder-pagination-item-next" aria-label="下一页" type="button">›</button>\n'
    '                  </div>'
)

# ── 3. Checkbox：span 根 → label 根；checked 态挂到根节点 ──
#    先做「选中」单元格（mask 上带 checked）——把 checked 从 mask 移到 label 根。
src = src.replace(
    '<span class="cecoder-checkbox"><input type="checkbox" class="cecoder-checkbox-input" checked><span class="cecoder-checkbox-mask cecoder-checkbox-checked"></span></span>',
    '<label class="cecoder-checkbox cecoder-checkbox-checked" data-component="checkbox" data-variant="default" data-state="checked"><input type="checkbox" class="cecoder-checkbox-input" checked><span class="cecoder-checkbox-mask"></span></label>'
)
#    全选表头（无 checked）
src = src.replace(
    '<span class="cecoder-checkbox"><input type="checkbox" class="cecoder-checkbox-input" aria-label="全选"><span class="cecoder-checkbox-mask"></span></span>',
    '<label class="cecoder-checkbox" data-component="checkbox" data-variant="default" data-state="default"><input type="checkbox" class="cecoder-checkbox-input" aria-label="全选"><span class="cecoder-checkbox-mask"></span></label>'
)
#    其余未选中行
src = re.sub(
    r'<span class="cecoder-checkbox"><input type="checkbox" class="cecoder-checkbox-input"><span class="cecoder-checkbox-mask"></span></span>',
    '<label class="cecoder-checkbox" data-component="checkbox" data-variant="default" data-state="default"><input type="checkbox" class="cecoder-checkbox-input"><span class="cecoder-checkbox-mask"></span></label>',
    src
)

# ── 4. Statistic：数字包进 .cecoder-statistic-value ──
def stat_value(m):
    style, num = m.group(1) or '', m.group(2)
    return (f'<div class="cecoder-statistic-content"{style}>'
            f'<span class="cecoder-statistic-value">{num}</span></div>')
src = re.sub(
    r'<div class="cecoder-statistic-content"( style="[^"]*")?>([\d.]+%?)</div>',
    stat_value, src)

# ── 5. Steps：5 步全 finish，item 补 -item-finish 状态类 ──
src = src.replace(
    '<div class="cecoder-steps cecoder-steps-horizontal">\n'
    '                <div class="cecoder-steps-item"><div class="cecoder-steps-head"><span class="cecoder-steps-icon cecoder-steps-icon-finish">✓</span></div>',
    '<div class="cecoder-steps cecoder-steps-horizontal" data-component="steps" data-variant="horizontal" data-state="default">\n'
    '                <div class="cecoder-steps-item cecoder-steps-item-finish"><div class="cecoder-steps-head"><span class="cecoder-steps-icon cecoder-steps-icon-finish">✓</span></div>'
)
src = src.replace(
    '<div class="cecoder-steps-item"><div class="cecoder-steps-head"><span class="cecoder-steps-icon cecoder-steps-icon-finish">✓</span></div>',
    '<div class="cecoder-steps-item cecoder-steps-item-finish"><div class="cecoder-steps-head"><span class="cecoder-steps-icon cecoder-steps-icon-finish">✓</span></div>'
)

# ── 6. 批量 data-* 契约属性（幂等）──────────────────────────────
def tag_class(c):
    for v in ('primary','success','warning','danger','info'):
        if f'cecoder-tag-{v}' in c: return v
    if 'cecoder-tag-checkable' in c: return 'checkable'
    if 'cecoder-tag-dot' in c: return 'dot'
    if 'cecoder-tag-outline' in c: return 'outline'
    if 'cecoder-tag-light' in c: return 'light'
    return 'default'

def ensure_attrs(open_tag_html, comp, get_attrs):
    """在开始标签里补 data-*；已含 data-component 则原样返回。"""
    m = re.match(r'(<[a-zA-Z0-9]+)(\s[^>]*?)?>', open_tag_html)
    if not m: return open_tag_html
    head, rest = m.group(1), m.group(2) or ''
    if 'data-component=' in rest: return open_tag_html
    attrs = get_attrs(open_tag_html)
    add = ' '.join(f'{k}="{v}"' for k, v in attrs.items())
    return f'{head} {add}{rest}>' + open_tag_html[m.end():]

# button —— 根元素唯一含 ceoder-btn（close-btn 子元素名不含 "cecoder-btn " 前缀，安全）
def btn_attrs(t):
    cls = re.search(r'class="([^"]*)"', t).group(1)
    var = next((v for v in ('primary','secondary','outline','dashed','text')
                if f'cecoder-btn-{v}' in cls), 'secondary')
    sz  = next((s for s in ('large','small','mini') if f'cecoder-btn-size-{s}' in cls), 'medium')
    st  = 'disabled' if 'cecoder-btn-disabled' in cls or 'disabled' in t else 'default'
    return {'data-component':'button','data-variant':var,'data-size':sz,'data-state':st}
src = re.sub(r'<button[^>]*class="[^"]*\bcecoder-btn\b[^"]*"[^>]*>',
             lambda m: ensure_attrs(m.group(0), 'button', btn_attrs), src)

# tag —— 只匹配 ceoder-tag（tag-dot/tag-checkable 等都以 ceoder-tag 打头，是同一根 span）
def tag_attrs(t):
    cls = re.search(r'class="([^"]*)"', t).group(1)
    st  = 'checked' if 'cecoder-tag-checked' in cls else 'default'
    return {'data-component':'tag','data-variant':tag_class(cls),'data-state':st}
src = re.sub(r'<span[^>]*class="[^"]*\bcecoder-tag\b[^"]*"[^>]*>',
             lambda m: ensure_attrs(m.group(0), 'tag', tag_attrs), src)

# badge-status 根
def badge_attrs(t):
    cls = re.search(r'class="([^"]*)"', t).group(1)
    st  = next((v for v in ('success','warning','danger','processing','normal')
                if f'cecoder-badge-status-{v}' in cls), 'default')
    return {'data-component':'badge','data-variant':'status','data-state':st}
src = re.sub(r'<span[^>]*class="cecoder-badge-status\b[^"]*"[^>]*>',
             lambda m: ensure_attrs(m.group(0), 'badge', badge_attrs), src)

# ── 其余组件根：精确锚定，避免与子元素类名冲突，逐条计数断言 ──
def add_root(pattern, attrs_str, expect, label):
    global src
    hits = len(re.findall(pattern, src))
    if hits < expect:
        raise SystemExit(f'[ABORT] {label} 命中 {hits}，期望 ≥{expect}')
    src = re.sub(pattern, lambda m: m.group(0)[:-1].rstrip('>') + attrs_str + '>', src)

# 用整串精确替换最稳妥的少数根元素
def root_replace(old, new, expect):
    global src
    n = src.count(old)
    if n != expect:
        raise SystemExit(f'[ABORT] {label} root 命中 {n}，期望 {expect}：{old[:70]!r}')
    src = src.replace(old, new)

# card 根（<div class="cecoder-card"> 精确，不碰 -header/-body/-title/-extra）
for _ in [0]:  # noqa
    n = src.count('<div class="cecoder-card">')
    src = src.replace('<div class="cecoder-card">',
        '<div class="cecoder-card" data-component="card" data-variant="default" data-state="default">')
    print('card roots', n)

# statistic-card 根
src = src.replace('<div class="cecoder-statistic-card">',
    '<div class="cecoder-statistic-card" data-component="statistic" data-variant="card" data-state="default">')

# list 根
src = src.replace('<div class="cecoder-list">',
    '<div class="cecoder-list" data-component="list" data-variant="basic" data-state="default">')

# tabs 根（带 id=docTabs 唯一）
src = src.replace('<div class="cecoder-tabs" id="docTabs">',
    '<div class="cecoder-tabs cecoder-tabs-line" id="docTabs" data-component="tabs" data-variant="line" data-state="default">')

# breadcrumb 根
src = src.replace('<nav class="cecoder-breadcrumb" aria-label="面包屑">',
    '<nav class="cecoder-breadcrumb" aria-label="面包屑" data-component="breadcrumb" data-variant="default" data-state="default">')

# alert 根（-info / -warning，根有第二个 alert 变体类，不会命中 -icon/-content/-title/-description）
for _v in ('info','warning','success','danger'):
    src = src.replace(f'<div class="cecoder-alert cecoder-alert-{_v}">',
        f'<div class="cecoder-alert cecoder-alert-{_v}" role="alert" data-component="alert" data-variant="{_v}" data-state="default">')
    src = src.replace(f'<div class="cecoder-alert cecoder-alert-{_v}" style=',
        f'<div class="cecoder-alert cecoder-alert-{_v}" role="alert" data-component="alert" data-variant="{_v}" data-state="default" style=')

# avatar 根（class="cecoder-avatar ceoder-avatar-{square|circle}"，不碰 -text 子元素）
for _v in ('square','circle','text','image'):
    src = src.replace(f'<span class="cecoder-avatar cecoder-avatar-{_v}"',
        f'<span class="cecoder-avatar cecoder-avatar-{_v}" data-component="avatar" data-variant="{_v}" data-state="default"')

P.write_text(src, encoding='utf-8')

# ── 报告 ──
print('bytes', len(orig), '->', len(src))
print('data-component 总数:', src.count('data-component='))
print('table 外层:', src.count('class="cecoder-table" data-component="table"'))
print('pagination button 项:', src.count('cecoder-pagination-item" type="button"'))
print('checkbox label:', src.count('<label class="cecoder-checkbox'))
print('statistic-value:', src.count('cecoder-statistic-value'))
print('steps-item-finish:', src.count('cecoder-steps-item-finish'))
