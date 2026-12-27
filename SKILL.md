---
name: qm-digital-radar
description: 发达国家质量管理领域数智化趋势与案例月度雷达数据集的维护与分析入口。当需要执行月度情报更新、核验来源、追加记录、校验数据、构建或调试 GitHub Pages 站点，或回答涉及本数据集口径的问题时使用。
---

# 发达国家质量管理数智化观察

本仓库是一个围绕**单一 CSV 事实源**的情报数据集包，参照 `hugohe3/70cityprice` 的数据包范式建设：不引入数据库与前端框架，月度增量更新后由 GitHub Actions 校验并部署静态站点。

## 加载顺序

1. 读本文件。
2. 从下表选中**恰好一条**流程，读对应流程文档。
3. 只在流程文档显式要求时才读对应的 `references/`。

| 意图 | 流程 |
|---|---|
| 执行月度情报检索与入库 | [`workflows/monthly-update.md`](workflows/monthly-update.md) |
| 本地构建 / 调试 Pages 数据 | [`workflows/site-build.md`](workflows/site-build.md) |

**纯数据问答**（例如"2026 年有哪些 AI QMS 标准发布"）不需要选流程，直接查询 [`qm_radar.csv`](qm_radar.csv)，但回答前**必须**读 [`references/caliber.md`](references/caliber.md)。

## 数据心智模型

唯一事实源：仓库根目录的 [`qm_radar.csv`](qm_radar.csv)。每一行是一条「已核实的质量管理数智化观察」，通过 `category` 区分标准与法规、监管机制、技术趋势、企业案例。所有网页视图、月度静态归档与分享链接均由这份 CSV 派生。

五条必须先内化的约束：

1. **只发布已审校记录**。`review_status` ∈ {`已审校`, `待审校`}，站点与 `build_site_data.py` 只读取 `已审校`。月度检索的新条目一律先写 `待审校`，经人工核验一手来源与原文口径后才放行。这是本仓库的质量门禁，不可绕过。
2. **一手来源优先**。`evidence_level` ∈ {`一手官方`, `一手企业`, `权威转载`}；`source_url` 必须可直达原文。无法找到一手或权威链接的传言不得入库。
3. **数值只抄不推**。`metric` 与 `metric_value` 必须成对出现，值须为原文明确给出的数字或结论；禁止从案例推断良率、ROI 或标准条款。
4. **不制造月度连续性假象**。情报型数据不保证每月都有重大事件；校验脚本对空月份只提示不阻断，禁止为填满时间轴而灌水。
5. **写回格式不可改**：`utf-8-sig` + `csv.QUOTE_ALL` + `(month, event_date, record_id)` 排序，由 `scripts/common.py` 统一执行；改动会造成无意义 diff 或 Excel BOM 错乱。

## 全局执行纪律

- 命令统一使用 `python3` / `pip3`；本仓库仅需 Python 3.9+ 标准库，无需第三方依赖。
- **改完 CSV 必跑校验**：`python3 scripts/validate_qm_radar.py`，CI 部署前也会跑，不通过不上线。
- `scripts/` 是扁平脚本目录，不是 Python 包；共用逻辑放 `common.py`，各脚本直接 `from common import ...`。
- 不要为本仓库引入通用工程脚手架（`tests/`、打包配置、分支流程、前端框架）。它是数据集包，不是应用。
- 面向人类读者的完整说明在 [`README.md`](README.md)，不要把 README 内容复制到本包。

## 参考资料索引

按需加载，不要预读：

| 文档 | 何时读 |
|---|---|
| [`references/schema.md`](references/schema.md) | 需要理解列含义、主键、枚举、写回约定时 |
| [`references/source-registry.md`](references/source-registry.md) | 执行月度信源巡检或新增信源时 |
| [`references/caliber.md`](references/caliber.md) | **任何**数据解读、结论陈述或回答前（强制） |
