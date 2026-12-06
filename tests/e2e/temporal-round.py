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
        page.locator('#network-preset').select_option('temporal-example-round')
        expect(page.locator('#temporal-turn-heading')).to_have_text('Salida');expect(page.locator('#temporal-mode')).to_be_disabled();expect(page.locator('#temporal-lane-heading')).to_be_hidden()
        expect(page.locator('[data-arrival=A][data-field=exit] option')).to_have_count(5)
        page.locator('[data-arrival=A][data-field=exit]').select_option('0')
        page.locator('#temporal-step').click();page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('1 s'); before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded: page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes(); assert json.loads(raw)['schemaVersion']==3
        page.locator('#editor-static').click();expect(page.locator('#temporal-dialog')).to_be_hidden()
        page.locator('#editor-import').set_input_files({'name':'round.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-clock')).to_have_text('1 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#editor-static').click(); assert page.locator('#network-drawing').inner_html()==original
        page.locator('#editor-import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"format":"qpp-temporal"}'})
        expect(page.locator('#temporal-dialog')).to_be_hidden();assert page.locator('#network-drawing').inner_html()==original
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-round-16.json'))
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-arrivals tr')).to_have_count(16)
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        # Static network JSON is also recognised from the temporal file selector.
        static=json.loads(raw)['config']['scene']
        page.locator('#temporal-file').set_input_files({'name':'static.json','mimeType':'application/json','buffer':json.dumps(static).encode()})
        expect(page.locator('#temporal-dialog')).to_be_hidden();expect(page.locator('#network-layout')).to_have_value('round')
        assert not errors,errors;page.close()
    browser.close()
print('Temporal roundabout and automatic import desktop/mobile: OK')
