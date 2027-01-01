"""Lecture locale de la réplique de 18 h, interruption et retour du volume musical."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root, clock_in

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      localStorage.setItem('quai07.music','{"muted":false,"volume":45}')
      window.bossLines=[]
      window.AudioContext=class extends AudioContext {
        createDynamicsCompressor(){window.bossContext=this;return super.createDynamicsCompressor()}
        createGain(){
          const g=super.createGain()
          window.musicGain??=g.gain
          return g
        }
        createBufferSource(){
          const s=super.createBufferSource(),start=s.start.bind(s)
          s.start=(...args)=>{
            if(this===window.bossContext && s.buffer?.duration>5.3 && s.buffer.duration<5.6){
              bossLines.push(s)
              s.addEventListener('ended',()=>s.finished=true)
            }
            return start(...args)
          }
          return s
        }
      }
      window.setFxLevel=n=>{
        const el=document.querySelector('#effects-volume')
        el.value=n
        el.dispatchEvent(new Event('input'))
      }
      const load=window.fetch
      window.voiceRequests=0
      window.fetch=async (path,...args)=>{
        if(path==='patron.mp3'){
          voiceRequests++
          if(voiceRequests===1) await new Promise(resolve=>window.releaseVoice=resolve)
        }
        return load(path,...args)
      }""")
    p.goto(url, wait_until='domcontentloaded', timeout=120000)
    ev = p.evaluate
    def wait(expr):
        p.wait_for_function(expr, polling=40, timeout=16000)

    p.mouse.click(3,3)
    wait("window.bossContext?.state==='running'")
    ev('renderer.render=()=>{};courPreparation.schedule=()=>{};launch(true,null,"accueil")')
    clock_in(p)
    ev('advanceClock(closing-minuteMs); saveCareer(); window.evening=savedText')
    def closing():
        ev('launch(true,parseCareer(evening));advanceClock(closing-shift.elapsed)')
        assert ev('bossCall.open')

    ev('setFxLevel(0)')
    closing()
    assert ev('!voiceRequests && !bossLines.length')
    p.keyboard.press('Enter')
    ev('setFxLevel(65)')
    closing()
    wait('!!window.releaseVoice')
    p.keyboard.press('Space')
    ev('releaseVoice()')
    closing()
    wait('bossLines.length===1 && musicGain.value<.11')
    assert ev('voiceRequests===1 && bossLines[0].playbackRate.value===1 && !bossLines[0].loop')
    p.locator('#boss-confirm').click()
    wait('bossLines[0].finished && musicGain.value>.28')
    assert ev("!bossCall.open && screenId==='complete'")
    closing()
    wait('bossLines.length===2 && musicGain.value<.11')
    wait("bossLines[1].finished && musicGain.value>.28")
    assert ev("bossCall.open && voiceRequests===1 && bossLines.length===2")
    p.keyboard.press('Enter')
    assert not errors, errors
    print('Voix du patron · volume nul, validation avant et pendant la lecture, fin naturelle et musique OK')
    browser.close()
