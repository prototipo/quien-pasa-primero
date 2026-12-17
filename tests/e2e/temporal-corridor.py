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
        page.locator('[data-mode=editor]').click(); expect(page.locator('#legacy-editor-toggle')).to_have_count(0)
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-works-16.json'))
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-arrivals tr')).to_have_count(16)
        expect(page.locator('#temporal-mode')).to_have_value('alternating')
        for _ in range(5):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('4 s');before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==5
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'works.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('4 s');assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#editor-static').click()
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-rail-16.json'))
        expect(page.locator('#temporal-corridor-open')).to_have_value('12');expect(page.locator('#temporal-mode')).to_be_disabled()
        page.locator('#temporal-step').click();expect(page.locator('#temporal-status')).to_contain_text('En movimiento: 0')
        for _ in range(12):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('12 s');expect(page.locator('#temporal-status')).to_contain_text('En movimiento: 2')
        page.locator('#editor-static').click()
        # Legacy file goes directly to same editable network, also from temporal selector.
        old=page.evaluate('()=>Cruces.classics.find(s=>s.extension?.type===\'rail\')')
        page.locator('#editor-import').set_input_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
        expect(page.locator('#network-layout')).to_have_value('corridor');expect(page.locator('#editor-status')).to_contain_text('convertido')
        expect(page.locator('#legacy-workspace')).to_be_hidden()
        page.locator('#network-temporal').click()
        expect(page.locator('#temporal-dialog')).to_be_visible();page.locator('#temporal-add').click()
        expect(page.locator('#temporal-arrivals tr')).to_have_count(3)
        page.locator('#editor-static').click()
        if size['width']==1280:
            for i in range(59):
                old=page.evaluate('(i)=>Cruces.classics[i]',i)
                page.locator('#editor-import').set_input_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
                expect(page.locator('#editor-import')).to_have_value('')
                expect(page.locator('#editor-status')).to_contain_text('convertido')
                assert page.locator('#network-editor').is_visible()
                assert page.locator('#legacy-workspace').is_hidden()
            before=page.locator('#network-drawing').inner_html()
            page.locator('#editor-import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
            expect(page.locator('#editor-action-error')).to_contain_text('No se pudo importar')
            assert page.locator('#network-drawing').inner_html()==before
        assert not errors,errors;page.close()
    browser.close()
print('Temporal corridors and legacy JSON migration: desktop/mobile OK')
