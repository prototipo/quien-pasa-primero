from pathlib import Path
import os, shutil, json
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in (1366,390):
        page=browser.new_page(viewport={'width':width,'height':900})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click()
        preset=page.locator('#network-preset')
        preset.select_option('temporal-example-walk')
        expect(page.locator('#temporal-custom-rows fieldset')).to_have_count(3)
        expect(page.locator('[data-phase="1"][data-phase-type]')).to_have_value('walk')
        expect(page.locator('[data-phase="1"][data-walk-dir="0"]')).to_be_checked()
        expect(page.locator('[data-temporal-cross-signal="0"]')).to_have_attribute('data-signal','red')
        for _ in range(10):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('9 s')
        expect(page.locator('#temporal-phase')).to_contain_text('Pasos en verde')
        expect(page.locator('[data-temporal-cross-signal="0"]')).to_have_attribute('data-signal','green')
        expect(page.locator('[data-temporal-car="B"] .pedestrian-symbol')).to_have_count(1)
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes()
        assert json.loads(raw)['schemaVersion']==16
        page.locator('#editor-import').set_input_files({'name':'walk.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('9 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('[data-phase="1"][data-walk-dir="0"]').uncheck()
        page.locator('[data-phase="1"][data-walk-dir="1"]').uncheck()
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('[data-phase="1"][data-walk-dir="0"]').check()
        expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('[data-phase="1"][data-phase-type]').select_option('road')
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('[data-phase="1"][data-phase-type]').select_option('walk')
        expect(page.locator('#temporal-step')).to_be_enabled()
        preset.select_option('temporal-example-group')
        expect(page.locator('[data-arrival="A"][data-field="kind"]')).to_have_value('group')
        expect(page.locator('[data-arrival="A"][data-field="at"]')).to_be_disabled()
        expect(page.locator('[data-temporal-car="A"] .bicycle-follower')).to_have_count(1)
        expect(page.locator('#temporal-motion')).to_have_value('progressive')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('#temporal-status')).to_contain_text('En maniobra: 1')
        for _ in range(9):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('9 s')
        expect(page.locator('#temporal-history')).to_contain_text('A: 0–9 s')
        with page.expect_download() as groupdownload:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        groupraw=Path(groupdownload.value.path()).read_bytes()
        assert json.loads(groupraw)['schemaVersion']==16
        page.locator('#editor-import').set_input_files({'name':'group.json','mimeType':'application/json','buffer':groupraw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('9 s')
        page.locator('[data-arrival="B"][data-field="kind"]').select_option('group')
        expect(page.locator('#temporal-error')).to_contain_text('Grupo de ciclistas')
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('[data-arrival="B"][data-field="kind"]').select_option('car')
        # B retains the explicitly selected initial position; clear it.
        page.locator('[data-initial="B"]').select_option('')
        expect(page.locator('#temporal-step')).to_be_enabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        page.close()
    browser.close()
print('Special participants: exclusive crossing signal indicators, phase editing, exact v16 recovery, group preview and validation desktop/mobile OK')
