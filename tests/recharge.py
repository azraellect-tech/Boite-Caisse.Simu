"""Fiche physique, consommation, rupture et réparation automatique de la borne."""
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
    assert not errors, errors
    ev, press = p.evaluate, p.keyboard.press
    ev("""()=>{
      Object.assign(window,{sparks:0,arcs:0})
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update();updateClock()}
      window.walkTo=(u,v)=>{
        const p=walking.state
        keys.add('walk:z')
        for(let i=0;i<420;i++) {
          const dx=u-p.x,dz=v-p.z
          if(Math.hypot(dx,dz)<.016) break
          if(i===419) throw Error('Passage bloqué '+[p.x,p.z,u,v])
          p.yaw=Math.atan2(dz,dx)
          simulate(physicsStep)
        }
        keys.clear()
        run(20)
      }
      window.hook=()=>walkTo(sideWall-1.42,chargeZ-.57)
      window.port=()=>walkTo(x+1.33,z+recharge.port().x)
      window.park=()=>{
        launch(true)
        Object.assign(window,{sparks:0,arcs:0})
        x=chargeX-.45;z=chargeZ-.5;heading=Math.PI/2;shift.energy=32
        update()
      }
      window.restorePlugTest=()=>{
        const copy=parseCareer(JSON.stringify(captureCareer()))
        if(!copy) throw Error('Sauvegarde invalide '+JSON.stringify(recharge.save()))
        launch(true,copy)
      }
      const show=chargeVisual.burst,play=effects.play
      chargeVisual.burst=guest=>{sparks++;show(guest)}
      effects.play=(kind,...args)=>{if(kind==='arc') arcs++;return play(kind,...args)}
    }""")

    def use(phase):
        ev("""()=>{
          viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true}))
          run(82)
        }""")
        assert ev('recharge.phase()') == phase, ev('[recharge.wire(),walking.save(),document.querySelector("#field-title").textContent]')
        assert not errors, errors

    def board():
        ev('walkTo(x+1.33,z)')
        press('x')
        ev('run(235)')
        assert ev('!walking.active')

    p.locator('#start').dispatch_event('click')
    press('F2')
    for selector in ('#field-tab', '[data-field="8"]', '#job-start'):
        p.locator(selector).dispatch_event('click')
    assert ev('floorWork.training.n===8 && trialBattery && walking.active && charger.visible')
    assert ev('run(120); shift.energy===32 && !charging()')
    use('held')
    press('x')
    assert ev('!walking.state.board && !floorWork.equip(false,"scanner")')
    assert ev("""()=>{
      const wrong={...walking.state,x:x-1.2,z:z-.85}
      return !recharge.actions(wrong).some(a=>a.id==='plug-connect') &&
        !recharge.perform('plug-connect',wrong) && recharge.held(false)
    }""")
    ev('port()')
    use('connected')
    assert ev('charging() && recharge.status().seconds===20 && recharge.status().percent===32')
    ev('run(600)')
    assert ev('recharge.status().seconds===15 && recharge.status().percent===49')
    ev('run(1800)')
    assert ev('shift.energy===100 && recharge.status().seconds===0 && recharge.status().percent===100')
    use('held')
    ev('hook()')
    use('free')
    assert ev('floorWork.training.done.length===4')
    board()
    assert ev('keys.add("z");run(50);keys.clear(); !sparks && !arcs && recharge.phase()==="free"')
    print('F2 · 08, quatre gestes au clic droit, parcours à pied, fin de charge et départ débranché OK')

    ev('park()')
    assert ev('validCareer(captureCareer()) && !charging()')
    press('x')
    ev('run(140);hook()')
    use('held')
    assert ev('restorePlugTest(); walking.active && recharge.held(false)')
    ev('port()')
    use('connected')
    assert ev('restorePlugTest(); walking.active && charging()')
    assert ev("""()=>{
      const s=captureCareer()
      s.recharge.x+=.7
      if(validCareer(s)) return false
      delete s.recharge
      return validCareer(s)
    }""")
    board()
    assert ev('run(60); charging() && !sparks && !arcs')
    ev('keys.add("z");run(70);keys.clear();run(150)')
    assert ev('sparks===1 && arcs===1 && recharge.phase()==="broken" && !charging()')
    assert ev('recharge.status().state==="broken" && dialEnergy().status==="FICHE COINCÉE"')
    ev('restorePlugTest()')
    assert ev('sparks===1 && arcs===1 && recharge.phase()==="broken"')
    assert ev("""()=>{
      const reserve=shift.energy
      updateBattery(30,lift)
      return reserve===shift.energy && !recharge.perform('plug-take',{x:sideWall-1.42,z:chargeZ-.57})
    }""")
    ev('advanceClock(closing-shift.elapsed)')
    assert ev('screenId==="complete" && recharge.phase()==="broken"')
    p.locator('#next-day').dispatch_event('click')
    assert ev('shift.day===2 && shift.energy===batteryCapacity() && recharge.phase()==="free"')
    print('Carrière · reprise en main, branché et après arrachement, une seule explosion et réparation le lendemain OK')

    assert ev("""()=>{
      park()
      // A career without a park record resumes at the wheel of the E25.
      // Its optional 150-unit battery does not apply to the starter T18.
      if(yard.current()!=='elec' || batteryCapacity()!==100) return false
      yard.restore(undefined)
      purchases.set('battery',equipment.find(i=>i.id==='battery'))
      shift.energy=48
      recharge.restore({state:'connected',guest:false,x,z,heading})
      if(recharge.status().seconds!==30 || recharge.status().percent!==32) return false
      updateBattery(30,lift)
      if(shift.energy!==150 || recharge.status().seconds!==0) return false
      heading+=.04
      recharge.step()
      if(recharge.phase()!=='connected') return false
      heading+=.08
      recharge.step()
      return recharge.phase()==='broken' && sparks===1 && arcs===1
    }""")
    assert not errors, errors
    print('Batterie haute capacité, rotation à pleine charge, tolérance aux petits mouvements OK')
    browser.close()
