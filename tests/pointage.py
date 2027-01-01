"""Parcours carrière. L'ouverture du jour, les commandes et les reprises partagent le même pointage."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root, clock_in

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url, wait_until='domcontentloaded', timeout=120000)
    assert not errors, errors
    ev, press = page.evaluate, page.keyboard.press
    ev('renderer.render=()=>{};launch(true,null,"accueil")')
    assert not errors, errors

    def before():
        ev('for(let i=0;i<60;i++)stepFrame(16);advanceClock(10*minuteMs)')
        for k in ['t','Tab','l','x','p','y']:
            press(k)
        assert not errors, errors
        assert ev("""shift.elapsed===0 && walking.active && !tablet.open && !fleetUI.open &&
              !contratsCour.opened && !document.getElementById('time-clock-card').hidden &&
              !document.getElementById('skip') && ordersToggle.hidden && deliveryHud.hidden &&
              !registerClock(0).ok && !mayWork() && shift.onDuty===false""")
        assert ev('!!parseCareer(savedText)'), ev('storageIssue')

    def after():
        assert ev('mayWork() && !ordersToggle.hidden && !registerClock(0).ok && shift.onDuty')
        press('Tab')
        assert ev('tablet.open && orderDay===shift.day && lastOrderDay()===shift.day+1')
        press('ArrowRight')
        assert ev('orderDay===shift.day+1')
        press('Tab')
        assert ev('!tablet.open')
        ev('stepFrame(16);saveCareer()')
        press('t')
        assert ev('shift.elapsed===16 && !!parseCareer(savedText)'), ev('storageIssue')
        assert not errors, errors

    before()
    assert ev('''() => {
      const bad=JSON.parse(savedText)
      bad.attendance.day++
      if(parseCareer(JSON.stringify(bad))) return false
      bad.attendance.day--
      bad.shift.elapsed=1000
      return !parseCareer(JSON.stringify(bad))
    }''')
    ev('launch(true,parseCareer(savedText))')
    before()
    ev('Object.assign(walking.state,{x:depotPlan.left-1.10,z:depotPlan.staffZ})')
    press('e')
    after()
    ev('launch(true,parseCareer(savedText))')
    assert ev('mayWork() && shift.elapsed===16 && clockInStatus().mine')
    ev("""if(!buySupplies(products.map(item=>item.sku==='FO'?1:0))) throw Error('Achat J1')
          advanceClock(transit);unload(5)
          advanceClock(closing);document.getElementById('next-day').click()""")
    assert ev('shift.day===2 && !clockInStatus().mine'), ev('[shift.day,screenId,storageIssue]')
    before()
    clock_in(page)
    after()
    # La palette et les contacts des lames suivent le conducteur jusqu’au lendemain.
    ev("""walking.vacate()
          x=0;z=2;heading=0
          Object.assign(stockItems()[0],{x:1.75,z:2,a:0})
          handle(0)
          for(let i=0;i<130;i++) simulate(physicsStep)
          if(!cargo || !lift) throw Error('Levage J2')
          window.overnight=cargo.bill.number
          update();advanceClock(closing);
          document.getElementById('next-day').click()""")
    assert ev('shift.day===3 && !!walking.state?.resumeSeat && lift>0'), ev('[shift.day,storageIssue,walking.state,lift]')
    assert ev('!!parseCareer(savedText)'), ev('storageIssue')
    ev('launch(true,parseCareer(savedText))')
    clock_in(page)
    assert ev('!walking.active && lift===clearance && mayWork() && cargo?.bill.number===overnight')
    ev("launch(false,null,'accueil')")
    assert ev("walking.active && mayWork() && document.getElementById('time-clock-card').hidden && ordersToggle.hidden")
    assert not errors, errors
    print('Pointage J1 à J3, horloge, tablette, J+1, reprise avant et après pointage, fourches levées et libre OK')
    browser.close()
