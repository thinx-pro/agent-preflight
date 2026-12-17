---
name: market-compare
description: Compare two saved plugin marketplace catalogs when switching login modes or checking whether a workflow's required plugins are listed.
---

Ask for the baseline and target manifest paths and the exact plugin names the workflow needs. For a local openai/plugins checkout, the default catalog is .agents/plugins/marketplace.json and the API-key catalog is .agents/plugins/api_marketplace.json. Use both from one revision when comparing login modes.

Run `node "${CLAUDE_SKILL_DIR}/tool/bin/market-compare.js" "$baseline" "$target"` with each required name as a separate quoted argument. Report shared and one-sided counts, the target path, and missing required names. Exit 0 means every supplied name is listed, 1 identifies missing requirements, and 2 indicates an input problem. Distinguish catalog membership from actual session access. Request explicit approval before any installation or account change.
