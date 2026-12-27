# AI 消费层指南（AI Consumption Guide）

新任务先读 [Studio 工作流](../studio/WORKFLOW.md)，按 router.json 的 studioRules 分流。以下为旧版检索能力，仅供参考。

> 定位：本文件回答一个问题——**AI 拿到 PRD/原型/设计稿后，如何确定性地把“看到的元素”映射到“该引用的资产”**。
> 人类消费层（SKILL.md/tokens.md/patterns.md 的叙述）解决“读得懂”，本层解决“查得到、引用得准、烂不掉”。
> 适用对象：所有以本仓库为规范源生成 UI 的 agent / 脚本；人读同样有效。

---

## 1. 三层结构

| 层 | 资产 | 回答的问题 | 维护入口 |
|----|------|-----------|---------|
| 值层 | `colors_and_type.css` | Token 等于多少 | 直接改（唯一真源） |
| 语义层 | `token-semantics.json`（342 条） | Token 是什么/何时用/边界/被谁消费/中文别名 | `scripts/gen-token-semantics.py` 的 `ENTRIES` |
| 发现层 | `element-index.json` + 契约内 `recognition`（71 组件 + 5 页面级节点 + 9 模式） | PRD 上的元素该用哪个组件、哪个变体 | `scripts/gen-recognition.py` 的 `RECOGNITION` |

查询入口统一是 `scripts/asset-lookup.py`；投影 `design-tokens.json` / `design-tokens-projection.md` 由
`scripts/gen-design-projection.py` 从「值 + 语义」两源再生，是生成物不是规则来源。

## 2. 标准动作：发现 → 引用 → 核验（三步，缺一不可）

### ① 发现（先查再写，SKILL.md 硬规则 7）
```bash
python3 scripts/asset-lookup.py "状态标签"        # 元素措辞 → 组件候选（含变体/模板/Token/消歧）
python3 scripts/asset-lookup.py --token "hover底色" # 语义措辞 → Token（含 when/never/消费方）
python3 scripts/asset-lookup.py --hex "#3770F7"     # 设计稿取色 → 语义 Token（按角色排序，别选色板阶）
python3 scripts/asset-lookup.py --page 列表页       # 页面类型 → 模式骨架 + 涉及资产
python3 scripts/asset-lookup.py --contract tag      # 直读契约要点
python3 scripts/asset-lookup.py --doc tag           # 单组件完整使用说明卡（识别/变体/状态/Token 边界/模板）（usage/doNotInvent）
```
命中判据来自 `element-index.json` 的 `recognition`：`keywords`（PRD 措辞）→ `visual`（肉眼特征）→ `disambiguate`（易混怎么办）。
返回即引用清单：`contract`（怎么配）+ `template`（@copyable 模板）+ `tokensConsumed`（该用的变量）。

### ② 引用
- 组件：按返回的 `template` 复制 `@copyable` 标记区（含区尾 `<script>`）；无 emitter 的按契约 anatomy 手拼。
- Token：只写 `var(--*)`；`when/never` 是边界，同值多 token 时按语义角色选（`--hex` 输出已排序）。
- 未命中 = **禁止自造**（SKILL.md 硬规则 1/3），走 §4 补录流程。

### ③ 核验
```bash
python3 scripts/rule-lint.py <page.html>            # 违规自带「↳ 指路」下一步命令
python3 scripts/preview-audit.py <page.html> --out _audit
python3 scripts/harness.py                          # parity→contracts→xref→lint→(audit)→health(含 K/L)
```

## 3. 护栏怎么咬人（防腐烂）

| 门禁 | 检查 | 失败含义 |
|------|------|---------|
| `health-check.py` K 项 | CSS 声明 == `token-semantics.json` == 投影 usage/group/when；consumers 与契约反向一致 | 加了 token 没写语义 / 台账与投影脱节 |
| `health-check.py` L 项 | registry 每个 slug 在索引有非空 `recognition` 且与契约逐字节一致；pageNodes/dslEmitter/模板路径对齐 emitters | 组件没写识别特征 / 手改了契约该字段 |
| `gen-token-semantics.py --check` / `gen-recognition.py --check` | 产物与生成源一致 | 手改了生成物（token-semantics.json / element-index.json / 契约 recognition） |

CI（`.gitlab-ci.yml`）跑 harness，K/L 属 health 段，缺口即 MR 红灯。

**为什么不写 71 份手写组件文档（2026-11-08 去冗实测）**：契约里 295 个变体 0 缺 `whenToUse`，
`usage`/`doNotInvent`/`recognition`/`tokensConsumed` 齐备，`CECoder-DESIGN.md §8.7` 已索引组件 class——
再开一份手写正源必然漂移（同类问题此前已用退役 `assetsConsumed` 的方式处理过）。
因此组件说明只做**派生呈现层**：按需渲染 `asset-lookup.py --doc <slug>`（推荐，零存储副本），
或全量 `docs/component-usage.md`（生成物，`do_not_edit`，O 项守卫新鲜度）。盲测证明 AI 的断点在**发现**，不在散文。

## 4. 缺口补录流程（查不到时的唯一正道）

1. **新组件/新措辞**：在 `scripts/gen-recognition.py` 的 `RECOGNITION` 加词条（keywords 收 PRD 常见写法、visual 收肉眼特征、disambiguate 写 A vs B）→ `python3 scripts/gen-recognition.py --write` → 实现。
2. **新 Token**：改 `colors_and_type.css` 值 + 在 `scripts/gen-token-semantics.py` 的 `ENTRIES` 补语义 → `python3 scripts/gen-token-semantics.py && python3 scripts/gen-design-projection.py` → 实现。
3. **查不到但资产其实存在**：是别名没覆盖 PRD 措辞 → 只补 `aliases`/`keywords`，不新增资产。
4. 补录属于规范变更，随 PR 一并提交；守卫会验证三方一致。

## 5. 已知边界（如实交代）

- `asset-lookup.py` 是**词法**匹配（keywords/aliases 子串计分），不是语义向量：换一套没见过的措辞可能未命中——未命中的正确动作是补录词条，不是绕过查询臆造。
- `consumers` 只反映契约 `tokensConsumed` 的登记质量；契约漏登记会导致“该 token 无人消费”假象（K 项能发现漂移，不能发现漏登）。
- 5 个页面级 DSL 节点（filter-bar/filter-item/sidenav-menu/top-nav/page-header）无官方组件契约，`definedIn` 指向 patterns.md/dsl schema；改它们要同步 `gen-recognition.py`。
- 识别词条为 AI 起草、待人工抽检（见仓库交付记录）；抽查发现语义不准时改生成源，不改产物。
