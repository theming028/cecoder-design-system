#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
yq-build.py — cecoder Page DSL 编译器（DSL YAML → 自包含单文件 HTML）
=======================================================================

性质：**受控生成**。页面不是 AI 自由发挥，而是 `schema 约束 + emitter 装配 + 模板同源`。
样式全部由 L1 tokens（colors_and_type.css）/ L2 契约（components.css）承载，
DSL 只描述「结构 + 组件引用 + props + 数据」。

用法
----
    # 编译（产物落 <out>/<meta.name>.html；默认 out = dsl/output）
    python3 scripts/yq-build.py dsl/examples/resource-list.yq.yaml --out dsl/output

    # 只校验不写文件，失败时输出结构化 JSON（供 LLM 回喂重试）
    python3 scripts/yq-build.py --json dsl/examples/resource-list.yq.yaml

    # 回归验证：把 dsl/examples/*.yq.yaml 重编译，与 dsl/output/*.html 做结构比对
    python3 scripts/yq-build.py --verify

    # 只看支持的组件清单
    python3 scripts/yq-build.py --list

依赖
----
    pyyaml + jsonschema（本仓开发环境已装；缺则 pip install pyyaml jsonschema）

设计约束
--------
* 产物必须**自包含**（内联 CSS 引用为外链 + 内联脚手架样式），可 file:// 直接打开。
* emitter 负责全部样式细节；DSL 侧不出现任何颜色/间距/圆角字面值。
* 未支持的组件 slug 在编译期**报错**（不静默跳过），避免「文件里有、页面里没有」。
"""
from __future__ import annotations

import io
import json
import os
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.stderr.write("缺少依赖 pyyaml：pip install pyyaml\n")
    raise
try:
    import jsonschema
except ImportError:  # pragma: no cover
    sys.stderr.write("缺少依赖 jsonschema：pip install jsonschema\n")
    raise

DS_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # cecoder-design-system/
SCHEMA_PATH = os.path.join(DS_ROOT, "dsl", "schema.json")
REGISTRY_PATH = os.path.join(DS_ROOT, "component-registry.json")
EXAMPLES_DIR = os.path.join(DS_ROOT, "dsl", "examples")
DEFAULT_OUT = os.path.join(DS_ROOT, "dsl", "output")

# 产物相对 DS 根的静态资源路径（产物位于 dsl/output/ ⇒ 上跳两级）
ASSET_PREFIX = "../../"

# ---------------------------------------------------------------------------
# 内置图标（线性、1px 描边；禁用外部图标库）
# 值 = (viewBox, 尺寸, 内部路径)
# ---------------------------------------------------------------------------
ICONS = {
    "plus":         ("0 0 12 12", 12, '<path d="M6 1v10M1 6h10"/>'),
    "close":        ("0 0 12 12", 14, '<path d="M3 3l6 6M9 3l-6 6"/>'),
    "search":       ("0 0 16 16", 14, '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>'),
    "calendar":     ("0 0 16 16", 14, '<rect x="2" y="3.5" width="12" height="10.5" rx="1.5"/><path d="M2 7h12M5.5 2v3M10.5 2v3"/>'),
    "chevron-down": ("0 0 12 12", 12, '<path d="M2 4l4 4 4-4"/>'),
    "chevron-left": ("0 0 12 12", 12, '<path d="M7.5 2l-4 4 4 4"/>'),
    "chevron-right": ("0 0 12 12", 12, '<path d="M4.5 2l4 4-4 4"/>'),
}


def icon(name, size=None):
    """渲染内置图标 SVG。未知图标名 → 报错（禁自造路径）。"""
    if name not in ICONS:
        raise BuildError("未知内置图标 %r；可用：%s" % (name, ", ".join(sorted(ICONS))))
    vb, default_size, inner = ICONS[name]
    s = size or default_size
    return ('<svg viewBox="%s" width="%d" height="%d" fill="none" stroke="currentColor" '
            'stroke-width="1.5" stroke-linecap="round">%s</svg>' % (vb, s, s, inner))


class BuildError(Exception):
    """编译期错误（含定位信息），供 --json 结构化输出。"""


# ---------------------------------------------------------------------------
# 页面外壳（固定部分）
# ---------------------------------------------------------------------------
SCAFFOLD_CSS = """    * { box-sizing: border-box; }
    body { margin: 0; }
    button { font-family: var(--font-family); }
    .cecoder-page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--spacing-7); flex-wrap: wrap; gap: var(--spacing-4); }
    .cecoder-page-header-title { font-size: var(--font-size-title-2); font-weight: 600; color: var(--color-text-1); margin: 0; }
    .cecoder-page-header-subtitle { font-size: var(--font-size-body-3); color: var(--color-text-3); margin: 0; }
    .cecoder-page-header > div:first-child { display: flex; align-items: baseline; gap: var(--spacing-6); }
    .cecoder-page-header-extra { display: flex; align-items: center; gap: var(--spacing-4); }
    .cecoder-filter-bar { display: flex; align-items: center; flex-wrap: wrap; gap: var(--spacing-4); padding: var(--spacing-7); margin-bottom: var(--spacing-7); background: var(--color-bg-2); border: 1px solid var(--color-border-2); border-radius: var(--border-radius-medium); }
    .cecoder-filter-item { display: inline-flex; flex-direction: column; gap: var(--spacing-2); }
    .cecoder-filter-label { font-size: var(--font-size-body-1); color: var(--color-text-3); }
    .cecoder-filter-actions { display: inline-flex; gap: var(--spacing-3); margin-left: auto; align-items: flex-end; }
    .cecoder-table-operation { white-space: nowrap; text-align: left; }"""

HEAD_TMPL = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>{title}</title>
  <link rel="stylesheet" href="{p}colors_and_type.css">
  <link rel="stylesheet" href="{p}components.css">
  <link rel="stylesheet" href="{p}templates/ui-controls.css">
  <style>
{css}
  </style>
</head>
<body>
"""

FOOT_TMPL = """<script src="{p}templates/ui-controls.js"></script>
<script>
(function () {{
  var lastFocus = null;   // 打开弹层前的焦点，关闭后归还

  function openOverlay(ov) {{
    if (!ov) return;
    lastFocus = document.activeElement;
    ov.style.display = (ov.classList.contains('cecoder-modal-mask') ? 'flex' : 'block');
    ov.setAttribute('data-state', 'open');
    // 焦点移入弹层：优先第一个可聚焦控件，否则弹层容器自身（tabindex=-1 由此处补）
    var dialog = ov.querySelector('[role="dialog"]') || ov;
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    var f = dialog.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    (f || dialog).focus();
  }}

  function closeOverlay(mask) {{
    if (!mask) return;
    mask.style.display = 'none';
    mask.setAttribute('data-state', 'closed');
    if (lastFocus && lastFocus.focus) {{ lastFocus.focus(); }}
    lastFocus = null;
  }}

  function topOverlay() {{
    var all = document.querySelectorAll(
      '.cecoder-modal-mask, .cecoder-drawer-mask');
    for (var i = all.length - 1; i >= 0; i--) {{
      if (all[i].style.display !== 'none') return all[i];
    }}
    return null;
  }}

  document.addEventListener('click', function (ev) {{
    var openBtn = ev.target.closest && ev.target.closest('[data-open-target]');
    if (openBtn) {{
      // openTarget 允许写成 "#id"（选择器习惯）或 "id"；getElementById 不认前导 #，
      // 首版直接用原值查找 ⇒ 所有带 # 的打开按钮点了毫无反应（静默失效）。
      var sel = openBtn.getAttribute('data-open-target') || '';
      sel = sel.replace(/^#/, '');
      var tgt = document.getElementById(sel);
      if (!tgt && sel) {{ try {{ tgt = document.querySelector(sel); }} catch (e) {{}} }}
      openOverlay(tgt);
    }}
    var closeBtn = ev.target.closest && ev.target.closest('[data-close]');
    if (closeBtn) {{
      closeOverlay(closeBtn.closest('.cecoder-modal-mask, .cecoder-drawer-mask'));
    }}
    // 点遮罩空白处关闭（仅 modal；drawer 的遮罩点即关与原件一致）
    if (ev.target.classList && (ev.target.classList.contains('cecoder-modal-mask')
        || ev.target.classList.contains('cecoder-drawer-mask'))) {{
      closeOverlay(ev.target);
    }}
  }});

  // Esc 关闭最上层弹层（a11y.md §4 弹层三要素之一）
  document.addEventListener('keydown', function (ev) {{
    if (ev.key !== 'Escape' && ev.keyCode !== 27) return;
    var top = topOverlay();
    if (top) {{ ev.preventDefault(); closeOverlay(top); }}
  }});

  // 焦点锁定：Tab / Shift+Tab 在弹层内循环（a11y.md §4 弹层三要素之二）
  document.addEventListener('keydown', function (ev) {{
    if (ev.key !== 'Tab') return;
    var top = topOverlay();
    if (!top) return;
    var f = top.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    // 可见性判据不用 offsetParent：无头环境（jsdom）恒为 null，且 display:none 下
    // 祖先也为 null，两者无法区分。改查 getClientRects / computedStyle，jsdom 可跑。
    var list = Array.prototype.filter.call(f, function (el) {{
      if (el.disabled || el.getAttribute('aria-hidden') === 'true') return false;
      var cs = window.getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      return true;
    }});
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) {{
      ev.preventDefault(); last.focus();
    }} else if (!ev.shiftKey && document.activeElement === last) {{
      ev.preventDefault(); first.focus();
    }}
  }});
}})();
</script>
</body>
</html>
<!-- 由 yq-build.py 从 {name}.yq.yaml 生成（pattern: {pattern}） -->
"""

# ---------------------------------------------------------------------------
# 小工具
# ---------------------------------------------------------------------------
BUTTON_VARIANT = {
    "primary":   "cecoder-btn-primary",
    "secondary": "cecoder-btn-secondary",
    "outline":   "cecoder-btn-outline",
    "dashed":    "cecoder-btn-dashed",
    "text":      "cecoder-btn-text",
    "danger":    "cecoder-btn-danger",
}
BUTTON_SIZE = {
    "mini":    "cecoder-btn-size-mini",
    "small":   "cecoder-btn-size-small",
    "default": "cecoder-btn-size-default",
    "large":   "cecoder-btn-size-large",
}
TAG_TONE = {
    "primary": "cecoder-tag-primary",
    "success": "cecoder-tag-success",
    "warning": "cecoder-tag-warning",
    "danger":  "cecoder-tag-danger",
    "info":    "cecoder-tag-info",
    "normal":  "cecoder-tag-normal",
}
STATUS_COLOR = {
    "success": "var(--color-success-6)",
    "warning": "var(--color-warning-6)",
    "danger":  "var(--color-danger-6)",
    "primary": "var(--color-primary-6)",
    "info":    "var(--color-text-3)",
    "normal":  "var(--color-text-3)",
}
# 列渲染器白名单（对齐 dsl/schema.json 的 column.render）
RENDERERS = {"text", "link", "tag", "rowActions"}

_GROUP_SEP = lambda v: "{: }".format(v) if isinstance(v, int) else str(v)   # noqa: E731


def _attr(s):
    """把 props 里的散值转成 HTML 属性串（None / False 不输出）。"""
    return s


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


# ---------------------------------------------------------------------------
# emitters —— 每个返回「以 col 0 起、以 \n 收」的多行 HTML
# ---------------------------------------------------------------------------
def emit_button(p, text, slots, tree, ctx):
    variant = p.get("variant")
    cls = ["cecoder-btn"]
    # danger 是 status 轴，不是 hierarchy 轴（见 components/button.json）：
    # 它替换 primary/secondary 之类的层级类，而不是与它们并列。
    # 首版两者都追加，产出 `cecoder-btn-primary cecoder-btn-danger` —— 语义矛盾且
    # 被 lint 判为「危险操作标成主按钮」（实测命中 task-list 的确认删除弹窗）。
    is_danger = bool(p.get("danger"))
    if is_danger:
        cls.append("cecoder-btn-danger-text" if variant == "text" else "cecoder-btn-danger")
    elif variant and variant in BUTTON_VARIANT:
        cls.append(BUTTON_VARIANT[variant])
    cls.append(BUTTON_SIZE.get(p.get("size", "default"), BUTTON_SIZE["default"]))
    attrs = ""
    if p.get("openTarget"):
        attrs += ' data-open-target="%s"' % p["openTarget"]
    if p.get("closeTarget"):
        # 原件口径：closeTarget 统一渲染为 data-close（由产物 JS 就近找遮罩关闭，不用目标值）
        attrs += " data-close"
    body = ""
    if p.get("icon"):
        body = icon(p["icon"]) + "\n            "
    return '<button class="%s"%s>%s%s</button>\n' % (" ".join(cls), attrs, body, esc(text or ""))


def emit_input(p, text, slots, tree, ctx):
    style = ' style="width:%spx;"' % p["width"] if p.get("width") else ""
    out = '<div class="cecoder-input-wrapper"%s>\n' % style
    if p.get("prefixIcon"):
        out += '            <span class="cecoder-input-prefix">%s</span>\n' % icon(p["prefixIcon"])
    ip = ""
    if p.get("placeholder") is not None:
        ip += ' placeholder="%s"' % esc(p["placeholder"])
    if p.get("value") is not None:
        ip += ' value="%s"' % esc(p["value"])
    if p.get("readonly"):
        ip += " readonly"
    out += '            <input class="cecoder-input"%s>\n' % ip
    out += "          </div>\n"
    return out


def emit_select(p, text, slots, tree, ctx):
    style = ' style="width:%spx;"' % p["width"] if p.get("width") else ""
    options = p.get("options") or []
    value = p.get("value", options[0] if options else "")
    lis = []
    for opt in options:
        sel = (str(opt) == str(value))
        lis.append('<li class="cecoder-select-option%s" role="option" aria-selected="%s">%s</li>'
                   % (" cecoder-select-option-selected" if sel else "",
                      "true" if sel else "false", esc(opt)))
    return ('<div class="cecoder-select" data-component="select" data-variant="single" '
            'data-state="default"%s>\n'
            '            <div class="cecoder-select-view" tabindex="0" role="combobox" '
            'aria-expanded="false" aria-haspopup="listbox">\n'
            '              <span class="cecoder-select-view-text">%s</span>\n'
            '              <span class="cecoder-select-suffix">\n'
            '                %s\n'
            '              </span>\n'
            '            </div>\n'
            '            <div class="cecoder-select-popup" style="display:none;">\n'
            '              <ul class="cecoder-select-option-list" role="listbox">\n'
            '%s\n'
            '              </ul>\n'
            '            </div>\n'
            '          </div>\n'
            % (style, esc(value), icon("chevron-down"), "\n".join(lis)))


def emit_date_picker(p, text, slots, tree, ctx):
    style = ' style="width:%spx;"' % p["width"] if p.get("width") else ""
    return ('<div class="cecoder-date-picker" data-component="date-picker" data-variant="%s" '
            'data-state="default"%s>\n'
            '            <div class="cecoder-input-wrapper" role="combobox" aria-expanded="false" tabindex="0">\n'
            '              <input class="cecoder-input" value="%s" readonly>\n'
            '              <span class="cecoder-input-suffix">\n'
            '                %s\n'
            '              </span>\n'
            '            </div>\n'
            '            <div class="cecoder-date-picker-popup" style="display:none;"></div>\n'
            '          </div>\n'
            % (p.get("variant", "default"), style, esc(p.get("value", "")), icon("calendar")))


def emit_radio(p, text, slots, tree, ctx):
    checked = " checked" if p.get("checked") else ""
    name = ' name="%s"' % p["name"] if p.get("name") else ""
    label = p.get("text") if p.get("text") is not None else text
    return ('<label class="cecoder-radio" data-component="radio">\n'
            '        <input type="radio" class="cecoder-radio-input"%s%s>\n'
            '        <span class="cecoder-radio-mask"></span>\n'
            '        <span>%s</span>\n'
            '      </label>\n'
            % (name, checked, esc(label or "")))


def emit_checkbox(p, text, slots, tree, ctx):
    checked = bool(p.get("checked"))
    label = p.get("text") if p.get("text") is not None else text
    return ('<label class="cecoder-checkbox%s" data-component="checkbox" data-variant="default" '
            'data-state="%s">\n'
            '        <input type="checkbox" class="cecoder-checkbox-input"%s>\n'
            '        <span class="cecoder-checkbox-mask"></span>\n'
            '        <span class="cecoder-checkbox-text">%s</span>\n'
            '      </label>\n'
            % (" cecoder-checkbox-checked" if checked else "",
               "checked" if checked else "default",
               " checked" if checked else "",
               esc(label or "")))


def emit_switch(p, text, slots, tree, ctx):
    checked = bool(p.get("checked"))
    label = p.get("checkText", "开") if checked else p.get("unCheckText", "关")
    return ('<button class="cecoder-switch%s" role="switch" aria-checked="%s" data-component="switch" '
            'data-variant="default" data-state="%s">\n'
            '        <span class="cecoder-switch-handle"></span>\n'
            '        <span class="cecoder-switch-text">%s</span>\n'
            '      </button>\n'
            % (" cecoder-switch-checked" if checked else "",
               "true" if checked else "false",
               "checked" if checked else "default",
               esc(label)))


def emit_tag(p, text, slots, tree, ctx):
    tone = TAG_TONE.get(p.get("tone", "normal"), TAG_TONE["normal"])
    return '<span class="cecoder-tag cecoder-tag-light %s">%s</span>\n' % (tone, esc(text or ""))


def emit_statistic(p, text, slots, tree, ctx):
    title = p.get("title", "")
    value = p.get("value", "")
    if p.get("groupSeparator"):
        value = _GROUP_SEP(value)
    out = ('<div class="cecoder-statistic" data-component="statistic" data-variant="default" '
           'data-state="default" style="background:var(--color-bg-2);border:1px solid '
           'var(--color-border-2);border-radius:var(--border-radius-large);padding:16px 20px;'
           'min-width:160px;">\n'
           '        <div class="cecoder-statistic-title" style="font-size:12px;color:var(--color-text-3);">%s</div>\n'
           '        <div class="cecoder-statistic-content" style="font-size:28px;font-weight:600;'
           'color:var(--color-text-1);margin-top:8px;display:flex;align-items:baseline;">\n'
           '          <span class="cecoder-statistic-value">%s</span>'
           % (esc(title), esc(value)))
    if p.get("suffix"):
        out += ('<span class="cecoder-statistic-suffix" style="font-size:14px;color:var(--color-text-3);'
                'margin-left:4px;">%s</span>' % esc(p["suffix"]))
    if p.get("compare"):
        color = STATUS_COLOR.get(p.get("status", "normal"), STATUS_COLOR["normal"])
        arrow = "▲" if p.get("direction", "up") == "up" else "▼"
        out += ('<span class="cecoder-statistic-compare" style="font-size:12px;color:%s;'
                'margin-left:8px;">%s%s</span>' % (color, arrow, esc(p["compare"])))
    out += "\n        </div>\n      </div>\n"
    return out


def emit_card(p, text, slots, tree, ctx):
    out = '<div class="cecoder-card">\n'
    if p.get("title"):
        out += '        <div class="cecoder-card-header">\n'
        out += '          <span class="cecoder-card-header-title">%s</span>\n' % esc(p["title"])
        if p.get("extra"):
            out += ('          <span style="font-size:var(--font-size-body-1); color:var(--color-text-3);">'
                    '%s</span>\n' % esc(p["extra"]))
        out += "        </div>\n"
    out += "        " + "".join(emit(n, ctx) for n in tree)
    out += "      </div>\n"
    return out


def emit_form(p, text, slots, tree, ctx):
    return ('<div class="cecoder-form" data-component="form" data-layout="%s" data-state="default">\n'
            '  %s</div>\n' % (p.get("layout", "vertical"), "".join(emit(n, ctx) for n in tree)))


def emit_form_item(p, text, slots, tree, ctx):
    # 原件口径：子件之间以换行分隔、且**不带尾换行** —— 这样 form-control 的收口 </div>
    # 会紧贴最后一个子件的收口（`          </div></div>`），help 文本同理。
    children = "\n".join(emit(n, ctx).rstrip("\n") for n in tree)
    help_html = ('\n        <div class="cecoder-form-help">%s</div>' % esc(p["help"])) if p.get("help") else ""
    return ('<div class="cecoder-form-item" data-component="form-item">\n'
            '        <label class="cecoder-form-label%s">%s</label>\n'
            '        <div class="cecoder-form-control">%s%s</div>\n'
            '      </div>\n'
            % (" cecoder-form-label-required" if p.get("required") else "",
               esc(p.get("label", "")), children, help_html))


def emit_tabs(p, text, slots, tree, ctx):
    items = p.get("items") or []
    active = p.get("active", 0)
    tabs = "".join(
        '<div class="cecoder-tabs-tab%s" role="tab" aria-selected="%s" tabindex="%d">%s</div>'
        % (" cecoder-tabs-tab-active" if i == active else "",
           "true" if i == active else "false",
           0 if i == active else -1, esc(it.get("title", "")))
        for i, it in enumerate(items))
    pane = "".join(emit(n, ctx) for n in slots.get("pane", []))
    return ('<div class="cecoder-tabs cecoder-tabs-%s" data-component="tabs" data-variant="%s" '
            'data-state="default" style="width:100%%;">\n'
            '        <div class="cecoder-tabs-header" role="tablist">\n'
            '          %s\n'
            '        </div>\n'
            '        <div class="cecoder-tabs-content" role="tabpanel">\n'
            '          %s        </div>\n'
            '      </div>\n'
            % (p.get("variant", "line"), p.get("variant", "line"), tabs, pane))


def emit_filter_item(p, text, slots, tree, ctx):
    out = '        <div class="cecoder-filter-item">\n'
    out += '          <span class="cecoder-filter-label">%s</span>\n' % esc(p.get("label", ""))
    if p.get("options"):
        # 下拉/勾选组筛选：**原件未实现**（属「静态筛选项，无动态过滤」缺口）。
        # 与金标保持一致：留一行空缩进，不臆造组件。补 emitter 前不要在这里发明结构。
        out += "          \n"
    else:
        out += "          " + "".join(emit(n, ctx) for n in tree)
    out += "        </div>\n"
    return out


def emit_filter_bar(p, text, slots, tree, ctx):
    items = "".join(emit(n, ctx) for n in slots.get("items", []))
    actions = slots.get("actions", [])
    act = ""
    if actions:
        btns = [emit(n, ctx).rstrip("\n") for n in actions]
        act = ('        <div class="cecoder-filter-actions">\n          '
               + "\n          ".join(btns) + "\n        </div>\n")
    return '<div class="cecoder-filter-bar">\n' + items + act + "      </div>\n"


def emit_page_header(p, text, slots, tree, ctx):
    out = '<div class="cecoder-page-header">\n        <div>\n'
    out += '          <h2 class="cecoder-page-header-title">%s</h2>\n' % esc(p.get("title", ""))
    if p.get("subtitle"):
        out += '          <div class="cecoder-page-header-subtitle">%s</div>\n' % esc(p["subtitle"])
    out += "        </div>\n"
    extra = slots.get("extra", [])
    out += '        <div class="cecoder-page-header-extra">\n'
    out += "          " + "".join(emit(n, ctx) for n in extra)
    out += "        </div>\n"
    out += "      </div>\n"
    return out


def _pager_html(pg):
    total, current, last = pg.get("total", 0), pg.get("current", 1), pg.get("last", 1)
    if last <= 7:
        pages = list(range(1, last + 1))
    elif current <= 3:
        pages = [1, 2, 3, "…", last]
    elif current >= last - 2:
        pages = [1, "…", last - 2, last - 1, last]
    else:
        pages = [1, "…", current - 1, current, current + 1, "…", last]
    out = '          <div class="cecoder-pagination">\n'
    out += ('            <button class="cecoder-pagination-item" aria-label="上一页">%s</button>\n'
            % icon("chevron-left"))
    for n in pages:
        if n == "…":
            out += '            <button class="cecoder-pagination-item cecoder-pagination-item-ellipsis">…</button>\n'
        else:
            out += ('            <button class="cecoder-pagination-item%s">%d</button>\n'
                    % (" cecoder-pagination-item-active" if n == current else "", n))
    out += ('            <button class="cecoder-pagination-item" aria-label="下一页">%s</button>\n'
            % icon("chevron-right"))
    out += '            <span class="cecoder-pagination-jumper">共 %d 条</span>\n' % total
    out += "          </div>\n        </div>\n"
    return out


def emit_table(p, text, slots, tree, ctx):
    columns = p.get("columns") or []
    data = p.get("data") or []
    selectable = bool(p.get("selectable"))

    # 表头
    ths = []
    if selectable:
        ths.append('                <th class="cecoder-table-th cecoder-table-checkbox" style="width:40px;">\n'
                   '                  <label class="cecoder-checkbox"><input type="checkbox" '
                   'class="cecoder-checkbox-input"><span class="cecoder-checkbox-mask"></span></label>\n'
                   "                </th>")
    for col in columns:
        cls = "cecoder-table-th"
        if col.get("render") == "rowActions":
            cls += " cecoder-table-operation"
        ths.append('                <th class="%s">%s</th>' % (cls, esc(col.get("title", ""))))

    # 行
    trs = []
    for row in data:
        cells = []
        if selectable:
            cells.append('                <td class="cecoder-table-td cecoder-table-checkbox">\n'
                         '                  <label class="cecoder-checkbox"><input type="checkbox" '
                         'class="cecoder-checkbox-input"><span class="cecoder-checkbox-mask"></span></label>\n'
                         "                </td>")
        for col in columns:
            r = col.get("render", "text")
            if r not in RENDERERS:
                raise BuildError("列 %r 的 render=%r 不在白名单 %s"
                                 % (col.get("field"), r, sorted(RENDERERS)))
            val = row.get(col.get("field"), "")
            if r == "tag":
                tmap = col.get("tagMap") or {}
                tone = tmap.get(str(val))
                # 原件口径：tagMap 未命中 ⇒ 只给 light，不加任何 tone 档
                cls_tag = "cecoder-tag cecoder-tag-light" + (
                    " " + TAG_TONE.get(tone, TAG_TONE["normal"]) if tone else "")
                inner = '<span class="%s">%s</span>' % (cls_tag, esc(val))
            elif r == "link":
                inner = '<a class="cecoder-link" href="#">%s</a>' % esc(val)
            elif r == "rowActions":
                btns = []
                for a in col.get("actions") or []:
                    ap = {"variant": "text", "size": "mini"}
                    atext = a
                    if isinstance(a, dict):
                        ap.update({k: v for k, v in a.items() if k != "text"})
                        atext = a.get("text", "")
                    # 原件口径：行内「删除」自动带危险色
                    if atext == "删除":
                        ap["danger"] = True
                    btns.append(emit_button(ap, atext, {}, [], ctx).rstrip("\n"))
                inner = "\n                  ".join(btns)
            else:
                inner = esc(val)
            cls = "cecoder-table-td"
            if r == "rowActions":
                cls += " cecoder-table-operation"
            cells.append('                <td class="%s">\n                  %s\n                </td>'
                         % (cls, inner))
        trs.append('              <tr class="cecoder-table-tr">\n' + "\n".join(cells) + "\n              </tr>")

    out = '<div class="cecoder-table-container" style="padding:0 16px;">\n'
    out += '          <table class="cecoder-table-content">\n'
    out += "            <thead>\n"
    out += '              <tr class="cecoder-table-tr">\n'
    out += "                " + "\n".join(ths) + "\n"
    out += "              </tr>\n"
    out += "            </thead>\n"
    out += "            <tbody>\n"
    out += "              " + "\n".join(trs) + "\n"
    out += "            </tbody>\n"
    out += "          </table>\n"
    out += "        </div>\n"
    if p.get("pagination"):
        out += '        <div class="cecoder-table-pagination" style="padding:16px;">\n'
        out += _pager_html(p["pagination"])
    return out


def _overlay(p, text, slots, tree, ctx, kind):
    oid = p.get("id")
    if not oid:
        raise BuildError("%s 必须提供 props.id（作为 openTarget 的锚点）" % kind)
    title = p.get("title", "")
    close_btn = ('          <button class="cecoder-modal-close-btn" aria-label="关闭" data-close>\n'
                 '          %s\n'
                 '        </button>\n' % icon("close"))
    body = "".join(emit(n, ctx) for n in tree)
    if kind == "modal":
        width = p.get("width", 520)
        out = ('<div class="cecoder-modal-mask" data-component="modal" data-state="closed" id="%s" '
               'style="display:none; position:fixed; inset:0; z-index:1000; align-items:flex-start; '
               'justify-content:center; padding:48px; overflow-y:auto;">\n'
               '      <div class="cecoder-modal" role="dialog" aria-modal="true" aria-label="%s" '
               'style="width:%dpx; background:var(--color-bg-2); box-shadow:var(--shadow3-down); margin:0 auto;">\n'
               '        <div class="cecoder-modal-header">\n'
               '          <div class="cecoder-modal-title">%s</div>\n'
               '%s'
               '        </div>\n'
               '        <div class="cecoder-modal-content">%s        </div>\n'
               % (oid, esc(title), width, esc(title), close_btn, body))
        footer = slots.get("footer", [])
        if footer:
            btns = [emit(n, ctx).rstrip("\n") for n in footer]
            out += '      <div class="cecoder-modal-footer">\n          '
            out += "\n          ".join(btns)
            out += "\n      </div>\n"
        out += "      </div>\n    </div>\n"
        return out
    width = p.get("width", 400)
    out = ('<div class="cecoder-drawer-mask" data-component="drawer" data-state="closed" id="%s" '
           'style="display:none; position:fixed; inset:0; z-index:1000; background:var(--color-mask-bg);">\n'
           '      <div class="cecoder-drawer" role="dialog" aria-modal="true" aria-label="%s" '
           'style="position:absolute; top:0; right:0; width:%dpx; height:100%%; background:var(--color-bg-2); '
           'box-shadow:var(--shadow3-down);">\n'
           '        <div class="cecoder-drawer-header">\n'
           '          <div class="cecoder-drawer-title">%s</div>\n'
           '%s'
           '        </div>\n'
           '        <div class="cecoder-drawer-content">%s        </div>\n'
           % (oid, esc(title), width, esc(title), close_btn, body))
    out += "      </div>\n    </div>\n"
    return out


def emit_modal(p, text, slots, tree, ctx):
    return _overlay(p, text, slots, tree, ctx, "modal")


def emit_drawer(p, text, slots, tree, ctx):
    return _overlay(p, text, slots, tree, ctx, "drawer")


EMITTERS = {
    "button": emit_button,
    "input": emit_input,
    "select": emit_select,
    "date-picker": emit_date_picker,
    "radio": emit_radio,
    "checkbox": emit_checkbox,
    "switch": emit_switch,
    "tag": emit_tag,
    "statistic": emit_statistic,
    "card": emit_card,
    "form": emit_form,
    "form-item": emit_form_item,
    "tabs": emit_tabs,
    "filter-item": emit_filter_item,
    "filter-bar": emit_filter_bar,
    "page-header": emit_page_header,
    "table": emit_table,
    "modal": emit_modal,
    "drawer": emit_drawer,
}
# 页面级组合件（非官方组件，由本编译器合成；top-nav/sidenav-menu 由 layout 段驱动）
PAGE_LEVEL = {"page-header", "filter-bar", "filter-item", "top-nav", "sidenav-menu"}
# ---- P0_EMITTERS：可编译的组件白名单（docs/prd-to-dsl.md §5 与此保持一致）----
P0_EMITTERS = sorted(set(EMITTERS) | PAGE_LEVEL)


def emit(node, ctx):
    if not isinstance(node, dict) or "c" not in node:
        raise BuildError("节点必须是含 c 字段的对象，实得 %r" % (node,))
    slug = node["c"]
    if slug not in EMITTERS:
        raise BuildError("未知组件 c=%r（可用：%s）" % (slug, ", ".join(P0_EMITTERS)))
    if ctx.get("registry") is not None and slug not in PAGE_LEVEL and slug not in ctx["registry"]:
        # 软告警：官方注册表里没这个 slug（可能是注册表命名差异或新增件）。
        # 硬门禁由 EMITTERS 白名单承担 —— 真正编不出来的 slug 上面已经报错。
        ctx.setdefault("warned", set())
        if slug not in ctx["warned"]:
            ctx["warned"].add(slug)
            sys.stderr.write("  ⚠ 组件 %r 不在 component-registry.json（仍按本编译器实现编译）\n" % slug)
    return EMITTERS[slug](node.get("props") or {}, node.get("text"), node.get("slots") or {},
                          node.get("tree") or [], ctx)


# ---------------------------------------------------------------------------
# 布局外壳
# ---------------------------------------------------------------------------
def emit_layout(layout, ctx):
    if not layout:
        return "", ""
    tn = layout.get("top-nav") or {}
    sn = layout.get("sidenav") or {}
    out = '<div style="width:100%; height:100vh; overflow:hidden; display:flex; flex-direction:column;">\n'
    if tn:
        links = "".join("<span>%s</span>" % esc(l) for l in (tn.get("links") or []))
        user = tn.get("user") or ""
        out += '  <header class="cecoder-top-nav" style="height:48px; background:var(--color-bg-2); '
        out += 'box-shadow:var(--shadow1-down); display:flex; align-items:center; '
        out += 'justify-content:space-between; padding:0 16px;">\n'
        out += '    <div style="display:flex; align-items:center; gap:12px;">\n'
        out += '      <strong style="font-size:15px; color:var(--color-text-1);">' + esc(tn.get("logo", "")) + '</strong>\n'
        out += '      <span style="color:var(--color-text-3); font-size:12px;">' + esc(tn.get("subtitle", "")) + '</span>\n'
        out += '    </div>\n'
        out += '    <div style="display:flex; align-items:center; gap:16px; font-size:12px; '
        out += 'color:var(--color-text-2);">\n'
        out += '      ' + links + '\n'
        out += '      <span style="width:24px;height:24px;border-radius:50%;background:var(--color-primary-6);'
        out += 'color:var(--color-white);display:flex;align-items:center;justify-content:center;'
        out += 'font-size:12px;">' + esc(user[:1]) + '</span>\n'
        out += '    </div>\n'
        out += '  </header>\n'
    out += '  <div style="display:flex; flex:1; overflow:hidden;">\n'
    if sn:
        out += '    <aside class="cecoder-sidenav" style="width:200px; background:var(--color-menu-light-bg); '
        out += 'border-right:1px solid var(--color-border-1); padding:8px 0; overflow-y:auto;">\n'
        out += '      <div class="cecoder-menu cecoder-menu-vertical">\n'
        for grp in sn.get("menu") or []:
            out += '        <div class="cecoder-menu-group-title">%s</div>\n' % esc(grp.get("group", ""))
            for it in grp.get("items") or []:
                out += ('        <div class="cecoder-menu-item%s">%s</div>\n'
                        % (" cecoder-menu-item-selected" if it.get("selected") else "", esc(it.get("text", ""))))
        out += "      </div>\n    </aside>\n"
    out += '    <main style="flex:1; overflow-y:auto; background:var(--color-bg-1); padding:20px;">\n'
    tail = "    </main>\n  </div>\n</div>\n"
    return out, tail


# ---------------------------------------------------------------------------
# 编译
# ---------------------------------------------------------------------------
def load_registry():
    try:
        reg = json.load(io.open(REGISTRY_PATH, encoding="utf-8"))
    except Exception:
        return None
    slugs = set()
    comps = reg.get("components")
    if isinstance(comps, list):
        for c in comps:
            if isinstance(c, dict) and c.get("slug"):
                slugs.add(c["slug"])
            elif isinstance(c, str):
                slugs.add(c)
    elif isinstance(comps, dict):
        slugs.update(comps.keys())
    return slugs or None


def validate(doc):
    """用 dsl/schema.json 校验；返回错误列表（空=通过）。"""
    schema = json.load(io.open(SCHEMA_PATH, encoding="utf-8"))
    v = jsonschema.Draft7Validator(schema)
    errs = []
    for e in sorted(v.iter_errors(doc), key=lambda e: list(e.absolute_path)):
        errs.append({"path": "/".join(str(x) for x in e.absolute_path) or "<root>",
                     "message": e.message})
    return errs


def compile_doc(doc, registry):
    meta = doc.get("meta") or {}
    ctx = {"registry": registry}
    head = HEAD_TMPL.format(title=esc(meta.get("title", "")), p=ASSET_PREFIX, css=SCAFFOLD_CSS)
    layout_open, layout_tail = emit_layout(doc.get("layout"), ctx)
    body = "".join(emit(n, ctx) for n in (doc.get("tree") or []))
    foot = FOOT_TMPL.format(p=ASSET_PREFIX, name=meta.get("name", ""), pattern=meta.get("pattern", ""))
    return head + layout_open + body + layout_tail + foot


# ---------------------------------------------------------------------------
# 结构比对（--verify 用）
# ---------------------------------------------------------------------------
_TOKEN_RE = re.compile(r"<[^>]+>|[^<]+")


def tokens(html):
    """把 HTML 归一为「标签 + 非空文本」token 流（忽略全部缩进/换行差异）。"""
    out = []
    for m in _TOKEN_RE.finditer(html):
        t = m.group(0)
        if t.startswith("<"):
            out.append(t)
        else:
            t = t.strip()
            if t:
                out.append(t)
    return out


def structural_diff(a, b, limit=20):
    """返回 (是否等价, 差异摘要列表)。"""
    ta, tb = tokens(a), tokens(b)
    if ta == tb:
        return True, []
    diffs = []
    for i in range(max(len(ta), len(tb))):
        x = ta[i] if i < len(ta) else "<缺>"
        y = tb[i] if i < len(tb) else "<缺>"
        if x != y:
            diffs.append("#%d\n    实际: %s\n    预期: %s" % (i, x, y))
        if len(diffs) >= limit:
            diffs.append("…（仅显示前 %d 处）" % limit)
            break
    return False, diffs


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------
def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    as_json = "--json" in argv
    do_verify = "--verify" in argv
    if "--list" in argv:
        print("\n".join(P0_EMITTERS))
        return 0
    out_dir = DEFAULT_OUT
    if "--out" in argv:
        i = argv.index("--out")
        if i + 1 < len(argv):
            out_dir = argv[i + 1]
            args = [a for a in args if a != out_dir]

    # ---- verify 模式：examples/*.yq.yaml 重编译 vs dsl/output/*.html ----
    if do_verify:
        registry = load_registry()
        ok = True
        pairs = 0
        for fn in sorted(os.listdir(EXAMPLES_DIR)):
            if not fn.endswith(".yq.yaml"):
                continue
            name = fn[:-len(".yq.yaml")]
            ref = os.path.join(DEFAULT_OUT, name + ".html")
            if not os.path.isfile(ref):
                alt = os.path.join(DEFAULT_OUT, "demo-" + name + ".html")
                ref = alt if os.path.isfile(alt) else None
            if not ref:
                print("  %-20s 跳过（无金标产物）" % name)
                continue
            pairs += 1
            doc = yaml.safe_load(io.open(os.path.join(EXAMPLES_DIR, fn), encoding="utf-8"))
            got = compile_doc(doc, registry)
            want = io.open(ref, encoding="utf-8").read()
            same, diffs = structural_diff(got, want)
            byte_eq = (got == want)
            print("  %-20s 结构等价=%s 字节一致=%s" % (name, "是" if same else "否",
                                                     "是" if byte_eq else "否"))
            if not same:
                ok = False
                for d in diffs:
                    print("      " + d)
        print("\n--verify：%d 对样本%s" % (pairs, "全部结构等价 ✓" if ok else "存在结构差异 ✗"))
        return 0 if ok else 1

    if not args:
        sys.stderr.write("用法：yq-build.py <page.yq.yaml> [--out DIR] [--json] [--verify] [--list]\n")
        return 2

    src = args[0]
    raw = io.open(src, encoding="utf-8").read()
    try:
        doc = yaml.safe_load(raw)
    except Exception as e:
        if as_json:
            print(json.dumps({"ok": False, "stage": "yaml", "errors": [{"message": str(e)}]},
                             ensure_ascii=False, indent=2))
        else:
            sys.stderr.write("YAML 解析失败：%s\n" % e)
        return 1

    errs = validate(doc)
    if errs:
        if as_json:
            print(json.dumps({"ok": False, "stage": "schema", "errors": errs},
                             ensure_ascii=False, indent=2))
        else:
            sys.stderr.write("schema 校验失败（%d 条）：\n" % len(errs))
            for e in errs:
                sys.stderr.write("  %s: %s\n" % (e["path"], e["message"]))
        return 1

    try:
        html = compile_doc(doc, load_registry())
    except BuildError as e:
        if as_json:
            print(json.dumps({"ok": False, "stage": "emit", "errors": [{"message": str(e)}]},
                             ensure_ascii=False, indent=2))
        else:
            sys.stderr.write("编译失败：%s\n" % e)
        return 1

    if as_json:
        print(json.dumps({"ok": True, "stage": "emit",
                          "name": doc["meta"]["name"], "lines": len(html.splitlines()),
                          "chars": len(html), "tokens": len(tokens(html))},
                         ensure_ascii=False, indent=2))
        return 0

    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, doc["meta"]["name"] + ".html")
    io.open(out_path, "w", encoding="utf-8", newline="").write(html)
    print("✓ %s -> %s（%d 行）" % (os.path.basename(src), out_path, len(html.splitlines())))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
