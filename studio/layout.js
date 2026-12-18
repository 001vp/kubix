// Source order is kept for keyboard navigation. Geometry follows the nested branches.
// Only call with the source blocks from a successfully checked KUBIX program.
(function (root) {
  'use strict';
  const width = 208, gap = 28, laneGap = 52;
  function layout(blocks) {
    const nodes = [], edges = [], choices = [];
    let cursor = 0;
    const leaf = i => {
      const op = blocks[i].op;
      const boundary = op === 'START' || op === 'END';
      return {i, width: boundary ? 112 : width, height: boundary ? 34 : op.startsWith('END') ? 34 : 46};
    };
    function sequence(stops) {
      const items = [];
      while (cursor < blocks.length && !stops.includes(blocks[cursor].op)) {
        const index = cursor++, op = blocks[index].op;
        const item = leaf(index);
        if (op === 'IF') {
          const yes = sequence(['ELSE','ENDIF']);
          const alt = blocks[cursor].op === 'ELSE' ? cursor++ : null;
          const no = sequence(['ENDIF']);
          const end = cursor++;
          item.fork = {yes, no, alt, end};
          item.width = yes.width + laneGap + no.width;
          item.height += 60 + Math.max(yes.height,no.height) + 36 + leaf(end).height;
        } else if (op === 'LOOP' || op === 'FUNC') {
          const body = sequence(['END' + op]);
          const end = cursor++;
          item.wrap = {body, end, loop: op === 'LOOP'};
          item.width = body.width + (item.wrap.loop ? 76 : 0);
          item.height += (body.height ? body.height + gap : 0) + gap + leaf(end).height;
        }
        items.push(item);
      }
      return {items, width: Math.max(width,...items.map(i=>i.width)),
        height: items.reduce((sum,item)=>sum+item.height,0) + Math.max(0, items.length-1)*gap};
    }
    function put(i,x,y) {
      const n = {...leaf(i), x, y};
      nodes[i] = n;
      return n;
    }
    function connect(start,end,kind='next',side) {
      edges.push({start, end, kind, side});
    }
    function place(seq,x,y,prev) {
      for (const item of seq.items) {
        const n = put(item.i,x,y);
        if (prev) connect(prev,n);
        prev = n;
        if (item.fork) {
          const {yes,no,alt,end} = item.fork;
          const join = put(end, x, y + item.height - leaf(end).height);
          const choice = (branch,cx,kind,i) => {
            const top = y+n.height;
            const badge = {x:cx, y:top+22, width:i===null ? 48 : 98, height:22, kind, i, at:kind==='yes'?item.i+1:(alt===null?end:alt+1)};
            if (i !== null) nodes[i] = badge;
            else choices.push(badge);
            connect(n,badge,kind);
            const bottom = place(branch,cx,top+60,badge);
            connect(bottom,join,kind);
          };
          choice(yes,x-(no.width+laneGap)/2,'yes',null);
          choice(no,x+(yes.width+laneGap)/2,'no',alt);
          prev = join;
        } else if (item.wrap) {
          const {body,end,loop} = item.wrap;
          const last = place(body,x,y+n.height+gap,n);
          const close = put(end,x,y+item.height-leaf(end).height);
          connect(last,close);
          if (loop) connect(close,n,'repeat',x+item.width/2-8);
          prev = close;
        }
        y += item.height + gap;
      }
      return prev;
    }
    // Definitions are separate columns. A CALL runs its body, declarations never fall through.
    const parsed = sequence([]);
    const defs = parsed.items.filter(i=>i.wrap && !i.wrap.loop);
    const main = parsed.items.filter(i=>!defs.includes(i));
    const columns = [main,...defs.map(i=>[i])];
    let x = 20, height = 0;
    for (const items of columns) {
      const size = Math.max(width,...items.map(i=>i.width));
      const h = items.reduce((sum,i)=>sum+i.height+gap,0)-gap;
      place({items},x+size/2,18);
      height = Math.max(height,h);
      x += size + laneGap;
    }
    return {nodes,edges,choices,width:x-laneGap+20,height:height+36};
  }
  if (typeof module !== 'undefined') module.exports = layout;
  else root.KUBIXLayout = layout;
})(globalThis);
