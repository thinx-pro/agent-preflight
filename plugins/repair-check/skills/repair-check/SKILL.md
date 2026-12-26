---
name: repair-check
description: Check whether a follow-up patch fixed a failing test and preserved the earlier fix. Use when the user has JUnit XML from both runs and wants to review named regression cases.
---

Use the user's saved before and after JUnit XML and a reviewed JSON plan containing the exact classname, name and group for each case. Confirm which passing behaviors must remain valid and which failing assertions should recover if the request leaves either group unclear. Keep the same tests and plan for both runs.

```sh
python3 "${CLAUDE_SKILL_DIR}/tool/run.py" PLAN.json BEFORE.xml AFTER.xml
```

Report the before and after outcomes for every unmet case and the number that satisfied each group. Exit 0 accepts the planned transitions, 1 identifies unmet cases, and 2 signals an input problem. Distinguish a missing or skipped case from an observed assertion failure. The comparison reads files locally. Ask before changing any plan or test or running the user's project code. [Plan format and examples](tool/README.md)
