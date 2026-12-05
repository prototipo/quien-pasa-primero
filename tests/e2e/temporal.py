from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for size in [{'width':1280,'height':1000},{'width':390,'height':844}]:
        page=browser.new_page(viewport=size)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click()
        original=page.locator('#network-drawing').inner_html()
        page.locator('#network-menu summary').click();page.locator('#network-temporal').click()
        expect(page.locator('#temporal-dialog')).to_be_visible()
        page.locator('#temporal-example').click();page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('[data-temporal-car]')).to_have_count(2)
        page.locator('#temporal-mode').select_option('alternating')
        expect(page.locator('#temporal-green-field')).to_be_visible()
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-add').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(5)
        page.locator('[data-remove-arrival=E]').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(4)
        page.locator('#temporal-play').click();expect(page.locator('#temporal-clock')).to_have_text('1 s',timeout=3000);page.locator('#temporal-play').click()
        page.locator('#temporal-reset').click();expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-close').click();expect(page.locator('#temporal-dialog')).to_be_hidden()
        assert page.locator('#network-drawing').inner_html()==original
        assert not errors,errors
        page.close()
    browser.close()
print('Temporal editor desktop and mobile: OK')
