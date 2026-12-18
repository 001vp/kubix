'use strict';
const path = require('node:path');
const fs = require('node:fs');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8').replace(/\r\n/g, '\n');
const parts = ['vm.js','core.js','project.js','console.js','compiler.js','studio/labels.js',
  'studio/layout.js','studio/edit.js','studio/flow.js','studio/pair.js','studio/build.js','studio/app.js'];
const js = parts.map(read).join('\n');
const license = JSON.stringify(read('LICENSE').trim());
const bundle = '<script>\nconst KUBIX_LICENSE = ' + license + ';\n' +
  js.replace(/<\/script/gi, '<\\/script') + '</script>';
const html = read('studio/template.html')
  .replace('/*STYLE*/', () => read('studio/style.css') + read('studio/flow.css'))
  .replace('<!--BUNDLE-->', () => bundle);
if (process.argv.includes('--check')) {
  if (read('index.html') !== html) {
    console.error('Stale index.html. Run npm run build.');
    process.exitCode = 1;
  } else console.log('Standalone Studio is up to date.');
} else fs.writeFileSync(path.join(root, 'index.html'),html);
