"""Drive actual inbound and outbound belts through a walking cariste."""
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
    ev = p.evaluate
    p.locator('#start').dispatch_event('click')
    p.keyboard.press('F2')
    for selector in ['#field-tab', '[data-field="7"]', '#job-start']:
        p.locator(selector).dispatch_event('click')
    ev("""()=>{
      const check=(v,name)=>{if(!v) throw Error(name)}
      const screams=[]
      effects.play=(name,volume,point)=>{
        if(name==='pain') screams.push([volume,point.x,point.z])
      }
      window.run=n=>{for(let i=0;i<n;++i) simulate(physicsStep)}
      check(floorWork.training.n===7 && inlets[0].load && !inlets[1].load,'F2 D01')
      run(370)
      check(walking.state.fall && screams.length===1,'F2 chute réelle')
      run(540)
      check(!walking.state.fall && walking.active && !jack.held(),'F2 reprise')
      launch(false,null,driverView,null,{field:7})
      keys.add('walk:d')
      run(120)
      keys.clear()
      run(440)
      check(!walking.state.fall && screams.length===1,'F2 esquive')
      const cross=(d,u,v,first)=>{
        screams.length=0
        walking.restore({x:u,z:v,face:0,yaw:0,pitch:0,first,tool:'scanner',view:driverView})
        const p=walking.state
        check(p && p.x===u && p.z===v,d.id+' zone réservée')
        const frames=900
        let tick=0
        while(!p.fall && tick++<frames) run(1)
        check(p.fall && screams.length===1,d.id+' impact manqué')
        check(screams[0][0]>.7 && screams[0][1]===u && screams[0][2]===v,d.id+' son mal placé')
        const snap=walking.snapshot(false)
        const valid=p=>walking.validPose({...readLanTruck(),pedestrian:p})
        check(valid(snap.pedestrian) && !valid({...snap.pedestrian,fall:{...p.fall,t:99}}),d.id+' LAN')
        run(90)
        walking.prepare(16/9)
        check(p.fall && walking.camera.fov===65 && scene.getObjectByName('Cariste 07').visible &&
          !walking.same(snap,walking.snapshot(false)),d.id+' chute non visible')
        const a=p.x,b=p.z
        walking.toggle()
        floorWork.input('right')
        floorWork.equip(false,'jack')
        check(!floorWork.motion(false) && !p.board && p.tool==='scanner',d.id+' commandes en chute')
        run(310)
        check(p.fall?.t>3 && p.fall.t<4,d.id+' durée')
        run(120)
        walking.prepare(16/9)
        check(!p.fall && p.first===first && passages.free(p.x,p.z) &&
          Math.hypot(u-a,v-b)>.1,d.id+' relevage ou projection '+[a,b,p.x,p.z])
        run(110)
        check(screams.length===1 && !p.fall,d.id+' double cri')
      }
      for(const d of inlets) {
        launch(false)
        cross(d,d.x,d.z,true)
        check(!d.moving && pallets.some(p=>p.active && p.x===d.x && p.z===d.z),d.id+' réception')
      }
      for(const d of baseExits) {
        launch(false)
        run(605)
        const q=pallets[0]
        Object.assign(q,{x:d.x,z:d.z,a:0})
        startShipment(d,q)
        cross(d,d.x,d.frame.z+.64,false)
        check(q.shipped && delivered===1,d.id+' expédition perdue')
      }
      for(const d of semi.docks) {
        launch(false,null,driverView,null,{id:7,dock:d.id,drive:semi.bit(d)})
        const j=handling.current()
        x=d.x-d.side*9
        j.ramp=2
        cross(d,d.x-d.side*1.52,d.z,true)
        check(semi.onPad(handling.unit(0),d),d.id+' déchargement interrompu')
      }
    }""")
    assert not errors, errors
    browser.close()
    print('D01, D02, E01 à E04 · Contact, cri unique, projection, relevage, livraison et caméra OK')
