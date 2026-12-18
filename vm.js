// KUBIX VM v1. Accept only checked instructions. The VM has no I/O capabilities.
(function (root) {
  'use strict';

  const limits = Object.freeze({
    blocks: 256, depth: 16, functions: 16, repeats: 100,
    steps: 10000, text: 1024, output: 1048576, input: 350000
  });
  const arity = new Map([
    ['START', 1], ['END', 1], ['SET', 3], ['ADD', 3], ['PRINT', 2],
    ['IF', 3], ['ELSE', 1], ['ENDIF', 1], ['LOOP', 3], ['ENDLOOP', 1]
  ]);
  const isName = x => typeof x === 'string' && /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(x);
  const isValue = x => Number.isSafeInteger(x) ||
    (typeof x === 'string' && x.length <= limits.text);
  function fail(message, pc) {
    const error = new Error(message);
    if (Number.isInteger(pc)) error.pc = pc;
    throw error;
  }

  // Match control blocks and check all paths once, including untaken branches.
  // Never use jump addresses supplied in an imported file.
  function prepare(ir) {
    if (ir?.version !== 1 || !Array.isArray(ir.code) ||
        ir.code.length < 2 || ir.code.length > limits.blocks) fail('Invalid IR');
    const code = [], jumps = [], stack = [];
    let vars = new Map();
    for (let pc = 0; pc < ir.code.length; pc++) {
      const row = ir.code[pc];
      const reject = msg => fail(msg, pc);
      if (!Array.isArray(row) || !arity.has(row[0]) || row.length !== arity.get(row[0])) {
        reject('Invalid instruction');
      }
      const [op, key, value] = row;
      if ((op === 'START') !== (pc === 0) || (op === 'END') !== (pc === ir.code.length - 1)) {
        reject('START / END required at boundaries');
      }
      if (op === 'END' && stack.length) reject('Unclosed ' + stack.at(-1).kind);
      if ((op === 'LOOP' || op === 'IF') && stack.length >= limits.depth) reject('Nesting limit');
      if (['SET', 'ADD', 'IF', 'PRINT'].includes(op) && !isName(key)) reject('Invalid variable');
      if (['ADD', 'IF', 'PRINT'].includes(op) && !vars.has(key)) reject('Undefined variable: ' + key);
      switch (op) {
        case 'SET':
          if (!isValue(value)) reject('Expected an integer or quoted text');
          vars.set(key, typeof value);
          break;
        case 'ADD':
          if (vars.get(key) !== 'number' || !Number.isSafeInteger(value)) reject('ADD requires integers');
          break;
        case 'IF':
          if (!isValue(value) || vars.get(key) !== typeof value) reject('IF type mismatch');
          stack.push({kind: op, pc, before: new Map(vars)});
          break;
        case 'ELSE': {
          const frame = stack.at(-1);
          if (frame?.kind !== 'IF' || frame.other) reject('Unexpected ELSE');
          frame.other = vars;
          frame.elsePC = pc;
          jumps[frame.pc] = pc + 1;
          vars = new Map(frame.before);
          break;
        }
        case 'ENDIF': {
          const frame = stack.pop();
          if (frame?.kind !== 'IF') reject('Unexpected ENDIF');
          jumps[frame.elsePC ?? frame.pc] = pc + 1;
          const other = frame.other ?? frame.before;
          vars = new Map([...vars].filter(([k, type]) => other.get(k) === type));
          break;
        }
        case 'LOOP':
          if (key !== null || !Number.isSafeInteger(value) || value < 1 || value > limits.repeats) {
            reject('LOOP count 1..100');
          }
          stack.push({kind: op, pc, before: new Map(vars)});
          break;
        case 'ENDLOOP': {
          const frame = stack.pop();
          if (frame?.kind !== 'LOOP') reject('Unexpected ENDLOOP');
          for (const [k, type] of frame.before) {
            if (vars.get(k) !== type) reject('LOOP changes variable type');
          }
          jumps[pc] = frame.pc + 1;
          vars = frame.before;
          break;
        }
      }
      code.push(row.slice());
    }
    return {code, jumps};
  }

  function create(ir) {
    const {code, jumps} = prepare(ir);
    let pc, steps, bytes, fault, vars, loops, out;
    function reset() {
      pc = steps = bytes = 0;
      fault = null;
      vars = new Map();
      loops = [];
      out = [];
    }
    reset();
    function step() {
      if (fault) throw fault;
      if (pc === code.length) return null;
      const at = pc;
      const [op, key, value] = code[pc];
      let next = pc + 1;
      const event = {pc, op};
      try {
        if (steps >= limits.steps) fail('Execution step limit', pc);
        switch (op) {
          case 'SET':
            vars.set(key, value);
            event.write = [key, value];
            break;
          case 'ADD': {
            const n = vars.get(key) + value;
            if (!Number.isSafeInteger(n)) fail('Integer overflow', pc);
            vars.set(key, n);
            event.write = [key, n];
            break;
          }
          case 'PRINT': {
            const text = String(vars.get(key));
            bytes += new TextEncoder().encode(text).length + 1;
            if (bytes > limits.output) fail('Output limit', pc);
            out.push(text);
            event.print = text;
            break;
          }
          case 'IF':
            if (vars.get(key) !== value) next = jumps[pc];
            break;
          case 'ELSE':
            next = jumps[pc];
            break;
          case 'LOOP':
            loops.push(value);
            break;
          case 'ENDLOOP':
            if (--loops[loops.length - 1] > 0) next = jumps[pc];
            else loops.pop();
            break;
        }
      } catch (err) {
        fault = err;
        throw err;
      }
      pc = next;
      steps++;
      return {...event, pc: at, next, steps, done: pc === code.length};
    }
    function snapshot() {
      return {pc, steps, done: pc === code.length, variables: Object.fromEntries(vars),
        output: out.slice(), error: fault?.message ?? null};
    }
    function run(onStep) {
      let event;
      while ((event = step()) !== null) if (onStep) onStep(event);
      return out.slice();
    }
    return Object.freeze({step, run, reset, snapshot});
  }

  const api = Object.freeze({limits, isName, isValue, create,
    verify: ir => ({version: 1, code: prepare(ir).code}), run: ir => create(ir).run()});
  if (typeof module !== 'undefined') module.exports = api;
  else root.KUBIXVM = api;
})(globalThis);
