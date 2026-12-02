"""Regression of editor control sizing, visual clipping and view preservation."""
from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright, expect
from editor_navigation import control
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    page.locator('[data-mode=editor]').click()
    page.locator('[data-edit-section=signals]').click()
    expect(page.locator('#network-agent')).to_be_visible()
    expect(page.locator('#network-skew')).to_be_hidden()
    expect(page.locator('#network-road-closures')).to_be_hidden()
    expect(page.locator('#network-sequence-config')).to_be_hidden()
    expect(page.locator('#network-overlay')).to_be_hidden()
    page.locator('#network-open').check()
    for width in [1280,390]:
        page.set_viewport_size({'width':width,'height':1000})
        box=control(page,'#network-skew').bounding_box(); agent=control(page,'#network-agent').bounding_box()
        assert 14<=box['width']<=18 and 14<=box['height']<=18,box
        assert 30<=agent['height']<=48,agent
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size({'width':1280,'height':1000})
    control(page,'#network-skew').check()
    control(page,'#network-agent').select_option('ns')
    control(page,'[data-net-surface="3"]').check()
    control(page,'[data-net-closed="0"]').check()
    clip=page.locator('.network-closure .barrier-stripes')
    expect(clip).to_be_visible()
    expect(clip).to_have_attribute('clip-path','url(#barrier-clip-closure-0-0)')
    assert page.locator('#barrier-clip-closure-0-0 rect').get_attribute('width')=='26'
    def exported():
        with page.expect_download() as downloaded: control(page,'#network-export').click()
        return json.loads(downloaded.value.path().read_text(encoding='utf-8'))
    original=exported()
    page.locator('#network-open').uncheck()
    expect(page.locator('#network-skew')).to_be_hidden()
    expect(page.locator('#network-advanced-summary')).to_contain_text('cruce oblicuo')
    expect(page.locator('#network-advanced-summary')).to_contain_text('cierres de carril')
    assert exported()==original
    page.locator('#network-open').check()
    expect(control(page,'#network-skew')).to_be_checked()
    expect(page.locator('[data-net-closed="0"]')).to_be_checked()
    expect(page.locator('[data-net-surface="3"]')).to_be_checked()
    assert exported()==original
    # Multilane view: mixed values remain mixed until a deliberate bulk change.
    control(page,'#network-lanes').select_option('2')
    control(page,'[data-net-sign="0"]').select_option('stop')
    control(page,'[data-net-sign="1"]').select_option('yield')
    control(page,'[data-net-light="0"]').select_option('red')
    control(page,'[data-net-light="1"]').select_option('green')
    original=exported()
    page.locator('#network-open').uncheck()
    expect(control(page,'[data-net-access-sign="0"]')).to_have_value('mixed')
    expect(control(page,'[data-net-access-light="0"]')).to_have_value('mixed')
    expect(page.locator('[data-net-sign="0"]')).to_be_hidden()
    assert exported()==original
    control(page,'[data-net-access-sign="0"]').select_option('stop')
    page.locator('#network-open').check()
    expect(page.locator('[data-net-sign="0"]')).to_have_value('stop')
    expect(page.locator('[data-net-sign="1"]')).to_have_value('stop')
    expect(page.locator('[data-net-light="0"]')).to_have_value('red')
    expect(page.locator('[data-net-light="1"]')).to_have_value('green')
    page.locator('#network-preset').select_option('40')
    control(page,'#corridor-family').select_option('works')
    control(page,'#corridor-condition').select_option('work1')
    for direction in ['0','1','2','3']:
        control(page,'#corridor-orientation').select_option(direction)
        expect(page.locator('.barrier-stripes')).to_have_count(4)
        assert page.locator('.barrier-stripes').evaluate_all("els=>els.every(el=>{const id=el.getAttribute('clip-path').slice(5,-1);const rect=document.getElementById(id)?.querySelector('rect');return rect?.getAttribute('width')==='26'&&rect.getAttribute('height')==='10';})")
    assert not errors,errors
    print('Editor: desktop/mobile control sizes, clipped barriers (four orientations), same JSON across views, mixed signals and explicit bulk edit: OK')
    browser.close()
