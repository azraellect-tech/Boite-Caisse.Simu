"""Tester les appuis, l’effort, les outils et leur mixage Web Audio hors ligne."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      localStorage.setItem('quai07.music','{"muted":true,"volume":45}')
      window.starts=[]
      window.AudioContext=class extends AudioContext {
        createBufferSource() {
          const s=super.createBufferSource(),start=s.start.bind(s)
          s.start=(...args)=>{starts.push(s);start(...args)}
          return s
        }
        createDynamicsCompressor() {
          const c=super.createDynamicsCompressor()
          window.meter=this.createAnalyser()
          c.connect(meter)
          return c
        }
      }
      window.peak=()=>{
        const a=new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(a)
        return a.reduce((n,x)=>Math.max(n,Math.abs(x)),0)
      }
    """)
    p.goto(url)
    ev = p.evaluate
    p.locator('#start').click()
    assert not errors, errors
    p.wait_for_function("window.meter && meter.context.state==='running'", polling=50)
    ev("""()=>{
      renderer.render=()=>{}
      launch(false,null,driverView,null,{field:0})
      window.check=(ok,name)=>{if(!ok) throw Error(name)}
      window.emit=effects.play
      window.events=[]
      effects.play=(name,volume,point)=>events.push(name)
      window.tick=(dt=physicsStep)=>{
        const channels=[]
        walking.sound(channels,dt)
        return channels.map(r=>r[1])
      }
      const a=walking.state
      Object.assign(a,{x:1,z:4,yaw:0,face:0})
      keys.add('walk:z')
      tick()
      for(let i=0;i<240;i++) {walking.step(physicsStep);tick()}
      check(events.length===Math.floor(a.steps*2) && new Set(events).size===4,'Appuis de marche '+events)
      const n=events.length
      keys.clear()
      keys.add('walk:shift')
      for(let i=0;i<1440;i++) {
        walking.step(physicsStep)
        check(!tick().length,'Effort immobile')
      }
      check(events.length===n,'Pas sur place')
      keys.add('walk:z')
      // Parcourir une ligne droite en faisant demi-tour dans la même allée.
      events.length=0
      let first=0
      for(let i=1;i<=1450;i++) {
        if(a.x>6) a.yaw=Math.PI
        if(a.x<1) a.yaw=0
        walking.step(physicsStep)
        if(tick().includes('pant') && !first) first=i
      }
      check(first>1200 && first<1235,'Essoufflement au pas '+first)
      check(new Set(events.filter(v=>v.startsWith('run'))).size===6,'Appuis de course')
      const count=events.length
      for(let i=0;i<20;i++) tick()
      check(events.length===count,'Pose LAN répétée')
      keys.clear()
      walking.step(physicsStep)
      check(tick().includes('pant'),'Retour au calme')
      for(let i=0;i<300;i++) tick()
      check(!tick().length,'Fin du souffle')
      a.fall={t:0}
      check(!tick().length,'Chute')
      delete a.fall
    }""")
    print('Marche, course, immobilité, seuil de dix secondes, récupération et chute OK')
    ev("""()=>{
      window.exercise=()=>{launch(false,null,driverView,null,{field:0});events.length=0;update()}
      window.use=()=>viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true}))
      window.rollTool=deltaY=>window.dispatchEvent(new WheelEvent('wheel',{deltaY,cancelable:true}))
      window.advance=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      exercise()
      use()
      advance(20)
      check(!events.includes('scanOK'),'Lecture prématurée')
      keys.add('walk:s')
      advance(120)
      check(!events.includes('scanOK'),'Lecture interrompue')
      exercise()
      use()
      advance(94)
      check(events.filter(k=>k==='scanOK').length===1 && floorWork.pose(false).reader.result.ref==='L001','Validation')
      rollTool(-100)
      use()
      advance(59)
      check(events.filter(k=>k.startsWith('ratchet')).join()==='ratchet0','Premier cran')
      keys.add('walk:s')
      advance(290)
      check(events.filter(k=>k.startsWith('ratchet')).length===1,'Arrêt du sanglage')
      exercise()
      rollTool(-100)
      use()
      advance(304)
      check(events.filter(k=>k.startsWith('ratchet')).join()==='ratchet0,ratchet1,ratchet2,ratchet3','Quatre tractions')
      rollTool(-100);rollTool(-100)
      use()
      walking.look(2,0)
      advance(10)
      check(!tick().length,'Rotation seule')
      const q=pallets[0],a=walking.state
      let stretch=0
      for(let lap=0;lap<2;lap++) {
        for(const [u,v] of [[-1.92,-1.15],[-1.92,1.15],[1.14,1.15],[1.14,-1.15],[-.03,-1.15]]) {
          keys.add('walk:z')
          for(let i=0;i<380;i++) {
            const dx=q.x+u-a.x,dz=q.z+v-a.z
            if(Math.hypot(dx,dz)<.016) break
            a.yaw=Math.atan2(dz,dx)
            simulate(physicsStep)
            if(tick().includes('stretch')) stretch++
          }
          keys.clear()
          advance(2)
          check(!tick().includes('stretch'),'Film au repos')
        }
        check(events.filter(k=>k==='filmSnap').length===lap,'Fin du film au second tour')
      }
      check(stretch>500 && !floorWork.motion(false),'Étirement pendant les tours '+stretch)
      effects.play=emit
    }""")
    print('Lecture valide ou annulée, quatre tractions, arrêt et deux tours du film OK')
    ev("""()=>{
      starts.length=0
      for(const [key,data] of Object.entries(pedestrianPCM)) {
        const bytes=atob(data)
        check(bytes.length>20000 && !(bytes.length%2),'PCM '+key)
      }
      effects.play('walk0',.27)
      effects.play('ratchet2',.33)
      effects.mix([['pant0','pant',.22,1],['stretch0','stretch',.23,1]])
      check(starts.length===4 && starts.every(s=>s.buffer.sampleRate===48000),'Échantillons à 48 kHz')
      check(starts.filter(s=>s.loop).length===2,'Souffle et film en boucle')
    }""")
    p.wait_for_function('peak()>.003', polling=30)
    ev("""()=>{
      const slider=document.querySelector('#effects-volume')
      slider.value=0;slider.oninput()
      effects.mix()
      effects.play('run0')
      check(starts.length===4,'Pas muets')
    }""")
    p.wait_for_function('peak()<.0001', polling=40)
    assert not errors, errors
    print('Web Audio 48 kHz, boucles et coupure du volume OK')
    browser.close()
