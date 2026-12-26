# repair-check

Check that a follow-up patch fixed a failing test and kept an earlier fix working. Compare two saved JUnit XML reports with a small, reviewed plan.

![Python 3.8+](https://img.shields.io/badge/python-3.8%2B-blue) ![MIT license](https://img.shields.io/badge/license-MIT-green)

| Invoice example | Before | After | Accepted |
| --- | --- | --- | --- |
| zero quantity | pass | fail | no |
| two items | fail | pass | yes |

## Why

A second patch can fix the newest failure while undoing an earlier repair. The Repair-the-Repair study evaluates these two outcomes together. This tool lets you check both against the test reports your own CI already produces. [Research paper](https://arxiv.org/html/2612.41320v1)

## Quick start

```sh
git clone https://github.com/thinx-pro/agent-preflight.git
cd agent-preflight/plugins/repair-check/skills/repair-check/tool
python3 run.py examples/plan.json examples/partial.xml examples/regressed.xml
```

Exit 1 identifies the broken zero-quantity case above. Replace the last filename with `examples/fixed.xml` to see both cases accepted and exit 0. The sample reports contain two illustrative cases. Run `python3 -m unittest discover -s test` for the tests.

## Use your CI reports

1. Freeze the assertions before editing. Using the partial fix, run the relevant suite and save its JUnit XML. For example, use `node --test --test-reporter=junit invoice.test.cjs > before.xml` with a Node release supporting that reporter. An assertion failure is expected in this run.
2. Copy each selected testcase's exact `classname` and `name` into a plan like the example. Mark at least one previously passing case `retain` and at least one failing assertion `repair`. After the follow-up edit, run the same tests and save a separate `after.xml`.
3. Run `python3 run.py plan.json before.xml after.xml`. Read each before/after pair. Exit 0 requires every retained case to go pass → pass and every repair case to go fail → pass. Exit 1 identifies unmet transitions. Exit 2 indicates an invalid plan, unreadable file or invalid XML input.

## Input and limits

Reports may use unnamespaced testsuite or testsuites roots, including nested suites. Matching uses the exact pair of strings, independent of order. A duplicate planned case, missing case, skip, error or unfamiliar testcase outcome cannot satisfy either transition. Use a narrower report when multiple suites reuse the same pair. The plain JUnit convention uses a child failure, error or skipped element, or a testcase without an outcome for a pass. The reader also accepts Node's redundant failure attribute.

Only the named cases contribute. Check the runner's completion and the full suite separately. The comparison cannot detect changes to assertion semantics, attribute a failure to a code change, or verify report provenance. Keep the test definitions and environment fixed. Future reporter support needs a representative export with known outcomes.

## License

MIT.
