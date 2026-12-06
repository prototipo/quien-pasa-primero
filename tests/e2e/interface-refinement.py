from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright, expect
from editor_navigation import control
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1366,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    expect(page.locator('#title')).to_have_text('Dos coches en un cruce sin señales')
    page.locator('#case-select').select_option('7');expect(page.locator('#description')).not_to_contain_text('prevalece')
    page.locator('[data-mode=random]').click();page.locator('#level').select_option('basic');page.locator('#random-size').select_option('many');expect(page.locator('#random-notice')).to_be_visible();page.locator('#random-size').select_option('two');expect(page.locator('#random-notice')).to_be_hidden();assert page.locator('#cars [data-pick]').count()<=2
    page.locator('[data-mode=editor]').click();page.locator('#network-preset').select_option('0');expect(page.locator('#network-open')).to_be_hidden();expect(page.locator('#network-geometry-detail')).to_be_visible();expect(page.locator('#network-arm-lanes')).to_be_hidden()
    def exported():
        return page.evaluate("""async()=>{let blob;const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;try{URL.createObjectURL=b=>{blob=b;return create.call(URL,b)};HTMLAnchorElement.prototype.click=function(){};document.getElementById('network-export').click();return JSON.parse(await blob.text());}finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;}}""")
    control(page,'[data-net-sign="0"]').select_option('stop');before=exported();control(page,'#network-lanes').select_option('2');after=exported();assert after['vehicles']==before['vehicles'];assert after['entries'][0]['sign']=='stop';page.locator('#network-undo-geometry').click();assert exported()==before
    page.locator('#network-try').click();page.locator('[data-net-pick=A]').click();expect(page.locator('#network-order')).to_have_text('A');page.locator('[data-net-pick=A]').click();expect(page.locator('#network-order')).to_have_text('Sin seleccionar')
    for width in [390,768,1366]:
        page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors;browser.close()
print('Interface refinement: neutral prompts, participant filters, independent contextual controls, geometry migration/undo, reversible answer and mobile: OK')
