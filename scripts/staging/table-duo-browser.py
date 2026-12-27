"""Local build, two independent Chromium windows, synthetic profiles and microphones only."""
import mimetypes
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8787'
root = Path('pages-dist').resolve()
names = ['Lou', 'Ali']
visits = [None, None]


def local_api(index, request):
    path = urlparse(request.url).path
    if path == '/api/auth/config':
        return dict(mode='supabase', configured=True, providers=[], email=True, emailSignup=True, emailMode='basic')
    if path == '/api/me':
        return dict(accountRef='local'+str(index), persistence='supabase',
                    profile=dict(name=names[index], age=29, city='Paris', gender='unspecified'))
    if path == '/api/service/status':
        return dict(admin=False, moderator=False, premium=False, dailyLimit=1, used=0, readiness=dict(enabled=False))
    if path != '/api/service/community/lobby':
        return {}
    body = request.post_data_json
    action = body['action']
    if action == 'list':
        return dict(tables=[])
    if action == 'join':
        visits[index] = body['visit']
    if action == 'leave' and visits[index] == body['visit']:
        visits[index] = None
    return dict(active=visits[index] == body['visit'], names=[names[1-index]] if visits[1-index] else [],
                number=1, capacity=20, premium=False)


def serve(route, index):
    url = urlparse(route.request.url)
    if not route.request.url.startswith(base+'/'):
        return route.abort()
    if url.path in ('/pair', '/mic.js', '/duo.js'):
        return route.continue_()
    if url.path.startswith('/api/'):
        return route.fulfill(json=local_api(index, route.request))
    file = (root / (url.path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        return route.abort()
    return route.fulfill(path=file, content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream')


def run(codes, pilot):
    with sync_playwright() as pw:
        pages = []
        for i, size in enumerate([(1366, 768), (390, 760)]):
            browser = pw.chromium.launch(executable_path=sys.argv[1], args=[
                '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            page = browser.new_page(viewport=dict(width=size[0], height=size[1]), has_touch=i == 1)
            pages.append(page)
            page.route('**/*', lambda route, request, index=i: serve(route, index))
            page.set_default_timeout(10000)
            page.add_init_script("""window.samples=0;const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                if(this.buffer.getChannelData(0).some(x=>Math.abs(x)>0.001))window.samples++;
                return start.apply(this,args)
              }""")
            page.goto(base+'/?salon=nearby#table-ronde')
            page.locator('.zone-more summary').click()
            page.locator('.theme-lobby .primary').click()
            page.locator('.lobby-chat:visible').wait_for()
            assert page.locator('#app > .lobby-france').count() == 1
            assert page.locator('.lobby-radar .lobby-france').count() == 0
            if '--screens' in sys.argv:
                page.screenshot(path='../map'+str(i)+'.png')
            # Reuse the standalone transport and controls, only in this isolated test.
            page.evaluate("""html=>{
              const controls=new DOMParser().parseFromString(html,'text/html').querySelector('main');
              const box=document.createElement('section');box.id='localAudio';
              box.append(...controls.querySelectorAll('#state,#setup,#live,#info'));
              box.querySelectorAll('button').forEach(b=>b.className='secondary');
              const chat=document.querySelector('.lobby-chat');chat.before(box);chat.hidden=true;
            }""", pilot)
            page.add_script_tag(url=base+'/duo.js')
            page.fill('#localAudio #code', codes[i])
            page.click('#localAudio #join')
            page.locator('#localAudio #live:visible').wait_for()
            if i == 0:
                assert not page.is_visible('#ready')
                assert page.is_visible('.lobby-wait')
        for page in pages:
            page.locator('.theme-lobby li:nth-child(2)').wait_for()
            page.locator('#ready').wait_for()
            assert not page.evaluate('samples')
        pages[0].click('#ready')
        pages[0].locator('#controls').wait_for()
        assert not pages[1].evaluate('samples')
        pages[1].click('#ready')
        for page in pages:
            page.wait_for_function('samples>3')
        pages[1].click('#end')
        for page in pages:
            page.wait_for_selector('#live', state='hidden')
        print('Table locale : attente, deux accords, audio synthétique réciproque et arrêt OK')


if __name__ == '__main__':
    from urllib.request import urlopen
    proc = subprocess.Popen(['node', 'scripts/staging/duo.mjs'], stdout=subprocess.PIPE, text=True)
    try:
        proc.stdout.readline()
        codes = re.findall(r'\d{8}', proc.stdout.readline())
        assert len(codes) == 2
        with urlopen(base+'/', timeout=5) as response:
            run(codes, response.read().decode())
    finally:
        proc.terminate()
        proc.wait()
