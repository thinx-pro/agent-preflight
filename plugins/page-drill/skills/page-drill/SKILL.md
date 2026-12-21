---
name: page-drill
description: Test my pagination client against a temporary HTTP 503 and check whether its export still contains every row exactly once.
---

Use the bundled synthetic API for a paired run. Confirm which client command and temporary output paths the user wants to exercise before executing their client. Keep existing exports separate.

Start `node "${CLAUDE_SKILL_DIR}/tool/bin/page-drill.js" serve clean` and give the client its printed URL. Save the items array, then stop the fixture. Repeat with a fresh process in retry mode and a fresh export. Page 3 fails on its first GET only. Stop the second server.

Run `node "${CLAUDE_SKILL_DIR}/tool/bin/page-drill.js" grade "$export_path"` for each file. Report missing, duplicate and unexpected IDs separately for the two runs. Treat an absent export or exit 2 as incomplete evidence. Exit 1 means the export differs. State whether the baseline passed before attributing a difference to the fault.
