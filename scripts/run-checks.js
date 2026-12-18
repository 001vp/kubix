'use strict';
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const K = require('../core');
const {strict: assert} = require('node:assert');

assert.equal(pkg.version, K.version);
const dir = path.join(__dirname, '..', 'examples');
for (const file of fs.readdirSync(dir).filter(s => s.endsWith('.kbx'))) {
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  const {blocks, ir} = K.compileText(text);
  assert.deepEqual(K.run(K.compile(K.parse(K.source(blocks)))), K.run(ir));
  console.log(file, 'OK');
}
