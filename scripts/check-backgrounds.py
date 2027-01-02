"""Local integration test. Run with Python, Playwright and Chrome against an assembled site."""
import hashlib
import json
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
manifest = json.loads((root / 'Pro/backgrounds.json').read_text())
article = '/article/943c2cdf/'
blocked = {}
requests = []
errors = []


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in blocked:
            blocked[path].wait(12)
        if not (root / path.lstrip('/')).exists():
            self.path = '/404.html'
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write((root / '404.html').read_bytes())
            return
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def new_page(mobile=False):
    context = browser.new_context(
        viewport={'width': 390, 'height': 844} if mobile else {'width': 1366, 'height': 840},
        has_touch=mobile, is_mobile=mobile)
    page = context.new_page()
    page.set_default_timeout(10000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: requests.append(urlsplit(req.url).path) if req.url.startswith(origin) else None)
    requests.clear()
    return page


def backgrounds():
    return [path for path in requests if path.endswith('.webp')]


def check_image(page, key):
    # Compare the displayed blob with the published file, without requesting that file again.
    page.wait_for_selector('.panorama')
    digest = page.locator('.panorama').evaluate("""async el => {
      const url = getComputedStyle(el).backgroundImage.slice(5,-2)
      const data = await (await fetch(url)).arrayBuffer()
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
    }""")
    expected = (root / manifest[key].lstrip('/')).read_bytes()
    assert bytes(digest) == hashlib.sha256(expected).digest(), (key, backgrounds())


def wait_for_cache(page, version, count):
    for _ in range(150):
        if page.evaluate("""async ([version,count]) =>
          (await (await caches.open('zhao05-'+version+'-background')).keys()).length === count""",
                         [version, count]):
            return
        page.wait_for_timeout(100)
    raise AssertionError((backgrounds(), errors))


def check_home_footer(page):
    layer = page.locator('.home .panorama')
    layer.wait_for()
    rect = layer.bounding_box()
    footer = page.locator('footer').bounding_box()
    assert rect['y'] + rect['height'] <= footer['y'], (page.url, rect, footer)
    assert page.locator('footer a:visible').count() == 3


def test_home_footer():
    p = new_page()
    for path in ['/', '/Pro/']:
        p.goto(origin + path)
        check_home_footer(p)
        p.locator('.theme-toggle.desktop').click()
        check_home_footer(p)
        p.locator('.theme-toggle.desktop').click()
    p.context.close()
    print('PASS home background stays above footer in Lite and Pro')


def test_idle():
    p = new_page()
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    assert p.locator('.panorama').evaluate('e=>getComputedStyle(e).animationDuration') == '0.2s'
    assert backgrounds()[0] == manifest['/']
    assert not any('/shared/search/' in path or '943c2cdf' in path for path in requests)
    wait_for_cache(p, 'pro', len(manifest))
    assert backgrounds() == list(manifest.values()), backgrounds()
    requests.clear()
    p.reload()
    check_image(p, '/')
    assert not p.locator('.panorama.fade').count()
    for path, key in [('/knowledge/juexian/', '/knowledge/juexian/'),
                      ('/knowledge/zhuxianzhen/', '/knowledge/zhuxianzhen/'),
                      ('/blog/', '/blog/'), ('/blog/3bdf924f/', '/blog/'),
                      ('/resume/', 'default'), ('/404.html', '/404.html'),
                      ('/blog/page/99999/', '/404.html')]:
        p.goto(origin + '/Pro' + path)
        check_image(p, key)
    assert not backgrounds(), backgrounds()
    p.context.close()
    print('PASS idle ordering, persistent reuse, blogs, resume, errors and Pro deep 404')


def article_folders(nodes, prefix=''):
    for node in nodes:
        if node.get('path') == article:
            return []
        if 'children' in node:
            key = prefix + node['title']
            rest = article_folders(node['children'], key + '/')
            if rest is not None:
                return [key, *rest]


def test_navigation():
    p = new_page()
    target = '/knowledge/zhuxian/'
    late = manifest['/knowledge/xinfa/']
    blocked[late] = Event()
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    link = p.locator('main a[href="/Pro/knowledge/xinfa/"]')
    with p.expect_request(origin + late):
        link.hover()
    link.click()
    p.wait_for_selector('.overview')
    assert not p.locator('.panorama').is_visible()
    p.locator('.desktop[aria-controls="domains"]').click()
    with p.expect_request(origin + manifest[target]):
        p.locator('#domains a[href="/Pro' + target + '"]').focus()
    p.keyboard.press('Enter')
    check_image(p, target)
    blocked.pop(late).set()
    p.wait_for_timeout(400)
    check_image(p, target)
    assert backgrounds().count(late) == 1
    picture = p.locator('.panorama').element_handle()
    trees = Path(__file__).resolve().parents[1] / 'docs/generated/data/trees.json'
    for folder in article_folders(json.loads(trees.read_text('utf8'))['zhuxian']):
        p.locator('.directory [data-folder="' + folder + '"]').click()
    p.locator('.directory a[href="/Pro' + article + '"]').click()
    p.wait_for_selector('.reading')
    assert picture.evaluate('el=>el === document.querySelector(".panorama")')
    check_image(p, target)
    assert backgrounds().count(manifest[target]) == 1
    p.locator('.theme-toggle.desktop').click()
    assert p.locator('.panorama').evaluate('el=>getComputedStyle(el).opacity') == '0.38'
    p.context.close()
    print('PASS hover, keyboard, stale response, same-domain reading and theme')


def test_reading():
    p = new_page()
    key = '/knowledge/zhuxian/'
    blocked[manifest[key]] = Event()
    p.goto(origin + '/Pro' + article + '?test=1', wait_until='domcontentloaded')
    p.wait_for_selector('.outline-links a')
    p.locator('.reading').evaluate('el=>el.scrollTop=800')
    p.locator('.search-trigger').click()
    p.locator('dialog input').fill('树')
    p.wait_for_selector('.search section a')
    assert not p.locator('.panorama').is_visible()
    blocked.pop(manifest[key]).set()
    check_image(p, key)
    assert p.url.endswith(article + '?test=1')
    assert p.locator('.reading').evaluate('el=>el.scrollTop') == 800
    assert p.locator('.search[open] input').input_value() == '树'
    assert p.evaluate('performance.getEntriesByType("navigation").length') == 1
    p.context.close()
    print('PASS delayed background leaves reading position and search intact')


def test_mobile_lite():
    p = new_page(True)
    p.goto(origin + '/')
    wait_for_cache(p, 'lite', 1)
    p.wait_for_selector('.panorama.fade')
    assert p.locator('.panorama').evaluate('e=>getComputedStyle(e).animationDuration') == '0.2s'
    assert p.url == origin + '/'
    assert len(backgrounds()) == 1 and backgrounds()[0].startswith('/assets/background-')
    check_home_footer(p)
    p.locator('main a').first.tap()
    p.wait_for_selector('.panorama')
    p.wait_for_selector('dialog.drawer[open]')
    assert not p.locator('.panorama.fade').count()
    p.reload()
    p.wait_for_selector('.panorama:not(.fade)')
    assert len(backgrounds()) == 1
    assert not any(path.startswith('/Pro/') for path in requests)
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    check_home_footer(p)
    p.locator('main a[href="/Pro/knowledge/zhuxianzhen/"]').tap()
    p.wait_for_selector('dialog.drawer[open]')
    check_image(p, '/knowledge/zhuxianzhen/')
    assert p.locator('.panorama').evaluate('e=>getComputedStyle(e).backgroundPosition') == '14% 50%'
    p.context.close()
    print('PASS Lite first fade, cached navigation and reload, mobile Pro touch and drawer')


def test_lite_delayed():
    p = new_page()
    path = '/' + next((root / 'assets').glob('background-*.webp')).relative_to(root).as_posix()
    blocked[path] = Event()
    with p.expect_request(origin + path):
        p.goto(origin + '/')
    assert not p.locator('.panorama').count()
    p.locator('main a[href="/knowledge/zhuxian/"]').click()
    p.wait_for_selector('.overview')
    p.locator('.search-trigger').click()
    p.locator('dialog input').fill('树')
    p.wait_for_selector('.search section a')
    blocked.pop(path).set()
    p.wait_for_selector('.panorama.fade')
    assert p.url.endswith('/knowledge/zhuxian/')
    assert p.locator('.search[open] input').input_value() == '树'
    assert backgrounds() == [path]
    p.context.close()
    print('PASS Lite in-flight navigation reuses one request and preserves search')


def test_fallback():
    p = new_page()
    p.add_init_script("Object.defineProperty(window, 'caches', {get(){throw new Error('no storage')}})")
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    p.route('**/backgrounds/zhuxian-*.webp', lambda route: route.fulfill(body=b'bad'))
    p.goto(origin + '/Pro' + article)
    p.wait_for_selector('.outline-links a')
    p.wait_for_timeout(300)
    assert not p.locator('.panorama').is_visible()
    p.context.close()
    p = new_page()
    p.add_init_script("""Cache.prototype.put = async () => { throw new DOMException('full', 'QuotaExceededError') }""")
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    p.locator('main a[href="/Pro/knowledge/luxian/"]').click()
    p.wait_for_selector('.overview')
    check_image(p, '/knowledge/luxian/')
    p.context.close()
    print('PASS unavailable cache, full quota and corrupt network response')


def test_version_switch():
    p = new_page()
    path = article + '?test=1'
    p.goto(origin + '/Pro' + path)
    p.wait_for_selector('.outline-links a')
    check_image(p, '/knowledge/zhuxian/')
    p.locator('.reading').evaluate('el=>el.scrollTop=800')
    p.wait_for_function("Number(localStorage.getItem('zhao05:progress:943c2cdf')) > 0")
    for prefix in ['', '/Pro']:
        p.locator('a.desktop[href="' + prefix + path + '"]').click()
        p.wait_for_url(origin + prefix + path)
        p.wait_for_selector('.outline-links a')
        top = p.locator('.reading').evaluate('el=>el.scrollTop')
        assert abs(top - 800) < 3, top
    check_image(p, '/knowledge/zhuxian/')
    assert backgrounds().count(manifest['/knowledge/zhuxian/']) == 1
    p.context.close()
    print('PASS cross-version reading position, query and Pro cache')


def test_priority():
    p = new_page()
    search = '/' + next((root / 'shared/search').glob('*.json')).relative_to(root).as_posix()
    blocked[search] = Event()
    p.goto(origin + '/Pro/')
    check_image(p, '/')
    with p.expect_request(origin + search):
        p.locator('.search-trigger').click()
    before = backgrounds()
    p.wait_for_timeout(850)
    assert backgrounds() == before, backgrounds()
    blocked.pop(search).set()
    wait_for_cache(p, 'pro', len(manifest))
    p.evaluate("""async url => {
      const cache = await caches.open('zhao05-pro-background')
      await cache.put(url, new Response('corrupt'))
      await cache.put('/Pro/backgrounds/obsolete.webp', new Response('old'))
    }""", manifest['/'])
    requests.clear()
    p.reload()
    check_image(p, '/')
    wait_for_cache(p, 'pro', len(manifest))
    assert backgrounds() == [manifest['/']], backgrounds()
    p.reload()
    check_image(p, '/')
    assert backgrounds() == [manifest['/']]
    p.context.close()
    print('PASS search pauses prefetch, corrupt cache repaired and stale URL removed')


def test_early():
    p = new_page()
    script = '/' + next((root / 'Pro/assets').glob('app-*.js')).relative_to(root).as_posix()
    blocked[script] = Event()
    p.add_init_script("""window.fades = 0
      document.addEventListener('animationstart', e => {
        if (e.target.classList.contains('panorama')) window.fades++
      })""")
    p.goto(origin + '/Pro/', wait_until='commit')
    check_image(p, '/')
    layer = p.locator('.panorama').element_handle()
    assert p.evaluate('document.documentElement.dataset.proStart') == 'fade'
    p.wait_for_function('window.fades > 0')
    p.wait_for_timeout(300)
    blocked.pop(script).set()
    p.wait_for_selector('.panorama:not(.empty)')
    p.wait_for_timeout(300)
    assert layer.evaluate('el=>el === document.querySelector(".panorama")')
    assert p.evaluate('window.fades') == 1, p.evaluate('window.fades')
    assert backgrounds().count(manifest['/']) == 1
    p.context.close()
    print('PASS early paint before app, one animation and one request')


def test_slow():
    p = new_page()
    cdp = p.context.new_cdp_session(p)
    cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {
        'offline': False, 'latency': 150, 'downloadThroughput': 200000, 'uploadThroughput': 100000})
    p.add_init_script("""window.fades = 0
      document.addEventListener('animationstart', e => {
        if (e.target.classList.contains('panorama')) window.fades++
      })""")
    start = time.monotonic()
    p.goto(origin + '/Pro' + article, wait_until='commit', timeout=30000)
    p.wait_for_selector('.reading h1', timeout=30000)
    p.wait_for_selector('.reading .article-body p', timeout=30000)
    heading = time.monotonic() - start
    p.wait_for_selector('.panorama', timeout=30000)
    elapsed = time.monotonic() - start
    check_image(p, '/knowledge/zhuxian/')
    layer = p.locator('.panorama').element_handle()
    p.wait_for_selector('.outline-links a', timeout=30000)
    p.wait_for_load_state('load', timeout=30000)
    p.wait_for_function('window.fades > 0')
    p.wait_for_timeout(250)
    assert layer.evaluate('el=>el === document.querySelector(".panorama")')
    assert p.evaluate('window.fades') == 1
    assert backgrounds()[0] == manifest['/knowledge/zhuxian/'] and backgrounds().count(backgrounds()[0]) == 1
    p.wait_for_function('performance.getEntriesByName("first-contentful-paint").length')
    first_paint = p.evaluate('performance.getEntriesByName("first-contentful-paint")[0]?.startTime / 1000')
    transferred = p.evaluate("""performance.getEntries().filter(e => ['navigation','resource'].includes(e.entryType))
                             .reduce((sum,e) => sum + e.transferSize, 0)""")
    print(f'PASS throttled direct navigation, text DOM {heading:.2f}s, FCP {first_paint:.2f}s, background {elapsed:.2f}s, {transferred} bytes')
    p.context.close()


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root)) as server:
    origin = 'http://127.0.0.1:' + str(server.server_port)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as driver:
            browser = driver.chromium.launch(channel='chrome', headless=True)
            for test in (test_home_footer, test_idle, test_navigation, test_reading, test_mobile_lite, test_lite_delayed, test_fallback, test_version_switch, test_priority, test_early, test_slow):
                test()
                assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
