from pathlib import Path
import json,os,shutil
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in [1366,390]:
        page=browser.new_page(viewport={'width':width,'height':900})
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click();preset=page.locator('#network-preset')
        preset.select_option('temporal-example-congestion')
        expect(page.locator('#temporal-downstream-capacity')).to_have_value('2')
        if not page.locator('#temporal-waiting-panel').evaluate('e=>e.open'):page.locator('#temporal-waiting-panel summary').click()
        for t in range(40):
            page.locator('#temporal-step').click()
            expect(page.locator('#temporal-clock')).to_have_text(f'{t} s')
            if t==18:
                expect(page.locator('#temporal-flow-summary')).to_contain_text('Fuera del tramo visible: 7')
                expect(page.locator('#temporal-flow-summary')).to_contain_text('Máximo simultáneo en cola: 10')
                expect(page.locator('#temporal-downstream-status')).to_contain_text('hueco previsto a los 20 s')
        expect(page.locator('#temporal-downstream-status')).to_contain_text('saturada (2/2)')
        expect(page.locator('[data-temporal-exit="2"][data-temporal-exit-used="2"]')).to_be_visible()
        before=page.locator('#temporal-drawing').inner_html();flow=page.locator('#temporal-flow-summary').inner_text()
        with page.expect_download() as downloaded:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==14
        page.locator('#editor-import').set_input_files({'name':'congestion.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('39 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        assert page.locator('#temporal-flow-summary').inner_text()==flow
        capacity=page.locator('#temporal-downstream-capacity');capacity.fill('5');capacity.dispatch_event('change')
        expect(page.locator('#temporal-step')).to_be_disabled()
        capacity.fill('1');capacity.dispatch_event('change');expect(page.locator('#temporal-step')).to_be_enabled()
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        preset.select_option('temporal-example-lane-deadlock')
        expect(page.locator('#temporal-source')).to_contain_text('A y B solicitan cambios')
        for _ in range(18):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-dependencies')).to_contain_text('Ciclo de espera por cambios de carril: A, B.')
        expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 1')
        expect(page.locator('#temporal-step')).to_be_disabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Congestion: desktop/mobile, capacity, saturation, invisible queue, replay, invalid capacity and lane-cycle diagnostics OK')
