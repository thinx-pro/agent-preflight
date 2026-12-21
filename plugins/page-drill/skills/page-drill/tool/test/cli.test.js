import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const bin = fileURLToPath(new URL('../bin/page-drill.js', import.meta.url));

test('run documented CLI in a clean directory against both servers', {timeout:10000}, async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'page-drill-'));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  for (const mode of ['clean', 'retry']) {
    const server = spawn(process.execPath, [bin, 'serve', mode], {cwd, stdio:['ignore','pipe','inherit']});
    const closed = once(server, 'exit');
    try {
      const lines = createInterface({input:server.stdout});
      const [base] = await Promise.race([once(lines, 'line'), closed.then(() => { throw Error('Server exited before listening'); })]);
      let url = base;
      const rows = [];
      for (let attempt = 0; url && attempt < 4; attempt++) {
        const response = await fetch(url);
        if (response.status === 503) continue;
        assert.equal(response.status, 200);
        const body = await response.json();
        rows.push(...body.items);
        url = body.next && new URL(body.next, base);
      }
      assert.equal(url, null);
      writeFileSync(join(cwd, mode + '.json'), JSON.stringify(rows));
      const result = spawnSync(process.execPath, [bin, 'grade', mode + '.json'], {cwd, encoding:'utf8'});
      assert.equal(result.status, 0);
      assert.equal(JSON.parse(result.stdout).rows, 7);
    } finally {
      server.kill();
      await closed;
    }
  }
});
