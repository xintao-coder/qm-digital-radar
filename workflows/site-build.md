# 站点构建与调试流程

站点是零第三方依赖的静态页面，`site/` 是源文件，`_site/` 是 Git 忽略的构建产物。

## 文件职责

| 文件 | 职责 |
|---|---|
| `site/index.html` | 页面骨架与筛选控件；`data-build-version` 占位符由构建脚本替换 |
| `site/styles.css` | 金融数据终端视觉系统；品牌纯绿仅作深色卡片非文字指示条 |
| `site/app.js` | 原生 JS 筛选、Canvas 堆叠柱状图、矩阵、清单与详情 |
| `scripts/build_site_data.py` | 从 `qm_radar.csv` 生成 `data/index.json` 与 `archive/YYYY-MM.json` |
| `scripts/build_site_pages.py` | 生成 `monthly/YYYY-MM/index.html` 无 JS 归档页与 `sitemap.xml` |
| `.github/workflows/deploy-pages.yml` | 校验门禁 + 构建 + GitHub Pages 部署 |

## 本地一键构建

```bash
python3 scripts/validate_qm_radar.py
mkdir -p _site
cp -R site/. _site/
python3 scripts/build_site_data.py --output-dir _site --build-version local
python3 scripts/build_site_pages.py --output-dir _site --build-version local --origin "https://<user>.github.io/<repo>"
sed -i 's/__BUILD_VERSION__/local/g' _site/index.html
touch _site/.nojekyll
python3 -m http.server 8000 --directory _site
```

> Windows PowerShell 中没有 `sed`，可用：
> `(Get-Content _site/index.html -Raw -Encoding UTF8).Replace('__BUILD_VERSION__','local') | Set-Content _site/index.html -Encoding UTF8 -NoNewline`

## 调试要点

- 页面显示「无法加载数据」：检查 `_site/data/index.json` 是否存在，以及是否以 HTTP 服务打开（`file://` 下 `fetch` 会被浏览器拦截）。
- 新条目未出现在页面：确认 `review_status` 已改为 `已审校`，并重新运行 `build_site_data.py`。
- 图表无柱体：检查 `month` 是否落在当前时间范围内，或把「时间范围」切到「全部」。
- URL 状态同步：筛选条件写入查询参数 `country` / `category` / `dimension` / `range` / `q`，便于分享特定视图。
