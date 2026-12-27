"""Déclenchements dans le jeu, signal Web Audio et volume indépendant."""
from pathlib import Path
from shutil import which
from zipfile import ZipFile
from sys import argv
from playwright.sync_api import sync_playwright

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
      window.AudioContext=class extends BaseAudioContext {
        constructor() {super();contexts.push(this)}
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
        const bassBins=Math.ceil(180/binWidth)
        const bass=Math.max(...spectrum.slice(0,bassBins))
        const first=Math.ceil(min/binWidth)
        const last=Math.min(spectrum.length,Math.floor(max/binWidth)+1)
        const strength=Math.max(...spectrum.slice(first,last))
        return {frequency:spectrum.indexOf(strength,first)*binWidth,strength,bass}
      }""")
    p.goto(url)
    ev = p.evaluate
    def wait(expr):
        p.wait_for_function(expr,polling=40,timeout=10000)
    p.locator('#start').click()
    wait("contexts.length===2 && contexts[1].state==='running'")
    ev("""() => {
      window.events=[]
      window.channels=[]
      const api={...effects}
      effects.mix=(list=[])=>{channels=list;api.mix(list)}
      effects.play=(...args)=>{events.push(args);api.play(...args)}
      effects.contact=(...args)=>{events.push(args.slice(1));api.contact(...args)}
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
    for speed, lower, upper in [(0.3, 425, 480), (5, 860, 925)]:
        ev(f'velocity={speed};mixWarehouse()')
        assert ev("channels.filter(row=>row[2]>0).map(row=>row[1])") == ['engine', 'inverter']
        wait(f"""() => {{
          const {{frequency,strength,bass}}=soundPeak()
          return frequency>{lower} && frequency<{upper} && strength>-69 && strength<-45 && strength-bass>22
        }}""")
    # At reception, measure the full mix at low speed with each dock motor running nearby.
    ev("x=inlets[0].x;z=inlets[0].z;velocity=.3;inlets[0].moving=true")
    for phase, sound in [(0.4, 'door'), (1.3, 'belt')]:
        settled_at = ev(f'inlets[0].time={phase};mixWarehouse();meter.context.currentTime+.35')
        assert ev(f"active('{sound}')")
        p.wait_for_function('t=>meter.context.currentTime>=t', arg=settled_at, polling=40)
        wait("""() => {
          const {strength,bass}=soundPeak(440,470)
          return strength>-71 && strength<-53 && strength-bass>16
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
    soft = ev("events.filter(e=>e[0]==='carton').at(-1)[1]")
    ev("""() => {
      reset();run(600)
      x=inlets[0].x+3.091;z=.305
      velocity=3
      keys.add('z');run(1);keys.clear()
    }""")
    assert ev("events.filter(e=>e[0]==='carton').at(-1)[1]") > soft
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
      const exit=exits[0],p=pallets[0]
      Object.assign(p,{x:exit.x,z:exit.z})
      x=0;z=3
      startShipment(exit,p);mixWarehouse()
    }""")
    assert ev("channels.some(c=>c[0]===exits[0].id+'door' && c[2]>0)")
    truck_sounds = "channels.filter(([id,,level])=>id.startsWith(exits[0].id+'-truck') && level>0).map(row=>row[1])"
    assert ev(truck_sounds) == []
    ev('dispatch(2);mixWarehouse()')
    assert ev(truck_sounds) == ['engine', 'inverter']
    ev('dispatch(2.5);mixWarehouse()')
    assert ev("channels.some(c=>c[0]===exits[0].id+'belt' && c[2]>0)")
    assert ev(truck_sounds) == []
    ev('dispatch(leavingAt+1-4.5);mixWarehouse()')
    assert ev(truck_sounds) == ['engine', 'inverter']
    ev('dispatch(goneAt-leavingAt);mixWarehouse()')
    assert ev(truck_sounds) == []
    ev('launch(true)')
    assert ev("""() => {
      velocity=1
      return [0,1,2,driverView].every(view=>{
        wide=view
        mixWarehouse()
        return active('engine') && active('inverter')
      })
    }""")
    ev('velocity=0;wide=0;openOrders();selectOrderTab("shop");closeOrders()')
    assert ev("events.some(e=>e[0]==='open') && events.some(e=>e[0]==='click')")
    ev('events.length=0;advanceClock(95*minuteMs)')
    assert ev("events.filter(e=>e[0]==='order').length===1 && !events.some(e=>e[0]==='late')")
    ev('advanceClock(191*minuteMs);advanceClock(minuteMs)')
    assert ev("events.filter(e=>e[0]==='order').length===2 && events.filter(e=>e[0]==='late').length===1")
    ev("mixWarehouse();document.querySelector('#effects-volume').value=0;document.querySelector('#effects-volume').oninput()")
    wait("peak()<.0001")
    assert ev("localStorage.getItem('quai07.effects')==='0' && JSON.parse(localStorage.getItem('quai07.music')).volume===45")
    p.reload()
    assert ev("document.querySelector('#effects-volume').value==='0' && document.querySelector('#effects-percent').textContent==='0 %'")
    assert not errors, errors
    print('Traction électrique atténuée, camions, accélération, ralentissement, recul, levage, chocs et volume OK')
    browser.close()
