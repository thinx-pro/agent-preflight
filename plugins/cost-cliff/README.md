# cost-cliff

Compare rate changes on fixed token counts or replay coding session costs. [Quick start, examples and limitations](skills/cost-cliff/tool/README.md).

Install it in Claude Code with `/plugin install cost-cliff --marketplace thinx-pro/agent-preflight`. Ask how a price change affects your current workload. Supply a single model and tier, billable token counts and the two rate cards. The offline Node tool shows each category's contribution and keeps the usage fixed across both estimates.

Compare two routes on the same tasks with `--paired-tasks`. The example shows how lower total spend can still cost more per accepted task.

Compare measured cache-read share and within-run provider changes alongside cost per accepted task. [Example and instructions](skills/cost-cliff/tool/README.md#compare-cache-use-alongside-accepted-task-cost).

Check whether a retry switched from subscription billing to an API key after a quota failure. [Replay the synthetic fallback](skills/cost-cliff/tool/README.md#check-a-billing-fallback).
