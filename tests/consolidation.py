"""Régressions 0.2.0, contrôlées dans un profil vierge."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import clock_in, classic_calendar
import json

root = Path(__file__).resolve().parents[1]
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.route(url+'**', lambda r: r.fulfill(path=root/'public'/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url, wait_until="domcontentloaded", timeout=120000)
    ev = page.evaluate
    press = page.keyboard.press

    def choose(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors

    assert ev('gameVersion') == json.loads((root/'package.json').read_text())['version']
    choose('#career')
    choose('#begin')
    clock_in(page)
    ev('buySupplies([1,1,0,0,0,0,0]);advanceClock(transit);unload(5);advanceClock(272*minuteMs)')
    assert not page.locator('#skip,#skip-warning').count()
    assert ev("clockLabel(shift.elapsed)==='12:42' && stockItems().every(p=>p.bill.code)")
    for minute in [282,490,540]:
        ev('n=>advanceClock(n*minuteMs-shift.elapsed)',minute)
        press('t')
        assert ev('shift.elapsed/minuteMs') == minute
        assert ev("stockItems().every(p=>!isLate(p.bill,shift.day,shift.elapsed))")
    print('Aucune avance par T ni pénalité en cours de journée OK')

    # A slow renderer gets the same treatment as a fast one, even near a deadline.
    for rate in (5, 30, 60, 'gel'):
        event = ev("""fps=>{
          launch(true)
          renderer.render=()=>{}
          buySupplies([0,1,0,0,0,0,0])
          advanceClock(transit)
          unload(5)
          advanceClock(275*minuteMs-shift.elapsed)
          const p=stockItems()[0],d=exits[1]
          Object.assign(p,{x:d.x,z:d.z})
          startShipment(d,p)
          if(fps==='gel') {
            frame(last+3000)
            fps=30
          }
          for(let i=0;i<fps*11 && !outcomes.size;i++) frame(last+1000/fps)
          const account=statement(1)
          return [clockLabel(outcomes.get(1).elapsed),account.cash,account.rating,incidentsFor(1).length]
        }""", rate)
        assert event == ['12:42', 235, 305, 0], (rate, event)
    print('Départ, recette et réputation identiques à 5, 30, 60 images/s et après un gel OK')

    for initial in (0, .1):
        assert ev("""initial=>{
          launch(true)
          shift.energy=initial
          x=0;z=4
          handle(1)
          for(let i=0;i<200;i++) simulate(physicsStep)
          x=chargeX;z=chargeZ;heading=Math.PI
          if(charging()) return false
          handle(-1)
          for(let i=0;i<200;i++) simulate(physicsStep)
          if(lift || fork.base || shift.energy>initial) return false
          recharge.restore({state:'connected',guest:false,x,z,heading})
          for(let i=0;i<600;i++) simulate(physicsStep)
          return shift.energy>9 && charging() && lift===fork.target
        }""", initial)
    print('Recharge à zéro, y compris à mi-course OK')

    for reserve in (1, 2):
        ev("""qty=>{
          launch(true)
          buySupplies([qty,0,0,0,0,0,0])
          advanceClock(transit);unload(5)
          advanceClock(95*minuteMs-shift.elapsed)
          const p=stockItems()[0],d=exits[1]
          Object.assign(p,{x:d.x,z:d.z})
          startShipment(d,p)
          dispatch(13)
        }""", reserve)
        if reserve == 1:
            assert ev("unfinished(ordersOn(1)[0]) && !orderRefs(ordersOn(1)[0]).length")
            press('Tab')
            choose('#show-shop')
            assert page.locator('.shortage').first.inner_text() == '1'
            ev('quantities[0].value=1;renderBasket();checkout.click();closeOrders();advanceClock(transit);unload(5)')
        assert ev("""orderRefs(ordersOn(1)[0]).join()==='2' && validCareer(captureCareer()) &&
            incidentText(outcomes.get(1)).includes('Mauvais quai') && statement(1).cash===110""")
        ev('saveCareer()')
        page.reload()
        choose('#continue')
        ev("""()=>{
          const p=stockItems()[0],d=exits[0]
          Object.assign(p,{x:d.x,z:d.z})
          startShipment(d,p);dispatch(13)
        }""")
        assert ev("""!unfinished(ordersOn(1)[0]) && campaignMetrics().complete===1 &&
          statement(1).cash===160 && incidentsFor(1).length===1 && validCareer(captureCareer())""")
    print('Réaffectation immédiate ou au réapprovisionnement, pénalité et reprise OK')

    ev("launch(true);advanceClock(closing-5*minuteMs);buySupplies([1,0,0,0,0,0,0]);advanceClock(closing)")
    assert ev("statement(1).cash<0 && !document.querySelector('#rescue') && validCareer(captureCareer())")
    ev("launch(true);advanceClock(closing)")
    assert ev("statement(1).cash===-60 && !!equipmentLocked(equipment.find(i=>i.id==='traction'))")
    choose('#rescue')
    assert ev("statement(1).cash===200 && validCareer(captureCareer())")
    choose('#next-day')
    clock_in(page)
    ev('advanceClock(closing)')
    assert ev("statement(2).cash===-60 && !document.querySelector('#rescue')")
    choose('#next-day')
    clock_in(page)
    assert ev("statement(3).cash===-60 && campaign.rescue.day===1")
    assert ev("""()=>{
      const bad=captureCareer(),before=localStorage.getItem(saveKey)
      bad.shift.energy=-140
      return !writeCareer(bad) && localStorage.getItem(saveKey)===before
    }""")
    ev("localStorage.setItem(saveKey,'illisible')")
    page.reload()
    choose('#options')
    choose('#solo-saves')
    choose('[data-restore=".yesterday"]')
    assert ev("suspended.shift.day===1 && suspended.campaign.rescue.amount===260")
    with page.expect_download() as download:
        page.locator('#saves-list button').first.dispatch_event('click')
    assert json.loads(download.value.path().read_text())['shift']['day']==1
    page.locator('#import-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':b'{}'})
    page.wait_for_function("savesNote.textContent.includes('illisible')",polling=50)
    assert ev("suspended.shift.day===1")
    choose('[data-restore=".closing"]')
    assert ev("suspended.shift.day===2")
    page.locator('#import-file').set_input_files({'name':'jour1.json','mimeType':'application/json',
                                                'buffer':download.value.path().read_bytes()})
    page.wait_for_function("suspended.shift.day===1",polling=50)
    assert ev("JSON.parse(localStorage.getItem(saveKey+'.previous')).shift.day===2")
    choose('#close-saves')
    press('Escape')
    choose('#continue')
    assert ev("statement(1).cash===200 && shift.elapsed===closing")
    print('Aide unique, arrivage en route, validation, secours, export, import et rejet de copie invalide OK')

    choose('#next-day')
    clock_in(page)
    ev("walking.vacate();purchases.set('forkcam',equipment.find(i=>i.id==='forkcam'));syncEquipment();renderer.render=()=>{}")
    assert ev('wide===driverView')
    press('b')
    for w,h in [(640,420),(1024,600),(1280,720),(1366,768),(1920,1080)]:
        page.set_viewport_size({'width':w,'height':h})
        assert ev("""()=>{
          draw()
          const f=forkCameraScreen.getBoundingClientRect(),r=deliveryHud.getBoundingClientRect()
          return f.width && r.width>0 && (r.left>=f.right || r.bottom<=f.top)
        }"""),(w,h)
    assert not errors, errors
    browser.close()
    print('Caméra et livraisons séparées sur cinq tailles OK')
