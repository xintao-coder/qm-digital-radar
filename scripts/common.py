"""qm-digital-radar 共享常量与 CSV 读写约定。

单一事实源：仓库根目录的 qm_radar.csv。
写回格式固定为 utf-8-sig + csv.QUOTE_ALL + (month, event_date, record_id) 排序，
与 70cityprice 数据集包保持一致的低 diff 纪律。
"""

from __future__ import annotations

import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "qm_radar.csv"
SITE_DIR = ROOT / "site"

COLUMNS = [
    "record_id",
    "month",
    "event_date",
    "country",
    "region",
    "category",
    "dimension",
    "title",
    "summary",
    "impact",
    "maturity",
    "evidence_level",
    "source_name",
    "source_url",
    "org",
    "metric",
    "metric_value",
    "tags",
    "review_status",
]

ENUMS = {
    "region": ["国际组织", "北美", "欧洲", "亚太"],
    "category": ["标准与法规", "监管机制", "技术趋势", "企业案例"],
    "dimension": [
        "QMS体系",
        "CSA/CSV",
        "AI质检",
        "数据治理",
        "数字孪生",
        "合规自动化",
        "监管沙盒",
    ],
    "maturity": ["已生效", "已发布", "草案", "试点", "规模化应用"],
    "evidence_level": ["一手官方", "一手企业", "权威转载"],
    "review_status": ["已审校", "待审校"],
}

RECORD_ID_RE = re.compile(r"^R\d{8}$")
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")
DATE_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")

# 站点只发布已审校记录：未通过人工/规则审校的月度新条目不得流出到线上。
PUBLISHED_REVIEW_STATUS = "已审校"


def load_records(path: Path = DATA_FILE) -> tuple[list[str], list[dict[str, str]]]:
    """读取主 CSV，返回 (表头, 行列表)。"""
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        header = list(reader.fieldnames or [])
        rows = [dict(row) for row in reader]
    return header, rows


def sort_key(row: dict[str, str]) -> tuple[str, str, str]:
    return (row.get("month", ""), row.get("event_date", ""), row.get("record_id", ""))


def write_records(rows: list[dict[str, str]], path: Path = DATA_FILE) -> None:
    """以规范化格式写回主 CSV。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    ordered = sorted(rows, key=sort_key)
    with path.open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.DictWriter(
            fh, fieldnames=COLUMNS, quoting=csv.QUOTE_ALL, lineterminator="\n"
        )
        writer.writeheader()
        for row in ordered:
            writer.writerow({col: (row.get(col) or "").strip() for col in COLUMNS})


def split_tags(value: str) -> list[str]:
    return [part.strip() for part in value.split(";") if part.strip()]
