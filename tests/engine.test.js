'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const K = require('../core');
const Project = require('../project');
const VM = require('../vm');
const CMD = require('../console');

const src = inner => 'START\n' + inner + '\nEND';
const ir = inner => K.compileText(src(inner)).ir;
const execute = inner => VM.run(ir(inner));
const set = 'SET x 1\n';
const program = set + 'ADD x 2\nPRINT x';

test('UTF-8, BOM, CRLF, lower case, indent and comments', () => {
  const {blocks, locations} = K.compileText('\uFEFFstart\r\n# note\r\n  set msg "вітаю # 🙂"\r\nprint msg\r\nend');
  a.deepEqual(K.run(K.compile(blocks)), ['вітаю # 🙂']);
  a.equal(locations[1].line, 3);
});
test('round-trip quoted text, whitespace and literal escapes', () => {
  const text = 'Say "hi"\nПривет\t\\#';
  const input = src('SET s ' + JSON.stringify(text) + '\nPRINT s');
  a.equal(K.source(K.parse(input)), input);
  a.deepEqual(K.run(K.compileText(input).ir), [text]);
});
test('compiled function includes both definition and call-site locations', () => {
  const p = K.compileText(src('FUNC f\nADD x 5\nENDFUNC\nSET x 1\nCALL f'));
  a.deepEqual(p.locations[2], {line: 3, call: 6, block: 2});
});
test('source diagnostics use original line numbers', () => {
  a.throws(() => K.compileText('# test\nSTART\n\nPRINT y\nEND'), /Line 4: Undefined variable/);
});
for (const bad of ['SET x 1.1', 'SET x 1e5', 'SET x true', 'SET x {}', 'SET x "unfinished',
  'SET x 007', 'SET x 9007199254740992', 'SET 9name 2', 'LOOP -1', 'ADD x "a"', 'PRINT x y',
  'IF x', 'END extra', 'EXEC foo', 'CALL bad-name']) {
  test('reject ' + bad, () => a.throws(() => K.parseLine(bad)));
}
test('reject excessive source and text', () => {
  a.throws(() => K.parse(' '.repeat(350001)));
  a.throws(() => K.parseLine('SET msg "' + 'x'.repeat(1025) + '"'));
});
test('legacy JSON keeps zero and empty text', () => {
  for (const format of ['KUBIX-STUDIO','MRX-KUBIX-STUDIO','MRX-LOGOS-STUDIO']) {
    const blocks = K.parse(src('SET a 0\nSET b ""'));
    a.deepEqual(Project.decode(JSON.stringify({format, version: 1, blocks})), blocks);
  }
});
test('step, snapshots, continue and reset', () => {
  const vm = VM.create(ir(program));
  a.equal(vm.step().op, 'START');
  a.deepEqual(vm.step().write, ['x', 1]);
  const state = vm.snapshot();
  state.variables.x = 100;
  a.deepEqual(vm.run(), ['3']);
  a.equal(vm.snapshot().steps, 5);
  a.equal(vm.step(), null);
  vm.reset();
  a.equal(vm.snapshot().steps, 0);
  a.deepEqual(vm.snapshot().variables, {});
  a.deepEqual(vm.run(), ['3']);
});
test('VM copies IR before executing', () => {
  const input = ir(program), vm = VM.create(input);
  input.code[1][2] = 42;
  a.deepEqual(vm.run(), ['3']);
});
test('VM instances have isolated state', () => {
  const x = ir(program), first = VM.create(x), second = VM.create(x);
  first.run();
  a.equal(second.snapshot().steps, 0);
  a.deepEqual(second.snapshot().output, []);
});
test('jumps skip inactive nested branches completely', () => {
  const ops = [];
  const vm = VM.create(ir(set + 'IF x 0\nLOOP 100\nADD x 7\nENDLOOP\nELSE\nPRINT x\nENDIF'));
  a.deepEqual(vm.run(e => ops.push(e.op)), ['1']);
  a.deepEqual(ops, ['START', 'SET', 'IF', 'PRINT', 'ENDIF', 'END']);
});
test('empty and nested loops execute correctly', () => {
  a.deepEqual(execute(set + 'LOOP 2\nLOOP 2\nENDLOOP\nADD x 1\nENDLOOP\nPRINT x'), ['3']);
});
test('typed variable merging remains conservative', () => {
  a.throws(() => ir(set + 'IF x 1\nSET y 1\nENDIF\nPRINT y'));
  a.throws(() => ir(set + 'LOOP 2\nSET x "a"\nENDLOOP'));
});
test('reject oversized output even with multi-byte text', () => {
  a.throws(() => execute('SET s "' + '字'.repeat(1024) + '"\nLOOP 4\nLOOP 100\nPRINT s\nENDLOOP\nENDLOOP'), /Output limit/);
});
test('manual stepping cannot reset the total budget', () => {
  const vm = VM.create(ir('LOOP 100\nLOOP 100\nENDLOOP\nENDLOOP'));
  for (let i = 0; i < 10000; i++) vm.step();
  a.throws(() => vm.step(), /step limit/);
  a.throws(() => vm.run(), /step limit/);
  a.equal(vm.snapshot().steps, 10000);
});
test('typed overflow halts until reset', () => {
  const vm = VM.create(ir('SET n 9007199254740991\nADD n 1'));
  a.throws(() => vm.run(), /overflow/);
  a.throws(() => vm.step(), /overflow/);
  vm.reset();
  a.equal(vm.snapshot().error, null);
});
test('invalid imported IR is rejected before execution', () => {
  for (const row of [[], null, ['SHELL'], ['END'], ['START'], ['PRINT','n'], ['ELSE'],
    ['ADD','n',1], ['SET','x', {}], ['LOOP', 7, 10], ['SET','n',1,2], ['CALL', 'f']]) {
    a.throws(() => VM.create({version: 1, code: [['START'], row, ['END']]}));
  }
  a.throws(() => VM.create({version: 1, code: new Array(4)}));
});
test('console can build, inspect, change and rewind', () => {
  const c = CMD.create();
  for (const s of program.split('\n')) c.execute(s);
  a.match(c.execute('step 2'), /x = 1/);
  a.equal(JSON.parse(c.execute('vars')).x, 1);
  a.equal(c.execute('continue'), '3');
  c.execute('replace 3 ADD x 5');
  a.equal(c.execute('run'), '6');
  c.execute('remove 3');
  a.equal(c.execute('run'), '1');
  c.execute('undo');
  a.equal(c.execute('run'), '6');
  c.execute('undo');
  a.equal(c.execute('run'), '3');
});
test('console rejects unknown actions and preserves draft', () => {
  const c = CMD.create();
  const before = c.source();
  for (const op of ['step 0', 'step 101', 'remove 1', 'EXEC abc', 'replace 1 END']) {
    a.throws(() => c.execute(op));
    a.equal(c.source(), before);
  }
});
test('console starts a new program and reports call site', () => {
  const c = CMD.create();
  c.execute('demo');
  c.execute('new');
  for (const s of ['FUNC f','ADD x 3','ENDFUNC','SET x 1','CALL f','PRINT x']) c.execute(s);
  a.match(c.execute('trace'), /CALL L6/);
  a.equal(c.execute('run'), '4');
});
test('levels and function expansion stay bounded', () => {
  a.throws(() => ir('LOOP 1\n'.repeat(17) + 'ENDLOOP\n'.repeat(17)), /Nesting limit/);
  a.throws(() => ir('FUNC f\n' + 'SET a 1\n'.repeat(130) + 'ENDFUNC\nCALL f\nCALL f'), /Expanded block/);
});
