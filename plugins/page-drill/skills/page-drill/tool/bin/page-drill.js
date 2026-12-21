#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {grade, serve} from '../src/drill.js';

const [command, argument, ...extra] = process.argv.slice(2);
const usage = 'page-drill serve clean|retry  OR  page-drill grade EXPORT.json';
try {
  if (extra.length) throw new Error(usage);
  if (command === '--help' && !argument) {
    console.log(usage);
  } else if (command === 'serve') {
    const server = serve(argument);
    server.on('error', error => { console.error(error.message); process.exitCode = 2; });
    server.listen(0, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port + '/items?page=1'));
  } else if (command === 'grade' && argument) {
    const report = grade(JSON.parse(readFileSync(argument, 'utf8')));
    console.log(JSON.stringify(report));
    process.exitCode = report.pass ? 0 : 1;
  } else {
    throw new Error(usage);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
