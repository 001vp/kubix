'use strict';
// The diagram is a projection of the editor draft. Never run a cached graph.
function createFlow({$,elem,group,setTip,apply,report,echo}) {
  const editor = $('editor'), map = $('map'), port = $('flowPort');
  const labels = () => LABELS[$('lang').value];
  let draft = '', program, issue, layout, selected = 0, zoom, editing;
  const inSplit = () => !map.closest('[hidden]');
  const lines = () => draft.split('\n');
  const number = i => String(i).padStart(2,'0');
  const scrollCode = () => {
    $('lineNos').scrollTop = $('ink').scrollTop = editor.scrollTop;
    $('ink').scrollLeft = editor.scrollLeft;
  };
  function mark(line, follow = false) {
    selected = line;
    $('deleteBlock').disabled = Boolean(issue) || !movable(program?.blocks[program.lines.indexOf(line)]?.op);
    $('lineLabel').textContent = line ? labels().line+' '+line : '';
    const node = map.querySelector('[data-line="'+line+'"]');
    for (const el of [map,$('ink')]) el.querySelector('.linked')?.classList.remove('linked');
    $('ink').children[line-1]?.classList.add('linked');
    if (node && !issue) {
      node.classList.add('linked');
      if (follow) {
        const bounds = port.getBoundingClientRect(), box = node.getBoundingClientRect();
        if (box.top < bounds.top || box.bottom > bounds.bottom)
          port.scrollTop += (box.bottom+box.top-bounds.bottom-bounds.top)/2;
        if (box.left < bounds.left || box.right > bounds.right)
          port.scrollLeft += (box.left+box.right-bounds.left-bounds.right)/2;
      }
    }
  }
  function caret() {
    if (inSplit()) mark(editor.value.slice(0,editor.selectionStart).split('\n').length,true);
  }
  function reveal(line, focus) {
    const rows = lines();
    const start = rows.slice(0,line-1).reduce((n,row)=>n+row.length+1,0);
    if (focus) {
      editor.focus({preventScroll:true});
      editor.setSelectionRange(start,start+rows[line-1].length);
    }
    const top = (line-1)*26;
    if (top < editor.scrollTop || top + 26 > editor.scrollTop+editor.clientHeight) {
      editor.scrollTop = Math.max(0,top-78);
    }
    mark(line,true);
    scrollCode();
  }
  function ink() {
    const rows = lines(), fragment = document.createDocumentFragment();
    const color = rows.length <= 2000;
    $('codePad').classList.toggle('painted',color);
    if (color) rows.forEach((row,index)=>{
      const line = elem('div');
      const m = /^(\s*)([A-Za-z]+)(.*)$/.exec(row);
      if (row.trim().startsWith('#')) {
        line.className = 'comment';
        line.textContent = row;
      } else if (m) {
        line.dataset.group = group(m[2].toUpperCase());
        line.append(m[1],elem('b','',m[2]));
        const rest = /^(\s+(?:[A-Za-z][A-Za-z0-9_]*\s+)?)(-?\d+|".*")$/.exec(m[3]);
        if (rest && /\s$/.test(rest[1])) line.append(rest[1],elem('span','literal',rest[2]));
        else line.append(m[3]);
      } else line.textContent = row;
      if (index+1 === issue?.line) line.classList.add('bad');
      fragment.append(line);
    });
    $('ink').replaceChildren(fragment);
    scrollCode();
  }
  function scale(value) {
    if (!layout || !port.clientWidth || !port.clientHeight) return;
    zoom = value;
    const size = $('flowSize');
    const auto = Math.max(0.68,Math.min(1.22,port.clientWidth/layout.width,port.clientHeight/layout.height));
    const factor = zoom ?? Math.round(auto*100)/100;
    size.style.width = layout.width*factor+'px';
    size.style.height = layout.height*factor+'px';
    map.style.transform = 'scale('+factor+')';
    $('fit').textContent = Math.round(factor*100)+'%';
    $('smaller').disabled = factor <= .45;
    $('larger').disabled = factor >= 2;
  }
  $('fit').onclick = () => {scale(null); mark(selected,true);};
  for (const [id,step] of [['smaller',-.1],['larger',.1]]) $(id).onclick = () => {
    scale(Math.max(.45, Math.min(2, parseInt($('fit').textContent,10)/100 + step)));
    mark(selected,true);
  };
  new ResizeObserver(()=>scale(zoom)).observe(port);
  const svg = (name, attributes) => {
    const part = document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attributes)) part.setAttribute(key,value);
    return part;
  };
  function wires() {
    const image = svg('svg',{width:layout.width,height:layout.height,'aria-hidden':'true'});
    for (const {start:a,end:b,kind,side} of layout.edges) {
      const g = svg('g',{'class':kind});
      let d, head;
      if (kind === 'repeat') {
        const x = a.x+a.width/2, y = a.y+a.height/2, stop = b.y+b.height/2;
        d = 'M'+x+' '+y+' H'+(side-12)+' q12 0 12 -12 V'+(stop+12)+' q0 -12 -12 -12 H'+x;
        head = 'M'+x+' '+stop+' l7 -4 v8 z';
      } else {
        const y = a.y+a.height, mid = (y+b.y)/2;
        d = 'M'+a.x+' '+y+' C'+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+b.y;
        head = 'M'+b.x+' '+b.y+' l-4 -7 h8 z';
      }
      g.append(svg('path',{d,stroke:'currentColor','stroke-width':1.7,fill:'none'}),
        svg('path',{d:head,fill:'currentColor'}));
      image.append(g);
    }
    return image;
  }
  function position(el,n) {
    Object.assign(el.style,{left:(n.x-n.width/2)+'px',top:n.y+'px',width:n.width+'px',height:n.height+'px'});
    return el;
  }
  function editField(b,key,line,card) {
    const input = elem('input',key);
    input.value = key==='key' ? b.key : JSON.stringify(b.value);
    input.maxLength = key==='key' ? 32 : 6146;
    input.spellcheck = false;
    input.autocomplete = 'off';
    const t = labels();
    setTip(input, key === 'key' ? (['FUNC','CALL'].includes(b.op) ? t.fn : t.variable)
      : b.op==='LOOP' ? t.count : t.value);
    let original;
    input.onfocus = () => {
      original = draft;
      reveal(line,false);
    };
    input.onchange = () => { if (!issue && original!==draft) echo(lines()[line-1].trim()); };
    input.onkeydown = e => {
      if (e.key==='Escape') {
        e.stopPropagation();
        if (draft!==original) apply(original,false,line);
        else input.blur();
      }
      if (e.key==='Enter') input.blur();
    };
    input.oninput = () => {
      const rows = lines(), prev = rows[line-1];
      const name = card.querySelector('.key')?.value;
      const value = card.querySelector('.value')?.value;
      // One input edits one operand, never another statement or argument.
      if (key==='key' && /\s/.test(name)) {
        input.value = name.replace(/\s/g,'');
        input.dispatchEvent(new Event('input'));
        return;
      }
      const parts = [b.op,name,value].filter(x=>x!==undefined);
      rows[line-1] = prev.match(/^\s*/)[0]+parts.join(' ');
      editing = input;
      try {
        const next = rows.join('\n');
        if (next.length > KUBIX.limits.input) {
          report(t.size,true);
          input.value = input.dataset.last;
          return;
        }
        input.dataset.last = input.value;
        apply(next,draft===original,line);
      } finally { editing = null; }
    };
    input.dataset.last = input.value;
    card.append(input);
  }
  function draw() {
    layout = KUBIXLayout(program.blocks);
    map.style.width = layout.width+'px';
    map.style.height = layout.height+'px';
    const fragment = document.createDocumentFragment();
    fragment.append(wires());
    const t = labels();
    for (const n of layout.choices) {
      const badge = position(elem('span','choice '+n.kind,t[n.kind]),n);
      badge.dataset.at = n.at;
      fragment.append(badge);
    }
    layout.nodes.forEach(n=>{
      const block = program.blocks[n.i], line = program.lines[n.i], op = block.op;
      const node = position(elem('div',n.kind ? 'choice '+n.kind : 'node'),n);
      node.dataset.op = op;
      if (movable(op)) drag(node,{from:n.i});
      if (n.kind) node.dataset.at = n.at;
      node.dataset.line = line;
      node.dataset.group = group(op);
      const link = elem('button','jump');
      link.append(elem('small','',number(line)),elem('strong','',n.kind ? t[n.kind]+' · '+op : op));
      setTip(link,t.link+' '+line+' · '+t.labels[KUBIX.commands.indexOf(op)]);
      link.onclick = () => reveal(line,true);
      node.append(link);
      if (block.key !== undefined) editField(block,'key',line,node);
      if (block.value !== undefined) {
        if (block.key) node.append(elem('span','operator',op==='IF'?'=':op==='ADD'?'+':'←'));
        editField(block,'value',line,node);
      }
      fragment.append(node);
    });
    map.replaceChildren(fragment);
    scale(zoom);
  }
  function update(source,checked,problem) {
    const changed = draft!==source;
    draft = source;
    issue = problem;
    $('graphNote').hidden = !issue;
    $('flow').classList.toggle('paused',Boolean(issue));
    parts();
    editor.setAttribute('aria-invalid',Boolean(issue));
    if (checked) {
      program = checked;
      if (!editing) draw();
      $('blockCount').textContent = checked.blocks.length;
    }
    map.querySelectorAll('button,input').forEach(el=>{el.disabled = Boolean(issue) && el!==editing;});
    ink();
    mark(changed && !editing ? 0 : selected);
  }
  let dragging = null, target;
  const movable = op=>['SET','ADD','PRINT','IF','LOOP','FUNC','CALL'].includes(op);
  function clearDrop() {
    target?.classList.remove('drop','after');
    target = null;
  }
  function drag(el,data) {
    el.draggable = true;
    el.ondragstart = e=>{
      if (issue || e.target.tagName==='INPUT') { e.preventDefault(); return; }
      dragging = data;
      e.dataTransfer.setData('text/plain',data.op || KUBIX.formatBlock(program.blocks[data.from]));
      e.dataTransfer.effectAllowed = data.op ? 'copy' : 'move';
      $('flow').classList.add('dragging');
      $('command').placeholder = labels().dropCmd;
    };
    el.ondragend = finish;
  }
  function finish() {
    dragging = null;
    clearDrop();
    $('flow').classList.remove('dragging');
    $('command').placeholder = labels().input;
  }
  function perform(action,at,addElse=false) {
    if (issue || !program) return;
    try {
      const edit = KUBIXEdit(draft,program,action,at,addElse);
      if (edit) apply(edit.text,true,edit.line,edit.note);
    } catch (e) { report(e); }
  }
  function parts() {
    const t = labels(), palette = $('parts');
    if (palette.lang !== $('lang').value) {
      palette.lang = $('lang').value;
      palette.replaceChildren();
      for (const op of ['SET','ADD','PRINT','IF','LOOP','FUNC','CALL']) {
        const item = elem('button','part',op);
        item.dataset.group = group(op);
        item.dataset.op = op;
        setTip(item,t.labels[KUBIX.commands.indexOf(op)]+' · '+t.drag);
        drag(item,{op});
        item.onclick = () => {
          const index = program.lines.indexOf(selected);
          perform({op},index<0?program.blocks.length-1:index+1);
        };
        palette.append(item);
      }
    }
    for (const item of palette.children) item.disabled = Boolean(issue);
  }
  function locate(e) {
    const block = e.target.closest('[data-line],.choice');
    const dest = block || (e.target.closest('#codePad') ? $('codePad') : port);
    let at = program.blocks.length-1, addElse = false, after = false;
    if (block?.classList.contains('choice')) {
      at = Number(block.dataset.at);
      addElse = block.classList.contains('no') && !block.dataset.line;
    } else if (block) {
      const i = program.lines.indexOf(Number(block.dataset.line));
      const box = block.getBoundingClientRect();
      after = block.dataset.op==='START' || (block.dataset.op!=='END' && e.clientY >= box.y+box.height*.45);
      at = i + Number(after);
    } else if (dest === $('codePad')) {
      const line = 1+Math.floor((e.clientY-editor.getBoundingClientRect().top+editor.scrollTop)/26);
      const i = program.lines.findIndex(n=>n>=line);
      if (i>=0) at = i;
    }
    return {dest,at,after,addElse};
  }
  for (const area of [port,$('codePad'),$('deleteBlock'),$('terminal')]) {
    area.addEventListener('dragover',e=>{
      if (!dragging || (area===$('deleteBlock') && dragging.op)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = dragging.op ? 'copy' : 'move';
      const {dest,after} = locate(e);
      clearDrop();
      target = area===$('deleteBlock') || area===$('terminal') ? area : dest;
      target.classList.add('drop');
      target.classList.toggle('after',after);
    });
    area.addEventListener('dragleave',e=>{ if (!area.contains(e.relatedTarget)) clearDrop(); });
    area.addEventListener('drop',e=>{
      if (!dragging) return;
      e.preventDefault();
      const data = dragging, {at,addElse} = locate(e);
      finish();
      if (area===$('terminal')) {
        // Dropping into CMD is equivalent to appending an instruction before END.
        perform(data,program.blocks.length-1);
      } else if (area===$('deleteBlock')) {
        if (!data.op) perform({...data,remove:true},at);
      } else perform(data,at,addElse);
    });
  }
  $('deleteBlock').onclick = ()=>{
    const i = program?.lines.indexOf(selected);
    if (movable(program?.blocks[i]?.op)) perform({from:i,remove:true},i);
  };
  for (const ev of ['keyup','click','select','input']) editor.addEventListener(ev,caret);
  editor.addEventListener('scroll',scrollCode);
  return {update,reveal,mark,caret};
}
