"""Check painted road continuity at the actual responsive viewport edges."""
from pathlib import Path
import base64, os, shutil
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1366,'height':768},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((root/'.build'/'standalone.html').read_text(encoding='utf-8'))
    def check(selector, horizontal=True, vertical=True):
        scene=page.locator(selector);expect(scene).to_be_visible()
        svg=scene.locator('svg');expect(svg).to_be_visible()
        data=svg.evaluate('''e=>{const m=e.getScreenCTM();return {x:Math.hypot(m.a,m.b),y:Math.hypot(m.c,m.d)}}''')
        assert abs(data['x']-data['y'])<.0001, 'Distorted scene'
        raw=scene.screenshot(animations='disabled')
        result=page.evaluate('''async encoded=>{const i=new Image();i.src='data:image/png;base64,'+encoded;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const {width:w,height:h}=c;
            const road=(a,b)=>{const [r,g,z]=x.getImageData(a,b,1,1).data;return Math.abs(r-72)+Math.abs(g-84)+Math.abs(z-89)<8};
            const edge=(side)=>{const horizontal=side<2,mid=Math.floor((horizontal?h:w)/2);let n=0;for(let k=mid-22;k<mid+22;k++){const a=horizontal?(side===0?2:w-3):k,b=horizontal?k:(side===2?2:h-3);if(road(a,b))n++;}return n;};return [0,1,2,3].map(edge);
        }''',base64.b64encode(raw).decode())
        if horizontal: assert min(result[:2])>=10,(selector,result)
        if vertical: assert min(result[2:])>=10,(selector,result)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for w,h in [(1366,768),(1920,900),(768,900),(390,844)]:
        page.set_viewport_size({'width':w,'height':h});check('#scene')
    page.set_viewport_size({'width':1366,'height':768})
    page.locator('[data-mode=editor]').click();page.locator('#network-preset').select_option('0');check('#network-drawing')
    page.locator('#network-menu summary').click();page.locator('#network-temporal').click();page.locator('#temporal-examples').select_option('temporal-example');check('#temporal-drawing')
    page.locator('#temporal-examples').select_option('temporal-example-round');check('#temporal-drawing',horizontal=False,vertical=False)
    # The five radial approaches must all reach the panel boundary. Test the
    # asphalt off the centre markings at the projected boundary of each arm.
    raw=page.locator('#temporal-drawing').screenshot(animations='disabled')
    count=page.evaluate('''async encoded=>{const i=new Image();i.src='data:image/png;base64,'+encoded;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const {width:w,height:h}=c;
        let count=0;for(let a=0;a<5;a++){const dx=Math.sin(a*2*Math.PI/5),dy=-Math.cos(a*2*Math.PI/5),t=Math.min((w/2-5)/Math.max(Math.abs(dx),1e-8),(h/2-5)/Math.max(Math.abs(dy),1e-8));
            let hits=0;for(let z=-8;z<=8;z++){const px=Math.round(w/2+t*dx+z*dy),py=Math.round(h/2+t*dy-z*dx);if(px<0||py<0||px>=w||py>=h)continue;const [r,g,b]=x.getImageData(px,py,1,1).data;if(Math.abs(r-72)+Math.abs(g-84)+Math.abs(b-89)<8)hits++;}if(hits>=4)count++;
        }return count;
    }''',base64.b64encode(raw).decode());assert count==5,count
    page.locator('#temporal-examples').select_option('temporal-example-corridor');check('#temporal-drawing',horizontal=False,vertical=True)
    assert not errors,errors
    browser.close()
print('Responsive road edges: uniform scale, asphalt at the viewport edges, practice/editor/temporal, no horizontal overflow: OK')
