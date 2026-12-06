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
        page.locator('[data-mode=editor]').click();page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-downstream.json'))
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-downstream-enabled')).to_be_checked();expect(page.locator('#temporal-downstream-hold')).to_have_value('8')
        page.locator('#temporal-step').click();expect(page.locator('#temporal-clock')).to_have_text('0 s');expect(page.locator('[data-temporal-exit="2"]')).to_be_visible();expect(page.locator('#temporal-downstream-status')).to_contain_text('retención')
        assert 'Salida retenida' in page.locator('#temporal-waiting').text_content()
        for _ in range(20):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('20 s');expect(page.locator('#temporal-downstream-status')).to_contain_text('reservada (a)')
        before=page.locator('#temporal-drawing').inner_html();status=page.locator('#temporal-downstream-status').inner_text()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==8
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'retention.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('20 s');assert page.locator('#temporal-drawing').inner_html()==before;assert page.locator('#temporal-downstream-status').inner_text()==status
        page.locator('#temporal-downstream-add').click();expect(page.locator('#temporal-downstream-blocks tr')).to_have_count(2);expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        fin=page.locator('[data-block="1"][data-field="until"]');fin.fill('0');fin.dispatch_event('change');expect(page.locator('#temporal-step')).to_be_disabled();fin.fill('21');fin.dispatch_event('change');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('[data-remove-block="1"]').click();expect(page.locator('#temporal-downstream-blocks tr')).to_have_count(1)
        page.locator('#temporal-downstream-enabled').uncheck();expect(page.locator('#temporal-downstream-status')).to_be_hidden();expect(page.locator('#temporal-downstream-fields')).to_be_hidden();page.locator('#temporal-step').click();expect(page.locator('[data-temporal-exit]')).to_have_count(0)
        page.locator('#network-preset').select_option('temporal-example-corridor');expect(page.locator('#temporal-downstream-panel')).to_be_hidden();assert not errors,errors;page.close()
    browser.close()
print('Downstream: desktop/mobile, wait, release, visual markers, editable intervals, replay and opt-out OK')
