"""Render frozen SVG references and current scenes with the same browser.
Cross references are from v0.7.15, except the two classic crossings now rendered by the editor.
The nine roundabout and corridor references remain unchanged from v0.7.14.
Same-browser raster comparison avoids platform-specific PNG baselines.
"""
from pathlib import Path
import base64, json, os, shutil, subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
refs=json.loads((root/'tests/fixtures/visual-v0714.json').read_text(encoding='utf-8'))
current=json.loads(subprocess.check_output(['node','tests/e2e/visual-fixtures.cjs'],cwd=root))
assert current.keys()==refs.keys()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':510,'height':470},device_scale_factor=1)
    def render(svg):
        page.set_content('<style>body{margin:0}svg{display:block;width:510px;height:470px}</style>'+svg)
        return page.locator('svg').screenshot(animations='disabled')
    for key in refs:
        expected=render(refs[key]);actual=render(current[key]);
        # Roads now continue past the old viewport ends. Keep the historical
        # reference for the central scene; the new edge test checks the extensions.
        # A few levels of antialiasing difference are possible for longer paths.
        difference=page.evaluate("""async ([a,b])=>{
            const pixels=async encoded=>{const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();const c=document.createElement('canvas');c.width=510;c.height=470;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(55,40,400,390).data;};
            const x=await pixels(a),y=await pixels(b);let max=0;
            for(let i=0;i<x.length;i++)max=Math.max(max,Math.abs(x[i]-y[i]));return max;
        }""",[base64.b64encode(expected).decode(),base64.b64encode(actual).decode()])
        assert difference<=4,f'Central visual regression: {key}: {difference}' 
        assert page.locator('[data-route-head]').count()==page.locator('[data-network-route]').count()
        assert page.locator('.lane-direction-head').count()>0
        if key.startswith('cross') or key in ('wide','classicCross','classicSkew'):
            # Measure actual painted geometry, not only the snapshot.
            assert page.evaluate("""()=>{
                const within=(body,head)=>{
                    const tip=head.points.getItem(0),b1=head.points.getItem(1),b2=head.points.getItem(2);
                    const base={x:(b1.x+b2.x)/2,y:(b1.y+b2.y)/2};
                    const n=Math.hypot(tip.x-base.x,tip.y-base.y),dx=(tip.x-base.x)/n,dy=(tip.y-base.y)/n;
                    const end=body.getPointAtLength(body.getTotalLength()),gap=(tip.x-end.x)*dx+(tip.y-end.y)*dy;
                    return gap>Number(body.getAttribute('stroke-width'))/2+.5 && gap<n+1 && !body.hasAttribute('marker-end');
                };
                const network=[...document.querySelectorAll('[data-network-route]')];
                const legacy=[...document.querySelectorAll('[data-cross-route]')];
                for(const body of [...network,...legacy]){
                    const id=body.getAttribute('data-network-route')||body.getAttribute('data-cross-route');
                    const head=document.querySelector(`[data-route-head="${id}"],[data-cross-route-head="${id}"]`);
                    const outline=document.querySelector(`[data-cross-route-outline="${id}"]`);
                    if(!head||!outline||!within(body,head)||!within(outline,head))return false;
                    if(body.hasAttribute('data-cross-route')){
                        const full=document.querySelector(`#route-${id}`),end=full.getPointAtLength(full.getTotalLength()),tip=head.points.getItem(0);
                        if(Math.hypot(end.x-tip.x,end.y-tip.y)>.03)return false;
                    }
                }
                const marks=[...document.querySelectorAll('.lane-direction')],heads=[...document.querySelectorAll('.lane-direction-head')];
                if(marks.length!==heads.length||marks.some((m,i)=>!within(m,heads[i])))return false;
                return [...document.querySelectorAll('.network-closure .barrier-stripes')].every(el=>{
                    const b=el.getBBox();return b.x>=-13&&b.y>=-5&&b.x+b.width<=13&&b.y+b.height<=5&&!el.hasAttribute('clip-path')&&!el.hasAttribute('stroke');
                });
            }"""),key
        if key.startswith('work') or key=='classicWork':
            assert page.locator('.roadwork-barrier').count()==4
            assert page.locator('.barrier-stripes').evaluate_all('els=>els.every(el=>{const b=el.getBBox();return b.x>=-13&&b.y>=-5&&b.x+b.width<=13&&b.y+b.height<=5})')
    browser.close()
print(f'Visual regression: {len(refs)} scenes, preserved central geometry (edge extensions tested separately): OK')
