const assert=require('node:assert/strict'), L=require('./core'), P=require('./project');
const b=(op,key,value)=>({op,key,value}), S=b('START'), E=b('END'), loop=n=>b('LOOP',null,n), end=b('ENDLOOP'), set=b('SET','x',0), add=b('ADD','x',1), print=b('PRINT','x');
const run=(...a)=>L.run(L.compile([S,...a,E]));
assert.deepEqual(run(set,loop(5),add,end,print),['5']);
assert.deepEqual(run(set,loop(3),loop(4),add,end,end,print),['12']);
assert.deepEqual(run(set,b('IF','x',1),loop(3),add,end,b('ENDIF'),print),['0']);
assert.throws(()=>run(loop(0),end));assert.throws(()=>run(loop(101),end));assert.throws(()=>run(loop(1.5),end));assert.throws(()=>run(loop(1)));assert.throws(()=>run(end));assert.throws(()=>run(loop(1),b('ELSE'),end));assert.throws(()=>run(set,loop(2),b('SET','x','s'),end));assert.throws(()=>run(set,loop(100),loop(100),add,end,end),/step limit/);assert.deepEqual(L.run(L.compile(P.decode(P.encode([S,set,loop(2),add,end,print,E])))),['2']);assert.match(L.source([S,loop(2),end,E]),/LOOP 2/);console.log('13 loop assertions passed');
