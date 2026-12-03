"""Render frozen SVG references and current scenes with the same browser.
Cross references are from v0.7.12; other references are reviewed v0.7.14 scenes.
Same-browser raster comparison avoids platform-specific PNG baselines.
"""
from pathlib import Path
import json, os, shutil, subprocess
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
        assert actual==expected,f'Visual regression: {key}'
        if key not in ('cross','wide'):
            assert page.locator('[data-route-head]').count()==page.locator('[data-network-route]').count()
            assert page.locator('.lane-direction-head').count()>0
        if key.startswith('work') or key=='classicWork':
            assert page.locator('.roadwork-barrier').count()==4
            assert page.locator('.barrier-stripes').evaluate_all('els=>els.every(el=>{const b=el.getBBox();return b.x>=-13&&b.y>=-5&&b.x+b.width<=13&&b.y+b.height<=5})')
    browser.close()
print(f'Visual regression: {len(refs)} scenes, original crossings and reviewed roundabout / corridor snapshots: OK')
