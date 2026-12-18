'use strict';
(() => {
  const K = KUBIX;
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const elem = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const listen = (id, fn) => $(id).addEventListener('click', fn);
  const setTip = (e, label) => {
    e.title = label;
    e.setAttribute('aria-label', label);
  };
  const languages = LABELS;
  let t = languages.RU, mode = 'SPLIT', example = 5, program, issue, target = null;
  const demos = [
    'START\nEND',
    'START\nSET x 10\nADD x 5\nPRINT x\nEND',
    KUBIXConsole.DEMO,
    'START\nFUNC inc\nADD n 1\nENDFUNC\nSET n 0\nCALL inc\nCALL inc\nPRINT n\nEND',
    'START\nSET msg "Hello, KUBIX!"\nPRINT msg\nEND',
    'START\nSET x 10\nIF x 10\n  ADD x 5\nELSE\n  ADD x 1\nENDIF\nPRINT x\nEND',
    'START\nSET title "Hello, KUBIX!"\nPRINT title\nSET text "My first website, built with blocks."\nPRINT text\nEND'
  ];
  const groups = [
    ['SET','ADD','PRINT'], ['IF','ELSE','ENDIF'], ['LOOP','ENDLOOP'], ['FUNC','ENDFUNC','CALL']
  ];
  const signs = {SET:'=',ADD:'+',PRINT:'›_',IF:'?',ELSE:'↳',ENDIF:'⌟',LOOP:'↻',ENDLOOP:'⌟',FUNC:'ƒ',ENDFUNC:'⌟',CALL:'ƒ()'};
  const group = op => op === 'PRINT' ? 'print' :
    ['var','logic','loop','func'][groups.findIndex(g => g.includes(op))] || 'bound';
  const label = op => t.labels[K.commands.indexOf(op)];
  const hasName = op => ['SET','ADD','IF','PRINT','FUNC','CALL'].includes(op);
  const hasValue = op => ['SET','ADD','IF','LOOP'].includes(op);
  const lang = () => $('lang').value;
  const terminal = KUBIXConsole.create({license: KUBIX_LICENSE, browser: true});
  let draft = demos[example], blocks = K.parse(draft), undo = [], redo = [];
  let dragged = null, inputHistory = [], historyIndex = 0, scrollTo = null;
  const compact = () => window.matchMedia('(max-width: 900px)').matches;
  const isSplit = () => mode === 'SPLIT';
  const isCore = () => mode === 'CORE' || isSplit();
  const flow = createFlow({$,elem,group,setTip,echo,
    report: (problem) => report(typeof problem === 'string' ? problem : message(problem),true),
    apply: (source,record,line,note) => {
      if (record) remember();
      draft = source;
      example = 0;
      $('editor').value = draft;
      refresh(true);
      flow.reveal(line,false);
      if (note) echo(note);
    }
  });
  const isFull = () => document.body.classList.contains('cmdOnly');
  const isOpen = () => !$('termHistory').hidden;
  const snapshot = () => ({draft, example, blocks: blocks.map(b => ({...b})), mode});
  function remember(prev = snapshot()) {
    undo.push(prev);
    if (undo.length > 30) undo.shift();
    redo = [];
  }
  function restore(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    const state = from.pop();
    draft = state.draft;
    example = state.example;
    blocks = state.blocks;
    mode = state.mode;
    target = null;
    render(true);
  }
  function message(e) {
    const reason = e.reason || e.message;
    if (reason === 'Invalid project') return t.invalidFile;
    const key = reason === 'Unexpected argument' ? ERROR_KEYS.indexOf(reason) : ERROR_KEYS.findIndex(k => reason.startsWith(k));
    const extra = reason.includes(': ') ? ' · ' + reason.split(': ').slice(1).join(': ') : '';
    const detail = t.errors?.[key] ? t.errors[key] + extra : reason;
    return (e.line ? t.line + ' ' + e.line + ' · ' : '') + detail;
  }
  function report(text, error = false) {
    $('status').textContent = text;
    $('status').classList.toggle('error', error);
  }
  function selectExample() {
    $('examples').replaceChildren();
    t.names.forEach((name, i) => {
      if (i) $('examples').append(new Option(name, i));
    });
    const other = new Option(t.custom, '0');
    other.disabled = true;
    $('examples').append(other);
    $('examples').value = String(example);
    $('undo').disabled = !undo.length;
    $('redo').disabled = !redo.length;
  }
  function localize() {
    t = languages[lang()];
    terminal.setLanguage(lang());
    document.documentElement.lang = lang() === 'UA' ? 'uk' : lang().toLowerCase();
    all('[data-t]').forEach(e => e.textContent = t[e.dataset.t]);
    all('[data-tip]').forEach(e => setTip(e, t[e.dataset.tip]));
    setTip($('expand'), isFull() ? t.collapse : t.expand);
    $('command').placeholder = t.input;
    $('build').textContent = 'KUBIX ' + K.version + '  /  001VP';
    $('termsBody').textContent = KUBIX_LICENSE;
  }
  function blockLine(b) {
    const fields = [b.op];
    if (hasName(b.op)) fields.push(b.key || '');
    if (hasValue(b.op)) fields.push(b.raw ?? JSON.stringify(b.value));
    return fields.join(' ');
  }
  function blockDraft() { return blocks.map(blockLine).join('\n'); }
  function sourceView() {
    const fragment = document.createDocumentFragment();
    const lines = draft.split('\n');
    let depth = 0;
    // Keep a very long comment-only file from producing a massive DOM.
    for (let i = 0; i < Math.min(lines.length, 512); i++) {
      const raw = lines[i].trim();
      const op = raw.split(/\s+/, 1)[0].toUpperCase();
      if (['ELSE','ENDIF','ENDLOOP','ENDFUNC'].includes(op)) depth = Math.max(0, depth - 1);
      const div = elem('div');
      div.dataset.group = group(op);
      const row = elem('span');
      row.style.paddingLeft = Math.min(6,depth) + 'ch';
      row.append(elem('b', '', raw.slice(0, op.length)), document.createTextNode(raw.slice(op.length)));
      div.append(elem('em', '', i+1), row);
      fragment.append(div);
      if (['IF','ELSE','LOOP','FUNC'].includes(op)) depth++;
    }
    if (lines.length > 512) fragment.append(elem('span', '', '…'));
    $('source').replaceChildren(fragment);
    $('ir').textContent = program ? program.ir.code.map((row, pc) =>
      String(pc).padStart(3, '0') + '  ' + JSON.stringify(row)).join('\n') : '';
    $('position').textContent = program ? program.ir.code.length + ' / 256 IR' : '';
    if (isCore()) {
      const n = Math.min(lines.length, 2000);
      $('lineNos').textContent = Array.from({length:n}, (_,i) => i+1).join('\n');
      $('lineNos').scrollTop = $('editor').scrollTop;
    }
  }
  function displayState(focus = false) {
    const s = terminal.snapshot();
    const output = s.output.join('\n');
    $('output').textContent = output;
    $('output').classList.toggle('long', s.output.length > 1 || output.length > 12);
    $('stepCount').textContent = s.steps ? t.steps + ' · ' + s.steps : '';
    $('registers').replaceChildren();
    for (const [name, val] of Object.entries(s.variables)) {
      const row = elem('div','var');
      const v = elem('span','',JSON.stringify(val));
      v.title = v.textContent;
      row.append(elem('span','',name), v);
      $('registers').append(row);
    }
    all('#workspace article').forEach((e,i) => {
      const current = !s.done && i === s.location?.block;
      e.classList.toggle('current',current);
      e.classList.toggle('bad', !isCore() && i + 1 === issue?.line);
      if (focus && current) e.scrollIntoView({block:'nearest'});
    });
    all('#source div').forEach((e,i) => e.classList.toggle('active', !s.done && i+1 === s.location?.line));
    if (issue) report(message(issue), true);
    else if (s.error) report(s.error, true);
    else if (s.done) report('OK');
    else if (s.last) report(t.line + ' ' + s.location.line + ' · ' + s.last.op);
    else report(t.ready);
    $('step').disabled = Boolean(issue);
    $('run').disabled = Boolean(issue);
    $('save').disabled = $('buildApp').disabled = Boolean(issue);
    $('export').disabled = $('getCode').disabled = Boolean(issue);
    if (isSplit() && !issue && !s.done && s.location) {
      if (focus) flow.reveal(s.location.line,true);
      else flow.mark(s.location.line,true);
      return;
    }
    if (focus && isCore() && !s.done && s.location) {
      const before = draft.split('\n').slice(0,s.location.line-1).join('\n');
      const start = before.length ? before.length + 1 : 0;
      const end = draft.indexOf('\n',start);
      $('editor').focus();
      $('editor').setSelectionRange(start,end === -1 ? draft.length : end);
      $('editor').scrollTop = Math.max(0, (s.location.line-4)*26);
    }
  }
  function refresh(rewind = false) {
    terminal.setSource(draft, false);
    if (rewind) terminal.execute('reset');
    program = issue = null;
    try {
      if (!isCore()) {
        blocks.forEach((b,i) => {
          if (hasName(b.op) && !KUBIXVM.isName(b.key)) {
            throw Object.assign(Error('Invalid name'), {line:i+1});
          }
        });
      }
      program = K.compileText(draft);
    } catch (e) { issue = e; }
    selectExample();
    sourceView();
    if (isSplit()) flow.update(draft,program,issue);
    displayState();
  }
  function execute(cmd) {
    if (issue) { report(message(issue), true); return; }
    try {
      if (cmd === 'step' && terminal.snapshot().done) terminal.execute('reset');
      terminal.execute(cmd);
      displayState(true);
    } catch (e) { displayState(); report(message(e), true); }
  }
  function editDone(index) {
    draft = blockDraft();
    example = 0;
    target = null;
    scrollTo = index;
    render(true);
  }
  function loadSource(text, id = 0) {
    const next = K.parse(text);
    remember();
    example = id;
    blocks = next;
    draft = isCore() ? text : K.source(next);
    target = null;
    $('lastCmd').textContent = '';
    $('board').scrollTop = 0;
    render(true);
  }
  function defaultBlock(op) {
    const b = {op};
    if (hasName(op)) {
      const fn = blocks.find(x => x.op === 'FUNC');
      b.key = op === 'CALL' ? (fn?.key || 'inc') : op === 'FUNC' ? 'inc' : 'x';
    }
    if (hasValue(op)) b.value = op === 'SET' ? 10 : op === 'LOOP' ? 3 : 1;
    return b;
  }
  function insert(op, at) {
    if (isCore() || !K.commands.slice(2).includes(op)) return;
    const items = [defaultBlock(op)];
    const pair = mode === 'EASY' && (op === 'LOOP' || op === 'IF');
    if (pair) items.push({op:'END' + op});
    if (blocks.length + items.length > K.limits.blocks) { report(t.max,true); return; }
    const index = Math.max(1, Math.min(at ?? target ?? blocks.length - 1, blocks.length - 1));
    remember();
    blocks.splice(index, 0, ...items);
    $('library').classList.remove('shown');
    editDone(index);
    echo(items.map(blockLine).join('\n'));
    if (pair) {
      target = index + 1;
      $('workspace').children[target]?.classList.add('drop');
    }
  }
  function move(i, j) {
    if (i === j || !Number.isInteger(i) || !Number.isInteger(j) ||
        i <= 0 || j <= 0 || Math.max(i,j) >= blocks.length - 1) return;
    remember();
    const item = blocks.splice(i,1)[0];
    blocks.splice(j,0,item);
    editDone(j);
    echo(blockLine(item));
  }
  function actionButton(text, title, handler) {
    const b = elem('button','',text);
    setTip(b,title);
    b.onclick = handler;
    return b;
  }
  function drag(el, data) {
    el.draggable = true;
    el.ondragstart = e => {
      if (e.target instanceof HTMLInputElement) { e.preventDefault(); return; }
      dragged = data;
      e.dataTransfer.setData('text/plain', data.op || String(data.from));
      e.dataTransfer.effectAllowed = 'copyMove';
    };
    el.ondragend = () => {
      dragged = null;
      all('article.drop').forEach(e => e.classList.remove('drop'));
    };
  }
  function palette() {
    $('palette').replaceChildren();
    groups.forEach((ops, i) => {
      const selected = ops.filter(op => mode !== 'EASY' || ['SET','ADD','PRINT','IF','LOOP'].includes(op));
      if (!selected.length) return;
      $('palette').append(elem('h3','',t.groups[i]));
      for (const op of selected) {
        const b = actionButton('',op + ' · ' + label(op), () => insert(op));
        b.dataset.op = op;
        b.dataset.group = group(op);
        b.append(elem('span','glyph',signs[op]),elem('span','paleLabel',label(op)),
          elem('span','paleCode',op));
        drag(b, {op});
        $('palette').append(b);
      }
    });
    $('easyInfo').hidden = mode !== 'EASY';
  }
  function field(b, isKey) {
    const input = elem('input', isKey ? 'key' : 'value');
    input.value = isKey ? b.key : b.raw ?? JSON.stringify(b.value);
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.maxLength = isKey ? 32 : 6146;
    setTip(input, isKey ? (['FUNC','CALL'].includes(b.op) ? t.fn : t.variable) :
      (b.op === 'LOOP' ? t.count : t.value));
    let recorded = false;
    input.onblur = () => { recorded = false; };
    input.oninput = () => {
      if (!recorded) { remember(); recorded = true; }
      if (isKey) b.key = input.value;
      else b.raw = input.value;
      draft = blockDraft();
      example = 0;
      refresh(true);
    };
    return input;
  }
  function workspace() {
    const fragment = document.createDocumentFragment();
    let depth = 0;
    blocks.forEach((b,i) => {
      const op = b.op;
      const a = elem('article');
      a.dataset.op = op;
      a.dataset.group = group(op);
      if (['ENDIF','ELSE','ENDLOOP','ENDFUNC'].includes(op)) depth = Math.max(0,depth-1);
      a.style.setProperty('--depth',depth);
      if (['IF','ELSE','LOOP','FUNC'].includes(op)) depth++;
      const row = elem('div','blocksRow');
      const heading = elem('div','blockLabel');
      heading.append(elem('strong','',op),elem('small','',label(op)));
      a.append(elem('span','num',String(i+1).padStart(2,'0')),row);
      row.append(heading);
      if (i > 0 && i < blocks.length - 1) {
        drag(a, {from:i});
        row.prepend(elem('span','grab'));
        const fields = elem('div','fields');
        if (hasName(op)) fields.append(field(b,true));
        if (hasValue(op)) {
          if (hasName(op)) fields.append(elem('span','',op === 'ADD' ? '+' : op === 'IF' ? '==' : '='));
          fields.append(field(b,false));
        }
        row.append(fields);
        const controls = elem('div','rowTools');
        const up = actionButton('↑',t.up,()=>move(i,i-1));
        const down = actionButton('↓',t.down,()=>move(i,i+1));
        up.disabled = i === 1;
        down.disabled = i === blocks.length - 2;
        controls.append(up,down,actionButton('×',t.remove,()=>{
          remember();
          blocks.splice(i,1);
          editDone();
          echo('remove '+(i+1));
        }));
        row.append(controls);
      }
      a.ondragover = e => {
        if (!dragged) return;
        e.preventDefault();
        a.classList.add('drop');
      };
      a.ondragleave = e => {
        if (!a.contains(e.relatedTarget)) a.classList.remove('drop');
      };
      a.ondrop = e => {
        e.preventDefault();
        const data = dragged;
        dragged = null;
        a.classList.remove('drop');
        if (data?.op) insert(data.op, i);
        else if (Number.isInteger(data?.from)) move(data.from,Math.max(1, Math.min(i,blocks.length-2)));
      };
      fragment.append(a);
    });
    $('workspace').replaceChildren(fragment);
    if (scrollTo != null && !isFull()) $('workspace').children[scrollTo]?.scrollIntoView({block:'nearest'});
    scrollTo = null;
  }
  function render(rewind = false) {
    document.body.dataset.mode = mode;
    all('#modes button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.mode === mode));
    $('flow').hidden = $('swap').hidden = !isSplit();
    $('library').classList.remove('shown');
    $('echo').hidden = isOpen() || !$('lastCmd').textContent;
    $('workspace').hidden = isCore();
    $('textPanel').hidden = !isCore();
    if (isCore()) {
      if ($('editor').value !== draft) $('editor').value = draft;
    } else workspace();
    palette();
    refresh(rewind);
  }
  function changeMode(to) {
    if (isCore() && !['CORE','SPLIT'].includes(to)) {
      if (issue) { report(t.need + ' · ' + message(issue),true); return; }
      const canonical = K.source(program.blocks);
      if (draft !== canonical) remember();
      blocks = program.blocks;
      draft = canonical;
    }
    target = null;
    mode = to;
    render();
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link = elem('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 1500);
  }
  setupBuild({$,download,get:()=>({draft,program,lang:lang(),website:example===6})});
  function save(asProject) {
    try {
      if (issue) throw issue;
      if (asProject) download('project.kbx.json',KUBIXProject.encode(program.blocks));
      else download('program.kbx',draft);
    } catch (e) { report(message(e), true); }
  }
  $('file').onchange = async () => {
    const file = $('file').files[0];
    if (!file) return;
    try {
      if (file.size > K.limits.input * 4) throw Error(t.size);
      const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if (/\.json$/i.test(file.name) || text.trimStart().startsWith('{')) {
        loadSource(K.source(KUBIXProject.decode(text)));
      } else {
        const normalized = text.replace(/\r\n?/g,'\n');
        K.compileText(normalized);
        loadSource(normalized);
      }
      if (isOpen()) appendLog(file.name + ' · OK');
    } catch (e) {
      report(message(e),true);
      if (isOpen()) appendLog(message(e),'error');
    } finally { $('file').value = ''; }
  };

  function setOpen(open) {
    $('termHistory').hidden = !open;
    $('echo').hidden = open || !$('lastCmd').textContent;
    $('toggleTerm').setAttribute('aria-expanded',open);
    $('chev').textContent = open ? '⌄' : '⌃';
    if (open) $('termHistory').scrollTop = $('termHistory').scrollHeight;
  }
  function full(open) {
    document.body.classList.toggle('cmdOnly',open);
    setTip($('expand'),open ? t.collapse : t.expand);
    $('expand').textContent = open ? '⤡' : '⤢';
    setOpen(open);
    if (open) {
      if (!$('termHistory').childElementCount) {
        appendLog('KUBIX CMD   ' + K.version + '   /   001VP\n' +
          KUBIX_LICENSE.split('\n')[0] + '\n\n' + t.intro);
      }
      $('command').focus();
    }
    if (!open && location.hash === '#cmd') location.hash = '';
  }
  function appendLog(text, cls = '') {
    const log = $('termHistory');
    const value = text.length > 32768 ? text.slice(0,32768) + '\n…' : text;
    log.append(elem('pre', cls, value));
    while (log.childElementCount > 100) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function echo(note) {
    appendLog('kubix > '+note,'cmd');
    $('lastCmd').textContent = note;
    $('echo').hidden = false;
    if (!isFull()) setOpen(false);
    window.dispatchEvent(new Event('kubixedit'));
  }
  function command(text) {
    const line = text.trim();
    if (!line) return;
    inputHistory.push(line);
    if (inputHistory.length > 80) inputHistory.shift();
    historyIndex = inputHistory.length;
    $('command').value = '';
    setOpen(true);
    appendLog('kubix > ' + line,'cmd');
    const cmd = line.toLowerCase();
    if (cmd === 'clear') { $('termHistory').replaceChildren(); $('lastCmd').textContent = ''; return; }
    if (cmd === 'exit') { full(false); setOpen(false); return; }
    if (cmd === 'split' || cmd === 'swap') {
      full(false);
      setOpen(false);
      changeMode('SPLIT');
      if (cmd === 'swap') $('swap').click();
      return;
    }
    if (cmd === 'load') { $('file').click(); return; }
    if (cmd === 'save' || cmd === 'export') {
      if (issue) appendLog(message(issue),'error');
      else save(cmd === 'save');
      return;
    }
    if (cmd === 'undo') {
      if (undo.length) restore(undo, redo);
      else appendLog('Nothing to undo','error');
      return;
    }
    try {
      if (issue && /^(run|continue|step|trace|check|ir)(\s|$)/i.test(line)) throw issue;
      const response = terminal.execute(line);
      if (terminal.language() !== lang()) {
        $('lang').value = terminal.language();
        localize();
        render();
      }
      const next = terminal.source();
      if (next !== draft) {
        remember();
        draft = next;
        example = 0;
        if (!isCore()) {
          try {
            blocks = next.split('\n').map((s,i)=>K.parseLine(s,i+1)).filter(Boolean);
          } catch { mode = 'CORE'; }
        }
        render();
        if (isSplit() && program && !isFull()) flow.reveal(program.lines.at(-2),false);
      } else displayState();
      appendLog(response);
    } catch (e) {
      appendLog(message(e),'error');
      displayState();
    }
    $('command').focus();
  }
  $('command').onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); command($('command').value); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      historyIndex = Math.max(0,Math.min(inputHistory.length,historyIndex + (e.key === 'ArrowUp' ? -1 : 1)));
      $('command').value = inputHistory[historyIndex] ?? '';
    }
  };
  $('editor').oninput = () => {
    remember();
    draft = $('editor').value;
    example = 0;
    refresh(true);
    if (isSplit()) flow.caret();
  };
  $('editor').onscroll = () => $('lineNos').scrollTop = $('editor').scrollTop;
  $('editor').maxLength = K.limits.input;
  $('lang').onchange = () => { localize(); render(); };
  $('examples').onchange = () => {
    const n = Number($('examples').value);
    loadSource(demos[n],n);
  };
  all('#modes button').forEach(b => b.onclick = () => changeMode(b.dataset.mode));
  all('.tabs [data-tab]').forEach(b => b.onclick = () => {
    all('.tabs [data-tab]').forEach(btn => {
      btn.setAttribute('aria-pressed',btn === b);
      $(btn.dataset.tab).hidden = b !== btn;
    });
  });
  all('[data-command]').forEach(b => b.onclick = () => command(b.dataset.command));
  listen('new',()=>loadSource(demos[0]));
  listen('undo',()=>restore(undo,redo));
  listen('redo',()=>restore(redo,undo));
  listen('load',()=>$('file').click());
  listen('save',()=>save(true));
  listen('export',()=>save(false));
  listen('getCode',()=>save(false));
  listen('swap',()=>{
    const swapped = document.body.classList.toggle('reversed');
    $('swap').setAttribute('aria-pressed',swapped);
  });
  listen('run',()=>execute('run'));
  listen('step',()=>execute('step'));
  listen('reset',()=>execute('reset'));
  listen('openBlocks',()=>$('library').classList.add('shown'));
  listen('hideBlocks',()=>$('library').classList.remove('shown'));
  listen('license',()=>$('terms').showModal());
  listen('closeTerms',()=>$('terms').close());
  listen('toggleTerm',()=>isFull()?full(false):setOpen(!isOpen()));
  listen('expand',()=>full(!isFull()));
  listen('enter',()=>command($('command').value));
  document.addEventListener('click',e=>{
    if (compact() && !e.target.closest('#openBlocks,#library')) $('library').classList.remove('shown');
  });
  document.addEventListener('keydown',e=>{
    if ($('terms').open || $('builder').open) return;
    if (e.key === 'Escape') {
      $('library').classList.remove('shown');
      if (isFull()) full(false);
      else setOpen(false);
    }
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'Enter') { e.preventDefault(); execute('run'); }
      if (e.key.toLowerCase() === 's') { e.preventDefault(); save(true); }
      if (e.key === '\x60') { e.preventDefault(); full(!isFull()); }
      if (e.key.toLowerCase() === 'z' && !e.target.closest('input,textarea')) {
        e.preventDefault();
        if (e.shiftKey) restore(redo,undo);
        else restore(undo,redo);
      }
    }
  });
  localize();
  render(true);
  if (location.hash === '#cmd') { loadSource(demos[0]); full(true); }
  else execute('run');
  pairStudio({
    read:()=>draft,valid:()=>!issue,
    receive:source=>{
      if (source===draft) return;
      remember();
      draft=source;
      example=0;
      mode='SPLIT';
      render(true);
    },
    status:key=>{
      if ($('syncState').textContent!==t[key]) $('syncState').textContent=t[key];
      $('syncState').classList.toggle('error',key!=='paired');
    }
  });
})();
