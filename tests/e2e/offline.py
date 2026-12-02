"""Exercise the actual compiled site, nested Pages paths, and its service worker."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
import os, shutil
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[2]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print("HTTP:", fmt % args, flush=True)

with TemporaryDirectory() as temp:
    shutil.copytree(ROOT/'dist',Path(temp)/'quien-pasa-primero')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temp))
    thread=Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
            context=browser.new_context()
            page=context.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.on('console', lambda msg: print('Browser:', msg.type, msg.text, flush=True) if msg.type in ('error','warning') else None)
            page.on('requestfailed', lambda req: print('Request failed:', req.url, req.failure, flush=True))
            url=f'http://127.0.0.1:{server.server_port}/quien-pasa-primero/'
            # Simulate statistics saved by an earlier release, without a new account or storage key.
            page.goto(url)
            # Do not navigate away while the first registration is still installing.
            # The application itself must register the worker; the test never registers one.
            try:
                page.wait_for_function("""async () => {
                    const reg = await navigator.serviceWorker.getRegistration();
                    return reg?.active?.state === 'activated';
                }""", timeout=45000)
                page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=15000)
            except Exception:
                print('Service worker diagnostic:', page.evaluate("""async () => {
                    const reg = await navigator.serviceWorker.getRegistration();
                    return { secure: isSecureContext, scope: reg?.scope,
                        installing: reg?.installing?.state, waiting: reg?.waiting?.state,
                        active: reg?.active?.state, controller: navigator.serviceWorker.controller?.scriptURL,
                        caches: await caches.keys() };
                }"""), flush=True)
                raise
            assert page.evaluate('navigator.serviceWorker.controller.scriptURL') == url + 'sw.js'
            page.evaluate("localStorage.setItem('cruces-v1', JSON.stringify({correct:7,total:9}))")
            page.reload();expect(page.locator('#score')).to_have_text('7 / 9')
            page.wait_for_function("navigator.serviceWorker.controller !== null")
            page.locator('[data-pick=B]').click();page.locator('[data-pick=A]').click();page.locator('#check').click()
            expect(page.locator('#score')).to_have_text('8 / 10')
            context.set_offline(True)
            page.reload(wait_until='load');expect(page.locator('#score')).to_have_text('8 / 10')
            page.locator('[data-mode=random]').click();page.locator('#new').click();expect(page.locator('#scene svg')).to_be_visible()
            assert not errors,errors
            context.close()
            # No server or network is needed for the single-file edition.
            standalone=browser.new_context(offline=True)
            page=standalone.new_page();page.goto((ROOT/'.build/standalone.html').as_uri())
            expect(page.locator('#svg-A')).to_be_visible();page.locator('[data-pick=B]').click();page.locator('[data-pick=A]').click();page.locator('#check').click();expect(page.locator('#feedback')).to_contain_text('Respuesta correcta')
            standalone.close();browser.close()
            print('Compiled Pages subpath, previous statistics, service-worker offline reload, standalone file: OK')
    finally: server.shutdown();server.server_close();thread.join()
