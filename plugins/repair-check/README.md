# repair-check

Compare a partial fix with its follow-up using saved JUnit XML. Name the tests that should stay green and the failures that should recover. Each row shows what happened in both runs.

```text
/plugin marketplace add thinx-pro/agent-preflight
/plugin install repair-check@agent-preflight
```

The invoice example catches a follow-up that fixes two-item totals and breaks zero-quantity orders. [Run the example](skills/repair-check/tool/README.md)
