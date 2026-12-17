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
        preset.select_option('temporal-example-round-adaptive')
        expect(page.locator('#temporal-round-mode')).to_have_value('adaptive')
        expect(page.locator('#temporal-ring-heading')).to_have_text('Preferencia')
        expect(page.locator('#temporal-round-decisions')).to_be_visible()
        for i in range(19):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-lane-history')).to_contain_text('Exterior → Interior')
        expect(page.locator('#temporal-round-decisions')).to_contain_text('aplaza el cambio al interior (salida no disponible)')
        preset.select_option('temporal-example-round-detour')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-round-decisions')).to_contain_text('vuelta adicional (salida retenida)')
        expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 0')
        expect(page.locator('[data-temporal-car=A]')).to_have_count(1)
        for i in range(6):page.locator('#temporal-step').click()
        before=page.locator('#temporal-drawing').inner_html()
        decisions=page.locator('#temporal-round-decisions').inner_text()
        with page.expect_download() as download:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        path=download.value.path()
        assert json.loads(Path(path).read_text())['schemaVersion']==17
        page.locator('#editor-import').set_input_files({'name':'detour.json','mimeType':'application/json','buffer':Path(path).read_bytes()})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('6 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        assert page.locator('#temporal-round-decisions').inner_text()==decisions
        for i in range(30):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 1')
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('#temporal-round-mode').select_option('sector')
        expect(page.locator('#temporal-ring-heading')).to_have_text('Recorrido')
        expect(page.locator('#temporal-round-decisions')).to_be_hidden()
        page.locator('#temporal-round-mode').select_option('adaptive')
        expect(page.locator('#temporal-step')).to_be_enabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        page.close()
    browser.close()
print('Adaptive roundabout: desktop and mobile, decisions, detour, replay and old mode OK')
