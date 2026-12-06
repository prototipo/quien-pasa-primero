from pathlib import Path
import os, shutil, json
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for size in [{'width':1280,'height':1000},{'width':390,'height':844}]:
        page=browser.new_page(viewport=size)
        page.on('dialog',lambda dialog:dialog.accept())
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
        page.locator('[data-mode=editor]').click()
        original=page.locator('#network-drawing').inner_html()
        page.locator('#network-temporal').click()
        expect(page.locator('#temporal-dialog')).to_be_visible()
        page.locator('#network-preset').select_option('temporal-example');page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('[data-temporal-car]')).to_have_count(2)
        page.locator('#temporal-mode').select_option('alternating')
        expect(page.locator('#temporal-green-field')).to_be_visible()
        expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-add').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(5)
        page.locator('[data-remove-arrival=E]').click();expect(page.locator('#temporal-arrivals tr')).to_have_count(4)
        page.locator('#temporal-play').click();expect(page.locator('#temporal-clock')).to_have_text('1 s',timeout=3000);page.locator('#temporal-play').click()
        page.locator('#temporal-mode').select_option('sequential')
        page.locator('#temporal-step').click();page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('1 s')
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:
            page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes()
        assert json.loads(raw)['time']==1
        page.locator('#temporal-reset').click();expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#temporal-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        expect(page.locator('#temporal-clock')).to_have_text('1 s')
        assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#temporal-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
        expect(page.locator('#temporal-file-status')).to_contain_text('No se ha cambiado')
        expect(page.locator('#temporal-clock')).to_have_text('1 s')
        page.locator('#temporal-step').click();expect(page.locator('#temporal-clock')).to_have_text('2 s')
        page.locator('#temporal-reset').click();expect(page.locator('#temporal-clock')).to_have_text('Sin iniciar')
        page.locator('#network-preset').select_option('temporal-example-multi')
        expect(page.locator('#temporal-arrivals tr')).to_have_count(6)
        expect(page.locator('#temporal-lane-heading')).to_be_visible()
        assert page.locator('[data-arrival=B][data-field=lane]').input_value()=='1'
        assert page.locator('[data-arrival=B][data-field=turn] option').count()==2
        page.locator('[data-arrival=B][data-field=dir]').select_option('1')
        assert page.locator('[data-arrival=B][data-field=lane]').input_value()=='0'
        assert page.locator('[data-arrival=B][data-field=lane] option').count()==1
        page.locator('#network-preset').select_option('temporal-example-multi')
        page.locator('#temporal-step').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('#temporal-queues')).to_contain_text('Norte (izquierdo)')
        # Queue and active vehicles remain centred on their actual lane axes at tick zero.
        positions=page.locator('[data-temporal-car]').evaluate_all("els=>Object.fromEntries(els.map(e=>[e.dataset.temporalCar,e.transform.baseVal.getItem(0).matrix.e]))")
        assert abs(positions['A']+49)<.01 and abs(positions['B']+17)<.01,positions
        before=page.locator('#temporal-drawing').inner_html()
        with page.expect_download() as downloaded:
            page.locator('#network-menu summary').click() if not page.locator('#network-menu').evaluate('(e)=>e.open') else None; page.locator('#network-export').click()
        raw=Path(downloaded.value.path()).read_bytes()
        assert json.loads(raw)['schemaVersion']==2
        page.locator('#network-preset').select_option('temporal-example')
        page.locator('#temporal-file').set_input_files({'name':'multi.json','mimeType':'application/json','buffer':raw})
        expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
        assert page.locator('#temporal-drawing').inner_html()==before
        page.locator('#editor-static').click();expect(page.locator('#temporal-dialog')).to_be_hidden()
        assert page.locator('#network-drawing').inner_html()==original
        assert not errors,errors
        page.close()
    browser.close()
print('Temporal editor desktop and mobile: OK')
