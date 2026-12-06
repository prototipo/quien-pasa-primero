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
        page.locator('[data-mode=editor]').click()
        page.locator('#editor-import').set_input_files(str(root/'content/examples/temporal-kinematics-16.json'))
        expect(page.locator('#temporal-dialog')).to_be_visible();expect(page.locator('#temporal-arrivals tr')).to_have_count(16)
        expect(page.locator('#temporal-motion')).to_have_value('progressive');expect(page.locator('#temporal-acceleration')).to_have_value('20')
        expect(page.locator('#temporal-braking')).to_have_value('30');expect(page.locator('#temporal-velocities')).to_be_visible()
        for _ in range(3):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('2 s');expect(page.locator('#temporal-velocities')).not_to_have_text('Velocidad actual (u/s): ')
        assert any(float(x.split(': ')[1])>0 for x in page.locator('#temporal-velocities').inner_text().split(': ',1)[1].split(' · '))
        before=page.locator('#temporal-drawing').inner_html(); speeds=page.locator('#temporal-velocities').inner_text()
        with page.expect_download() as downloaded:page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==7
        page.locator('#editor-static').click();page.locator('#editor-import').set_input_files({'name':'motion.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-clock')).to_have_text('2 s');assert page.locator('#temporal-drawing').inner_html()==before;assert page.locator('#temporal-velocities').inner_text()==speeds
        page.locator('#temporal-motion').select_option('constant');expect(page.locator('#temporal-acceleration')).to_be_hidden();expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-motion').select_option('progressive');page.locator('#temporal-acceleration').fill('0');page.locator('#temporal-acceleration').dispatch_event('change');expect(page.locator('#temporal-step')).to_be_disabled()
        page.locator('#temporal-acceleration').fill('12');page.locator('#temporal-acceleration').dispatch_event('change');expect(page.locator('#temporal-step')).to_be_enabled()
        page.locator('#network-preset').select_option('temporal-example-users');expect(page.locator('#temporal-motion')).to_have_value('constant');assert not errors,errors;page.close()
    browser.close()
print('Kinematics: desktop/mobile controls, motion, JSON replay and compatibility OK')
