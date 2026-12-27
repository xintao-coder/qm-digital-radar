# 发达国家质量管理数智化观察 | QM Digital Intelligence Radar

[![数据更新](https://img.shields.io/badge/更新频率-每月一次-blue)](README.md)
[![已审校条目](https://img.shields.io/badge/已审校条目-25-green)](qm_radar.csv)
[![信源覆盖](https://img.shields.io/badge/覆盖-7国或组织-orange)](qm_radar.csv)
[![GitHub Pages](https://img.shields.io/badge/部署-GitHub%20Pages-lightgrey)](.github/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

以单一 CSV 为事实源、月度更新的发达国家质量管理数智化情报库。跟踪美国、德国、日本、英国、欧盟及国际标准化组织的**标准换版、监管细则、技术路径与企业落地案例**；每条记录均附可直达的一手来源，仅发布已审校条目。

项目范式参考 [`hugohe3/70cityprice`](https://github.com/hugohe3/70cityprice)：单一事实源 + 校验门禁 + 零依赖静态站点 + GitHub Actions 自动部署。

## 在线浏览

推送到 GitHub 并启用 Pages 后访问：

```
https://xintao-coder.github.io/qm-digital-radar/
```

页面提供：

- 月度情报发布密度（按类别堆叠柱状图，可点击月份跳转静态归档）
- 本月焦点卡片（最新月份关键条目与原文量化指标）
- 国家 / 组织 × 数智化维度交叉矩阵（点击数值联动筛选）
- 情报类别分布、已审校条目清单与详情抽屉
- 国家、类别、维度、时间范围、关键词组合筛选，URL 参数可分享
- 每月静态归档页（如 `monthly/2026-09/`，无需 JS 即可阅读与引用）

## 为什么不是全自动抓取

`70cityprice` 能一行命令月度自动更新，前提是**单一官方结构化表格**：URL 有规律、字段固定、70 城恒定。

质量管理数智化趋势与案例属于**多源、非结构化、语义型情报**。本仓库因此采用「**AI 月度巡检起草 → 人工核验放行 → CI 自动校验部署**」的半自动机制：

1. AI 按 [`references/source-registry.md`](references/source-registry.md) 固定信源清单检索，候选条目先以 `待审校` 写入 CSV；
2. 人工核对原文、日期、数值与口径边界，改为 `已审校`；
3. 推送 `main` 后，Actions 先运行 `validate_qm_radar.py` 门禁，再构建并部署 Pages。

**未通过校验或未审校的信息不会流出到线上。** 详见 [`workflows/monthly-update.md`](workflows/monthly-update.md)。

## 首期数据快照（截至 2026-12）

| 维度 | 数值 |
|---|---|
| 已审校条目 | 25 条 |
| 时间跨度 | 2024-06 至 2026-12（19 个有记录月份） |
| 覆盖国家 / 组织 | 7 个（国际 ISO、国际美欧、美国、德国、欧盟、英国、日本） |
| 类别分布 | 标准与法规 13 · 企业案例 7 · 监管机制 3 · 技术趋势 2 |
| 数智化维度 | QMS体系 · 合规自动化 · AI质检 · 数据治理 · 监管沙盒 · CSA/CSV · 数字孪生 |
| 一手来源域名 | 15 个 |

**几条已核实的标志性事实**：ISO 9001:2026 第六版于 2026-09-16 正式发布（已获证组织转版截止 2029-09-30）；FDA QMSR 于 2026-02-02 生效并引用 ISO 13485:2016；EN 18286:2026 经实施决定 (EU) 2026/2274 成为首个带合规推定的 AI 质量管理体系协调标准。

> 口径提示：本次检索**未证实 ISO 9001:2026 正文设有 AI 专条**；德国"质量 4.0"不是官方国家标准。详见 [`references/caliber.md`](references/caliber.md)。

## 目录结构

```
qm-digital-radar/
├── qm_radar.csv                    # 唯一事实源（utf-8-sig + QUOTE_ALL）
├── README.md                       # 面向人类读者的项目说明
├── SKILL.md                        # AI 协作入口：数据心智模型与流程索引
├── AGENTS.md                       # 仓库级 AI 说明
├── LICENSE                         # MIT
├── references/
│   ├── schema.md                   # 列定义、主键、枚举、写回约定
│   ├── source-registry.md          # 月度固定信源清单
│   └── caliber.md                  # 证据等级、口径边界与误读防线
├── workflows/
│   ├── monthly-update.md           # 月度情报更新 SOP 与质量门禁
│   └── site-build.md               # 本地构建与调试
├── scripts/
│   ├── common.py                   # 共享常量与 CSV 读写约定
│   ├── validate_qm_radar.py        # 数据质量门禁（CI 必跑）
│   ├── build_site_data.py          # 生成 data/index.json 与月度归档 JSON
│   └── build_site_pages.py         # 生成月度静态归档页与 sitemap
├── site/
│   ├── index.html                  # 静态站点源文件
│   ├── styles.css                  # 金融数据终端视觉系统
│   └── app.js                      # 原生 JS 看板（无第三方依赖）
├── .github/workflows/
│   └── deploy-pages.yml            # 校验 → 构建 → GitHub Pages
└── projects/                       # 候选清单与核验笔记（Git 忽略）
```

## 快速使用

需要 Python 3.9+，仅依赖标准库：

```bash
# 1. 校验主数据
python3 scripts/validate_qm_radar.py

# 2. 本地构建并预览
mkdir -p _site
cp -R site/. _site/
python3 scripts/build_site_data.py --output-dir _site --build-version local
python3 scripts/build_site_pages.py --output-dir _site --build-version local
sed -i 's/__BUILD_VERSION__/local/g' _site/index.html
python3 -m http.server 8000 --directory _site
```

## 月度更新一行流程

```bash
# AI 检索并把候选写入 qm_radar.csv（待审校）→ 人工核验改为已审校
python3 scripts/validate_qm_radar.py --fix
git add qm_radar.csv && git commit -m "data(YYYY-MM): 月度情报更新" && git push origin main
```

详细步骤见 [`workflows/monthly-update.md`](workflows/monthly-update.md)。

## 数据来源与免责声明

- 数据来源于 ISO、ISO/TC 176/SC 2、FDA、EMA、NIST、EUR-Lex、欧盟委员会、CEN-CENELEC JTC 21、MHRA、METI、MIC、PMDA 以及 Siemens、Bosch、GE Aerospace 等机构与企业公开发布的一手资料；每条记录的 `source_url` 指向原文。
- 本仓库仅做公开信息的整理、结构化与检索服务，不构成合规、认证或法律意见。如需权威条款，请以原文与官方发布为准。
- 代码采用 MIT 许可；数据引用建议注明来源机构与本仓库地址。

## 上传到 GitHub（GitHub Desktop）

1. 在 GitHub 新建仓库 `qm-digital-radar`（建议公开，便于启用 Pages），不要勾选初始化 README；
2. GitHub Desktop → `File` → `Add Local Repository`，选择本文件夹；
3. 填写 Summary 后点击 `Commit to main` → `Publish repository`；
4. 仓库页面 → `Settings` → `Pages` → Build and deployment 选择 `GitHub Actions`；
5. 在 `Actions` 页确认 `Validate and deploy QM digital radar` 运行成功，随后把 README 中的 `<你的用户名>` 替换为实际用户名。
