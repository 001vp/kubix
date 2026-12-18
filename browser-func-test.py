from playwright.sync_api import sync_playwright
from pathlib import Path
import json, re
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();page.set_content(Path('index.html').read_text());
 for op in ['FUNC','ADD','ENDFUNC','CALL']:
  page.locator('#palette button').filter(has_text=re.compile("^"+op+" ·")).click()
 page.click('#run');assert page.locator('#status').inner_text()=='OK';assert page.locator('#output').inner_text()=='15';assert 'CALL x' in page.locator('#source').inner_text()
 page.select_option('#lang','UA');assert 'Функція' in page.locator('#palette').inner_text();page.select_option('#lang','EN');assert 'Call function' in page.locator('#palette').inner_text()
 blocks=[{'op':'START'},{'op':'FUNC','key':'inc'},{'op':'ADD','key':'x','value':1},{'op':'ENDFUNC'},{'op':'SET','key':'x','value':0},{'op':'CALL','key':'inc'},{'op':'CALL','key':'inc'},{'op':'PRINT','key':'x'},{'op':'END'}]
 page.locator('#file').set_input_files({'name':'func.json','mimeType':'application/json','buffer':json.dumps({'format':'MRX-LOGOS-STUDIO','version':1,'blocks':blocks}).encode()});page.wait_for_function("document.querySelectorAll('#workspace article').length===9");page.click('#run');assert page.locator('#output').inner_text()=='2';b.close();print('3 function browser scenarios passed')
