# 主数据 Schema（qm_radar.csv）

单一事实源，UTF-8 with BOM（`utf-8-sig`），全字段双引号（`csv.QUOTE_ALL`），固定排序键 `(month, event_date, record_id)`。

## 列定义

| 列名 | 必填 | 说明 | 示例 |
|---|---|---|---|
| `record_id` | 是 | 主键，格式 `R` + 8 位数字，全局唯一 | `R20260901` |
| `month` | 是 | 归档月份 `YYYY-MM`，决定月度切片与静态归档页 | `2026-09` |
| `event_date` | 条件 | 确切发布日 `YYYY-MM-DD`；原文仅给出月份/年份时留空，不得编造具体日 | `2026-09-16` |
| `country` | 是 | 国家 / 组织，如 `美国`、`德国`、`日本`、`英国`、`欧盟`、`国际(ISO)`、`国际(美欧)` | `欧盟` |
| `region` | 是 | `国际组织` / `北美` / `欧洲` / `亚太` | `欧洲` |
| `category` | 是 | `标准与法规` / `监管机制` / `技术趋势` / `企业案例` | `标准与法规` |
| `dimension` | 是 | `QMS体系` / `CSA/CSV` / `AI质检` / `数据治理` / `数字孪生` / `合规自动化` / `监管沙盒` | `合规自动化` |
| `title` | 是 | 客观标题，不添加主观评价 | `ISO 9001:2026 第六版正式发布` |
| `summary` | 是 | 事实摘要，只写原文明确陈述的内容 | — |
| `impact` | 是 | 对制造业质量管理数智化的落地启示，可含审慎判断但须与事实分开表述 | — |
| `maturity` | 是 | `已生效` / `已发布` / `草案` / `试点` / `规模化应用` | `已生效` |
| `evidence_level` | 是 | `一手官方` / `一手企业` / `权威转载` | `一手官方` |
| `source_name` | 是 | 来源文档或发布机构名称 | `ISO 新闻稿` |
| `source_url` | 是 | 可直达原文的 http(s) URL，不含空白字符 | `https://www.iso.org/news/2026/09/ISO9001-2026` |
| `org` | 是 | 发布机构或案例主体 | `ISO / TC 176/SC 2` |
| `metric` | 条件 | 量化指标名称；与 `metric_value` 同时有或同时空 | `转版截止` |
| `metric_value` | 条件 | 原文明确给出的数值或日期，不推断 | `2029-09-30` |
| `tags` | 是 | 分号 `;` 分隔，最多 6 个 | `ISO9001;转版时间表;认证` |
| `review_status` | 是 | `已审校`（可发布）/ `待审校`（不发布） | `已审校` |

## 排序与派生约定

- `record_id` 建议以归档月份为前缀：`R` + `YYYYMM` + 两位序号，便于人工定位。
- 站点只消费 `review_status == 已审校` 的记录，派生 `site/data/index.json` 与 `site/archive/YYYY-MM.json`。
- 每个有已审校记录的月份，由 `build_site_pages.py` 生成一个无 JS 静态归档页 `site/monthly/YYYY-MM/index.html`。
- 修改本 schema 须同步更新 `scripts/common.py`、`scripts/validate_qm_radar.py`、`scripts/build_site_data.py` 与本文档。
