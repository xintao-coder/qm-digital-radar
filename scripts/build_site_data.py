#!/usr/bin/env python3
"""从单一主 CSV 构建站点所需的紧凑 JSON 数据与月度静态归档。

用法：
    python3 scripts/build_site_data.py --output-dir _site
"""

from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

from common import DATA_FILE, PUBLISHED_REVIEW_STATUS, load_records, split_tags

SCHEMA_VERSION = 2


def build_index(rows: list[dict[str, str]], build_version: str) -> dict:
    published = [r for r in rows if r["review_status"] == PUBLISHED_REVIEW_STATUS]
    pending = len(rows) - len(published)
    if not published:
        raise SystemExit("[FAIL] 没有已审校记录，拒绝构建站点数据。")

    by_month: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in published:
        by_month[row["month"]].append(row)
    months = sorted(by_month)
    latest_month = months[-1]

    records = []
    for row in published:
        item = dict(row)
        item["tag_list"] = split_tags(row["tags"])
        records.append(item)

    return {
        "schemaVersion": SCHEMA_VERSION,
        "buildVersion": build_version,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "latestMonth": latest_month,
        "months": months,
        "countries": sorted({r["country"] for r in published}),
        "categories": sorted({r["category"] for r in published}),
        "dimensions": sorted({r["dimension"] for r in published}),
        "regions": sorted({r["region"] for r in published}),
        "pendingCount": pending,
        "stats": {
            "total": len(published),
            "countries": len({r["country"] for r in published}),
            "sources": len({r["source_url"] for r in published}),
            "byCategory": dict(Counter(r["category"] for r in published)),
            "byCountry": dict(Counter(r["country"] for r in published)),
            "byDimension": dict(Counter(r["dimension"] for r in published)),
            "byMonth": {m: len(by_month[m]) for m in months},
        },
        "records": records,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="构建站点 JSON 数据与月度归档")
    parser.add_argument("--output-dir", default="_site", help="站点产物目录")
    parser.add_argument("--build-version", default="dev", help="构建版本号（用于缓存刷新）")
    args = parser.parse_args()

    _, rows = load_records(DATA_FILE)
    index = build_index(rows, args.build_version)

    out = Path(args.output_dir)
    data_dir = out / "data"
    archive_dir = out / "archive"
    data_dir.mkdir(parents=True, exist_ok=True)
    archive_dir.mkdir(parents=True, exist_ok=True)

    (data_dir / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    by_month: dict[str, list[dict]] = defaultdict(list)
    for record in index["records"]:
        by_month[record["month"]].append(record)

    for month, items in by_month.items():
        payload = {
            "schemaVersion": SCHEMA_VERSION,
            "month": month,
            "count": len(items),
            "records": items,
        }
        (archive_dir / f"{month}.json").write_text(
            json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )

    print(
        f"[OK] 已写入 {data_dir / 'index.json'}（{index['stats']['total']} 条，"
        f"{len(index['months'])} 个月，{len(by_month)} 份月度归档）"
    )


if __name__ == "__main__":
    main()
