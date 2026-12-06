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
        page.locator('[data-mode=editor]').click(); original=page.locator('#network-drawing').inner_html()
        page.locator('#network-temporal').click()
        page.locator('#network-preset').select_option('temporal-example-round-inner')
        ring=page.locator('[data-arrival=A][data-field=ringLane]')
        expect(page.locator('#temporal-ring-heading')).to_be_visible();expect(ring).to_have_value('inner')
        page.locator('[data-arrival=A][data-field=exit]').select_option('5')
        expect(ring).to_be_disabled();expect(ring).to_have_value('outer')
        page.locator('[data-arrival=A][data-field=exit]').select_option('3');expect(ring).to_be_enabled();ring.select_option('inner')
        for _ in range(5):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('4 s');before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==4
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'mixed.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('4 s');assert page.locator('#temporal-drawing').inner_html()==before
        bad=json.loads(raw);bad['config']['arrivals'][0]['exit']=5
        page.locator('#temporal-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
        expect(page.locator('#temporal-file-status')).to_contain_text('No se ha cambiado');assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#editor-static').click();assert page.locator('#network-drawing').inner_html()==original
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-round-inner-16.json'))
        expect(page.locator('#temporal-arrivals tr')).to_have_count(16);expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        assert not errors,errors;page.close()
    browser.close()
print('Temporal two-lane roundabout, validation and JSON replay desktop/mobile: OK')
