"""Solo pedestrian controls, access, walkable area, and career persistence."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0; Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press
    ev("""() => {
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      launch(false)
      run(635)
    }""")
    for mode in [3, 0, 1]:
        ev('wide='+str(mode)+';viewLabel()')
        press('x')
        assert ev('walking.active && driving() && passages.canBoard(walking.state.x,walking.state.z)')
        press('x')
        assert ev('!walking.active') and ev('wide') == mode
    for condition, reason in [('velocity=.2', 'Immobilisez'), ('omega=-.1', 'Immobilisez'),
                              ('cargo=pallets[0]', 'charge'), ('fork.carry=true', 'Déposer'),
                              ('liftSpeed=.1', 'Déposer'), ('fork.base=tiers[1]', 'Déposer'),
                              ('x=sideWall+1', 'semi')]:
        ev('launch(false);'+condition+';void 0')
        press('x')
        assert not ev('walking.active') and reason in p.locator('#walk-notice').text_content(), condition
    ev("""()=>{
      launch(false)
      x=z=heading=0
      for(const [i,p] of pallets.slice(0,2).entries())
        Object.assign(p,{x:0,z:i?1.54:-1.54,a:0,active:true,inbound:false,tier:0})
    }""")
    press('x')
    assert not ev('walking.active') and 'bloqués' in p.locator('#walk-notice').text_content()
    ev('pallets[1].active=false')
    press('x')
    assert ev('walking.state.z>0')
    press('x')
    assert not ev('walking.active')
    assert ev("""()=>{
      const {free,move,cameraDistance,canBoard}=passages
      const slide=move(0,-2,2,-20),fork=move(2,-2,0,5)
      return !free(0,0) && !free(0,-1.54) && !canBoard(0,-2.5) &&
        fork.z<-.6 && free(fork.x,fork.z) && !free(2,.31) &&
        Math.abs(slide.x-2)<.00001 && free(slide.x,slide.z) && !free(slide.x,slide.z-.01) &&
        !free(aisleX,north+.8) && !free(-dockX,0) && !free(sideWall,0) &&
        cameraDistance(0,1.2,0,-1,3)<.5
    }""")
    ev('launch(false);lanRole="host";viewLabel()')
    press('x')
    assert ev("!walking.active && document.querySelector('#walk-hint').hidden")
    ev('lanRole=null;launch(true)')
    assert ev('validCareer(captureCareer()) && !suspended.pedestrian')
    truck = 'JSON.stringify([x,z,heading,velocity,omega,fork.base,fork.carry,lift,sideShift,mastTilt])'
    parked = ev(truck)
    press('x')
    ev('run(2);walking.prepare(1.7)')
    assert ev("scene.getObjectByName('Cariste 07').visible && !walking.state.first")
    press('x')
    p.keyboard.down('z')
    press('x')
    assert ev('walking.active && !keys.size')
    p.keyboard.up('z')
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
    press('v')
    ev("""()=>{
      viewport.dispatchEvent(new MouseEvent('mousemove',{movementX:125,movementY:55}))
      walking.prepare(1.7)
    }""")
    assert ev("walking.state.first && !scene.getObjectByName('Cariste 07').visible && walking.state.pitch<0")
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
    pose = ev('walking.state')
    assert ev(truck) == parked and ev('suspended.pedestrian') == pose
    assert ev("""()=>{
      const s=captureCareer()
      return validCareer(s) && !validCareer({...s,velocity:2}) &&
        !validCareer({...s,pedestrian:{...s.pedestrian,x:null}})
    }""")
    p.reload()
    ev('launch(true,suspended)')
    assert ev('walking.state') == pose and ev(truck) == parked
    ev("""()=>{
      const s=captureCareer()
      Object.assign(s.pedestrian,{x,z})
      launch(true,s)
    }""")
    assert ev('walking.active && passages.canBoard(walking.state.x,walking.state.z)')
    press('x')
    assert ev('!walking.active && !suspended.pedestrian && wide===driverView')
    p.keyboard.down('z')
    ev('for(let i=0;i<30;i++) simulate(physicsStep)')
    p.keyboard.up('z')
    assert ev('velocity>0')
    ev('launch(false);x=z=heading=0')
    press('x')
    ev('walking.state.yaw=0')
    p.keyboard.down('z')
    p.keyboard.down('q')
    ev('for(let i=0;i<90;i++) simulate(physicsStep)')
    assert ev('Math.abs(walking.speed-1.62)<.001 && walking.state.z < -1.8 && walking.state.x>.6')
    p.keyboard.up('q')
    p.keyboard.up('z')
    ev('for(let i=0;i<90;i++) simulate(physicsStep)')
    assert ev('!walking.busy && !walking.speed && !keys.size')
    ev('reset()')
    assert ev("!walking.active && !scene.getObjectByName('Cariste 07').visible")
    assert not errors, errors
    browser.close()
    print('Marche solo, caméras, accès des deux côtés, collisions, pause, tablette et reprise vérifiés.')
