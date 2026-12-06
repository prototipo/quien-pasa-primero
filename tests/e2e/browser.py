"""Smoke test with Playwright and an installed Chromium (CHROMIUM_PATH optional)."""
from pathlib import Path
import os, shutil, subprocess, json
from playwright.sync_api import sync_playwright, expect
from editor_navigation import control
root=Path(__file__).resolve().parents[2]

with sync_playwright() as p:
    path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium')
    browser=p.chromium.launch(executable_path=path,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    page.wait_for_selector('#svg-A')
    page.locator('#network-inspector summary').click()
    assert '8 carriles dirigidos' in page.locator('#network-info').inner_text()
    page.locator('#network-inspector summary').click()
    page.locator('[data-pick=B]').click();page.locator('[data-pick=A]').click();page.locator('#check').click()
    assert 'Respuesta correcta' in page.locator('#feedback').inner_text()
    page.locator('#replay').click();page.wait_for_timeout(2100)
    assert page.locator('#svg-A').evaluate('(el)=>el.style.opacity')=='0'
    page.locator('#case-select').select_option('9');page.locator('#uncertain').check();page.locator('#check').click()
    assert 'Respuesta correcta' in page.locator('#feedback').inner_text()
    # Render and solve every canonical scene using the expected first valid answer.
    for i in range(59):
        page.locator('#case-select').select_option(str(i))
        r=page.evaluate('(i)=>Cruces.solve(Cruces.classics[i])',i)
        assert page.locator('#scene [data-car]').count()==page.evaluate('(i)=>Cruces.classics[i].cars.length',i)
        if r['status']=='cycle': page.locator('#uncertain').check()
        else:
            for id in r['orders'][0]: page.locator(f'[data-pick={id}]').click()
        page.locator('#check').click()
        assert 'Respuesta correcta' in page.locator('#feedback').inner_text(),i
    # Phase transition removes cars that have passed, retains stopped cars.
    page.locator('#case-select').select_option('33')
    page.locator('[data-pick=A]').click();page.locator('[data-pick=C]').click();page.locator('#check').click()
    page.locator('#advance-phase').click()
    assert page.locator('#scene [data-car]').count()==1
    page.locator('[data-pick=B]').click();page.locator('#check').click()
    assert 'Respuesta correcta' in page.locator('#feedback').inner_text()
    assert page.locator('#advance-phase').is_disabled()
    # Parallel animation: both cars must be moving before either is hidden.
    page.locator('#case-select').select_option('29')
    page.locator('[data-pick=A]').click();page.locator('[data-pick=B]').click();page.locator('#check').click()
    initial=[page.locator('#svg-'+id).get_attribute('transform') for id in 'AB']
    page.locator('#replay').click();page.wait_for_timeout(300)
    assert all(page.locator('#svg-'+id).get_attribute('transform')!=initial[i] for i,id in enumerate('AB'))
    page.wait_for_timeout(750)
    assert all(page.locator('#svg-'+id).evaluate('(el)=>el.style.opacity')=='0' for id in 'AB')
    page.locator('[data-mode=editor]').click()
    expect(page.locator('#legacy-editor-toggle')).to_have_count(0)
    def legacy_file(case):
        data=page.evaluate('(i)=>Cruces.classics[i]',case)
        return {'name':'legacy.json','mimeType':'application/json','buffer':json.dumps(data).encode()}
    rail_idx=page.evaluate("()=>Cruces.classics.findIndex(s=>s.extension?.type==='rail'&&s.extension.variant==='moving')")
    if rail_idx<0: rail_idx=page.evaluate("()=>Cruces.classics.findIndex(s=>s.extension?.type==='rail')")
    assert rail_idx>=0
    rail_file=legacy_file(rail_idx)
    page.locator('#editor-import').set_input_files(rail_file)
    expect(page.locator('#network-layout')).to_have_value('corridor')
    expect(page.locator('#editor-status')).to_contain_text('convertido')
    for i in range(59):
        page.locator('#editor-import').set_input_files(legacy_file(i))
        expect(page.locator('#editor-status')).to_contain_text('convertido')
        expect(page.locator('#network-editor')).to_be_visible()
        expect(page.locator('#editor-import')).to_have_value('')
    before=page.locator('#network-drawing').inner_html()
    page.locator('#editor-import').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{broken'})
    expect(page.locator('#editor-status')).to_contain_text('No se pudo importar')
    assert page.locator('#network-drawing').inner_html()==before
    page.locator('[data-mode=random]').click();page.locator('#new').click()
    page.locator('[data-mode=challenge]').click();page.locator('#check').click();page.locator('#next-challenge').click()
    assert '2 / 5' in page.locator('#kicker').inner_text()
    page.set_viewport_size({'width':390,'height':844});page.locator('[data-mode=editor]').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # New visual symbols: the letter badge is outside the body and the officer is above the route paths.
    page.locator('[data-mode=classic]').click()
    for i, symbol in [(17,'pedestrian-symbol'),(18,'bicycle-symbol'),(19,'bicycle-symbol'),(36,'bicycle-symbol'),(37,'pedestrian-symbol'),(38,'motorcycle-symbol'),(20,'ambulance-symbol'),(21,'ambulance-symbol')]:
        page.locator('#case-select').select_option(str(i))
        shape=page.locator('#scene .'+symbol);expect(shape).to_be_visible()
        parent=shape.locator('xpath=../..');badge=parent.locator('.participant-id')
        assert badge.get_attribute('transform')==('translate(46 -40)' if symbol=='ambulance-symbol' else 'translate(36 -35)')
        a=shape.bounding_box();b=badge.bounding_box()
        assert a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'],i
    # Bicycle and motorcycle have different structures, not merely different colours.
    page.locator('#case-select').select_option('18')
    assert page.locator('.bicycle-tire').count()==2
    assert page.locator('.motorcycle-symbol').count()==0
    page.locator('#case-select').select_option('38')
    assert page.locator('.motorcycle-tank').count()==1
    assert page.locator('.full-face-helmet').count()==1
    assert page.locator('.bicycle-symbol').count()==0
    for i,service in [(20,'urgent'),(21,'ordinary')]:
        page.locator('#case-select').select_option(str(i))
        expect(page.locator('.ambulance-symbol')).to_have_attribute('data-service',service)
        assert page.locator('.medical-symbol').count()==1
        assert page.locator('.emergency-rays').count()==int(service=='urgent')
    for i in [22,23]:
        page.locator('#case-select').select_option(str(i));expect(page.locator('.officer-symbol')).to_be_visible()
    # Simple and advanced views share the same draft; legacy templates are no longer visible.
    assert page.locator('.tabs button').count()==4
    expect(page.locator('#editor-options')).to_be_hidden()
    page.locator('[data-mode=editor]').click()
    expect(page.locator('#editor-options')).to_be_visible()
    expect(page.locator('#network-open')).not_to_be_checked()
    expect(page.locator('#network-editor')).to_be_visible()
    expect(page.locator('#legacy-workspace')).to_be_hidden()
    page.locator('#network-preset').select_option('1')
    n=page.locator('[data-net-vehicle]').count()
    page.locator('#network-open').check()
    expect(page.locator('[data-net-vehicle]')).to_have_count(n)
    expect(page.locator('#network-arm-lanes')).to_be_visible()
    page.locator('#network-open').uncheck()
    expect(page.locator('#network-editor')).to_be_visible()
    expect(page.locator('#network-arm-lanes')).to_be_hidden()
    expect(page.locator('[data-net-vehicle]')).to_have_count(n)
    page.locator('#network-open').check()
    expect(page.locator('#legacy-workspace')).to_be_hidden()
    expect(page.locator('[data-mode=editor]')).to_have_attribute('aria-pressed','true')
    assert page.locator('.tabs button.active').count()==1
    for i in range(page.evaluate("Cruces.networkClassics.length")):
        page.locator('#network-preset').select_option(str(i))
        r=page.evaluate('(i)=>Cruces.solveExercise(Cruces.networkClassics[i].scenario)',i)
        if r['status']!='solved':control(page,'#network-uncertain').check()
        else:
            for id in r['orders'][0]:control(page,f'[data-net-pick={id}]').click()
        control(page,'#network-check').click()
        expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    # New bounded sequences: advance only after an admitted answer, keep waiting traffic.
    for i,ids in [(57,'AC'),(58,'A')]:
        page.locator('#network-preset').select_option(str(i))
        expect(page.locator('#network-next-phase')).to_be_disabled()
        for id in ids: control(page,f'[data-net-pick={id}]').click()
        control(page,'#network-check').click()
        expect(page.locator('#network-next-phase')).to_be_enabled()
        control(page,'#network-next-phase').click()
        expect(page.locator('#network-drawing [data-network-car]')).to_have_count(1)
        control(page,'[data-net-pick=B]').click();control(page,'#network-check').click()
        expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
        expect(page.locator('#network-next-phase')).to_be_hidden()
    page.locator('#network-preset').select_option('58')
    control(page,'#network-sequence-config summary').click()
    control(page,'#network-sequence-mode').select_option('static')
    control(page,'#network-sequence-apply').click()
    expect(page.locator('#network-next-phase')).to_be_hidden()
    control(page,'#network-sequence-mode').select_option('clear:A')
    control(page,'#network-sequence-apply').click()
    page.locator('#network-try').click()
    expect(page.locator('#network-next-phase')).to_be_visible()
    page.locator('#network-back').click()
    control(page,'#network-sequence-config summary').click()
    # Corridor geometry, independent vehicle types, orders and JSON roundtrip.
    page.locator('#network-preset').select_option('40')
    expect(page.locator('#network-layout')).to_have_value('corridor')
    expect(page.locator('#network-context')).to_contain_text('retroceder')
    expect(page.locator('#network-drawing .corridor-road')).to_be_visible()
    control(page,'[data-net-pick=B]').click();control(page,'[data-net-pick=A]').click()
    control(page,'#network-check').click();expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    expect(page.locator('#network-replay')).to_be_disabled()
    control(page,'#corridor-family').select_option('works')
    control(page,'#corridor-condition').select_option('work1')
    control(page,'#corridor-orientation').select_option('2')
    control(page,'[data-net-pick=B]').click();control(page,'#network-check').click()
    expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved_corridor=downloaded.value.path()
    control(page,'#network-layout').select_option('cross')
    page.locator('#editor-import').set_input_files(saved_corridor)
    expect(page.locator('#corridor-condition')).to_have_value('work1')
    expect(page.locator('#corridor-orientation')).to_have_value('2')
    page.locator('#network-preset').select_option('random');expect(page.locator('#network-layout')).to_have_value('corridor')
    control(page,'#network-layout').select_option('cross')
    # New corridor and crossing controls, including drawing and serialization.
    page.locator('#network-preset').select_option('48')
    expect(page.locator('#network-drawing .rail-barrier')).to_have_count(2)
    control(page,'#network-check').click();expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    expect(page.locator('#network-replay')).to_be_disabled()
    control(page,'#corridor-condition').select_option('railJam0')
    expect(page.locator('#network-drawing .network-jam')).to_be_visible()
    control(page,'[data-net-pick=B]').click();control(page,'#network-check').click()
    expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    page.locator('#network-preset').select_option('55')
    expect(page.locator('[data-net-light="0"]')).to_have_value('redRight')
    control(page,'[data-net-pick=B]').click();control(page,'[data-net-pick=A]').click();control(page,'#network-check').click()
    expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    control(page,'[data-net-jam="3"]').check()
    expect(page.locator('#network-drawing .network-jam')).to_be_visible()
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved_exit=downloaded.value.path()
    control(page,'#network-layout').select_option('round')
    page.locator('#editor-import').set_input_files(saved_exit)
    expect(page.locator('[data-net-jam="3"]')).to_be_checked()
    expect(page.locator('[data-net-light="0"]')).to_have_value('redRight')
    page.locator('#network-preset').select_option('remaining')
    expect(page.locator('#network-drawing svg')).to_be_visible()
    # Officer, temporary barrier and road surface, including JSON roundtrip.
    page.locator('#network-preset').select_option('29')
    expect(page.locator('#network-agent')).to_have_value('ns')
    expect(page.locator('#network-drawing .officer-symbol')).to_be_visible()
    control(page,'#network-agent').select_option('none')
    expect(page.locator('#network-drawing .officer-symbol')).to_have_count(0)
    control(page,'[data-net-closed="0"]').check()
    expect(page.locator('#network-drawing .network-closure')).to_be_visible()
    control(page,'[data-net-surface="3"]').check()
    control(page,'[data-net-light="3"]').select_option('flash')
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved_regulation=downloaded.value.path()
    page.locator('#network-preset').select_option('0')
    page.locator('#editor-import').set_input_files(saved_regulation)
    expect(page.locator('[data-net-closed="0"]')).to_be_checked()
    expect(page.locator('[data-net-surface="3"]')).to_be_checked()
    expect(page.locator('[data-net-light="3"]')).to_have_value('flash')
    page.locator('#network-preset').select_option('regulated')
    expect(page.locator('#network-drawing svg')).to_be_visible()
    # Mixed participant types, symbols, and JSON roundtrip.
    page.locator('#network-preset').select_option('18')
    expect(page.locator('[data-net-kind="1"]')).to_have_value('moto')
    expect(page.locator('#network-drawing .motorcycle-symbol')).to_be_visible()
    control(page,'[data-net-kind="1"]').select_option('ped')
    expect(page.locator('#network-drawing .pedestrian-symbol')).to_be_visible()
    expect(page.locator('[data-net-vehicle="1"]')).to_have_value('crossing-0')
    control(page,'[data-net-kind="1"]').select_option('urgent')
    expect(page.locator('#network-drawing .ambulance-symbol')).to_be_visible()
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved_users=downloaded.value.path()
    page.locator('#network-preset').select_option('0')
    page.locator('#editor-import').set_input_files(saved_users)
    expect(page.locator('[data-net-kind="1"]')).to_have_value('urgent')
    # Direct diagram selection, keyboard selection and valid sequence animation.
    page.locator('#network-preset').select_option('14')
    page.locator('#network-try').click()
    page.locator('[data-network-car=B]').click()
    page.locator('[data-network-car=A]').focus();page.keyboard.press('Enter')
    expect(page.locator('#network-order')).to_have_text('B → A')
    control(page,'#network-check').click();expect(page.locator('#network-feedback')).to_contain_text('Respuesta correcta')
    control(page,'#network-replay').click();page.wait_for_timeout(2000)
    assert page.locator('[data-network-car=B]').evaluate('(e)=>e.style.opacity')=='0'
    assert page.locator('[data-network-car=A]').evaluate('(e)=>e.style.opacity')=='0'
    control(page,'#network-reset').click();assert page.locator('[data-network-car=A]').evaluate('(e)=>e.style.opacity')==''
    # Asymmetric entry editing and JSON roundtrip.
    control(page,'#network-layout').select_option('cross')
    control(page,'#network-lanes').select_option('1')
    control(page,'[data-net-arm="0"]').select_option('2')
    assert page.locator('[data-net-sign]').count()==5
    control(page,'#network-add').click()
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved_asym=downloaded.value.path()
    control(page,'#network-layout').select_option('round')
    page.locator('#editor-import').set_input_files(saved_asym)
    expect(page.locator('[data-net-arm="0"]')).to_have_value('2')
    expect(page.locator('[data-net-arm="1"]')).to_have_value('1')
    control(page,'#network-layout').select_option('round');control(page,'#network-arms').select_option('6')
    control(page,'#network-lanes').select_option('2')
    control(page,'#network-add').click();control(page,'#network-add').click();page.locator('#network-overlay').check()
    expect(page.locator('#network-drawing svg')).to_be_visible()
    assert page.locator('[data-net-sign]').count()==6
    with page.expect_download() as downloaded:control(page,'#network-export').click()
    saved=downloaded.value.path()
    control(page,'#network-layout').select_option('cross');control(page,'#network-lanes').select_option('2')
    assert page.locator('[data-net-sign]').count()==8
    page.locator('#editor-import').set_input_files(saved)
    expect(page.locator('#network-layout')).to_have_value('round');expect(page.locator('#network-arms')).to_have_value('6');expect(page.locator('#network-lanes')).to_have_value('2')
    assert page.locator('[data-net-vehicle]').count()==2
    page.locator('#network-preset').select_option('random');expect(page.locator('#network-drawing svg')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # Old JSON opens the unified editor directly.
    page.locator('#editor-import').set_input_files(rail_file)
    expect(page.locator('#editor-status')).to_contain_text('convertido')
    expect(page.locator('#network-layout')).to_have_value('corridor')
    page.locator('#network-open').uncheck()
    expect(page.locator('#network-layout')).to_have_value('corridor')
    expect(page.locator('#network-editor')).to_be_visible()
    page.locator('#editor-import').set_input_files(saved_asym)
    expect(page.locator('#network-open')).to_be_checked()
    expect(page.locator('[data-net-arm="0"]')).to_have_value('2')
    page.locator('#network-open').uncheck()
    expect(page.locator('#network-editor')).to_be_visible()
    page.locator('#network-open').check()
    expect(page.locator('[data-net-arm="0"]')).to_have_value('2')
    # Leaving the editor restores a single legacy workspace.
    page.locator('[data-mode=classic]').click()
    expect(page.locator('#network-editor')).to_be_hidden()
    expect(page.locator('#editor-options')).to_be_hidden()
    expect(page.locator('#scene')).to_be_visible()
    assert page.locator('.tabs button.active').count()==1
    assert not errors,errors
    print('Browser desktop/mobile smoke test, 59 cases, phases, parallel animation, lane editor, direct drag/drop, new symbols, 59 network presets and two-phase transitions, corridors and regulation, direct selection, replay, asymmetric/multilane JSON roundtrip, unified editor, automatic legacy conversion and common importer: OK')
    browser.close()
