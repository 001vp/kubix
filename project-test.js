require('./core');const P=require('./project'),a=require('node:assert/strict');const b=[{op:'START'},{op:'SET',key:'x',value:2},{op:'END'}];a.deepEqual(P.decode(P.encode(b)),b);for(const t of ['{}','null','{"format":"MRX-LOGOS-STUDIO","version":2,"blocks":[]}', 'x'.repeat(350001)])a.throws(()=>P.decode(t));a.throws(()=>P.encode([{op:'START'},{op:'PRINT',key:'x'},{op:'END'}]));console.log('6 project tests passed');
a.deepEqual(P.decode(JSON.stringify({format:'MRX-LOGOS-STUDIO',version:1,blocks:b})),b);
a.equal(JSON.parse(P.encode(b)).format,'KUBIX-STUDIO');
a.deepEqual(P.decode(JSON.stringify({format:'MRX-KUBIX-STUDIO',version:1,blocks:b})),b);
console.log('3 KUBIX migration tests passed');
