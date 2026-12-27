#!/usr/bin/env python3
"""为每个有记录的月份生成无需 JS 即可阅读的静态归档页与 sitemap。

用法：
    python3 scripts/build_site_pages.py --output-dir _site --origin https://<user>.github.io/<repo>
"""

from __future__ import annotations

import argparse
import html
from collections import defaultdict
from pathlib import Path

from common import DATA_FILE, PUBLISHED_REVIEW_STATUS, load_records


def esc(value: str) -> str:
    return html.escape(value or "", quote=True)


def render_month_page(month: str, items: list[dict[str, str]], build_version: str) -> str:
    cards = []
    for row in items:
        metric = ""
        if row["metric"] and row["metric_value"]:
            metric = (
                '<div class="archive-metric">'
                f'<span>{esc(row["metric"])}</span>'
                f'<strong>{esc(row["metric_value"])}</strong>'
                "</div>"
            )
        date_line = row["event_date"] or row["month"]
        cards.append(
            f"""      <article class="archive-card">
        <div class="archive-card-top">
          <span class="archive-tag">{esc(row['category'])}</span>
          <span class="archive-tag">{esc(row['dimension'])}</span>
          <span class="archive-date">{esc(date_line)}</span>
        </div>
        <h3>{esc(row['title'])}</h3>
        <p class="archive-summary">{esc(row['summary'])}</p>
        <p class="archive-impact"><strong>落地启示：</strong>{esc(row['impact'])}</p>
        {metric}
        <div class="archive-card-foot">
          <span>{esc(row['country'])} · {esc(row['org'])} · {esc(row['maturity'])}</span>
          <a href="{esc(row['source_url'])}" target="_blank" rel="noopener noreferrer">一手来源 ↗</a>
        </div>
      </article>"""
        )

    return f"""<!doctype html>
<html lang="zh-CN" data-build-version="{esc(build_version)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(month)} 月度情报归档 | 发达国家质量管理数智化观察</title>
  <meta name="description" content="{esc(month)} 发达国家质量管理领域数智化趋势与案例月度归档，共 {len(items)} 条已审校记录。">
  <link rel="stylesheet" href="../../styles.css">
</head>
<body>
  <div class="site-header">
    <div class="brand"><span class="brand-mark">QM</span><span>发达国家质量管理数智化观察</span></div>
    <a class="repository-link" href="../../">← 返回总览</a>
  </div>
  <main class="archive-main">
    <section class="hero archive-hero">
      <p class="eyebrow">MONTHLY ARCHIVE · {esc(month)}</p>
      <h1>{esc(month)} 月度情报归档</h1>
      <p class="hero-summary">本月收录 {len(items)} 条已审校记录，均附一手官方或一手企业来源。本页为纯静态快照，无需 JavaScript 即可阅读与分享。</p>
      <p class="archive-back"><a href="../../">返回交互式总览 →</a></p>
    </section>
    <section class="archive-list">
{chr(10).join(cards)}
    </section>
  </main>
  <footer>
    <span>数据口径：仅展示已审校记录 · 每月更新</span>
    <span>建成版本 {esc(build_version)}</span>
  </footer>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="生成月度静态归档页与 sitemap")
    parser.add_argument("--output-dir", default="_site")
    parser.add_argument("--origin", default="", help="站点根 URL，用于生成 sitemap.xml")
    parser.add_argument("--build-version", default="dev")
    args = parser.parse_args()

    _, rows = load_records(DATA_FILE)
    published = [r for r in rows if r["review_status"] == PUBLISHED_REVIEW_STATUS]
    by_month: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in published:
        by_month[row["month"]].append(row)

    out = Path(args.output_dir)
    urls = [f"{args.origin.rstrip('/')}/"] if args.origin else []
    for month, items in sorted(by_month.items()):
        page_dir = out / "monthly" / month
        page_dir.mkdir(parents=True, exist_ok=True)
        (page_dir / "index.html").write_text(
            render_month_page(month, items, args.build_version), encoding="utf-8"
        )
        if args.origin:
            urls.append(f"{args.origin.rstrip('/')}/monthly/{month}/")

    if args.origin and urls:
        body = "\n".join(f"  <url><loc>{esc(u)}</loc></url>" for u in urls)
        (out / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{body}\n</urlset>\n",
            encoding="utf-8",
        )

    print(f"[OK] 已生成 {len(by_month)} 个月度静态归档页")


if __name__ == "__main__":
    main()
