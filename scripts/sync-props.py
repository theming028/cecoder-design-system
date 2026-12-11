#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""sync-props.py · 从源启 npm 包 .d.ts 自动提取 props，写回组件契约。

用法：
    python3 cecoder/scripts/sync-props.py <package_dir>            # 全量同步
    python3 cecoder/scripts/sync-props.py <package_dir> --dry-run  # 只看不改
    python3 cecoder/scripts/sync-props.py <package_dir> --slug button --slug table
    python3 cecoder/scripts/sync-props.py <package_dir> --json     # 机器可读汇总

写入内容（schema-contract.md §propsIndex，勿手改 —— 重跑即覆盖）：
    "propsIndex": { "interface": "ButtonProps", "props": [...], "total": N, "syncDate": "YYYY/MM/DD" }

设计要点：
  1. **接口继承链会解析**：`interface InputProps extends BaseProps, FocusProps` → 三者成员合并去重。
  2. **只认 .d.ts**，且剥注释后再解析（避免 JSDoc 里的 `*/` 干扰花括号配平）。
  3. **先算后写 + 原子替换**：绝不 `open(f,'w').write(patch(f))`（那会先截断文件再读 ⇒ 读空）。
  4. **写回保留其余字段与键序**：只 upsert `propsIndex` 一个键，其余原样。
  5. 找不到对应 interface 的组件**跳过并告警**，不写空壳 propsIndex（避免污染契约）。
"""
from __future__ import print_function

import argparse
import datetime
import io
import json
import os
import re
import sys
from collections import OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
DS_ROOT = os.path.dirname(HERE)
COMPONENTS = os.path.join(DS_ROOT, 'components')

RE_INTERFACE = re.compile(
    r'(?:export\s+)?(?:declare\s+)?interface\s+([A-Za-z_$][\w$]*)\s*'
    r'(?:<[^{]*?>)?\s*(?:extends\s+([^{]+?))?\s*\{',
    re.S)
RE_MEMBER = re.compile(r'^\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\s*\??\s*[:(<\[]')
RE_DTS = re.compile(r'\.d\.ts$')


# ---------------------------------------------------------------------------
# .d.ts 解析
# ---------------------------------------------------------------------------
def strip_comments(text):
    """剥 // 与 /* */ —— 保持字符数不变（用空格替换），便于偏移对齐。"""
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c == '/' and i + 1 < n and text[i + 1] == '*':
            j = text.find('*/', i + 2)
            end = n if j < 0 else j + 2
            out.append(re.sub(r'[^\n]', ' ', text[i:end]))
            i = end
        elif c == '/' and i + 1 < n and text[i + 1] == '/':
            j = text.find('\n', i)
            end = n if j < 0 else j
            out.append(' ' * (end - i))
            i = end
        else:
            out.append(c)
            i += 1
    return ''.join(out)


def match_brace(text, open_pos):
    """给定 '{' 的位置，返回配对的 '}' 下标（考虑嵌套与字符串）。"""
    depth, i, n, quote = 0, open_pos, len(text), None
    while i < n:
        c = text[i]
        if quote:
            if c == '\\':
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in ('"', "'", '`'):
            quote = c
        elif c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def split_decls(body):
    """按顶层 ';' 切分声明（跳过 ()/{}/<>/[] 内部）。"""
    decls, buf, depth = [], [], 0
    for c in body:
        if c in '({[<':
            depth += 1
        elif c in ')}]>':
            depth -= 1
        if c == ';' and depth <= 0:
            decls.append(''.join(buf))
            buf = []
        else:
            buf.append(c)
    if ''.join(buf).strip():
        decls.append(''.join(buf))
    return decls


def members_of(body):
    names = []
    for d in split_decls(body):
        d = d.strip()
        if not d or d.startswith('[') or d.startswith('/'):
            continue
        m = RE_MEMBER.match(d)
        if m:
            names.append(m.group(1))
    return names


def parse_dts(path):
    """返回该 .d.ts 里 {interface: (members, [parents])}。"""
    raw = io.open(path, 'r', encoding='utf-8', errors='replace').read()
    text = strip_comments(raw)
    table = {}
    for m in RE_INTERFACE.finditer(text):
        name = m.group(1)
        open_pos = text.index('{', m.end() - 1)
        close = match_brace(text, open_pos)
        if close < 0:
            continue
        body = text[open_pos + 1:close]
        parents = []
        if m.group(2):
            parents = [p.strip().split('<')[0].strip()
                       for p in m.group(2).split(',')]
            parents = [p for p in parents if re.match(r'^[A-Za-z_$][\w$.]*$', p)]
        table[name] = (members_of(body), parents)
    return table


def collect(package_dir):
    """递归扫所有 .d.ts，合并成一张全局接口表。"""
    table = {}
    if not os.path.isdir(package_dir):
        raise SystemExit('❌ 目录不存在：%s' % package_dir)
    for root, _dirs, files in os.walk(package_dir):
        for fn in files:
            if RE_DTS.search(fn):
                for k, v in parse_dts(os.path.join(root, fn)).items():
                    table.setdefault(k, v)
    return table


def resolve(table, name, seen=None):
    """展开继承链：自身成员在前，父接口成员去重追加。"""
    seen = seen or set()
    if name in seen or name not in table:
        return []
    seen.add(name)
    own, parents = table[name]
    out = list(own)
    for p in parents:
        for x in resolve(table, p, seen):
            if x not in out:
                out.append(x)
    return out


# ---------------------------------------------------------------------------
# slug → interface 名
# ---------------------------------------------------------------------------
def pascal(slug):
    return ''.join(w[:1].upper() + w[1:] for w in re.split(r'[-_]', slug) if w)


def candidates(slug):
    p = pascal(slug)
    return [p + 'Props', p, p + 'Options', p + 'Config']


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------
def atomic_write(path, text):
    tmp = path + '.sync-props.tmp'
    io.open(tmp, 'w', encoding='utf-8').write(text)
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description='从 npm 包 .d.ts 同步 props 到组件契约')
    ap.add_argument('package_dir', help='解压后的 npm 包目录（含 *.d.ts）')
    ap.add_argument('--slug', action='append', default=[], help='只处理指定 slug（可重复）')
    ap.add_argument('--dry-run', action='store_true', help='只打印，不写文件')
    ap.add_argument('--json', action='store_true', help='输出机器可读 JSON 汇总')
    args = ap.parse_args()

    if not os.path.isdir(COMPONENTS):
        raise SystemExit('❌ 找不到 components/ 目录：%s' % COMPONENTS)

    table = collect(args.package_dir)
    if not table:
        raise SystemExit('❌ 未解析到任何 interface：%s（确认已解压 npm 包）' % args.package_dir)

    slugs = args.slug or sorted(f[:-5] for f in os.listdir(COMPONENTS)
                                if f.endswith('.json') and f != 'index.json')
    today = datetime.date.today().strftime('%Y/%m/%d')

    rows, done, skipped = [], [], []
    for slug in slugs:
        path = os.path.join(COMPONENTS, slug + '.json')
        if not os.path.exists(path):
            skipped.append((slug, '契约文件不存在'))
            continue
        src = io.open(path, 'r', encoding='utf-8').read()
        try:
            doc = json.loads(src, object_pairs_hook=OrderedDict)
        except ValueError as e:
            skipped.append((slug, 'JSON 解析失败：%s' % e))
            continue

        hit = None
        for cand in candidates(slug):
            if cand in table:
                hit = cand
                break
        # 契约里已存过 interface 名的，优先沿用
        prev = doc.get('propsIndex') or {}
        if prev.get('interface') in table:
            hit = prev['interface']

        if not hit:
            skipped.append((slug, '未找到 interface（试过 %s）' % '/'.join(candidates(slug))))
            continue

        props = resolve(table, hit)
        doc['propsIndex'] = OrderedDict([
            ('interface', hit),
            ('props', props),
            ('total', len(props)),
            ('syncDate', today),
        ])
        out_text = json.dumps(doc, ensure_ascii=False, indent=2) + '\n'
        if not args.dry_run:
            # ⚠ 先算 out_text，再写；且产物不得小于原文 80%
            if len(out_text) < len(src) * 0.8:
                skipped.append((slug, '产物异常缩小，已中止写入'))
                continue
            atomic_write(path, out_text)
        rows.append(OrderedDict([('slug', slug), ('interface', hit), ('total', len(props))]))
        done.append(slug)

    if args.json:
        print(json.dumps({'synced': rows, 'skipped': [{'slug': s, 'why': w} for s, w in skipped]},
                         ensure_ascii=False, indent=2))
        return 0

    print('解析到 interface %d 个（来自 %s）' % (len(table), args.package_dir))
    print('同步 %d 个契约%s：' % (len(done), '（dry-run 未落盘）' if args.dry_run else ''))
    for r in rows:
        print('  ✅ %-16s %-24s props=%d' % (r['slug'], r['interface'], r['total']))
    for s, w in skipped:
        print('  ⏭  %-16s %s' % (s, w))
    return 0


if __name__ == '__main__':
    sys.exit(main())
