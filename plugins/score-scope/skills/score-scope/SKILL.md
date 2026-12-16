---
name: score-scope
description: Compare two agent benchmark runs when network conditions differ or some tasks may have seen a reference answer. Show which cases count toward both averages.
---

Ask for the paired case file and the source of its review labels. Preserve missing runs and unknown evidence. Run the offline command on the supplied file.

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/score-scope.js" CASES.json
```

Report the denominator, both means and every excluded case with its reasons. If the denominator is zero, report that no comparison is available. The labels describe the caller's evidence. Ask before changing a supplied file or sharing any results.
