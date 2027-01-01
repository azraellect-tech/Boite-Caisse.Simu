"""Étiquettes, identification dans les deux vues et références entre les jours."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=.5)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url, wait_until="domcontentloaded", timeout=120000)
    evaluate = page.evaluate

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def press(key):
        page.keyboard.press(key)
        evaluate('draw()')
        assert not errors, errors

    choose('career')
    choose('begin')
    board_vehicle(page)
    press('v')
    # Resume the original two-wave schedule before switching at midnight.
    evaluate('shift.stockDay=shift.flowDay=2;reservations.clear();updateClock()')
    press('i')
    assert evaluate('!info.hidden && ticket.hidden')
    evaluate('advanceClock(legacyPlan.times[0])')
    evaluate('unload(5);update();draw()')
    assert evaluate("""selected===pallets[0] && pin.textContent==='Q001' &&
      pallets.slice(0,2).every(p=>p.box.children.filter(m=>m.material.map===p.ticket).length===5 &&
        p.mass===p.bill.mass && p.bill.dock==='E01' && p.bill.due==='11:00') &&
      pallets[0].ticket.image.toDataURL()!==pallets[1].ticket.image.toDataURL()""")
    press('n')
    assert page.locator('#reference').inner_text() == 'Q002'
    press('i')
    # Place two similar boxes in the same bay and click the second in 3D.
    evaluate("""() => {
      const bay=bays[2]
      x=bay.x;z=bay.z+5;heading=-Math.PI/2
      for(let i=0;i<2;i++)
        Object.assign(pallets[i],{x:x+(i?1:-1)*.86,z:bay.z+.25,a:.02,tier:1,bay,stored:true})
      update();draw()
    }""")
    point = evaluate("""() => {
      const r=canvas.getBoundingClientRect()
      const v=pallets[1].box.getWorldPosition(new THREE.Vector3()).project(camera)
      return [r.left+(1+v.x)*r.width/2,r.top+(1-v.y)*r.height/2]
    }""")
    page.mouse.click(*point)
    evaluate('draw()')
    assert evaluate("selected===pallets[1] && !pin.hidden && !info.hidden")
    assert page.locator('#location').inner_text() == 'A03 · 1er étage'
    press('i')
    press('v')
    press('v')
    # Aim the fixed reticle at each box without changing the fork controls.
    for index in (0,1):
        evaluate("""i=>{
          const p=pallets[i]
          const dx=p.x-x,dz=z+.31-p.z
          head.turn=head.yaw=Math.atan2(dx,dz)
          head.tilt=Math.atan2(p.box.getWorldPosition(new THREE.Vector3()).y-1.67,Math.hypot(dx,dz))
          draw()
        }""", index)
        press('i')
        assert evaluate(f"wide===driverView && selected===pallets[{index}] && !fork.carry && !fork.base")
        assert page.locator('#reference').inner_text() == f'Q00{index+1}'
        press('i')
    press('v')
    press('i')
    for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert evaluate("""inspection.scrollHeight<=inspection.clientHeight+1 &&
          inspection.scrollWidth<=inspection.clientWidth+1 &&
          inspection.getBoundingClientRect().bottom<=viewport.getBoundingClientRect().bottom"""), (w,h)
    page.set_viewport_size({'width':1280,'height':800})
    records = evaluate("pallets.slice(0,2).map(p=>p.bill)")
    page.reload()
    choose('continue')
    assert evaluate("pallets.slice(0,2).map(p=>p.bill)") == records
    assert evaluate("pallets[0].bay===pallets[1].bay && pallets[0].bay===bays[2]")
    # Both remaining waves, including a queued item that crosses midnight.
    evaluate('replenish();unload(5);advanceClock(legacyPlan.times[1]-shift.elapsed);unload(5);update()')
    assert evaluate("""pallets[3].bill.ref==='Q004' && pallets[3].bill.dock==='E02' &&
      pallets[3].bill.client==='Technova' && pallets[3].bill.fragility==='Élevée' &&
      pallets[3].bill.due==='14:30' && pallets[3].bill.value>0""")
    evaluate('advanceClock(closing-shift.elapsed)')
    choose('next-day')
    clock_in(page)
    assert evaluate("pallets.slice(0,2).map(p=>p.bill)") == records
    evaluate("""() => {
      const d=exits[1],p=pallets[0]
      Object.assign(p,{bay:null,tier:0,x:d.x,z:d.z})
      startShipment(d,p);dispatch(12.4)
      Object.assign(pallets[2],{x:1,z:1})
      replenish();unload(5);update()
    }""")
    assert evaluate("""delivered===1 && pallets[0].bill.ref==='Q005' && pallets[0].bill.day===1 &&
      pallets[1].bill.ref==='Q002' && new Set(pallets.filter(p=>p.bill).map(p=>p.bill.ref)).size===4""")
    page.reload()
    choose('continue')
    assert evaluate("pallets[0].bill.ref==='Q005' && pallets[0].bill.day===1 && shift.day===2")
    evaluate("""() => {
      const old=captureCareer()
      old.version=2
      delete old.shift.dailyOrdersFrom
      delete old.shift.onDuty
      delete old.attendance
      for(const p of old.pallets) delete p.bill
      if(!parseCareer(JSON.stringify(old))) throw Error("Migration v2 refusée")
      localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    page.reload()
    choose('continue')
    assert evaluate("""captureCareer().version===10 && pallets.filter(p=>p.active).every(p=>p.bill) &&
      new Set(pallets.filter(p=>p.active).map(p=>p.bill.ref)).size===4""")
    page.keyboard.press('Escape')
    choose('quit')
    choose('start')
    board_vehicle(page)
    evaluate('unload(5);update();draw()')
    press('i')
    assert evaluate("selected.bill.ref==='L001' && selected.bill.due===null")
    assert not errors, errors
    browser.close()
    print('Étiquettes sur cinq faces, sélection, cabine, reprise, reports, réemploi et migration OK')
