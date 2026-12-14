'use strict';
const fs = require('node:fs');
const path = require('node:path');
const [dir, output, revision] = process.argv.slice(2);
if (!dir || !output || !revision) throw Error('Usage: node regression-summary.cjs LOG_DIRECTORY OUTPUT_JSON REVISION');
const status = fs.readFileSync(path.join(dir, 'status'), 'utf8').trim().split('\n');
const suites = status.map(line => {
  const [name, code] = line.split(' ');
  const filename = path.join(dir,name+'.log');
  return { name, exit: Number(code), output: fs.existsSync(filename) ? fs.readFileSync(filename,'utf8').trim() : '' };
});
fs.writeFileSync(output, JSON.stringify({ revision, node: process.version,
  platform: process.platform, arch: process.arch, suites },null,2)+'\n');
