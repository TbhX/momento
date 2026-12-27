from playwright.sync_api import sync_playwright
import subprocess,re,sys
def wait(page,js,timeout):
 for _ in range(timeout//200):
  if page.evaluate(js):return
  page.wait_for_timeout(200)
 raise Exception(js)
proc=subprocess.Popen(['node','scripts/staging/duo.mjs'],stdout=subprocess.PIPE,text=True)
try:
 proc.stdout.readline()
 codes=re.findall(r'\d{8}',proc.stdout.readline())
 with sync_playwright() as p:
  browsers=[];pages=[]
  for i in range(2):
   browser=p.chromium.launch(executable_path=sys.argv[1],args=['--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
   browsers.append(browser)
   page=browser.new_page(viewport={'width':360,'height':660})
   page.on('pageerror',lambda e: print(e))
   page.add_init_script('''const AC=window.AudioContext; window.AudioContext=class extends AC{constructor(c){super(c);window.ctx=this}}
   const start=AudioBufferSourceNode.prototype.start;window.count=0;AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer.getChannelData(0).some(x=>Math.abs(x)>0.001))window.count++;return start.apply(this,args)}''')
   page.goto('http://127.0.0.1:8787/')
   assert len(codes)==2
   page.fill('#code',codes[i]);page.click('#join')
   pages.append(page)
   page.wait_for_selector('#live')
   assert page.evaluate('!window.ctx && !count')
   if i==0:assert not page.is_visible('#ready')
  try:
   for page in pages:page.wait_for_selector('#ready')
   pages[0].click('#ready')
   pages[0].wait_for_selector('#controls')
   assert pages[0].evaluate('!count && !document.getElementById("time").textContent')
   assert pages[1].evaluate('!window.ctx && !count')
   pages[1].click('#ready')
   for page in pages:
    wait(page,"count>3",timeout=6000)
    assert page.evaluate('document.documentElement.scrollHeight <= innerHeight')
   pages[0].click('#mute')
   pages[1].wait_for_timeout(500)
   before=pages[1].evaluate('count')
   pages[1].wait_for_timeout(600)
   assert pages[1].evaluate('count')==before
   pages[0].click('#mute')
   wait(pages[1],'count>'+str(before),timeout=4000)
   pages[1].click('#end')
   for page in pages:
    wait(page,"ctx.state==='closed'",timeout=5000)
    assert page.evaluate('document.querySelector("#live").hidden')
   print('Audio bidirectionnel simulé, coupure, reprise et sortie : OK')
  finally:
   for browser in browsers:browser.close()
finally:
 proc.terminate();proc.wait()
