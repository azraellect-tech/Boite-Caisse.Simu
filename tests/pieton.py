"""Pedestrian controls, access, career persistence and LAN contacts."""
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
    # Step the simulation deterministically. Emulate a browser without mouse capture.
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
    """)
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press
    ev("""() => {
      launch(false)
      run(635)
    }""")
    for mode in [3, 0, 1]:
        ev('wide='+str(mode)+';viewLabel()')
        press('x')
        ev('run(63);walking.prepare(1.7)')
        assert ev('walking.state.seat>.45 && walking.state.seat<.55')
        ev('run(66)')
        assert ev('walking.active && driving() && passages.canBoard(walking.state.x,walking.state.z)')
        assert ev('walking.state.first') == (mode == 3)
        press('v')
        assert ev('walking.state.first') == (mode != 3)
        # Switching the on-foot camera never overwrites the driving view.
        press('x')
        ev('run(135)')
        assert ev('!walking.active') and ev('wide') == mode
    for condition, reason in [('velocity=.2', 'Immobilisez'), ('omega=-.1', 'Immobilisez'),
                              ('cargo=pallets[0]', 'charge'), ('fork.carry=true', 'Déposer'),
                              ('liftSpeed=.1', 'Déposer'), ('fork.base=tiers[1]', 'Déposer'),
                              ('x=sideWall+1', 'semi')]:
        ev('launch(false);'+condition+';void 0')
        press('x')
        assert not ev('walking.active') and reason in p.locator('#walk-notice').text_content(), condition
    ev("""()=>{
      launch(false);run(635)
      x=z=heading=0
      for(const [i,p] of pallets.slice(0,2).entries())
        Object.assign(p,{x:0,z:i?1.54:-1.54,a:0,active:true,inbound:false,tier:0})
    }""")
    press('x')
    assert not ev('walking.active') and 'bloqués' in p.locator('#walk-notice').text_content()
    ev('pallets[1].active=false')
    press('x')
    ev('run(135)')
    assert ev('walking.state.z>0')
    press('x')
    ev('run(135)')
    assert not ev('walking.active')
    assert ev("""()=>{
      const {free,move,cameraDistance,canBoard}=passages
      const slide=move(0,-2,2,-20),fork=move(2,-2,0,5)
      return !free(0,0) && !free(0,-1.54) && !canBoard(0,-2.5) &&
        fork.z<-.6 && free(fork.x,fork.z) && !free(2,.31) &&
        Math.abs(slide.x-2)<.00001 && free(slide.x,slide.z) && !free(slide.x,slide.z-.01) &&
        free(aisleX,north+.8) && free(-dockX,0) && !free(sideWall,0) &&
        cameraDistance(0,1.2,0,-1,3)<.5
    }""")
    ev('launch(true)')
    assert ev('validCareer(captureCareer()) && !suspended.pedestrian')
    truck = 'JSON.stringify([x,z,heading,velocity,omega,fork.base,fork.carry,lift,sideShift,mastTilt])'
    parked = ev(truck)
    press('x')
    ev('run(135);walking.prepare(1.7)')
    assert ev("""()=>{
      const body=scene.getObjectByName('Cariste 07')
      const seen=name=>body.getObjectByName(name).layers.test(walking.camera.layers)
      return body.visible && walking.state.first && walking.camera.fov===68 &&
        ['veste','ceinture','cuisse1','cuisse-1','chaussure'].every(seen) && !seen('casque') && !seen('manche')
    }""")
    assert ev("""()=>{
      const pair=operatorHands.view
      if(!pair?.root.visible || pair.tool.visible || floorWork.pose(false)) return false
      if(!pair.hands.every(h=>h.visible && h.children[0].material.normalMap)) return false
      if(!floorWork.equip(false,'scanner')) return false
      walking.prepare(1.7)
      return pair.root.visible && pair.tool.visible && !pair.hands[0].visible && pair.hands[1].visible
    }""")
    press('v')
    ev('walking.prepare(1.7)')
    assert ev("""()=>{
      const body=scene.getObjectByName('Cariste 07')
      return body.visible && !walking.state.first &&
        ['casque','manche'].every(name=>body.getObjectByName(name).layers.test(walking.camera.layers))
    }""")
    assert ev("!scene.getObjectByName('Outils en main').visible && walking.state.tool==='scanner'")
    press('x')
    ev('run(135)')
    p.keyboard.down('z')
    press('x')
    assert ev('walking.active && !keys.size')
    p.keyboard.up('z')
    ev('run(135)')
    for k in ['ArrowUp', 'Space', 'ArrowDown', 'j', 'i', 'u']:
        press(k)
    ev("viewport.dispatchEvent(new MouseEvent('mousedown',{button:0}))")
    p.keyboard.down('w')
    ev('run(115)')
    assert ev('walking.speed>1.5 && walking.speed<1.7')
    p.keyboard.down('Shift')
    ev('run(25)')
    assert ev('walking.speed>3')
    press('Tab')
    assert ev('tablet.open && !keys.size && walking.active && !driving()')
    p.keyboard.up('Shift')
    p.keyboard.up('w')
    press('Tab')
    press('x')
    assert ev('walking.active && !tablet.open && info.hidden')
    assert ev('walking.state.first')
    ev("""()=>{
      viewport.dispatchEvent(new MouseEvent('mousemove',{movementX:125,movementY:55}))
      walking.prepare(1.7)
    }""")
    assert ev("walking.state.first && scene.getObjectByName('Cariste 07').visible && walking.state.pitch<0")
    press('c')
    assert ev('walking.state.pitch===0')
    p.keyboard.down('ArrowLeft')
    yaw = ev('walking.state.yaw')
    ev('run(11)')
    p.keyboard.up('ArrowLeft')
    assert ev('walking.state.yaw') != yaw
    p.keyboard.down('q')
    ev('run(20)')
    press('Escape')
    p.keyboard.up('q')
    assert ev('menu.open && !keys.size && !driving()')
    pose = ev('walking.save()')
    assert ev(truck) == parked and ev('suspended.pedestrian') == pose
    assert ev("""()=>{
      const s=captureCareer()
      return validCareer(s) && !validCareer({...s,velocity:2}) &&
        !validCareer({...s,pedestrian:{...s.pedestrian,x:null}})
    }""")
    p.reload()
    ev('launch(true,suspended)')
    assert ev('walking.save()') == pose and ev(truck) == parked
    ev("""()=>{
      const s=captureCareer()
      Object.assign(s.pedestrian,{x,z})
      launch(true,s)
    }""")
    assert ev('walking.active && passages.canBoard(walking.state.x,walking.state.z)')
    press('x')
    ev('for(let i=0;i<135;i++) simulate(physicsStep)')
    assert ev('!walking.active && !suspended.pedestrian && wide===driverView')
    p.keyboard.down('z')
    ev('for(let i=0;i<30;i++) simulate(physicsStep)')
    p.keyboard.up('z')
    assert ev('velocity>0')
    ev('launch(false);x=z=heading=0')
    press('x')
    ev('for(let i=0;i<135;i++) simulate(physicsStep)')
    ev('walking.state.yaw=0')
    p.keyboard.down('z')
    p.keyboard.down('q')
    ev('for(let i=0;i<90;i++) simulate(physicsStep)')
    assert ev('Math.abs(walking.speed-1.62)<.001 && walking.state.z < -1.8 && walking.state.x>.6')
    p.keyboard.up('q')
    p.keyboard.up('z')
    ev('for(let i=0;i<90;i++) simulate(physicsStep)')
    assert ev('!walking.busy && !walking.speed && !keys.size')
    ev('walking.prepare(1.7);reset()')
    assert ev("!walking.active && !scene.getObjectByName('Cariste 07')?.visible")
    # Two continuous laps around L001 in the complete workshop course.
    # Respect the tiller on the west side and the south wall on the return.
    assert ev("""()=>{
      launch(false,null,driverView,null,{field:0})
      const {x,z}=pallets[0]
      let p=walking.state
      for(let lap=0;lap<2;lap++) {
        for(const [u,v] of [[-1.92,-1.15],[-1.92,1.15],[1.14,1.15],[1.14,-1.15],[0,-1.15]]) {
          p=passages.move(p.x,p.z,x+u-p.x,z+v-p.z)
          if(!passages.free(p.x,p.z) || Math.hypot(p.x-x-u,p.z-z-v)>.001) return false
        }
      }
      return true
    }""")
    # The host must pass along the camera requested by a dismounting
    # guest. A late host snapshot must not override a local V press.
    assert ev("""()=>{
      for(const view of [driverView,0,1]) {
        lanRole=null
        lanOther=lanPeer=null
        launch(false)
        lanRole='host'
        x=z=heading=0
        lanOther=lanPeer={...readLanTruck(),x:7,heading:Math.PI}
        walking.receive({request:'exit',view})
        if(!walking.remote || walking.remote.first!==(view===driverView)) return false
        for(let i=0;i<135;i++) walking.step(physicsStep)
        const pose=walking.snapshot(true)
        if(walking.same(pose,{pedestrian:{...pose.pedestrian,first:!pose.pedestrian.first}})) return false
        walking.receive({request:'board',view})
        for(let i=0;i<180;i++) walking.step(physicsStep)
        if(walking.remote) return false
        lanRole='guest'
        walking.sync(pose,{})
        if(walking.state.first!==(view===driverView)) return false
        walking.keyDown({key:'v',preventDefault(){}})
        walking.sync(pose,{})
        if(walking.state.first===(view===driverView)) return false
        walking.sync({},{})
        if(walking.active || wide!==view) return false
      }
      lanRole=null
      lanOther=lanPeer=null
      return true
    }""")
    ev("""()=>{
      launch(false)
      lanRole='host'
      x=z=heading=0
      lanOther=lanPeer={...readLanTruck(),x:7,heading:Math.PI}
      walking.restore({x:2.68,z:.305,yaw:0,face:0,pitch:0,first:false,view:driverView},true)
    }""")
    # A creeping tine at tangency must still stop, without a knockdown.
    assert ev('walking.remote && !walking.active && !move(.0001,0,0,physicsStep) && !x && !walking.remote.fall')
    assert ev('move(-.05,0,0,physicsStep) && Math.abs(x+.05)<.00001')
    ev('x=0; walking.restore({...walking.remote,x:3.24})')
    assert ev('walking.active && !passages.free(2.68,.305) && passages.move(3.24,.305,-.1,0).x===3.24')
    assert ev("""()=>{
      const door=passages.exit(true)
      const a={...walking.state,yaw:Math.PI-.02}
      const mid=walking.blend(a,{...a,yaw:-Math.PI+.02,steps:2,seat:1},.5)
      return passages.canBoard(door.x,door.z,true) && !passages.canBoard(door.x,door.z) &&
        Math.abs(Math.abs(mid.yaw)-Math.PI)<.00001 && mid.steps===1 && mid.seat===.5
    }""")
    ev('walking.receive({...walking.remote,foot:true,mask:1})')
    assert ev('walking.remoteMoving')
    ev('expireLanKeys(lastInput+501)')
    assert ev('!walking.remoteMoving')
    # Identical sliding pallets, first a close pass, then a direct hit.
    ev("""()=>{
      lanRole=lanOther=lanPeer=null
      launch(false);run(635)
      x=-6;z=3;heading=0
      walking.restore({x:0,z:0,yaw:0,face:0,pitch:0,first:false,view:driverView})
      window.slideAt=z=>Object.assign(pallets[0],{x:-1.52,z,a:0,vx:3.6,vz:0})
      slideAt(1.1);run(120)
    }""")
    assert ev('pallets[0].x>-.3 && !walking.state.fall')
    ev('slideAt(0);run(10)')
    assert ev('!walking.state.fall')
    ev('run(25)')
    assert ev('walking.state.fall?.t>0 && walking.busy')
    ev('run(470)')
    assert ev('walking.state.fall?.t>3.9')
    ev('run(60)')
    assert ev('!walking.state.fall && passages.free(walking.state.x,walking.state.z)')
    # Push a pallet by one foot. The pedestrian is still clear of both tines
    # when the moving pallet reaches them.
    ev("""()=>{
      launch(false);run(635)
      lanRole='host'
      x=-5;z=heading=0
      lanPeer=lanOther={...readLanTruck(),x:7,heading:Math.PI}
      paintLanTruck(lanPeer)
      walking.restore({x:.5,z:.305,yaw:0,face:0,pitch:0,first:true,view:driverView},true)
      Object.assign(pallets[0],{x:-.8,z:.305,a:0})
      keys.add('z')
      for(let i=0;i<240 && !walking.remote.fall;i++) simulate(physicsStep)
      keys.clear()
      update()
    }""")
    assert ev('walking.remote.fall && pallets[0].x>-.55 && x+2.4<-.5')
    assert not errors, errors
    browser.close()
    print('Marche solo, caméras, pause, tablette, reprise, collisions en duo, cabines, palettes glissantes et poussées vérifiées.')
