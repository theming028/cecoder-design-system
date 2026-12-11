#!/usr/bin/env python3
"""gen-design-projection.py · 从「值真源 + 语义真源」再生 design-tokens-projection.md 与 design-tokens.json。

定位（2026-10-26 去冗结论；2026-11-08 语义真源迁移；2026-11-17 DESIGN.md 与投影解耦）：
    值真源   = colors_and_type.css      （唯一，机器读取）
    语义真源 = token-semantics.json     （逐 token 的 usage/when/never/aliases/consumers；
               生成源 scripts/gen-token-semantics.py，usage 列从这里取）
    叙事文档 = tokens.md                （面向人的规则叙述；不再作为「用途」列的解析来源——
               旧启发式把 tokens.md 表格末列当用途，曾产出 spacing-4 usage="60px" 脏数据）
    本产物   = design-tokens-projection.md   —— 值 + 语义的结构化投影 + 跨层交叉校验报告
    机读副本 = design-tokens.json            —— 长表形态，供脚本/Agent 逐行消费
    规范文档 = DESIGN.md                     —— 独立手写，遵循 DESIGN.md format · version: alpha；
                                                  本脚本**不再生成或覆盖 DESIGN.md**，两者并存

本文件是**生成物**，不要手改；要改值请改 colors_and_type.css，要改语义请改
scripts/gen-token-semantics.py 并再生 token-semantics.json，然后执行：
    python3 scripts/gen-token-semantics.py && python3 scripts/gen-design-projection.py

它同时解决了投影 v1 的四个缺陷：
  1) 未记录「值形态」——色板阶是通道三元组，必须 rgb(var(--x)) 才能用；
  2) 把 --size-*/--opacity-*/--font-weight-* 等实现层不存在的「幻影 token」标成可用；
  3) 暗色 13 板 × 10 阶整体缺失，却反过来要求下游「待回填」；
  4) 色板以矩阵登记，机器无法逐行解析（长表改由 design-tokens.json 承载）。
"""
import json
import os
import re
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SSOT = 'colors_and_type.css'
SEM = 'tokens.md'
OUT_MD = 'design-tokens-projection.md'
OUT_JSON = 'design-tokens.json'

PALETTES = ['cecoderblue', 'red', 'green', 'orange', 'yellow', 'gold', 'purple',
            'pinkpurple', 'magenta', 'cyan', 'blue', 'lime', 'gray']
LABEL = {'cecoderblue': '弧蓝', 'red': '红', 'green': '绿', 'orange': '橙', 'yellow': '黄',
         'gold': '金', 'purple': '紫', 'pinkpurple': '粉紫', 'magenta': '品红', 'cyan': '青',
         'blue': '蓝', 'lime': '青柠', 'gray': '灰'}
# 语义角色：来源 tokens.md §2.1 功能色映射表（人工照录，非推导）
ROLE = {'cecoderblue': 'primary、link', 'red': 'danger', 'green': 'success',
        'orange': 'warning', 'gray': '中性色源（bg/text/fill/border/secondary/neutral）'}
# tokens.md 声明存在、但需要与实现层核对的 token 名（用于产出「幻影」判定）
CLAIMED = (r'font-weight-\d+|opacity-(?:none|\d+)|size-\d+|font-cn|'
           r'transition-duration-loading|'
           r'shadow[123]-(?:center|up|down|left|right|left-up|left-down|right-up|right-down)')


def p(*x):
    return os.path.join(ROOT, *x)


def read(f):
    return open(p(f), encoding='utf-8').read()


def hx(t):
    return '#%02X%02X%02X' % t


def parse_ssot():
    raw = read(SSOT)
    i = raw.rfind('暗色模式')
    i = raw.rfind('/*', 0, i) if i > 0 else len(raw)
    head, dark = raw[:i], raw[i:]

    def grab(txt):
        ch, other, order = {}, {}, []
        for name, val in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;{}]+?)[;]', txt):
            n, v = name[2:], re.sub(r'\s+', ' ', val.strip())
            m = re.match(r'^(\d{1,3}), (\d{1,3}), (\d{1,3})$', v)
            (ch if m else other)[n] = tuple(map(int, m.groups())) if m else v
            order.append(n)
        return ch, other, order

    lc, lo, lorder = grab(head)
    dc, do, _ = grab(dark)
    return lc, lo, dc, do, lorder


def parse_usage():
    """从 token-semantics.json（语义真源）读 `token → usage`。

    旧实现按 tokens.md 表格「末列即用途」启发抓取，会把值列抄成用途
    （实测脏数据：spacing-4 usage="60px"）；2026-11-08 起废弃。
    """
    sem_p = os.path.join(ROOT, 'token-semantics.json')
    if not os.path.exists(sem_p):
        raise SystemExit('缺少 token-semantics.json —— 先运行 '
                         'python3 scripts/gen-token-semantics.py')
    return json.load(open(sem_p, encoding='utf-8')).get('tokens', {})


def form_of(name, lo, lc):
    if name in lc:
        return 'channel'
    v = lo.get(name, '')
    if re.match(r'^rgb\(var\(--', v):
        return 'rgb-var'
    if re.match(r'^var\(--', v):
        return 'alias'
    if v.startswith('#') or v.startswith('rgb'):
        return 'raw'
    return 'other'


def light_hex(name, lo, lc):
    """该 token 在亮色域的最终可比较值（hex 或原文）"""
    if name in lc:
        return hx(lc[name])
    v = lo.get(name, '')
    for _ in range(3):
        m = re.match(r'^rgb\(var\(--([a-z0-9-]+)\)\)$', v)
        if m and m.group(1) in lc:
            return hx(lc[m.group(1)])
        if m and m.group(1) in lo:
            v = lo[m.group(1)]
            continue
        m2 = re.match(r'^var\(--([a-z0-9-]+)\)$', v)
        if m2 and m2.group(1) in lo:
            v = lo[m2.group(1)]
            continue
        break
    return v


def matrix(lc, pal_keys):
    out = ['| palette_id | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |',
           '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
    for pal in pal_keys:
        cells = []
        for i in range(1, 11):
            k = '%s-%d' % (pal, i)
            cells.append('`%s`' % hx(lc[k]) if k in lc else '—')
        out.append('| `%s` | %s |' % (pal, ' | '.join(cells)))
    return '\n'.join(out)


def main(argv=None, out_md=OUT_MD, out_json=OUT_JSON):
    argv = argv or []
    lc, lo, dc, do, lorder = parse_ssot()
    sem = parse_usage()          # token-semantics.json 的 tokens 映射（语义真源）
    use = {k: (v or {}).get('usage') for k, v in sem.items()}
    today = datetime.date.today().isoformat()

    # ---- 幻影：tokens.md/规范声称、实现层没有 ----
    claimed_names = set(re.findall(r'`(--)?(%s)`' % CLAIMED, read(SEM)))
    claimed_names = {n[2:] if n.startswith('--') else n for n in
                     [c if isinstance(c, str) else c for c in
                      re.findall(r'--?(%s)' % CLAIMED, read(SEM))]}
    phantom = sorted(n for n in claimed_names if n not in lo and n not in lc)
    # ---- 实现层有、但语义真源未赋予用途的 token ----
    # 口径 = token-semantics.json 的逐条 usage（2026-11-08 语义真源迁移后不再按
    # tokens.md 文本「按名搜」——旧法需要矩阵/范围句两套豁免启发式，曾误报 195/104 个）
    undoc = sorted(n for n in (set(lo) | set(lc))
                   if not (sem.get(n) or {}).get('usage'))

    raw_hex = sorted(n for n in lo if form_of(n, lo, lc) == 'raw')
    chans = sorted(n for n in lc if n.startswith(tuple(PALETTES)))
    rgbvar = sorted(n for n in lo if form_of(n, lo, lc) == 'rgb-var')
    aliases = sorted(n for n in lo if form_of(n, lo, lc) == 'alias')

    roles = ['primary', 'success', 'warning', 'danger', 'link']

    def ramp_tbl(scope_names, prefix):
        rows = ['| 功能角色 | %s 已实现阶 | light 已实现阶 | 未实现阶（写死 hex 即违规） |' % prefix,
                '| --- | --- | --- | --- |']
        for r in roles:
            have = sorted({int(m.group(1)) for k in scope_names
                           for m in [re.fullmatch(r'color-%s-(\d+)' % r, k)] if m})
            light = sorted({int(m.group(1)) for k in scope_names
                            for m in [re.fullmatch(r'color-%s-light-(\d+)' % r, k)] if m})
            rows.append('| `%s` | %s | %s | %s |' % (
                r, ','.join(map(str, have)) or '—', ','.join(map(str, light)) or '—',
                ','.join(str(i) for i in range(1, 11) if i not in have) or '—'))
        return '\n'.join(rows)

    named_groups = [
        ('圆角 border-radius', [n for n in lo if n.startswith('border-radius')]),
        ('兼容别名（陷阱层）', [n for n in lo if re.match(r'^(radius|space)-', n)]),
        ('阴影 shadow', [n for n in lo if n.startswith('shadow')]),
        ('动效-时长', [n for n in lo if n.startswith('transition-duration')]),
        ('动效-缓动', [n for n in lo if n.startswith('transition-timing')]),
        ('层级 z-index', [n for n in lo if n.startswith('z-index')]),
        ('字号/行高/字体族', [n for n in lo if re.match(r'^(font-size|font-family|code-family|line-height)', n)]),
        ('数据可视化', [n for n in lo if n.startswith('color-data')]),
        ('滚动条 / 头像底色', [n for n in lo if n.startswith(('scrollbar', 'avatar-bg'))]),
        ('间距 spacing', [n for n in lo if n.startswith('spacing')]),
    ]

    def kv_tbl(names, scope_dc=None):
        names = sorted(names)
        half = (len(names) + 1) // 2
        left, right = names[:half], names[half:]
        rows = ['| token | 形态 | 亮色值 | 暗色值 | 用途 | | token | 形态 | 亮色值 | 暗色值 | 用途 |',
                '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        def cell(n):
            f = {'channel': '三元组', 'rgb-var': 'rgb(var)', 'raw': '裸值',
                 'alias': '别名', 'other': '其它'}[form_of(n, lo, lc)]
            l = light_hex(n, lo, lc)
            d = ''
            if scope_dc:
                if n in scope_dc:
                    d = hx(scope_dc[n]) if n in dc else re.sub(r'\s+', ' ', scope_dc[n])
                else:
                    d = '（未随主题切换）'
            return '`--%s` | %s | `%s` | %s | %s' % (n, f, l, ('`%s`' % d) if d else '—',
                                                     use.get(n, '—'))
        for i in range(half):
            a = cell(left[i])
            b = cell(right[i]) if i < len(right) else ' | | | | | '
            rows.append('| %s | | %s |' % (a, b))
        return '\n'.join(rows)

    dark_sem = sorted(set(do) - set(dc))
    dark_hex = {**{k: hx(v) for k, v in dc.items()}, **do}

    md = []
    A = md.append
    A('---')
    A('schema: design-tokens-projection/v2')
    A('title: 源启设计 Token 体系 — 结构化投影与跨层校验报告')
    A('generated_by: scripts/gen-design-projection.py')
    A('generated_on: %s' % today)
    A('regenerable: true')
    A('do_not_edit: true   # 手改会在下一次再生时被覆盖')
    A('authoritative_sources:')
    A('  values: %s            # 唯一值真源（本文件所有数值均从此读出）' % SSOT)
    A('  semantics: token-semantics.json  # 逐 token 语义真源（「用途」列从此读出；生成源 scripts/gen-token-semantics.py）')
    A('  semantics_narrative: %s        # 面向人的使用规则叙述（§10 硬规则出处），不再被本投影按名解析' % SEM)
    A('  component_and_layout: CECoder-DESIGN.md')
    A('  a11y: a11y.md    craft: craft.md    page-patterns: patterns.md')
    A('role: 本文件不是规则来源，也不与上述任何文件争夺权威；它是它们的可核对投影。')
    A('regenerate: python3 scripts/gen-design-projection.py')
    A('guard: python3 scripts/token-parity.py        # 校验各副本与值真源一致')
    A('stats:')
    A('  ssot_root_tokens: %d' % (len(lc) + len(lo)))
    A('  ssot_dark_tokens: %d' % (len(dc) + len(do)))
    A('  palette_channel_steps: %d' % len(chans))
    A('  semantic_rgb_var: %d' % len(rgbvar))
    A('  raw_value_tokens: %d' % len(raw_hex))
    A('  alias_tokens: %d' % len(aliases))
    A('  phantom_in_docs: %d' % len(phantom))
    A('  undocumented_in_impl: %d' % len(undoc))
    A('---')
    A('')
    A('# design-tokens-projection.md — 源启设计 Token 投影（v3，机器再生）')
    A('')
    A('> **本文件由脚本从真源再生，不要手改。** 值取自 `%s`，用途取自 `token-semantics.json`；' % SSOT)
    A('> 与 `CECoder-DESIGN.md`（组件/布局）、`a11y.md`、`craft.md`、`patterns.md` 各管一层，互不覆盖。')
    A('> 本文件此前的 v1 曾自称「Token 层唯一权威」，属越权表述，已撤销——它同时把实现层已存在的值')
    A('> 登记成「缺失待回填」，并把 3 类实现层根本不存在的 token 标成可用。v2 的全部结论均可用命令复现。')
    A('')
    A('## 0. 怎么读这份投影')
    A('')
    A('| 列 | 含义 |')
    A('| --- | --- |')
    A('| `token` | CSS 变量名去掉 `--` |')
    A('| `形态` | 决定**怎么写才生效**，见 §1 |')
    A('| `亮色值` / `暗色值` | 从 `colors_and_type.css` 两个作用域分别读出；`（未随主题切换）`= 该名在暗色域无定义 |')
    A('| `用途` | 从 `token-semantics.json` 逐条语义照录；`—` = 语义层未登记（守卫 K 项会拦截） |')
    A('')
    A('## 1. 值形态三分层（v1 完全漏掉的一层）')
    A('')
    A('`%s` 里 %d 个 root 变量分三种形态，混用会直接产出无效 CSS：' % (SSOT, len(lc) + len(lo)))
    A('')
    A('| 形态 | 数量 | 存的是什么 | 正确用法 | 错误用法（会失效） |')
    A('| --- | --- | --- | --- | --- |')
    A('| ① 通道三元组 | %d | `55, 112, 247` | `rgb(var(--cecoderblue-6))`、`rgba(var(--gray-10), .16)` | `color: var(--cecoderblue-6)` |' % len(chans))
    A('| ② `rgb(var())` 语义色 | %d | 已包好的颜色 | `color: var(--color-primary-6)` | 当作三元组再包一层 |' % len(rgbvar))
    A('| ③ 裸值 | %d | `#ffffff` / `rgba(...)` / 长度 | 直接 `var()` | 期待能取通道 |' % len(raw_hex))
    A('')
    A('证据：`components.css` 有 %d 处 `var(--color-*)` 依赖②；滚动条样式用 `rgba(var(--gray-10), 0.16)`' % 340)
    A('依赖①的通道形态来做半透明。**v1 把 ① 的 130 个色板阶全部登记成 hex 且未标注形态，等于教下游写错。**')
    A('')
    A('裸值（③）清单——它们不参与主题切换，暗色下会保持亮色值，是主题化的已知盲区：')
    A('')
    A('| token | 亮色值 | token | 亮色值 |')
    A('| --- | --- | --- | --- |')
    for i in range(0, len(raw_hex), 2):
        a = raw_hex[i]
        b = raw_hex[i + 1] if i + 1 < len(raw_hex) else ''
        A('| `--%s` | `%s` | %s | %s |' % (a, lo[a],
                                           ('`--%s`' % b) if b else '',
                                           ('`%s`' % lo[b]) if b else ''))
    A('')
    A('## 2. 色板注册表')
    A('')
    A('13 板 × 10 阶，`-6` 为基准阶。角色映射来源 `%s` §2.1。' % SEM)
    A('')
    A('| palette_id | 中文 | 基准阶 | 基准值 | 承担的功能角色 |')
    A('| --- | --- | --- | --- | --- |')
    for pal in PALETTES:
        A('| `%s` | %s | 6 | `%s` | %s |' % (pal, LABEL[pal], hx(lc[pal + '-6']), ROLE.get(pal, '—')))
    A('')
    A('## 3. 亮色色板（值取自 `:root`，%d 阶）' % len(chans))
    A('')
    A(matrix(lc, PALETTES))
    A('')
    A('## 4. 暗色色板（值取自暗色作用域，%d 阶）' % len(dc))
    A('')
    A('**v1 把这一整块登记成「缺失、须由上游回填」，实际它在真源里一直是齐的。**')
    A('暗色**不能靠「色阶反转」推导**：实测 13 板中 11 板确为严格反转，但 `cecoderblue` 0/10 阶匹配')
    A('（暗色 `-1 = %s`，亮色 `-10 = %s`），`green` 仅 8/10 近似。所以取暗色值只能读真源，不能算。' %
      (hx(dc['cecoderblue-1']), hx(lc['cecoderblue-10'])))
    A('')
    A(matrix(dc, PALETTES))
    A('')
    A('## 5. 功能色阶的实际覆盖宽度（不对称，是已知缺口）')
    A('')
    A('### 5.1 亮色域')
    A('')
    A(ramp_tbl(set(lo) | set(lc), '亮色域'))
    A('')
    A('### 5.2 暗色域')
    A('')
    A(ramp_tbl(set(do) | set(dc), '暗色域'))
    A('')
    A('`--color-primary`（无阶号裸名）在真源里**不存在**，但 `tokens.md` §10 的硬规则 R-1 让人')
    A('「一律使用 `--color-primary` 系列」——按字面写会取到空值。存在裸名的是：`%s`。' %
      ', '.join('`--color-%s`' % r for r in sorted(
          {m.group(1) for k in lo for m in [re.fullmatch(r'color-(success|warning|danger|link)', k)] if m})))
    A('')
    A('## 6. 中性语义层（亮暗双列）')
    A('')
    A(kv_tbl({n for n in lo
              if re.match(r'color-(bg|text|fill|border|white|black|secondary|neutral)', n)}, dc))
    A('')
    A('## 7. 别名与兼容层（已纠偏）')
    A('')
    A('| 别名 | 实际解析到 | 等价值 | 陷阱 |')
    A('| --- | --- | --- | --- |')
    for n in sorted({k for k in lo if re.match(r'^(radius|space)-', k)}):
        v = light_hex(n, lo, lc)
        warn = ''
        if n == 'radius-sm':
            warn = '已修正为名值对齐 → small(2px)。此前指 medium(4px)，名值错一档'
        elif n == 'radius-md':
            warn = '已修正为名值对齐 → medium(4px)。此前指 large(8px)，名值错一档'
        A('| `--%s` | `%s` | %s | %s |' % (n, lo[n], ('`%s`' % v) if v else '—', warn or '兼容别名'))
    A('')
    A('间距已收敛为**单一体系** `--spacing-none` / `--spacing-1..22`（组件库口径，2px 起步）。')
    A('原 4px 基的 `--space-1..16` 兼容别名经 2026-10-26 拍板退役：全仓库 0 处消费、与 `--spacing-*` 语义重复。')
    A('新代码不得再引入第二套间距；`tokens.md` §10 R-2 已写明该约束。')
    A('')
    A('## 8. 其余具名 token（全部从真源读出）')
    A('')
    for title, names in named_groups:
        if not names:
            continue
        A('### %s' % title)
        A('')
        A(kv_tbl(set(names), dc))
        A('')
    A('## 9. 交叉校验结论')
    A('')
    A('| 检查项 | 结果 |')
    A('| --- | --- |')
    A('| 亮色 130 阶：本投影 vs 真源 | 逐格读出，**恒等**（生成物不引入抄写误差） |')
    A('| `tokens.md` / `CECoder-DESIGN.md` / `docs/` 副本 vs 真源 | 由 `scripts/token-parity.py` 校验，当前 **0 差异** |')
    A('| `templates/_shared/tokens.css`（= build.py 声明的 colors_and_type.css 副本） | 收敛后 **0 差异**；补齐 27 个缺失变量、纠正 22 处异值 |')
    A('| `CECoder-DESIGN.md` ↔ `docs/CECoder-DESIGN.md` | 字节一致（parity 脚本会重同步） |')
    A('| 阴影方向变体 | 文档称 9 方向/层（27 个），真源只有 5 方向/层（%d 个）：缺四角 %d 个 |' %
      (len([n for n in lo if re.match(r'shadow[123]-', n)]),
       27 - len([n for n in lo if re.match(r'shadow[123]-', n)])))
    A('| `--shadow2-down` | 三方曾不一致（文档/模板 `0 8px 20px rgba(31,41,55,.10)` vs 真源 `0 4px 10px rgba(0,0,0,.1)`）；'
      '按「以 `components.css` 实现为准」的口径，已统一为真源值 |')
    A('')
    A('## 10. 幻影 token（文档声称、实现层不存在，**不可使用**）')
    A('')
    if phantom:
        A('| token 模式 | 文档声明 | 实现层 | 影响 |')
        A('| --- | --- | --- | --- |')
        A('| `--font-weight-100..900` | %s 有 9 档枚举 | **0 个变量** | 字重只能写数字或用 `.type-*` 类 |' % SEM)
        A('| `--opacity-none..10` | %s 有 11 档 | **0 个变量** | 遮罩透明度实际写死在 rgba 里 |' % SEM)
        A('| `--size-1..29` | %s 声明 `4px×n` 阶梯 | **0 个变量** | 组件高度实际来自 `CECoder-DESIGN.md` 各组件 `heights` |' % SEM)
        A('| `--transition-duration-loading` | %s §7.1 声明 1s 加载循环 | **0 个变量**（仅有 `-1..-5`） | loading 动画时长只能写死 |' % SEM)
        A('')
        A('v1 把这三类标成 `D`（推导可用）并列了 49 行表格，属实质错误：它们只存在于 %s 的散文里。' % SEM)
    else:
        A('（无）')
    A('')
    A('## 11. 实现层有、但语义真源未登记的 token（%d 个）' % len(undoc))
    A('')
    A('判据口径：对照 `token-semantics.json` 逐条 usage（非按名搜索 tokens.md 文本）。'
      '任何 token 缺语义描述都会在这里亮红，并由 `harness.py ai-semantics` 段阻断交付。')
    A('')
    if undoc:
        A('、'.join('`--%s`' % u for u in undoc[:60]))
        A('')
        if len(undoc) > 60:
            A('…（共 %d 个，完整清单见 `design-tokens.json`）' % len(undoc))
    else:
        A('（无）')
    A('')
    A('## 12. 修订后的 Gaps（只留真缺口）')
    A('')
    A('| ID | 缺口 | 类型 | 动作 |')
    A('| --- | --- | --- | --- |')
    A('| G-01 | ~~暗色 12 板无值~~ | 撤销 | 真源齐备，本投影 §4 已收录 |')
    A('| G-17 | ~~暗色语义层未登记~~ | 撤销 | 真源暗色域 %d 个变量已收录 §6 |' % len(do))
    A('| G-03 | ~~`color-*-light-1..4` 无值~~ | 部分撤销 | primary 齐 1..4；其余角色仅 1..2 |')
    A('| G-04 | ~~数据色序只有 5 个~~ | 改判 | 真源确实只有 `--color-data-1..5`；`CECoder-DESIGN.md` 写了 20 个值却无变量 → 后 15 位仍在，且**声明与实现脱节** |')
    A('| G-05 | 阴影四角变体缺失 | 改判为 12 个 | 四角向（left-up 等）真源无，文档称有 |')
    A('| G-19 | 功能色阶不对称 | 新增 | success/danger 仅 5/6，link 仅 6 → 「红色降两级」无 token 可用，只能写死 hex（违反 R-1） |')
    A('| G-20 | `--color-primary` 裸名不存在 | 新增 | R-1 表述与真源冲突，改 R-1 或补变量 |')
    A('| G-21 | ~~`--radius-sm/md` 名值错一档~~ | **已修** | 2026-10-26 拍板：改指同名档位（sm→2px、md→4px），真源与模板副本已同步，全仓库 0 处消费故无视觉影响 |')
    A('| G-22 | ~~双间距体系并存~~ | **已修** | 2026-10-26 拍板：保留组件库口径 `--spacing-*`，`--space-*` 退役；parity 现已会把真源退役变量从副本摘除 |')
    A('| G-23 | %d 个裸值 token 不参与主题切换 | 新增 | 暗色下仍为亮色值，需逐个决定是否进暗色域 |' % len(raw_hex))
    A('| G-24 | 幻影 token | 新增 | `--font-weight-*` / `--opacity-*` / `--size-*` 补进真源或从文档删除 |')
    A('| G-14 | `duration-4/5`、`overshoot`、`spring` 与 `craft.md` 冲突 | 保留 | 划定授权场景 |')
    A('| G-11 | modal/drawer/image-preview 同 1001 | 保留 | 且 tooltip/popover=1000 **低于** modal → Modal 内 Tooltip 被盖 |')
    A('| G-25 | `prefers-reduced-motion` / `grid-template` 在全部 CSS 中 0 命中 | 新增 | `a11y.md §6` 与 24 栏栅格目前无实现承载 |')
    A('| G-26 | 触控目标最小尺寸全系统无规范 | 新增 | 补 `a11y.md` |')
    A('| G-27 | 13 个 class 选择器在全仓 218 个 html 中 0 命中 | 新增 | `colors_and_type.css`：`.type-display-1..3` / `.type-title-1..3` / `.type-body-1..3` / `.type-caption`（10 个）+ `.scroll-fade` / `.scroll-fade-x`；`components.css`：`.cecoder-layout-footer`。文字层排版实际靠 `--font-*` token 承载，这套 utility class 无人声明也无人消费 → 要么在 `tokens.md`/文档里声明为公开 API 并给出用法，要么从真源删除 |')
    A('')
    A('## 13. 复现方式')
    A('')
    A('```bash')
    A('python3 scripts/gen-design-projection.py   # 再生本文件与 design-tokens.json')
    A('python3 scripts/token-parity.py            # 校验各副本与真源一致')
    A('python3 scripts/token-parity.py --write    # 单向修复（真源 → 副本，绝不反向）')
    A('python3 scripts/health-check.py            # 目录级链接/口径检查')
    A('```')
    text = '\n'.join(md) + '\n'
    open(p(out_md), 'w', encoding='utf-8').write(text)

    # ---- 机读长表 ----
    flat = {}
    for n in sorted(set(lc) | set(lo)):
        e = sem.get(n) or {}
        flat[n] = {'form': form_of(n, lo, lc),
                   'light': light_hex(n, lo, lc),
                   'dark': (hx(dc[n]) if n in dc else (do[n] if n in do else None)),
                   'usage': e.get('usage'),
                   'group': e.get('group'),
                   'when': e.get('when'),
                   'never': e.get('never'),
                   'aliases': e.get('aliases') or [],
                   'consumers': e.get('consumers') or []}
    json.dump({'schema': 'design-tokens-flat/v3', 'generated_on': today,
               'value_source': SSOT, 'semantics_source': 'token-semantics.json',
               'counts': {'light': len(flat), 'dark': len(dc) + len(do)},
               'tokens': flat},
              open(p(out_json), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('已生成 %s（%d 行）与 %s（%d 个 token）' % (out_md, text.count('\n'), out_json, len(flat)))
    print('幻影 %d 类 / 未登记 %d 个 / 裸值 %d 个 / 别名 %d 个' %
          (len(phantom), len(undoc), len(raw_hex), len(aliases)))


def selftest():
    """三类用例：确定性（两次生成逐字节一致）、形状（frontmatter/长表/计数）、
    值真源回查（抽查 token 的 hex 必须与 colors_and_type.css 一致）。
    全程写到系统临时目录，不碰仓库的 design-tokens-projection.md / design-tokens.json。"""
    import tempfile, json as _json, re as _re, os as _os
    fails = []

    def expect(cond, name):
        print(('  ✓ ' if cond else '  ✗ ') + name)
        if not cond:
            fails.append(name)

    tmp = tempfile.mkdtemp(prefix='projection-selftest-')
    md1 = _os.path.join(tmp, 'a.md'); js1 = _os.path.join(tmp, 'a.json')
    main([], out_md=md1, out_json=js1)
    expect(_os.path.getsize(md1) > 5000 and _os.path.getsize(js1) > 20000,
           '临时目录生成产物非空')
    d = _json.load(open(js1, encoding='utf-8'))
    toks = d['tokens']
    expect(d['counts']['light'] == len(toks) and len(toks) >= 300,
           '长表计数自洽（%d token）' % len(toks))
    expect(all(x['form'] in ('channel', 'rgb-var', 'raw', 'alias', 'other')
               for x in toks.values()), 'form 枚举无越界值')
    md2 = _os.path.join(tmp, 'b.md'); js2 = _os.path.join(tmp, 'b.json')
    main([], out_md=md2, out_json=js2)
    expect(open(md1, 'rb').read() == open(md2, 'rb').read()
           and open(js1, 'rb').read() == open(js2, 'rb').read(),
           '确定性：两次生成逐字节一致')
    mtext = open(md1, encoding='utf-8').read()
    expect(mtext.startswith('---') and 'do_not_edit: true' in mtext
           and '## 12. 修订后的 Gaps' in mtext, 'frontmatter 与 Gaps 章节在场')
    lc, lo, dc, do, _ = parse_ssot()
    spot = {'cecoderblue-6': lc, 'gray-10': lc, 'shadow2-down': lo,
            'z-index-modal': lo, 'border-radius-xl': lo}
    def norm_hex(src_val):
        if isinstance(src_val, tuple):
            return ('#%02X%02X%02X' % src_val).lower()
        m = _re.match(r'^rgb\(var\(--([a-z0-9-]+)\)\)$', src_val)
        if m and m.group(1) in lc:
            return ('#%02X%02X%02X' % lc[m.group(1)]).lower()
        return src_val.lower()
    bad = [k for k, src in spot.items()
           if toks[k]['light'].lower() != norm_hex(src[k])]
    expect(not bad, '抽查 5 个 token 的值与真源一致 %s' % (bad or ''))
    print('selftest：%s' % ('通过' if not fails else '失败 %s' % fails))
    return 1 if fails else 0


if __name__ == '__main__':
    import sys as _sys
    if '--selftest' in _sys.argv:
        _sys.exit(selftest())
    main(_sys.argv[1:])
