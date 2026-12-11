#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
preview-audit.py — 产物验证（DOM/CSS QA + Click Smoke + 截图）
================================================================

性质：给 `EVALUATOR.md §5 证据链` 供料的**取证器**。它只出**事实与客观判据**，
不下「放行/退回」的最终结论 —— 那是 `EVALUATOR.md` 的职责，且其中 R1（通用模板感）
与视觉品牌维度**只能人判**。

设计约束
--------
* 纯 Python 标准库 + 系统 Chrome headless，**零 node 依赖**（本仓无 puppeteer 前提也能跑）。
* 检出的问题按 `阻断 / P0 / P1 / P2` 分级，与 `EVALUATOR.md` 对齐。
* 无 Chrome 时**不报错**：截图层降级为「豁免并标注」（EVALUATOR §5 允许）。

用法
----
    python3 scripts/preview-audit.py dsl/output/resource-list.html --out _review-cases/
    python3 scripts/preview-audit.py dsl/output/*.html --out _review-cases/ --json
    python3 scripts/preview-audit.py <page.html> --no-shot        # 跳过截图
"""
from __future__ import annotations

import glob
import io
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import time

# ---------------------------------------------------------------------------
# 常量
# ---------------------------------------------------------------------------
RAW_TEXT_TAGS = {"script", "style", "textarea", "title"}
VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
             "meta", "param", "source", "track", "wbr"}
# class 命名空间白名单前缀（本体系唯一）
CLASS_PREFIX = "cecoder-"
# 外部**资源**依赖（P0）：加载外部 CSS/JS/字体/图片 ⇒ 破坏自包含与离线
EXTERNAL_PATTERNS = [
    (r'<link\b[^>]*\bhref\s*=\s*["\']https?://', "外部样式表引用"),
    (r'<script\b[^>]*\bsrc\s*=\s*["\']https?://', "外部脚本引用"),
    (r'@import\s+(?:url\()?["\']?https?://', "CSS @import 外部资源"),
    (r'<img\b[^>]*\bsrc\s*=\s*["\']https?://', "外部图片引用"),
    (r'\bcdn\.|unpkg\.|jsdelivr\.|cdnjs\.', "第三方 CDN"),
    (r'lucide|heroicons|font-?awesome', "外部图标库"),
    (r'<link\b[^>]*\b(?:bootstrap|element-ui|antd)[^>]*>', "外部 UI 框架"),
]
# 内容超链接（P2，仅提示）：正文里的 `<a href="http…">` 不影响自包含，
# 但离线打开时点不通 ⇒ 只作提示，不当阻断。
CONTENT_LINK_RE = re.compile(r'<a\b[^>]*\bhref\s*=\s*["\']https?://')
HEX_RE = re.compile(r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')
TAG_RE = re.compile(r'<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|\'[^\']*\'|[^>"\'])*?)(/?)>')
ATTR_RE = re.compile(r'([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"')
CLASS_ATTR_RE = re.compile(r'class="([^"]*)"')
ID_RE = re.compile(r'\bid="([^"]+)"')
OPEN_TARGET_RE = re.compile(r'data-open-target="([^"]+)"')

CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "google-chrome", "chromium", "chromium-browser", "microsoft-edge",
]


# ---- 纠偏指路（AI 消费层 2026-11-08）：报告里每条高频违规附「下一步命令」，
# 让拿到报告的 AI/人知道该引用什么，而不是只知道被扣分。
AUDIT_GUIDE = {
    "hardcoded_hex": "颜色必须走语义 Token：python3 scripts/asset-lookup.py --token \"<用途措辞，如 主按钮/分割线/禁用文字>\"",
    "no_token_usage": "页面完全没用 Token：区块配色查 python3 scripts/asset-lookup.py --token \"卡片背景\" 等，或按 patterns.md 模板起手",
    "non_cecoder_class": "类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约",
    "external_dependency": "禁止外部 CSS 框架/图标库（SKILL.md 硬规则 3）：图标走 components/icon.json 资产，缺件标注待补",
    "unclear_primary_task": "先判页面模式再补主任务：python3 scripts/asset-lookup.py --page \"<页面类型>\"",
    "overlay_no_close_path": "弹层三要素（focus trap + Esc + 遮罩关闭）见 a11y.md §4 与 components/modal.json interaction",
}


class Finding:
    __slots__ = ("level", "code", "message", "evidence")

    def __init__(self, level, code, message, evidence=""):
        self.level, self.code, self.message, self.evidence = level, code, message, evidence

    def guide(self):
        """纠偏指路（AI 消费层 2026-11-08）：给「下一步该查什么」，不只报违规。"""
        g = AUDIT_GUIDE.get(self.code)
        if g and self.code == "hardcoded_hex":
            m = re.search(r"#[0-9a-fA-F]{3,6}", self.message)
            if m:
                g += '；若该色取自设计稿：python3 scripts/asset-lookup.py --hex %s 反查其语义 Token' % m.group(0)
        return g

    def as_dict(self):
        return {"level": self.level, "code": self.code,
                "message": self.message, "evidence": self.evidence,
                "guide": self.guide()}

    def line(self):
        ev = ("　证据：" + self.evidence) if self.evidence else ""
        g = self.guide()
        gx = ("\n  ↳ 指路: " + g) if g else ""
        return "- **%s** `%s` %s%s%s" % (self.level, self.code, self.message, ev, gx)


# ---------------------------------------------------------------------------
# 静态分析
# ---------------------------------------------------------------------------
def strip_raw_text(html):
    """把 <script>/<style>/注释 的内容替换为等长空白，保留行号结构。"""
    out = list(html)
    for m in re.finditer(r'<!--.*?-->', html, re.S):
        for i in range(m.start(), m.end()):
            if out[i] != "\n":
                out[i] = " "
    for tag in RAW_TEXT_TAGS:
        for m in re.finditer(r'<%s\b[^>]*>(.*?)</%s>' % (tag, tag), html, re.S | re.I):
            for i in range(m.start(1), m.end(1)):
                if out[i] != "\n":
                    out[i] = " "
    return "".join(out)


def check_tag_balance(html, findings):
    """标签平衡：只算结构化标签，跳过原始文本与空元素。"""
    clean = strip_raw_text(html)
    stack = []
    for m in TAG_RE.finditer(clean):
        closing, name, _attrs, self_close = m.group(1), m.group(2).lower(), m.group(3), m.group(4)
        if name in VOID_TAGS or self_close:
            continue
        if not closing:
            stack.append((name, clean[:m.start()].count("\n") + 1))
        else:
            if not stack:
                findings.append(Finding("P0", "stray_close_tag",
                                        "出现无匹配的闭合标签 </%s>" % name,
                                        "第 %d 行" % (clean[:m.start()].count("\n") + 1)))
                continue
            top, ln = stack.pop()
            if top != name:
                findings.append(Finding("P0", "tag_mismatch",
                                        "标签嵌套失衡：期望 </%s>，实得 </%s>" % (top, name),
                                        "第 %d 行（<%s> 开于第 %d 行）"
                                        % (clean[:m.start()].count("\n") + 1, top, ln)))
    for name, ln in stack:
        findings.append(Finding("P0", "unclosed_tag", "标签未闭合 <%s>" % name, "第 %d 行" % ln))


def check_hex(html, findings):
    """硬编码色值。

    ⚠ 豁免 `/* DS-INLINE:BEGIN */ … /* DS-INLINE:END */` 区：
    自包含金标页会把 DS 的 token/CSS **整份内联**，而 token 定义本身就是 hex
    （如 --color-white）——那是 DS 真相源，不是页面硬编码。只审计手写区。
    """
    scoped = re.sub(r"/\*\s*DS-INLINE:BEGIN\s*\*/.*?/\*\s*DS-INLINE:END\s*\*/", " ", html, flags=re.S)
    # <meta> 的 content（如 theme-color）是浏览器配置值，无法走 CSS 变量，豁免
    scoped = re.sub(r"<meta\b[^>]*>", " ", scoped)
    for m in HEX_RE.finditer(scoped):
        ln = scoped[:m.start()].count("\n") + 1
        findings.append(Finding("P1", "hardcoded_hex",
                                "硬编码色值 %s（应走 var(--color-*)）" % m.group(0),
                                "第 %d 行" % ln))


def check_external(html, findings):
    """外部依赖检查。

    ⚠ 必须只看**标记区**：本仓页面内联了产品外壳（压缩后的 React bundle），
    其报错字符串里会出现第三方库名（如 `[lucide]: iconNode is required`），
    那不是页面引入的依赖。所以先剥掉 script/style/注释 再扫。
    """
    markup = strip_raw_text(html)
    for pat, desc in EXTERNAL_PATTERNS:
        for m in re.finditer(pat, markup, re.I):
            ln = html[:m.start()].count("\n") + 1
            findings.append(Finding("P0", "external_dependency", desc,
                                    "第 %d 行：%s" % (ln, m.group(0)[:60].replace("\n", " "))))
    # 内容超链接：只提示（离线不可达），不阻断
    for m in CONTENT_LINK_RE.finditer(markup):
        ln = html[:m.start()].count("\n") + 1
        findings.append(Finding("P2", "external_content_link",
                                "正文含外部链接（离线打开点不通）",
                                "第 %d 行：%s" % (ln, m.group(0)[:60].replace("\n", " "))))



def check_local_assets(html, findings, page_path):
    """链接/脚本的**本地相对**资源必须真实存在。

    ⚠ 本检查由 mobile.html 事故催生：其 CSS href 多写了一层 ../，
    页面从 10-13 起就以无样式渲染，静态审计却全程绿灯——
    因为没有任何检查验证「链接的资源真的加载得到」。"""
    base = os.path.dirname(os.path.abspath(page_path))
    # ⚠ 必须剥掉注释：DS 的 colors_and_type.css 头部有一行
    #   「用法: <link rel="stylesheet" href="colors_and_type.css">」
    #   直接扫全文会把它当成真实引用，导致**每一个内联了 DS 的页面**
    #   都恒定报 P0（既有模板页同样中招）。行号仍按原文计算。
    for m in re.finditer(r'<(?:link|script)\b[^>]*?(?:href|src)="([^"]+)"[^>]*>', strip_raw_text(html)):
        url = m.group(1).strip()
        if not url or url.startswith(('http://', 'https://', '//', 'data:', '#')):
            continue
        if not url.endswith(('.css', '.js')):
            continue
        path = os.path.normpath(os.path.join(base, url.split('?')[0].split('#')[0]))
        if not os.path.exists(path):
            ln = html[:m.start()].count("\n") + 1
            findings.append(Finding("P0", "missing_local_asset",
                                    "本地资源不存在: %s（页面将丢失样式/行为）" % url,
                                    "第 %d 行" % ln))


def check_classes(html, findings):
    """class 命名空间。

    ⚠ 必须只看**标记区**：高保真页的 JS 会拼类名
    （`…cecoder-tag-' + tone + '"`），直接扫全文会把 `+` / `tone` / `'`
    当成类名 ⇒ 必然误报。所以先剥掉 script/style/注释 再扫。
    """
    bad = {}
    for m in CLASS_ATTR_RE.finditer(strip_raw_text(html)):
        for c in m.group(1).split():
            if not c.startswith(CLASS_PREFIX):
                bad.setdefault(c, html[:m.start()].count("\n") + 1)
    for c, ln in sorted(bad.items(), key=lambda kv: kv[1]):
        findings.append(Finding("P1", "non_cecoder_class",
                                "class %r 不在 cecoder-* 命名空间" % c, "第 %d 行" % ln))


def _hidden_by_ancestor(html, pos):
    """遮罩是否被**祖先**隐藏（`hidden` 属性或内联 `display:none`）。

    本仓页面的弹层常写成：
        <div class="td-coop" hidden>
          <div class="cecoder-modal-wrapper">
            <div class="cecoder-modal-mask">…
    即隐藏靠**上溯若干层**的祖先，自身与直接父级都没有隐藏声明。
    只看自身或直接父级都会误报 ⇒ 这里**逐层上溯**：
    候选祖先的判据 = 「从它的开标签到遮罩之间，`<div` 与 `</div>` 数相等」（说明它尚未闭合）。
    """
    seg = html[:pos]
    opens = list(re.finditer(r'<div\b[^>]*>', seg))
    for cand in reversed(opens):
        between = seg[cand.end():]
        if between.count("<div") != between.count("</div>"):
            continue                      # 该 div 在遮罩之前已闭合 ⇒ 不是祖先
        tag = cand.group(0)
        if re.search(r'\bhidden\b', tag):
            return True
        if re.search(r'display\s*:\s*none', tag, re.I):
            return True
    return False


def check_overlay_hidden(html, findings):
    """弹层默认隐藏（硬规则：遮罩不得默认可见）。"""
    for m in re.finditer(r'<div class="cecoder-(modal|drawer)-mask"[^>]*>', html):
        seg = m.group(0).replace(" ", "")
        ln = html[:m.start()].count("\n") + 1
        if "display:none" in seg:
            continue
        if _hidden_by_ancestor(html, m.start()):
            continue
        findings.append(Finding("P0", "overlay_visible_by_default",
                                "%s 遮罩未默认隐藏（自身无 display:none、祖先也无 hidden）" % m.group(1),
                                "第 %d 行" % ln))


def check_click_smoke(html, findings, profile="ds"):
    """Click Smoke：openTarget 是否指向存在的弹层；data-close 是否在遮罩内。"""
    ids = set(ID_RE.findall(html))
    targets = OPEN_TARGET_RE.findall(html)
    for t in targets:
        if t.startswith("#") and t[1:] not in ids:
            findings.append(Finding("P0", "dangling_open_target",
                                    "data-open-target=%r 指向的弹层不存在" % t))
    for t in targets:
        if not t.startswith("#"):
            findings.append(Finding("P1", "invalid_open_target",
                                    "data-open-target 应为 #id 形式，实得 %r" % t))
    # 每个遮罩必须至少有一个关闭路径
    for m in re.finditer(r'<div class="cecoder-(modal|drawer)-mask"[^>]*id="([^"]+)"', html):
        oid = m.group(2)
        seg = html[m.start():m.start() + 20000]
        end = seg.find("</div>\n    </div>")
        seg = seg[:end + 20] if end > 0 else seg
        if "data-close" not in seg:
            findings.append(Finding("P0", "overlay_no_close_path",
                                    "弹层 #%s 没有任何 data-close 关闭路径" % oid))
    # 主任务可辨（R2 的机器可判部分）——仅对「页面」判定；
    # 组件片段（preview/component-*.html）没有页面级主任务是设计使然
    if profile != "fragment" and \
            "cecoder-page-header-title" not in html and "cecoder-btn-primary" not in html:
        findings.append(Finding("P0", "unclear_primary_task",
                                "既无 PageHeader 主标题、也无主 CTA ⇒ 疑似 R2"))


def check_token_usage(html, findings):
    """是否真的用了 Token（CSS 变量）而非纯魔法数字。"""
    if "--color-" not in html:
        findings.append(Finding("P1", "no_token_usage", "全文未出现任何 --color-* Token"))


def static_audit(html, profile="ds", page_path=""):
    """profile=ds：DS 严格档（新生成/编译产物）。
    profile=legacy：既有手工高保真原型页（本仓 pages/*.html）——
        这类页面按设计**拥有自己的页面级 class 命名空间**、且把 DS 的 CSS 全量内联
        （内联副本里必然含 token 定义用的 hex），所以**豁免**「class 命名空间」与
        「硬编码 hex」两条；其余检查（标签平衡 / 外部依赖 / 弹层默认隐藏 /
        Click Smoke / Token 使用）一律照查 —— 这些是**真 bug 的探针**，与命名口径无关。
    """
    f = []
    check_tag_balance(html, f)
    check_external(html, f)
    check_overlay_hidden(html, f)
    check_click_smoke(html, f, profile)
    check_token_usage(html, f)
    check_local_assets(html, f, page_path)
    if profile == "ds":
        check_hex(html, f)
        check_classes(html, f)
    return f


# ---------------------------------------------------------------------------
# 截图（Chrome headless）
# ---------------------------------------------------------------------------
def find_chrome():
    for c in CHROME_CANDIDATES:
        if os.path.sep in c:
            if os.path.isfile(c):
                return c
        else:
            p = shutil.which(c)
            if p:
                return p
    return None


def _png_size(path):
    """读 PNG IHDR 的宽高（不依赖 PIL）。非 PNG 或头损坏返回 None。"""
    try:
        with open(path, 'rb') as fh:
            head = fh.read(24)
    except OSError:
        return None
    if len(head) < 24 or not head.startswith(b'\x89PNG\r\n\x1a\n'):
        return None
    w, h = struct.unpack('>II', head[16:24])
    return (w, h)


def screenshot_ex(page_abs, out_png, chrome):
    """Chrome headless 截首屏 1440×1000，并**自证本轮真的写了这张图**。

    返回 (path | None, diag)。diag.status ∈
      fresh      本轮写出的新图（唯一可比较的状态）
      stale      out_png 存在但不是本轮写的 —— 上一轮的残留
      failed     两种 headless 模式都没产出文件
      no-chrome  本机没有 Chrome

    为什么要自证：out_png 的路径在多轮之间是固定的（如 _audit/visual/<name>.png）。
    Chrome 崩溃、90s 超时或静默失败时，只判断「文件存在且非空」会把**上一轮留下的
    旧图**当成本轮结果返回；下游拿旧图和基线比出 0 差异，于是报 PASS —— 这是一次
    「从未观测到现状却声称通过」的假绿。口径参照 Stageshow scripts/film.mjs：
    采样不可信就降级为 inconclusive 并单列退出码，绝不给假通过。

    ⚠ 本机实测：不加 `--no-sandbox` 会直接 "Failed to initialize sandbox" +
      "GPU process isn't usable. Goodbye." ⇒ 截图静默失败。故固定带上，
      并用独立 `--user-data-dir` 避免与用户正在使用的 Chrome profile 冲突。
    """
    start_ns = time.time_ns()
    diag = {'status': 'failed', 'mode': None, 'bytes': 0, 'size': None,
            'age_ms': 0, 'error': ''}
    if not chrome:
        diag['status'] = 'no-chrome'
        diag['error'] = '未找到 Chrome/Chromium'
        return None, diag
    common = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
              "--hide-scrollbars", "--force-device-scale-factor=1",
              "--window-size=1440,1000", "--virtual-time-budget=2500",
              "--user-data-dir=" + os.path.join("/tmp", "chrome-yq-audit"),
              "--screenshot=" + out_png, "file://" + page_abs]
    last_err = ''
    for mode in ("--headless=new", "--headless"):
        diag['mode'] = mode
        try:
            r = subprocess.run([chrome, mode] + common, stdout=subprocess.DEVNULL,
                               stderr=subprocess.PIPE, timeout=90, check=False)
            last_err = (r.stderr or b'').decode('utf-8', 'replace').strip()
        except Exception as e:                      # 含 90s TimeoutExpired
            last_err = '%s: %s' % (type(e).__name__, e)
        if not (os.path.isfile(out_png) and os.path.getsize(out_png) > 0):
            continue
        st = os.stat(out_png)
        diag['bytes'] = st.st_size
        diag['size'] = _png_size(out_png)
        diag['age_ms'] = (start_ns - st.st_mtime_ns) // 10 ** 6
        if st.st_mtime_ns >= start_ns:
            diag['status'] = 'fresh'
            diag['error'] = last_err[:200]
            return out_png, diag
        diag['status'] = 'stale'                    # 旧图：继续试下一种 mode，不当成本轮结果
    diag['error'] = last_err[:200]
    return None, diag


def screenshot(page_abs, out_png, chrome):
    """兼容旧调用点：只有本轮新写的图才算成功，其余一律返回 None。"""
    path, _ = screenshot_ex(page_abs, out_png, chrome)
    return path


# ---------------------------------------------------------------------------
# 报告
# ---------------------------------------------------------------------------
LEVEL_ORDER = ["阻断", "P0", "P1", "P2"]


def audit_one(path, out_dir, chrome, want_shot=True, profile="ds"):
    html = io.open(path, encoding="utf-8").read()
    name = os.path.splitext(os.path.basename(path))[0]
    # profile 自动路由：组件片段页不适用页面级 R2（2026-10-26 全量 sweep 后确立）
    if not profile or profile == "ds":
        norm = os.path.abspath(path).replace(os.sep, "/")
        if "/preview/component-" in norm:
            profile = "fragment"
        elif "/pages/" in norm:
            profile = "legacy"      # 设计稿工程产物：自持命名空间，豁免 hex/类名，其余照查
    findings = static_audit(html, profile, page_path=os.path.abspath(path))

    shot = None
    shot_note = ""
    if want_shot:
        if chrome:
            shot, sdiag = screenshot_ex(
                os.path.abspath(path), os.path.join(out_dir, name + "-1440x1000.png"), chrome)
            shot_note = ("已生成 %s" % ('x'.join(map(str, sdiag['size'])) if sdiag['size'] else '?')
                         if shot else "本轮未产出新图（%s）" % sdiag['status'])
        else:
            shot_note = "豁免并标注（本机未找到 Chrome）"
    else:
        shot_note = "按要求跳过"

    p0 = [f for f in findings if f.level == "P0"]
    p1 = [f for f in findings if f.level == "P1"]
    p2 = [f for f in findings if f.level == "P2"]
    blocking = [f for f in findings if f.level == "阻断"]
    verdict = "reject" if (blocking or p0) else "pass"

    md = ["# 产物审计报告 · %s" % os.path.basename(path), ""]
    md.append("- 文件：`%s`（%d 字符 / %d 行）" % (path, len(html), len(html.splitlines())))
    md.append("- 结论（机器可判部分）：**%s**（0 阻断 + 0 P0 即通过）"
              % ("通过" if verdict == "pass" else "不通过"))
    md.append("- 截图：%s" % shot_note)
    md.append("- ⚠ 本报告**不含**放行终判；R1（通用模板感）与视觉品牌维度**只能人判**（EVALUATOR.md §5、§8）")
    md.append("")
    for lv, items in (("阻断", blocking), ("P0", p0), ("P1", p1), ("P2", p2)):
        md.append("## %s（%d）" % (lv, len(items)))
        md.extend([f.line() for f in items] or ["- 无"])
        md.append("")

    report_path = os.path.join(out_dir, name + "-audit-report.md")
    io.open(report_path, "w", encoding="utf-8", newline="").write("\n".join(md) + "\n")

    return {
        "page": os.path.basename(path),
        "profile": profile,
        "chars": len(html),
        "lines": len(html.splitlines()),
        "verdictMech": verdict,
        "counts": {"blocking": len(blocking), "P0": len(p0), "P1": len(p1), "P2": len(p2)},
        "findings": [f.as_dict() for f in findings],
        "screenshot": shot or "",
        "screenshotNote": shot_note,
        "report": report_path,
        "humanOnly": ["R1 generic_template_output（领域语义）", "视觉品牌维度", "对比度实测复核"],
    }


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    as_json = "--json" in argv
    want_shot = "--no-shot" not in argv
    profile = "ds"
    if "--profile" in argv:
        i = argv.index("--profile")
        if i + 1 < len(argv):
            profile = argv[i + 1]
            args = [a for a in args if a != profile]
    out_dir = "_review-cases"
    if "--out" in argv:
        i = argv.index("--out")
        if i + 1 < len(argv):
            out_dir = argv[i + 1]
            args = [a for a in args if a != out_dir]
    pages = []
    for a in args:
        pages.extend(sorted(glob.glob(a)) or [a])
    if not pages:
        sys.stderr.write("用法：preview-audit.py <page.html ...> --out DIR [--json] [--no-shot]\n")
        return 2
    os.makedirs(out_dir, exist_ok=True)
    chrome = find_chrome()

    results = []
    for p in pages:
        if not os.path.isfile(p):
            results.append({"page": p, "error": "文件不存在"})
            continue
        r = audit_one(p, out_dir, chrome, want_shot, profile)
        results.append(r)
        if not as_json:
            c = r["counts"]
            print("  %-28s [%s] %s  阻断%d P0=%d P1=%d P2=%d  截图:%s"
                  % (r["page"], profile, "通过" if r["verdictMech"] == "pass" else "不通过",
                     c["blocking"], c["P0"], c["P1"], c["P2"], r["screenshotNote"]))
            for f in r["findings"]:
                print("      " + f["level"] + " " + f["message"] + (("｜" + f["evidence"]) if f["evidence"] else ""))

    if as_json:
        print(json.dumps({"ok": all(r.get("verdictMech") == "pass" for r in results),
                          "chrome": chrome or "", "results": results},
                         ensure_ascii=False, indent=2))
    else:
        bad = [r for r in results if r.get("verdictMech") != "pass"]
        print("\n审计完成：%d 个页面，%d 个存在阻断/P0。" % (len(results), len(bad)))
        print("报告目录：%s" % out_dir)
        print("⚠ 放行终判请见 EVALUATOR.md：R1 与视觉品牌维度只能人判。")
    return 0 if all(r.get("verdictMech") == "pass" for r in results) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
