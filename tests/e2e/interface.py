"""Public controls introduced in v0.8.10; no private application state."""
from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1366,'height':900})
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    assert page.locator('#case-select option').count()==59
    assert page.locator('#case-select optgroup').count()>3
    page.locator('#case-search').fill('glorieta')
    assert 1<page.locator('#case-select option:not([hidden])').count()<59
    page.locator('#case-search').fill('')
    answer=page.evaluate('Cruces.solveForPlay(Cruces.classics[0]).orders[0]')
    page.locator(f'[data-pick={answer[0]}]').click()
    page.locator('#undo-pick').click()
    assert page.locator('#order .token').count()==0
    for id in answer:page.locator(f'[data-pick={id}]').click()
    page.locator('#check').click();expect(page.locator('#score')).to_have_text('1 / 1')
    page.locator('#progress-open').click();expect(page.locator('#progress-summary')).to_contain_text('Casos clásicos superados: 1 / 59');expect(page.locator('#progress-summary')).to_contain_text('Casos clásicos: 1 / 1');page.locator('#progress-close').click()
    page.locator('#edit-case').click();expect(page.locator('#network-editor')).to_be_visible()
    page.locator('#network-preset').select_option('empty');expect(page.locator('[data-network-car]')).to_have_count(0)
    page.locator('#network-preset').select_option('1')
    before=page.locator('#network-drawing').inner_html()
    page.locator('[data-edit-section=geometry]').click();page.locator('#network-layout').select_option('round')
    page.locator('#network-undo-geometry').click();assert page.locator('#network-drawing').inner_html()==before
    page.locator('[data-mode=random]').click();before=page.locator('#scene').inner_html();page.locator('[data-mode=classic]').click();page.locator('[data-mode=random]').click();assert page.locator('#scene').inner_html()==before
    page.locator('[data-mode=challenge]').click();page.locator('#check').click();page.locator('#next-challenge').click();before=page.locator('#scene').inner_html();page.locator('[data-mode=editor]').click();page.locator('[data-mode=challenge]').click();expect(page.locator('#kicker')).to_contain_text('2 / 5');assert page.locator('#scene').inner_html()==before;expect(page.locator('#hint')).to_be_hidden();expect(page.locator('#reveal')).to_be_hidden()
    for width in [390,768,1366]:
        page.set_viewport_size({'width':width,'height':900})
        for mode in ['classic','random','challenge','editor']:
            page.locator(f'[data-mode={mode}]').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,mode)
    assert not errors,errors
    browser.close()
print('Interface: grouped cases, search, undo, progress, copy, unified presets, geometry recovery, challenge persistence and responsive widths: OK')
