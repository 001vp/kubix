'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const K=require('../core');
const cmd=require('../console');
const layout=require('../studio/layout');
const edit=require('../studio/edit');
const compiler=require('../compiler');
const openLink=require('../link');
const split=require('../split');
const example=file=>fs.readFileSync(path.join(__dirname,'..','examples',file+'.kbx'),'utf8').replace(/\r/g,'').trim();
function change(s,op,at,otherwise=false) {
  return edit(s,K.compileText(s),typeof op==='string'?{op}:op,at,otherwise);
}
function js(s) {
  const result=[];
  vm.runInNewContext(compiler.javascript(s),{TextEncoder,console:{log:x=>result.push(x)}},{timeout:1000});
  return result;
}
test('physical source lines include comments and definitions',()=>{
  const p=K.compileText('# hi\nSTART\n\nFUNC f\nSET x 1\nENDFUNC\nCALL f\nEND');
  a.deepEqual(p.lines,[2,4,5,6,7,8]);
  a.equal(p.locations[1].call,7);
});
test('nonoverlapping branch layout at different depths and separate definitions',()=>{
  const s='START\nFUNC inc\nADD x 1\nENDFUNC\nSET x 0\nLOOP 2\nIF x 0\nIF x 1\nELSE\nCALL inc\nENDIF\nENDIF\nENDLOOP\nEND';
  const {blocks}=K.compileText(s);
  const {nodes,edges,width,height,choices}=layout(blocks);
  a.equal(nodes.length,blocks.length);
  a.equal(choices.length,3);
  a.equal(edges.filter(e=>e.kind==='repeat').length,1);
  a.ok(!edges.find(e=>e.start===nodes[0] && e.end===nodes[1]));
  const all=[...nodes,...choices];
  for(const n of all) {
    a.ok(n.x>=n.width/2 && n.x+n.width/2<=width && n.y>=0 && n.y+n.height<=height);
    for (const m of all) if (n!==m)
      a.ok(Math.abs(n.x-m.x)>=(n.width+m.width)/2 || n.y>=m.y+m.height || m.y>=n.y+n.height);
  }
});
test('diagram size grows linearly for deeply nested choices',()=>{
  const s='START\nSET x 0\n'+'IF x 0\n'.repeat(16)+'ENDIF\n'.repeat(16)+'END';
  const l=layout(K.parse(s));
  a.ok(l.width<4600 && l.height<3500 && l.nodes.length===35);
});
test('all palette actions generate checked source from empty program',()=>{
  for(const op of ['SET','ADD','IF','LOOP','PRINT','FUNC','CALL']) {
    const {text,line}=change('START\nEND',op,1);
    a.ok(text.split('\n')[line-1].startsWith(op));
    K.run(K.compileText(text).ir);
  }
});
test('drop into false arm creates ELSE, with working indent',()=>{
  const base='# example\nSTART\nSET x 0\nIF x 1\n  PRINT x\nENDIF\nPRINT x\nEND\n';
  const {text}=change(base,'ADD',4,true);
  a.match(text,/ELSE\n  ADD x 1\nENDIF/);
  a.ok(text.startsWith('# example') && text.endsWith('\n'));
  a.deepEqual(K.run(K.compileText(text).ir),['1']);
});
test('moving a whole region preserves nested comments, invalid moves rejected',()=>{
  const s='START\nSET x 0\nLOOP 2\n  # test\n  ADD x 1\nENDLOOP\nPRINT x\nEND';
  a.match(change(s,{from:2},6).text,/PRINT x\nLOOP 2\n  # test\n  ADD x 1/);
  a.throws(()=>change(s,{from:1,remove:true},1),/Undefined/);
  a.equal(change(s,{from:2},3),null);
  a.equal(change(s,{from:2,remove:true},2).text,'START\nSET x 0\nPRINT x\nEND');
});
test('CMD keeps physical lines and trailing comments in Split',()=>{
  const c=cmd.create({source:'\n# head\nSTART\n  SET x 1\nEND\n# note\n'});
  c.execute('replace 4 SET x 2');c.execute('PRINT x');
  a.equal(c.source(),'\n# head\nSTART\n  SET x 2\nPRINT x\nEND\n# note\n');
  a.equal(c.execute('run'),'2');
});
test('narrow console clips long values and highlights executing row',()=>{
  const c=cmd.create({source:'START\nSET x "'+'a'.repeat(120)+'"\nEND'});
  c.execute('step 2');
  const out=split(c,60,30);
  a.match(out,/▶/);
  a.ok(out.split('\n').every(s=>s.length<=60));
});
for(const name of ['branch','counter','hello','functions']) test('JS matches VM for '+name,()=>{
  const s=example(name);
  a.deepEqual(js(s),K.run(K.compileText(s).ir));
});
test('generated JavaScript retains output, step and overflow limits',()=>{
  a.throws(()=>js('START\nLOOP 100\nLOOP 100\nENDLOOP\nENDLOOP\nEND'),/step limit/);
  a.throws(()=>js('START\nSET x 9007199254740991\nADD x 1\nEND'),/overflow/);
  a.throws(()=>js('START\nSET x "'+'w'.repeat(1024)+'"\nLOOP 11\nLOOP 100\nPRINT x\nENDLOOP\nENDLOOP\nEND'),/Output limit/);
});
test('site generator treats markup and special variable names as values',()=>{
  const source='START\nSET constructor "</script><em>Hi</em>"\nPRINT constructor\nEND';
  a.deepEqual(js(source),['</script><em>Hi</em>']);
  const doc=compiler.html(source,{title:'</title><b>x',page:true});
  a.equal(doc.match(/<\/script>/gi).length,1);
  a.ok(!doc.includes('<em>') && !doc.includes('<b>'));
});
test('calculator adds one-time and recurring inputs in integer cents',()=>{
  a.deepEqual(compiler.estimate(3,'0.10','2.50','4'),{code:30,deploy:250,monthly:400,first:680});
  for(const n of [-1,'.','1.043',Infinity]) a.equal(compiler.estimate(3,n,0,1),null);
});
test('Studio to CMD, CMD to Studio and stale changes',async t=>{
  const c=cmd.create(), received=[];
  const local=await openLink(c,(_,s)=>received.push(s));
  t.after(()=>local.close());
  const headers={'Content-Type':'application/json',origin:new URL(local.url).origin,'X-KUBIX':'studio'};
  const send=(text,rev)=>fetch(local.url+'state',{method:'POST',headers,body:JSON.stringify({text,rev})});
  a.ok((await (await fetch(local.url)).text()).includes('data-paired="true"'));
  a.equal((await send(example('branch'),0)).status,200);
  a.equal(c.execute('run'),'15');
  c.execute('replace 2 SET x 20');
  a.equal((await send('START\nEND',1)).status,409);
  a.equal((await send('not KUBIX',2)).status,400);
  a.equal((await (await fetch(local.url+'state',{headers})).json()).text,c.source());
  a.equal(c.execute('run'),'21');
  a.equal(received.length,1);
});
