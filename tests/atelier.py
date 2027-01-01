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
      // Walk with the real speed limit and collision solver. Change only
      // the heading to steer around the tiller and past the south wall.
      window.walkTo=(u,v)=>{
        const q=pallets[0],p=walking.state
        keys.add('walk:z')
        for(let i=0;i<380;i++) {
          const dx=q.x+u-p.x,dz=q.z+v-p.z
          if(Math.hypot(dx,dz)<.016) break
          if(i===379) throw Error('Blocked at '+[p.x,p.z,u,v])
          p.yaw=Math.atan2(dz,dx)
          simulate(physicsStep)
        }
        keys.clear()
        run(20)
      }
      window.lap=reverse=>{
        const corners=[[-1.92,-1.15],[-1.92,1.15],[1.14,1.15],[1.14,-1.15]]
        if(reverse) corners.reverse()
        for(const [u,v] of corners) walkTo(u,v)
        walkTo(reverse?.03:-.03,-1.15)
      }
    }""")
    p.locator('#start').dispatch_event('click')
    press('F2')
    p.locator('#field-tab').dispatch_event('click')
    assert p.locator('[data-field]').count() == 9
    p.locator('#job-start').dispatch_event('click')
    assert ev('walking.active && floorWork.training.n===0 && activeEvent("outage")')
    # A gesture aborted by moving away must never secure the load.
    def wheel(delta, expected):
        ev('d=>window.dispatchEvent(new WheelEvent("wheel",{deltaY:d,cancelable:true}))',delta)
        assert ev('walking.state.tool') == expected
        assert ev("document.querySelector('#field-tools [aria-pressed=true]').dataset.tool") == expected

    def use(button=2):
        ev("button=>viewport.dispatchEvent(new MouseEvent('mousedown',{button,bubbles:true,cancelable:true}))",button)

    def check_webbing():
        # The workshop starts in third person. Check both cameras on
        # the same gesture before resuming the interrupted movement.
        ev('walking.prepare(16/9)')
        assert ev("""()=>{
          const actor=scene.getObjectByName('Cariste 07')
          return actor.visible && actor.getObjectByName('Main gauche').geometry.name==='Gant pinch-1'
        }""")
        press('v')
        assert ev("""()=>{
          walking.prepare(16/9)
          const {root,feed,hands}=operatorHands.view
          if(!root.visible || !feed?.mesh.visible) return false
          const p=feed.mesh.geometry.attributes.position
          const edge=new THREE.Vector3().fromBufferAttribute(p,0)
            .lerp(new THREE.Vector3().fromBufferAttribute(p,1),.5)
          const fingers=hands[0].getObjectByName('Main gauche')
          const grip=root.worldToLocal(fingers.localToWorld(new THREE.Vector3(.049,.036,.003)))
          return edge.distanceTo(grip)<.0001
        }""")
        press('v')

    wheel(-100,'hands')
    press('e')
    use(0)
    assert ev('!floorWork.motion(false)') and p.locator('#field-key').text_content() == 'Clic droit'
    use()
    assert ev('floorWork.motion(false).id.startsWith("strap-")')
    ev('run(58)')
    check_webbing()
    p.keyboard.down('s')
    ev('run(48)')
    p.keyboard.up('s')
    ev('run(48)')
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    ev('launch(false,null,driverView,null,{field:0})')

    def complete(n,key=None):
        for _ in range(n):
            before = ev('floorWork.training.done.length')
            press(key) if key else use()
            ev('run(380)')
            assert ev('floorWork.training.done.length') == before+1, ev('floorWork.training')

    complete(1)
    assert 'L001' in p.locator('#field-report').text_content()
    press('i')
    assert p.locator('#field-report').is_hidden()
    complete(1)
    wheel(-100,'hands')
    complete(1)
    assert ev("!document.querySelector('[data-tool=hands]').classList.contains('usable')")
    wheel(-100,'jack')
    wheel(-100,'film')
    use()
    ev('walking.look(12.57,0);run(450)')
    assert ev("floorWork.motion(false).progress===0 && controlDesk.save()[0][2]===1")
    ev('lap(true)')
    assert ev("Math.abs(floorWork.motion(false).progress-.5)<.01")
    check_webbing()
    ev('lap(false)')
    assert ev("floorWork.motion(false).progress<.01")
    ev('lap(false);lap(false)')
    assert ev('!floorWork.motion(false) && floorWork.training.done.length===4')
    assert ev('controlDesk.save()[0][2]===3')
    wheel(100,'jack')
    ev('stand(-5,6.1,0)')
    use()
    press('Space')
    assert ev('!floorWork.motion(false) && !jack.save()')
    complete(1,'e')
    complete(1,'Space')
    assert ev('jack.carries(pallets[0])')
    p.keyboard.down('z')
    ev('run(300)')
    p.keyboard.up('z')
    ev('run(100)')
    complete(1,'Space')
    complete(1,'e')
    wheel(100,'hands')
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
    ev('launch(false,null,driverView,null,{field:2})')
    wheel(-100,'jack')
    wheel(-100,'film')
    use()
    press('e')
    assert ev('!!floorWork.motion(false)')
    ev('walkTo(1,-1.15)')
    use()
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    use()
    assert ev('!!floorWork.motion(false)')
    wheel(100,'jack')
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    ev('launch(false,null,driverView,null,{field:2})')
    wheel(-100,'jack')
    wheel(-100,'film')
    # Displacing a load or walking away breaks the film. Spinning time,
    # changing tools or switching to the same slot cannot grant the bonus.
    use()
    ev('pallets[0].x+=.02;run(3)')
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    use()
    ev("keys.add('walk:s');run(150);keys.clear()")
    assert ev('!floorWork.motion(false) && !controlDesk.save()')
    ev('launch(false,null,driverView,null,{field:2})')
    wheel(-100,'jack')
    wheel(-100,'film')
    use()
    ev('lap(true);lap(true)')
    assert ev('!floorWork.motion(false) && controlDesk.save()[0][2]===2')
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
        floorWork.equip(false,kind==='strap'?'hands':'scanner')
        const item=controlDesk.actions(walking.state).find(a=>a.id.startsWith(kind+'-'))
        if(!item || item.disabled) throw Error(kind)
        floorWork.start(false,item.id)
        run(360)
      }
      window.first=statement(1)
      operation('scan')
      operation('inspect')
      const s=captureCareer()
      if(s.shift.rounds || !validCareer(s) || s.pedestrian.tool!=='scanner') return false
      launch(true,parseCareer(JSON.stringify(s)))
      if(walking.state.tool!=='scanner' || validCareer({...s,pedestrian:{...s.pedestrian,tool:'unknown'}})) return false
      operation('strap')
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
        stand(depotPlan.left-1.10,depotPlan.staffZ,0)
        pressClock()
        badgeSwipe.step(1.81)
        if(!mayWork()) throw Error('Pointage refusé au jour '+shift.day)
      }
      const act=id=>{floorWork.start(false,id);run(380)}
      tomorrow()
      if(shift.day!==2) return false
      const second=statement(2)
      const behind=yard.runningGear().rear-.9
      stand(x+behind*Math.cos(heading),z+behind*Math.sin(heading),heading)
      act('service-check')
      act('service-maintain')
      if(statement(2).cash!==second.cash+25 || statement(2).xp!==second.xp+4) return false
      tomorrow()
      if(shift.day!==3 || shift.rounds.length!==2) return false
      const third=statement(3),q=pallets.find(p=>p.active && !p.inbound)
      if(!q) return false
      Object.assign(q,{x:-3.08,z:6.1,a:0})
      stand(-5,6.1,0)
      floorWork.equip(false,'jack')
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
    # Keep the actual delivery list, report and LEDs on screen together.
    ev("""()=>{
      launch(true)
      buySupplies(supplyNeeds(dispatchList(shift.day)).rows.map(r=>r.missing))
      advanceClock(nextEvent()-shift.elapsed)
      run(660)
      Object.assign(pallets[0],{x:2,z:3,a:0})
      walking.restore({x:3.3,z:3,yaw:Math.PI,face:Math.PI,pitch:-.24,first:false,view:driverView})
      update()
    }""")
    wheel(100,'scanner')
    press('r')
    use()
    ev('run(180)')
    for w,h in [(640,360),(1024,576),(1280,720),(1920,1080)]:
        p.set_viewport_size({'width':w,'height':h})
        assert ev("""()=>{
          const ids=['field-action','field-tools','field-report','delivery-hud']
          const boxes=ids.map(id=>document.getElementById(id).getBoundingClientRect())
          return boxes.every((a,i)=>a.width && a.height && a.left>=0 && a.right<=innerWidth &&
            a.top>=0 && a.bottom<=innerHeight && boxes.slice(i+1).every(b=>
              a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top))
        }"""), (w,h)
    press('Escape')
    ev('window.dispatchEvent(new WheelEvent("wheel",{deltaY:100}))')
    assert ev("menu.open && walking.state.tool==='scanner'")
    assert not errors, errors
    browser.close()
    print('F2 · 17 gestes, annulation, relevés, prime commune unique et reprise à mi-contrôle OK')
