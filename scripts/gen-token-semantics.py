#!/usr/bin/env python3
"""gen-token-semantics.py — Token 语义台账生成器（AI 消费层第一站）。

产出 `token-semantics.json`：全部 CSS token（去重后）的机器可读语义描述，
供 gen-design-projection.py（design-tokens.json 的 usage 列）、asset-lookup.py、
element-index.json 消费；替代此前从 tokens.md 表格正则猜测 usage 的启发式。

条目字段（除 usage 外均可省略）：
  group     所属语义组（family / semantic / text / fill / border / bg / radius /
            shadow / spacing / font / motion / z / data / component / utility / dark-override）
  usage     这是什么（一句话）
  when      什么时候、在哪里用
  never     边界：什么情况禁止用 / 与易混 token 如何区分
  aliases   中文检索别名（PRD/设计稿措辞 → 本 token）
  consumers 被哪些组件契约消费（自动注入：扫描 components/*.json 的 tokensConsumed 反查）

维护规则：
  - 新增/改名 token 必须同步本文件的 ENTRIES，`scripts/harness.py ai-semantics` 段
    （health-check K 项）会以 CSS 真源为准做双向覆盖率校验，缺口 = CI 红灯。
  - 描述写「语义」不写「值」——值是 colors_and_type.css 的事，本台账复述值即脏数据
    （历史教训：旧启发式曾把 spacing-4 的 usage 写成 "60px"）。

用法：python3 scripts/gen-token-semantics.py [--check]
  默认写 token-semantics.json；--check 只对比将写内容与现文件（供守卫复用）。
退出码：0 一致/已写入；1 不一致(--check) 或有校验错误。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'token-semantics.json'
CSS = ROOT / 'colors_and_type.css'
COMPONENTS_DIR = ROOT / 'components'

# ---------------------------------------------------------------- helpers

def css_token_names():
    """CSS 真源内**声明**的 token 名（亮 + 暗段，去重、保序；不含 `--` 前缀）。

    只认声明：`--x:` 前面必须是行首/空白/`{`，不能是 `var(` 等函数引用，
    否则 `--scroll-fade-size: 48px` 声明与 4 处 var 引用会被重复计入（实测曾多算 2 个）。
    """
    txt = CSS.read_text(encoding='utf-8')
    decl = re.compile(r'(?<![\w-])--([a-z0-9][a-z0-9-]*)\s*:(?!:)')
    out = []
    for line in txt.splitlines():
        s = line.strip()
        if decl.match(s):
            out.append(decl.match(s).group(1))
    return list(dict.fromkeys(out))

def palette_steps(pal, base_note=None, overrides=None):
    """生成一个彩色色板 1..10 阶的条目。"""
    steps = {}
    rules = {
        1: ('极浅档：选中/hover 的浅色底', '用于 light-1 同档底色、Tag 浅底'),
        2: ('浅档：浅底色、hover 底', '用于 light-2 同档底色'),
        3: ('浅中档：选中底色', '浅底强调，白字仍可读的临界档'),
        4: ('浅深档：深色底上的浅色文字/装饰', '大面积背景需对比度达标'),
        5: ('hover 档：基准色提亮一级', '功能色 hover 态（hover=5）'),
        6: ('基准档：该色板的语义默认色', '主色/图标/描边强调'),
        7: ('active 档：基准色压暗一级', '功能色按下态（active=7）'),
        8: ('深档：hover 加深文本/图标', '文本或图形强调，浅底上用'),
        9: ('较深档：active 文本/图标', '浅底上的深色强调文字'),
        10: ('最深档：深色文本/图标', '浅底上最高对比强调'),
    }
    for i in range(1, 11):
        when, tail = rules[i]
        usage = '%s色板第 %d 级（%s）' % (pal, i, tail)
        if i == 6 and base_note:
            usage = base_note
        steps['%s-%d' % (pal, i)] = {
            'group': 'family',
            'usage': usage,
            'when': when,
            'never': '业务代码不直接引用色板阶，引用 --color-{语义}-{档位}（本通道是其底层值）；暗色模式下档位明度自动反转',
            'aliases': [pal + '色板'],
        }
    if overrides:
        for k, v in overrides.items():
            steps['%s-%s' % (pal, k)].update(v)
    return steps

# ---------------------------------------------------------------- 色板族

PALETTES = ['cecoderblue', 'red', 'green', 'orange', 'yellow', 'gold',
            'purple', 'pinkpurple', 'magenta', 'cyan', 'blue', 'lime', 'gray']

FAMILY_CN = {
    'cecoderblue': '弧蓝（主色源）', 'red': '红（danger 源）', 'green': '绿（success 源）',
    'orange': '橙（warning 源）', 'yellow': '黄', 'gold': '金', 'purple': '紫',
    'pinkpurple': '粉紫', 'magenta': '品红', 'cyan': '青', 'blue': '蓝（信息/数据）',
    'lime': '青柠', 'gray': '灰（中性语义全部由此派生）',
}

ENTRIES = {}

for pal in PALETTES:
    if pal == 'gray':
        gray_rules = {
            1: ('hover 最浅底、disabled 底（fill-1/secondary-disabled 的底层值）'),
            2: ('分割线、次级按钮底（border-1/secondary 的底层值）'),
            3: ('默认输入框边框、fill-3（border-2 的底层值）'),
            4: ('禁用文字、fill-4、border-3（border-3 的底层值）'),
            5: ('中灰（仅个别图表/装饰直接引用）'),
            6: ('次要说明文字 text-3、深色边框 border-4'),
            7: ('次中灰（暗色模式装饰档）'),
            8: ('次级文字 text-2'),
            9: ('标题文字候选（暗色模式高亮档）'),
            10: ('标题/正文最高层文字 text-1、Tooltip 底色'),
        }
        for i, u in gray_rules.items():
            ENTRIES['gray-%d' % i] = {
                'group': 'family',
                'usage': '灰阶第 %d 级：纯灰度零色偏（10 阶体系，1 最浅 → 10 最深）' % i,
                'when': u,
                'never': '业务代码一律引用语义别名 --color-text-*/--color-fill-*/--color-border-*；直接写 gray 阶会绕过暗色自动反转',
                'aliases': ['灰色', '中性色'],
            }
        continue
    cn = FAMILY_CN[pal]
    ov6 = None
    if pal == 'cecoderblue':
        ov6 = 6
    gen = palette_steps(
        pal,
        base_note=('弧蓝基准色（第 6 级）：主色蓝，--color-primary-6 的底层通道' if pal == 'cecoderblue' else None),
        overrides={'6': ({'aliases': [cn, '主色蓝'], 'usage': '弧蓝基准色（第 6 级）：主色蓝，--color-primary-6 的底层通道'}
                          if pal == 'cecoderblue' else {'aliases': [cn]})})
    # 非主色板：统一补中文别名
    for k, v in gen.items():
        ENTRIES[k] = v

# 数据可视化色板的实际引用档（color-data-* 的底层）
for pal, lv, note in [('cecoderblue', 5, 'data-1 底层'), ('red', 5, 'data-2 底层'),
                      ('orange', 5, 'data-3 底层'), ('green', 5, 'data-4 底层'), ('cyan', 6, 'data-5 底层')]:
    ENTRIES['%s-%d' % (pal, lv)].setdefault('aliases', [])
    if note not in ENTRIES['%s-%d' % (pal, lv)].get('when', ''):
        ENTRIES['%s-%d' % (pal, lv)]['when'] += '；亦为 --color-%s 底层' % note.split()[0]

# ---------------------------------------------------------------- 功能语义色（primary/success/warning/danger/link）

def functional(prefix, cn, pal_note, extra_never=None):
    out = {}
    base_never = extra_never or '不得硬编码等价 hex；深色底/暗色主题下不得直接当文字色（用更高档位并验证对比度）'
    out['%s' % prefix] = {'group': 'semantic',
        'usage': '%s默认色（等价 %s-6）' % (cn, prefix),
        'when': '文字/图标/边框等需要 %s 强调而不确定档位时' % cn,
        'never': base_never, 'aliases': ['%s色' % cn]}
    for i in range(1, 11):
        when_map = {1: '浅底（light-1 同值）', 2: '浅底（light-2 同值）', 3: '选中浅底', 4: '深一档浅底',
                    5: 'hover 态', 6: '基准/默认态', 7: 'active/按下态', 8: 'hover 文本加深',
                    9: 'active 文本加深', 10: '深色文本强调'}
        out['%s-%d' % (prefix, i)] = {'group': 'semantic',
            'usage': '%s第 %d 档（底层 %s）' % (cn, i, pal_note),
            'when': when_map[i],
            'never': base_never, 'aliases': []}
    for j in (1, 2, 3, 4):
        out['%s-light-%d' % (prefix, j)] = {'group': 'semantic',
            'usage': '%s浅色背景第 %d 档（Alert/Tag 底色、选中底色）' % (cn, j),
            'when': '需要 %s 语义的成块浅底时（Alert 背景、Tag 面底色、菜单选中底）' % cn,
            'never': '不得当作页面/卡片背景（那是 --color-bg-*）；配文字用 %s-6 以上深色档保证对比度' % prefix,
            'aliases': ['%s浅底' % cn, '%s底色' % cn]}
    return out

ENTRIES.update(functional('color-primary', '主色/弧蓝', 'cecoderblue'))
ENTRIES.update(functional('color-success', '成功/绿', 'green'))
ENTRIES.update(functional('color-warning', '警告/橙', 'orange'))
ENTRIES.update(functional('color-danger', '危险/红', 'red'))
ENTRIES.update(functional('color-link', '链接/弧蓝', 'cecoderblue',
    extra_never='仅用于文本链接与可点击文字；按钮主操作请用 --color-primary-6'))
ENTRIES['color-link']['aliases'] = ['链接色', '超链接']

# 补强关键条目的 PRD 措辞别名与边界
def patch(name, **kv):
    ENTRIES.setdefault(name, {}).update(kv)

patch('color-link-hover', group='semantic', usage='链接 hover 态色（等价 link-5）',
      when='文本链接悬停提亮', never='按钮主操作 hover 用 --color-primary-5', aliases=['链接hover'])
patch('color-purple-6', group='semantic', usage='紫色语义基准（purple-6）',
      when='紫色 Tag/图例/强调（数据语义之外的固定紫）', never='不得当主色用；数据序列紫色走 --color-data-*', aliases=['紫色'])
for k, u, w in [('sf-start', 'scroll-fade 起始端遮罩强度（@property 动画变量）', '仅由 .scroll-fade 动画时间线驱动'),
                ('sf-end', 'scroll-fade 结束端遮罩强度（@property 动画变量）', '同上'),
                ('scroll-fade-size', 'scroll-fade 渐隐带宽度（48px）', '超长列表/横向滚动容器需要边缘淡出时挂 .scroll-fade / .scroll-fade-x')]:
    patch(k, group='component', usage=u, when=w,
          never='业务代码不得手写这三个变量，直接复用工具类', aliases=['滚动淡出'])

patch('color-primary-6', usage='主色基准（弧蓝 #3770F7）：主按钮底色、选中态、焦点环、进度条、链接的主操作色',
      aliases=['主色', '品牌蓝', '主按钮', '选中色'],
      when='主操作（primary）按钮、当前选中项、焦点环、进度/数据强调')
patch('color-primary-5', when='主按钮 hover 态（hover=5）')
patch('color-primary-7', when='主按钮 active/按下态（active=7）')
patch('color-primary-1', aliases=['主色浅底', '选中底色'])
patch('color-danger-6', aliases=['危险色', '删除', '错误红'])
patch('color-success-6', aliases=['成功色', '通过', '绿色状态'])
patch('color-warning-6', aliases=['警告色', '提醒橙'])

# ---------------------------------------------------------------- 中性语义层

neutral = {
 'color-white': ('纯白（不随主题反转）', 'Switch 圆点、深色底反白文字等需要恒定白色的场合',
   '普通背景/文字请用 --color-bg-* / --color-text-*，暗色主题下恒定白会刺眼或不可读', ['白色']),
 'color-black': ('纯黑（不随主题反转）', '阴影、遮罩、蒙层等需要恒定黑色的合成',
   '不得直接当文字色或背景色（用 text-1 / bg 系列）', ['黑色']),
 'color-bg-1': ('页面画布背景（一级背景）', '最底层页面背景 body、整页画布',
   '不得用于卡片/面板（那是 bg-2）；不得硬编码等价色', ['页面背景', '画布底色']),
 'color-bg-2': ('一级容器背景：卡片、面板、表格主体、内容区', 'Card、Table 行底、表单容器、白底内容区',
   '不得用作页面整体背景（那是 bg-1）；嵌套层级从 bg-2 起逐级升档', ['卡片背景', '容器底色']),
 'color-bg-3': ('二级容器背景：更深一层的嵌套区、hover 行底', '卡片内的子分区、表格 hover 行',
   '不得跨档使用（bg-1→bg-3 跳档会丢失层级语义）', ['内嵌区底色']),
 'color-bg-4': ('三级容器背景：更高对比填充面', '特殊强调面板',
   '常见页面用不到 bg-4/5，勿为“更深”随意升档', ['深面板底色']),
 'color-bg-5': ('浮层背景：下拉面板、Tooltip 浅色浮层', '与页面拉开层次的浮层底',
   '弹层通用底请用 --color-bg-popup（等价本 token，语义更明确）', ['浮层背景']),
 'color-bg-popup': ('弹层通用背景（等价 bg-5）', 'Modal / Drawer / Dropdown / Popover / Select 面板',
   '必须配 --shadow3-down 投影以拉开层级', ['弹层背景', '弹窗底色']),
 'color-bg-white': ('恒定白色底（不随主题反转的组件内白）', 'Radio 选点、Switch 滑块、Tag 内白等组件内部白底',
   '不得当页面/容器背景（用 bg 系列）', ['组件白底']),
 'color-text-1': ('最高层级文字色：标题与正文默认色', '页面标题、一级正文、强调数据',
   '不得用于禁用态（那是 text-4）；行内次要描述降 text-2', ['标题色', '正文色', '主文字']),
 'color-text-2': ('次级文字色：普通描述、表头、标签', '说明句、表单 label、表格列头',
   '正文主段落用 text-1，勿降档造成阅读困难', ['描述文字', '表头文字']),
 'color-text-3': ('第三级文字：次要信息、辅助说明、时间戳', 'placeholder、caption、帮助文案',
   '不得用于正文段落（对比度仅够辅助信息）', ['次要文字', '说明文字', '占位符文字']),
 'color-text-4': ('禁用态文字', 'disabled 按钮/输入框文字、不可点内容',
   '不得用于任何需要阅读的可读内容（对比度不达标）', ['禁用文字', '不可点']),
 'color-fill-1': ('最浅填充：hover 底色、表头/标签浅灰面', '表格 hover 行、按钮次级底候选、hover 面',
   '不得当卡片背景（bg-2）；fill 与 bg 分族不可混用', ['hover底色', '浅灰底']),
 'color-fill-2': ('浅填充：表头底、骨架屏底、输入 disabled 底', '表头区、Skeleton 占位块',
   '同上：填充≠背景，容器底用 bg 系列', ['表头底色', '骨架屏底']),
 'color-fill-3': ('中填充：选中底色、激活槽位', '菜单选中项、Segmented 选中滑块底',
   '深色底上勿用（暗色主题走通道自动反转，勿手写覆盖）', ['选中底色']),
 'color-fill-4': ('深填充：强调槽位、滚动滑块的加厚态', '特殊选中、轨道底',
   '不得用作大面积背景', ['深填充']),
 'color-border-1': ('最浅边框：分割线', '列表分隔线、表格网格线',
   '输入框默认边框是 border-2，不要用本 token', ['分割线', '分隔线']),
 'color-border-2': ('默认边框：输入框、卡片描边', 'Input/Select 静止态边框、Card 描边',
   'focus 态换 --color-primary-6，不用 border-3 充数', ['边框色', '输入框边框']),
 'color-border-3': ('中边框：hover/强调边框', '输入框 hover 边框、强调描边',
   '不得用于分割线（那是 border-1）', ['强调边框']),
 'color-border-4': ('深边框：最高强调描边', '特殊强调、错误辅助',
   '错误态主色用 --color-danger-6，本 token 仅做深描边', ['深色边框']),
 'color-border': ('默认边框别名（= border-2）', '新代码优先写 --color-border-2 明确档位',
   '与 border-2 同值；不要发明 border-0/border-5 档位', ['边框']),
 'color-secondary': ('次级按钮底色（gray-2）', 'Button secondary 变体背景',
   '仅服务次级按钮；普通容器底用 bg/fill 系列', ['次级按钮底']),
 'color-secondary-hover': ('次级按钮 hover 底', 'Button secondary hover 态', '不得用于其他组件 hover', ['次级按钮hover']),
 'color-secondary-active': ('次级按钮按下底', 'Button secondary active 态', '不得用于其他组件按下态', ['次级按钮active']),
 'color-secondary-disabled': ('次级按钮禁用底', 'Button secondary disabled 态', '不得用于其他禁用面', ['次级按钮禁用']),
 'color-tooltip-bg': ('Tooltip 深色底', 'Tooltip / 深色轻提示背景', '普通弹层用 bg-popup + 投影，不用本 token', ['tooltip底色']),
 'color-spin-layer-bg': ('Spin 局部遮罩底色（半透明）', '加载中局部遮罩', '整页遮罩用 --color-mask-bg', ['加载遮罩']),
 'color-menu-light-bg': ('浅色菜单背景', 'Sidenav/Menu 亮色模式', '暗色菜单用 menu-dark-bg', ['菜单底色']),
 'color-menu-dark-bg': ('暗色菜单背景', '深色侧导航', '不得当页面背景', ['暗菜单底']),
 'color-menu-dark-hover': ('暗色菜单 hover 层（半透明叠加）', '深色侧导航 hover', '亮色菜单 hover 用 fill 系列', ['暗菜单hover']),
 'color-mask-bg': ('Modal/Drawer 遮罩底色（亮 40% / 暗 60% 黑）', '弹层遮罩', '必须配 backdrop-filter: blur(10px)（见 tokens.md §暗色）', ['遮罩']),
}
for k, (u, w, n, a) in neutral.items():
    ENTRIES[k] = {'group': ('bg' if k.startswith('color-bg') else
                            'text' if k.startswith('color-text') else
                            'fill' if k.startswith('color-fill') else
                            'border' if k.startswith('color-border') else 'semantic'),
                  'usage': u, 'when': w, 'never': n, 'aliases': a}

for i in range(1, 11):
    ENTRIES['color-neutral-%d' % i] = {
        'group': 'semantic',
        'usage': '中性色阶别名（第 %d 档，等价 gray-%d）' % (i, i),
        'when': '需要中性灰阶但语义不属于 text/fill/border 家族时（如装饰、图表灰）',
        'never': '能落到 text/fill/border/bg 语义家族时必须用语义 token，不用 neutral 别名',
        'aliases': ['中性色阶']}

# ---------------------------------------------------------------- 数据 / 头像 / 滚动条

for i in range(1, 21):
    ENTRIES['color-data-%d' % i] = {
        'group': 'data',
        'usage': '图表/数据可视化配色序列第 %d 色（多色板轮询编排）' % i,
        'when': '折线/柱状/饼图系列色、状态图例，按序取色',
        'never': '不得用于非数据可视化的界面装饰；超过序列长度需设计师补色板',
        'aliases': ['图表配色', '数据色']}
for i in range(1, 8):
    ENTRIES['avatar-bg-%d' % i] = {
        'group': 'component',
        'usage': '字符/成员头像底色第 %d 号（按成员序号取模循环分配）',
        'when': '成员头像、协作者列表、责任人圆形字符底',
        'never': '前景统一 --color-white；不得自造头像配色',
        'aliases': ['头像底色', '成员色']}
patch('avatar-bg-1', usage='字符/成员头像底色第 1 号（按成员序号取模循环分配）')
patch('avatar-bg-2', usage='字符/成员头像底色第 2 号（按成员序号取模循环分配）')
patch('avatar-bg-3', usage='字符/成员头像底色第 3 号（按成员序号取模循环分配）')
patch('avatar-bg-4', usage='字符/成员头像底色第 4 号（按成员序号取模循环分配）')
patch('avatar-bg-5', usage='字符/成员头像底色第 5 号（按成员序号取模循环分配）')
patch('avatar-bg-6', usage='字符/成员头像底色第 6 号（按成员序号取模循环分配）')
patch('avatar-bg-7', usage='字符/成员头像底色第 7 号（按成员序号取模循环分配）')
ENTRIES['scrollbar-size'] = {'group': 'component', 'usage': '细滚动条宽度（overlay 风格 6px）',
    'when': '自定义滚动容器（浮窗内列表）', 'never': '全局默认走 colors_and_type.css 的 scrollbar 规则，勿重复实现', 'aliases': ['滚动条宽']}
ENTRIES['scrollbar-thumb-bg'] = {'group': 'component', 'usage': '滚动条滑块底色', 'when': '同上',
    'never': '不得改透明度制造“更明显”的滚动条', 'aliases': ['滚动条滑块']}
ENTRIES['scrollbar-thumb-bg-hover'] = {'group': 'component', 'usage': '滚动条滑块 hover 底色', 'when': '同上',
    'never': 'active 态加深由全局规则处理（rgba .32）', 'aliases': []}

# ---------------------------------------------------------------- 圆角 / 阴影

radius = {
 'border-radius-none': ('0 圆角：贴边元素、表格单元格', '不得给按钮/卡片用直角'),
 'border-radius-small': ('2px：最小控件（Checkbox 内衬、Tag 描边细节）', '普通控件勿用（默认档是 medium）'),
 'border-radius-medium': ('4px 默认档：按钮、输入框、下拉项、小卡片', '大容器勿用（升 large）'),
 'border-radius-large': ('8px 大档：卡片、面板、模态内区块、页面阶段区', '控件级勿用 8px（会显臃肿）'),
 'border-radius-xl': ('12px 高档：Modal 面板等大容器', '仅限大容器；不得用于普通输入/按钮'),
 'border-radius-circle': ('50% 圆形：头像、状态圆点、圆形图标按钮', '方形内容勿裁圆'),
}
for k, (u, n) in radius.items():
    ENTRIES[k] = {'group': 'radius', 'usage': u, 'when': '按尺寸档位就近取档，禁止表外半径值',
                  'never': n + '；禁止写 3px/5px/6px 等表外值', 'aliases': ['圆角']}
ENTRIES['radius-sm'] = {'group': 'radius', 'usage': '兼容别名 = border-radius-small（2px）',
    'when': '存量代码可读；新代码写全称', 'never': '不得再指向其他档位（历史错位已修正）', 'aliases': ['小圆角']}
ENTRIES['radius-md'] = {'group': 'radius', 'usage': '兼容别名 = border-radius-medium（4px）',
    'when': '存量代码可读；新代码写全称', 'never': '不得再指向其他档位（历史错位已修正）', 'aliases': ['中圆角']}

for lv in (1, 2, 3):
    depth = {1: '轻投影', 2: '中投影', 3: '重投影'}[lv]
    scene = {1: '静态浮边、微抬起（tabs 条、贴边卡片候选）',
             2: '下拉浮层（Select/Dropdown/Popover/Cascader 面板）与 hover 卡片',
             3: 'Modal / Drawer / Notification / 弹出菜单等最高层浮体'}[lv]
    for d in ('down', 'up', 'left', 'right', 'center'):
        ENTRIES['shadow%d-%s' % (lv, d)] = {
            'group': 'shadow',
            'usage': '%s·%s方向（0 0 5/10/20px 黑 10%% 的第 %d 档）' % (depth, d, lv),
            'when': scene + '；按浮层运动/遮挡方向选朝向',
            'never': '不得混档（弹层必须 3-down）；不得自写 box-shadow 值',
            'aliases': ['投影', '阴影']}
    ENTRIES['shadow%d-down' % lv]['aliases'] = ['投影', '阴影', '浮层投影']
ENTRIES['shadow-none'] = {'group': 'shadow', 'usage': '无投影', 'when': '取消投影的显式声明', 'never': '不用 transparent 伪造', 'aliases': []}
ENTRIES['shadow-special'] = {'group': 'shadow', 'usage': '1px 特殊微描影（贴合边界的极轻抬起）', 'when': '特殊设计稿实测场景', 'never': '常规浮层勿用（就近 1/2/3-down）', 'aliases': []}

# ---------------------------------------------------------------- 间距（含义按 tokens.md §4 与源启组件口径）

SPACING = {
 1: ('2px', '图标与文字的最小间距'), 2: ('4px', '紧凑间隙：label 与输入框、图标按钮内边距'),
 3: ('6px', 'Tag/Badge 内边距、小控件高度补偿'), 4: ('8px', '默认间隙：按钮内边距、表单项纵向间距、卡片区块间距'),
 5: ('10px', '组件内中等留白（如 checkbox 组行距）'), 6: ('12px', '表单 label-控件间距、卡片内小 padding'),
 7: ('16px', '区块级 padding：卡片内边距、表格单元格的宽松态'), 8: ('20px', '卡片/面板内边距'),
 9: ('24px', '页面级区块间距、Modal 内边距'), 10: ('32px', '大区块分隔、空态上下留白'),
 11: ('36px', '较大展示区留白'), 12: ('40px', '页面主区块间距离'), 13: ('48px', 'Result/Empty 图文间距'),
 14: ('56px', '大留白展示区'), 15: ('60px', '超大展示区上下留白'), 16: ('64px', '整屏模块间距'),
 17: ('72px', '超大模块间距'), 18: ('80px', '落地页级留白'), 19: ('84px', '落地页级留白微调档'),
 20: ('96px', '大屏展示留白'), 21: ('100px', '大屏展示留白'), 22: ('120px', '最大档留白（营销页/首屏）'),
}
for i, (v, w) in SPACING.items():
    ENTRIES['spacing-%d' % i] = {
        'group': 'spacing',
        'usage': '间距档位 %d：2px 步进体系第 %d 档' % (i, i),
        'when': w + '（值为 2px×%d，复述于此仅为对账）' % i,
        'never': '禁止非档位魔法数；就近取档而非相加组合',
        'aliases': ['间距', 'gap', 'padding', 'margin']}
ENTRIES['spacing-4']['usage'] = '间距档位 4（8px）：默认间隙——主按钮左右内边距、表单项纵向间距、卡片区块间距离'
ENTRIES['spacing-4']['when'] = '8px 默认档：按钮内边距、表单纵向堆叠、工具栏间隙'
patch('spacing-1', aliases=['间距', '最小间距'])

# ---------------------------------------------------------------- 字号 / 字体

FONTS = {
 'font-size-display-3': ('56px 特大展示字', '数据大屏核心数字', '普通中后台页面用不到，勿为“大气”滥用'),
 'font-size-display-2': ('48px 大展示字', '大屏标题、Result 大数字', '同上'),
 'font-size-display-1': ('36px 展示字', '欢迎页/结果页大标题', '页面常规标题用 title 系列'),
 'font-size-title-3': ('24px 一级标题', '页面主标题（少用）、模块级大标', '不得用作正文放大'),
 'font-size-title-2': ('20px 标题', '页面标题（PageHeader）、分区标题', '卡片内标题降为 title-1'),
 'font-size-title-1': ('16px 小标题', '卡片标题、表单分组标题', '正文不得升 16px 以示“重要”'),
 'font-size-body-3': ('14px 正文基准', '全局默认字号：正文、表格、表单控件', '中后台不得整体改基准'),
 'font-size-body-2': ('13px 次级正文', '密集表格、辅助说明（谨慎使用）', '不得用于长段落'),
 'font-size-body-1': ('12px 辅助文字', '说明、时间戳、图注', '不得低于 12px'),
 'font-size-caption': ('12px 注释', 'caption 脚注', '不得低于 12px'),
 'font-size-body': ('14px 基准别名', '声明基准处', '与 body-3 同值；新代码优先 body-3 明确档位'),
 'line-height-base': ('基准行高 1.5715', '正文默认行高', '展示型大字用 .type-* 工具类的收紧行高，不手写 1.2'),
 'font-family': ('全局字体族栈（系统字体栈 · 无 Web Font）', '正文', '不得局部另起字体族；回退栈勿删'),
 'code-family': ('等宽字体栈（Consolas/Menlo）', '代码块、编号、版本号', '不得用于普通正文'),
}
for k, (u, w, n) in FONTS.items():
    ENTRIES[k] = {'group': 'font', 'usage': u, 'when': w, 'never': n,
                  'aliases': ['字号', '字体'] + ([u.split(' ')[0]] if False else [])}
for lvl in (1, 2, 3):
    ENTRIES['font-size-title-%d' % lvl]['aliases'] = ['标题字号']
    ENTRIES['font-size-display-%d' % lvl]['aliases'] = ['展示字号', '大数字']
for lvl in (1, 2, 3):
    ENTRIES['font-size-body-%d' % lvl]['aliases'] = ['正文字号']

# ---------------------------------------------------------------- 动效

MOTION = {
 'transition-duration-1': ('0.1s 微过渡', 'hover/active 颜色切换、小状态反馈', '不得用于出入场（太急）'),
 'transition-duration-2': ('0.2s 短过渡', '展开收起、折叠面板、tab 滑块', '不得用于弹层主入场'),
 'transition-duration-3': ('0.3s 中过渡', '抽屉、Modal 出入场', '不得用于微反馈（拖沓）'),
 'transition-duration-4': ('0.4s 长过渡', '大面积位移、页面级转场', '普通组件勿用'),
 'transition-duration-5': ('0.5s 最长过渡', '特殊展示动效', '常规交互禁用'),
}
for k, (u, w, n) in MOTION.items():
    ENTRIES[k] = {'group': 'motion', 'usage': u, 'when': w + '；默认曲线 standard', 'never': n + '；不得写毫秒魔法数',
                  'aliases': ['动效时长', 'transition']}
TIMING = {
 'transition-timing-function-linear': ('匀速曲线', '进度条循环、加载指示', '出入场勿用 linear（机械感）'),
 'transition-timing-function-standard': ('标准曲线（默认）', '绝大多数过渡', '不确定就用它'),
 'transition-timing-function-overshoot': ('过冲曲线', '需要轻微冲出的到位动作', '文字色变化勿用'),
 'transition-timing-function-spring': ('弹性曲线（过冲≈10%）', '弹层/浮层显示进入', '关闭退出不使用 spring'),
 'transition-timing-function-decelerate': ('减速曲线（进场）', '元素进入视野', '退场勿用'),
 'transition-timing-function-accelerate': ('加速曲线（退场）', '元素离开视野', '进场勿用'),
}
for k, (u, w, n) in TIMING.items():
    ENTRIES[k] = {'group': 'motion', 'usage': u, 'when': w, 'never': n, 'aliases': ['缓动', 'easing']}

# ---------------------------------------------------------------- Z 层

Z = {
 'z-index-affix': (999, 'Affix 吸顶/吸边元素', '不得高于弹层'),
 'z-index-popup': (1000, 'Dropdown/Popover/Tooltip/Select 面板', '同层多个浮层按 DOM 顺序叠放'),
 'z-index-drawer': (1001, 'Drawer 抽屉', '不得低于 modal 语义'),
 'z-index-modal': (1001, 'Modal 对话框', '与 drawer 同层互斥出现'),
 'z-index-message': (1003, 'Message 全局轻提示', '高于一切业务弹层'),
 'z-index-notification': (1003, 'Notification 通知卡片', '同上'),
 'z-index-image-preview': (1001, '图片预览层', '按遮罩上浮体处理'),
}
for k, (v, w, n) in Z.items():
    ENTRIES[k] = {'group': 'z', 'usage': '层级档位（%d）' % v, 'when': w, 'never': n + '；禁止裸写 z-index 数字',
                  'aliases': ['层级', 'z-index']}

# ---------------------------------------------------------------- 排版工具类（utility，非 var token）

for cls, desc in [('type-display-3', '56px 大数字展示类'), ('type-display-2', '48px 展示标题类'),
                  ('type-display-1', '36px 展示标题类'), ('type-title-3', '24px 一级标题类'),
                  ('type-title-2', '20px 标题类'), ('type-title-1', '16px 小标题类'),
                  ('type-body-3', '14px 正文类'), ('type-body-2', '13px 次级正文类'),
                  ('type-body-1', '12px 辅助类'), ('type-caption', '12px 注释类（自动 text-3 色）')]:
    ENTRIES[cls] = {'group': 'utility',
        'usage': '排版工具类 .%s（字号+行高+字重打包）' % cls,
        'when': '写语义文字层时优先挂类而非手拼 font-size/line-height',
        'never': '不得与手拼字号并用；颜色仍用 --color-text-*',
        'aliases': ['排版类', '标题类']}

# ---------------------------------------------------------------- 暗色段独有声明的补注（名称与亮段重合，条目共用；此处仅确保覆盖名存在）

for name in css_token_names():
    ENTRIES.setdefault(name, {
        'group': 'semantic',
        'usage': None,  # 占位：覆盖检查会列出缺失描述并失败，提醒补录
        'aliases': []})

MISSING = [n for n, v in ENTRIES.items() if not v.get('usage')]

# ---------------------------------------------------------------- build

def build(css_names, components_map):
    sem = {}
    for n in css_names:
        e = dict(ENTRIES[n])
        e['consumers'] = components_map.get(n, [])
        sem[n] = e
    return {
        'schemaVersion': 1,
        'source': {
            'values': 'colors_and_type.css（唯一真源）',
            'semantics': 'scripts/gen-token-semantics.py（本台账的生成源，修改请改生成器再再生）',
        },
        'consumers': 'components/*.json 的 tokensConsumed 反向映射',
        'tokens': sem,
    }

def main():
    check = '--check' in sys.argv
    if MISSING:
        for n in MISSING:
            print('FAIL [semantics] token 缺语义描述: %s' % n, file=sys.stderr)
        return 1
    names = css_token_names()
    unc = [n for n in names if n not in ENTRIES]
    if unc:
        for n in unc:
            print('FAIL [semantics] CSS 新增 token 未收录台账: %s' % n, file=sys.stderr)
        return 1
    # consumers 反查
    cmap = {}
    for f in sorted(COMPONENTS_DIR.glob('*.json')):
        if f.name == 'index.json':
            continue
        d = json.loads(f.read_text(encoding='utf-8'))
        for t in d.get('tokensConsumed') or []:
            cmap.setdefault(str(t).lstrip('-'), []).append(d.get('slug', f.stem))
    doc = build(names, cmap)
    blob = json.dumps(doc, ensure_ascii=False, indent=2, sort_keys=False) + '\n'
    if check:
        cur = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
        if cur != blob:
            print('FAIL [semantics] token-semantics.json 与生成源不一致（请重跑 gen-token-semantics.py）', file=sys.stderr)
            return 1
        print('OK token-semantics.json 与生成源一致（%d tokens）' % len(names))
        return 0
    OUT.write_text(blob, encoding='utf-8')
    print('WROTE %s (%d tokens)' % (OUT, len(names)))
    return 0

if __name__ == '__main__':
    sys.exit(main())
