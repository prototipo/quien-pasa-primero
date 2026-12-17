"""Context and help must not shift the board or the controls."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright, expect
from editor_navigation import control

root = Path(__file__).resolve().parents[2]
html = (root / '.build' / 'standalone.html').read_text(encoding='utf-8')

def top(page, selector):
    return page.locator(selector).evaluate('e => e.getBoundingClientRect().top + scrollY')

def bottom(page, selector):
    return page.locator(selector).evaluate('e => e.getBoundingClientRect().bottom + scrollY')

def positions(page, *selectors):
    return tuple(top(page, selector) for selector in selectors)

def import_json(page, raw):
    page.locator('#editor-import').set_input_files({
        'name': 'scenario.json', 'mimeType': 'application/json', 'buffer': raw
    })

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox'])
    for width in (1366, 390):
        page = browser.new_page(viewport={'width': width, 'height': 900})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())
        page.set_content(html)
        panel = page.locator('#editor-information')
        expect(panel).to_be_hidden()
        page.locator('[data-mode=editor]').click()
        page.locator('#network-preset').select_option('empty')
        expect(panel).to_be_visible()
        expect(page.locator('#editor-information-temporal')).to_be_hidden()
        expect(page.locator('#network-advanced-summary')).to_be_hidden()
        control(page, '[data-net-surface="0"]')
        baseline = positions(page, '#network-drawing', '.network-tabs')
        page.locator('[data-net-surface="0"]').check()
        expect(page.locator('#network-advanced-summary')).to_contain_text('accesos sin pavimentar')
        assert positions(page, '#network-drawing', '.network-tabs') == baseline
        control(page, '[data-net-closed="0"]').check()
        expect(page.locator('#network-advanced-summary')).to_contain_text('cierres de carril')
        assert positions(page, '#network-drawing', '.network-tabs') == baseline
        assert top(page, '#network-advanced-summary') > bottom(page, '#network-editor')
        guide = page.locator('#editor-information-static .editor-guide summary')
        guide.click()
        assert positions(page, '#network-drawing', '.network-tabs') == baseline
        guide.click()
        assert positions(page, '#network-drawing', '.network-tabs') == baseline
        control(page, '[data-net-closed="0"]').uncheck()
        control(page, '[data-net-surface="0"]').uncheck()
        expect(page.locator('#network-advanced-summary')).to_be_hidden()
        assert positions(page, '#network-drawing', '.network-tabs') == baseline

        # Corridor conditions, still available, after the road.
        control(page, '#network-layout').select_option('corridor')
        expect(page.locator('#network-context')).to_be_visible()
        assert top(page, '#network-context') > bottom(page, '#network-editor')
        page.locator('#network-preset').select_option('temporal-example-merge')
        expect(page.locator('#editor-information-static')).to_be_hidden()
        expect(page.locator('#editor-information-temporal')).to_be_visible()
        expect(page.locator('#temporal-source')).to_contain_text('A se incorpora entre B y C')
        temporal_positions = positions(page, '#temporal-clock', '#temporal-drawing', '#temporal-arrivals')
        for guide in page.locator('#editor-information-temporal .editor-guide summary').all():
            guide.click()
            assert positions(page, '#temporal-clock', '#temporal-drawing', '#temporal-arrivals') == temporal_positions
            guide.click()
        assert top(page, '#temporal-source') > bottom(page, '#temporal-dialog')
        assert bottom(page, '#editor-information') <= top(page, 'aside.notice')
        # Importing the same configuration changes the source/status messages, not the workspace's position.
        raw = (root / 'content' / 'examples' / 'temporal-reactive-merge.json').read_bytes()
        import_json(page, raw)
        expect(page.locator('#editor-status')).to_have_text('Simulación temporal importada.')
        expect(page.locator('#editor-action-error')).to_be_empty()
        assert positions(page, '#temporal-clock', '#temporal-drawing', '#temporal-arrivals') == temporal_positions
        import_json(page, b'{')
        expect(page.locator('#editor-action-error')).to_contain_text('No se pudo importar')
        expect(page.locator('#editor-status')).to_be_empty()
        assert top(page, '#editor-action-error') < top(page, '#temporal-clock')
        import_json(page, raw)
        expect(page.locator('#editor-action-error')).to_be_empty()
        assert positions(page, '#temporal-clock', '#temporal-drawing', '#temporal-arrivals') == temporal_positions
        page.locator('#editor-static').click()
        expect(page.locator('#editor-status')).to_contain_text('Se conserva el borrador temporal')
        expect(page.locator('#editor-information-static')).to_be_visible()
        expect(page.locator('#editor-information-temporal')).to_be_hidden()
        for mode in ('classic', 'random', 'challenge'):
            page.locator(f'[data-mode={mode}]').click()
            expect(panel).to_be_hidden()
            expect(page.locator('#editor-action-error')).to_be_hidden()
            expect(page.locator('#description')).to_be_visible()
            assert top(page, '#description') < top(page, '#scene')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        page.close()
    browser.close()
print('Editor information: static/temporal context, opening guides, import feedback, practice and geometry stability desktop/mobile OK')
