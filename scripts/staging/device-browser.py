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
theme = sys.argv[sys.argv.index('--theme')+1] if '--theme' in sys.argv else 'nearby'
assert theme in ('music','culture','nearby','travel','astrology','sport','profession','random')


def serve(route, index):
    req = route.request
    path = urlparse(req.url).path
    if not req.url.startswith(base+'/'):
        return route.abort()
    if path.startswith('/api/service/community/') and req.method == 'POST':
        print(json.dumps([index, path, req.post_data_json]), file=proc.stdin, flush=True)
        return route.fulfill(json=json.loads(proc.stdout.readline()))
    if path.startswith('/api/spotify/') and '--mock-media-link' in sys.argv:
        def tracks(who):
            return [dict(id=str(n if n else who+99).zfill(22),name='Titre '+str(n),
                         artists='Artiste local',artistIds=['a'*22]) for n in range(20)]
        if path.endswith('/likes'):
            return route.fulfill(json=dict(items=tracks(index)))
        if path.endswith('/share'):
            assert len(req.post_data_json['ids']) == 20
            return route.fulfill(json=dict(value='a'*16+'.packet',items=tracks(index)))
        if path.endswith('/receive'):
            return route.fulfill(json=dict(items=tracks(1-index)))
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
                  createDataChannel(label,opts){
                    if(!opts.negotiated||opts.id!==2)throw Error();
                    return window.localMusic={readyState:'open',send(data){this.last=data},close(){}}
                  }
                  createOffer(){return {sdp:'v=0\\r\\na=candidate:'+'x'.repeat(60)}}
                  createAnswer(){return this.createOffer()}
                  setLocalDescription(d){this.localDescription=d}
                  setRemoteDescription(d){this.remoteDescription=d;this.connectionState='connected';this.onconnectionstatechange()}
                }''')
            page.goto(base+'/?salon='+theme+'#table-ronde')
            if theme!='nearby':
                page.get_by_role('button',name='Lancer la table',exact=True).click()
                page.locator('.theme-lobby li').first.wait_for()
                if not i:
                    assert not page.is_visible('.zone-duet')
                pages.append(page)
                continue
            if '--circles' in sys.argv:
                page.emulate_media(reduced_motion='reduce')
                page.locator('.zone-tools select').first.select_option('2')
                labels = page.locator('.zone-localities span:visible')
                labels.first.wait_for()
                for _ in range(3):
                    page.get_by_role('button',name='Zoom avant').click()
                page.locator('.zone-localities').get_by_text('Viroflay',exact=True).first.wait_for()
                assert 'Versailles' not in labels.all_text_contents()
                assert labels.evaluate_all('''nodes=>{
                    const boxes=nodes.map(n=>n.getBoundingClientRect());
                    return boxes.every((a,i)=>boxes.slice(i+1).every(b=>
                        a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom));
                }''')
                terrain = page.locator('.zone-viewport svg')
                before_pan = terrain.get_attribute('viewBox')
                rect = terrain.bounding_box()
                touch = page.context.new_cdp_session(page)
                touch.send('Emulation.setTouchEmulationEnabled',{'enabled':True})
                for event,dx in [('touchStart',0),('touchMove',60),('touchEnd',None)]:
                    touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[] if dx is None else [
                        dict(x=rect['x']+60+dx,y=rect['y']+rect['height']*.35)]})
                touch.detach()
                assert terrain.get_attribute('viewBox') != before_pan
                page.get_by_role('button',name='France',exact=True).click()
                assert not labels.count()
                page.emulate_media(reduced_motion='no-preference')
                page.context.grant_permissions(['geolocation'])
                page.context.set_geolocation(dict(latitude=[48.8566,45.764][i],longitude=[2.3522,4.8357][i],accuracy=100))
                page.locator('.zone-tools select').first.select_option('32' if not i else '1')
                page.locator('.circle-open').click()
                page.get_by_text('Utiliser ma position',exact=True).click()
                before = page.url
                page.locator('.circle-items button').filter(has_text='Boutique').click()
                for kind in ('host','entry','video','premium','nearby'):
                    page.locator(f'#modal [data-offer-kind="{kind}"]').click()
                    assert page.locator('#modal [data-formula],#modal #shopConfirm').count() == 0
                    assert page.locator('#modal').evaluate('(m)=>m.scrollWidth<=m.clientWidth+1')
                page.locator('[data-room-close]').click()
                assert page.url == before and page.locator('.circle-sheet').is_visible()
                if not i:
                    page.get_by_text('Créer ici · 15 min gratuites',exact=True).click()
                else:
                    page.locator('.circle-items button').filter(has_text='À distance').first.click()
                page.locator('[data-circle] .zone-members:not([open]) summary strong').wait_for()
                assert not page.locator('.zone-tools').is_visible()
                assert page.locator('.zone-controls').is_visible()
                if not i:
                    assert page.locator('.zone-members summary strong').inner_text() == 'En attente'
                pages.append(page)
                continue
            page.click('[data-zone-start]')
            page.wait_for_selector('.zone-check:not([hidden])',state='attached')
            assert not page.is_visible('.zone-duet')
            if not i:
                page.locator('.zone-members.is-waiting summary').wait_for()
                assert not page.locator('.zone-tools').is_visible()
                assert not page.locator('.zone-wait').is_visible()
                assert not page.locator('.zone-heat:visible').count()
                page.locator('.zone-members summary').click()
                page.get_by_role('button',name='Vidéo Premium',exact=True).click()
                page.locator('#modal [data-room-close]').click()
                assert page.evaluate('tracks.length===0')
                page.locator('.zone-check button:first-child').click()
                page.wait_for_selector('.zone-check meter:visible')
                page.locator('.zone-members summary').click()
                page.wait_for_function("tracks.length===1 && tracks[0].readyState==='ended'")
                page.evaluate('tracks=[]')
            pages.append(page)
        a,b=pages
        if '--circles' in sys.argv:
            for p in pages:
                p.locator('.zone-members summary strong').filter(has_text='Participants').wait_for()
                assert not p.locator('.zone-members[open]').count()
                assert p.locator('.zone-controls').bounding_box()['y'] + p.locator('.zone-controls').bounding_box()['height'] < p.locator('.zone-members').bounding_box()['y']
                p.locator('.zone-members summary').click()
                p.locator('.circle-distance').wait_for()
                p.locator('.zone-members summary').click()
                p.locator('.zone-pin.selected:visible').click()
                p.locator('.circle-distance').wait_for()
                assert p.locator('.circle-distance').text_content()=='Environ 390 km'
                assert p.evaluate("tracks.length===0")
                assert not p.locator('.zone-duet').count()
            print('Paris to Lyon: local creation independent of city selection, distant join, reciprocal distance, no devices')
            for p in pages:
                p.unroute_all(behavior='wait')
                p.context.browser.close()
            sys.exit(0)
        for p in pages:
            assert p.evaluate("tracks.length===0")
            p.locator('.zone-duet').get_by_role('button',name='Vidéo',exact=True).click()
        if '--mock-media-link' in sys.argv:
            def action(p, name):
                p.locator('.zone-duet').get_by_role('button',name=name,exact=True).click()
            for p in pages:
                if theme=='nearby':p.locator('.zone-heat:visible').first.wait_for()
                action(p,'J’aime')
            for p in pages:
                p.locator('.duet-screen.mutual').wait_for()
                assert p.locator('.zone-duet [role=status]').evaluate("e=>!!e.style.getPropertyValue('--remaining')")
            for p in pages:
                p.locator('.duet-game summary').click()
                p.locator('.game-cue button').nth(1).click()
                assert p.locator('.game-cue b').inner_text().startswith('2')
                p.locator('.duet-music summary').click()
                assert not p.locator('.duet-game').evaluate('el=>el.open')
                action(p,'Voir mes 20 derniers titres aimés')
                p.locator('.duet-music [data-share]').click()
                p.wait_for_function('!!localMusic.last')
            for p,partner in [(a,b),(b,a)]:
                p.evaluate('value=>localMusic.onmessage({data:value})',partner.evaluate('localMusic.last'))
                assert p.locator('.duet-library section a').count()==20
                assert p.locator('.duet-library section span').last.inner_text()=='Artiste en commun'
                assert p.locator('.duet-library section span').first.inner_text()=='Titre en commun'
                p.locator('.music-switch button').nth(1).click()
                assert p.locator('.duet-library section a:visible').count()==20
                p.locator('.music-switch button').last.click()
                assert p.locator('[data-share]').is_visible()
                p.locator('.music-switch button').first.click()
                assert p.locator('.zone-duet').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
                assert p.locator('.duet-library').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                p.locator('.duet-music summary').click()
            action(a,'Proposer 3 min · Essai sans débit')
            action(b,'Accepter')
            for p in pages:
                p.locator('.duet-choices output').get_by_text('Prolongé de 3 min').wait_for()
                assert p.locator('.zone-duet').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
            if '--revoke' in sys.argv:
                print(json.dumps([1,'expire-local-session',{}]),file=proc.stdin,flush=True)
                assert json.loads(proc.stdout.readline())['expired']
            else:
                action(b,'Passer')
                b.locator('.zone-wait').wait_for()
            for p in pages:
                p.wait_for_function("tracks.length===2 && tracks.every(t=>t.readyState==='ended')")
                assert p.evaluate("Array.from(document.querySelectorAll('.duet-screen video')).every(v=>!v.srcObject)")
            print('Mock media link: waiting, presence, match, extension, cleanup OK', 'revoked' if '--revoke' in sys.argv else 'passed')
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
