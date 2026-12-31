"""Isolated loopback seats. No remote accounts, hosts or real devices."""
from playwright.sync_api import sync_playwright
import subprocess
import sys
import mimetypes
import json
from pathlib import Path
from urllib.parse import urlparse

zone = '--zone' in sys.argv
four = '--four' in sys.argv
base = 'http://127.0.0.1:8790'
root = Path('pages-dist').resolve()


def serve(route, index, key):
    req = route.request
    path = urlparse(req.url).path
    if not req.url.startswith(base+'/'):
        return route.abort()
    if path == '/round':
        return route.continue_()
    if path == '/rounds-client.js':
        script = Path('scripts/staging/rounds-client.js').read_text()
        return route.fulfill(body=script.replace('location.hash.slice(1)', json.dumps(key))
                             .replace("history.replaceState(null,'','/');",''), content_type='text/javascript')
    if path == '/api/service/community/lobby':
        body = req.post_data_json
        if body['action'] == 'list':
            return route.fulfill(json=dict(tables=[]))
        return route.continue_(url=base+'/zone', headers={'origin':base,'content-type':'application/json'},
                               post_data=json.dumps(dict(key=key,body=body)))
    if path == '/api/auth/config':
        return route.fulfill(json=dict(mode='supabase',configured=True,providers=[],email=True,emailSignup=True,emailMode='basic'))
    if path == '/api/me':
        return route.fulfill(json=dict(accountRef='local'+str(index),persistence='supabase',
            profile=dict(name=['Lou','Ali','Camille','Noa'][index],age=29,city='Paris',gender='unspecified')))
    if path.startswith('/api/'):
        return route.fulfill(json=dict(premium=index<2,admin=False,moderator=False,readiness=dict(enabled=False)))
    file = (root / (path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        return route.abort()
    return route.fulfill(path=file,content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream')


def join_map(page, index, key):
    page.route('**/*',lambda route: serve(route,index,key))
    page.goto(base+'/?salon=nearby#table-ronde')
    page.select_option('.zone-launch select','50')
    page.click('[data-zone-start]')
    page.wait_for_selector('.zone-check:not([hidden])',state='attached')
    assert '/50' in page.locator('.theme-lobby > [role=status]').first.text_content()
    page.click('.zone-members summary')
    page.click('.zone-check button:first-child')
    page.wait_for_selector('.zone-check meter:visible')
    page.click('.zone-members summary')
    wait(page, "tracks.length && tracks.every(t=>t.readyState==='ended')")
    # Local-only pilot surface mounted on the map, never bundled by Pages.
    page.evaluate("""html=>{
      const frame=document.createElement('iframe');
      frame.style='position:absolute;inset:0;margin:auto;z-index:10;width:min(99%,460px);height:85%;border:none';
      frame.srcdoc=html;document.querySelector('.zone-atlas').append(frame)
    }""",Path('scripts/staging/rounds.html').read_text())
    page.frame_locator('.zone-atlas iframe').locator('#join').wait_for()
    return page.locator('.zone-atlas iframe').element_handle().content_frame()


def wait(page, condition):
    for _ in range(60):
        if page.evaluate(condition):
            return
        page.wait_for_timeout(200)
    raise AssertionError(condition)


proc = subprocess.Popen(['node', 'scripts/staging/rounds.mjs'] + [flag for flag in ('--zone','--four') if flag in sys.argv], stdout=subprocess.PIPE, text=True)
try:
    with sync_playwright() as pw:
        pages = []
        for i in range(4 if four else 3):
            browser = pw.chromium.launch(executable_path=sys.argv[1], args=[
                '--autoplay-policy=no-user-gesture-required',
                '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            page = browser.new_page(viewport=dict(width=390, height=760))
            page.set_default_timeout(12000)
            page.on('pageerror', lambda e: print(e.name))
            page.add_init_script("""window.tracks=[];
              const media=navigator.mediaDevices;
              const open=media.getUserMedia.bind(media);
              media.getUserMedia=async constraints=>{
                const stream=await open(constraints);
                window.tracks.push(...stream.getTracks());return stream;
              }""")
            url=proc.stdout.readline().strip()
            if zone:
                page=join_map(page,i,url.split('#')[1])
            else:
                page.goto(url)
            if i==0:
                page.click('#join')
                assert page.is_visible('#wishes') and page.evaluate('tracks.length===0')
            page.select_option('#gender','all')
            page.select_option('#intent','friendship')
            page.select_option('#interest','music' if i in (0,2) else 'travel')
            page.click('#join')
            pages.append(page)
            if i == 0:
                wait(page, "document.querySelector('#peer').textContent.startsWith('En attente')")
                assert page.evaluate('tracks.length===0')
        a, b, c = pages[:3]
        if '--idle' in sys.argv:
            assert not four
            a.click('#video')
            wait(a, "tracks.length===2")
            b.wait_for_selector('#resume', timeout=38000)
            wait(a, "tracks.every(t=>t.readyState==='ended')")
            assert b.evaluate("tracks.length===0")
            wait(a, "document.querySelector('#peer').textContent==='Camille'")
            b.click('#resume')
            wait(b, "document.querySelector('#peer').textContent.startsWith('En attente')")
            assert b.evaluate("tracks.length===0")
            a.click('#audio')
            c.click('#audio')
            for seat in [a,c]:
                wait(seat, "document.querySelector('#remote').webkitAudioDecodedByteCount>0")
            print('Idle partner paused, tracks released, resume and fresh audio OK')
            sys.exit(0)
        for page in [a, b]:
            page.click('#video')
        for page in [a, b]:
            wait(page, "document.querySelector('#remote').videoWidth>0 && document.querySelector('#remote').currentTime>0.3")
        a.click('#camera')
        assert a.evaluate("tracks.find(t=>t.kind==='video').enabled===false")
        a.click('#extend')
        b.click('#accept')
        wait(a, "document.querySelector('#clock').textContent.startsWith('7:')")
        if four:
            c.click('#pass')
            a.wait_for_selector('#adjacent button:nth-child(2)')
            assert a.locator('#adjacent button').all_text_contents()==['← Camille','Noa →']
            rect=a.locator('#remote').bounding_box()
            mouse=a.page.mouse if zone else a.mouse
            mouse.move(rect['x']+60,rect['y']+40)
            mouse.down()
            mouse.move(rect['x']+165,rect['y']+40,steps=6)
            mouse.up()
            c=pages[3]
            wait(a,"document.querySelector('#peer').textContent==='Noa'")
            assert a.evaluate("tracks.every(t=>t.readyState==='ended')")
            assert c.evaluate("tracks.length===0")
        else:
            a.click('#pass')
        for page in [a, b]:
            wait(page, "tracks.every(t=>t.readyState==='ended')")
        c.wait_for_selector('#audio')
        if not four: assert not c.is_visible('#video')
        partner = a if c.locator('#peer').inner_text() == 'Lou' else b
        partner.click('#audio')
        c.click('#audio')
        for page in [partner, c]:
            wait(page, "document.querySelector('#remote').webkitAudioDecodedByteCount>0 && document.querySelector('#remote').currentTime>0.2")
        c.click('#leave')
        wait(partner, "tracks.every(t=>t.readyState==='ended')")
        print('Loopback seats: waiting, video, camera off, extension, pass, fresh audio, leave OK')
finally:
    proc.terminate()
    proc.wait()
