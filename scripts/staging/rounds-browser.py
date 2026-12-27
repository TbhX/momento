"""Three isolated loopback seats. No remote accounts, hosts or real devices."""
from playwright.sync_api import sync_playwright
import subprocess
import sys

def wait(page, condition):
    for _ in range(60):
        if page.evaluate(condition):
            return
        page.wait_for_timeout(200)
    raise AssertionError(condition)


proc = subprocess.Popen(['node', 'scripts/staging/rounds.mjs'], stdout=subprocess.PIPE, text=True)
try:
    with sync_playwright() as pw:
        pages = []
        for i in range(3):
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
            page.goto(proc.stdout.readline().strip())
            page.click('#join')
            pages.append(page)
            if i == 0:
                wait(page, "document.querySelector('#peer').textContent.startsWith('En attente')")
                assert page.evaluate('tracks.length===0')
        a, b, c = pages
        for page in [a, b]:
            page.click('#video')
        for page in [a, b]:
            wait(page, "document.querySelector('#remote').videoWidth>0 && document.querySelector('#remote').currentTime>0.3")
        a.click('#camera')
        assert a.evaluate("tracks.find(t=>t.kind==='video').enabled===false")
        a.click('#extend')
        b.click('#accept')
        wait(a, "document.querySelector('#clock').textContent.startsWith('7:')")
        a.click('#pass')
        for page in [a, b]:
            wait(page, "tracks.every(t=>t.readyState==='ended')")
        c.wait_for_selector('#audio')
        assert not c.is_visible('#video')
        partner = a if c.locator('#peer').inner_text() == 'Lou' else b
        partner.click('#audio')
        c.click('#audio')
        for page in [partner, c]:
            wait(page, "document.querySelector('#remote').webkitAudioDecodedByteCount>0 && document.querySelector('#remote').currentTime>0.2")
        c.click('#leave')
        wait(partner, "tracks.every(t=>t.readyState==='ended')")
        print('Three seats: waiting, video, camera off, extension, pass, fresh audio, leave OK')
finally:
    proc.terminate()
    proc.wait()
