'use strict';
const K = require('./core');
// Render in a bounded viewport, including unfinished programs entered one line at a time.
function split(cmd,width=96,height=32,reverse=false) {
  const text = cmd.source().split(/\r?\n/);
  const line = cmd.snapshot().location?.line;
  const [left,right] = ({RU:['БЛОКИ','КОД'],UA:['БЛОКИ','КОД'],EN:['BLOCKS','CODE']})[cmd.language()];
  const w = Math.max(12,Math.floor((Math.min(width,156)-5)/2));
  const cell = s=>{
    let out='',size=0;
    for (const c of s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ')) {
      const n = c.codePointAt(0)>0x2fff ? 2 : 1;
      if (size+n>w-1) {out+='…';size++;break;}
      out+=c;size+=n;
    }
    return out+' '.repeat(w-size);
  };
  const row = (a,b)=> (reverse ? cell(b)+' │ '+cell(a) : cell(a)+' │ '+cell(b)).trimEnd();
  const count = Math.max(4,height-9);
  const start = Math.max(0,Math.min(text.length-count,(line||text.length)-Math.floor(count/2)));
  const out = [row(left,right),'─'.repeat(w)+'─┼─'+'─'.repeat(w)];
  let depth = 0;
  if (start) out.push('  …');
  for (let i=0;i<Math.min(text.length,start+count);i++) {
    let b;
    try { b=K.parseLine(text[i]); } catch {}
    const op=b?.op;
    if (['ELSE','ENDIF','ENDLOOP','ENDFUNC'].includes(op)) depth=Math.max(0,depth-1);
    if (i>=start) {
      const icon = ({START:'●',END:'■',IF:'◇',ELSE:'├',ENDIF:'└',LOOP:'↻',ENDLOOP:'┘'})[op] || '↓';
      const prefix = (i+1===line?'▶ ':'  ')+'│ '.repeat(Math.min(depth,8));
      const block = b ? prefix+icon+' ['+K.formatBlock(b)+']' : '';
      out.push(row(block,String(i+1).padStart(3)+'  '+text[i]));
    }
    if (['IF','ELSE','LOOP','FUNC'].includes(op)) depth++;
  }
  if (start+count<text.length) out.push('  …');
  return out.join('\n');
}
module.exports = split;
