#!/usr/bin/env python3
"""主数据质量门禁。CI 部署前与每次月度更新后必须运行，不通过不得构建/发布。

用法：
    python3 scripts/validate_qm_radar.py          # 只校验
    python3 scripts/validate_qm_radar.py --fix    # 规范化写回后校验
"""

from __future__ import annotations

import argparse
import datetime as dt
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

from common import (
    COLUMNS,
    DATA_FILE,
    DATE_RE,
    ENUMS,
    MONTH_RE,
    PUBLISHED_REVIEW_STATUS,
    RECORD_ID_RE,
    load_records,
    split_tags,
    write_records,
)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def valid_date(value: str) -> bool:
    if not DATE_RE.match(value):
        return False
    try:
        dt.date.fromisoformat(value)
        return True
    except ValueError:
        return False


def validate() -> int:
    header, rows = load_records(DATA_FILE)
    errors: list[str] = []
    warnings: list[str] = []

    if header != COLUMNS:
        errors.append(f"表头与约定不一致：实际={header}，期望={COLUMNS}")
        return report(errors, warnings, rows)

    if not rows:
        errors.append("主 CSV 为空，至少录入一条已审校记录")
        return report(errors, warnings, rows)

    ids: set[str] = set()
    months: set[str] = set()
    for idx, row in enumerate(rows, start=2):
        rid = row["record_id"].strip()
        month = row["month"].strip()
        prefix = f"第 {idx} 行 ({rid or '无ID'})"

        if not RECORD_ID_RE.match(rid):
            errors.append(f"{prefix}: record_id 须匹配 R + 8 位数字")
        elif rid in ids:
            errors.append(f"{prefix}: record_id 重复")
        ids.add(rid)

        if not MONTH_RE.match(month):
            errors.append(f"{prefix}: month 须为 YYYY-MM")
        else:
            months.add(month)

        event_date = row["event_date"].strip()
        if event_date:
            if not valid_date(event_date):
                errors.append(f"{prefix}: event_date 非法日期 {event_date}")
            elif MONTH_RE.match(month) and event_date[:7] > month:
                errors.append(f"{prefix}: event_date 月份晚于归档月份 month")
        elif row["evidence_level"] == "一手官方":
            warnings.append(f"{prefix}: 一手官方条目缺少确切 event_date")

        for field, allowed in ENUMS.items():
            if row[field].strip() not in allowed:
                errors.append(f"{prefix}: {field}='{row[field]}' 不在枚举 {allowed}")

        for field in ("country", "title", "summary", "impact", "source_name", "source_url", "org"):
            if not row[field].strip():
                errors.append(f"{prefix}: {field} 不能为空")

        url = row["source_url"].strip()
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            errors.append(f"{prefix}: source_url 非法 {url}")
        if any(ch.isspace() for ch in url):
            errors.append(f"{prefix}: source_url 含空白字符")

        if len(split_tags(row["tags"])) > 6:
            errors.append(f"{prefix}: tags 超过 6 个")

        metric_a = bool(row["metric"].strip())
        metric_b = bool(row["metric_value"].strip())
        if metric_a != metric_b:
            errors.append(f"{prefix}: metric 与 metric_value 必须同时为空或同时填写")

        if len(row["summary"].strip()) < 20:
            warnings.append(f"{prefix}: summary 过短，可能缺乏信息量")

    reviewed = [r for r in rows if r["review_status"] == PUBLISHED_REVIEW_STATUS]
    if not reviewed:
        errors.append("没有已审校记录，站点将无内容可发布")

    # 情报型数据集不保证每月必有重大事件，缺失月份只提示不阻断。
    if months:
        start = dt.date.fromisoformat(min(months) + "-01")
        end = dt.date.fromisoformat(max(months) + "-01")
        cursor = start
        missing = []
        while cursor <= end:
            key = cursor.strftime("%Y-%m")
            if key not in months:
                missing.append(key)
            if cursor.month == 12:
                cursor = cursor.replace(year=cursor.year + 1, month=1)
            else:
                cursor = cursor.replace(month=cursor.month + 1)
        if missing:
            warnings.append(f"无记录的月份（{len(missing)} 个）：{', '.join(missing)}")

    return report(errors, warnings, rows)


def report(errors: list[str], warnings: list[str], rows: list[dict[str, str]]) -> int:
    for line in warnings:
        print(f"[WARN] {line}")
    for line in errors:
        print(f"[ERROR] {line}")

    reviewed = [r for r in rows if r["review_status"] == PUBLISHED_REVIEW_STATUS]
    pending = len(rows) - len(reviewed)
    months = sorted({r["month"] for r in reviewed})
    print("\n=== 数据校验摘要 ===")
    print(f"总记录数     : {len(rows)}")
    print(f"已审校/待审校 : {len(reviewed)} / {pending}")
    print(f"可发布月份   : {months[0] if months else '—'} ~ {months[-1] if months else '—'} ({len(months)} 个月)")
    print(f"覆盖国家/组织: {len({r['country'] for r in reviewed})}")
    print(f"类别分布     : {dict(Counter(r['category'] for r in reviewed))}")
    print(f"维度分布     : {dict(Counter(r['dimension'] for r in reviewed))}")
    print(f"来源域名数   : {len({urlparse(r['source_url']).netloc for r in reviewed})}")

    if errors:
        print(f"\n[FAIL] 校验未通过：{len(errors)} 项错误，禁止构建与部署。")
        return 1
    print(f"\n[PASS] 校验通过（{len(warnings)} 项提示）。")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="校验 qm_radar.csv 主数据")
    parser.add_argument("--fix", action="store_true", help="先按约定规范化写回 CSV")
    args = parser.parse_args()
    if args.fix:
        _, rows = load_records(DATA_FILE)
        write_records(rows, DATA_FILE)
        print("[INFO] 已按 utf-8-sig + QUOTE_ALL + 固定排序写回主 CSV。")
    return validate()


if __name__ == "__main__":
    raise SystemExit(main())
