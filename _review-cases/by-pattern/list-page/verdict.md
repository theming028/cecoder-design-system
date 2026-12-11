# 判定 · 任务清单（列表页品类基准）

> 首批准入案例。用途：**校准「过程稿」模式下的列表页判定边界**。
> 产物：`dsl/output/task-list.html`（509 行，自包含）｜源：`dsl/examples/task-list.yq.yaml`
> 证据：`task-list-audit-report.md`（机器可判）＋ `task-list-1440x1000.png`（首屏）

## 判定头部

| 项 | 值 |
|---|---|
| 页面模式 | `list-page`（依据 `patterns.md §2`：PageHeader + FilterBar + Card(Table + Pagination)） |
| 评审模式 | **过程稿** ｜及格线 **7.5** |
| 结论 | **有条件放行**（加权 7.75 ≥ 7.5，0 红线，0 P0） |

---

## 一、三红线（先筛）

| 红线 | 命中 | 证据 |
|---|---|---|
| **R1** `generic_template_output` | **否**（人工判定） | 领域语义明确：左导航有「任务/我的任务/已完成/已取消/回收站/迁移管理」+ 状态图例四色；表格列含「一级工作项 / 二级任务 / 同步」；行操作为「新增任务 / 指标下钻 / 同步异常 / 删除」——**这些词表与操作路径是任务管理领域特有的，换成通用 SaaS 不成立**。 |
| **R2** `unclear_primary_task` | 否 | 首屏可见 PageHeader 主标题「任务清单」+ 主 CTA「新建一级工作项」（`cecoder-btn-primary`，实测在 1440×1000 内） |
| **R3** `broken_key_task_path` | 否 | 4 个弹窗/抽屉的 `data-open-target` 均指向存在的 `id`；每个遮罩都有 `data-close` 关闭路径（机器已验） |

---

## 二、六维度评分

| # | 维度 | 权重 | 得分 | 加权 | 证据（条文 + 实测） |
|---|---|---|---|---|---|
| 1 | 产品意图 | 15% | **8** | 1.20 | `patterns.md §2` 结构齐（筛选→列表→分页）；副标题说清了「一级工作项负责业务归口，二级任务是唯一执行单元」这条领域规则。扣分：`filter-bar` 的 actions 里「全部展开/全部折叠」与业务动作平级，主次略乱 |
| 2 | 业务可信 | 20% | **8** | 1.60 | 状态词表（开发中/已完成/待开发/已取消）与 `domain.md` 色彩领域映射一致；同步异常用 danger/warning 正确。扣分：**业务状态用 Tag 表达**，而 `domain.md` 明确「Badge 表达状态/计数/风险，Tag 表达分类/类型/环境」⇒ 语义越界（编译器缺 badge emitter，属能力缺口而非设计失误） |
| 3 | 信息架构 | 15% | **8** | 1.20 | 骨架合规：Header 48 / Sider 200 / Content padding 20（`patterns.md §1`）；区块间距 `--spacing-7`(16px) 在 16–24 区间。扣分：Card「概览」内 5 个 statistic 用 flex 平铺，未走 24 栏栅格（`CECoder-DESIGN.md §4.2`） |
| 4 | 交互就绪 | 20% | **6** | 1.20 | 弹层三要素：`data-close` + 遮罩点击关闭已具备（Esc/focus trap 未实现，属 JS 层缺口）。**扣分项：`patterns.md §7` 要求的空/错/载三态全缺**；`total=6,last=1` 仍渲染分页条；筛选为静态占位（`filter-item.options` 在原件中留空）；「全部展开/全部折叠」无行为 |
| 5 | 系统工艺 | 15% | **10** | 1.50 | 零硬编码 hex（实测 0 处）；class 全为 `cecoder-*`；零外部依赖（无 http/CDN/图标库）；组件 DOM 来自 `yq-build.py` emitter ⇒ **模板同源**（`preview-format.md §2`） |
| 6 | 视觉品牌 | 15% | **7** | 1.05 | 机器可判部分：全量用 `var(--color-*)` Token；无紫色渐变/通用模板感（`craft.md` 避免分布收敛）。⚠ **本维只能人判** —— 对比度实测与「视觉焦点是否明确」未经人工复核，暂记 7 |
| | **合计** | 100% | | **7.75** | |

**短板否决检查**：最低维 6.0 ⇒ **未触发**（规则为 <6.0 才封顶 8.0）✅

---

## 三、放行条件（有条件放行的「条件」）

按杠杆排序，可直接执行：

1. **补空态**：`table.data` 为空时渲染 `Empty`（图标 + 说明 + 新建入口）——`patterns.md §7`。当前 `empty` emitter 未实现，需先补 emitter（`docs/prd-to-dsl.md §5` 缺口表）。
2. **载入态**：`Skeleton` 行占位，避免布局跳动（`patterns.md §5`）。
3. **失败态**：`Result(status=error) + 重试` 或行内 `Alert`。
4. **单页不分页**：`last <= 1` 时不渲染分页条（当前 `last=1` 仍出）。
5. **业务状态改用 Badge**：需补 `badge` emitter，同时消除 D2 的语义越界。

---

## 四、本案例暴露的标准缺口（回写契约 / 文档）

| 缺口 | 回写位置 | 内容 |
|---|---|---|
| `filter-item` 的 `options`/`type` 静默丢弃 | `docs/prd-to-dsl.md §2.2` | 建议增加「写进 DSL 但 emitter 未实现 ⇒ 编译期告警」机制，避免「写了但没渲染」无声无息 |
| 分页 `last=1` 仍渲染 | `docs/prd-to-dsl.md §5` 缺口表 | 登记为 emitter 待改项 |
| 缺 `badge` emitter 导致状态用 Tag | `component-registry.json` / `dsl/schema.json` | 状态类字段应支持 `render: badge`；在补齐前，本案例的 D2 扣分**不归因于设计者** |

---

## 五、复核记录

- 2026-10-16 首次登记：机器证据 0 阻断 / 0 P0 / 0 P1 / 0 P2；人工判定 7.75（过程稿）。
- 下次复核触发条件：补齐 `empty/skeleton/result/badge` emitter 后重跑，预期 D4 由 6 → 8、D2 由 8 → 9，总分 → 8.3（可达「原型」模式阈值 8.0）。
