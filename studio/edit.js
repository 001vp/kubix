// Compute an edit first. Only the checked result can replace the current program.
(function(root) {
  'use strict';
  const K = typeof module!=='undefined' ? require('../core') : root.KUBIX;
  const open = ['IF','LOOP','FUNC'];
  const closes = ['ENDIF','ENDLOOP','ENDFUNC'];
  function span(blocks,i) {
    if (!open.includes(blocks[i].op)) return i;
    let level = 0;
    for (let j=i;j<blocks.length;j++) {
      const op = blocks[j].op;
      if (open.includes(op)) level++;
      if (closes.includes(op) && --level===0) return j;
    }
    throw Error('Block order');
  }
  function defaults(blocks,op,at) {
    // Track visible, initialized names. A name local to an arm may disappear at its join.
    const frames = [new Map()];
    for (const b of blocks.slice(0,at)) {
      if (open.includes(b.op)) frames.push(b.op==='FUNC' ? new Map() : new Map(frames.at(-1)));
      if (closes.includes(b.op)) frames.pop();
      if (b.op==='ELSE') frames[frames.length-1] = new Map(frames.at(-2));
      if (b.op==='SET') frames.at(-1).set(b.key,b.value);
    }
    const names = frames.at(-1);
    const fresh = base=>{
      let key=base, i=1;
      while (blocks.some(b=>b.key===key)) key=base+(++i);
      return key;
    };
    const latest = [...names].reverse().find(([,v])=>op!=='ADD'||typeof v==='number');
    const [key,value] = latest || [fresh('x'),0];
    const preset = latest ? [] : ['SET '+key+' 0'];
    const fn = blocks.find(b=>b.op==='FUNC');
    switch (op) {
      case 'SET': return ['SET '+fresh('x')+' 10'];
      case 'ADD': return [...preset,'ADD '+key+' 1'];
      case 'PRINT': return [...preset,'PRINT '+key];
      case 'IF': return [...preset,'IF '+key+' '+JSON.stringify(value),'ELSE','ENDIF'];
      case 'LOOP': return ['LOOP 3','ENDLOOP'];
      case 'FUNC': return ['FUNC '+fresh('inc'),'ENDFUNC'];
      case 'CALL': return fn ? ['CALL '+fn.key] : ['FUNC inc','ENDFUNC','CALL inc'];
      default: throw Error('Unknown command');
    }
  }
  function edit(draft,program,action,at,addElse=false) {
    const {blocks,lines} = program;
    const rows = draft.split('\n');
    at = Math.min(blocks.length-1,Math.max(1,at));
    let offset = lines[at]-1;
    let items, focus, note;
    const depth = blocks.slice(0,at).reduce((d,b)=>d+Number(open.includes(b.op))-Number(closes.includes(b.op)),0);
    const indent = '  '.repeat(depth);
    if (action.op) {
      const data = defaults(blocks,action.op,at);
      focus = data.findIndex(s=>s.split(' ')[0]===action.op);
      items = data.map(s=>indent+s);
      note = data.join('\n');
    } else {
      const first = action.from;
      if (!Number.isInteger(first) || first<1 || first>=blocks.length-1 ||
          closes.includes(blocks[first].op) || blocks[first].op==='ELSE') throw Error('Block order');
      const last = span(blocks,first);
      const start = lines[first]-1, end = lines[last];
      if (!action.remove && at>=first && at<=last+1) return null;
      const moved = rows.splice(start,end-start);
      if (action.remove) {
        const text = rows.join('\n');
        K.compileText(text);
        return {text,line:Math.min(start+1,rows.length),note:'remove '+(start+1)+(end>start+1?'…'+end:'')};
      }
      if (offset>=end) offset -= moved.length;
      const old = moved[0].match(/^\s*/)[0];
      items = moved.map(row=>row.trim() ? indent+(row.startsWith(old)?row.slice(old.length):row.trimStart()) : '');
      focus = 0;
      note = K.formatBlock(blocks[first]);
    }
    if (addElse) {
      items.unshift(indent.slice(2)+'ELSE');
      note = 'ELSE\n'+note;
      focus++;
    }
    // Keep blank lines and comments outside the edited span byte-for-byte.
    const text = rows.slice(0,offset).concat(items,rows.slice(offset)).join('\n');
    K.compileText(text);
    return {text,line:offset+1+focus,note};
  }
  if (typeof module!=='undefined') module.exports = edit;
  else root.KUBIXEdit = edit;
})(globalThis);
