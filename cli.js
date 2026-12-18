#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const K = require('./core');
const Project = require('./project');
const CMD = require('./console');
const license = fs.readFileSync(path.join(__dirname, 'LICENSE'), 'utf8').trim();
const locale = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0];
const language = locale === 'ru' ? 'RU' : locale === 'uk' ? 'UA' : 'EN';
const maxBytes = K.limits.input * 4;
const banner = 'KUBIX CMD ' + K.version + '  |  001VP  |  ' + license.split(/\r?\n/)[0];
const usage = [
  banner, '',
  'kubix                         Interactive console',
  'kubix run <file>              Run a .kbx, .json or .kbi file',
  'kubix check <file>            Check without running',
  'kubix compile <file> [out.kbi]  Write verified IR to stdout or a new file',
  'kubix trace <file>            Trace every executed instruction',
  'kubix <file>                  Shortcut for run',
  'kubix demo | license | version | help',
  '', 'Use - as the input file for UTF-8 source on stdin.',
  'Inside CMD, type help or help blocks.'
].join('\n');

// Keep untrusted program output from emitting terminal control sequences.
const printable = s => String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g,
  char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
const print = s => process.stdout.write(printable(s) + '\n');
const error = e => process.stderr.write('KUBIX: ' + printable(e.message) + '\n');

function readFile(name) {
  if (name !== '-') {
    const stat = fs.statSync(name);
    if (!stat.isFile()) throw Error('Expected a regular file');
    if (stat.size > maxBytes) throw Error('Input size limit');
  }
  const fd = name === '-' ? 0 : fs.openSync(name, 'r');
  const buffer = Buffer.alloc(maxBytes + 1);
  let offset = 0;
  try {
    while (offset < buffer.length) {
      const n = fs.readSync(fd, buffer, offset, buffer.length - offset, null);
      if (!n) break;
      offset += n;
    }
  } finally {
    if (name !== '-') fs.closeSync(fd);
  }
  if (offset > maxBytes) throw Error('Input size limit');
  const text = new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, offset));
  if (text.length > K.limits.input) throw Error('Input size limit');
  return text;
}
function openProgram(name) {
  const text = readFile(name);
  const ext = path.extname(name).toLowerCase();
  if (ext === '.kbi') {
    const ir = K.verify(JSON.parse(text));
    return {ir, locations: []};
  }
  if (ext === '.json') {
    const blocks = Project.decode(text);
    return {blocks, ...K.compileDebug(blocks)};
  }
  return K.compileText(text);
}
function writeNew(name, text, ext) {
  if (!name.toLowerCase().endsWith(ext)) throw Error('Expected ' + ext + ' file');
  if (text.length > K.limits.input) throw Error('File size limit');
  try { fs.writeFileSync(name, text, {flag: 'wx', encoding: 'utf8'}); }
  catch (err) {
    if (err.code === 'EEXIST') throw Error('File exists. Choose a new filename.');
    throw err;
  }
}

function repl() {
  const tty = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const color = tty && !process.env.NO_COLOR && process.env.TERM !== 'dumb';
  const accent = s => color ? '\x1b[38;2;220;250;58m' + s + '\x1b[0m' : s;
  const cmd = CMD.create({license, language});
  const rl = readline.createInterface({input: process.stdin, output: process.stdout,
    terminal: tty, crlfDelay: Infinity, historySize: 60, removeHistoryDuplicates: true});
  if (tty) {
    process.stdout.write('\n  ' + accent('KUBIX CMD') + '  ' + K.version + '   /   001VP\n');
    print('  ' + license.split(/\r?\n/)[0]);
    print('  demo  ·  help  ·  lang ru / ua / en  ·  license  ·  exit\n');
    rl.setPrompt(accent('kubix > '));
    rl.prompt();
  }
  let closed = false;
  rl.on('line', line => {
    if (closed) return;
    const text = line.trim();
    if (text.toLowerCase() === 'exit') { closed = true; rl.close(); return; }
    try {
      const fileOp = /^(load|save|export)(?:\s+(.+))?$/i.exec(text);
      if (fileOp) {
        const mode = fileOp[1].toLowerCase();
        const name = (fileOp[2] || '').replace(/^"(.*)"$/, '$1');
        if (!name || name === '-') throw Error(mode + ' FILE');
        if (mode === 'load') {
          const {blocks} = openProgram(name);
          if (!blocks) throw Error('Use kubix run to execute .kbi files');
          cmd.setSource(K.source(blocks));
        } else if (mode === 'save') {
          writeNew(name, Project.encode(K.parse(cmd.source())), '.json');
        } else {
          writeNew(name, K.source(K.parse(cmd.source())), '.kbx');
        }
        print('OK  ' + name);
      } else if (text.toLowerCase() === 'clear') {
        if (tty) console.clear();
      } else if (text) {
        const value = cmd.execute(text);
        if (value !== '') print(value);
      }
    } catch (e) {
      error(e);
      if (!tty) process.exitCode = 1;
    }
    if (tty) rl.prompt();
  });
  rl.on('SIGINT', () => rl.close());
}

function main(args) {
  if (!args.length || (args.length === 1 && args[0] === 'shell')) return repl();
  let [verb, name, dest, ...extra] = args;
  if (args.length === 1 && /\.(kbx|logos|json|kbi)$/i.test(verb)) {
    name = verb;
    verb = 'run';
  }
  if (verb === 'help' && args.length === 2 && ['ru','ua','en'].includes(name.toLowerCase())) {
    return print(CMD.guide(name.toUpperCase(), false, false));
  }
  if (args.length === 1) {
    if (['-h', '--help', 'help'].includes(verb)) return print(usage);
    if (['-v', '--version', 'version'].includes(verb)) return print('KUBIX CMD ' + K.version);
    if (['license', '--license'].includes(verb)) return print(license);
    if (verb === 'demo') return print(CMD.create().execute('demo'));
  }
  if (!['check','run','compile','trace'].includes(verb) || !name ||
      extra.length || (dest !== undefined && verb !== 'compile')) throw Error(usage);
  const {ir, locations} = openProgram(name);
  if (verb === 'check') return print('OK  ' + ir.code.length + ' instructions');
  if (verb === 'compile') {
    const data = JSON.stringify(ir);
    if (!dest) return print(data);
    writeNew(dest, data, '.kbi');
    return print('OK  ' + dest);
  }
  const vm = K.createVM(ir);
  let output;
  try {
    output = vm.run(verb === 'trace' ? ev => print(CMD.describe(ev, locations)) : undefined);
  } catch (e) {
    const loc = locations[e.pc];
    const prefix = loc ? 'Line ' + loc.line : 'IR ' + e.pc;
    throw Error(prefix + ': ' + e.message);
  }
  if (verb === 'run' && output.length) print(output.join('\n'));
  if (verb === 'trace') print('END  ·  ' + vm.snapshot().steps + ' steps');
}
try { main(process.argv.slice(2)); }
catch (e) { error(e); process.exitCode = 1; }
