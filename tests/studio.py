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
    p.click('#run')
    check('default run', p.inner_text('#output') == '15')
    p.locator('#palette button').nth(1).click()
    check('click to insert', p.locator('#workspace article').count() == 6)
    p.select_option('#examples','1')
    p.locator('#palette button').nth(1).drag_to(p.locator('#workspace article').nth(3))
    p.click('#run')
    check('drag to insert', p.inner_text('#output') == '16')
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
    check('console exit keeps blocks', p.is_visible('#workspace') and p.inner_text('#output')=='42')


def layouts(p):
    p.goto(SITE)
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


def main(suites):
    with sync_playwright() as pw:
        options = {}
        if os.environ.get('CHROMIUM_PATH'):
            options['executable_path'] = os.environ['CHROMIUM_PATH']
        browser = pw.chromium.launch(**options)
        p = browser.new_page(accept_downloads=True, viewport=dict(width=1440, height=900))
        p.set_default_timeout(5000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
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
    main([layouts,base,functions,studio])
