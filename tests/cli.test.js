'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'cli.js');
const example = path.join(root, 'examples', 'counter.kbx');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kubix test '));
test.after(() => fs.rmSync(dir, {recursive: true, force: true}));
function cmd(args, input = '', expected = 0) {
  const r = spawnSync(process.execPath, [cli, ...args], {
    cwd: dir, input, encoding: 'utf8', timeout: 10000
  });
  a.equal(r.status, expected, String(r.error ?? r.stderr));
  return r;
}

test('CLI version and exact bundled license', () => {
  a.match(cmd(['--version']).stdout, /KUBIX CMD 0.7.0/);
  a.equal(cmd(['license']).stdout.trim().replace(/\r\n/g,'\n'),
    fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').trim().replace(/\r\n/g,'\n'));
});
test('file, shorthand, check and trace', () => {
  a.equal(cmd(['run',example]).stdout, '15\n20\n25\n');
  a.equal(cmd([example]).stdout, cmd(['demo']).stdout);
  a.match(cmd(['check',example]).stdout, /OK/);
  a.match(cmd(['trace',example]).stdout, /L4  ADD/);
});
test('stdin accepts UTF-8 and prints literal strings safely', () => {
  const text = 'START\nSET x "Привіт \\u001b[31m"\nPRINT x\nEND';
  a.equal(cmd(['run','-'], text).stdout, 'Привіт \\u001b[31m\n');
});
test('compile, run verified IR, refuse overwrite', () => {
  const out = 'my program.kbi';
  cmd(['compile',example,out]);
  a.equal(cmd(['run',out]).stdout, '15\n20\n25\n');
  a.match(cmd(['compile',example,out],'',1).stderr, /File exists/);
  a.equal(JSON.parse(cmd(['compile',example]).stdout).version, 1);
});
test('invalid instruction file exits with an error', () => {
  fs.writeFileSync(path.join(dir,'bad.kbi'), '{"version":1,"code":[["START"],["OTHER"],["END"]]}');
  a.match(cmd(['run','bad.kbi'],'',1).stderr, /Invalid instruction/);
});
test('source errors and runtime errors identify the line', () => {
  a.match(cmd(['run','-'],'START\nPRINT nope\nEND',1).stderr, /Line 2/);
  a.match(cmd(['run','-'],'START\nSET x 9007199254740991\nADD x 1\nEND',1).stderr, /Line 3/);
});
test('interactive save, export and restore with spaces in the path', () => {
  const stdin = 'SET n 9\nADD n 1\nPRINT n\nsave "my work.json"\nexport my work.kbx\nnew\nload my work.json\nrun\nexit\n';
  a.match(cmd([],stdin).stdout, /10\n$/);
  a.equal(cmd(['run','my work.json']).stdout, '10\n');
  a.equal(cmd(['run','my work.kbx']).stdout, '10\n');
});
test('bad imports preserve the current session', () => {
  const r = cmd([], 'SET x 7\nPRINT x\nload missing.kbx\nrun\n', 1);
  a.match(r.stdout, /7\n$/);
});
test('large and malformed byte input rejected', () => {
  cmd(['run','-'], ' '.repeat(1400001), 1);
  cmd(['run','-'], Buffer.from([255,255]), 1);
});

test('help is available in three languages in one session', () => {
  const out = cmd([], 'lang ru\nhelp blocks\nlang ua\nhelp blocks\nlang en\nhelp blocks\nexit\n').stdout;
  for (const phrase of ['Начало и конец','Початок і кінець','Program boundaries']) {
    a.ok(out.includes(phrase));
  }
  a.match(cmd(['help','ua']).stdout, /лічильником/);
});
test('exit stops piped instructions too', () => {
  const out = cmd([], 'exit\ndemo\n').stdout;
  a.equal(out,'');
});

test('split and swap print a matched block and source line',()=>{
  const out=cmd([],'lang en\nnew\nsplit\nSET x 7\nswap\nplain\nPRINT x\nrun\nexit\n').stdout;
  a.match(out,/\[SET x 7\]\s+│\s+2  SET x 7/);
  a.match(out,/2  SET x 7\s+│\s+↓ \[SET x 7\]/);
  a.match(out,/OK\n7\n$/);
});
test('build executable JS and standalone HTML without overwriting files',()=>{
  cmd(['build',example,'counter.js']);
  cmd(['build',example,'counter.html']);
  a.equal(spawnSync(process.execPath,['counter.js'],{cwd:dir,encoding:'utf8'}).stdout,'15\n20\n25\n');
  a.match(fs.readFileSync(path.join(dir,'counter.html'),'utf8'),/<!doctype html>/);
  a.match(cmd(['build',example,'counter.html'],'',1).stderr,/File exists/);
});
