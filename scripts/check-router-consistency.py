#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""router.json ↔ SKILL.md 一致性守卫（SKILL.md 是权威源，router 是机器副本）。

为什么需要：router.json 的自我声明是「把 SKILL.md 的散文决策树固化为 agent 可确定性
执行的结构」，并且「两者如有出入以 SKILL.md 为准并回报漂移」。但过去没有任何机器
校验这句话——drift 只能靠人偶然发现。机器副本一旦落后于权威源，AI 读到的是**过期规则**，
比没有规则更危险（它会自信地照旧规则做）。

本脚本做四类交叉校验：

  C1 硬规则齐备：SKILL.md 的每条编号硬规则，router 必须有对应条目（id 可比对）
  C2 决策门一致：SKILL.md 的「决策门」判据（coveredOfficialSlugs + pageLevelNodes）
                 必须与 dsl/emitters.json 的实际内容一致
  C3 工作流引用有效：router rules 的 workflow 引用的 SKILL.md 章节必须真实存在
  C4 机器命令可执行：router machineChecks / preflight 里写的脚本路径必须存在

用法：
    python3 scripts/check-router-consistency.py
    python3 scripts/check-router-consistency.py --json
    python3 scripts/check-router-consistency.py --write-index   # 把硬规则摘要写进 router

退出码：0 一致 / 1 存在漂移
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Preserve the original DSL consistency checks on the isolated legacy pair.
SKILL = ROOT / 'legacy-skill.txt'
ROUTER = ROOT / 'legacy-router.json'
EMITTERS = ROOT / 'dsl' / 'emitters.json'


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def parse_hard_rules(txt):
    """从 SKILL.md「🚨 硬规则」段解析编号规则：返回 [(num, title, body)]。"""
    m = re.search(r'^##\s*🚨?\s*硬规则.*?$', txt, re.M)
    if not m:
        return []
    rest = txt[m.end():]
    # 到下一个二级标题为止
    nxt = re.search(r'^##\s', rest, re.M)
    block = rest[:nxt.start()] if nxt else rest
    out = []
    for mm in re.finditer(r'^(\d+)\.\s*\*\*(.+?)\*\*[：:]?\s*(.*)$', block, re.M):
        num = int(mm.group(1))
        title = mm.group(2).strip()
        body = mm.group(3).strip()
        out.append((num, title, body))
    return out


def parse_decision_gate(txt):
    """解析 SKILL.md 决策门里声明的 slug 清单（covered + pageLevel）。"""
    covered, page_level = set(), set()
    m = re.search(r'`coveredOfficialSlugs`（当前\s*\d+\s*个[：:]([^）]+)）', txt)
    if m:
        covered = {s.strip() for s in re.split(r'[/、,]', m.group(1)) if s.strip()}
    m2 = re.search(r'`pageLevelNodes`（([^）]+)）', txt)
    if m2:
        page_level = {s.strip() for s in re.split(r'[/、,]', m2.group(1)) if s.strip()}
    return covered, page_level


def main(argv):
    as_json = '--json' in argv
    problems = []
    try:
        current = json.loads((ROOT / 'router.json').read_text(encoding='utf-8'))
        entry = (ROOT / 'SKILL.md').read_text(encoding='utf-8')
        guide = (ROOT / current['studioGuide']).read_text(encoding='utf-8').splitlines()
        routes = current['studioRules']
        expected = {'html-renovation', 'new-page', 'mastergo-to-html', 'process-shell', 'review'}
        if current['defaultSystem'] != 'studio' or current['entryDoc'] != 'SKILL.md' or len(routes) != len(expected) or {r['id'] for r in routes} != expected:
            raise ValueError('Studio route set or default differs')
        for r in routes:
            if '**' + r['id'] + '**' not in entry or '## ' + r['workflow'] not in guide:
                raise ValueError('Missing route or workflow: ' + r['id'])
            for path in r['read'] + current['componentAssets'] + current['legacy']['read']:
                if not (ROOT / path).exists():
                    raise ValueError('Missing resource: ' + path)
    except (OSError, KeyError, TypeError, ValueError) as exc:
        problems.append({'code':'studio_route_drift', 'severity':'P1', 'msg':str(exc)})

    if not SKILL.exists():
        print('SKILL.md 缺失', file=sys.stderr)
        return 1
    if not ROUTER.exists():
        print('router.json 缺失', file=sys.stderr)
        return 1

    skill_txt = SKILL.read_text(encoding='utf-8')
    router = load(ROUTER)

    # ---- C1 硬规则齐备 ----
    rules = parse_hard_rules(skill_txt)
    if not rules:
        problems.append({'code': 'hard_rules_unparsed', 'severity': 'P1',
                         'msg': 'SKILL.md 硬规则段解析不到任何编号规则（格式变了？）'})
    router_hard = router.get('hardRules') or []
    router_nums = {h.get('n') for h in router_hard if isinstance(h, dict)}
    for num, title, _body in rules:
        if num not in router_nums:
            problems.append({'code': 'hard_rule_missing_in_router', 'severity': 'P2',
                             'msg': 'SKILL.md 硬规则 %d「%s」未固化进 router.json 的 hardRules'
                                    % (num, title)})
    # 反向：router 里有 SKILL 已删的规则
    skill_nums = {n for n, _t, _b in rules}
    for n in sorted(router_nums - skill_nums):
        problems.append({'code': 'hard_rule_stale_in_router', 'severity': 'P2',
                         'msg': 'router.json hardRules 有第 %d 条，但 SKILL.md 已无此规则（过期副本）'
                                % n})

    # ---- C2 决策门一致（SKILL 声明 vs emitters.json 实际）----
    if EMITTERS.exists():
        em = load(EMITTERS)
        actual_covered = set(em.get('coveredOfficialSlugs') or [])
        actual_page = set(em.get('pageLevelNodes') or [])
        skill_covered, skill_page = parse_decision_gate(skill_txt)
        if skill_covered != actual_covered:
            only_s = skill_covered - actual_covered
            only_e = actual_covered - skill_covered
            problems.append({'code': 'gate_slug_drift', 'severity': 'P1',
                             'msg': '决策门 slug 与 dsl/emitters.json 不一致：'
                                    'SKILL 多 %s；emitters 多 %s'
                                    % (sorted(only_s) or '无', sorted(only_e) or '无')})
        if skill_page != actual_page:
            problems.append({'code': 'gate_pagelevel_drift', 'severity': 'P1',
                             'msg': 'pageLevelNodes 不一致：SKILL=%s；emitters=%s'
                                    % (sorted(skill_page), sorted(actual_page))})

    # ---- C3 workflow 引用的 SKILL 章节必须存在 ----
    headings = set()
    for m in re.finditer(r'^#{2,4}\s*(?:\d+\.\s*)?(.+?)\s*$', skill_txt, re.M):
        headings.add(m.group(1).strip())
    # 工作流编号 → 章节标题关键词
    for r in router.get('rules') or []:
        wf = r.get('workflow')
        if not wf:
            continue
        m = re.search(r'工作流\s*(\d+)', str(wf))
        if not m:
            continue
        num = m.group(1)
        # 章节形如 `### 0. PRD → DSL → 编译（...）` —— 工作流是三级标题，
        # 首版正则只认行首 `0.` 导致误报「无 0 章节」（实测假阳性）。
        found = re.search(r'^#{2,4}\s*%s\.\s+\S' % re.escape(num), skill_txt, re.M)
        if not found:
            problems.append({'code': 'workflow_section_missing', 'severity': 'P1',
                             'msg': 'router rule「%s」引用工作流 %s，但 SKILL.md 无「%s. 」章节'
                                    % (r.get('id'), num, num)})

    # ---- C4 machineChecks / preflight 里的脚本必须存在 ----
    cmd_texts = []
    for k, v in (router.get('machineChecks') or {}).items():
        cmd_texts.append((k, str(v)))
    pf = router.get('preflight') or {}
    for k, v in pf.items():
        if isinstance(v, str):
            cmd_texts.append(('preflight.' + k, v))
    for key, cmd in cmd_texts:
        # 不只 .py：.mjs/.js 一样要存在。只认 .py 时写错 shot-page.mjs 的路径
        # 不会被任何门禁发现（2026-12-11 实测踩到）。
        for m in re.finditer(r'(scripts/[\w.-]+\.(?:py|mjs|js))', cmd):
            if not (ROOT / m.group(1)).exists():
                problems.append({'code': 'machinecheck_script_missing', 'severity': 'P1',
                                 'msg': '%s 引用的脚本不存在：%s' % (key, m.group(1))})

    if as_json:
        print(json.dumps({'ok': not problems, 'hardRulesInSkill': len(rules),
                          'hardRulesInRouter': len(router_hard),
                          'problems': problems}, ensure_ascii=False, indent=1))
    else:
        if problems:
            print('✗ router.json 与 SKILL.md 存在 %d 处漂移：' % len(problems))
            for p in problems:
                print('   [%s] %s  %s' % (p['severity'], p['code'], p['msg']))
            print('\n以 SKILL.md 为准修 router.json（或反向修 SKILL.md），两边必须一致。')
        else:
            print('✓ router.json 与 SKILL.md 一致（硬规则 %d 条、决策门 slug 一致、'
                  '工作流引用有效、脚本齐备）' % len(rules))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))