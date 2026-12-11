#!/usr/bin/env python3
"""harness.py · 设计系统执行层的单一入口（v1）。

背景：约束标准早已齐备（EVALUATOR 三红线/六维度、a11y/craft/patterns 条文、
preview-audit 证据链），但「必然执行、必然留痕、必然比对」的机器层缺失 ——
8 个脚本各管一段、无统一触发器，SKILL.md 要求 AI「不可省」的步骤无法证明跑过。
本入口把五段检查串成一条命令、一个退出码、一份 JSON，供 git hook / CI / 人工共用。

阶段（--only 可选子集，逗号分隔）：
  parity    值真源 ↔ 各受控副本一致性（token-parity.py --json）
  contracts 71 份组件契约对账：tokensConsumed 必须存在于真源、schemaVersion、
            preview/cssRef 路径存在（assetsConsumed 已随字段退役移出对账）
  xref      规则文档交叉引用：门禁码必须在 EVALUATOR/preview-audit 中实存；
            `xxx.md §N(.M)` 章节锚点必须实存（实测曾抓到 SKILL.md 引用不存在的
            `EVALUATOR §5.2` 与门禁码 disconnected_controls_or_states）
  lint      页面级条文机判（rule-lint.py：patterns §9 组合禁止、R-2 间距、
            craft transition、a11y 对比度/焦点环/aria），目标默认 templates/*/index.html
  audit     每页 DOM/CSS QA + 烟测 + 截图（preview-audit.py，需 Chrome；--with-audit）
  visual    golden 回归逐像素比对（visual-regression.py，需 Chrome；--with-visual）。
            三态判定：DRIFT=P1（设计回归）｜ INCONCLUSIVE=阻断（本轮没测准，
            不得读成通过）｜ NEW=P2（无基线）
  health    目录级自洽（health-check.py）

本入口**只读不改**；修复动作仍显式单独执行（如 token-parity.py --write）。
退出码：0 通过；1 存在 P1；2 存在阻断/P0。
"""
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASELINE_FILE = os.path.join(ROOT, 'scripts', 'harness-baseline.json')
STAGES = ['parity', 'contracts', 'geometry', 'xref', 'lint', 'preflight', 'audit', 'visual', 'health']
DEFAULT_STAGES = ['parity', 'contracts', 'geometry', 'xref', 'lint', 'preflight', 'health']  # audit 需 Chrome，opt-in


def p(*a):
    return os.path.join(ROOT, *a)


def load_baseline():
    """{stage: {file|slug + '|' + code: 允许条数}}。存量白名单：计数不超基线的
    P0/P1 降为 BASE（不计退出码），超出部分按原级别拦截 —— 存量放行、增量拦截。"""
    try:
        # 文件结构 {version, note, entries:{stage:{key:count}}}；这里只回 entries，
        # 否则 apply_baseline 在根层找 stage 键永远落空（实测：14 条 P1 一条没放行）
        return json.load(open(BASELINE_FILE, encoding='utf-8')).get('entries', {})
    except Exception:
        return {}


def apply_baseline(stage, findings, base):
    ent = base.get(stage, {})
    if not ent:
        return findings
    used, out = {}, []
    for f in findings:
        key = '%s|%s' % (f[2], f[1])
        used[key] = used.get(key, 0) + 1
        if f[0] in ('P0', 'P1', '阻断') and used[key] <= ent.get(key, 0):
            out.append(('BASE', f[1], f[2], f[3], f[4] + '（存量基线放行）'))
        else:
            out.append(f)
    return out


def run(cmd, timeout=300):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=timeout)
    return r.returncode, r.stdout, r.stderr


# ---------- parity ----------
def stage_parity():
    code, out, err = run([sys.executable, p('scripts', 'token-parity.py'), '--json'])
    try:
        data = json.loads(out)
    except Exception:
        return [('P0', 'parity_unreadable', 'scripts/token-parity.py', 0,
                 'parity 输出无法解析：%s %s' % (out[:120], err[:120]))]
    n = data.get('problems', 0)
    if n:
        return [('P1', 'token_copy_drift', 'values vs copies', 0,
                 '真源与受控副本存在 %d 处差异；修复：python3 scripts/token-parity.py --write' % n)]
    return []


# ---------- contracts ----------
def stage_contracts():
    import glob as _g
    raw = open(p('colors_and_type.css'), encoding='utf-8').read()
    defined = {m[2:] for m in re.findall(r'(--[a-z0-9-]+)\s*:', raw)}
    out = []
    files = [f for f in _g.glob(p('components', '*.json'))
             if not f.endswith('index.json')]
    empty_tok = []
    for f in sorted(files):
        slug = os.path.basename(f)[:-5]
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            out.append(('P0', 'contract_unreadable', slug, 0, str(e)))
            continue
        if d.get('schemaVersion') != 3:
            out.append(('P0', 'contract_schema_version', slug, 0,
                        'schemaVersion=%r，应为 3' % d.get('schemaVersion')))
        if not all((d.get('recognition') or {}).get(k) for k in ('keywords', 'visual', 'disambiguate')):
            out.append(('P0', 'contract_missing_recognition', slug, 0,
                        '缺 recognition 识别层（AI 消费层 v3.1 必填；补 scripts/gen-recognition.py 词条后 --write）'))
        for t in d.get('tokensConsumed') or []:
            name = t if isinstance(t, str) else (t.get('token') if isinstance(t, dict) else '')
            if not name:
                continue
            n = name.lstrip('-')
            if n in defined:
                continue
            if n.lower() == 'currentcolor':
                out.append(('P2', 'css_keyword_as_token', slug, 0,
                            'tokensConsumed 含 currentColor（CSS 关键字，非 token）'))
            elif re.match(r'^(size|font-weight|opacity)-', n) or n == 'transition-duration-loading':
                out.append(('P1', 'phantom_token_reference', slug, 0,
                            'tokensConsumed 引用幻影 token `--%s`（文档有、实现层无）' % n))
            else:
                out.append(('P1', 'dangling_token_reference', slug, 0,
                            'tokensConsumed 引用 `--%s`，实现层不存在' % n))
        if not d.get('tokensConsumed'):
            empty_tok.append(slug)
        prev = d.get('preview')
        if isinstance(prev, str) and prev:
            cand = [p('preview', os.path.basename(prev)), p(prev)]
            if not any(os.path.exists(c) for c in cand):
                out.append(('P1', 'contract_preview_missing', slug, 0,
                            '契约指向的模板 %s 不存在' % prev))
    if empty_tok:
        out.append(('P2', 'contract_field_empty', 'components/*.json', 0,
                    'tokensConsumed 为空的契约 %d 份：%s'
                    % (len(empty_tok), ', '.join(empty_tok[:8]))))
    return out


# ---------- xref ----------
def stage_xref():
    out = []
    evalu = open(p('EVALUATOR.md'), encoding='utf-8').read()
    pa_src = open(p('scripts', 'preview-audit.py'), encoding='utf-8').read()
    codes = set(re.findall(r'`(generic_template_output|unclear_primary_task|'
                           r'broken_key_task_path)`', evalu))
    codes |= set(re.findall(r'"((?:[a-z]+_){1,3}[a-z]+)"', pa_src))
    md_files = ([f for f in glob.glob(p('*.md'))] +
                [f for f in glob.glob(p('docs', '*.md'))])
    for f in md_files:
        rel = os.path.relpath(f, ROOT)
        text = open(f, encoding='utf-8').read()
        for m in re.finditer(r'`([a-z][a-z0-9]*(?:_[a-z0-9]+)+)`', text):
            code = m.group(1)
            if code in codes:
                continue
            if re.match(r'^(generic_|unclear_|broken_|disconnected_|overlay_|'
                        r'stray_|dangling_|external_|hardcoded_|no_|non_)', code) \
                    and code.count('_') >= 2:
                line = text[:m.start()].count('\n') + 1
                out.append(('P1', 'unknown_gate_code', rel, line,
                            '引用的门禁码 `%s` 在 EVALUATOR.md 与 preview-audit.py 中均不存在'
                            % code))
        # 章节锚点：`xxx.md §N(.M)`
        for m in re.finditer(r'`?([A-Za-z][\w-]*\.md)`?\s*§(\d+(?:\.\d+)?)', text):
            ref, sec = m.group(1), m.group(2)
            cand = [p(ref), p('docs', ref)]
            tf = next((c for c in cand if os.path.exists(c)), None)
            line = text[:m.start()].count('\n') + 1
            if not tf:
                out.append(('P1', 'broken_section_ref', rel, line, '引用的 %s 不存在' % ref))
                continue
            top = sec.split('.')[0]
            if not re.search(r'^#{2,3}\s+%s(?:\.|\s|：)' % re.escape(top),
                             open(tf, encoding='utf-8').read(), re.M):
                out.append(('P1', 'broken_section_ref', rel, line,
                            '%s §%s 无对应标题' % (ref, sec)))
    return out


# ---------- lint ----------
def stage_lint():
    import glob as _g
    targets = sorted(_g.glob(p('templates', '*', 'index.html'))) + \
        sorted(_g.glob(p('dsl', 'output', '*.html')))
    if not targets:
        return []
    code, out, err = run([sys.executable, p('scripts', 'rule-lint.py'), '--json'] + targets)
    try:
        data = json.loads(out)
        items = data['findings']
    except Exception:
        return [('P0', 'lint_unreadable', 'scripts/rule-lint.py', 0,
                 'rule-lint 输出无法解析：%s %s' % (out[:120], err[:120]))]
    return [(i['level'], i['code'], i['file'], i['line'], i['message']) for i in items]


# ---------- geometry：契约尺寸 vs 实现尺寸的对账 ----------
def stage_geometry():
    """契约声称的精确尺寸，在实现里到底存不存在。

    像素级还原的前提是「契约与实现同源」。实际存在两种分叉：
      1. 契约写 28px，CSS 实现的是 44px（switch）→ AI 照契约写差 16px
      2. 契约写 24px，实现是 20px（rate）    → AI 照契约写差 4px
    两种都不会被任何现有门禁发现，因为没有脚本同时读契约和实现。

    判据分两类，避免把「算出来的高度」误判成错误：
      - total_mismatch：契约的精确 height/width/icon 值在实现里**一个都找不到**
        → P1（AI 照它写必然错）
      - unverifiable：契约只写了近似值/字号 → 不判定，不算通过也不算失败
    """
    code, out, err = run([sys.executable, p('scripts', 'audit-geometry-parity.py'), '--json'])
    try:
        data = json.loads(out)
    except Exception:
        return [('P0', 'geometry_audit_unreadable', 'scripts/audit-geometry-parity.py', 0,
                 '输出无法解析：%s %s' % (out[:120], err[:120]))]
    out_f = []
    for r in data.get('rows') or []:
        if r['level'] != 'total_mismatch':
            continue
        claimed = ' / '.join('%s=%s' % (n, ','.join('%g' % v for v in vs))
                             for n, vs, _k in r['claimed'])
        impl = ', '.join('%g' % v for v in (r.get('impl_sample') or [])[:8])
        out_f.append((
            'P1', 'geometry_contract_mismatch', 'components/%s.json' % r['slug'], 0,
            '契约尺寸 %s 在实现里完全找不到（实现中出现的值：%s）——'
            'AI 照契约写必然错。修法：改契约值或补 CSS 实现，二者必须同源'
            % (claimed, impl or '无')))
    return out_f


# ---------- preflight：先查再写的事后核验 ----------
def stage_preflight():
    """校验「页面用到的组件 slug ⊆ preflight 日志里查过的 slug」。

    SKILL.md 硬规则 7/8 要求实现前必须先查 asset-lookup；过去这句不可验证。
    现在查询会写 `.preflight/preflight-log.jsonl`，本阶段做交叉核验。
    存量（机制建立前的老页面组合）走 scripts/preflight-baseline.json 放行。
    """
    code, out, err = run([sys.executable, p('scripts', 'check-preflight.py'), '--json'])
    try:
        data = json.loads(out)
    except Exception:
        # 退出码 2 = 日志缺失。这是**正常状态**（还没人查过），不该红灯，
        # 但也绝不能当成"通过"——给出 P2 提示以便逐步建立日志。
        if code == 2:
            return [('P2', 'preflight_log_missing', '.preflight/preflight-log.jsonl', 0,
                     '尚未产生 preflight 日志：本阶段无法核验「先查再写」，'
                     '跑一次 asset-lookup 即开始记录')]
        return [('P0', 'preflight_unreadable', 'scripts/check-preflight.py', 0,
                 'check-preflight 输出无法解析：%s %s' % (out[:120], err[:120]))]
    out_f = []
    for pr in data.get('problems') or []:
        out_f.append(('P2', 'component_used_without_lookup', pr['file'], pr['line'],
                      '组件 %s 被使用但未在 preflight 日志中查询过（硬规则 7/8）'
                      % pr['slug']))
    return out_f


# ---------- audit / health ----------
LVL = {'阻断': 'P0', 'P0': 'P0', 'P1': 'P1', 'P2': 'P2'}


def stage_audit():
    """跑 preview-audit（--json）并把证据结构化进统一 finding 形态。
    留痕口径：报告与截图仍由 preview-audit 落在 _audit/，本段只做汇总。"""
    files = sorted(glob.glob(p('templates', '*', 'index.html')))
    bad = []
    for f in files:
        code, out, err = run([sys.executable, p('scripts', 'preview-audit.py'), f,
                              '--out', p('_audit'), '--json'], timeout=600)
        try:
            data = json.loads(out)
        except Exception:
            bad.append(('P1', 'audit_unreadable', os.path.relpath(f, ROOT), 0,
                        'preview-audit --json 输出无法解析：%s' % (err or out)[:120]))
            continue
        for r in data.get('results', []):
            page = os.path.relpath(r.get('page', f), ROOT)
            for x in r.get('findings', []):
                lvl = LVL.get(str(x.get('level', 'P2')), 'P2')
                bad.append((lvl, str(x.get('code', 'unknown')), page,
                            x.get('line', 0) or 0,
                            str(x.get('message', ''))[:160]))
    return bad


def visual_finding(r):
    """把 visual-regression 的三态判定映射成 harness finding（纯函数，便于自检）。

    INCONCLUSIVE = 本轮**没测准**（截图未产出新图 / 测量基准变了 / 画面本身在动）
    → 归**阻断**：没有观测就没有「视觉已验证」的资格，绝不允许被读成通过。
    口径参照 Stageshow scripts/film.mjs 的 coverage()→inconclusive + 独立退出码。
    若某阶段只想把它降级成 P1 提醒，把下面的 '阻断' 改成 'P1' 即可（一行）。
    PASS 不是违例，返回 None。
    """
    v, n, note = r.get('verdict'), r.get('name'), r.get('note', '')
    if v == 'PASS':
        return None
    if v == 'DRIFT':
        return ('P1', 'visual_drift', n, 0,
                '%s（若为有意改动：python3 scripts/visual-regression.py --baseline）' % note)
    if v == 'INCONCLUSIVE':
        return ('阻断', 'visual_inconclusive', n, 0,
                '%s｜本轮未观测到可比截图，视觉半边不成立（排除后重跑，勿当通过）'
                % (note or r.get('reason', '')))
    if v == 'ERROR':            # 旧版 visual-regression 的态，向前兼容
        return ('阻断', 'visual_inconclusive', n, 0,
                '%s｜旧口径 ERROR，等同没测准' % note)
    if v == 'NEW':
        return ('P2', 'visual_no_baseline', n, 0, note)
    return ('P1', 'visual_unreadable', n, 0, '未知判定 %r' % v)


def stage_visual():
    """golden 回归（需 Chrome）：与 visual-baseline/ 逐像素比对。
    DRIFT=P1（设计回归）；INCONCLUSIVE=阻断（没测准）；NEW=P2（无基线）。"""
    code, out, err = run([sys.executable, p('scripts', 'visual-regression.py'), '--json'],
                         timeout=900)
    try:
        data = json.loads(out)
    except Exception:
        return [('P1', 'visual_unreadable', 'scripts/visual-regression.py', 0,
                 '输出无法解析：%s' % (err or out)[:120])]
    out_f = []
    for r in data.get('results', []):
        f = visual_finding(r)
        if f:
            out_f.append(f)
    return out_f


def stage_health():
    code, out, err = run([sys.executable, p('scripts', 'health-check.py')])
    tail = (out or err).strip().splitlines()[-1:] or ['']
    if '全部通过' not in out:
        return [('P1', 'health_check_failed', 'scripts/health-check.py', 0, tail[0])]
    return []


def escalate_new_pages(stage, findings, base):
    """⑤号裁决：基线中毫无足迹的文件视为**新增页面**，其 spacing 违例 P2→P1。
    存量页面维持 P2 分批治理；新页面从第一行起就禁裸 px（tokens.md R-2）。"""
    if stage != 'lint':
        return findings
    known_files = {k.rsplit('|', 1)[0] for k in base.get('lint', {})}
    out = []
    for lvl, code, f, line, msg in findings:
        if (f not in known_files and lvl == 'P2'
                and code in ('spacing_not_token', 'spacing_off_grid')):
            out.append(('P1', code, f, line, msg + '（新页面：R-2 增量规则，不享受存量宽限）'))
        else:
            out.append((lvl, code, f, line, msg))
    return out



def selftest():
    """harness 自身用例：STAGE_FN 完整性、存量放行/增量拦截、新页升级、基线装载。"""
    fails = []

    def expect(cond, name):
        print(('  ✓ ' if cond else '  ✗ ') + name)
        if not cond:
            fails.append(name)

    expect(set(STAGE_FN) == set(STAGES), 'STAGE_FN 覆盖全部阶段（含 visual）')
    base = {'lint': {'old|c': 1}}
    fs = [('P1', 'c', 'old', 0, 'm1'), ('P1', 'c', 'old', 1, 'm2')]
    lv = [f[0] for f in apply_baseline('lint', fs, base)]
    expect(lv == ['BASE', 'P1'], '存量放行：第 1 条 BASE、超量第 2 条仍 P1')
    fs2 = [('P2', 'spacing_not_token', 'new-page', 0, 'm'),
           ('P2', 'spacing_not_token', 'old', 0, 'm')]
    lv2 = [f[0] for f in escalate_new_pages('lint', fs2, base)]
    expect(lv2 == ['P1', 'P2'], '新页升级：无足迹文件 spacing P2→P1，存量维持 P2')
    expect('阻断' in LVL and LVL['阻断'] == 'P0', '证据链级别映射含「阻断」')
    loaded = load_baseline()
    expect(isinstance(loaded, dict) and 'lint' in loaded, '真实基线文件可装载且含 lint 段')
    vis = [visual_finding({'verdict': k, 'name': 'n', 'note': 'm'})
           for k in ('PASS', 'DRIFT', 'INCONCLUSIVE', 'NEW', 'BOGUS')]
    expect(vis[0] is None, '视觉 PASS 不产出 finding（通过不是违例）')
    expect(vis[1][:2] == ('P1', 'visual_drift'), 'DRIFT → P1 visual_drift')
    expect(vis[2][:2] == ('阻断', 'visual_inconclusive'),
           'INCONCLUSIVE → 阻断：没测准不得读成通过')
    expect(vis[3][:2] == ('P2', 'visual_no_baseline'), 'NEW → P2')
    expect(vis[4][:2] == ('P1', 'visual_unreadable'), '未知判定 → P1 而不是静默丢弃')
    expect(visual_finding({'verdict': 'ERROR', 'name': 'n', 'note': 'm'})[1]
           == 'visual_inconclusive', '旧口径 ERROR 归一到 visual_inconclusive')
    expect(not any(f[1] == 'visual_error' for f in
                   [visual_finding({'verdict': v, 'name': 'n', 'note': 'm'})
                    for v in ('PASS', 'DRIFT', 'INCONCLUSIVE', 'NEW', 'ERROR')] if f),
           '退役码 visual_error 不再产出（避免文档/门禁引用到不存在的码）')
    expect(not fails, '全部用例通过')
    return 1 if fails else 0

STAGE_FN = {'parity': stage_parity, 'contracts': stage_contracts, 'xref': stage_xref,
            'lint': stage_lint, 'preflight': stage_preflight,
            'geometry': stage_geometry,
            'audit': stage_audit, 'visual': stage_visual,
            'health': stage_health}


def main(argv):
    if '--selftest' in argv:
        return selftest()
    if '--update-baseline' in argv:
        base_stages = ['contracts', 'lint']
        snap = {}
        for s in base_stages:
            found = STAGE_FN[s]()
            ent = snap.setdefault(s, {})
            for f in found:
                k = '%s|%s' % (f[2], f[1])
                ent[k] = ent.get(k, 0) + 1
        json.dump({'version': 1, 'note': '存量白名单：计数不超基线放行为 BASE，超出按原级别拦截',
                   'entries': snap},
                  open(BASELINE_FILE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        total = sum(len(v) for v in snap.values())
        print('基线已写入 scripts/harness-baseline.json（%d 个键）' % total)
        return 0
    only = [s for s in (a.split('=', 1)[1].split(',')
                        for a in argv[1:] if a.startswith('--only='))]
    with_audit = '--with-audit' in argv
    with_visual = '--with-visual' in argv
    stages = [s for s in (only[0] if only else DEFAULT_STAGES)
              if (with_audit or s != 'audit') and (with_visual or s != 'visual')]
    for extra, flag in (('audit', with_audit), ('visual', with_visual)):
        if flag and extra not in stages:
            stages.append(extra)
    unknown = [s for s in stages if s not in STAGE_FN]
    if unknown:
        print('未知阶段: %s（可选：%s）' % (','.join(unknown), ','.join(STAGES)))
        return 2
    base = load_baseline()
    results = []
    for s in stages:
        try:
            found = STAGE_FN[s]()
        except Exception as e:
            found = [('P0', 'stage_crashed', s, 0, '%s: %s' % (type(e).__name__, e))]
        found = escalate_new_pages(s, found, base)
        found = apply_baseline(s, found, base)
        results.append((s, found))
        n_p0 = sum(1 for f in found if f[0] in ('P0', '阻断'))
        print('[%s] %d 条（P0/阻断 %d）' % (s, len(found), n_p0))
    hard = [f for s, found in results for f in found if f[0] in ('P0', '阻断')]
    p1 = [f for s, found in results for f in found if f[0] == 'P1']
    base_n = [f for s, found in results for f in found if f[0] == 'BASE']
    p2 = [f for s, found in results for f in found if f[0] == 'P2']
    for f in hard + p1:
        print('  [%s] %s:%s %s\n        %s' % (f[0], f[2], f[3], f[1], f[4]))
    print('汇总：阻断/P0 %d ｜ P1 %d ｜ 存量放行 %d ｜ P2 %d'
          % (len(hard), len(p1), len(base_n), len(p2)))
    if '--json' in argv:
        print(json.dumps({'stages': {s: [{'level': f[0], 'code': f[1], 'file': f[2],
                                          'line': f[3], 'message': f[4]}
                                         for f in found]
                                    for s, found in results}},
                         ensure_ascii=False, indent=1))
    return 2 if hard else (1 if p1 else 0)


if __name__ == '__main__':
    sys.exit(main(sys.argv))
