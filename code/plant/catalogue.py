"""Print the whole plant as a readable catalogue, without touching Freshservice.

    python3 catalogue.py                 # anchor = today (IST)
    python3 catalogue.py --anchor 2026-09-26 --out PLANT_CATALOGUE.md
"""
import argparse
import re
from collections import Counter, OrderedDict
from datetime import datetime

from kestrel.build import build
from kestrel.clock import IST
from kestrel import master, events


def strip(html):
    return re.sub(r"<[^>]+>", " ", html)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--anchor", default=datetime.now(IST).date().isoformat())
    ap.add_argument("--out", default=None)
    a = ap.parse_args()
    plan = build(datetime.fromisoformat(a.anchor).date())

    lines = [f"# Kestrel demo plant - record catalogue", "",
             f"Anchor day D = {a.anchor}. 'Tonight' = Shift B of D handing over to Shift C at 22:00.", ""]
    counts = Counter(r["section"] for r in plan.records)
    lines += ["## Totals", "", "| Section | Records |", "| --- | ---: |"]
    lines += [f"| {k} | {v} |" for k, v in counts.items()]
    lines += [f"| **All** | **{sum(counts.values())}** |", ""]

    groups = OrderedDict()
    for r in plan.records:
        groups.setdefault(r["section"], []).append(r)
    for sec, recs in groups.items():
        lines += [f"## {sec}", ""]
        if sec == "requesters":
            lines += ["| Employee ID | Name | Job | Line | Employer | Language | Role in the demo |", "| --- | --- | --- | --- | --- | --- | --- |"]
            for r in recs:
                p = r["person"]
                lines.append(f"| {p['emp_id']} | {p['name']} | {p['title']} | {p['home_line']} | {p['employer']} | {p['language']} | {p['demo_role']} |")
        elif sec.startswith("obj:"):
            keys = list(recs[0]["data"].keys())
            lines += ["| " + " | ".join(keys) + " |", "|" + " --- |" * len(keys)]
            for r in recs:
                lines.append("| " + " | ".join(str(r["data"][k]) for k in keys) + " |")
        elif sec in ("tickets", "changes", "problems"):
            lines += ["| Record ID | Subject | Open | Tags |", "| --- | --- | --- | --- |"]
            for r in recs:
                is_open = "done" if r.get("done") else ("open" if r.get("open", True) else "closed")
                lines.append(f"| {r['rid']} | {r['subject']} | {is_open} | {' '.join(r['tags'])} |")
        elif sec == "kb":
            lines += ["| ID | Folder | Title |", "| --- | --- | --- |"]
            lines += [f"| {r['rid']} | {r['folder']} | {r['title']} |" for r in recs]
        else:
            lines += ["| ID | Name |", "| --- | --- |"]
            lines += [f"| {r['rid']} | {r['name']} |" for r in recs]
        lines.append("")
    text = "\n".join(lines)
    if a.out:
        open(a.out, "w").write(text)
        print(f"wrote {a.out}: {sum(counts.values())} records")
    else:
        print(text)


if __name__ == "__main__":
    main()
