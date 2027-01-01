"""Horloge de carrière, arrivages, report du stock et clôture à 18 h."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in, confirm_boss

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update();updateClock()}
      window.storeLoad=(p,i)=>{
        const bay=bays[i]
        Object.assign(p,{bay,x:bay.x+.45,z:bay.z,a:.065,stored:true,tier:2})
      }""")
    classic_calendar(page)
    page.goto(url, wait_until="domcontentloaded", timeout=120000)
    evaluate = page.evaluate

    def choose(button):
        assert evaluate(f"!document.getElementById('{button}').disabled"), button
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def check_layout():
        for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            assert evaluate("""() => {
              const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
              return fits(document.documentElement) && fits(document.querySelector('header')) &&
                canvas.clientHeight>0 && [...document.querySelectorAll('header,footer,#shift,#time-clock-card')].every(el=>{
                  const r=el.getBoundingClientRect()
                  return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
                })
            }"""), (w,h)
        page.set_viewport_size({'width':1280,'height':720})

    choose('career')
    choose('begin')
    board_vehicle(page)
    # Resume the original two-wave schedule before switching at midnight.
    evaluate('legacyRowC=true;syncEquipment();shift.stockDay=shift.flowDay=2;shift.supply.base=6;reservations.clear();updateClock()')
    check_layout()
    assert evaluate("clockTime.textContent==='08:00' && closing===720000 && !shift.pending")
    evaluate("advanceClock(71999)")
    assert evaluate("clockTime.textContent==='08:59' && !inlets.some(d=>d.moving)")
    evaluate("frame(last+1)")
    assert evaluate("clockTime.textContent==='09:00' && shift.pending===1 && inlets.every(d=>d.moving)")
    page.keyboard.press('Tab')
    choose('show-stock')
    assert '· 1 en attente' in page.locator('#stock-list .stock-total').inner_text()
    page.keyboard.press('Tab')
    evaluate("run(620);storeLoad(pallets[0],0);run(620)")
    assert evaluate("!shift.pending && resting().length===3")
    # The former shortcut must be inert even with the pointer captured.
    assert evaluate('wide===driverView')
    page.wait_for_function('document.pointerLockElement===viewport', polling=20)
    check_layout()
    evaluate('velocity=.1;updateClock()')
    page.keyboard.press('t')
    assert evaluate("clockTime.textContent==='09:00'")
    evaluate('velocity=0;updateClock()')
    page.keyboard.press('Tab')
    page.keyboard.press('t')
    assert evaluate("tablet.open && clockTime.textContent==='09:00'")
    page.keyboard.press('Tab')
    page.wait_for_function('document.pointerLockElement===viewport', polling=20)
    evaluate("dispatchEvent(new KeyboardEvent('keydown',{key:'t',repeat:true}))")
    assert evaluate("clockTime.textContent==='09:00'")
    assert not page.locator('#skip,#skip-warning').count()
    page.keyboard.press('t')
    assert evaluate("clockTime.textContent==='09:00'")
    evaluate("advanceClock(legacyPlan.times[1]-shift.elapsed);saveCareer()")
    assert evaluate("""clockTime.textContent==='13:00' && shift.pending===3 &&
      document.pointerLockElement===viewport && wide===driverView &&
      JSON.parse(localStorage.getItem(saveKey)).shift.elapsed===shift.elapsed""")
    evaluate("storeLoad(pallets[1],1);storeLoad(pallets[2],2);run(620);storeLoad(pallets[3],3);run(620)")
    assert evaluate("!shift.pending && resting().length===6")
    # Keep one load in the truck before departure and another just after.
    evaluate("""() => {
      for(let i=0;i<2;i++) {
        const d=exits[1-i],p=pallets[4+i]
        p.x=d.x;p.z=d.z
        startShipment(d,p)
        dispatch(4.7)
      }
      advanceClock(closing-shift.elapsed-minuteMs)
    }""")
    assert evaluate("delivered===1 && clockTime.textContent==='17:59'")
    page.keyboard.press('Escape')
    frozen = evaluate('captureCareer()')
    evaluate('frame(last+720000)')
    assert evaluate('captureCareer()') == frozen
    # Recreate an actual v6 record in mid-dispatch, with a payment already made.
    evaluate('''() => {
      const data=captureCareer()
      data.version=6
      delete data.legacyRowC
      delete data.shift.flowDay;delete data.shift.stockDay;delete data.reservations
      for(const p of [...data.pallets,...data.outcomes]) delete p.sorted
      localStorage.setItem(saveKey,JSON.stringify(data))
    }''')
    page.reload()
    choose('continue')
    assert evaluate('captureCareer()') == frozen
    evaluate('for(let i=0;i<5;i++) frame(last+200);frame(last+199)')
    assert evaluate("front.hidden && clockTime.textContent==='17:59'")
    evaluate('frame(last+1);frame(last+8000)')
    assert evaluate("!front.hidden && screenId==='complete' && shift.day===1 && delivered===1")
    end = evaluate('captureCareer()')
    page.reload()
    choose('continue')
    assert evaluate("screenId==='complete'") and evaluate('captureCareer()') == end
    choose('next-day')
    clock_in(page)
    assert evaluate("shift.day===2 && !delivered && clockTime.textContent==='08:00'")
    assert evaluate('captureCareer().pallets') == end['pallets']
    evaluate("run(1100)")
    assert evaluate("delivered===1 && exits.every(d=>!d.load)")
    # Day two can receive another six despite the first day's stock.
    evaluate("openOrders();document.querySelector('#show-shop').click();quantities[1].value=3;renderBasket();checkout.click();closeOrders()")
    evaluate("advanceClock(dayPlan(2).times[2]);run(620);storeLoad(pallets[4],4);run(620)")
    assert evaluate("pallets.length===7 && resting().length===7")
    page.reload()
    choose('continue')
    assert evaluate("pallets.length===7 && resting().length===7 && pallets[0].a===.065")
    evaluate("openOrders();document.querySelector('#show-shop').click();quantities[1].value=3;renderBasket();checkout.click();closeOrders()")
    evaluate('advanceClock(dayPlan(2).times[5]-shift.elapsed);storeLoad(pallets[5],5);storeLoad(pallets[6],6);run(620);storeLoad(pallets[7],7);run(620)')
    assert evaluate('resting().length===10 && !shift.pending')
    evaluate("""() => {
      for(const p of pallets.slice(4,9)) {
        const d=exits[0]
        Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
        startShipment(d,p);dispatch(12.4)
      }
      frame(last+50)
    }""")
    assert evaluate("front.hidden && delivered===6 && !message.textContent.includes('Service terminé')")
    evaluate('advanceClock(closing-shift.elapsed)')
    assert evaluate("screenId==='complete' && shift.day===2")
    confirm_boss(page)
    page.keyboard.press('Escape')
    assert evaluate("screenId==='choices'")
    choose('start')
    assert evaluate("!careerMode && clockPanel.hidden && inlets.every(d=>d.load)")
    page.keyboard.press('Escape')
    choose('quit')
    choose('continue')
    assert evaluate("screenId==='complete' && shift.day===2 && delivered===6")
    # A v1 career has only two scheduled loads and no clock.
    evaluate("""() => {
      reset();shift.stockDay=shift.flowDay=2;advanceClock(legacyPlan.times[0]);run(620)
      const old=captureCareer()
      old.wide=2
      old.version=1;delete old.shift;old.pallets=old.pallets.slice(0,6)
      localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    page.reload()
    choose('continue')
    assert evaluate("shift.day===1 && shift.pending===1 && resting().length===2 && clockTime.textContent==='09:00'")
    assert evaluate("JSON.parse(localStorage.getItem(saveKey)).version===10")
    assert evaluate("driving() && JSON.parse(localStorage.getItem(saveKey)).wide===driverView")
    page.keyboard.press('v')
    evaluate('advanceClock(closing)')
    choose('next-day')
    clock_in(page)
    assert evaluate('shift.day===2 && walking.active && clockInStatus().mine')
    assert not errors, errors
    browser.close()
    print('Horloge, 8 formats, arrivages, pause à 17 h 59, clôture, reports et migration OK')
