from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright, expect
from editor_navigation import control
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in [1366,390]:
        page=browser.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click();page.locator('#network-preset').select_option('0')
        page.locator('#network-temporal').click();expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#network-editor')).to_be_hidden();expect(page.locator('#network-preset')).to_be_visible();assert page.locator('#temporal-dialog').evaluate('e=>e.tagName')=='SECTION'
        page.locator('#temporal-step').click();page.locator('#temporal-step').click();expect(page.locator('#temporal-clock')).to_have_text('1 s')
        page.locator('#editor-static').click();page.locator('#network-temporal').click();expect(page.locator('#temporal-clock')).to_have_text('1 s')
        page.locator('[data-mode=classic]').click();expect(page.locator('#temporal-dialog')).to_be_hidden();page.locator('[data-mode=editor]').click();expect(page.locator('#temporal-clock')).to_have_text('1 s')
        page.locator('#temporal-edit-infrastructure').click();expect(page.locator('#network-editor')).to_be_visible();expect(page.locator('[data-edit-section=vehicles]')).to_be_hidden();control(page,'[data-net-sign="0"]').select_option('stop');page.locator('#temporal-infrastructure-cancel').click();expect(page.locator('#temporal-clock')).to_have_text('1 s')
        page.locator('#temporal-edit-infrastructure').click();control(page,'[data-net-sign="0"]').select_option('stop');page.locator('#temporal-infrastructure-apply').click();expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar');expect(page.locator('#temporal-arrivals tr')).to_have_count(2)
        page.locator('#temporal-edit-infrastructure').click();control(page,'#network-layout').select_option('round');page.locator('#temporal-infrastructure-apply').click();expect(page.locator('#editor-action-error')).to_contain_text('No se ha aplicado');page.locator('#temporal-infrastructure-cancel').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(2)
        page.locator('#editor-static').click();page.locator('#network-preset').select_option('empty');page.once('dialog',lambda dialog:dialog.dismiss());page.locator('#network-temporal').click();expect(page.locator('#network-editor')).to_be_visible();expect(page.locator('#temporal-recover')).to_be_visible();page.locator('#temporal-recover').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(2)
        page.locator('#editor-static').click();control(page,'#network-layout').select_option('round');page.locator('#network-preset').select_option('empty');page.once('dialog',lambda dialog:dialog.accept());page.locator('#network-temporal').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(0);expect(page.locator('#temporal-step')).to_be_disabled();page.locator('#temporal-add').click();expect(page.locator('#temporal-step')).to_be_enabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Unified editor: preserved state, shared toolbar, transactional infrastructure, rejected changes, recover and empty draft desktop/mobile OK')
