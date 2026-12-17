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
        preset.select_option('temporal-example-integrated-cross')
        expect(page.locator('[data-initial=A]')).to_have_value('0')
        expect(page.locator('[data-arrival=B][data-field=lane]')).to_have_value('1>0')
        expect(page.locator('#temporal-mode')).to_have_value('custom')
        expect(page.locator('#temporal-downstream-enabled')).to_be_checked()
        if not page.locator('#temporal-waiting-panel').evaluate('e=>e.open'):page.locator('#temporal-waiting-panel summary').click()
        seen_wait=False;seen_shift=False
        for t in range(51):
            page.locator('#temporal-step').click()
            expect(page.locator('#temporal-clock')).to_have_text(f'{t} s')
            if any(line.startswith('B:') and 'Salida retenida' in line for line in page.locator('#temporal-waiting').inner_text().splitlines()):seen_wait=True
            if 'B:' in page.locator('#temporal-lane-history').inner_text():seen_shift=True
            if t==10:
                before=page.locator('#temporal-drawing').inner_html()
                with page.expect_download() as downloaded:
                    if not page.locator('#network-menu').evaluate('e=>e.open'):page.locator('#network-menu summary').click()
                    page.locator('#network-export').click()
                raw=Path(downloaded.value.path()).read_bytes();assert json.loads(raw)['schemaVersion']==13
                page.locator('#editor-import').set_input_files({'name':'combined.json','mimeType':'application/json','buffer':raw})
                expect(page.locator('#temporal-file-status')).to_have_text('Simulación recuperada.')
                expect(page.locator('#temporal-clock')).to_have_text('10 s');assert page.locator('#temporal-drawing').inner_html()==before
        expect(page.locator('#temporal-step')).to_be_disabled();expect(page.locator('#temporal-status')).to_contain_text('Han pasado: 4')
        assert seen_wait and seen_shift
        # Older cross initial snapshots are replayed unchanged until reset.
        legacy=json.loads(raw);legacy['schemaVersion']=12
        page.locator('#editor-import').set_input_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(legacy).encode()})
        expect(page.locator('#temporal-source')).to_contain_text('modelo de reserva original')
        expect(page.locator('#temporal-clock')).to_have_text('10 s')
        page.locator('#temporal-reset').click();expect(page.locator('#temporal-source')).to_contain_text('reserva inicial actualizada')
        preset.select_option('temporal-example-integrated-round')
        expect(page.locator('#temporal-round-mode')).to_have_value('sector')
        expect(page.locator('#temporal-downstream-enabled')).to_be_checked()
        for t in range(17):page.locator('#temporal-step').click()
        expect(page.locator('#temporal-waiting')).to_contain_text('Salida retenida')
        expect(page.locator('[data-temporal-car=A]')).to_have_count(1)
        # Reconstruct a representable narrow encounter in static mode;
        # returning to Temporal keeps the running clock.
        preset.select_option('temporal-example-reverse')
        page.locator('#temporal-step').click()
        page.locator('#temporal-static-snapshot').click()
        expect(page.locator('#network-editor')).to_be_visible()
        expect(page.locator('#editor-status')).to_contain_text('Situación estática actualizada')
        page.locator('#network-temporal').click()
        expect(page.locator('#temporal-clock')).to_have_text('0 s')
        expect(page.locator('#temporal-reversal-history')).to_contain_text('B: marcha atrás')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;page.close()
    browser.close()
print('Integrated examples: initial occupancy, signals, lane change, downstream, v12/v13 replay, static conversion, desktop/mobile OK')
