"""Trésorerie, réputation, expérience et primes de la carrière."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      // A v4 save predates both the daily roster and all-day reservations.
      window.saveBeforeEconomy=()=>{
        const data=captureCareer()
        data.version=4
        delete data.economyStart
        delete data.attendance
        delete data.shift.onDuty
        delete data.shift.dailyOrdersFrom
        delete data.shift.timedThrough
        localStorage.setItem(saveKey,JSON.stringify(data))
      }
      window.atMinute=n=>{advanceClock(n*minuteMs-shift.elapsed);unload(5)}
      window.sendLoad=(n,quay,seconds=12.4)=>{
        const d=exits[quay],p=resting().find(p=>p.bill.number===n)
        Object.assign(p,{x:d.x,z:d.z})
        startShipment(d,p);dispatch(seconds);replenish();unload(5);update()
      }""")
    classic_calendar(page)
    page.goto(url, wait_until="domcontentloaded", timeout=120000)
    evaluate = page.evaluate
    press = page.keyboard.press

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def check(cash, rating, xp, net):
        account = evaluate('statement(shift.day)')
        assert [account[key] for key in ('cash','rating','xp','net')] == [cash,rating,xp,net], account
        assert sum(entry['amount'] for entry in account['entries']) == net
        assert not errors, errors

    def reload_game():
        before = evaluate('statement(shift.day)')
        evaluate('saveCareer()')
        page.reload()
        choose('continue')
        assert evaluate('statement(shift.day)') == before

    choose('career')
    choose('begin')
    board_vehicle(page)
    # Resume the original two-wave schedule before switching at midnight.
    evaluate('shift.stockDay=shift.flowDay=2;reservations.clear();updateClock()')
    check(200,300,0,0)
    evaluate('atMinute(60);atMinute(82);sendLoad(1,0,6)')
    check(200,300,0,0)
    reload_game()
    evaluate('dispatch(6.4);replenish();unload(5)')
    check(250,305,10,50)
    evaluate('atMinute(105);sendLoad(2,0);atMinute(125);sendLoad(3,0)')
    check(350,315,30,150)
    evaluate('atMinute(300);atMinute(322);sendLoad(4,1);atMinute(348);sendLoad(5,1)')
    check(710,325,50,510)
    evaluate('atMinute(390);sendLoad(6,1,9.1)')
    check(990,330,60,790)
    reload_game()
    evaluate('dispatch(3.4);update();draw()')
    check(990,330,60,790)
    press('Tab')
    choose('show-finance')
    assert 'Prime de ponctualité' in page.locator('#finance').inner_text()
    assert page.locator('.posting').count() == 7
    press('Escape')
    evaluate('advanceClock(closing-shift.elapsed)')
    check(880,330,60,680)
    reload_game()
    assert evaluate("screenId==='complete'")
    choose('review-day')
    assert page.locator('.posting').count() == 11
    for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert evaluate("""() => {
          const fits=el=>el.scrollWidth<=el.clientWidth+1
          return fits(tablet) && fits(document.querySelector('#order-content')) &&
            [...tablet.querySelectorAll('button,#order-content')].every(el=>{
              const r=el.getBoundingClientRect()
              return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
            })
        }"""), (w,h)
    page.set_viewport_size({'width':1440,'height':900})
    press('Escape')
    assert evaluate("screenId==='complete' && !tablet.open")
    press('Tab')
    press('Tab')
    choose('next-day')
    clock_in(page)
    evaluate('shift.stockDay=shift.flowDay=shift.day+1;reservations.clear()')
    check(880,330,60,0)
    print('Jour parfait, échéance incluse, sauvegardes, clôture unique et huit formats OK')

    evaluate('walking.vacate()')
    # Late arrival, wrong dock and a lost load on day 2.
    evaluate('atMinute(60);atMinute(181);sendLoad(7,0);sendLoad(8,1)')
    check(870,300,65,-10)
    evaluate("""() => {
      const p=resting().find(p=>p.bill.number===9)
      x=p.x+2;z=p.z;heading=Math.PI
      handle()
      for(let i=0;i<80;i++)simulate(physicsStep)
      rupture(p)
      for(let i=0;i<450;i++)simulate(physicsStep)
      update()
    }""")
    check(770,270,65,-110)
    evaluate('advanceClock(closing-shift.elapsed)')
    check(510,270,65,-370)
    reload_game()
    choose('next-day')
    clock_in(page)
    evaluate('shift.stockDay=shift.flowDay=shift.day+1;reservations.clear()')
    check(510,270,65,0)
    press('Tab')
    choose('show-finance')
    press('ArrowLeft')
    assert 'Casse' in page.locator('#finance').inner_text()
    press('ArrowLeft')
    assert evaluate('statement(orderDay).cash===880')
    press('Escape')
    evaluate('advanceClock(closing)')
    check(250,270,65,-260)
    choose('next-day')
    clock_in(page)
    evaluate('shift.stockDay=shift.flowDay=shift.day+1;reservations.clear()')
    check(250,270,65,0)
    # Older games start accounting today, with no backdated charges.
    evaluate('saveBeforeEconomy()')
    page.reload()
    choose('continue')
    check(200,300,0,0)
    assert evaluate('economyStart===4 && outcomes.size===9')
    evaluate('shift.stockDay=shift.flowDay=5;reservations.clear()')  # Keep day four on the v4 timetable for the next fixture.
    evaluate('advanceClock(closing)')
    check(-60,300,0,-260)
    reload_game()
    choose('next-day')
    clock_in(page)
    evaluate('shift.stockDay=shift.flowDay=shift.day+1;reservations.clear()')
    check(-60,300,0,0)
    press('Escape')
    choose('quit')
    choose('start')
    board_vehicle(page)
    assert evaluate('!careerMode && ordersToggle.hidden')
    press('Escape')
    choose('quit')
    choose('continue')
    check(-60,300,0,0)
    # Closing a pre-economy save starts the ledger the following morning.
    evaluate("""() => {
      advanceClock(closing)
      saveBeforeEconomy()
    }""")
    page.reload()
    choose('continue')
    assert evaluate('economyStart===6')
    choose('next-day')
    clock_in(page)
    evaluate('shift.stockDay=shift.flowDay=shift.day+1;reservations.clear()')
    check(200,300,0,0)
    # A late final load or a shipment carried over from yesterday cannot
    # trigger the Technova bonus. Clamp the actual star change in the log.
    evaluate("""() => {
      outcomes.clear()
      economyStart=1
      shift.day=1;shift.stockDay=shift.flowDay=2
      for(const number of [4,5,6])
        outcomes.set(number,{number,day:1,dock:'E02',elapsed:(number===6?391:390)*minuteMs})
    }""")
    check(704,300,25,504)
    evaluate("""() => {
      outcomes.get(6).day=2
      shift.day=2
    }""")
    check(594,300,25,144)
    evaluate("""() => {
      outcomes.clear()
      shift.day=10;shift.stockDay=11
      for(let number=1;number<=96;number++) {
        const {day,dock}=orderInfo(orderIndex(number))
        outcomes.set(number,{number,day,dock,elapsed:30000})
      }
    }""")
    assert evaluate('statement(10).rating===500 && statement(10).entries.every(e=>!e.change)')
    evaluate("for(const event of outcomes.values()) event.dock=null")
    assert evaluate('statement(10).rating===0 && statement(10).entries.every(e=>!e.change)')
    assert not errors, errors
    browser.close()
    print('Retard, erreur, casse, jours sans activité, migration, découvert et mode libre OK')
