from pathlib import Path
import os, shutil, json
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for size in [{'width':1280,'height':1000},{'width':390,'height':844}]:
        page=browser.new_page(viewport=size);errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click();page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-custom.json'))
        expect(page.locator('#temporal-mode')).to_have_value('custom');expect(page.locator('#temporal-custom-panel')).to_be_visible();expect(page.locator('#temporal-green-field')).to_be_hidden()
        expect(page.locator('#temporal-custom-rows fieldset')).to_have_count(2)
        for _ in range(9):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('8 s');expect(page.locator('#temporal-phase')).to_contain_text('Despeje')
        for _ in range(2):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-phase')).to_contain_text('Fase 2/2')
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==9
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'phases.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('10 s');assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#temporal-custom-add').click();expect(page.locator('#temporal-custom-rows fieldset')).to_have_count(3)
        page.locator('[data-move-phase="2"][data-delta="-1"]').click();page.locator('[data-remove-phase="1"]').click();expect(page.locator('#temporal-custom-rows fieldset')).to_have_count(2)
        check=page.locator('[data-phase="0"][data-dir="1"][data-lane="0"]');check.check();expect(page.locator('#temporal-step')).to_be_disabled();check.uncheck();expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('#temporal-mode').select_option('sequential');expect(page.locator('#temporal-custom-panel')).to_be_hidden();expect(page.locator('#temporal-green-field')).to_be_visible();expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('#network-preset').select_option('temporal-example-round');expect(page.locator('#temporal-mode')).to_be_disabled();expect(page.locator('#temporal-custom-panel')).to_be_hidden();assert not errors,errors;page.close()
    browser.close()
print('Custom phases: desktop/mobile, timing, replay, adding/reordering/removing phases, invalid phase and legacy mode OK')
