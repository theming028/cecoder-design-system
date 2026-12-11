#!/usr/bin/env python3
"""asset-lookup.py — 设计系统资产确定性查询（AI 生成前必查入口）。

解决「PRD/设计稿上的元素不知道该引用哪个组件/Token」的发现断点：
命中靠 element-index.json 的 recognition（keywords/visual/disambiguate），
引用靠返回的 contract/template/tokensConsumed —— 不再依赖模型记忆或猜措辞。

用法：
  asset-lookup.py "状态标签"                 # 元素措辞 → 组件候选（含模板路径/Token/消歧）
  asset-lookup.py --token "hover底色"        # 语义措辞/hex → Token（含 when/never/消费方）
  asset-lookup.py --page 列表页              # 页面类型 → 模式骨架 + 组件清单
  asset-lookup.py --contract tag             # 直读组件契约要点
  asset-lookup.py --hex "#3770F7"            # 硬编码色反查应引用的语义 Token
  asset-lookup.py --stats                    # 台账覆盖率自检

退出码：0 命中；3 未命中（输出最接近候选与补录指引，绝不瞎指）。
"""
import json
import re
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'element-index.json'
TOKENS = ROOT / 'design-tokens.json'
SEMANTICS = ROOT / 'token-semantics.json'


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def norm(s):
    return (s or '').lower().strip()


def lcs(a, b):
    """最长公共连续子串长度（中文措辞匹配的主判据）。"""
    if not a or not b:
        return 0
    prev = [0] * (len(b) + 1)
    best = 0
    for i in range(1, len(a) + 1):
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1] + 1
                if cur[j] > best:
                    best = cur[j]
        prev = cur
    return best


def kw_score(q, w):
    """单个识别词的得分：以「最长连续公共片段占词长比例」为主判据，字符覆盖为辅。

    主判据防误报（“把页面折起来”不应命中“筛选条”），辅判据救语序颠倒
    （“选择器下拉” vs “下拉选择器”）；短词（≤1 字）不计分。
    """
    if len(w) < 2:
        return 0.0
    if q == w:
        return len(w) * 2.0
    c = lcs(q, w) / len(w)
    cov = len(set(q) & set(w)) / len(set(w))
    s = 0.0
    if c >= 0.5:
        s += c * len(w)
    if cov >= 0.75:
        s += 0.6 * cov * len(w)
    return s


def score(q, words):
    if isinstance(words, str):
        words = [words]
    return sum(kw_score(q, norm(w)) for w in words)


def best_kw(q, words):
    """主判据峰值：决定是否算“命中”（锚点），避免长句噪声堆过阈值。"""
    if isinstance(words, str):
        words = [words]
    return max((lcs(q, norm(w)) / max(len(norm(w)), 2) for w in words if norm(w)), default=0.0)


def find_elements(idx, query):
    q = norm(query)
    hits = []
    for el in idx['elements'] + idx['pageNodes']:
        r = el['recognition']
        # 入口锚点只看识别词与视觉特征（summary 里的「数据/内容/页面」等泛词
        # 不足以证明命中——曾让「给页面加点 randomness」误报 card/layout）
        anchor = max(best_kw(q, r['keywords']), best_kw(q, r['visual']))
        if anchor < 0.6:
            continue
        s = score(q, r['keywords']) * 1.5
        s += score(q, [el.get('summary', '')]) * 0.4
        if isinstance(el.get('name'), str):
            s += score(q, [el['name']])
        s += score(q, r.get('disambiguate', [])) * 0.3
        s += max((score(q, [v]) for v in r['visual']), default=0.0) * 0.5
        if s >= 2.0:
            hits.append((s, el))
    hits.sort(key=lambda t: -t[0])
    return hits


def print_element(el, full=False):
    out = ['▸ %s（%s）%s' % (el['slug'], el.get('name', 'page-node'),
                             '' if el.get('dslEmitter') else '  [无 DSL emitter，走手动拼装]')]
    if el.get('summary'):
        out.append('  是什么: ' + el['summary'])
    out.append('  识别特征: ' + ' / '.join(el['recognition']['visual']))
    out.append('  消歧: ' + ' ; '.join(el['recognition']['disambiguate']))
    if el.get('variants'):
        out.append('  变体: ' + ', '.join(el['variants']))
    if el.get('contract'):
        out.append('  契约: %s' % el['contract'])
    if el.get('template'):
        out.append('  可复制模板: %s（只取 @copyable 标记区）' % el['template'])
    if el.get('definedIn'):
        out.append('  定义处: %s' % el['definedIn'])
    toks = el.get('tokensConsumed') or []
    if toks:
        out.append('  常用 Token: ' + ', '.join(toks[:10]))
    if full and el.get('contract'):
        d = load(ROOT / el['contract'])
        out.append('  usage 要点: ' + ' | '.join(d.get('usage', [])))
        out.append('  禁止臆造: ' + ' | '.join(d.get('doNotInvent', [])))
    print('\n'.join(out))


# ---------------- token

def token_priority(name):
    """同值多 token 时按语义角色排序：越靠前越该被引用。"""
    if re.match(r'^color-(primary|success|warning|danger)-\d+$', name):
        return 0
    if name.startswith('color-link'):
        return 1
    if re.match(r'^color-(bg|text|fill|border)', name):
        return 2
    if name.startswith('color-'):
        return 3
    if re.match(r'^color-data', name):
        return 4
    return 5  # 基础色板阶：最后选


def find_tokens(query):
    q = norm(query)
    toks = load(TOKENS)['tokens']
    hits = []
    hexq = q if re.fullmatch(r'#[0-9a-f]{6}|#[0-9a-f]{3}', q) else None
    for name, v in toks.items():
        if hexq:
            lv = norm(str(v.get('light') or ''))
            if hexq == lv or (len(hexq) == 4 and lv == '#' + hexq[1] * 2 + hexq[2] * 2 + hexq[3] * 2):
                hits.append((token_priority(name), name, v))
        else:
            s = score(q, v.get('aliases') or []) + score(q, [v.get('usage'), v.get('when'), v.get('never'), name])
            if s:
                hits.append((-s + token_priority(name) * 0.1, name, v))
    hits.sort(key=lambda t: t[0])
    return hits


def print_token(name, v):
    print('▸ --%s = %s（暗色: %s）' % (name, v.get('light'), v.get('dark') or '未随主题切换'))
    print('  是什么: %s' % v.get('usage'))
    if v.get('when'):
        print('  何时用: %s' % v['when'])
    if v.get('never'):
        print('  边界:   %s' % v['never'])
    if v.get('aliases'):
        print('  别名:   ' + ' / '.join(v['aliases']))
    if v.get('consumers'):
        print('  组件消费方: ' + ', '.join(v['consumers'][:12]))


# ---------------- page

def find_page(idx, query):
    q = norm(query)
    best = None
    for p in idx['pagePatterns'] + idx['statePatterns']:
        s = score(q, [p.get('name'), p.get('id'), p.get('notes', ''), p.get('use', '')] + p.get('k', []))
        if s and (best is None or s > best[0]):
            best = (s, p)
    return best[1] if best else None


def print_page(idx, p):
    if p in idx['pagePatterns']:
        print('▸ 页面模式：%s（%s）' % (p['name'], p['where']))
        print('  骨架要点: %s' % p['notes'])
        print('  生成路线: 先过 dsl/emitters.json 决策门（SKILL.md 工作流 0/1）')
        # 该模式常用组件（从 notes 里的英文组件名提取）
        comps = [w for w in re.findall(r'[a-z-]{3,}', p['notes']) ]
        slugs = [e['slug'] for e in idx['elements'] if e['slug'] in comps] + \
                [n['slug'] for n in idx['pageNodes'] if n['slug'] in comps]
        if slugs:
            print('  涉及资产: ' + ', '.join(dict.fromkeys(slugs)))
    else:
        print('▸ 状态模式：%s（用于：%s）' % (p['name'], p['use']))
        print('  应引用: %s' % p['assets'])


# ---------------- selftest（发现质量回归：措辞 → 期望 slug）

ACCEPT_CASES = [
    ('顶部筛选区', 'filter-bar'),
    ('列表页上方的查询条件行', 'filter-bar'),
    ('数据列表', 'table'),
    ('状态标签', 'tag'),
    ('新建按钮', 'button'),
    ('批量删除二次确认', 'popconfirm'),
    ('空数据提示', 'empty'),
    ('指标大数字', 'statistic'),
    ('分页器', 'pagination'),
    ('右侧滑出详情面板', 'drawer'),
    ('加载占位', 'skeleton'),
    ('省市区选择', 'cascader'),
    ('人员@提醒', 'mentions'),
    ('文件上传', 'upload'),
    ('操作日志时间线', 'timeline'),
    ('返回顶部', 'back-top'),
    ('居中弹窗表单', 'modal'),
    ('步骤向导', 'steps'),
    ('键值对信息展示', 'descriptions'),
    ('右上角未读红点', 'badge'),
    ('页面顶部通栏提醒', 'alert'),
    ('可复制的正文段落', 'typography'),
    ('表单下面的说明文字', 'color-text-3:token'),
    ('把页面折起来', 'collapse'),
    ('悬浮元素投影', 'shadow3-down:token'),
    ('一级标题文字颜色', 'color-text-1:token'),
    ('主按钮底色', 'color-primary-6:token'),
]
REJECT_CASES = ['会呼吸的背景', '五彩斑斓的黑', '给页面加点 randomness']


def selftest():
    idx = load(INDEX)
    fails = []
    for q, want in ACCEPT_CASES:
        if want.endswith(':token'):
            name = want[:-len(':token')]
            hits = find_tokens(q)
            got = [h[1] for h in hits[:3]]
            if name not in got:
                fails.append('TOKEN MISS: %r 期望 --%s，实得 %s' % (q, name, got))
            continue
        hits = find_elements(idx, q)
        got = [h[1]['slug'] for h in hits[:3]]
        if want not in got:
            fails.append('ELEMENT MISS: %r 期望 %s，实得 %s' % (q, want, got))
    for q in REJECT_CASES:
        hits = find_elements(idx, q)
        if hits:
            fails.append('FALSE POSITIVE: %r 不应命中，实得 %s' % (q, [h[1]['slug'] for h in hits[:3]]))
    if fails:
        for f in fails:
            print('FAIL [lookup-selftest] %s' % f, file=sys.stderr)
        print('通过 %d/%d' % (len(ACCEPT_CASES) - len([f for f in fails if 'MISS' in f]), len(ACCEPT_CASES)))
        return 1
    print('asset-lookup 自检：%d 个正例全命中，%d 个反例全不误报' % (len(ACCEPT_CASES), len(REJECT_CASES)))
    return 0


# ---------------- doc card（复用 gen-component-usage 的渲染器，避免两套口径）

def _load_usage_mod():
    import importlib.util
    old = sys.dont_write_bytecode
    sys.dont_write_bytecode = True  # 载入仓库脚本时不落地 __pycache__
    try:
        spec = importlib.util.spec_from_file_location(
            'gen_component_usage', str(ROOT / 'scripts' / 'gen-component-usage.py'))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        return m
    finally:
        sys.dont_write_bytecode = old


def doc_card(slug):
    slug = norm(slug)
    cf = ROOT / 'components' / (slug + '.json')
    if not cf.exists():
        print('slug 不存在：%s（component-registry.json 里查全量）' % slug, file=sys.stderr)
        return 3
    m = _load_usage_mod()
    c = json.loads(cf.read_text(encoding='utf-8'))
    idx = load(INDEX)
    entry = next((e for e in idx['elements'] if e['slug'] == slug), None)
    sem = load(SEMANTICS)['tokens'] if SEMANTICS.exists() else {}
    print(m.render_card(c, entry, sem))
    return 0


# ---------------- stats / check

def stats():
    idx = load(INDEX)
    dt = load(TOKENS)['tokens']
    n_tok = len(dt)
    nulls = [k for k, v in dt.items() if not v.get('usage')]
    cov = idx['coverage']
    print('element-index: 组件 %d/%d，pageNodes %d，识别特征全覆盖=%s' %
          (cov['components'], cov['registryTotal'], cov['pageNodes'],
           cov['components'] == cov['registryTotal']))
    print('token 语义: %d/%d 有 usage，缺口 %d' % (n_tok - len(nulls), n_tok, len(nulls)))
    if nulls:
        for n in nulls[:10]:
            print('  MISSING:', n)
        return 1
    return 0


def _load_geometry(slug):
    f = ROOT / 'geometry' / (slug + '.json')
    if not f.exists():
        return None
    try:
        return json.load(open(f, encoding='utf-8'))
    except Exception:
        return None


def show_geometry(slug, max_rules=24):
    """输出组件的精确几何规格（供「像素级还原」直接照抄）。

    数据来自 geometry/{slug}.json（gen-geometry.py 生成），含每条规则的
    raw 写法与 computed 字面值——`var(--spacing-7)` 同时给出 `16px`，
    因为 AI 需要的是「到底多少像素」，而不是「用哪个变量」。
    """
    if not slug:
        gi = ROOT / 'geometry' / 'index.json'
        if not gi.exists():
            print('尚未生成 geometry/：跑 python3 scripts/gen-geometry.py --write', file=sys.stderr)
            return 2
        d = json.load(open(gi, encoding='utf-8'))
        s = d.get('summary') or {}
        print('== geometry 索引 ==')
        print('可查组件 %d 个' % len(d.get('components') or []))
        if d.get('coverage_gap'):
            print('无几何规格（AI 只能猜）：%s' % ', '.join(d['coverage_gap']))
        print('\n用法：asset-lookup.py --geometry <slug>')
        return 0

    d = _load_geometry(slug)
    if d is None:
        print('无 geometry/%s.json。先跑 python3 scripts/gen-geometry.py --write' % slug,
              file=sys.stderr)
        return 3

    print('== %s · 精确几何 ==' % slug)
    print('来源：%s' % ', '.join(d.get('sources') or ['-']))

    # 同时给出契约声称值：AI 需要看到「规范怎么说」与「实现是什么」两栏，
    # 才能判断信哪个。只给实现值会让它把演示实例当成规格。
    cf = ROOT / 'components' / (slug + '.json')
    if cf.exists():
        try:
            c = json.load(open(cf, encoding='utf-8'))
            sizes = c.get('sizes') or []
            if sizes:
                print('契约 sizes[]：' + '；'.join(
                    '%s = %s' % (s.get('name'), s.get('value')) for s in sizes))
        except Exception:
            pass

    obs = []
    for r in d.get('rules') or []:
        if r.get('observed_inline'):
            obs = r['observed_inline']
            continue
        geo = r.get('geometry') or {}
        if not geo:
            continue
        print('\n%s' % r['selector'])
        for k, v in geo.items():
            raw, comp = v.get('raw'), v.get('computed')
            if comp and comp != raw:
                print('  %-16s %-28s → %s' % (k + ':', raw, comp))
            else:
                print('  %-16s %s' % (k + ':', comp or raw))
    if obs:
        print('\n⚠ 该组件没有可复用的 CSS 类，以下是从演示实例的 inline style 观测到的值'
              '（按出现次数排序，**不是规格**）：')
        print('   取用时必须与上方「契约 sizes[]」对齐；两者冲突时按 escalation.md E5 上报，'
              '不要自行择一。')
        for k, pairs in obs.items():
            vals = ', '.join('%s×%d' % (v, c) for v, c in pairs[:5])
            print('  %-16s %s' % (k + ':', vals))
    if not d.get('rules'):
        print('（无任何几何声明 —— 不要猜数值，按 escalation.md E4 上报）')
    return 0


def show_semantics(key):
    """输出组件语义卡：该不该用、别用什么、和谁搭配、冲突优先级、典型错误。

    key 可以是 slug 或中文措辞（走识别索引解析到 slug）。
    """
    sem_dir = ROOT / 'semantics'
    slug = None
    f = sem_dir / (norm(key) + '.json')
    if f.exists():
        slug = norm(key)
    else:
        idx = load(INDEX)
        hits = find_elements(idx, key)
        if hits:
            slug = hits[0][1]['slug']
    if not slug or not (sem_dir / (slug + '.json')).exists():
        print('未命中语义卡「%s」。可用 slug 见 semantics/ 目录。' % key, file=sys.stderr)
        return 3
    d = load(sem_dir / (slug + '.json'))
    print('## %s  —  %s' % (d['component'], d['purpose']))
    print('\n### 什么时候用')
    for i, x in enumerate(d['use_when'], 1):
        print('  %d. %s' % (i, x))
    print('\n### 什么时候别用（→ 改用什么）')
    for x in d['do_not_use_when']:
        print('  ✗ %s  →  %s' % (x['condition'], x['instead']))
    print('\n### 状态')
    print('  ' + ' / '.join(d['states']))
    print('\n### 变体')
    for axis, vals in d['variants'].items():
        print('  %s: %s' % (axis, ' / '.join(vals)))
    print('\n### 硬规则（可判定）')
    for x in d['rules']:
        print('  - ' + x)
    print('\n### 常和谁搭配')
    for x in d['pairs_with']:
        print('  - ' + x)
    print('\n### 决策优先级（冲突时谁优先）')
    for x in d['decision_priority']:
        print('  - ' + x)
    print('\n### 典型错误（禁止这样做）')
    for x in d['anti_patterns']:
        print('  ✗ ' + x)
    if d.get('lint'):
        # 标注执法状态：todo 的约束机器并不检查，不标出来 AI 会误以为已被拦截
        lreg = {}
        lreg_f = sem_dir / 'lint-registry.json'
        if lreg_f.exists():
            try:
                lreg = load(lreg_f).get('keys', {})
            except Exception:
                lreg = {}
        mark = {'live': '✓ 机器拦截', 'alias': '✓ 由同名规则代管', 'todo': '✗ 未实装（仅人工核对）'}
        print('\n### 可机判约束（含执法状态）')
        for k, v in d['lint'].items():
            st = (lreg.get(k) or {}).get('status', 'unknown')
            val = v if isinstance(v, str) else ', '.join(v) if isinstance(v, list) else v
            print('  %s: %s   [%s]' % (k, val, mark.get(st, '? 未登记')))
        pending = [k for k in d['lint'] if (lreg.get(k) or {}).get('status') == 'todo']
        if pending:
            print('  ⚠ 上述标 ✗ 的约束尚未实装，别指望规则引擎兜底：%s' % '、'.join(pending))
    return 0


def _preflight_log(kind, query, hits, page=None):
    """把本次查询记进 preflight 审计日志，供「先查再写」事后核验。

    为什么需要：SKILL.md 硬规则 7/8 要求「实现前必须先查」，但这句话本身不可验证——
    AI 跳过查询直接写，没人知道。日志把「查过什么」变成事实，配合
    scripts/check-preflight.py 校验「页面用到的 slug ⊆ 日志里查到的 slug」。

    日志位置：`.preflight/preflight-log.jsonl`（一行一条，append）。可用环境变量
    CECODER_PREFLIGHT_LOG 覆盖（并行会话各写各的，避免互相污染）。
    未设置 CECODER_PREFLIGHT=0 时默认开启；查询失败不写日志。
    """
    if os.environ.get('CECODER_PREFLIGHT') == '0':
        return
    path = os.environ.get('CECODER_PREFLIGHT_LOG') or str(ROOT / '.preflight' / 'preflight-log.jsonl')
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'kind': kind,
               'query': query, 'hits': hits}
        if page:
            rec['page'] = page
        if os.environ.get('CECODER_PREFLIGHT_PAGE'):
            rec['page'] = os.environ['CECODER_PREFLIGHT_PAGE']
        with open(path, 'a', encoding='utf-8') as fh:
            fh.write(json.dumps(rec, ensure_ascii=False) + '\n')
    except Exception:
        pass          # 审计失败绝不影响查询本身


def main():
    argv = sys.argv[1:]
    if not argv or argv[0] in ('-h', '--help'):
        print(__doc__)
        return 0
    if argv[0] == '--stats':
        return stats()
    if argv[0] == '--selftest':
        return selftest()
    if argv[0] == '--doc':
        if len(argv) < 2:
            print('用法: --doc <slug>', file=sys.stderr); return 2
        return doc_card(argv[1])
    if argv[0] == '--token':
        if len(argv) < 2:
            print('用法: --token "hover底色"', file=sys.stderr); return 2
        hits = find_tokens(argv[1])
        if not hits:
            print('未命中 Token「%s」。建议改用 --hex 反查，或补录 aliases 到 scripts/gen-token-semantics.py' % argv[1],
                  file=sys.stderr)
            return 3
        _preflight_log('token', argv[1], [n for _s, n, _v in hits])
        for s, name, v in hits[:5]:
            print_token(name, v)
            print()
        return 0
    if argv[0] == '--hex':
        hits = find_tokens(argv[1])
        if not hits:
            print('该 hex 不是任何 token 的亮色值——多半是硬编码臆造色，请描述语义再查 --token', file=sys.stderr)
            return 3
        if len(hits) > 1:
            print('（同值 %d 个 token，按语义角色排序；请选符合用途者，不要挑基础色板阶）\n' % len(hits))
        _preflight_log('hex', argv[1], [n for _s, n, _v in hits])
        for s, name, v in hits[:5]:
            print_token(name, v)
            print()
        return 0
    if argv[0] == '--page':
        if len(argv) < 2:
            print('用法: --page 列表页', file=sys.stderr); return 2
        idx = load(INDEX)
        p = find_page(idx, argv[1])
        if not p:
            print('未命中页面模式；patterns.md 六大模式：骨架/列表/详情/表单/看板/配置', file=sys.stderr)
            return 3
        print_page(idx, p)
        _preflight_log('page', argv[1], [p.get('slug') or p.get('name') or '?'])
        return 0
    if argv[0] == '--semantics':
        if len(argv) < 2:
            print('用法: --semantics <slug|中文措辞>', file=sys.stderr); return 2
        rc = show_semantics(argv[1])
        if rc == 0:
            slug = norm(argv[1])
            if not (SEMANTICS.parent / 'semantics' / (slug + '.json')).exists():
                idx = load(INDEX)
                hits = find_elements(idx, argv[1])
                slug = hits[0][1]['slug'] if hits else argv[1]
            _preflight_log('semantics', argv[1], [slug])
        return rc
    if argv[0] == '--contract':
        idx = load(INDEX)
        for e in idx['elements']:
            if e['slug'] == norm(argv[1]):
                print_element(e, full=True)
                show_geometry(e['slug'])
                return 0
        print('slug 不存在：%s（--stats 或查 component-registry.json）' % argv[1], file=sys.stderr)
        return 3
    if argv[0] == '--geometry':
        slug = norm(argv[1]) if len(argv) > 1 else ''
        return show_geometry(slug)
    # 默认：元素措辞查询
    idx = load(INDEX)
    hits = find_elements(idx, argv[0])
    if not hits:
        print('未命中元素「%s」。' % argv[0])
        print('最接近的兜底建议：先 --page 判页面模式，再按 patterns.md 区块拆措辞；')
        print('确属新元素时，向 scripts/gen-recognition.py RECOGNITION 补录识别特征后方可引用。')
        return 3
    n = int(argv[1]) if len(argv) > 1 and argv[1].isdigit() else 3
    _preflight_log('element', argv[0], [el['slug'] for _s, el in hits[:n]])
    for s, el in hits[:n]:
        print_element(el)
        print()
    return 0


if __name__ == '__main__':
    sys.exit(main())
