from pathlib import Path
import os, shutil, json
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for size in [{'width':1280,'height':1000},{'width':390,'height':844}]:
        page=browser.new_page(viewport=size); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click()
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-users.json'))
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-arrivals tr')).to_have_count(9)
        expect(page.locator('[data-arrival=B][data-field=kind]')).to_have_value('ped')
        expect(page.locator('#temporal-drawing [data-crossing]')).to_have_count(2)
        page.locator('#temporal-step').click();expect(page.locator('[data-temporal-car=B] .pedestrian-symbol')).to_have_count(1)
        expect(page.locator('[data-temporal-car=A] .truck-symbol')).to_have_count(1)
        expect(page.locator('#temporal-queues')).to_contain_text('Paso Norte')
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==6
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'mixed.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('0 s');assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#temporal-mode').select_option('alternating');expect(page.locator('#temporal-error')).to_contain_text('sin semáforos');expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('#temporal-mode').select_option('fixed');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('[data-arrival=B][data-field=kind]').select_option('moto');expect(page.locator('#temporal-drawing [data-crossing]')).to_have_count(1)
        page.locator('#network-preset').select_option('temporal-example-users');expect(page.locator('[data-arrival=B][data-field=kind]')).to_have_value('ped')
        # Regression: selecting a road type keeps the matching list of users.
        page.locator('#network-preset').select_option('temporal-example-corridor');assert page.locator('[data-arrival=A][data-field=kind] option').count()==3
        page.locator('#network-preset').select_option('temporal-example-round');assert page.locator('[data-arrival=A][data-field=kind] option').count()==4
        assert not errors,errors;page.close()
    browser.close()
print('Mixed temporal participants: desktop/mobile, rendering, selector, replay and restrictions OK')
