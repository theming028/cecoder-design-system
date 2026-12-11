#!/usr/bin/env python3
"""gen-tokens-visual-colors.py — 生成 tokens-visual.html 的颜色清单数据块。

为什么需要生成器：画廊页此前把 130 个色板 hex 硬抄在 JS 数组里（受控副本，
token-parity 只校验、不回写，改值要手工同步，漏同步就是「校验通过但页面是旧值」的假绿）。
本生成器只产出 **token 名 + 分组 + 语义**（名字是稳定契约，不是值），
色块的实际颜色由页面运行时 `getComputedStyle(var(--x))` 从 colors_and_type.css 取——
值真源唯一，暗色模式自动跟着切。

产出块（夹在 HTML 的标记之间，勿手改）：
    var COLOR_GROUPS = [
      {id:'palette-cecoderblue', title:'弧蓝 cecoderblue 1..10', names:['cecoderblue-1', ...]},
      ...
    ];

分组口径 = token-semantics.json 的 group + 名字模式：
    基础色板（13 板 × 10 阶）→ 功能色（primary/success/warning/danger/link 1..10 + light-1..4）
    → 中性语义（text/fill/border/bg/neutral/secondary/white/black/popup）
    → 组件专用（tooltip/spin/menu/mask/purple-6/border 别名）
    → 头像底色 avatar-bg-1..7 → 图表序列 color-data-1..5

用法：python3 scripts/gen-tokens-visual-colors.py [--check]
退出码：0 一致/已写入；1 漂移或有未归组的颜色 token（新加颜色必须进画廊）。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSS = ROOT / 'colors_and_type.css'
SEM = ROOT / 'token-semantics.json'
PAGE = ROOT / 'tokens-visual.html'
BEGIN = '/* @gen:color-inventory:begin */'
END = '/* @gen:color-inventory:end */'

PALETTES = ['cecoderblue', 'red', 'green', 'orange', 'yellow', 'gold', 'purple',
            'pinkpurple', 'magenta', 'cyan', 'blue', 'lime', 'gray']
PAL_CN = {'cecoderblue': '弧蓝', 'red': '红', 'green': '绿', 'orange': '橙', 'yellow': '黄',
          'gold': '金', 'purple': '紫', 'pinkpurple': '粉紫', 'magenta': '品红', 'cyan': '青',
          'blue': '蓝', 'lime': '青柠', 'gray': '灰'}
ROLES = ['primary', 'success', 'warning', 'danger', 'link']
ROLE_CN = {'primary': '主色', 'success': '成功', 'warning': '警告', 'danger': '危险', 'link': '链接'}


def _step_in(name, prefix, hi):
    """`--<prefix>-N` 且 N ∈ 1..hi。不能用 [1-hi] 字符类（hi≥10 会漏 2..9，实测踩过）。"""
    m = re.match(r'^%s-(\d+)$' % prefix, name)
    return bool(m) and 1 <= int(m.group(1)) <= hi


def color_tokens():
    """CSS 亮色段里所有颜色类 token 名（判定：通道阶 / color-* / avatar-bg-* 且值为色）。"""
    head = CSS.read_text(encoding='utf-8').split("body[cecoder-theme='dark']")[0]
    decl = dict(re.findall(r'--([a-z0-9-]+)\s*:\s*([^;]+);', head))
    chan = {'%s-%d' % (p, i) for p in PALETTES for i in range(1, 11)}
    out = []
    for n, v in decl.items():
        if n in chan:
            out.append(n)
            continue
        if re.match(r'^(color-|avatar-bg-)', n) and re.match(r'\s*(#|rgba?\(|var\(--)', v):
            out.append(n)
    return set(out), chan


def name_key(n):
    """确定性排序键：按段拆分，数字段按数值比，其余按字典序。

    必须稳定——此前直接迭代 set，Python 哈希随机化会让每次生成的清单顺序不同
    （实测同一条 弧蓝 组先后产出 `第 4 级` / `第 9 级` 两种 usage，守卫随之假报漂移）。
    """
    parts = re.split(r'(-)', n)
    return tuple(int(p) if p.isdigit() else p for p in parts)


def build_groups():
    implemented, chan = color_tokens()
    sem = json.loads(SEM.read_text(encoding='utf-8'))['tokens'] if SEM.exists() else {}
    groups, taken = [], set()

    def take(pred, title_fn, group_id, rgb=False):
        names = sorted((n for n in implemented if pred(n) and n not in taken), key=name_key)
        for n in names:
            taken.add(n)
        if not names:
            return
        groups.append({'id': group_id, 'title': title_fn(names), 'names': names,
                       'rgb': rgb,
                       'usage': (sem.get(names[0], {}) or {}).get('usage') or ''})

    for p in PALETTES:
        # 通道阶存的是裸三元组（如 55, 112, 247），页面必须 rgb(var(--x)) 才渲染得出
        take(lambda n, p=p: n in chan and n.startswith(p + '-'),
             lambda _n, p=p: '%s %s · 1..10 阶（用法 rgb(var(--x))）' % (PAL_CN[p], p),
             'palette-' + p, rgb=True)
    for r in ROLES:
        take(lambda n, r=r: re.match(r'^color-%s-\d+$' % r, n),
             lambda _n, r=r: '%s --color-%s-1..10（基准 6）' % (ROLE_CN[r], r),
             'func-' + r)
        take(lambda n, r=r: re.match(r'^color-%s-light-\d+$' % r, n),
             lambda _n, r=r: '%s浅底 --color-%s-light-1..4' % (ROLE_CN[r], r),
             'func-' + r + '-light')
    for fam, cn in [('text', '文字层级'), ('bg', '背景层级'), ('fill', '填充层级'),
                    ('border', '边框层级'), ('neutral', '中性色阶别名')]:
        hi = {'text': 4, 'bg': 5, 'fill': 4, 'border': 4, 'neutral': 10}[fam]
        take(lambda n, fam=fam, hi=hi: _step_in(n, 'color-' + fam, hi),
             lambda _n, fam=fam, cn=cn: '%s --color-%s-*' % (cn, fam), 'neutral-' + fam)
    take(lambda n: re.match(r'^color-(primary|success|warning|danger|link)$', n)
         or re.match(r'^color-(link-hover)$', n),
         lambda _n: '角色别名与 hover 态（无档位后缀）', 'role-alias')
    take(lambda n: re.match(r'^color-secondary(-hover|-active|-disabled)?$', n),
         lambda _n: '次级按钮底 4 档', 'secondary')
    take(lambda n: n in ('color-white', 'color-black', 'color-bg-white', 'color-bg-popup', 'color-border'),
         lambda _n: '恒定色与弹层/边框别名', 'constants')
    take(lambda n: re.match(r'^color-(tooltip-bg|spin-layer-bg|menu-light-bg|menu-dark-bg|menu-dark-hover|mask-bg|purple-6)$', n),
         lambda _n: '组件专用色（Tooltip/Spin/Menu/遮罩/紫标）', 'component')
    take(lambda n: re.match(r'^avatar-bg-\d+$', n),
         lambda _n: '字符头像底色 1..7（按成员序号取模）', 'avatar')
    take(lambda n: re.match(r'^color-data-\d+$', n),
         lambda _n: '图表/数据可视化配色序列', 'data')

    leftover = sorted(implemented - taken)
    return groups, leftover, implemented


def render_block(groups):
    lines = [BEGIN,
             '      /* 由 scripts/gen-tokens-visual-colors.py 从 colors_and_type.css + token-semantics.json 再生，勿手改。',
             '         只含 token 名与分组；色块实际颜色由页面运行时解析 var(--x) 得到（值真源唯一，暗色自动切换）。',
             '         rgb:1 表示该 token 的存值是裸 RGB 三元组（通道阶），必须写成 rgb(var(--x)) 才生效——',
             '         直接 color:var(--x) 是非法值，会静默回退成继承色（实测踩过）。 */',
             '      var COLOR_GROUPS = [']
    for g in groups:
        names = ", ".join("'%s'" % n for n in g['names'])
        title = g['title'].replace("'", "\\'")
        usage = (g['usage'] or '').replace("'", "\\'")
        lines.append("        {id:'%s', title:'%s', usage:'%s'%s, names:[%s]}," % (
            g['id'], title, usage, ", rgb:1" if g.get('rgb') else "", names))
    lines.append('      ];')
    lines.append(END)
    return '\n'.join(lines)


def main():
    check = '--check' in sys.argv
    groups, leftover, implemented = build_groups()
    if leftover:
        for n in leftover:
            print('FAIL [color-inventory] 颜色 token 未归组（画廊漏了它）: --%s' % n, file=sys.stderr)
        return 1
    block = render_block(groups)
    txt = PAGE.read_text(encoding='utf-8')
    if BEGIN not in txt or END not in txt:
        print('FAIL [color-inventory] tokens-visual.html 缺少生成块标记 @gen:color-inventory', file=sys.stderr)
        return 1
    cur = re.search(re.escape(BEGIN) + r'.*?' + re.escape(END), txt, re.S).group(0)
    if check:
        if cur != block:
            print('FAIL [color-inventory] 画廊清单与真源不一致（重跑 gen-tokens-visual-colors.py）', file=sys.stderr)
            return 1
        print('OK 颜色清单 %d 组 / %d token 与真源一致' % (len(groups), len(implemented)))
        return 0
    if cur != block:
        PAGE.write_text(txt.replace(cur, block), encoding='utf-8')
        print('WROTE 颜色清单块：%d 组 / %d token' % (len(groups), len(implemented)))
    else:
        print('无变化（%d 组 / %d token）' % (len(groups), len(implemented)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
