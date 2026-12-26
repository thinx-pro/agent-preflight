"""Compare the same planned JUnit test cases across two saved reports."""
import argparse
import json
import sys
from pathlib import Path
from xml.etree import ElementTree as ET


def read_plan(path):
    rows = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("plan must be an array")
    plan = {}
    for row in rows:
        if not isinstance(row, dict) or set(row) != {"classname", "name", "group"}:
            raise ValueError("each plan row needs classname, name and group")
        if not all(isinstance(value, str) and value.strip() for value in row.values()):
            raise ValueError("plan values must be nonempty strings")
        key = row["classname"], row["name"]
        if key in plan or row["group"] not in ("retain", "repair"):
            raise ValueError("repeated plan ID or unknown group")
        plan[key] = row["group"]
    if set(plan.values()) != {"retain", "repair"}:
        raise ValueError("plan needs both retain and repair cases")
    return plan


def outcome(case):
    # Accept the plain pytest/Node JUnit convention. Other reporters may
    # encode verdicts in attributes or add retries alongside the final result.
    metadata = {"classname", "name", "time", "file", "line", "assertions"}
    markers = {"failure": "fail", "error": "error", "skipped": "skip"}
    results = [markers.get(child.tag, "unknown") for child in case
               if child.tag not in ("properties", "system-out", "system-err")]
    extras = set(case.attrib) - metadata
    # Node JUnit repeats the failure message in a testcase attribute.
    if extras == {"failure"} and results == ["fail"]:
        extras.clear()
    if extras or len(results) > 1:
        return "unknown"
    return results[0] if results else "pass"


def read_report(path, plan):
    root = ET.parse(path).getroot()
    if root.tag not in ("testsuites", "testsuite"):
        raise ValueError("expected an unnamespaced JUnit testsuite or testsuites root")
    outcomes = {}
    suites = [root]
    while suites:
        for child in suites.pop():
            if child.tag in ("testsuite", "testsuites"):
                suites.append(child)
            elif child.tag == "testcase":
                key = child.get("classname"), child.get("name")
                if key in plan:
                    outcomes[key] = "duplicate" if key in outcomes else outcome(child)
    return outcomes


def compare(plan, before, after):
    cases = []
    for (classname, name), group in plan.items():
        key = classname, name
        prior = before.get(key, "missing")
        current = after.get(key, "missing")
        expected = "pass" if group == "retain" else "fail"
        cases.append(dict(classname=classname, name=name, group=group,
                          before=prior, after=current,
                          ok=prior == expected and current == "pass"))
    return {"ok": all(case["ok"] for case in cases), "cases": cases}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ("plan", "before", "after"):
        parser.add_argument(argument, type=Path)
    args = parser.parse_args()
    try:
        plan = read_plan(args.plan)
        report = compare(plan, read_report(args.before, plan), read_report(args.after, plan))
    except (ValueError, OSError, ET.ParseError, LookupError) as exc:
        print(f"repair-check: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1
