"""Compare rendered arrows for identical exercises in all actual UI modes."""
from pathlib import Path
import json, os, shutil, io
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    comparison=browser.new_page(viewport={'width':510,'height':470},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    def markup(selector):return page.locator(selector+' svg').evaluate('(e)=>e.outerHTML')
    def raster(svg):
        comparison.set_content('<style>body{margin:0}svg{display:block;width:510px;height:470px}</style>'+svg)
        return comparison.locator('svg').screenshot(animations='disabled')
    def arrows(svg):
        comparison.set_content(svg)
        return comparison.locator('[data-network-route],[data-cross-route-outline],[data-route-head],.lane-direction,.lane-direction-head').evaluate_all('xs=>xs.map(e=>e.outerHTML)')
    def import_s(s):
        page.locator('[data-mode=editor]').click()
        page.locator('#editor-import').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(s).encode()})
        expect(page.locator('#editor-status')).to_contain_text('Situación importada' if 'schemaVersion' in s else 'convertido')
    captures=[];count=0
    def compare(s,legacy,label,template=False):
        n=page.evaluate('s=>Cruces.copyBasicScenario(s)',s);assert n
        import_s(n);editor=markup('#network-drawing')
        assert arrows(legacy)==arrows(editor),label
        assert raster(legacy)==raster(editor),label
        if os.getenv('QPP_CROSS_CAPTURE'):captures.append((label,raster(legacy),raster(editor)))
        page.locator('[data-edit-section=geometry]').click();page.locator('#network-geometry-detail summary').click();assert arrows(markup('#network-drawing'))==arrows(editor)
        page.locator('#network-geometry-detail summary').click()
        if template:
            import_s(s);compat=markup('#network-drawing');assert arrows(compat)==arrows(editor),label+' compatibility'
    # Four representative classic shapes. Determine indices from the actual catalogue.
    indices=page.evaluate('''()=>{const a=Cruces.classics;return [a.findIndex(s=>!s.skew&&!s.extension&&!s.round&&!s.lanes&&s.cars.some(c=>c.turn==='right')),a.findIndex(s=>s.skew),a.findIndex(s=>s.lanes===2&&!s.extension),a.findIndex(s=>s.extension?.type==='turn')]}''')
    for i,label in zip(indices,['Clásico · recto','Clásico · oblicuo','Clásico · dos carriles','Clásico · giro exclusivo']):
        assert i>=0
        page.locator('[data-mode=classic]').click();page.locator('#case-select').select_option(str(i));s=page.evaluate('(i)=>Cruces.classics[i]',i)
        compare(s,markup('#scene'),label,True);count+=1
    # Seed the actual random/challenge modes and compute the same exercise independently.
    for mode,level in [('random','basic'),('random','lanes'),('random','surface'),('challenge','basic')]:
        if mode=='random':
            page.locator('[data-mode=random]').click();page.locator('#level').select_option(level)
        s=page.evaluate('''(level)=>{const make=()=>{let seed=71600;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)};Math.random=make();return Cruces.random(level,make());}''',level)
        if mode=='random':page.locator('#new').click()
        else:page.locator('[data-mode=challenge]').click()
        compare(s,markup('#scene'),f'{mode} · {level}');count+=1
    assert not errors,errors
    if os.getenv('QPP_CROSS_CAPTURE'):
        from PIL import Image,ImageDraw
        chosen=[captures[i] for i in [0,1,2,7]]
        canvas=Image.new('RGB',(1020,4*290+40),'white');d=ImageDraw.Draw(canvas)
        d.text((16,12),'Modos de juego',fill='#183c36');d.text((526,12),'Editor (mismo escenario)',fill='#183c36')
        for i,(label,a,b) in enumerate(chosen):
            y=40+i*290;d.text((16,y),label,fill='#183c36');d.text((526,y),label,fill='#183c36')
            for x,raw in [(0,a),(510,b)]:
                im=Image.open(io.BytesIO(raw)).convert('RGB');im.thumbnail((510,266));canvas.paste(im,(x+(510-im.width)//2,y+20))
        canvas.save(os.environ['QPP_CROSS_CAPTURE'])
    browser.close()
print(f'Shared crossing browser rendering: {count} paired scenes, editor/advanced/legacy import/classic/random/challenge: identical arrows and game/editor raster: OK')
