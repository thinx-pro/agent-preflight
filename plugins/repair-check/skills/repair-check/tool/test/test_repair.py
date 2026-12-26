import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"


def check(plan, before, after):
    return subprocess.run([sys.executable, str(ROOT / "run.py"), plan, before, after],
                          capture_output=True, text=True)


class RepairCheck(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.plan = EXAMPLES / "plan.json"
        self.before = EXAMPLES / "partial.xml"

    def xml(self, content):
        path = self.folder / "case.xml"
        path.write_text(content, encoding="utf-8")
        return path

    def test_example_transitions(self):
        for filename, code, old_case in [("fixed.xml", 0, "pass"), ("regressed.xml", 1, "fail")]:
            with self.subTest(filename=filename):
                result = check(self.plan, self.before, EXAMPLES / filename)
                self.assertEqual(result.returncode, code, result.stderr)
                cases = json.loads(result.stdout)["cases"]
                self.assertEqual([row["after"] for row in cases], [old_case, "pass"])

    def test_repair_must_start_failing(self):
        fixed = EXAMPLES / "fixed.xml"
        result = check(self.plan, fixed, fixed)
        self.assertEqual(result.returncode, 1)
        self.assertFalse(json.loads(result.stdout)["cases"][1]["ok"])

    def test_nonpassing_evidence(self):
        for child, state in [("<skipped/>", "skip"), ("<error/>", "error"),
                             ("<rerunFailure/>", "unknown"), ("<failure/><skipped/>", "unknown")]:
            with self.subTest(state=state, child=child):
                after = self.xml(f'<testsuite><testcase classname="test" name="two items">{child}</testcase></testsuite>')
                result = check(self.plan, self.before, after)
                self.assertEqual(result.returncode, 1)
                self.assertEqual([r["after"] for r in json.loads(result.stdout)["cases"]], ["missing", state])

    def test_ambiguous_cases(self):
        case = '<testcase classname="test" name="two items"/>'
        after = self.xml(f'<testsuites><testsuite>{case}</testsuite><testsuite>{case}</testsuite></testsuites>')
        result = check(self.plan, self.before, after)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(json.loads(result.stdout)["cases"][1]["after"], "duplicate")

    def test_unknown_status_attr(self):
        after = self.xml('<testsuite><testcase classname="test" name="two items" status="disabled"/></testsuite>')
        self.assertEqual(json.loads(check(self.plan, self.before, after).stdout)["cases"][1]["after"], "unknown")

    def test_invalid_files(self):
        for xml in ["<unfinished", "<results/>"]:
            with self.subTest(xml=xml):
                self.assertEqual(check(self.plan, self.xml(xml), EXAMPLES / "fixed.xml").returncode, 2)
        self.assertEqual(check(self.plan, self.folder / "absent", self.before).returncode, 2)

    def test_invalid_plans(self):
        rows = json.loads(self.plan.read_text())
        for plan in [[], rows[:1], rows + rows, {}, [dict(rows[0], group="drop")], [dict(rows[0], name="")]]:
            with self.subTest(plan=plan):
                path = self.folder / "plan.json"
                path.write_text(json.dumps(plan))
                self.assertEqual(check(path, self.before, EXAMPLES / "fixed.xml").returncode, 2)

    @unittest.skipUnless(shutil.which("node"), "Node is required for reporter integration")
    def test_native_junit_reporter(self):
        test = self.folder / "invoice.test.cjs"
        test.write_text("""const test = require('node:test');
const assert = require('node:assert/strict');
const total = require('./invoice.cjs');
test('zero quantity', () => assert.equal(total(0), 0));
test('two items', () => assert.equal(total(2), 6));
""")
        for state, expression, code in [("partial", "q ? 3 : 0", 1), ("regressed", "6", 1), ("fixed", "3 * q", 0)]:
            (self.folder / "invoice.cjs").write_text(f"module.exports = q => {expression};")
            report = self.folder / (state + ".xml")
            with report.open("w") as output:
                run = subprocess.run(["node", "--test", "--test-reporter=junit", test.name],
                                     cwd=self.folder, stdout=output, stderr=subprocess.PIPE)
            self.assertEqual(run.returncode, code, run.stderr)
        for state, expected in [("regressed", False), ("fixed", True)]:
            result = check(self.plan, self.folder / "partial.xml", self.folder / (state + ".xml"))
            self.assertEqual(result.returncode, int(not expected), result.stderr)
            self.assertIs(json.loads(result.stdout)["ok"], expected)
