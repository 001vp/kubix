"""Run on real local files with Playwright Chromium. No web server needed."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SITE = (ROOT / 'index.html').as_uri()
OUT = ROOT / 'qa-output'
OUT.mkdir(exist_ok=True)
checks = []
errors = []


def check(name, result):
    assert result, name
    print('PASS', name, flush=True)
    checks.append(name)


def screenshot(p, name):
    p.screenshot(path=str(OUT / (name + '.png')), full_page=True)


def load(p, name, content):
    p.locator('#file').set_input_files(dict(name=name, mimeType='text/plain', buffer=content.encode()))


def send(p, command):
    p.fill('#command', command)
    p.press('#command', 'Enter')


def base(p):
    p.goto(SITE)
    p.click('#modes [data-mode=PRO]')
    p.select_option('#examples','1')
    p.click('#run')
    check('default run', p.inner_text('#output') == '15')
    p.locator('#palette button').nth(1).click()
    check('click to insert', p.locator('#workspace article').count() == 6)
    p.select_option('#examples','1')
    p.locator('#palette button').nth(1).drag_to(p.locator('#workspace article').nth(3))
    p.click('#run')
    check('drag to insert', p.inner_text('#output') == '16')
    check('Pro drag echoes command', p.is_visible('#echo') and p.inner_text('#lastCmd')=='ADD x 1')
    with p.expect_download() as download:
        p.click('#save')
    data = Path(download.value.path()).read_bytes()
    parsed = json.loads(data)
    p.select_option('#examples','1')
    load(p, 'counter.kbx.json', data.decode())
    expect(p.locator('#workspace article')).to_have_count(6)
    p.click('#run')
    check('save and restore', parsed['format']=='KUBIX-STUDIO' and p.inner_text('#output')=='16')
    with p.expect_download() as download:
        p.click('#export')
    check('source download', 'ADD x 1' in Path(download.value.path()).read_text())
    p.select_option('#lang', 'EN')
    load(p, 'bad.json', '{}')
    expect(p.locator('#status')).to_have_text('Invalid project')
    check('invalid upload preserves program', p.locator('#workspace article').count()==6)
    p.select_option('#lang','UA')
    check('Ukrainian labels', p.inner_text('#save')=='Зберегти проєкт')


def functions(p):
    p.goto(SITE)
    p.click('#modes [data-mode=PRO]')
    p.select_option('#examples','1')
    for op in ['FUNC','ADD','ENDFUNC','CALL']:
        p.click('#palette [data-op="'+op+'"]')
    p.click('#run')
    check('function palette', p.inner_text('#status')=='OK' and p.inner_text('#output')=='15'
          and 'CALL inc' in p.inner_text('#source'))
    p.select_option('#lang','UA')
    uk = 'Функція' in p.inner_text('#palette')
    p.select_option('#lang','EN')
    check('localized function labels', uk and 'Call function' in p.inner_text('#palette'))
    blocks=[{'op':'START'},{'op':'FUNC','key':'inc'},{'op':'ADD','key':'x','value':1},{'op':'ENDFUNC'},
            {'op':'SET','key':'x','value':0},{'op':'CALL','key':'inc'},{'op':'CALL','key':'inc'},
            {'op':'PRINT','key':'x'},{'op':'END'}]
    load(p, 'func.json', json.dumps({'format':'MRX-LOGOS-STUDIO','version':1,'blocks':blocks}))
    expect(p.locator('#workspace article')).to_have_count(9)
    p.click('#run')
    check('legacy LOGOS project', p.inner_text('#output')=='2')


def studio(p):
    p.goto(SITE)
    p.click('#modes [data-mode=PRO]')
    p.select_option('#examples','1')
    p.click('#step')
    p.click('#step')
    check('step and inspect', '10' in p.inner_text('#registers') and not p.inner_text('#output')
          and p.locator('article.current').get_attribute('data-op')=='SET')
    p.click('#reset')
    check('reset', not p.inner_text('#registers'))
    p.locator('#workspace article[data-op="ADD"] .value').fill('9')
    p.click('#run')
    check('numeric edit', p.inner_text('#output')=='19')
    p.click('#undo')
    p.click('#run')
    check('undo edit', p.inner_text('#output')=='15')
    p.click('#redo')
    p.click('#run')
    check('redo edit', p.inner_text('#output')=='19')
    p.click('#modes [data-mode=CORE]')
    check('blocks to text', 'ADD x 9' in p.input_value('#editor'))
    p.fill('#editor', 'START\nPRINT missing\nEND')
    p.click('#modes [data-mode=PRO]')
    check('invalid text stays editable', p.is_visible('#editor') and p.is_disabled('#run'))
    p.fill('#editor','START\nSET x 3\nLOOP 2\nADD x 7\nENDLOOP\nPRINT x\nEND')
    p.click('#run')
    check('Core run', p.inner_text('#output')=='17')
    p.click('#modes [data-mode=PRO]')
    p.click('#run')
    check('back to blocks', p.inner_text('#output')=='17' and p.locator('#workspace article').count()==7)
    p.click('#modes [data-mode=EASY]')
    p.click('#new')
    p.click('#palette [data-op=SET]')
    p.click('#palette [data-op=LOOP]')
    check('Easy echoes paired commands',p.inner_text('#lastCmd')=='LOOP 3\nENDLOOP')
    p.click('#palette [data-op=ADD]')
    p.click('#palette [data-op=PRINT]')
    p.click('#run')
    check('Easy paired loop', p.inner_text('#output')=='13')
    p.click('#modes [data-mode=PRO]')
    p.click('.tabs [data-tab=ir]')
    check('IR view', 'LOOP' in p.inner_text('#ir'))
    p.click('.tabs [data-tab=source]')
    load(p, 'greeting.kbx', 'START\nSET s "<b>вітаю</b>"\nPRINT s\nEND')
    expect(p.locator('#workspace article')).to_have_count(4)
    p.click('#run')
    check('literal text import', p.inner_text('#output')=='<b>вітаю</b>' and not p.locator('#output b').count())
    p.select_option('#examples','1')
    p.locator('article[data-op=ADD]').drag_to(p.locator('article[data-op=PRINT]'))
    p.click('#run')
    check('drag to reorder', p.inner_text('#output')=='10')
    p.locator('article[data-op=ADD] .rowTools button').first.click()
    p.click('#run')
    check('button reorder', p.inner_text('#output')=='15')
    send(p,'demo')
    check('CMD drives blocks', p.locator('#workspace article').count()==7 and
          p.inner_text('#output')=='15\n20\n25')
    send(p,'replace 4 ADD x 2')
    send(p,'run')
    check('CMD edits same program', p.inner_text('#output')=='12\n14\n16')
    p.click('#license')
    check('exact license text', p.inner_text('#termsBody').strip()==(ROOT/'LICENSE').read_text().strip())
    p.click('#closeTerms')
    p.goto((ROOT/'KUBIX-CMD.html').as_uri())
    p.wait_for_selector('body.cmdOnly')
    for command in ['SET n 41', 'ADD n 1','PRINT n','step 2','vars','continue']:
        send(p,command)
    check('offline console entry and execution', p.locator('#termHistory pre').last.inner_text()=='42')
    screenshot(p,'cmd')
    send(p, 'lang ua')
    send(p, 'help blocks')
    check('Ukrainian CMD help', 'Початок' in p.locator('#termHistory pre').last.inner_text()
          and p.input_value('#lang')=='UA')
    send(p,'lang ru')
    check('Russian CMD help', 'счётчиком' in p.locator('#termHistory pre').last.inner_text())
    send(p,'lang en')
    check('English CMD help', 'counter' in p.locator('#termHistory pre').last.inner_text())
    send(p,'exit')
    check('console exit keeps blocks', p.locator('#map [data-line]').count()==5 and p.is_visible('#flow') and p.inner_text('#output')=='42')


def layouts(p):
    p.goto(SITE)
    p.click('#modes [data-mode=PRO]')
    p.select_option('#examples','1')
    for width, height, name in [(1440,900,'studio'),(1024,768,'tablet'),(360,800,'mobile')]:
        p.set_viewport_size(dict(width=width,height=height))
        for lang in ['RU','UA','EN']:
            p.select_option('#lang',lang)
            if lang=='RU':
                screenshot(p,name)
            if lang=='EN' and name=='studio':
                screenshot(p,'studio-en')
            info = p.evaluate("""() => ({
                doc: document.documentElement.scrollWidth,
                board: document.querySelector('#board').scrollWidth - document.querySelector('#board').clientWidth,
                buttons: [...document.querySelectorAll('button')].filter(b=>b.clientWidth && b.scrollWidth>b.clientWidth+2).map(b=>b.id || b.innerText)
            })""")
            print(name,lang,info,flush=True)
            check(name+' '+lang+' layout', info['doc']<=width and info['board']<=2 and not info['buttons'])
    p.click('#openBlocks')
    p.click('#palette [data-op=ADD]')
    check('mobile palette', p.locator('article').count()==6 and not p.is_visible('#library'))
    p.click('#modes [data-mode=CORE]')
    p.click('#run')
    check('mobile Core', p.inner_text('#output')=='15')


def split(p):
    p.goto(SITE)
    flow = p.locator('#flow')
    editor = p.locator('#editor')
    check('split default, blocks left and editable source right',
          flow.bounding_box()['x'] < editor.bounding_box()['x'] and editor.is_editable())
    check('branch with choices', p.locator('#map [data-line]').count()==9 and
          p.locator('#map .choice').count()==2 and p.inner_text('#output')=='15')
    screenshot(p,'split')
    p.click('#swap')
    check('swap mirrors the workspace',flow.bounding_box()['x'] > editor.bounding_box()['x'])
    screenshot(p,'swap')
    p.click('#swap')
    p.click('#map [data-op="IF"] .jump')
    check('block selects code',editor.evaluate('e=>e.value.slice(e.selectionStart,e.selectionEnd)')=='IF x 10')
    p.press('#editor','ArrowUp')
    check('caret selects block',p.locator('#map .linked').get_attribute('data-op')=='SET')
    original='# note\nSTART\n\n  SET x 2\nPRINT x\nEND\n'
    editor.fill(original)
    check('comment-aware block line numbers',p.locator('#map [data-op=SET]').get_attribute('data-line')=='4')
    p.fill('#map [data-op=SET] .value','7')
    check('live field to draft',editor.input_value()==original.replace('x 2','x 7'))
    p.click('#run')
    check('run linked edit',p.inner_text('#output')=='7')
    p.click('#undo')
    check('undo field edit',editor.input_value()==original)
    editor.fill('START\nSET x\nEND')
    check('incomplete source freezes previous graph',p.is_visible('#graphNote') and p.is_disabled('#run') and
          p.is_disabled('#parts [data-op=SET]') and p.locator('#map [data-line]').count()==4)
    editor.fill(original)
    p.click('#modes [data-mode=CORE]')
    p.click('#modes [data-mode=SPLIT]')
    check('Core and Split preserve raw text',editor.input_value()==original and p.is_enabled('#run'))
    p.click('#new')
    end=p.locator('#map [data-op=END]')
    for op in ['SET','ADD','PRINT']:
        p.locator('#parts [data-op='+op+']').drag_to(end)
        check('drag '+op+' writes CMD and editor',p.is_visible('#echo') and op in p.inner_text('#lastCmd')
              and op in editor.input_value())
    p.click('#run')
    check('drag and run',p.inner_text('#output')=='11')
    p.locator('#map [data-op=PRINT] .jump').drag_to(p.locator('#map [data-op=ADD]'),target_position={'x':20,'y':4})
    p.click('#run')
    check('drag existing block reorders code',p.inner_text('#output')=='10')
    p.click('#undo')
    p.click('#step')
    p.click('#step')
    check('step highlights both sides',p.locator('#map .linked').get_attribute('data-op')=='SET'
          and 'SET x' in p.inner_text('#ink .linked'))
    p.select_option('#examples','5')
    p.locator('#parts [data-op=ADD]').drag_to(p.locator('#map .choice.no'))
    check('drop on alternate branch', 'ELSE\n  ADD x 1\n  ADD x 1' in editor.input_value())
    screenshot(p,'drop')
    p.click('#deleteBlock')
    check('delete highlighted block',editor.input_value().count('ADD x 1')==1)
    p.select_option('#examples','2')
    check('loop back edge',p.locator('#map svg .repeat').count()==1)
    send(p,'replace 4 ADD x 2')
    check('console to diagram',p.input_value('#map [data-op=ADD] .value')=='2')
    send(p,'split')
    p.click('#buildApp')
    expect(p.frame_locator('#web').locator('#out')).to_have_text('12\n14\n16')
    p.fill('#rate','0.10')
    p.fill('#deploy','5')
    p.fill('#month','2')
    check('calculator',p.inner_text('#total')=='$7.50')
    screenshot(p,'builder')
    p.click('#seeJs')
    check('JavaScript source', 'data.x += 2;' in p.inner_text('#jsPreview'))
    with p.expect_download() as download:
        p.click('#downloadJs')
    check('JS export', 'function kubix()' in Path(download.value.path()).read_text())
    p.click('#dismiss')
    p.select_option('#examples','6')
    p.click('#buildApp')
    expect(p.frame_locator('#web').locator('#title')).to_have_text('Hello, KUBIX!')
    with p.expect_download() as download:
        p.click('#downloadWeb')
    page=p.context.new_page()
    saved = OUT / 'export.html'
    download.value.save_as(str(saved))
    page.goto(saved.as_uri())
    check('standalone website',page.inner_text('#title')=='Hello, KUBIX!' and 'blocks.' in page.inner_text('#out'))
    page.close()
    p.click('#dismiss')
    p.select_option('#examples','5')
    for width,height in [(1280,720),(1024,768),(768,980),(360,800)]:
        p.set_viewport_size(dict(width=width,height=height))
        for lang in ['RU','UA','EN']:
            p.select_option('#lang',lang)
            info=p.evaluate("""() => ({
                width:document.documentElement.scrollWidth,
                height:document.querySelector('#editor').clientHeight,
                canvas:document.querySelector('#flowPort').clientHeight,
                clipped:[...document.querySelectorAll('button')].filter(b=>b.clientWidth && b.scrollWidth>b.clientWidth+2).map(b=>b.id || b.innerText)
            })""")
            if lang=='RU':
                screenshot(p,'split-'+str(width))
            print('split',width,lang,info,flush=True)
            check('split layout '+str(width)+' '+lang,info['width']<=width and info['height']>110 and info['canvas']>225 and not info['clipped'])
    p.click('#new')
    for op in ['SET','LOOP','ADD']:
        p.click('#parts [data-op='+op+']')
    check('touch insertion inside loop','LOOP 3\n  ADD x 1\nENDLOOP' in editor.input_value())


def linked(p):
    import subprocess
    import re
    import threading
    import queue
    proc=subprocess.Popen(['node','cli.js','studio'],cwd=ROOT,stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE,text=True,encoding='utf8')
    output=queue.Queue()
    threading.Thread(target=lambda:[output.put(s.strip()) for s in proc.stdout],daemon=True).start()
    def native(line):
        proc.stdin.write(line+'\n')
        proc.stdin.flush()
    try:
        url=output.get(timeout=5).split()[-1]
        assert re.fullmatch('http://127[.]0[.]0[.]1:[0-9]+/[a-f0-9]+/',url)
        p.goto(url)
        expect(p.locator('#syncState')).to_have_text('CMD подключён')
        p.locator('#parts [data-op=ADD]').drag_to(p.locator('#command'))
        check('drop directly on the CMD input appends a complete line once',
              p.input_value('#command')=='' and p.inner_text('#lastCmd')=='ADD x 1'
              and p.input_value('#editor').endswith('PRINT x\nADD x 1\nEND'))
        check('actual drag echoed in separate CMD',output.get(timeout=6)=='kubix > ADD x 1')
        native('run')
        check('native CMD runs the dragged draft',output.get(timeout=4)=='15')
        native('vars')
        check('dropped ADD changes native variable', [output.get(timeout=3) for _ in range(3)]==['{','"x": 16','}'])
        native('replace 2 SET x 20')
        expect(p.locator('#map [data-op=SET] .value')).to_have_value('20')
        p.click('#run')
        check('native change returns to UI',p.inner_text('#output')=='21')
        p.goto('about:blank')
    finally:
        native('exit')
        proc.wait(timeout=5)


def main(suites):
    with sync_playwright() as pw:
        options = {}
        if os.environ.get('CHROMIUM_PATH'):
            options['executable_path'] = os.environ['CHROMIUM_PATH']
        browser = pw.chromium.launch(**options)
        context = browser.new_context(accept_downloads=True, viewport=dict(width=1440,height=900))
        p = context.new_page()
        p.set_default_timeout(5000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) and not r.url.startswith('http://127.0.0.1:') else None)
        try:
            for suite in suites:
                p.set_viewport_size(dict(width=1440, height=900))
                suite(p)
            check('no JS errors or network requests', not errors)
        except Exception:
            print('Browser errors', errors)
            screenshot(p,'failure')
            raise
        finally:
            browser.close()
    print(len(checks),'browser checks passed')


if __name__=='__main__':
    main([split,linked,layouts,base,functions,studio])
