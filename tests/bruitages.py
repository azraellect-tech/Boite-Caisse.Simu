"""Déclenchements dans le jeu, signal Web Audio et volume indépendant."""
from pathlib import Path
from shutil import which
from zipfile import ZipFile
from sys import argv
from playwright.sync_api import sync_playwright
from standalone import board_vehicle

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 820}, offline=True)
    if len(argv) > 1:
        with ZipFile(argv[1]) as archive:
            html = archive.read('Quai-07/JOUER.html').decode()
        p.route(url, lambda route: route.fulfill(body=html, content_type='text/html; charset=utf-8'))
    else:
        p.route(url+'**', lambda route: route.fulfill(path=root / (route.request.url[len(url):] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      localStorage.setItem('quai07.music','{"muted":true,"volume":45}')
      const BaseAudioContext=AudioContext
      window.contexts=[]
      window.attacks=[]
      window.diesels=[]
      window.AudioContext=class extends BaseAudioContext {
        constructor() {super();contexts.push(this)}
        createBiquadFilter() {
          window.dieselFilter=super.createBiquadFilter()
          return dieselFilter
        }
        createStereoPanner() {
          window.lastPanner=super.createStereoPanner()
          return lastPanner
        }
        createBufferSource() {
          const voice=super.createBufferSource(),start=voice.start.bind(voice)
          voice.start=(...args)=>{
            if(!voice.loop) attacks.push(voice.buffer)
            if(window.dieselFilter) {
              diesels.push({voice,pan:lastPanner,filter:dieselFilter})
              window.dieselFilter=null
            }
            start(...args)
          }
          return voice
        }
        createDynamicsCompressor() {
          const compressor=super.createDynamicsCompressor()
          window.meter=this.createAnalyser()
          meter.fftSize=4096
          meter.smoothingTimeConstant=0
          compressor.connect(meter)
          return compressor
        }
      }
      window.peak=()=>{
        if(!window.meter) return 0
        const data=new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(data)
        return Math.max(...data.map(Math.abs))
      }
      window.soundPeak=(min=0,max=Infinity)=>{
        const spectrum=new Float32Array(meter.frequencyBinCount)
        meter.getFloatFrequencyData(spectrum)
        const binWidth=meter.context.sampleRate/meter.fftSize
        const first=Math.ceil(min/binWidth)
        const last=Math.min(spectrum.length,Math.floor(max/binWidth)+1)
        const strength=Math.max(...spectrum.slice(first,last))
        return {frequency:spectrum.indexOf(strength,first)*binWidth,strength}
      }""")
    p.goto(url)
    ev = p.evaluate
    def wait(expr):
        p.wait_for_function(expr,polling=40,timeout=10000)
    def settle():
        target = ev('meter.context.currentTime+.65')
        p.wait_for_function('t=>meter.context.currentTime>=t', arg=target, polling=40)
    p.locator('#start').click()
    board_vehicle(p)
    wait("contexts.length===2 && contexts[1].state==='running'")
    # The truck waiting outside at L1 has its own diesel, even with the
    # east door shut. Check it first, then isolate the indoor measurements.
    assert ev("""()=>{
      const outside=[]
      trafic.sound(cour.state,outside)
      return outside.some(([key,name,gain])=>key==='cour-l' && name==='dieselIdle' && gain>0)
    }""")
    ev("""() => {
      trafic.sound=()=>{}
      window.events=[]
      window.contacts=[]
      window.channels=[]
      const api={...effects}
      effects.mix=(list=[])=>{channels=list;api.mix(list)}
      effects.play=(...args)=>{events.push(args);api.play(...args)}
      effects.contact=(...args)=>{contacts.push(args.slice(1));api.contact(...args)}
      window.run=(steps)=>{for(let i=0;i<steps;i++) simulate(physicsStep);mixWarehouse()}
      window.active=name=>channels.some(([,type,level])=>type===name && level>0)
      window.motor=()=>channels.find(row=>row[0]==='engine').slice(2,4)
      mixWarehouse()
    }""")
    wait("peak()>.003")
    assert ev("!active('engine') && active('door') && !active('belt')")
    idle = ev('motor()')
    ev('run(120)')
    assert ev("active('belt') && !active('door')")
    ev("run(500);x=0;z=4;heading=0;keys.add('z');run(100)")
    powered = ev('motor()')
    ev('keys.clear();mixWarehouse()')
    coasting = ev('motor()')
    assert idle[0] < coasting[0] < powered[0] and idle[1] < coasting[1] == powered[1]
    ev('run(25)')
    slowing = ev('motor()')
    assert idle[0] < slowing[0] < coasting[0] and idle[1] < slowing[1] < coasting[1]
    ev('run(85)')
    assert ev('motor()') == idle
    wait('peak()<.0001')
    # Listen to the running mix with only traction active and check the rendered signal.
    for speed, lower, upper in [(0.3, 100, 140), (5, 215, 255), (7.2, 270, 310)]:
        ev(f'velocity={speed};mixWarehouse()')
        assert ev("channels.filter(row=>row[2]>0).map(row=>row[1])") == ['engine', 'rolling']
        settle()
        wait(f"""() => {{
          const {{frequency,strength}}=soundPeak()
          return frequency>{lower} && frequency<{upper} && strength>-81 && strength<-54 &&
            strength-soundPeak(1050).strength>10 && peak()<.022
        }}""")
    # At reception, measure the full mix at low speed with each dock motor running nearby.
    ev("x=inlets[0].x;z=inlets[0].z;velocity=.3;inlets[0].moving=true")
    for phase, sound in [(0.4, 'door'), (1.3, 'belt')]:
        ev(f'inlets[0].time={phase};mixWarehouse()')
        assert ev(f"active('{sound}')")
        settle()
        wait("""() => {
          const {strength}=soundPeak(100,140)
          return strength>-81 && strength<-62 && soundPeak().strength>strength+10
        }""")
    ev("inlets[0].moving=false;x=0;z=4;mixWarehouse()")
    top = ev("""() => {
      velocity=4.3;mixWarehouse()
      const standard=motor()
      velocity=7;mixWarehouse()
      const upgraded=motor()
      velocity=0
      return [standard,upgraded]
    }""")
    assert top[0][0] < top[1][0] and top[0][1] < top[1][1]
    ev("keys.add('q');run(10);keys.clear()")
    assert ev("velocity===0 && omega!==0 && active('engine')")
    ev('run(25)')
    assert ev('motor()') == idle
    ev("keys.add('s');run(230);keys.clear()")
    assert ev("active('reverse') && active('engine')")
    ev('reset();run(600);handle(1);run(20)')
    assert ev("active('lift')")
    assert ev("""() => {
      const up=liftSound('lift',.73,740),down=liftSound('lift',-.73,740)
      const empty=liftSound('lift',.73,0)
      return down[2]<empty[2] && empty[2]<up[2] && down[3]<up[3] && up[2]<.14
    }""")
    settled_at = ev('meter.context.currentTime+.55')
    p.wait_for_function('t=>meter.context.currentTime>=t', arg=settled_at, polling=40)
    wait('soundPeak().frequency<500 && peak()>.003 && peak()<.05')
    ev('pauseGame();mixWarehouse()')
    wait("!channels.length && peak()<.0001")
    ev("playGame();mixWarehouse()")
    wait("peak()>.003")
    ev("""() => {
      reset();run(600)
      x=inlets[0].x+3.091;z=.305
      velocity=1
      keys.add('z');run(1);keys.clear()
    }""")
    soft = ev("contacts.filter(e=>e[0]==='carton').at(-1)[1]")
    assert ev("events.some(e=>e[0]==='wood')")
    ev("""() => {
      reset();run(600)
      x=inlets[0].x+3.091;z=.305
      velocity=3
      keys.add('z');run(1);keys.clear()
    }""")
    assert ev("contacts.filter(e=>e[0]==='carton').at(-1)[1]") > soft
    ev("""() => {
      reset();run(600)
      x=sideWall-2.7;z=4;heading=0;velocity=3
      move(2,0,0,1/120)
      const bay=bays[0]
      x=bay.x;z=bay.z+3;heading=-Math.PI*.5;velocity=3
      move(0,-2.5,0,1/120)
    }""")
    assert ev("events.some(e=>e[0]==='metal') && events.some(e=>e[0]==='wall')")
    ev("""() => {
      const pallet=pallets[0]
      cargo=pallet
      lower(0)
      const bay=bays[0]
      Object.assign(pallet,{x:bay.x,z:bay.z,a:0})
      cargo=pallet
      lower(1)
      pallet.x=0;pallet.z=5;pallet.tier=1
      freePallet(pallet,tiers[1])
      run(170)
    }""")
    assert ev("events.some(e=>e[0]==='floor') && events.some(e=>e[0]==='rack') && events.some(e=>e[0]==='drop')")
    ev("""() => {
      reset();run(600)
      window.truckSounds=d=>channels.filter(([id,,level])=>id.startsWith(d.id+'-truck') && level>0).map(row=>row[1])
      window.ship=(d,p)=>{
        Object.assign(p,{x:d.x,z:d.z})
        startShipment(d,p)
      }
      const exit=exits[0]
      x=exit.x;z=exit.z+2;heading=-Math.PI/2
      wide=driverView;driver.matrixWorld.identity()
      ship(exit,pallets[0]);mixWarehouse()
    }""")
    # Neither processing line has a truck, diesel or closing shutter.
    assert ev("!active('door') && !active('dieselIdle') && !active('dieselPull')")
    ev('dispatch(8);dispatch(5);mixWarehouse()')
    assert ev("exits[0].time===dockedAt && !active('belt')")
    ev('x=z=0;dispatch(1.5);mixWarehouse()')
    assert ev("channels.some(c=>c[0]==='E01belt' && c[2]>0)")
    ev("""() => {
      reset();run(600);x=0;z=3
      for(const [i,d] of baseExits.entries()) ship(d,pallets[i])
      dispatch(5);mixWarehouse()
    }""")
    assert ev('baseExits.map(truckSounds)') == [[],[]]
    assert ev("channels.filter(c=>c[1]==='belt' && c[2]>0).length===2 && !active('dieselIdle')")
    ev("""() => {
      reset();run(600);syncCampaignDock(true)
      x=reliefDock.x-2;z=reliefDock.z;heading=0
      wide=driverView;driver.matrixWorld.identity()
      ship(reliefDock,pallets[0]);mixWarehouse()
    }""")
    assert ev("channels.some(c=>c[0]==='E03door' && c[2]>0)")
    assert ev('truckSounds(reliefDock)') == []
    ev('dispatch(2);mixWarehouse()')
    assert ev('truckSounds(reliefDock)') == ['dieselIdle', 'dieselPull']
    assert ev("channels.find(c=>c[0]==='E03-truck')[4].vx<0")
    # A power cut freezes a truck in the yard. The engine can still idle.
    assert ev("""() => {
      const event=activeEvent
      try {
        activeEvent=name=>name==='outage'
        dispatch(1);mixWarehouse()
        return reliefDock.time===2 && truckSounds(reliefDock).join()==='dieselIdle' &&
          !active('belt') && !active('door')
      } finally { activeEvent=event }
    }""")
    ev('dispatch(8);dispatch(5);mixWarehouse()')
    assert ev("reliefDock.time===dockedAt && !active('belt')")
    assert ev('truckSounds(reliefDock)') == ['dieselIdle']
    settle()
    near = ev('[peak(),diesels[0].filter.frequency.value,diesels[0].voice.playbackRate.value]')
    assert .002 < near[0] < .05 and ev('soundPeak().frequency<200'), near
    ev('x=-14;z=-15;mixWarehouse()')
    settle()
    far = ev('[peak(),diesels[0].filter.frequency.value,diesels[0].pan.pan.value]')
    assert 0 < far[0] < near[0]*.6 and far[1] < near[1]*.5 and far[2]>.1, (near,far)
    ev('velocity=5;mixWarehouse()')
    settle()
    assert ev('diesels[0].voice.playbackRate.value') > near[2]+.008
    ev('velocity=0;dispatch(4.5-dockedAt);mixWarehouse()')
    assert ev("channels.some(c=>c[0]==='E03belt' && c[2]>0)")
    assert ev('truckSounds(reliefDock)') == ['dieselIdle']
    ev('dispatch(leavingAt+1-4.5);mixWarehouse()')
    assert ev('truckSounds(reliefDock)') == ['dieselIdle', 'dieselPull']
    assert ev("channels.find(c=>c[0]==='E03-truck')[4].vx>0")
    ev('dispatch(goneAt-leavingAt);mixWarehouse()')
    assert ev('truckSounds(reliefDock)') == []
    ev('syncCampaignDock(false);launch(false,null,driverView,null,10);mixWarehouse()')
    assert ev("""() => {
      const [a,b]=channels.filter(c=>c[1]==='dieselIdle')
      return a[0]==='E03-diesel' && b[0]==='E04-diesel' && a[4].x>0 && b[4].x<0
    }""")
    ev('pauseGame()')
    wait('peak()<.0001')
    ev('playGame();mixWarehouse()')
    wait('peak()>.002')
    print('Tapis E01/E02, diesels E03/E04, attente, chargement, distance, effet Doppler, départ et pause OK')
    ev("events.length=0;launch(true,null,'accueil')")
    assert ev("!events.some(e=>e[0]==='order')")
    board_vehicle(p)
    assert ev("events.filter(e=>e[0]==='order').length===1 && mayWork()")
    assert ev("""() => {
      velocity=1
      return viewCycle.every(view=>{
        wide=view
        mixWarehouse()
        return active('engine') && active('rolling')
      })
    }""")
    ev('velocity=0;wide=0;openOrders();selectOrderTab("shop");closeOrders()')
    assert ev("events.some(e=>e[0]==='open') && events.some(e=>e[0]==='click')")
    ev('advanceClock(95*minuteMs)')
    assert ev("events.filter(e=>e[0]==='order').length===1 && !events.some(e=>e[0]==='late')")
    ev('advanceClock(191*minuteMs);advanceClock(minuteMs)')
    assert ev("events.filter(e=>e[0]==='order').length===1 && !events.some(e=>e[0]==='late')")
    # Check the buffers actually submitted to Web Audio, even below the
    # particle threshold. One material per contact, one sound for two tines.
    ev("effects.mix();document.querySelector('#film-preset').value='base';document.querySelector('#film-preset').onchange()")
    wait('peak()<.0001')
    ev("""() => {
      events.length=attacks.length=0
      const location=surface=>[-.305,.305].map((dx,i)=>({
        x:x+dx,z:z+1.5,y:.15,nx:0,ny:0,nz:-1,part:i+1,surface
      }))
      const hit=(key,surface,v,mass)=>effects.contact(key,'carton',v,mass,{x,z},()=>location(surface))
      hit('silence','metal',.1,2800)
      for(const surface of ['metal','wood']) {
        for(const [i,speed] of [.45,1.3,3].entries()) {
          for(let j=0;j<2;j++) {
            const key=surface+i+j
            hit(key,surface,speed,2800)
            hit(key,surface,speed,2800)
          }
        }
      }
      if(events.length!==12 || attacks.length!==12 || new Set(attacks).size!==12)
        throw Error('Variantes manquantes ou doublon '+[events.length,attacks.length])
      for(const [i,buffer] of attacks.entries()) {
        const [kind,level,point]=events[i]
        if(kind!==(i<6?'metal':'wood') || Math.abs(point.x-x)>.001 || point.z!==z+1.5)
          throw Error('Matière ou position incorrecte')
        if(i%6>=2 && level<=events[i-2][1]) throw Error('Dynamique insuffisante')
        const data=buffer.getChannelData(0)
        const peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
        if(buffer.sampleRate!==24000 || peak<.35 || peak>.95 || Math.abs(data.at(-1))>.001)
          throw Error('Prise muette, saturée ou tronquée')
        if(i>=6 && buffer.duration>.33) throw Error('Résonance du bois')
        if(i<6 && i>=2 && buffer.duration<=attacks[i-2].duration) throw Error('Résonance de l’acier')
      }
      // Same speed, less mass. The small impact should use the first pair.
      hit('léger','metal',1.3,430)
      if(!attacks.slice(0,2).includes(attacks.at(-1))) throw Error('Masse ignorée')
      hit('colis','cardboard',1,740)
      if(events.at(-1)[0]!=='carton') throw Error('Carton confondu avec la palette')
      playLanImpacts([{kind:'carton',x,z,speed:.45,mass:740,contacts:location('wood')}])
      if(events.at(-1)[0]!=='wood' || !attacks.slice(6,8).includes(attacks.at(-1)))
        throw Error('Son distant incorrect')
    }""")
    # Let the longest reverberation finish before reusing the 16 voices.
    settled_at = ev('meter.context.currentTime+1.1')
    p.wait_for_function('t=>meter.context.currentTime>=t', arg=settled_at, polling=40)
    assert ev("""() => {
      const direction=driver.matrixWorld.clone()
      wide=driverView
      function pan(key,angle) {
        driver.matrixWorld.makeRotationY(angle)
        effects.contact(key,'metal',.45,2800,{x,z},()=>[{x:x+.305,z:z+2,surface:'metal'}])
        return lastPanner.pan.value
      }
      const right=pan('droite',0),left=pan('gauche',Math.PI)
      driver.matrixWorld.copy(direction)
      return right>.09 && left<-.09
    }""")
    assert ev("""()=>{
      launch(false,null,driverView,null,{field:3})
      events.length=attacks.length=0
      for(const id of ['jack-grab','jack-release']) {
        floorWork.input('e')
        run(120)
        if(floorWork.pose(false)?.id!==id) return false
        run(130)
      }
      const names=events.filter(([kind])=>kind.startsWith('jack')).map(e=>e[0])
      return names.join()==='jackEffort,jackPuff,jackLand,jackEffort,jackPuff' && attacks.length===5 &&
        new Set(attacks).size===3 && attacks.every((buffer,i)=>{
          const data=buffer.getChannelData(0), peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
          return buffer.sampleRate===48000 && buffer===attacks[i%3] && peak>.35 && peak<.95 && !data.at(-1)
        })
    }""")
    assert ev("""()=>{
      launch(false,null,driverView,null,{field:7})
      events.length=attacks.length=0
      run(890)
      const cries=events.filter(([kind])=>kind==='pain')
      if(cries.length!==1 || attacks.length!==1 || walking.state.fall) return false
      const data=attacks[0].getChannelData(0)
      const peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
      return peak>.45 && peak<.97 && !data.at(-1) && attacks[0].duration>1
    }""")
    ev("mixWarehouse();document.querySelector('#effects-volume').value=0;document.querySelector('#effects-volume').oninput()")
    wait("peak()<.0001")
    assert ev("localStorage.getItem('quai07.effects')==='0' && JSON.parse(localStorage.getItem('quai07.music')).volume===45")
    p.reload()
    assert ev("document.querySelector('#effects-volume').value==='0' && document.querySelector('#effects-percent').textContent==='0 %'")
    assert not errors, errors
    print('Traction, roulement, camions, recul, levage, 12 impacts acier et bois, carton, transpalette, LAN et volume OK')
    browser.close()
