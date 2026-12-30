"""Hydraulic pallet jack, inventory, physical clearances and independent operators."""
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
    assert ev("""!jack.save() && !jack.solids().length && !scene.getObjectByName('Transpalette manuel')
        && walking.state.tool==='jack' && passages.free(-4.18,6.1)""")
    press('e')
    ev('run(60)')
    assert ev("""floorWork.motion(false).id==='jack-grab' && !jack.held()
        && !scene.getObjectByName('Transpalette manuel')""")
    ev('run(60)')
    assert ev("""()=>{
      const root=scene.getObjectByName('Transpalette manuel')
      const a=floorWork.motion(false),g=jack.gesture(a.id,a.progress)
      const other=jack.gesture('jack-release',1-a.progress)
      const hand=root.localToWorld(new THREE.Vector3(.442,1.09,.164))
      return root.visible && g.visible && !jack.held() && Math.abs(other.right.y-g.right.y)<1e-6 &&
        Math.hypot(hand.x+5-g.right.x,hand.y-ground-g.right.y,hand.z-6.1-g.right.z)<1e-5
    }""")
    ev('run(82)')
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
    ev('run(78)')
    assert ev("floorWork.motion(false).id==='jack-release' && jack.held()")
    ev('run(130)')
    assert ev("""floorWork.training.done.length===4 && !jack.held(false) && !jack.save() &&
        !scene.getObjectByName('Transpalette manuel') && !jack.solids().length &&
        resting().includes(pallets[0]) && pallets[0].tier===0 && handling.stable(pallets[0])""")

    # E cannot put a real parcel in the inventory. Support a legacy
    # parked load by leaving its original stock entry on the floor.
    ev("practice()")
    for key, frames in [('e', 205), ('Space', 180), ('e', 205)]:
        press(key)
        ev('run('+str(frames)+')')
    assert ev("""()=>{
      const s=jack.save(),p=pallets[0]
      if(!jack.carries(p) || !jack.held() || !jack.valid(s)) return false
      const parked={...s[0],owner:null}
      if(!jack.valid(parked) || !jack.saved(parked).length) return false
      jack.restore(parked)
      if(jack.save() || jack.carries(p) || !resting().includes(p)) return false
      jack.restore(s)
      return jack.held() && !jack.held(true) && jack.carries(p)
    }""")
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

    # A stored tool cannot block another player. Deployment must check
    # the current pose, including at the end of the animation.
    assert ev("""()=>{
      practice()
      const op=walking.state,p=pallets[0]
      const blocked=(x,z,yaw)=>!jack.perform('jack-grab',{...op,x,z,yaw})
      const rack=rows[0]
      if(!blocked(sideWall-1,5,0) || !blocked(rack.bounds.x,rack.z+2.6,-Math.PI/2) ||
         !blocked(0,5,-Math.PI/2) || !blocked(-5,6.4,0) || !blocked(-8,south-.9,0)) return false
      const visitor={...op,x:-6,z:6.1,yaw:0}
      // Le passage du garage sud est ouvert sur l’axe -4,80. Viser le mur à sa gauche.
      if(!blocked(-9.4,6.1,Math.PI/2) || jack.perform('jack-grab',visitor,true)) return false
      const box=p.box.position.clone()
      p.fall=true
      p.box.position.set(-4.15,ground+.52,4.45)
      const obstructed=blocked(-5,4.45,0)
      p.box.position.copy(box)
      p.fall=false
      if(!obstructed) return false
      if(!jack.perform('jack-grab',op) || jack.perform('jack-grab',{...op},true)) return false
      const peer={...op,z:4.45}
      if(!jack.perform('jack-grab',peer,true) || !jack.held() || !jack.held(true)) return false
      if(!jack.perform('jack-lift',op) || !jack.carries(p)) return false
      const pair=jack.save()
      if(!jack.valid(pair) || jack.saved(pair).length!==2 || pair[1].load!==null) return false
      if(jack.valid([pair[0],{...pair[0],owner:1}]) || jack.valid(pair.slice().reverse())) return false
      jack.sync(null)
      jack.sync(pair)
      if(!jack.carries(p) || !jack.held(true) || jack.raised(true)) return false
      jack.release(true)
      return jack.held() && jack.carries(p) && !jack.held(true)
    }""")
    # Loaded stock cannot be stolen, parked inside a forklift or moved
    # across another pallet or a pedestrian.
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
      const state=jack.state(true)
      if(!jack.valid(state) || jack.valid({...state,u:10}) || jack.valid({...state,raised:false})) return false
      const legacy={...state}
      delete legacy.raised
      if(!jack.valid(legacy)) return false
      jack.sync(null)
      jack.sync(legacy)
      if(!jack.held(true) || !jack.raised(true) || !jack.carries(p) || jack.held(false)) return false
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
      floorWork.equip(false,'jack')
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
      floorWork.equip(false,'jack')
      if(!jack.perform('jack-grab',walking.state) || !jack.perform('jack-lift',walking.state)) return false
      for(let i=0;i<68;i++) jack.advance(walking.state,8,physicsStep,false)
      const state=JSON.parse(JSON.stringify(captureCareer()))
      if(!validCareer(state) || Math.abs(state.field.tools[0].a)<.12) return false
      launch(true,state)
      const resumed=()=>jack.held(false) && jack.carries(p) && walking.active && walking.state.tool==='jack' &&
        Math.hypot(p.x-walking.state.x,p.z-walking.state.z)>1.9 && validCareer(captureCareer())
      if(!resumed()) return false
      // Reopen a career saved before the inventory included a transpalette.
      state.field.tools=state.field.tools[0]
      delete state.field.pickups
      state.pedestrian.tool='hands'
      if(!validCareer(state)) return false
      launch(true,state)
      if(!resumed()) return false
      state.field.tools.owner=null
      if(!validCareer(state)) return false
      launch(true,state)
      return !jack.save() && resting().includes(p) && validCareer(captureCareer())
    }""")
    assert not errors, errors
    browser.close()
    print('Transpalette · déploiement, levage, virage, rangement, duo, collisions et reprise vérifiés.')
