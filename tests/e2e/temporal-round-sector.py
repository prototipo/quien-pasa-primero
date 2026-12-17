from pathlib import Path
import json,os,shutil
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in [1366,390]:
        page=browser.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click();page.locator('#network-preset').select_option('temporal-example-round-sector')
        expect(page.locator('#temporal-round-mode')).to_have_value('sector')
        expect(page.locator('#temporal-motion')).to_have_value('progressive')
        expect(page.locator('[data-arrival=C][data-field=ringLane]')).to_have_value('inner')
        expect(page.locator('#temporal-phase')).to_contain_text('reservas por sectores')
        coords=[]
        for i in range(23):
            page.locator('#temporal-step').click()
            if 15<=i<=21:
                car=page.locator('[data-temporal-car=C]');expect(car).to_have_count(1)
                coords.append(car.get_attribute('transform'))
                expect(page.locator('#temporal-waiting')).to_contain_text('C:')
                expect(page.locator('#temporal-waiting')).to_contain_text('hueco para cambiar al carril exterior')
            if i==17:
                before=page.locator('#temporal-drawing').inner_html()
                with page.expect_download() as downloaded:
                    if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
                    page.locator('#network-export').click()
                raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==11
                page.locator('#editor-import').set_input_files({'name':'sectors.json','mimeType':'application/json','buffer':raw})
                expect(page.locator('#temporal-clock')).to_have_text('17 s');assert page.locator('#temporal-drawing').inner_html()==before
        assert len(set(coords))==1,coords
        expect(page.locator('#temporal-lane-history')).to_contain_text('C: Interior → Exterior')
        expect(page.locator('#temporal-lane-history')).to_contain_text('en curso')
        for i in range(10):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 4')
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('#temporal-motion').select_option('constant');expect(page.locator('#temporal-error')).to_contain_text('aceleración')
        expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('#temporal-round-mode').select_option('route');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('#temporal-round-mode').select_option('sector');expect(page.locator('#temporal-motion')).to_have_value('progressive')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Sector roundabout: example, stationary wait, replay, lane shift history, compatibility setting and desktop/mobile OK')
