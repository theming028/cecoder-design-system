#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""组件语义层校验与索引派生（S1-S10）。

用法：
    python3 scripts/gen-semantics.py --check     # 校验语义层，失败退出码 1
    python3 scripts/gen-semantics.py --write     # 校验并派生 semantics/index.json
    python3 scripts/gen-semantics.py             # 只打印统计

规范见 schema-semantics.md。语义层回答"该不该用"，与 recognition（"是什么"）互补。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENTS = ROOT / 'components'
SEMANTICS = ROOT / 'semantics'
REGISTRY = ROOT / 'component-registry.json'
OUT_INDEX = SEMANTICS / 'index.json'

REQUIRED = ['component', 'aliases', 'purpose', 'use_when', 'do_not_use_when',
            'states', 'variants', 'rules', 'pairs_with', 'decision_priority',
            'anti_patterns']

STATE_ENUM = {
    'default', 'hover', 'pressed', 'focus_visible', 'disabled', 'loading',
    'error', 'danger', 'success', 'checked', 'selected', 'expanded', 'empty',
    # 契约 schema 的原始写法，等同接受（归一后再比对）
    'active', 'focus',
    # 契约特有状态词，等同接受
    'current', 'indeterminate', 'filled', 'dragging', 'process', 'finish',
    'wait', 'value-tone', 'buffering', 'warning',
}
# 语义层枚举 → 契约 schema 写法
STATE_MAP = {'pressed': 'active', 'focus_visible': 'focus', 'active': 'active',
             'focus': 'focus', 'current': 'current', 'indeterminate': 'checked',
             'filled': 'default', 'dragging': 'hover', 'process': 'loading',
             'finish': 'success', 'wait': 'default', 'buffering': 'loading'}

# instead / pairs_with 可指向的非组件平台名词
PLATFORM_ALIASES = {
    'toast': 'message', 'emptystate': 'empty', 'tablerow': 'table',
    'loading': 'spin', 'confirmdialog': 'modal', 'notification': 'notification',
    'badge': 'badge', 'icon': 'icon', 'link': 'link', 'text': 'typography',
}
# pairs_with 左侧容器中文名 → slug
CONTAINER_ALIASES = {
    '弹窗': 'modal', '抽屉': 'drawer', '表单': 'form', '表格': 'table',
    '列表': 'list', '卡片': 'card', '空状态': 'empty', '提示消息': 'message',
    '轻提示': 'message', '通知': 'notification', '页面头': 'page-header',
    '步骤条': 'steps', '标签页': 'tabs', '下拉菜单': 'dropdown', '树': 'tree',
    '进度条': 'progress', '折叠面板': 'collapse', '气泡卡片': 'popover',
    '气泡确认': 'popconfirm', '警告提示': 'alert', '下拉选择': 'select',
    '输入框': 'input', '日期选择': 'date-picker', '分页': 'pagination',
    '菜单': 'menu', '面包屑': 'breadcrumb', '开关': 'switch', '单选': 'radio',
    '复选': 'checkbox', '标签': 'tag', '头像': 'avatar', '结果页': 'result',
    '骨架屏': 'skeleton', '图片': 'image', '轮播': 'carousel', '时间线': 'timeline',
}
VAGUE_WORDS = ['注意', '适当', '合理', '尽量', '酌情', '视情况', '恰当', '注意主次']


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def dump(p, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def build_resolver(registry):
    """名字 → slug。收 slug、name、中文容器别名、平台别名。"""
    m = {}
    for c in registry['components']:
        m[c['slug']] = c['slug']
        m[c['slug'].replace('-', '')] = c['slug']
        name = c['slug'].replace('-', ' ')
        m[name.lower()] = c['slug']
    for k, v in PLATFORM_ALIASES.items():
        m.setdefault(k, v)
    for k, v in CONTAINER_ALIASES.items():
        m.setdefault(k, v)
    return m


def resolve_token(text, resolver):
    """在自由文本里找可解析的组件引用，返回命中的 slug 列表。"""
    low = text.lower()
    hits = []
    for key, slug in sorted(resolver.items(), key=lambda kv: -len(kv[0])):
        if not key:
            continue
        if re.search(r'(?<![a-z0-9-])' + re.escape(key) + r'(?![a-z0-9-])', low):
            if slug not in hits:
                hits.append(slug)
    return hits


def validate(slug, data, contract, registry_slugs, resolver):
    e = []

    def bad(msg):
        e.append('%s: %s' % (slug, msg))

    # S2 字段完整
    for f in REQUIRED:
        if f not in data:
            bad('S2 缺字段 %s' % f)
            continue
        v = data[f]
        if isinstance(v, (list, str)) and len(v) == 0:
            bad('S2 字段 %s 为空' % f)
    if e:
        return e  # 结构不全，后续校验无意义

    # S10 component 一致
    if data['component'] != contract.get('name'):
        bad('S10 component="%s" 应等于契约 name="%s"' % (data['component'], contract.get('name')))

    # S3 use_when 3-5
    if not (3 <= len(data['use_when']) <= 5):
        bad('S3 use_when 须 3–5 项，实为 %d' % len(data['use_when']))

    # do_not_use_when 3-5 且每项带 instead
    dn = data['do_not_use_when']
    if not (3 <= len(dn) <= 5):
        bad('S3 do_not_use_when 须 3–5 项，实为 %d' % len(dn))
    for i, item in enumerate(dn):
        if not isinstance(item, dict) or 'condition' not in item or 'instead' not in item:
            bad('S4 do_not_use_when[%d] 必须含 condition+instead' % i)
            continue
        inst = str(item['instead'])
        # 允许显式声明"无组件替代"：以「直接使用」/「无需」开头，属结构性方案而非组件
        if inst.startswith('非组件:') or inst.startswith('非组件：') or inst.startswith('无需'):
            continue
        if not resolve_token(inst, resolver):
            bad('S4 do_not_use_when[%d].instead="%s" 解析不到任何组件' % (i, inst))

    # S5 states 合法：值 ∈ 枚举，且归一后在契约 states 或契约全文出现（danger/success 常在 status 轴）
    cstates = {s['name'] for s in contract.get('states', [])}
    ctext = json.dumps(contract, ensure_ascii=False).lower()
    for s in data['states']:
        if s not in STATE_ENUM:
            bad('S5 状态 "%s" 不在枚举内' % s)
            continue
        mapped = STATE_MAP.get(s, s)
        if mapped not in cstates and mapped not in ctext:
            bad('S5 状态 "%s" 契约未声明（防杜撰）' % s)

    # S6 variants 一致
    cvar = {v['name'] for v in contract.get('variants', [])}
    csize = {v['name'] for v in contract.get('sizes', [])}
    for axis, vals in data['variants'].items():
        if not isinstance(vals, list):
            bad('S6 variants.%s 须为数组' % axis)
            continue
        pool = csize if axis == 'size' else cvar
        for v in vals:
            if v not in pool and v not in ctext:
                bad('S6 variants.%s 含契约未声明的 "%s"' % (axis, v))

    # S7 pairs_with 可解析
    for i, p in enumerate(data['pairs_with']):
        head = str(p).split(':')[0].split('：')[0].strip()
        if not resolve_token(head, resolver):
            bad('S7 pairs_with[%d]="%s" 容器 "%s" 解析不到组件' % (i, p, head))

    # S8 rules 可判定（禁空泛词）
    for i, r in enumerate(data['rules']):
        if not str(r).strip():
            bad('S8 rules[%d] 为空' % i)
            continue
        for w in VAGUE_WORDS:
            if w in str(r):
                bad('S8 rules[%d] 含空泛词 "%s"，须改成可判定表述' % (i, w))

    # S9 aliases 覆盖 recognition.keywords
    kws = contract.get('recognition', {}).get('keywords', [])
    al = set(data['aliases'])
    missing = [k for k in kws if k not in al]
    if missing:
        bad('S9 aliases 漏收 keywords: %s' % '、'.join(missing))

    # S1 附带：slug 必须存在于 registry
    if slug not in registry_slugs:
        bad('S1 slug 不在 component-registry.json')

    return e


LINT_REGISTRY = SEMANTICS / 'lint-registry.json'
RULE_LINT = ROOT / 'scripts' / 'rule-lint.py'


def validate_lint_registry():
    """S11：lint 块声明的每个键必须登记执法状态；反过来 registry 说的 live 规则必须真实存在。

    为什么要有这一条：lint 块写着 `forbid_xxx: true` 而机器根本不查，比没有 lint 块更坏——
    AI 读到"有约束"就放松，人以为"有门禁"就不复审，违规一路放行。故双向校验：
      正向 S11a：lint 块里的键 ⊆ registry.keys（新增声明必须同时登记谁执法）
      反向 S11b：registry 里 status=live 的 rule_code 必须能在 rule-lint.py 里找到
      反向 S11c：registry 里 status=alias 的 rule_code 同样必须真实存在（别名也得有真身）
    """
    e = []
    if not LINT_REGISTRY.exists():
        return ['S11 缺 semantics/lint-registry.json（lint 键必须有执法登记表）']
    reg = load(LINT_REGISTRY).get('keys', {})
    src = RULE_LINT.read_text(encoding='utf-8') if RULE_LINT.exists() else ''

    # S11a 正向：声明必须有主
    declared = {}
    for f in sorted(SEMANTICS.glob('*.json')):
        if f.name in ('index.json', 'lint-registry.json'):
            continue
        try:
            d = load(f)
        except Exception:
            continue
        for k in (d.get('lint') or {}):
            declared.setdefault(k, []).append(f.stem)
    for k, owners in sorted(declared.items()):
        if k not in reg:
            e.append('S11 unknown_lint_key: "%s"（%s）未在 lint-registry.json 登记执法状态'
                     % (k, '、'.join(owners)))

    # S11b/c 反向：reg 声称的规则码必须真的存在于 rule-lint.py
    for k, v in sorted(reg.items()):
        st = v.get('status')
        if st not in ('live', 'alias', 'todo'):
            e.append('S11 非法 status "%s"（%s），只允许 live/alias/todo' % (st, k))
            continue
        code = v.get('rule_code')
        if st in ('live', 'alias'):
            if not code:
                e.append('S11 %s 声明为 %s 但无 rule_code' % (k, st))
            elif ("'%s'" % code) not in src:
                e.append('S11 %s 声称由 %s 执法，但 rule-lint.py 中无此规则码（假门禁）'
                         % (k, code))
        if st == 'todo' and code:
            e.append('S11 %s 尚未实现（todo）却填了 rule_code=%s，前后矛盾' % (k, code))

    # 反向冗余：registry 登记了但无人声明的键（不报错，提示清理）
    return e


def main():
    check = '--check' in sys.argv
    write = '--write' in sys.argv

    if not REGISTRY.exists():
        print('FAIL registry 缺失', file=sys.stderr)
        return 1
    registry = load(REGISTRY)
    slugs = [c['slug'] for c in registry['components']]
    resolver = build_resolver(registry)
    errors = []

    if not SEMANTICS.exists():
        print('FAIL semantics/ 目录不存在', file=sys.stderr)
        return 1

    done, index_entries = [], {}
    for slug in slugs:
        f = SEMANTICS / (slug + '.json')
        cf = COMPONENTS / (slug + '.json')
        if not f.exists():
            errors.append('S1 语义缺失: semantics/%s.json' % slug)
            continue
        if not cf.exists():
            errors.append('S1 契约缺失: components/%s.json' % slug)
            continue
        data = load(f)
        contract = load(cf)
        errors.extend(validate(slug, data, contract, set(slugs), resolver))
        done.append(slug)
        index_entries[slug] = {
            'component': data['component'],
            'purpose': data['purpose'],
            'use_when': data['use_when'],
            'do_not_use_when': [x.get('condition') for x in data['do_not_use_when']
                                if isinstance(x, dict)],
            'decision_priority': data['decision_priority'],
        }

    # S11 执法登记：lint 键必须有主，宣称的规则码必须真实存在
    errors.extend(validate_lint_registry())

    # pairs_with 反向边：谁需要我
    required_by = {}
    for slug in done:
        data = load(SEMANTICS / (slug + '.json'))
        for p in data['pairs_with']:
            head = str(p).split(':')[0].split('：')[0].strip()
            for tgt in resolve_token(head, resolver):
                required_by.setdefault(tgt, []).append(slug)

    index = {
        'schemaVersion': 1,
        'do_not_edit': True,
        'generatedFrom': 'scripts/gen-semantics.py --write（语义正源 semantics/*.json，勿手改本文件）',
        'spec': 'schema-semantics.md',
        'coverage': {'done': len(done), 'total': len(slugs)},
        'components': index_entries,
        'requiredBy': {k: sorted(set(v)) for k, v in sorted(required_by.items())},
    }

    if check:
        cur = OUT_INDEX.read_text(encoding='utf-8') if OUT_INDEX.exists() else ''
        if cur != json.dumps(index, ensure_ascii=False, indent=2) + '\n':
            errors.append('semantics/index.json 与生成源不一致（重跑 --write）')
    elif write:
        dump(OUT_INDEX, index)

    if errors:
        for x in errors:
            print('FAIL %s' % x, file=sys.stderr)
        print('\n共 %d 处问题（已覆盖 %d/%d）' % (len(errors), len(done), len(slugs)), file=sys.stderr)
        return 1

    print('OK semantics %d/%d 组件，反向边 %d' % (len(done), len(slugs), len(required_by)))
    return 0


if __name__ == '__main__':
    sys.exit(main())