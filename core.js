// KUBIX text + blocks -> checked IR v1. Works in Node.js and standalone Studio.
(function (root) {
  'use strict';
  const VM = typeof module !== 'undefined' ? require('./vm') : root.KUBIXVM;
  const {limits} = VM;
  const commands = Object.freeze(['START', 'END', 'SET', 'ADD', 'PRINT', 'IF', 'ELSE',
    'ENDIF', 'LOOP', 'ENDLOOP', 'FUNC', 'ENDFUNC', 'CALL']);
  const named = ['SET', 'ADD', 'PRINT', 'IF', 'FUNC', 'CALL'];
  const valued = ['SET', 'ADD', 'IF', 'LOOP'];

  function fail(message, line) {
    const err = new Error(line ? 'Line ' + line + ': ' + message : message);
    err.line = line;
    err.reason = message;
    throw err;
  }

  function validateBlock(b, line) {
    if (!b || !commands.includes(b.op)) fail('Unknown command', line);
    const x = {op: b.op};
    if (named.includes(b.op)) {
      if (!VM.isName(b.key)) fail('Invalid name', line);
      x.key = b.key;
    }
    if (valued.includes(b.op)) {
      if (!VM.isValue(b.value)) fail('Expected an integer or quoted text', line);
      if (b.op === 'LOOP' && (!Number.isSafeInteger(b.value) ||
          b.value < 1 || b.value > limits.repeats)) fail('LOOP count 1..100', line);
      if (b.op === 'ADD' && !Number.isSafeInteger(b.value)) fail('ADD requires integers', line);
      x.value = b.value;
    }
    return x;
  }

  function parseLine(raw, line = 1) {
    if (typeof raw !== 'string' || raw.length > limits.input) fail('Source size limit', line);
    const text = raw.trim();
    if (!text || text.startsWith('#')) return null;
    const match = /^([A-Za-z]+)(?:[ \t]+(.*))?$/.exec(text);
    if (!match) fail('Invalid instruction', line);
    const b = {op: match[1].toUpperCase()};
    let rest = match[2] || '';
    if (!commands.includes(b.op)) fail('Unknown command', line);
    if (named.includes(b.op)) {
      const field = /^(\S+)(?:[ \t]+(.*))?$/.exec(rest);
      if (!field) fail('Missing name', line);
      b.key = field[1];
      rest = field[2] || '';
    }
    if (valued.includes(b.op)) {
      if (/^-?(?:0|[1-9][0-9]*)$/.test(rest)) b.value = Number(rest);
      else if (rest.startsWith('"')) {
        try { b.value = JSON.parse(rest); }
        catch { fail('Invalid quoted text', line); }
      } else fail('Expected an integer or quoted text', line);
    } else if (rest) fail('Unexpected argument', line);
    return validateBlock(b, line);
  }
  function read(text) {
    if (typeof text !== 'string' || text.length > limits.input) fail('Source size limit');
    const blocks = [], lines = [];
    const rows = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
    for (let i = 0; i < rows.length; i++) {
      const b = parseLine(rows[i], i + 1);
      if (!b) continue;
      if (blocks.length >= limits.blocks) fail('Block count', i + 1);
      blocks.push(b);
      lines.push(i + 1);
    }
    return {blocks, lines};
  }

  function formatBlock(b) {
    const fields = [b.op];
    if (named.includes(b.op)) fields.push(b.key);
    if (valued.includes(b.op)) fields.push(JSON.stringify(b.value));
    return fields.join(' ');
  }

  function compileDebug(input, lineNumbers) {
    if (!Array.isArray(input) || input.length < 2 || input.length > limits.blocks) {
      fail('Expected 2..256 blocks');
    }
    const rows = Array.from(input, (b, i) => {
      const line = lineNumbers?.[i] ?? i + 1;
      return {...validateBlock(b, line), line, block: i};
    });
    if (rows[0].op !== 'START') fail('Expected START', rows[0].line);
    if (rows.at(-1).op !== 'END') fail('Expected END', rows.at(-1).line);
    const defs = new Map(), main = [], open = [];
    let fn = null;
    for (const row of rows) {
      const {op, key, line, block} = row;
      if ((op === 'START' && block !== 0) || (op === 'END' && block !== rows.length - 1)) {
        fail('Block order', line);
      }
      if (op === 'FUNC') {
        if (fn || open.length || defs.has(key) || defs.size >= limits.functions) {
          fail('Invalid FUNC declaration', line);
        }
        fn = {line, body: []};
        defs.set(key, fn);
        continue;
      }
      if (op === 'ENDFUNC') {
        if (!fn || open.length) fail('Unexpected ENDFUNC', line);
        fn = null;
        continue;
      }
      if (op === 'CALL' && fn) fail('CALL inside FUNC is not supported', line);
      if (op === 'LOOP' || op === 'IF') {
        if (open.length >= limits.depth) fail('Nesting limit', line);
        open.push({op, line});
      }
      if (op === 'ELSE') {
        const f = open.at(-1);
        if (f?.op !== 'IF' || f.other) fail('Unexpected ELSE', line);
        f.other = true;
      }
      if (op === 'ENDIF' || op === 'ENDLOOP') {
        if (open.pop()?.op !== op.slice(3)) fail('Unexpected ' + op, line);
      }
      (fn ? fn.body : main).push(row);
    }
    if (fn) fail('Missing ENDFUNC', fn.line);
    if (open.length) fail('Unclosed ' + open.at(-1).op, open.at(-1).line);

    const code = [], locations = [];
    function emit(row, call) {
      const {op, key, value, line, block} = row;
      if (code.length >= limits.blocks) fail('Expanded block limit', call?.line ?? line);
      if (valued.includes(op)) code.push([op, key ?? null, value]);
      else if (named.includes(op)) code.push([op, key]);
      else code.push([op]);
      locations.push({block, line, ...(call ? {call: call.line} : {})});
    }
    for (const row of main) {
      if (row.op !== 'CALL') emit(row);
      else {
        const fn = defs.get(row.key);
        if (!fn) fail('Unknown function: ' + row.key, row.line);
        for (const instr of fn.body) emit(instr, row);
      }
    }
    try {
      return {ir: VM.verify({version: 1, code}), locations};
    } catch (err) {
      const loc = locations[err.pc];
      fail(err.message + (loc?.call ? ' (CALL ' + loc.call + ')' : ''), loc?.line);
    }
  }

  function compileText(text) {
    const {blocks, lines} = read(text);
    return {blocks, lines, ...compileDebug(blocks, lines)};
  }
  function source(blocks) {
    compileDebug(blocks);
    return blocks.map(formatBlock).join('\n');
  }
  const api = Object.freeze({
    version: '0.7.0', commands, limits, validateBlock, parseLine, formatBlock, source, compileDebug,
    compileText, parse: text => compileText(text).blocks, compile: b => compileDebug(b).ir,
    run: VM.run, createVM: VM.create, verify: VM.verify
  });
  if (typeof module !== 'undefined') module.exports = api;
  else root.KUBIX = api;
})(globalThis);
