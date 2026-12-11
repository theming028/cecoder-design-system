#!/usr/bin/env python3
"""CECoder · 批量为 preview/component-*.html 注入 @copyable 复制边界标记。

规则（与 SKILL.md 硬规则 6 / router.json manual-page-generation.copyRule 一致）：
- `<!-- @copyable-start -->` 插在首个 `<div class="pv-section"` 行之前（精确匹配，不含 __title/__sub）
- `<!-- @copyable-end -->`   插在 `</main>` 行之前（交互 <script> 保留在可复制区内）
- 幂等：已含 start 标记的文件不再插标记
- 附带修复：pv-sidebar 断链 ../../GETTING-STARTED.html → ../docs/GETTING-STARTED.html

用法：python3 scripts/add-copyable-marks.py [preview_dir]
退出码：0 成功；1 有文件缺锚点未处理。
"""
import sys
from pathlib import Path

MARK_S = '<!-- @copyable-start -->'
MARK_E = '<!-- @copyable-end -->'
SECTION = '<div class="pv-section"'
OLD_LINK = '../../GETTING-STARTED.html'
NEW_LINK = '../docs/GETTING-STARTED.html'


def fix_file(p: Path):
    """返回本文件实际发生的变更列表；空列表 = 无需变更（幂等）。"""
    text = p.read_text(encoding='utf-8')
    changed = []
    if MARK_S not in text:
        lines = text.splitlines(keepends=True)
        out, done_s, done_e = [], False, False
        for line in lines:
            if not done_s and line.lstrip().startswith(SECTION):
                indent = line[: len(line) - len(line.lstrip())]
                out.append(f'{indent}{MARK_S}\n')
                done_s = True
            if not done_e and '</main>' in line:
                indent = line[: len(line) - len(line.lstrip())]
                out.append(f'{indent}{MARK_E}\n')
                done_e = True
            out.append(line)
        if not (done_s and done_e):
            return ['缺锚点(start_found=%s end_found=%s)' % (done_s, done_e)]
        text = ''.join(out)
        changed.append('markers')
    new = text.replace(OLD_LINK, NEW_LINK)
    if new != text:
        text = new
        changed.append('link')
    if changed:
        p.write_text(text, encoding='utf-8')
    return changed


def main():
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'preview'
    files = sorted(root.glob('component-*.html'))
    if not files:
        print(f'未找到组件模板: {root}')
        sys.exit(1)
    n_mark = n_link = n_skip = n_fail = 0
    for p in files:
        changed = fix_file(p)
        if not changed:
            n_skip += 1
            continue
        if any(c.startswith('缺锚点') for c in changed):
            n_fail += 1
            print(f'FAIL {p.name}: {changed}')
            continue
        if 'markers' in changed:
            n_mark += 1
        if 'link' in changed:
            n_link += 1
    print(f'total={len(files)} markers_added={n_mark} links_fixed={n_link} skipped={n_skip} failed={n_fail}')
    sys.exit(1 if n_fail else 0)


if __name__ == '__main__':
    main()
