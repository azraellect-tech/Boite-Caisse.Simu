"""Hydraulic pallet jack, physical clearances and shared operator lock."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press
    ev("""() => {
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update();jack.draw()}
      window.practice=()=>{launch(false,null,driverView,null,{field:3});run(8)}
      practice()
    }""")
    # Use the actual timed actions and the ordinary movement bindings.
    assert ev("!jack.save() && scene.getObjectByName('Transpalette manuel').visible")
    press('e')
    ev('run(55)')
    assert ev('jack.held(false) && !jack.held(true) && !jack.carries(pallets[0])')
    press('x')
    assert ev('walking.active && !walking.state.board')
    press('Space')
    ev('run(28)')
    assert ev('jack.hands(false).y<1 && !jack.carries(pallets[0])')
    ev('run(150);jack.pose(pallets[0])')
    assert ev("""()=>{
      const p=pallets[0]
      return jack.carries(p) && !resting().includes(p) && !handling.stable(p) &&
        Math.abs(p.model.position.y-ground-.095)<1e-6 && jack.raised()
    }""")
    p.keyboard.down('z')
    ev('run(300)')
    assert ev("!jack.perform('jack-drop',walking.state)")
    p.keyboard.up('z')
    ev('run(45)')
    assert ev('pallets[0].x>-1.58 && Math.abs(pallets[0].x-walking.state.x-1.92)<1e-6')
    press('Space')
    ev('run(90)')
    press('e')
    ev('run(40)')
    assert ev("""floorWork.training.done.length===4 && !jack.held(false) &&
        resting().includes(pallets[0]) && pallets[0].tier===0 && handling.stable(pallets[0])""")

    # E parks the handle independently of the hydraulic circuit. A
    # colleague can take over, or a saved session can resume at the handle.
    ev("practice()")
    for key, frames in [('e', 55), ('Space', 180), ('e', 42)]:
        press(key)
        ev('run('+str(frames)+')')
    assert ev("""()=>{
      const state=jack.save()
      if(state.owner!==null || !jack.valid(state) || !jack.carries(pallets[0])) return false
      jack.reset()
      jack.restore(state)
      if(!jack.raised() || jack.held() || jack.held(true) || !jack.carries(pallets[0])) return false
      const partner={...walking.state}
      walking.state.z-=1.4
      if(!jack.perform('jack-grab',partner,true) || !jack.held(true) || !jack.carries(pallets[0])) return false
      if(!jack.perform('jack-release',partner,true)) return false
      walking.state.z=partner.z
      return jack.raised() && !jack.held(true) && jack.carries(pallets[0])
    }""")
    press('e')
    ev('run(55)')
    press('Space')
    ev('run(90)')
    assert ev('!jack.raised() && jack.held() && !jack.carries(pallets[0])')

    # Empty forks rise and lower with Space too. The raised ends hit the
    # pallet rather than passing into its deck, then fit again once lowered.
    p.keyboard.down('s')
    ev('run(250)')
    p.keyboard.up('s')
    ev('run(55)')
    press('Space')
    ev('run(180)')
    assert ev('jack.raised() && !jack.carries(pallets[0])')
    p.keyboard.down('z')
    ev('run(215)')
    p.keyboard.up('z')
    ev('run(45)')
    assert ev('walking.state.x<-6.219 && walking.state.x>-6.24')
    press('Space')
    ev('run(90)')
    assert ev('!jack.raised()')
    p.keyboard.down('z')
    ev('run(130)')
    p.keyboard.up('z')
    ev('run(45)')
    assert ev('walking.state.x>-5.1')

    # A guest may take a free jack. Loaded stock cannot be stolen, parked
    # inside a forklift or moved across another pallet or a pedestrian.
    assert ev("""()=>{
      practice()
      const op=walking.state,p=pallets[0],q=pallets[1]
      const guest={...op}
      Object.assign(op,{x:-5,z:4.7})
      if(!jack.perform('jack-grab',guest,true) || jack.perform('jack-grab',guest,false)) return false
      const lift=()=>jack.perform('jack-lift',guest,true)
      p.z+=.24
      if(lift()) return false
      p.z-=.24
      p.inbound=true
      if(lift()) return false
      p.inbound=false
      if(!lift()) return false
      const state=jack.save()
      if(!jack.valid(state) || jack.valid({...state,u:10}) || jack.valid({...state,raised:false})) return false
      const legacy={...state}
      delete legacy.raised
      if(!jack.valid(legacy)) return false
      jack.sync(null)
      jack.sync(legacy)
      if(!jack.held(true) || !jack.raised() || !jack.carries(p) || jack.held(false)) return false
      Object.assign(q,{x:-.7,z:6.1,a:0,tier:0,active:true})
      for(let i=0;i<320;i++) jack.advance(guest,1,physicsStep,true)
      if(p.x<-2.15 || overlaps(footprint(p),footprint(q))) return false
      q.active=false
      Object.assign(op,{x:-.5,z:6.1})
      for(let i=0;i<230;i++) jack.advance(guest,1,physicsStep,true)
      if(p.x<-1.51 || p.x>-1.479) return false
      if(!passages.blocks(shapes(rect(guest.x+.9,guest.z,0))) ||
         !passages.blocksPallet(footprint(p)) || passages.free(guest.x+.9,guest.z,true)) return false
      jack.release(true)
      return !jack.held(true) && !jack.carries(p) && resting().includes(p)
    }""")

    # Liquid responds to acceleration and lateral forces about the front
    # rollers. The tank itself remains fixed at its original fork offset.
    assert ev("""()=>{
      launch(false,null,driverView,'CI')
      unload(5)
      const p=pallets[0]
      Object.assign(p,{x:-3.08,z:6.1,a:0})
      walking.restore({x:-5,z:6.1,yaw:0,face:0,pitch:0,first:false,view:driverView})
      if(!jack.perform('jack-grab',walking.state) || !jack.perform('jack-lift',walking.state)) return false
      keys.add('walk:z')
      run(32)
      if(!p.motion || Math.abs(p.motion[0])<.001) return false
      keys.add('walk:d')
      run(22)
      keys.clear()
      return Math.abs(p.motion[2])>.001 &&
        Math.abs(Math.hypot(p.x-walking.state.x,p.z-walking.state.z)-1.92)<1e-6
    }""")

    # A career restored with a real, loaded jack must preserve both the
    # booking number and the position relative to the operator.
    assert ev("""()=>{
      launch(true)
      if(!buySupplies(products.map((_,i)=>Number(i===0)))) return false
      advanceClock(transit);unload(5)
      const p=pallets.find(q=>q.active && !q.inbound)
      if(!p) return false
      Object.assign(p,{x:-3.08,z:6.1,a:0,tier:0})
      walking.restore({x:-5,z:6.1,yaw:0,face:0,pitch:0,first:false,view:driverView})
      if(!jack.perform('jack-grab',walking.state) || !jack.perform('jack-lift',walking.state)) return false
      for(let i=0;i<68;i++) jack.advance(walking.state,8,physicsStep,false)
      const state=JSON.parse(JSON.stringify(captureCareer()))
      if(!validCareer(state) || Math.abs(state.field.tools.a)<.12) return false
      launch(true,state)
      return jack.held(false) && jack.carries(p) && walking.active &&
        Math.hypot(p.x-walking.state.x,p.z-walking.state.z)>1.9 && validCareer(captureCareer())
    }""")
    assert not errors, errors
    browser.close()
    print('Transpalette · levage, virage, dépôt, partage, collisions et reprise vérifiés.')
