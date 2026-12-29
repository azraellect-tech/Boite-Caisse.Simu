"""Run the complete practice circuit, then a paid inspection and a resume."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press
    ev("""()=>{
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.stand=(x,z,a)=>{Object.assign(walking.state,{x,z,yaw:a,face:a});update()}
    }""")
    press('F2')
    p.locator('#field-tab').dispatch_event('click')
    assert p.locator('[data-field]').count() == 7
    p.locator('#job-start').dispatch_event('click')
    assert ev('walking.active && floorWork.training.n===0 && activeEvent("outage")')
    # A gesture aborted by moving away must never secure the load.
    press('r')
    press('r')
    press('e')
    assert ev('floorWork.motion(false).id.startsWith("strap-")')
    p.keyboard.down('s')
    ev('run(48)')
    p.keyboard.up('s')
    ev('run(48)')
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    ev('launch(false,null,driverView,null,{field:0})')

    def complete(n):
        for _ in range(n):
            before = ev('floorWork.training.done.length')
            press('e')
            ev('run(380)')
            assert ev('floorWork.training.done.length') == before+1, ev('floorWork.training')

    complete(1)
    assert 'L001' in p.locator('#field-report').text_content()
    press('i')
    assert p.locator('#field-report').is_hidden()
    complete(3)
    assert ev('controlDesk.save()[0][2]===3')
    ev('stand(-5,6.1,0)')
    complete(2)
    assert ev('jack.carries(pallets[0])')
    p.keyboard.down('z')
    ev('run(300)')
    p.keyboard.up('z')
    ev('run(100)')
    complete(2)
    assert ev('!jack.held(false) && pallets[0].x>-1.58')
    ev('stand(2.2,3,Math.PI)')
    complete(3)
    assert ev('!activeEvent("pumpFault") && activeEvent("outage")')
    ev('stand(4,6.4,Math.PI/2)')
    complete(4)
    ev('stand(-sideWall+1.4,-10.26,Math.PI)')
    complete(2)
    assert ev('floorWork.training.done.length===17 && !activeEvent("outage")')
    assert 'réussi' in p.locator('#field-count').text_content()
    assert ev("""()=>{
      launch(true)
      if(!buySupplies(supplyNeeds(dispatchList(shift.day)).rows.map(r=>r.missing))) return false
      advanceClock(nextEvent()-shift.elapsed)
      run(660)
      const q=pallets[0]
      if(!q.active) return false
      Object.assign(q,{x:2,z:3,a:0})
      walking.restore({x:3.3,z:3,yaw:Math.PI,face:Math.PI,pitch:0,first:false,view:driverView})
      window.operation=kind=>{
        const item=controlDesk.actions(walking.state).find(a=>a.id.startsWith(kind+'-'))
        if(!item || item.disabled) throw Error(kind)
        floorWork.start(false,item.id)
        run(360)
      }
      window.first=statement(1)
      operation('scan')
      operation('inspect')
      const s=captureCareer()
      if(s.shift.rounds || !validCareer(s)) return false
      launch(true,parseCareer(JSON.stringify(s)))
      operation('strap')
      operation('wrap')
      const account=statement(1)
      const stored=captureCareer()
      if(!validCareer(stored) || account.cash!==first.cash+35 || account.xp!==first.xp+5) return false
      launch(true,stored)
      if(statement(1).cash!==account.cash || shift.rounds.length!==1) return false
      stored.shift.rounds.push(stored.shift.rounds[0])
      return !validCareer(stored)
    }""")
    # Keep real purchase orders and the day-to-day accounting. No bonus
    # should follow a lift in place, or be paid again after a restart.
    assert ev("""()=>{
      const tomorrow=()=>{
        advanceClock(closing-shift.elapsed)
        document.querySelector('#next-day').click()
      }
      const act=id=>{floorWork.start(false,id);run(380)}
      tomorrow()
      if(shift.day!==2) return false
      const second=statement(2)
      stand(x-2.2*Math.cos(heading),z-2.2*Math.sin(heading),heading)
      act('service-check')
      act('service-maintain')
      if(statement(2).cash!==second.cash+25 || statement(2).xp!==second.xp+4) return false
      tomorrow()
      if(shift.day!==3 || shift.rounds.length!==2) return false
      const third=statement(3),q=pallets.find(p=>p.active && !p.inbound)
      if(!q) return false
      Object.assign(q,{x:-3.08,z:6.1,a:0})
      stand(-5,6.1,0)
      act('jack-grab')
      act('jack-lift')
      act('jack-drop')
      if(statement(3).cash!==third.cash) return false
      act('jack-lift')
      keys.add('walk:z')
      run(340)
      keys.clear()
      run(100)
      act('jack-drop')
      const s=captureCareer()
      if(!validCareer(s) || s.shift.rounds.length!==3) return false
      launch(true,s)
      return statement(3).cash===third.cash+45 && statement(3).xp===third.xp+6 &&
        statement(3).entries.filter(e=>e.label.startsWith('À pied')).length===1
    }""")
    assert not errors, errors
    browser.close()
    print('F2 · 17 gestes, annulation, relevés, prime commune unique et reprise à mi-contrôle OK')
