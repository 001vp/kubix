'use strict';
// Assemble a portable Windows distribution using the matching Node runtime and notices.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {version} = require('../package.json');
const root = path.join(__dirname, '..');
const target = path.join(root, 'release', 'KUBIX Windows x64');
if (process.platform !== 'win32' || process.arch !== 'x64') {
  throw Error('Build the x64 portable package on Windows x64.');
}
if (fs.existsSync(target)) throw Error('Use a fresh output directory.');
const notices = path.join(path.dirname(process.execPath), 'LICENSE');
if (!fs.existsSync(notices) || fs.statSync(notices).size < 10000) {
  throw Error('Install the full Node.js distribution including its LICENSE file.');
}
const files = [
  'index.html','KUBIX-Studio.cmd','KUBIX-CMD.html','split.js','link.js','compiler.js','examples/branch.kbx','kubix.cmd','cli.js','vm.js','core.js','console.js','project.js',
  'LICENSE','README.md','START-HERE.txt','examples/hello.kbx','examples/counter.kbx','examples/functions.kbx'
];
const manifest = {version, node: process.version, platform: 'windows-x64', sha256: {}};
function copy(from, relative) {
  const dest = path.join(target,relative);
  fs.mkdirSync(path.dirname(dest), {recursive:true});
  fs.copyFileSync(from,dest);
  manifest.sha256[relative] = crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex');
}
for (const name of files) copy(path.join(root,name),name);
copy(process.execPath,'runtime/node.exe');
copy(notices,'runtime/LICENSE');
fs.writeFileSync(path.join(target,'manifest.json'), JSON.stringify(manifest,null,2) + '\n');
console.log('KUBIX',version,process.version,'Windows portable files:', Object.keys(manifest.sha256).length);
