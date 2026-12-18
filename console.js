// The same KUBIX command language in Studio and the CLI.
// All file operations are handled explicitly by the host.
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./core') : root.KUBIX;
  const EMPTY = 'START\nEND';
  const DEMO = 'START\nSET x 10\nLOOP 3\nADD x 5\nPRINT x\nENDLOOP\nEND';
  const help = [
    'KUBIX CMD ' + K.version + '  |  001VP',
    'demo            Load and run the counter example',
    'new             Start an empty program',
    'SET x 10        Insert a block before END',
    'ADD x 5         Add to x',
    'PRINT x         Print x when you run the program',
    'list            Show numbered source',
    'replace 2 SET x 9   Replace line 2',
    'remove 2        Remove line 2',
    'undo            Undo the last console edit',
    'check / ir      Validate or display intermediate code',
    'run / trace     Run from the beginning, optionally with a trace',
    'step [1..100]   Execute one or more instructions',
    'vars / reset    Inspect variables or rewind execution',
    'continue        Finish a paused run',
    'load / save     Open or save a local project',
    'export          Save the source as a .kbx file',
    'license / version / clear / exit',
    'Type help blocks for the language reference.'
  ].join('\n');
  const blockHelp = [
    'START ... END     Program boundaries are added automatically in CMD.',
    'SET n 1           Integers or double-quoted text, e.g. SET s "Hello"',
    'ADD n 2           Integer addition',
    'PRINT n           Print a variable',
    'IF n 3 / ELSE / ENDIF   Compare values of the same type',
    'LOOP 5 / ENDLOOP        Repeat a block 1 to 100 times',
    'FUNC inc / ENDFUNC      Define a top-level function',
    'CALL inc                Expand a function at its call site'
  ].join('\n');

  const guides = {
    RU: [
      'demo          Загрузить и запустить пример со счётчиком',
      'new           Начать пустую программу',
      'SET x 10      Задать значение x',
      'ADD x 5       Прибавить к x число 5',
      'PRINT x       Вывести x при запуске',
      'list          Показать программу с номерами строк',
      'replace 2 SET x 9    Изменить строку 2',
      'remove 2 / undo      Удалить строку 2 или отменить правку',
      'check / ir    Проверить программу или показать инструкции VM',
      'run / trace   Запустить с начала или показать каждый шаг',
      'step 2        Выполнить два шага. По умолчанию один, максимум 100',
      'vars          Посмотреть переменные',
      'continue      Продолжить выполнение до конца',
      'reset         Вернуться к началу программы',
      'license       Показать условия лицензии',
      'clear / exit  Очистить консоль или выйти',
      'lang ru / lang ua / lang en    Язык справки',
      'help blocks   Справка по блокам'
    ],
    UA: [
      'demo          Завантажити і запустити приклад із лічильником',
      'new           Почати порожню програму',
      'SET x 10      Задати значення x',
      'ADD x 5       Додати до x число 5',
      'PRINT x       Вивести x під час запуску',
      'list          Показати програму з номерами рядків',
      'replace 2 SET x 9    Змінити рядок 2',
      'remove 2 / undo      Видалити рядок 2 або скасувати зміну',
      'check / ir    Перевірити програму або показати інструкції VM',
      'run / trace   Запустити з початку або показати кожний крок',
      'step 2        Виконати два кроки. Типово один, щонайбільше 100',
      'vars          Переглянути змінні',
      'continue      Продовжити виконання до кінця',
      'reset         Повернутися на початок програми',
      'license       Показати умови ліцензії',
      'clear / exit  Очистити консоль або вийти',
      'lang ru / lang ua / lang en    Мова довідки',
      'help blocks   Довідка про блоки'
    ]
  };
  const blockGuides = {
    RU: [
      'START … END       Начало и конец. CMD добавляет их сам',
      'SET n 1           Целое число или текст в кавычках, например SET s "Привет"',
      'ADD n 2           Прибавить 2 к числу n',
      'PRINT n           Показать значение переменной n',
      'IF n 3 / ELSE / ENDIF   Действия для n = 3 и для остальных случаев',
      'LOOP 5 / ENDLOOP        Повторить действия 5 раз',
      'FUNC inc / ENDFUNC      Объявить функцию inc',
      'CALL inc                Вызвать функцию inc'
    ],
    UA: [
      'START … END       Початок і кінець. CMD додає їх автоматично',
      'SET n 1           Ціле число або текст у лапках, наприклад SET s "Привіт"',
      'ADD n 2           Додати 2 до числа n',
      'PRINT n           Показати значення змінної n',
      'IF n 3 / ELSE / ENDIF   Дії для n = 3 та для інших випадків',
      'LOOP 5 / ENDLOOP        Повторити дії 5 разів',
      'FUNC inc / ENDFUNC      Оголосити функцію inc',
      'CALL inc                Викликати функцію inc'
    ]
  };
  function guide(lang, blocks, browser) {
    if (blocks) return blockGuides[lang]?.join('\n') ?? blockHelp;
    const fileHelp = browser
      ? 'load  ·  save  ·  export'
      : 'load lesson.kbx  ·  save lesson.json  ·  export lesson.kbx';
    const text = guides[lang] ? ['KUBIX CMD ' + K.version + '  |  001VP', ...guides[lang]].join('\n')
      : help + '\nlang ru / lang ua / lang en   Help language';
    const view = ({
      RU:'split / swap   Блоки и код / поменять стороны',
      UA:'split / swap   Блоки та код / поміняти сторони',
      EN:'split / swap   Show blocks and code / swap sides'
    })[lang];
    const local = browser ? '' : '\nstudio  ·  Studio + CMD    |    plain  ·  CMD';
    return text + '\n' + view + local + '\n\n' + fileHelp;
  }

  function describe(event, locations) {
    const loc = locations[event.pc];
    const origin = loc ? 'L' + loc.line + (loc.call ? ' (CALL L' + loc.call + ')' : '') : 'IR ' + event.pc;
    let text = '#' + event.steps + '  ' + origin + '  ' + event.op;
    if (event.write) text += '  ' + event.write[0] + ' = ' + JSON.stringify(event.write[1]);
    if (event.print !== undefined) text += '  ' + JSON.stringify(event.print);
    return text;
  }

  function create({source = EMPTY, license = '', language = 'EN', browser = false} = {}) {
    let lang = 'EN';
    function setLanguage(value) {
      const choice = String(value).toUpperCase();
      if (!['RU','UA','EN'].includes(choice)) throw Error('lang ru | ua | en');
      lang = choice;
    }
    setLanguage(language);
    let draft = source, history = [], program, vm, event;
    function rewind() {
      program = vm = event = null;
    }
    rewind();
    function change(next, keepHistory = true) {
      if (next.length > K.limits.input) throw Error('Source size limit');
      if (!keepHistory) history = [];
      if (next === draft) return;
      if (keepHistory) {
        history.push(draft);
        if (history.length > 32) history.shift();
      }
      draft = next;
      rewind();
    }
    function getProgram() {
      if (!program) program = K.compileText(draft);
      return program;
    }
    function snapshot() {
      const state = vm?.snapshot() ?? {pc: 0, steps: 0, done: false, variables: {}, output: []};
      return {...state, last: event, location: program?.locations[event?.pc] ?? null};
    }
    function advance(count, trace) {
      const p = getProgram();
      if (!vm) vm = K.createVM(p.ir);
      const notes = [];
      try {
        for (let i = 0; i < count; i++) {
          const next = vm.step();
          if (!next) break;
          event = next;
          if (trace) notes.push(describe(event, p.locations));
          if (event.done) break;
        }
      } catch (err) {
        const loc = p.locations[err.pc];
        if (loc) {
          err.line = loc.line;
          err.reason = err.message;
          err.message = 'Line ' + loc.line + ': ' + err.message;
        }
        throw err;
      }
      const s = snapshot();
      if (trace) {
        if (s.done) notes.push('END  ·  ' + s.steps + ' steps');
        return notes.join('\n');
      }
      return s.output.length ? s.output.join('\n') : 'OK';
    }
    function execute(input) {
      const text = input.trim();
      if (!text) return '';
      if (text.length > K.limits.input) throw Error('Source size limit');
      const [first, ...words] = text.split(/\s+/);
      const cmd = first.toLowerCase();
      const arg = text.slice(first.length).trim();
      const sourceRows = () => draft.split(/\r\n?|\n/);
      const exact = () => { if (arg) throw Error('Unexpected argument'); };
      if (cmd === 'help' || cmd === '?') return guide(lang, arg.toLowerCase() === 'blocks', browser);
      if (cmd === 'lang') { setLanguage(arg); return guide(lang, false, browser); }
      if (cmd === 'version') return 'KUBIX CMD ' + K.version;
      if (cmd === 'license') return license.trim();
      if (cmd === 'new') { exact(); change(EMPTY); return 'OK'; }
      if (cmd === 'demo') { exact(); change(DEMO); rewind(); return advance(Infinity, false); }
      if (cmd === 'list') return sourceRows().map((s, i) => (i+1) + '  ' + s).join('\n');
      if (cmd === 'check') { exact(); return 'OK  ·  ' + getProgram().ir.code.length + ' instructions'; }
      if (cmd === 'ir') { exact(); return JSON.stringify(getProgram().ir, null, 2); }
      if (cmd === 'reset') { exact(); rewind(); return 'OK'; }
      if (cmd === 'vars') { exact(); return JSON.stringify(snapshot().variables, null, 2); }
      if (cmd === 'run' || cmd === 'trace' || cmd === 'continue') {
        exact();
        if (cmd !== 'continue') rewind();
        return advance(Infinity, cmd === 'trace');
      }
      if (cmd === 'step') {
        if (arg && (!/^[1-9]\d{0,2}$/.test(arg) || Number(arg) > 100)) throw Error('step 1..100');
        return advance(Number(arg || 1), true);
      }
      if (cmd === 'undo') {
        if (!history.length) throw Error('Nothing to undo');
        draft = history.pop();
        rewind();
        return 'OK';
      }
      const rows = sourceRows();
      const used = rows.map((s,i)=>s.trim() && !s.trim().startsWith('#') ? i : -1).filter(i=>i>=0);
      const end = used.at(-1);
      if (cmd === 'replace' || cmd === 'remove') {
        const n = Number(words[0]);
        if (!Number.isSafeInteger(n) || n <= used[0]+1 || n > end || end===undefined) throw Error('Choose an inner line');
        if (cmd === 'remove') {
          if (words.length !== 1) throw Error('remove LINE');
          rows.splice(n - 1, 1);
        } else {
          const block = K.parseLine(arg.slice(words[0].length).trim(), n);
          if (!block || ['START','END'].includes(block.op)) throw Error('Choose an inner block');
          rows[n - 1] = rows[n-1].match(/^\s*/)[0]+K.formatBlock(block);
        }
      } else {
        const b = K.parseLine(text, rows.length);
        if (!b) return '';
        if (b.op === 'START') { change(EMPTY); return 'START'; }
        if (b.op === 'END') { getProgram(); return 'END'; }
        if (used.length >= K.limits.blocks) throw Error('Block count');
        rows.splice(end ?? rows.length, 0, K.formatBlock(b));
      }
      change(rows.join('\n'));
      return 'OK';
    }
    return Object.freeze({execute, snapshot, setLanguage, language: () => lang, setSource: change, source: () => draft});
  }

  const api = Object.freeze({create, help, guide, describe, DEMO});
  if (typeof module !== 'undefined') module.exports = api;
  else root.KUBIXConsole = api;
})(globalThis);
