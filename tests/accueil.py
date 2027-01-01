"""Fresh starts in the staff hall. Reach the personal bay using real walking and boarding."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      window.tick=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.to=(px,pz)=>{
        const p=walking.state
        keys.add('walk:z')
        keys.add('walk:shift')
        for(let i=0;i<1000;i++) {
          const dx=px-p.x,dz=pz-p.z
          if(Math.hypot(dx,dz)<.022) break
          if(i===999) throw Error('Passage bloqué '+[p.x,p.z,px,pz])
          p.yaw=Math.atan2(dz,dx)
          simulate(physicsStep)
        }
        keys.clear()
        tick(35)
      }
    """)
    page.set_default_timeout(60000)
    page.goto(url)
    assert not errors, errors
    ev, press = page.evaluate, page.keyboard.press
    ev('renderer.render=()=>{}')

    def click(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors

    def arrival(career):
        assert ev("""career=>{
          const id=career?'elec':'base',bay=depotPlan.slot(id),p=walking.state
          return careerMode===career && front.hidden && p?.first && !p.board && !p.seat &&
            !p.speed && !velocity && !omega && !lift && !cargo && staffHall.near(p) &&
            fittingRoom.available() && yard.current()===id && x===bay.x && z===bay.z &&
            heading===bay.heading && !yard.wire().parked.some(q=>q.id===id) &&
            yard.wire().parked.length===(career?0:6) && passages.free(p.x,p.z)
        }""", career), ev('[walking.state,x,z,heading,yard.current(),yard.wire().parked]')

    def follow_arrow(clock=False):
        ev("""clock=>{
          // Follow the same arrow the new player sees. It must guide us
          // past the door frame and the parked forks to a usable step.
          const p=walking.state,arrow=document.querySelector('#walk-meter svg')
          keys.add('walk:z')
          for(let i=0;i<3500;i++) {
            if(i%5===0) {
              if(clock?depotPlan.nearClock(p):passages.canBoard(p.x,p.z)) break
              walking.hud()
              if(document.querySelector('#walk-meter small').textContent!==(clock?'POINTEUSE':'CHARIOT'))
                throw Error('Mauvaise cible de guidage')
              const angle=p.yaw+parseFloat(arrow.style.transform.slice(7))
              p.yaw=Math.atan2(Math.sin(angle),Math.cos(angle))
            }
            if(i===3499) throw Error('Guidage bloqué '+[p.x,p.z])
            simulate(physicsStep)
          }
          keys.clear()
          tick(35)
        }""", clock)

    def drive():
        follow_arrow()
        assert ev("passages.canBoard(walking.state.x,walking.state.z)")
        press('x')
        # X may become available a full metre before reaching the step.
        ev('tick(230)')
        assert ev('!walking.active && wide===driverView && x===yard.home().x && z===yard.home().z'), ev('[walking.state,wide,yard.current(),x,z]')
        page.keyboard.down('z')
        ev('tick(125)')
        page.keyboard.up('z')
        assert ev('velocity>0 && x<yard.home().x-.3')

    click('#start')
    arrival(False)
    # The solo training garage contains every vehicle, including the
    # tractor and loaded trailer. Sweep a second T18 out of bay 03B at
    # its actual low-speed turning radius, then check the tow route.
    ev("""()=>{
      const guest=depotPlan.slot('elec',true),R=yard.spec('elec').radius
      const clear=(px,pz,a)=>{
        const parts=shapes(rect(px,pz,a),null,0,0,0,'elec').all
        if(parts.some(b=>outside(b) || yard.blocks(b) || overlaps(b,fleetChassis(rect(x,z,heading),'base'))))
          throw Error('Sortie de la place 03B bloquée '+[px,pz,a])
        return parts
      }
      const truck=clear(guest.x,guest.z,guest.heading)
      for(let px=guest.x;px>-1;px-=.02) clear(px,guest.z,guest.heading)
      for(let i=0;i<=100;i++) {
        const a=i*Math.PI/200
        clear(-1-R*Math.sin(a),guest.z-R*(1-Math.cos(a)),guest.heading+a)
      }
      // Merge into the centre aisle before passing the narrower threshold.
      const bend=guest.z-R
      for(let pz=bend;pz>6;pz-=.02) {
        const f=Math.min(1,(bend-pz)/8),w=depotPlan.axis+1+R
        const px=-1-R+w*f*f*(3-2*f)
        clear(px,pz,-Math.PI/2+Math.atan(w*f*(1-f)*.75))
      }
      const tractor=depotPlan.slot('tracteur'),trailer=tractor.trailer
      for(let d=0;d<22;d+=.05) {
        const cab=fleetChassis(rect(tractor.x,tractor.z-d,tractor.heading),'tracteur')
        const load=rect(trailer.x,trailer.z-d,trailer.heading,1.9,.97)
        if(truck.some(t=>overlaps(t,cab) || overlaps(t,load))) throw Error('Trajet du tracteur bloqué')
      }
    }""")
    press('e')
    assert ev('fittingRoom.open')
    press('Escape')
    drive()
    press('Escape')
    click('#restart')
    click('#resume')
    arrival(False)
    press('Escape')
    click('#quit')
    click('#career')
    click('#begin')
    arrival(True)
    assert ev('!!parseCareer(savedText)?.pedestrian')
    ev('to(-24.4,18.75);to(-16,18.75)')
    press('Escape')
    click('#quit')
    click('#continue')
    assert ev('Math.abs(walking.state.x+16)<.03')
    press('Escape')
    click('#restart')
    click('#resume')
    arrival(True)
    follow_arrow(True)
    ev('stepFrame(120)')
    assert ev("""shift.elapsed===0 && !clockInStatus().active && depotPlan.nearClock(walking.state)
        && document.querySelector('#walk-meter').classList.contains('near')
        && !document.getElementById('time-clock-card').hidden""")
    press('e')
    ev('for(let i=0;i<115;i++)stepFrame(16)')
    assert ev("""clockInStatus().active && clockInStatus().mine && shift.elapsed>0
        && document.getElementById('time-clock-card').hidden"""), ev('[clockInStatus(), shift.elapsed, walking.state]')
    drive()
    press('Escape')
    click('#quit')
    click('#continue')
    assert ev('!walking.active && wide===driverView && x<yard.home().x-.3')
    assert not errors, errors
    browser.close()
    print('Accueil, pointage et guidage au garage sud, E25 et T18, accès à pied, conduite et reprise OK')
