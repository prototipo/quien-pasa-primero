"""Smoke test with Playwright and an installed Chromium (CHROMIUM_PATH optional)."""
from pathlib import Path
import os, shutil, subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
subprocess.run(['python',str(root/'build-standalone.py')],check=True)
with sync_playwright() as p:
    path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium')
    browser=p.chromium.launch(executable_path=path,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root.parent/'quien-pasa-primero.html').read_text(encoding='utf-8'))
    page.wait_for_selector('#svg-A')
    page.locator('[data-pick=B]').click();page.locator('[data-pick=A]').click();page.locator('#check').click()
    assert 'Respuesta correcta' in page.locator('#feedback').inner_text()
    page.locator('#replay').click();page.wait_for_timeout(2100)
    assert page.locator('#svg-A').evaluate('(el)=>el.style.opacity')=='0'
    page.locator('#case-select').select_option('9');page.locator('#uncertain').check();page.locator('#check').click()
    assert 'Respuesta correcta' in page.locator('#feedback').inner_text()
    page.locator('[data-mode=editor]').click();page.locator('#phase').select_option('allred');page.locator('#solve-editor').click()
    assert 'Ningún coche puede pasar' in page.locator('#feedback').inner_text()
    page.locator('#shape').select_option('1');page.locator('#phase').select_option('none');page.locator('#solve-editor').click()
    assert 'Solución del cruce' in page.locator('#feedback').inner_text()
    page.locator('[data-mode=random]').click();page.locator('#new').click()
    page.locator('[data-mode=challenge]').click();page.locator('#check').click();page.locator('#next-challenge').click()
    assert '2 / 5' in page.locator('#kicker').inner_text()
    page.set_viewport_size({'width':390,'height':844});page.locator('[data-mode=editor]').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    print('Browser desktop/mobile smoke test: OK')
    browser.close()
