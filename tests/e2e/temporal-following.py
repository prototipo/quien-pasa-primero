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
        preset.select_option('temporal-example-merge')
        expect(page.locator('#temporal-motion')).to_have_value('reactive')
        expect(page.locator('#temporal-source')).to_contain_text('A se incorpora entre B y C')
        for t in range(7):
            page.locator('#temporal-step').click();expect(page.locator('#temporal-clock')).to_have_text(f'{t} s')
        expect(page.locator('#temporal-following-status')).to_contain_text('Frenan C')
        expect(page.locator('#temporal-lane-history')).to_contain_text('5–7 s')
        before=page.locator('#temporal-drawing').inner_html();speed=page.locator('#temporal-velocities').inner_text();control=page.locator('#temporal-following-status').inner_text()
        with page.expect_download() as downloaded:
            if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
            page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();data=json.loads(raw);assert data['schemaVersion']==15 and data['config']['kinematics']['following']=='reactive'
        page.locator('#editor-import').set_input_files({'name':'merge.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('6 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        assert page.locator('#temporal-velocities').inner_text()==speed
        assert page.locator('#temporal-following-status').inner_text()==control
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-queues')).to_contain_text('B, A, C')
        page.locator('#temporal-braking').fill('12');page.locator('#temporal-braking').dispatch_event('change')
        expect(page.locator('#temporal-motion')).to_have_value('reactive')
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-motion').select_option('progressive')
        expect(page.locator('#temporal-following-status')).to_be_hidden()
        page.locator('#temporal-motion').select_option('reactive')
        expect(page.locator('#temporal-braking')).to_have_value('12')
        preset.select_option('temporal-example-following')
        expect(page.locator('#temporal-downstream-capacity')).to_have_value('2')
        expect(page.locator('#temporal-motion')).to_have_value('reactive')
        for _ in range(21): page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('20 s')
        expect(page.locator('#temporal-flow-summary')).to_contain_text('Máximo simultáneo en cola: 10')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Reactive following: desktop/mobile, braking, insertion, continuous mode, controls and exact v15 recovery OK')
