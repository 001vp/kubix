from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'],timeout=15000)
 page=b.new_page(accept_downloads=True);page.set_content(Path('index.html').read_text());page.click('#run');assert page.locator('#output').inner_text()=='15'
 page.locator('#palette button').nth(1).click();page.click('#run');assert page.locator('#workspace article').count()==6
 page.click('#demo');page.locator('#palette button').nth(1).drag_to(page.locator('#workspace article').nth(3));page.click('#run');assert page.locator('#output').inner_text()=='16'
 with page.expect_download() as d: page.click('#save')
 path=d.value.path();page.click('#demo');page.locator('#file').set_input_files(str(path));page.wait_for_function("document.querySelectorAll('#workspace article').length===6");page.click('#run');assert page.locator('#output').inner_text()=='16'
 with page.expect_download() as d: page.click('#export')
 assert 'ADD x 1' in Path(d.value.path()).read_text()
 page.locator('#file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'});page.wait_for_function("document.querySelector('#status').textContent==='Invalid project'");assert page.locator('#workspace article').count()==6
 page.select_option('#lang','UA');assert page.locator('#save').inner_text()=='Зберегти проєкт';b.close();print('7 browser scenarios passed')
