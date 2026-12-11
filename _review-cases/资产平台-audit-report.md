# 产物审计报告 · 资产平台.html

- 文件：`_r232/资产平台.html`（115454 字符 / 2513 行）
- 结论（机器可判部分）：**通过**（0 阻断 + 0 P0 即通过）
- 截图：按要求跳过
- ⚠ 本报告**不含**放行终判；R1（通用模板感）与视觉品牌维度**只能人判**（EVALUATOR.md §5、§8）

## 阻断（0）
- 无

## P0（0）
- 无

## P1（51）
- **P1** `hardcoded_hex` 硬编码色值 #3770F7（应走 var(--color-*)）　证据：第 11 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #3770F7 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 239 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000000（应走 var(--color-*)）　证据：第 240 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 241 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 242 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 243 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 244 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 245 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 246 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #ffffff（应走 var(--color-*)）　证据：第 278 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #ffffff 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #232324（应走 var(--color-*)）　证据：第 279 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #232324 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #E57470（应走 var(--color-*)）　证据：第 322 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #E57470 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #E88B4D（应走 var(--color-*)）　证据：第 323 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #E88B4D 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #DCAB35（应走 var(--color-*)）　证据：第 324 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #DCAB35 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #A2C143（应走 var(--color-*)）　证据：第 325 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #A2C143 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #67B85D（应走 var(--color-*)）　证据：第 326 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #67B85D 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #47C2C4（应走 var(--color-*)）　证据：第 327 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #47C2C4 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #4C93D4（应走 var(--color-*)）　证据：第 328 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #4C93D4 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #D6D6D6（应走 var(--color-*)）　证据：第 331 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #D6D6D6 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #17171A（应走 var(--color-*)）　证据：第 554 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #17171A 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #232324（应走 var(--color-*)）　证据：第 555 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #232324 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #2E2E30（应走 var(--color-*)）　证据：第 556 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #2E2E30 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #484849（应走 var(--color-*)）　证据：第 557 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #484849 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #5F5F60（应走 var(--color-*)）　证据：第 558 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #5F5F60 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #f6f6f6（应走 var(--color-*)）　证据：第 559 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #f6f6f6 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #232324（应走 var(--color-*)）　证据：第 576 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #232324 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 645 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 645 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 646 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 646 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 649 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 649 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 650 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 650 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 654 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 654 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 655 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 655 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 662 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 662 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 663 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #000（应走 var(--color-*)）　证据：第 663 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #6B97FF（应走 var(--color-*)）　证据：第 906 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #6B97FF 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #0000001a（应走 var(--color-*)）　证据：第 1070 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #000000 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #737a87（应走 var(--color-*)）　证据：第 1179 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #737a87 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #D6D6D6（应走 var(--color-*)）　证据：第 1539 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #D6D6D6 反查其语义 Token
- **P1** `hardcoded_hex` 硬编码色值 #FFFFFF（应走 var(--color-*)）　证据：第 2464 行
  ↳ 指路: 颜色必须走语义 Token：python3 scripts/asset-lookup.py --token "<用途措辞，如 主按钮/分割线/禁用文字>"；若该色取自设计稿：python3 scripts/asset-lookup.py --hex #FFFFFF 反查其语义 Token
- **P1** `non_cecoder_class` class 'is-space' 不在 cecoder-* 命名空间　证据：第 2427 行
  ↳ 指路: 类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约
- **P1** `non_cecoder_class` class 'has-action' 不在 cecoder-* 命名空间　证据：第 2438 行
  ↳ 指路: 类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约
- **P1** `non_cecoder_class` class 'has-gap' 不在 cecoder-* 命名空间　证据：第 2442 行
  ↳ 指路: 类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约
- **P1** `non_cecoder_class` class 'is-line' 不在 cecoder-* 命名空间　证据：第 2444 行
  ↳ 指路: 类名须属 cecoder-* 体系：python3 scripts/asset-lookup.py --contract <slug> 查契约

## P2（0）
- 无

