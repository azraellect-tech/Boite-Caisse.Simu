"""Vérifier les sons du transpalette sur le parcours à pied et dans Web Audio."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      localStorage.setItem('quai07.music','{"muted":true,"volume":45}')
      window.starts=[]
      window.AudioContext=class extends AudioContext {
        constructor(...args){super(...args);window.ctx=this}
        createBufferSource(){
          const s=super.createBufferSource(),start=s.start.bind(s)
          s.start=(...args)=>{starts.push(s);start(...args)}
          return s
        }
      }
    """)
    page.goto(url)
    ev = page.evaluate
    page.locator('#start').click()
    page.wait_for_function("window.ctx && ctx.state==='running'", polling=50)
    ev("""()=>{
      renderer.render=()=>{}
      window.check=(ok,name)=>{if(!ok) throw Error(name)}
      window.events=[]
      window.shoot=effects.play
      effects.play=(name,volume,point)=>{
        if(name.startsWith('jack') || name==='floor' || name==='confirm')
          events.push({name,volume,x:point?.x,z:point?.z,t:floorWork.motion(false)?.progress})
      }
      window.advance=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      window.practice=()=>{
        keys.clear()
        launch(false,null,driverView,null,{field:3})
        advance(8)
        events.length=0
      }
      window.act=(k,n)=>{events.length=0;floorWork.input(k);advance(n)}
      window.names=()=>events.map(e=>e.name).join()
      window.rolling=()=>{
        const channels=[]
        jack.sound(channels)
        check(channels.length<=1,'Doublon des galets')
        return channels[0]
      }
      practice()
      act('e',160)
      check(names()==='jackEffort,jackPuff' && !rolling(),'Sortie anticipée '+names())
      advance(45)
      const land=events[2]
      check(jack.held() && names()==='jackEffort,jackPuff,jackLand' && land.t>=.85 && land.t<.856 &&
        land.x>walking.state.x+1 && !rolling(),'Appui des roues')
      window.pumps='jackPump0,jackPump1,jackPump2'
      act(' ',180)
      check(jack.carries(pallets[0]) && names()===pumps,'Pompage '+names())
      window.loaded=events[0].volume
      check(events.every(({t,x},i)=>t>i/3 && t<i/3+.04 && Math.abs(x-walking.state.x-.87)<.001),'Timon')
      act('e',5)
      check(!events.length && jack.held(),'Rangement refusé en charge')
      keys.add('walk:z')
      advance(15)
      const slow=rolling()
      advance(120)
      const fast=rolling()
      check(slow[0]==='jackRoll0' && fast[1]==='jackRoll' && slow[2]>0 &&
        slow[2]<fast[2] && slow[3]<fast[3] && fast[4].x>walking.state.x,'Accélération')
      act(' ',165)
      check(!names() && jack.raised(),'Dépose refusée en mouvement')
      keys.clear()
      advance(45)
      check(!rolling(),'Roulement à l’arrêt')
      act(' ',60)
      check(names()==='jackValve' && events[0].t<.03 && jack.raised(),'Ouverture du vérin')
      window.valve=events[0].volume
      advance(30)
      check(names()==='jackValve,floor' && !jack.raised(),'Contact du bois '+names())
      act('e',205)
      check(names()==='jackEffort,jackPuff' && !jack.held() && !rolling(),'Rangement')
    }""")
    print('Sortie, trois coups de pompe, accélération, dépose, refus et rangement OK')
    ev("""()=>{
      practice()
      act('e',205)
      keys.add('walk:s')
      advance(250)
      check(rolling()?.[2]>0,'Recul')
      keys.clear()
      advance(55)
      act(' ',180)
      check(names()===pumps && events[0].volume<loaded && !jack.carries(pallets[0]),'Pompage à vide')
      keys.add('walk:z')
      advance(215)
      check(!rolling() && walking.state.x<-6.219,'Bras bloqués devant la palette')
      keys.clear()
      advance(45)
      act(' ',90)
      check(names()==='jackValve' && events[0].volume<valve,'Descente à vide')
      keys.add('walk:s')
      advance(90)
      keys.clear()
      advance(55)
      keys.add('walk:d')
      advance(40)
      check(rolling()?.[2]>0 && walking.state.turn,'Pivot sur les galets')
      window.wheelChannel=rolling()
      walking.state.fall={t:0}
      check(!rolling(),'Chute')
      practice()
      act('e',80)
      walking.state.x-=.4
      advance(160)
      check(!jack.held() && !names().includes('jackLand'),'Sortie interrompue')
    }""")
    print('Recul, charge, blocage réel, pivot et interruptions OK')
    ev("""()=>{
      starts.length=0
      for(const name of ['jackLand','jackPump0','jackPump1','jackPump2','jackValve']) shoot(name,.25)
      effects.mix([wheelChannel])
      effects.mix([wheelChannel])
      check(starts.length===6 && new Set(starts.map(s=>s.buffer)).size===6,'Six sons')
      check(starts.every(s=>s.buffer.sampleRate===48000 && s.buffer.numberOfChannels===1),'PCM 48 kHz')
      check(starts.filter(s=>s.loop).length===1 && starts[5].loop,'Une seule boucle')
      const y=starts[5].buffer.getChannelData(0)
      check(y.length>3*48000 && Math.abs(y[0]-y.at(-1))<.08,'Raccord du roulement')
      window.ended=false
      starts[5].addEventListener('ended',()=>window.ended=true)
      effects.mix()
      const slider=document.querySelector('#effects-volume')
      slider.value=0;slider.oninput()
      shoot('jackValve',.25)
      effects.mix([wheelChannel])
      check(starts.length===6,'Volume à zéro')
    }""")
    page.wait_for_function('window.ended', polling=40)
    assert not errors, errors
    print('Six sons distincts à 48 kHz, boucle unique, extinction et volume OK')
    browser.close()
