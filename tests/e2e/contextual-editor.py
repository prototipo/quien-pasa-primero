"""Contextual editor: real interactions, preservation and lane-centered signals."""
from pathlib import Path
import json, os, shutil, math
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    page.locator('[data-mode=editor]').click()
    expect(page.locator('#network-edit-geometry')).to_be_visible()
    expect(page.locator('#network-edit-signals')).to_be_hidden()
    expect(page.locator('#network-answer')).to_be_hidden()
    expect(page.locator('#network-menu')).not_to_have_attribute('open','')
    expect(page.locator('#network-sequence-seconds')).to_have_count(0)
    page.locator('#network-preset').select_option('1')
    page.locator('[data-network-car=A]').click()
    expect(page.locator('#network-edit-vehicles')).to_be_visible()
    expect(page.locator('#network-vehicle-target')).to_have_value('A')
    expect(page.locator('#network-vehicles .approach:visible')).to_have_count(1)
    page.locator('[data-network-entry="2"]').focus();page.keyboard.press('Enter')
    expect(page.locator('#network-edit-signals')).to_be_visible()
    expect(page.locator('#network-signal-target')).to_have_value('2')
    expect(page.locator('#network-controls .approach:visible')).to_have_count(1)
    page.locator('[data-net-sign="2"]').select_option('yield')
    # Click the visible sign to reopen its own editor.
    page.locator('[data-edit-section=geometry]').click()
    page.locator('[data-network-signal="2"] .lane-sign').click()
    expect(page.locator('#network-signal-target')).to_have_value('2')
    expect(page.locator('#network-edit-signals')).to_be_visible()
    def exported():
        # Inspect the actual exported Blob without hitting Chromium's multiple-download limit.
        # Actual downloads and import are also exercised by browser.py and editor-views.py.
        return page.evaluate("""async()=>{let blob;const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;try{URL.createObjectURL=b=>{blob=b;return create.call(URL,b)};HTMLAnchorElement.prototype.click=function(){};document.getElementById('network-export').click();return JSON.parse(await blob.text());}finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;}}""")
    original=exported()
    page.locator('#network-try').click()
    expect(page.locator('#network-config')).to_be_hidden()
    expect(page.locator('#network-answer')).to_be_visible()
    page.locator('[data-network-car=A]').click()
    expect(page.locator('#network-order')).to_have_text('A')
    page.locator('#network-back').click()
    expect(page.locator('#network-answer')).to_be_hidden()
    assert exported()==original
    page.locator('[data-edit-section=geometry]').click();page.locator('#network-lanes').select_option('2')
    page.locator('#network-geometry-detail summary').click()
    page.locator('[data-edit-section=signals]').click();page.locator('#network-open').check()
    for i in range(8):
        page.locator('#network-signal-target').select_option(str(i));page.locator(f'[data-net-sign="{i}"]').select_option('yield')
    # Verify anchor lies on the actual entry polyline for every lane. Repeat for skew and round.
    def centered():
        return page.locator('[data-network-signal]').evaluate_all('''els=>els.every(e=>{const lane=document.querySelector('[data-network-entry="'+e.dataset.networkSignal+'"]');const p=lane.getPointAtLength(0), q=lane.getPointAtLength(lane.getTotalLength()), m=e.transform.baseVal.getItem(0).matrix, dx=q.x-p.x, dy=q.y-p.y;return Math.abs((m.e-p.x)*dy-(m.f-p.y)*dx)/Math.hypot(dx,dy)<0.001;})''')
    assert centered()
    page.locator('[data-edit-section=geometry]').click();page.locator('#network-skew').check();assert centered()
    page.locator('#network-layout').select_option('round');page.locator('#network-arms').select_option('5');assert centered()
    # Tramos especiales: geometry contains all supported families and their states.
    page.locator('#network-layout').select_option('corridor')
    expect(page.locator('#network-arms-field')).to_be_hidden()
    expect(page.locator('#network-lanes-field')).to_be_hidden()
    expect(page.locator('[data-edit-section=signals]')).to_be_hidden()
    expect(page.locator('[data-edit-section=environment]')).to_be_hidden()
    expect(page.locator('#corridor-family')).to_be_visible()
    families={'narrow':['first0','first1','unknown'],'works':['work0','work1','workStop'],'merge':['merge'],'rail':['railOpen','railClosed','railMoving','railJam0','railJam1'],'change':['changeLeft','changeRight'],'slope':['slope0','slope1']}
    for family,conditions in families.items():
        page.locator('#corridor-family').select_option(family)
        assert page.locator('#corridor-condition option').evaluate_all('(xs)=>xs.map(x=>x.value)')==conditions
        for condition in conditions:
            if len(conditions)>1:page.locator('#corridor-condition').select_option(condition)
            else:expect(page.locator('#corridor-condition')).to_be_hidden()
            assert exported()['corridor']['condition']==condition
    page.locator('#corridor-family').select_option('rail')
    page.locator('#corridor-condition').select_option('railMoving')
    page.locator('#corridor-orientation').select_option('3')
    before=exported();page.locator('#network-display-detail summary').click();assert exported()==before
    page.locator('#network-display-detail summary').click();assert exported()==before
    page.locator('#network-layout').select_option('cross')
    expect(page.locator('#network-arms-field')).to_be_visible()
    expect(page.locator('#network-lanes-field')).to_be_visible()
    expect(page.locator('#corridor-family')).to_have_count(0)
    for width in [1280,390]:
        page.set_viewport_size({'width':width,'height':1000})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        expect(page.locator('#network-drawing')).to_be_visible()
        expect(page.locator('#network-try')).to_be_visible()
    page.set_viewport_size({'width':1280,'height':1000});page.locator('#network-menu summary').click() if page.locator('#network-menu').evaluate('(e)=>e.open') else None
    page.locator('#network-preset').select_option('1');page.locator('[data-edit-section=geometry]').click()
    if os.getenv('QPP_EDITOR_SCREENSHOT'):page.screenshot(path=os.environ['QPP_EDITOR_SCREENSHOT'],full_page=True)
    assert not errors,errors
    print('Contextual editor: tabs, direct selection, keyboard, solving/editing separation, JSON preservation, centered signals (eight lanes, skew and round), six corridor families / 16 conditions, desktop/mobile: OK')
    browser.close()
