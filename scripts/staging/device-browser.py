"""Two isolated browser sessions. No remote accounts, hosts or real devices."""
from playwright.sync_api import sync_playwright
import subprocess
import sys
import mimetypes
import json
from pathlib import Path
from urllib.parse import urlparse

base = 'http://127.0.0.1:8790'
root = Path('pages-dist').resolve()


def serve(route, index):
    req = route.request
    path = urlparse(req.url).path
    if not req.url.startswith(base+'/'):
        return route.abort()
    if path.startswith('/api/service/community/') and req.method == 'POST':
        print(json.dumps([index, path, req.post_data_json]), file=proc.stdin, flush=True)
        return route.fulfill(json=json.loads(proc.stdout.readline()))
    if path == '/api/auth/config':
        return route.fulfill(json=dict(mode='supabase',configured=True,providers=[],email=True,emailSignup=True,emailMode='basic'))
    if path == '/api/me':
        return route.fulfill(json=dict(accountRef='local'+str(index),persistence='supabase',
            profile=dict(name=['Lou','Ali','Camille'][index],age=29,city='Paris',gender='unspecified')))
    if path.startswith('/api/'):
        return route.fulfill(json=dict(premium=index<2,admin=False,moderator=False,readiness=dict(enabled=False)))
    file = (root / (path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        return route.abort()
    return route.fulfill(path=file,content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream')


proc=subprocess.Popen(['node','scripts/staging/device-fixture.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
    with sync_playwright() as pw:
        pages=[]
        for i in range(2):
            browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'])
            page=browser.new_page(viewport=dict(width=[1366,390][i],height=760))
            page.set_default_timeout(30000)
            page.route('**/*',lambda route,request,index=i:serve(route,index))
            page.add_init_script('''window.tracks=[];
                const open=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
                navigator.mediaDevices.getUserMedia=async constraints=>{
                 const stream=await open(constraints);tracks.push(...stream.getTracks());return stream;
                };''')
            if '--mock-media-link' in sys.argv:
                page.add_init_script('''window.RTCPeerConnection=class {
                  iceGatheringState='complete';connectionState='new';
                  addTrack(){} close(){}
                  createOffer(){return {sdp:'v=0\\r\\na=candidate:'+'x'.repeat(60)}}
                  createAnswer(){return this.createOffer()}
                  setLocalDescription(d){this.localDescription=d}
                  setRemoteDescription(d){this.remoteDescription=d;this.connectionState='connected';this.onconnectionstatechange()}
                }''')
            page.goto(base+'/?salon=nearby#table-ronde')
            page.click('[data-zone-start]')
            page.wait_for_selector('.zone-check:not([hidden])',state='attached')
            assert not page.is_visible('.zone-duet')
            if not i:
                page.locator('.zone-wait').wait_for()
                assert not page.locator('.zone-heat:visible').count()
            pages.append(page)
        a,b=pages
        for p in pages:
            assert p.evaluate("tracks.length===0")
            p.locator('.zone-duet').get_by_role('button',name='Vidéo',exact=True).click()
        if '--mock-media-link' in sys.argv:
            def action(p, name):
                p.locator('.zone-duet').get_by_role('button',name=name,exact=True).click()
            for p in pages:
                p.locator('.zone-heat:visible').first.wait_for()
                action(p,'J’aime')
            action(a,'Proposer 3 min · Essai sans débit')
            action(b,'Accepter')
            for p in pages:
                p.locator('.duet-choices output').get_by_text('Prolongé de 3 min').wait_for()
                assert p.locator('.zone-duet').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
            action(b,'Passer')
            b.locator('.zone-wait').wait_for()
            for p in pages:
                p.wait_for_function("tracks.length===2 && tracks.every(t=>t.readyState==='ended')")
            print('Mock media link: waiting, presence, match, extension, pass and cleanup OK')
            for p in pages:
                p.unroute_all(behavior='wait')
                p.context.browser.close()
            sys.exit(0)
        if '--no-network' in sys.argv:
            a.get_by_text('Aucun accès au réseau local.',exact=False).wait_for()
            for p in pages:
                p.wait_for_function("tracks.length===2 && tracks.every(t=>t.readyState==='ended')")
                assert not p.evaluate("!!document.querySelector('.duet-screen video')?.srcObject")
            print('No network: consent on both devices, failed ICE gathering, both cameras and microphones released')
            for p in pages:
                p.unroute_all(behavior='wait')
                p.context.browser.close()
            sys.exit(0)
        for p in pages:
            p.wait_for_function("document.querySelector('.duet-screen video')?.videoWidth>0 && document.querySelector('.duet-screen video').currentTime>0.3")
        a.get_by_role('button',name='Couper micro',exact=True).click()
        assert a.evaluate("!document.querySelector('.duet-screen video+video').srcObject.getAudioTracks()[0].enabled")
        b.get_by_role('button',name='Raccrocher',exact=True).click()
        for p in pages:
            p.wait_for_function("!document.querySelector('.duet-screen video')?.srcObject")
        print('Two separate sessions: direct WebRTC video decoded both ways, mute and end OK')
finally:
    proc.terminate()
    proc.wait()
