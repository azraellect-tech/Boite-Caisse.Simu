"""Lecture du HTML autonome, sans fetch, avec geste obligatoire ou lecteur natif."""
from base64 import b64encode
from shutil import which
from sys import argv
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from standalone import root, standalone_html

if len(argv)>1:
    with ZipFile(argv[1]) as archive:
        assert not archive.testzip()
        html = archive.read('Quai-07/JOUER.html').decode()
else:
    html = standalone_html()
    for name in ('menu','jeu','bilan','pause'):
        path = f'musique/{name}.mp3'
        html = html.replace(path, 'data:audio/mpeg;base64,'+b64encode((root/path).read_bytes()).decode())

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    url = 'http://quai.test/JOUER.html'
    for mode in ('standard','secours'):
        p = browser.new_page(offline=True)
        p.route(url,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'))
        errors = []
        p.on('pageerror', lambda e:errors.append(str(e)))
        p.add_init_script("""window.requestAnimationFrame=()=>0
      localStorage.setItem('quai07.effects','0')
          window.requests=0
          window.fetch=()=>{requests++;throw Error('fetch indisponible')}
          window.players=[]
          window.Audio=class extends Audio {
            constructor(src){super(src);players.push(this)}
            play(){
              if(!navigator.userActivation.hasBeenActive)
                return Promise.reject(new DOMException('Geste requis','NotAllowedError'))
              return super.play()
            }
          }""")
        if mode=='standard':
            p.add_init_script("""window.AudioContext=class extends AudioContext {
              constructor(){
                super()
                window.meter=this.createAnalyser()
                this.suspend()
              }
              createBufferSource(){
                window.source=super.createBufferSource()
                return window.source
              }
              createGain(){
                const node=super.createGain()
                if(!window.output){window.output=node;node.connect(meter)}
                return node
              }
            }
            window.heard=()=>{
              const x=new Float32Array(meter.fftSize)
              meter.getFloatTimeDomainData(x)
              return x.some(v=>Math.abs(v)>.001)
            }""")
        else:
            p.add_init_script('window.AudioContext=window.webkitAudioContext=undefined')
        p.goto(url)
        ev = p.evaluate
        def wait(expr):
            p.wait_for_function(expr,polling=50,timeout=20000)
        def click(selector):
            button=p.locator('#'+selector)
            pos=button.bounding_box()
            assert pos,selector
            p.mouse.click(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
        wait("!document.querySelector('#music-action').hidden")
        click('music-action')
        if mode=='standard':
            wait("heard() && document.querySelector('#music-action').hidden")
            assert ev('!players.length')
        else:
            wait("players.at(-1).volume>.1 && players.at(-1).currentTime>.2")
            ev("window.first=players.at(-1);first.currentTime=musicLoops.menu.period-.3")
            wait("first.paused && players.at(-1).volume>.2")
            ev('window.titleMusic=players.at(-1)')
        click('start')
        wait("careerMode===false && front.hidden")
        if mode=='standard':
            wait("source.loopEnd>190 && source.loopEnd<195")
            p.wait_for_timeout(3000)
            wait("heard() && !players.length")
        else:
            wait("players.at(-1)!==titleMusic && players.at(-1).volume>.1 && titleMusic.volume>.05")
            wait('titleMusic.paused && players.at(-1).currentTime>2.6')
        ev("window.gameTrack=players.at(-1);pauseGame()")
        if mode=='standard':
            wait("source.loopEnd>41 && source.loopEnd<42")
            p.wait_for_timeout(850)
            wait("heard() && !players.length")
        else:
            wait("players.at(-1)!==gameTrack && players.at(-1).volume>.1 && gameTrack.paused")
            ev("window.frozenAt=gameTrack.currentTime")
        ev("playGame()")
        if mode=='standard':
            wait("source.loopEnd>190 && source.loopEnd<195")
        else:
            wait("!gameTrack.paused && gameTrack.volume>.1 && gameTrack.currentTime>frozenAt")
            wait("players.at(-1).paused")
        assert ev('requests===0')
        assert not errors,errors
        print(mode,'OK',flush=True)
        p.close()
    browser.close()
