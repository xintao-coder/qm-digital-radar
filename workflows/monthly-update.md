# 月度情报更新流程（半自动）

**频次**：每月一次，建议在次月 5–10 日执行，归档月份记为上一自然月（若条目发布日在当月，可按归档需要记当月，但在 `event_date` 保留确切发布日）。

**分工**：AI 负责按固定信源清单检索、提取、结构化起草；人负责一手来源与口径审校并放行。GitHub Actions 负责校验与自动发布。

## 步骤 1：巡检信源

读取 [`references/source-registry.md`](../references/source-registry.md)，逐一检查各信源近一个月的更新。只关注与「发达国家质量管理数智化」实质相关的内容：

- 质量管理体系标准修订与转版（ISO、EN、DIN、JIS 等）
- AI / 软件在质量与生产系统中的监管指南（FDA、EMA、MHRA、PMDA、EU）
- AI 质检、合成数据、数字孪生、数据空间、CSA/CSV、监管沙盒的机制进展
- 发达国家制造企业的一手量化案例

## 步骤 2：逐条核验

对每条候选，先打开 `source_url` 原文，确认：

1. 标题、发布日期、发布机构与原文一致；
2. 只摘取原文明确陈述的事实，量化指标不推断、不外推；
3. 若原文为草案 / 试点 / 临时译文，按 [`references/caliber.md`](../references/caliber.md) 如实标注；
4. 确认未与 `qm_radar.csv` 中已有 `source_url` 或事件重复。

## 步骤 3：以「待审校」写入主 CSV

每条新记录 `review_status` 一律填 `待审校`，`record_id` 用 `R` + `YYYYMM` + 两位序号。写入后运行规范化与校验：

```bash
python3 scripts/validate_qm_radar.py --fix
```

校验通过说明结构、主键、枚举、URL 与指标成对规则全部合规；此时站点仍不会展示这些新条目。

## 步骤 4：人工审校放行

逐条复核拟发布记录的 `summary`、`impact`、`metric_value` 与口径边界，确认无误读后把 `review_status` 改为 `已审校`，再次运行：

```bash
python3 scripts/validate_qm_radar.py
```

## 步骤 5：提交并自动发布

```bash
git add qm_radar.csv
git commit -m "data(YYYY-MM): 月度情报更新 N 条"
git push origin main
```

推送后 `.github/workflows/deploy-pages.yml` 自动执行：校验 → 构建 `index.json` 与月度归档 → 生成本月静态页 → 部署 GitHub Pages。若校验失败，CI 会中止部署，线上保持上一版可用数据。

## 步骤 6：本地预览（可选）

```bash
cp -R site/. _site/
python3 scripts/build_site_data.py --output-dir _site --build-version local
python3 scripts/build_site_pages.py --output-dir _site --build-version local
sed -i 's/__BUILD_VERSION__/local/g' _site/index.html
python3 -m http.server 8000 --directory _site
```

浏览器打开 `http://127.0.0.1:8000/`。

## 月度质量门禁清单

- [ ] 所有新条目均有可直达一手原文 URL
- [ ] 量化指标与原文一致且 `metric` / `metric_value` 成对
- [ ] 草案、试点、临时译文已如实标注
- [ ] 无未经证实的"标准新增 AI 专条"类推断
- [ ] 重复事件已合并，空月份未灌水
- [ ] `validate_qm_radar.py` 通过后才放行 `已审校`
