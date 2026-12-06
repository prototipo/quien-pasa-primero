"""Reveal a valid solution in the answer controls, without awarding points."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    initial=page.locator('#score').inner_text()
    statuses=set();empty=0;partial=0
    for i in range(page.evaluate('Cruces.classics.length')):
        page.locator('#case-select').select_option(str(i))
        r=page.evaluate('(i)=>Cruces.solveForPlay(Cruces.classics[i])',i)
        page.locator('#reveal').click()
        statuses.add(r['status'])
        expect(page.locator('#feedback')).to_contain_text('Solución del cruce')
        expect(page.locator('#check')).to_be_disabled()
        if r['status']=='solved':
            expect(page.locator('#uncertain')).not_to_be_checked()
            assert page.locator('#order .token').all_text_contents()==r['orders'][0]
            if not r['orders'][0]:empty+=1;expect(page.locator('#order')).to_contain_text('Ningún participante puede pasar')
            if r['blocked']:partial+=1
        else:
            expect(page.locator('#uncertain')).to_be_checked()
            expect(page.locator('#order')).to_contain_text('Sin orden completo')
    assert empty and partial and len(statuses)>1
    expect(page.locator('#score')).to_have_text(initial)
    page.locator('[data-mode=challenge]').click()
    for i in range(5):
        expect(page.locator('#reveal')).to_be_hidden()
        expect(page.locator('#hint')).to_be_hidden()
        page.locator('#check').click()
        if i<4:page.locator('#next-challenge').click()
    expect(page.locator('#feedback')).to_contain_text('Desafío terminado:')
    expect(page.locator('.challenge-review > li')).to_have_count(5)
    expect(page.locator('#next-challenge')).to_have_text('Otro desafío')
    initial=page.locator('#score').inner_text()
    page.locator('[data-mode=random]').click();page.locator('#reveal').click()
    expect(page.locator('#feedback')).to_contain_text('Solución del cruce')
    page.locator('[data-mode=editor]').click()
    statuses=set();empty=0;partial=0
    for i in range(page.evaluate('Cruces.networkClassics.length')):
        page.locator('#network-preset').select_option(str(i));page.locator('#network-try').click()
        r=page.evaluate('(i)=>Cruces.solveExercise(Cruces.networkClassics[i].scenario)',i)
        page.locator('#network-reveal').click();statuses.add(r['status'])
        expect(page.locator('#network-feedback')).to_contain_text('Solución de la situación')
        if r['status']=='solved':
            expect(page.locator('#network-uncertain')).not_to_be_checked()
            expect(page.locator('#network-order')).to_have_text(' → '.join(r['orders'][0]) or 'Ningún participante puede pasar')
            for id in r['orders'][0]:expect(page.locator(f'[data-net-pick={id}]')).to_have_attribute('aria-pressed','true')
            if not r['orders'][0]:empty+=1
            if r['blocked']:partial+=1
        else:
            expect(page.locator('#network-uncertain')).to_be_checked()
            expect(page.locator('#network-order')).to_have_text('Sin orden completo')
        page.locator('#network-reset').click()
        expect(page.locator('#network-order')).to_have_text('Sin seleccionar')
        expect(page.locator('#network-uncertain')).not_to_be_checked()
        page.locator('#network-back').click()
    assert empty and partial and len(statuses)>1
    expect(page.locator('#score')).to_have_text(initial)
    page.set_viewport_size({'width':390,'height':900});page.locator('#network-try').click()
    expect(page.locator('#network-reveal')).to_be_visible();page.locator('#network-reveal').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    print('Reveal: 59 classic and 59 network cases, blocked/cyclic/empty orders, challenge requires submission, random, reset and mobile: OK')
    browser.close()
