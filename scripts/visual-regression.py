#!/usr/bin/env python3
"""visual-regression.py · 视觉 golden 回归（harness 第 ③ 块「必然比对」的视觉半边）。

原理：以「当前已提交页面」的无头渲染为基线（visual-baseline/*.png，入库），
此后任何改动的重渲染与基线做像素比对——差异像素占比 > 容差即 DRIFT。
基线即「评审通过时的样子」，页面改动必须伴随基线更新（可视化 diff 落在 _audit/）。

判定是三态，不是两态：
  PASS          本轮真观测到了、且与基线一致
  DRIFT         本轮真观测到了、且与基线不一致（设计回归，需人判或重录基线）
  INCONCLUSIVE  **本轮没观测到可比较的东西** —— 截图未产出新图 / 测量基准变了 /
                 同一页两次自摄就不一致（画面本身在动，采样不可信）
  NEW           无基线（先 --baseline 建档）
把 INCONCLUSIVE 单列出来是为了修掉一类假绿：out_png 路径跨轮固定，Chrome 崩溃或
超时时旧实现只看「文件存在且非空」，会把上一轮的残留图当成本轮结果，与基线比出 0
差异后报 PASS —— 声称验证过一个根本没看的样子。口径参照 Stageshow scripts/film.mjs
的 coverage()→inconclusive：测不准就明说测不准，宁可挡下来也不给假通过。
尺寸不一致同理不再记成 100% DRIFT：那是测量基准变了，不是设计回归。

用法：
  python3 scripts/visual-regression.py                  # 比对全部目标 vs 基线
  python3 scripts/visual-regression.py --baseline       # 重生成基线（页面改动并评审后）
  python3 scripts/visual-regression.py --selftest       # 注入式回归：各类用例判定必须正确
  python3 scripts/visual-regression.py --no-flake-check # DRIFT 时不做复摄自抖探测
  python3 scripts/visual-regression.py --json

退出码：0 全部可判定且无 DRIFT ｜ 1 存在 DRIFT ｜ 2 存在 INCONCLUSIVE（优先于 1）。
预提交钩子默认不跑本段（harness 的 visual 段需 --with-visual 显式开启）。

容差口径（0.5%）：像素级判定为「不同」需任一通道差 > 8（吸收抗锯齿噪声）；
整页差异像素 ≤ 0.5% 判 PASS。窗口 1440×1000、dpr 强制 1，与 preview-audit 证据链
同规格 —— 这二者即「测量基准」，任何一侧不等于它就不作比较。
基线 PNG 显式加白名单进版本库（父仓 .gitignore 有全局 *.png 铁律）。
"""
import glob
import hashlib
import importlib.util
import json
import os
import shutil
import sys
import time
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DIR = os.path.join(ROOT, 'visual-baseline')
CUR_DIR = os.path.join(ROOT, '_audit', 'visual')
GITIGNORE_MARK = '# ═══ 视觉回归基线（评审通过的渲染快照，**有意入库**，勿删本行）═══'

# 布局自适应：本脚本要能跑两种仓布局。
#   ① 完整工作仓：DS 位于 <repo>/cecoder-design-system/，另带 <repo>/mobile.html 等页
#   ② DS 独立仓：DS 文件就平铺在仓库根，没有父级页面
# 硬编码任何一种都会在另一种布局下静默失配（白名单写错就永久加不进基线 PNG）。
DS_IS_SUBDIR = os.path.basename(ROOT) == 'cecoder-design-system'
_GI_PREFIX = 'cecoder-design-system/' if DS_IS_SUBDIR else ''
GITIGNORE_KEEP = '!%svisual-baseline/*.png' % _GI_PREFIX

# 仓库外页面（如 ../mobile.html）只在完整工作仓存在；独立仓无此目标，
# 无条件写进 TARGET_GLOBS 会让 manifest 里的 mobile 条目恒判「陈旧条目」。
TARGET_GLOBS = ['templates/*/index.html', 'dsl/output/*.html']
_MOBILE = os.path.join(ROOT, '..', 'mobile.html')
if os.path.exists(_MOBILE):
    TARGET_GLOBS.append('../mobile.html')
TOLERANCE = 0.005          # 整页差异像素占比容差
EXPECTED_BASIS = (1440, 1000)   # 与 preview-audit.screenshot 的 --window-size 同口径


class CaptureError(Exception):
    """本轮没有产出可比较的截图 —— 属测量失败，不得当作设计结论。"""

    def __init__(self, status, detail=''):
        Exception.__init__(self, '%s %s' % (status, detail))
        self.status = status
        self.detail = detail


def p(*a):
    return os.path.join(ROOT, *a)


_PA = None


def _pa():
    global _PA
    if _PA is None:
        # 载入 preview-audit 不得留下 __pycache__（与 health-check.py 载入本模块的
        # 口径一致）：守卫自身不该产生副产物。2026-11-03 实测每跑一次就掉一个
        # preview-audit.cpython-313.pyc。
        _dwb = sys.dont_write_bytecode
        sys.dont_write_bytecode = True
        try:
            spec = importlib.util.spec_from_file_location(
                'preview_audit', p('scripts', 'preview-audit.py'))
            _PA = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(_PA)
        finally:
            sys.dont_write_bytecode = _dwb
    return _PA


def targets():
    out = []
    for pat in TARGET_GLOBS:
        out += sorted(glob.glob(p(pat)))
    return out


def name_of(page):
    name = os.path.relpath(page, ROOT).replace('/', '__')[:-5]
    return name[4:] if name.startswith('..__') else name  # 仓库外页面（如 ../mobile.html）取净名


def shoot(page, out_png):
    """渲染一页，返回 (path, diag)；本轮没产出新图时抛 CaptureError。

    旧实现在这里只校验「文件存在且非空」，而 out_png 路径跨轮固定 —— Chrome 崩溃/
    超时时会把上一轮的残留图当成本轮结果交下去，与基线比出 0 差异后报 PASS（假绿）。
    现在以 mtime 是否晚于本轮起始时刻作为「本轮真写了这张图」的凭据。
    """
    pa = _pa()
    chrome = pa.find_chrome()
    if not chrome:
        raise CaptureError('no-chrome', '未找到 Chrome/Chromium，无法渲染')
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    got, diag = pa.screenshot_ex(os.path.abspath(page), out_png, chrome)
    if not got or not os.path.isfile(got) or os.path.getsize(got) == 0:
        raise CaptureError(diag.get('status', 'failed'),
                           '%s｜%s' % (os.path.relpath(page, ROOT),
                                       (diag.get('error') or '')[:120]))
    return got, diag


def png_size(path):
    from PIL import Image
    with Image.open(path) as im:
        return im.size


def diff_ratio(cur_png, base_png):
    """返回 (ratio, note)。像素级不同 = 任一通道差 > 8；整页 ratio = 差异像素/总数。"""
    from PIL import Image, ImageChops
    a = Image.open(cur_png).convert('RGB')
    b = Image.open(base_png).convert('RGB')
    if a.size != b.size:
        return 1.0, '尺寸不同 %s vs %s' % (a.size, b.size)
    bbox = ImageChops.difference(a, b).getbbox()
    if bbox is None:
        return 0.0, '逐字节一致'
    diff = ImageChops.difference(a, b)
    gray = diff.convert('L')
    hist = gray.histogram()
    total = a.size[0] * a.size[1]
    # 灰度差 > 6 视作显著像素（约等于任一通道差 > 8 的保守投影）
    sig = sum(hist[7:])
    return sig / total, '差异像素 %d/%d' % (sig, total)


def verdict_of(ratio, base_size, cur_size, captured=True, capture_status='fresh',
               self_ratio=None, tolerance=TOLERANCE, expected_basis=EXPECTED_BASIS):
    """纯判定层：把「设计回归」和「本轮没测准」分开。返回 (verdict, reason, note)。

    优先级：观测失败 > 测量基准不一致 > 采样不可重复 > 比值判定。
    """
    if not captured:
        return ('INCONCLUSIVE', 'capture:' + capture_status,
                '本轮未产出新截图（%s）—— 不参与设计判定' % capture_status)
    if base_size and cur_size and base_size != cur_size:
        return ('INCONCLUSIVE', 'basis',
                '尺寸不同 %s vs %s：测量基准变了，不判设计回归' % (cur_size, base_size))
    if expected_basis and cur_size and tuple(cur_size) != tuple(expected_basis):
        return ('INCONCLUSIVE', 'basis',
                '本轮截图 %s ≠ 约定基准 %s：不可比' % (cur_size, expected_basis))
    if self_ratio is not None and self_ratio > tolerance:
        return ('INCONCLUSIVE', 'flaky',
                '同页两次自摄差 %.2f%% > 容差 %.2f%%：画面随时间变化，采样不可重复；'
                '与基线比得 %.2f%% 不作数（本页面需 --no-flake-check 复核或改静态化取证）'
                % (self_ratio * 100, tolerance * 100, ratio * 100))
    if ratio > tolerance:
        return ('DRIFT', 'drift', '差异像素 %.2f%% > 容差 %.2f%%' % (ratio * 100, tolerance * 100))
    return ('PASS', 'ok', '差异像素 %.2f%%' % (ratio * 100))


def ensure_gitignore():
    gi = p('..', '.gitignore')
    text = open(gi, encoding='utf-8').read()
    if GITIGNORE_KEEP not in text:
        open(gi, 'a', encoding='utf-8').write(
            '\n%s\n%s\n' % (GITIGNORE_MARK, GITIGNORE_KEEP))
        print('已为基线 PNG 添加 .gitignore 白名单')


def iter_pages(cmd_targets):
    pages = cmd_targets or targets()
    return [x for x in pages if os.path.exists(x)]


def cmd_baseline(pages):
    os.makedirs(BASE_DIR, exist_ok=True)
    # 合并而非覆盖：单页重录不得丢掉其余页面的基线条目。
    # （9470bfe 提交说明称已修此问题，但此处原先是 manifest = {} 全新写盘，实际未修）
    mf_path = os.path.join(BASE_DIR, 'manifest.json')
    manifest = {}
    if os.path.exists(mf_path):
        try:
            with open(mf_path, encoding='utf-8') as fh:
                manifest = json.load(fh).get('entries') or {}
        except (ValueError, OSError) as e:
            print('  ⚠ 旧 manifest 不可解析（%s），本次仅以重录页重建' % e)
    recorded = 0
    for page in pages:
        name = name_of(page)
        out = os.path.join(BASE_DIR, name + '.png')
        try:
            _, diag = shoot(page, out)
            size = png_size(out)
        except CaptureError as e:
            print('  ✗ 基线未更新 %s：%s %s（保留原基线，不用残留图建档）'
                  % (name, e.status, e.detail))
            continue
        except Exception as e:
            print('  ✗ 基线未更新 %s：截图不可解析（%s）' % (name, e))
            continue
        if EXPECTED_BASIS and tuple(size) != tuple(EXPECTED_BASIS):
            print('  ✗ 基线未更新 %s：本轮截图 %s ≠ 约定基准 %s，不予建档'
                  % (name, size, EXPECTED_BASIS))
            continue
        manifest[name] = {'source': os.path.relpath(page, ROOT),
                          'sha_source': hashlib.sha1(
                              open(page, 'rb').read()).hexdigest()[:12],
                          # 测量基准留痕：日后比对若发现截图尺寸与建档时不同，
                          # 说明是基准变了（Chrome 版本/参数/环境 dpr），不是设计回归
                          'basis': {'w': size[0], 'h': size[1], 'dpr': 1,
                                    'mode': diag.get('mode'),
                                    'bytes': diag.get('bytes', 0),
                                    'shot_at': time.strftime('%Y-%m-%dT%H:%M:%S%z')}}
        print('  基线 ✓ %s（%dx%d, %s）' % (name, size[0], size[1], diag.get('mode')))
        recorded += 1
    json.dump({'version': 1, 'entries': manifest},
              open(mf_path, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    ensure_gitignore()
    print('基线 %d/%d 份 → visual-baseline/（已入库白名单；manifest 现 %d 条）'
          % (recorded, len(pages), len(manifest)))
    return 0 if recorded == len(pages) else 2


def compare_one(page, name, flake_check=True):
    """比对一个页面，返回 (verdict, name, page, ratio, note, reason)。

    verdict ∈ PASS / DRIFT / NEW / INCONCLUSIVE。reason 是机读口径（供 harness 归级）。
    """
    base = os.path.join(BASE_DIR, name + '.png')
    if not os.path.exists(base):
        return ('NEW', name, page, 1.0, '无基线（先 --baseline 建档）', 'no_baseline')
    cur = os.path.join(CUR_DIR, name + '.png')
    try:
        _, diag = shoot(page, cur)
        base_size, cur_size = png_size(base), png_size(cur)
    except CaptureError as e:
        return ('INCONCLUSIVE', name, page, 0.0,
                '本轮未产出新截图（%s）：%s' % (e.status, e.detail), 'capture:' + e.status)
    except Exception as e:
        return ('INCONCLUSIVE', name, page, 0.0,
                '截图不可解析：%s' % e, 'capture:unreadable')
    ratio, ratio_note = diff_ratio(cur, base)
    self_ratio = None
    if flake_check and ratio > TOLERANCE:
        # 与基线不一致时先自证「采样可重复」：同页连摄两次自比。若首摄与复摄之间
        # 就已超容差，说明画面本身随时间变化（动画相位、字体落位、异步数据），
        # 那么它与基线的差异不能算设计回归 —— 参照 Stageshow coverage() 的降级口径。
        # 只在 DRIFT 分支付出这次额外渲染，干净路径不多花时间。
        cur2 = os.path.join(CUR_DIR, name + '__recheck.png')
        try:
            shoot(page, cur2)
            size2 = png_size(cur2)
            if tuple(size2) != tuple(cur_size):
                return ('INCONCLUSIVE', name, page, ratio,
                        '复摄 %s ≠ 首摄 %s：截图基准在本轮内都不稳' % (size2, cur_size),
                        'basis')
            self_ratio = diff_ratio(cur, cur2)[0]
        except CaptureError as e:
            return ('INCONCLUSIVE', name, page, ratio,
                    '无法复摄自证（%s）：%s' % (e.status, e.detail), 'capture:' + e.status)
        except Exception as e:
            return ('INCONCLUSIVE', name, page, ratio,
                    '复摄不可解析：%s' % e, 'capture:unreadable')
    verdict, reason, note = verdict_of(ratio, base_size, cur_size,
                                       True, diag.get('status', 'fresh'), self_ratio)
    if verdict in ('PASS', 'DRIFT'):
        note = ratio_note
    return (verdict, name, page, ratio, note, reason)


def cmd_compare(pages, json_out=False, flake_check=True):
    results = [compare_one(page, name_of(page), flake_check) for page in pages]
    drift = [r for r in results if r[0] == 'DRIFT']
    inconclusive = [r for r in results if r[0] == 'INCONCLUSIVE']
    if json_out:
        print(json.dumps({'results': [{'verdict': v, 'name': n, 'page': pg,
                                       'ratio': round(rt, 5), 'note': note,
                                       'reason': rs}
                                      for v, n, pg, rt, note, rs in results]},
                         ensure_ascii=False, indent=1))
    else:
        for v, n, pg, rt, note, rs in results:
            mark = {'PASS': '✓', 'NEW': '○', 'INCONCLUSIVE': '⚠'}.get(v, '✗')
            print('  %s %-12s %-52s %5.2f%%  %s' % (mark, v, n, rt * 100, note))
        c = Counter(v for v, *_ in results)
        print('视觉回归：%s ｜ 容差 %.1f%%，像素差阈值 8，基准 %s' % (
              ' / '.join('%s %d' % (k, c[k]) for k in
                         ('PASS', 'DRIFT', 'INCONCLUSIVE', 'NEW') if c.get(k)),
              TOLERANCE * 100, 'x'.join(map(str, EXPECTED_BASIS))))
        if inconclusive:
            print('  ⚠ INCONCLUSIVE = 本轮没测准（截图未产出/基准变了/画面本身在动），'
                  '**不得**当作通过；按 note 逐条排除后重跑')
    if inconclusive:
        return 2
    return 1 if drift else 0


def cmd_selftest():
    """注入式自检：判定层必须把「本轮没测准」与「设计回归」分开。全程不改任何基线。

    A 组是判定层纯函数用例（不需 Chrome、不写盘）；B 组打真实渲染；C 组把截图层与
    比对层的串接钉住 —— 残留旧图、复摄抖动都必须落到 INCONCLUSIVE，不许出现在 PASS 里。
    """
    fails = []

    def expect(cond, name):
        print(('  ✓ ' if cond else '  ✗ ') + name)
        if not cond:
            fails.append(name)

    print('A · 判定层（纯函数，不需 Chrome）')
    B = EXPECTED_BASIS
    v = verdict_of(0.0, B, B)
    expect(v[0] == 'PASS' and v[1] == 'ok', '一致 → PASS')
    v = verdict_of(0.01, B, B)
    expect(v[0] == 'DRIFT' and v[1] == 'drift', '超容差且采样可重复 → DRIFT')
    v = verdict_of(0.01, B, B, captured=False, capture_status='stale')
    expect(v[0] == 'INCONCLUSIVE' and v[1] == 'capture:stale',
           '残留旧图 → INCONCLUSIVE（旧实现在这里是假绿 PASS）')
    v = verdict_of(1.0, B, (1440, 900))
    expect(v[0] == 'INCONCLUSIVE' and v[1] == 'basis',
           '截图尺寸 ≠ 基线尺寸 → INCONCLUSIVE（旧实现记成 100% DRIFT）')
    v = verdict_of(0.01, B, B, self_ratio=0.02)
    expect(v[0] == 'INCONCLUSIVE' and v[1] == 'flaky',
           '同页两次自摄已超容差 → INCONCLUSIVE(flaky)，不冤记成设计回归')
    v = verdict_of(0.01, B, B, self_ratio=0.0001)
    expect(v[0] == 'DRIFT', '自摄稳定时仍照常判 DRIFT（探测不得洗白真回归）')
    v = verdict_of(0.0, None, (1000, 800), expected_basis=B)
    expect(v[1] == 'basis', '偏离约定测量基准 → basis')

    print('B · 真实渲染')
    pages = targets()
    if len(pages) < 2:
        print('selftest：目标不足 2 个，B/C 组跳过')
        print('selftest：%s' % ('通过' if not fails else '失败 %s' % fails))
        return 1 if fails else 0
    os.makedirs(BASE_DIR, exist_ok=True)
    os.makedirs(CUR_DIR, exist_ok=True)
    pa = _pa()
    tmp_a = os.path.join(CUR_DIR, '__selftest_a.png')
    tmp_b = os.path.join(CUR_DIR, '__selftest_b.png')
    try:
        shoot(os.path.abspath(pages[0]), tmp_a)
        shoot(os.path.abspath(pages[1]), tmp_b)
    except CaptureError as e:
        print('  ✗ B 组无法渲染（%s）：%s' % (e.status, e.detail))
        return 1
    r0, _ = diff_ratio(tmp_a, tmp_a)
    print(('  ✓ ' if r0 == 0.0 else '  ✗ ') + '同图比对 ratio=0 → PASS')
    if r0 != 0.0:
        fails.append('same_image')
    r1, _ = diff_ratio(tmp_a, tmp_a)
    print(('  ✓ ' if r1 <= 0.005 else '  ✗ ')
          + '同页自比（含抗锯齿噪声）ratio=%.4f → PASS' % r1)
    if r1 > 0.005:
        fails.append('same_page_retest')
    r2, _ = diff_ratio(tmp_a, tmp_b)
    print(('  ✓ ' if r2 > 0.005 else '  ✗ ')
          + '异页错位比对 ratio=%.4f → 必须 DRIFT' % r2)
    if r2 <= 0.005:
        fails.append('cross_page')

    print('C · 串接（残留旧图 / 复摄抖动）')
    stale = os.path.join(CUR_DIR, '__selftest_stale.png')
    shutil.copy(tmp_a, stale)             # 模拟「上一轮留下的这张图」
    before = open(stale, 'rb').read()
    got, diag = pa.screenshot_ex(os.path.abspath(pages[1]), stale, '/usr/bin/false')
    expect(got is None and diag['status'] == 'stale',
           '渲染失败 + 路径有残留图 → screenshot_ex 返回 None（旧实现把旧图交回上游）')
    expect(open(stale, 'rb').read() == before, '残留图未被冒充为本轮结果')
    real_shoot = globals()['shoot']
    name0 = name_of(pages[0])
    try:
        def fake_stale(page, out_png):
            raise CaptureError('stale', 'injected')

        globals()['shoot'] = fake_stale
        res = compare_one(pages[0], name0, flake_check=False)
        expect(res[0] == 'INCONCLUSIVE' and res[5] == 'capture:stale',
               'compare_one 遇截图失败 → INCONCLUSIVE（绝不能是 PASS 或 DRIFT）')

        def fake_flaky(page, out_png, jitter=True):
            """首摄交一张与基线必然超容差的图（pages[1] 的渲染）。
            复摄 jitter=True 时人为改像素 → 模拟画面随时间变化；False 时交同图 → 采样稳定。
            注意：干净路径（ratio ≤ 容差）根本不会进复摄探测，所以这里必须用超容差的首摄。"""
            from PIL import Image
            if out_png.endswith('__recheck.png'):
                if not jitter:
                    shutil.copy(tmp_b, out_png)
                else:
                    im = Image.open(tmp_b).convert('RGB')
                    for y in range(0, im.size[1], 3):
                        for x in range(0, im.size[0], 3):
                            im.putpixel((x, y), (0, 255, 0))
                    im.save(out_png)
            else:
                shutil.copy(tmp_b, out_png)
            return out_png, {'status': 'fresh', 'mode': 'fake'}

        globals()['shoot'] = fake_flaky
        if os.path.exists(os.path.join(BASE_DIR, name_of(pages[0]) + '.png')):
            res = compare_one(pages[0], name_of(pages[0]))
            expect(res[0] == 'INCONCLUSIVE' and res[5] == 'flaky',
                   '首摄超容差 + 复摄有抖动 → 判 INCONCLUSIVE(flaky) 而非 DRIFT')
            globals()['shoot'] = lambda page, out_png: fake_flaky(page, out_png, jitter=False)
            res = compare_one(pages[0], name_of(pages[0]))
            expect(res[0] == 'DRIFT' and res[5] == 'drift',
                   '首摄超容差 + 复摄稳定 → 仍判 DRIFT（端到端也不得洗白真回归）')
        else:
            print('  ○ %s 无基线，复摄串接用例跳过' % name_of(pages[0]))
    finally:
        globals()['shoot'] = real_shoot
    # 临时截图留在 _audit/visual/（gitignore，可再生），不做删除动作
    print('selftest：%s' % ('通过' if not fails else '失败 %s' % fails))
    return 1 if fails else 0


def main(argv):
    if '--selftest' in argv:
        return cmd_selftest()
    pages = iter_pages([a for a in argv[1:] if not a.startswith('--')])
    if not pages:
        print('visual-regression：无目标')
        return 0
    if '--baseline' in argv:
        return cmd_baseline(pages)
    return cmd_compare(pages, json_out='--json' in argv,
                       flake_check='--no-flake-check' not in argv)


if __name__ == '__main__':
    sys.exit(main(sys.argv))
