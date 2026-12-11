#!/usr/bin/env python3
"""compare-to-mockup.py · 把「AI 还原的页面」与「PM 原型」做像素级比对。

## 这是整条链路里最后缺的一环

已有 `visual-regression.py`，但它比的是「本次渲染 vs 上次渲染」——只能证明
**没变**，不能证明**对了**。终极目标「按设计系统精确还原 PM 原型」需要的恰恰是后者：
拿 PM 给的截图当基准，量出 AI 产出偏了多少像素。

两者是不同的问题，不能复用同一个脚本：
- visual-regression：横向比时间（回归检测），基线是自己的历史
- compare-to-mockup：横向比来源（还原度），基线是别人给的图

## 判定口径

- 尺寸不同 → 先报 `size_mismatch`（这是最常见也最致命的问题：视口/DPR 没对齐，
  后续所有比值都不可信，直接给 1.0 而不假装算出差异）
  - 唯一例外：**宽一致、原型更高**（PM 给的是整页长图）→ 裁掉原型超出部分只比首屏。
    裁剪 ≠ 缩放，布局错位照样暴露；但必须显式返回 `crop_note` + `coverage`，
    告诉人「结论只覆盖原型前 N 行」。`--strict-size` 可关闭此兜底
- 同尺寸 → 逐通道差 > 8 记显著像素，输出：
    - `ratio`      显著像素 / 总像素
    - `bbox`       差异区域包围盒（告诉人「差在右上角」而不是「差 3%」）
    - `worst_tiles` 按 40×40 切块，列出差异最集中的位置（定位到具体模块）
- 三态：`pass` / `drift` / `inconclusive`（无法比对时明确说无法比对）

## 用法

  python3 scripts/compare-to-mockup.py <mockup.png> <actual.png>
  python3 scripts/compare-to-mockup.py <mockup.png> <actual.png> --json
  python3 scripts/compare-to-mockup.py <mockup.png> <actual.png> --out _audit/diff.png
  python3 scripts/compare-to-mockup.py <mockup.png> <actual.png> --tolerance 0.01

## 铁律

- **不做任何自动修正**：只出证据（差异图 + 坐标），改不改由人裁。
- 尺寸不同**不擅自缩放**：缩放会把「布局错了」变成「看起来差不多」，
  是像素比对里最坏的假通过。
- 无 Pillow 时明确失败（退出码 2），不降级成「跳过」当作通过。
"""
import argparse
import json
import os
import sys

try:
    from PIL import Image, ImageChops
except ImportError:
    print('缺少 Pillow。用 /Users/shaoyuming/.workbuddy/binaries/python/envs/default/bin/python 运行，'
          '或 pip install pillow', file=sys.stderr)
    sys.exit(2)

TILE = 40          # 差异热点定位的切块边长
SIG_THRESHOLD = 8  # 灰度差超过它才算「显著像素」，吸收抗锯齿噪声


def analyze(mock_path, act_path, tolerance, strict_size=False, mock_dpr=1):
    a = Image.open(mock_path).convert('RGB')
    b = Image.open(act_path).convert('RGB')

    # 唯一允许的「重采样」：PM 从 2x/3x 屏导出时，按声明的 DPR 归一到 CSS 像素。
    # 这是「同一张图的采样密度归一」，不是「把两张不同的图缩放到一样大」——
    # 后者才是伪装布局错误。必须由 --mock-dpr 显式声明，绝不自动猜。
    dpr_note = None
    if mock_dpr and int(mock_dpr) > 1:
        w, h = a.size
        nw, nh = int(round(w / float(mock_dpr))), int(round(h / float(mock_dpr)))
        a = a.resize((nw, nh), Image.LANCZOS)
        dpr_note = ('原型按 DPR %d 归一：%dx%d → %dx%d（Lanczos）'
                    % (int(mock_dpr), w, h, nw, nh))

    mock_orig_size = list(a.size)
    act_orig_size = list(b.size)

    crop_note = None
    coverage = None

    if a.size != b.size:
        # 原型常是整页长图（1440×2400），产物截图是首屏（1440×1000）。
        # 宽一致而高不同时，裁掉原型超出部分只比首屏 —— 这是裁剪，不是缩放，
        # 不会把布局错误伪装成「差不多」。但必须显式报告只比了前 N 行。
        if not strict_size and a.size[0] == b.size[0] and a.size[1] > b.size[1]:
            compared_rows = b.size[1]
            crop_note = ('原型是整页长图 %s，产物只到首屏 %s；'
                         '已按顶部对齐只比前 %d 行（占原型 %.1f%%），未缩放'
                         % (a.size, b.size, compared_rows,
                            compared_rows * 100.0 / a.size[1]))
            coverage = {
                'compared_rows': compared_rows,
                'mockup_rows': a.size[1],
                'ratio': round(compared_rows / float(a.size[1]), 4),
            }
            a = a.crop((0, 0, b.size[0], b.size[1]))
        else:
            hint = ''
            # 常见误配：PM 从 2x/3x 屏导出。宽高同比例时点明，但不替人缩放
            if a.size[0] != b.size[0] and b.size[0]:
                k = a.size[0] / float(b.size[0])
                if k in (2.0, 3.0) and abs(a.size[1] / float(b.size[1]) - k) < 0.02:
                    hint = ('（原型宽高均为产物的 %d 倍，疑似 DPR %d 导出：'
                            '请让 PM 提供 DPR 1 的图，或用 --mock-dpr %d 明确声明后再比）'
                            % (int(k), int(k), int(k)))
            return {
                'verdict': 'inconclusive',
                'reason': 'size_mismatch',
                'note': '尺寸不同：原型 %s vs 产物 %s。'
                        '不缩放比对——缩放会把布局错误伪装成「差不多」。'
                        '先把视口与 DPR 对齐再比%s' % (a.size, b.size, hint),
                'mock_size': mock_orig_size,
                'actual_size': act_orig_size,
                'ratio': None,
            }

    diff = ImageChops.difference(a, b)
    gray = diff.convert('L')
    hist = gray.histogram()
    total = a.size[0] * a.size[1]
    sig = sum(hist[SIG_THRESHOLD + 1:])
    ratio = sig / total
    bbox = diff.getbbox()

    # 差异热区：按 TILE 切块统计显著像素数
    worst = []
    if bbox:
        W, H = a.size
        gpx = gray.load()
        for ty in range(0, H, TILE):
            for tx in range(0, W, TILE):
                n = 0
                for y in range(ty, min(ty + TILE, H), 2):      # 2px 步进即可定位
                    for x in range(tx, min(tx + TILE, W), 2):
                        if gpx[x, y] > SIG_THRESHOLD:
                            n += 1
                if n:
                    worst.append((n, tx, ty))
        worst.sort(reverse=True)

    verdict = 'pass' if ratio <= tolerance else 'drift'
    out = {
        'verdict': verdict,
        'reason': 'ok' if bbox else 'pixel_identical',
        'ratio': round(ratio, 6),
        'significant_px': sig,
        'total_px': total,
        'bbox': list(bbox) if bbox else None,
        'worst_tiles': [{'x': x, 'y': y, 'sig_px': n} for n, x, y in worst[:8]],
        'mock_size': mock_orig_size,
        'actual_size': act_orig_size,
        'tolerance': tolerance,
    }
    if crop_note:
        out['crop_note'] = crop_note
        out['coverage'] = coverage
    if dpr_note:
        out['dpr_note'] = dpr_note
    return out


def write_diff_image(mock_path, act_path, out_path, strict_size=False):
    a = Image.open(mock_path).convert('RGB')
    b = Image.open(act_path).convert('RGB')
    if a.size != b.size:
        # 与 analyze 同口径：宽一致且原型更高时裁顶部，否则不画（避免误导）
        if not strict_size and a.size[0] == b.size[0] and a.size[1] > b.size[1]:
            a = a.crop((0, 0, b.size[0], b.size[1]))
        else:
            return False
    diff = ImageChops.difference(a, b).convert('L')
    # 差异放大成红色叠加，便于人眼定位
    from PIL import Image as _I
    red = _I.new('RGB', a.size, (255, 0, 0))
    mask = diff.point(lambda v: 255 if v > SIG_THRESHOLD else 0)
    out = a.copy()
    out.paste(red, (0, 0), mask)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)) or '.', exist_ok=True)
    out.save(out_path)
    return True


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('mockup')
    ap.add_argument('actual')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--out', default=None, help='写差异可视化图（仅尺寸一致时）')
    ap.add_argument('--tolerance', type=float, default=0.005)
    ap.add_argument('--strict-size', action='store_true',
                    help='尺寸必须完全一致；禁用「原型长图裁到首屏」的兜底')
    ap.add_argument('--mock-dpr', type=int, default=1,
                    help='原型导出倍率（2x/3x 屏截图）；仅归一采样密度，不用于对齐不同布局')
    args = ap.parse_args(argv)

    for f in (args.mockup, args.actual):
        if not os.path.exists(f):
            print('文件不存在：%s' % f, file=sys.stderr)
            return 2

    r = analyze(args.mockup, args.actual, args.tolerance, args.strict_size, args.mock_dpr)

    if args.out:
        r['diff_image'] = args.out if write_diff_image(
            args.mockup, args.actual, args.out, args.strict_size) else None
        if r['diff_image'] is None:
            r['diff_image_note'] = '尺寸不匹配，不生成叠加图（避免误导）'

    if args.json:
        print(json.dumps(r, ensure_ascii=False, indent=2))
    else:
        print('== compare-to-mockup ==')
        print('判定：%s' % r['verdict'])
        if r['mock_size'] != r['actual_size']:
            print('原型 %sx%s ｜ 产物 %sx%s'
                  % (r['mock_size'][0], r['mock_size'][1],
                     r['actual_size'][0], r['actual_size'][1]))
        if r.get('crop_note'):
            print('⚠ ' + r['crop_note'])
            print('  → 结论只覆盖原型前 %.1f%%，下方未比部分需滚动截图后二次比对'
                  % (r['coverage']['ratio'] * 100))
        if r.get('dpr_note'):
            print('ℹ ' + r['dpr_note'])
        print(r.get('note') or
              '显著像素 %d / %d = %.3f%%（容差 %.2f%%）'
              % (r['significant_px'], r['total_px'],
                 r['ratio'] * 100, args.tolerance * 100))
        if r.get('bbox'):
            print('差异区域：x %d–%d, y %d–%d'
                  % (r['bbox'][0], r['bbox'][2], r['bbox'][1], r['bbox'][3]))
            print('\n差异最集中的位置（%dx%d 切块，供定位到具体模块）：' % (TILE, TILE))
            for t in r['worst_tiles'][:6]:
                print('  (%4d, %4d) 显著像素 %d' % (t['x'], t['y'], t['sig_px']))
        if r.get('diff_image'):
            print('\n差异叠加图：%s（红=与原型的差）' % r['diff_image'])

    return 0 if r['verdict'] == 'pass' else (1 if r['verdict'] == 'drift' else 2)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))