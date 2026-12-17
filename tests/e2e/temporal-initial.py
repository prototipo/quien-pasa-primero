from pathlib import Path
import json,os,shutil
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in [1366,390]:
        page=browser.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click()
        preset=page.locator('#network-preset')
        preset.select_option('temporal-example-initial-cross')
        expect(page.locator('[data-initial=A]')).to_have_value('0')
        expect(page.locator('[data-arrival=A][data-field=at]')).to_be_disabled()
        expect(page.locator('[data-temporal-car=A]')).to_have_count(1)
        expect(page.locator('#temporal-motion')).to_have_value('progressive')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('[data-temporal-car=A]')).to_have_count(1)
        preset.select_option('temporal-example-initial-round')
        expect(page.locator('[data-initial=A]')).to_have_value('1')
        expect(page.locator('[data-temporal-car=A]')).to_have_count(1)
        for i in range(4): page.locator('#temporal-step').click()
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==12
        page.locator('#editor-import').set_input_files({'name':'initial.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('3 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        preset.select_option('temporal-example-reverse')
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        expect(page.locator('[data-initial=B]')).to_have_value('0')
        expect(page.locator('[data-temporal-car]')).to_have_count(2)
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        car=page.locator('[data-temporal-car=B]');before=car.get_attribute('transform')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('1 s')
        expect(car).not_to_have_attribute('transform',before)
        expect(page.locator('#temporal-reversal-history')).to_contain_text('B: marcha atrás')
        expect(page.locator('#temporal-waiting')).to_contain_text('termine de retroceder')
        for i in range(40):
            if page.locator('#temporal-step').is_disabled():break
            page.locator('#temporal-step').click()
        expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 2')
        preset.select_option('temporal-example-reverse')
        page.locator('[data-arrival=B][data-field=kind]').select_option('truck')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-status')).to_contain_text('Prioridad indeterminada')
        expect(page.locator('#temporal-step')).to_be_disabled()
        expect(page.locator('[data-temporal-car]')).to_have_count(2)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Initial occupancy: preview, positional controls, replay, reversal, unresolved encounter, desktop/mobile OK')
