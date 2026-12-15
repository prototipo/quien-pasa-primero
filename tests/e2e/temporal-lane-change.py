from pathlib import Path
import json,os,shutil,re
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for width in [1366,390]:
        page=browser.new_page(viewport={'width':width,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click();page.locator('#network-preset').select_option('temporal-example-lane-change')
        expect(page.locator('[data-arrival=A][data-field=lane]')).to_have_value('0>1')
        expect(page.locator('[data-arrival=A][data-field=turn]')).to_have_value('left')
        expect(page.locator('#temporal-step')).to_be_enabled()
        coords=[]
        for i in range(7):
            page.locator('#temporal-step').click()
            if i>=4:
                car=page.locator('[data-temporal-car=A]');expect(car).to_have_count(1)
                coords.append(tuple(map(float,re.findall(r'-?\d+(?:\.\d+)?',car.get_attribute('transform')))))
            if i==5:
                expect(page.locator('#temporal-lane-history')).to_contain_text('en curso')
                before=page.locator('#temporal-drawing').inner_html()
                with page.expect_download() as downloaded:
                    if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
                    page.locator('#network-export').click()
                raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==10
                page.locator('#editor-import').set_input_files({'name':'shift.json','mimeType':'application/json','buffer':raw})
                expect(page.locator('#temporal-clock')).to_have_text('5 s');assert page.locator('#temporal-drawing').inner_html()==before
        assert coords[0][0]<coords[1][0]<coords[2][0],coords
        expect(page.locator('#temporal-queues')).to_contain_text('A, C')
        page.locator('#temporal-motion').select_option('constant');expect(page.locator('#temporal-step')).to_be_disabled();expect(page.locator('#temporal-error')).to_contain_text('aceleración')
        page.locator('#temporal-motion').select_option('progressive');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('[data-arrival=A][data-field=lane]').select_option('0');expect(page.locator('[data-arrival=A][data-field=turn]')).not_to_have_value('left');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('[data-arrival=A][data-field=lane]').select_option('1>0');expect(page.locator('#temporal-step')).to_be_enabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Lane change: shared example, lane selection, lateral poses, mid-change export/replay, validation and desktop/mobile OK')
