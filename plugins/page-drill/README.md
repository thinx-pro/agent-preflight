# page-drill

Test a pagination client against a single transient HTTP failure. [Quick start and sample output](skills/page-drill/tool/README.md)

Install the skill in Claude Code:

```
/plugin install page-drill --marketplace thinx-pro/agent-preflight
```

Point your client at the printed local URL and save its final export. Run the clean fixture first, then repeat with a fresh retry fixture. The grader identifies missing, unexpected and duplicate IDs, including exports that have the expected row count.
