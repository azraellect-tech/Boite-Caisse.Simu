"""Clic droit, sécurités du quai et interventions sur les pannes planifiées."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0; Element.prototype.requestPointerLock=undefined')
    classic_calendar(p)
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press
    assert not errors, errors
    ev("""()=>{
      window.run=n=>{for(let i=0;i<n;++i) simulate(physicsStep);update();interventions.draw()}
      window.testGate={x:-sideWall+1.4,z:-10.26,yaw:Math.PI}
      window.testBox={x:4,z:warehouseSouth()-1.6,yaw:Math.PI/2}
      window.testRear=()=>{
        const behind=yard.runningGear().rear-.9
        return {x:x+behind*Math.cos(heading),z:z+behind*Math.sin(heading),yaw:heading}
      }
      window.actHere=(id,p)=>{
        if(!interventions.perform(id,p)) throw Error(id+' '+JSON.stringify(interventions.actions(p)))
      }
      window.exerciseField=field=>launch(false,null,driverView,null,{field})
      exerciseField(4)
    }""")

    viewport = p.locator('#view')

    def perform(action, ticks=260):
        assert p.locator('#field-key').text_content() == 'Clic droit'
        viewport.dispatch_event('mousedown', {'button': 2, 'buttons': 2})
        assert ev('floorWork.motion(false)?.id') == action, action
        ev('run('+str(ticks)+')')
        assert action in ev('floorWork.training.done'), action

    assert ev("activeEvent('pumpFault') && !interventions.perform('service-test',testRear())")
    assert ev("!interventions.perform('service-check',{...testRear(),yaw:0})")
    # E is reserved for the pallet jack, even in front of a service panel.
    press('e')
    viewport.dispatch_event('mousedown', {'button': 0, 'buttons': 1})
    assert not ev('floorWork.motion(false)')
    perform('service-check')
    perform('service-repair')
    assert ev("activeEvent('pumpFault') && interventions.pumpBoost()===1")
    perform('service-test')
    assert ev("!activeEvent('pumpFault') && interventions.pumpBoost()===1.05")
    assert ev("interventions.event('pumpFault',true) && interventions.pumpBoost(true)===1")
    assert ev("""()=>{
      const state=interventions.save()
      interventions.reset()
      interventions.sync(state)
      return interventions.pumpBoost()===1.05 && !interventions.valid({...state,guest:6})
    }""")
    print('Pompes indépendantes, purge et contrôle final OK')

    ev('exerciseField(5)')
    assert ev("activeEvent('outage') && !interventions.perform('door-quay-open',testGate)")
    perform('door-open', 100)
    assert ev("interventions.busy && !interventions.perform('repair-diagnose',testBox)")
    ev('run(150)')
    assert ev("!interventions.perform('repair-reset',testBox)")
    perform('repair-diagnose')
    assert ev("activeEvent('outage')")
    perform('repair-reset')
    assert not ev("activeEvent('outage')")
    perform('door-close')
    assert ev('!interventions.busy && interventions.save().door===0')
    print('Armoire, diagnostic et remise en service OK')

    ev('exerciseField(6)')
    perform('door-quay-open', 120)
    assert ev('westDock.door.position.y>0 && westDock.door.position.y<3.15')
    assert ev("!interventions.perform('door-quay-close',testGate)")
    ev('run(240)')
    assert ev('westDock.door.position.y===3.15 && outside(rect(-sideWall,semi.west.z,0,.2,.2))')
    perform('door-quay-close', 330)
    assert ev('westDock.door.position.y===0 && westDock.door.children.every(panel=>panel.visible)')
    ev('launch(false,null,driverView,null,10)')
    assert ev("semi.active(handling.latest(),semi.west) && !interventions.perform('door-quay-open',testGate)")
    print('Course du rideau E04, seuil protégé et priorité à la semi OK')

    ev("""()=>{
      launch(true)
      actHere('door-open',testBox)
      actHere('service-check',testRear())
      interventions.step(.43)
    }""")
    assert ev("""()=>{
      const s=captureCareer(),jet=interventions.save()
      if(!validCareer(s) || !(jet.door>0 && jet.door<1)) return false
      for(const value of [{drill:1},{door:-.01},{gate:1.02},{open:3},{breaker:4}]) {
        const field={...s.field,equipment:{...jet,...value}}
        if(validCareer({...s,field})) return false
      }
      launch(true,s)
      return interventions.save().door===jet.door && interventions.busy
    }""")
    ev("interventions.step(1.5);actHere('service-maintain',testRear())")
    assert ev("interventions.pumpBoost()===1.05 && !interventions.perform('service-maintain',testRear())")
    ev("""()=>{
      let day=1
      while(day<100 && operationsEvent(day)?.id!=='pumpFault') ++day
      if(day===100) throw Error('Aucun incident hydraulique')
      shift.day=day
      shift.elapsed=0
      interventions.step(physicsStep)
      actHere('service-check',testRear())
      actHere('service-maintain',testRear())
      shift.elapsed=(operationsEvent(day).at+1)*minuteMs
    }""")
    assert ev("activeEvent('pumpFault') && interventions.pumpBoost()===1")
    ev("for(const id of ['service-check','service-repair','service-test']) actHere(id,testRear())")
    assert ev("!activeEvent('pumpFault') && interventions.pumpBoost()===1.05")
    ev('shift.day++;interventions.step(physicsStep)')
    assert ev('interventions.pumpBoost()===1')
    print('Sauvegarde en mouvement, entretien préventif, panne programmée et fin de service OK')
    assert not errors, errors
    browser.close()
