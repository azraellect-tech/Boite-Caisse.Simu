"""Contrôle de la tablette, du journal et du retour aux commandes en cabine."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in, confirm_boss

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update();updateClock()}
      window.ship=(p,d)=>{
        x=d.x;z=d.z+2;heading=-Math.PI/2
        if(!cargo) {
          Object.assign(p,{x,z:z-2,a:0})
          handle();run(60)
        } else move(0,0,0,physicsStep)
        if(cargo!==p) throw Error('Prise manquée')
        handle();run(40)
        if(d.load!==p) throw Error('Dépôt manqué')
        x=z=0
      }""")
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate
    press = page.keyboard.press

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def reload_game():
        before = evaluate('captureCareer()')
        page.reload()
        choose('continue')
        assert evaluate('captureCareer()') == before, {k:(before[k],v) for k,v in evaluate('captureCareer()').items() if v!=before[k]}

    def check_pointer(captured):
        state = 'document.pointerLockElement===viewport' if captured else '!document.pointerLockElement'
        # Sample once after the page can run JS again. On a software GPU the
        # first WebGL frame can delay even an already satisfied pointer check.
        if not evaluate(state):
            page.wait_for_function(state, polling=20, timeout=4000)
        assert evaluate('driving()') == captured

    choose('career')
    choose('begin')
    board_vehicle(page)
    # This two-wave career uses an E25 to retrieve stock from the second
    # level. The starting T18 can only pick up pallets at ground level.
    evaluate('yard.restore();shift.stockDay=shift.flowDay=2;reservations.clear();updateClock()')
    assert evaluate('yard.current()') == 'base'
    press('Tab')
    assert evaluate('tablet.open && !menu.open')
    assert page.locator('.order').count() == 2
    assert page.locator('.order-row strong').all_text_contents() == [f'Q00{i}' for i in range(1,7)]
    for text in ['0041','0042','Ateliers Marceau','Technova','11:00','14:30','150','540','E01','E02']:
        assert text in page.locator('#order-list').inner_text(), text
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
    page.set_viewport_size({'width':1280,'height':800})
    press('Escape')
    assert evaluate('!menu.open && !tablet.open')
    assert not page.locator('#skip').count()
    evaluate('advanceClock(legacyPlan.times[0])')
    evaluate('run(610);draw()')
    check_pointer(True)
    evaluate('openOrders();closeOrders()')
    check_pointer(True)
    assert evaluate('!menu.open && !tablet.open')
    press('Tab')
    check_pointer(False)
    before = evaluate('captureCareer()')
    for key in ['Space','z','q','s','d','ArrowUp','f','v','i']:
        press(key)
    assert evaluate('captureCareer()') == before
    evaluate('for(let i=0;i<6;i++) frame(last+200)')
    assert evaluate('shift.elapsed') == before['shift']['elapsed'] + 1200
    assert evaluate("tabletTime.textContent==='09:01' && !keys.size && !fork.base && !fork.carry")
    assert evaluate("tablet.open && orderTab==='campaign' && !menu.open")
    choose('show-orders')
    press('Tab')
    check_pointer(True)
    page.mouse.click(600,380)
    assert evaluate('fork.base===tiers[1]')
    page.mouse.click(600,380,button='right')
    assert evaluate('!fork.base')
    press('v')
    check_pointer(False)
    press('v')
    press('v')
    check_pointer(True)
    print('Tablette, deux commandes, huit formats, temps actif et souris en cabine OK')

    # A direct delivery is unconfirmed while the belt is still moving.
    evaluate('ship(pallets[0],exits[0]);run(650)')
    assert evaluate('exits[0].load && !outcomes.size && !delivered')
    reload_game()
    press('Tab')
    evaluate('run(420);frame(last+100)')
    assert evaluate("tablet.open && delivered===1 && outcomes.size===1 && outcomes.get(1).dock==='E01'")
    assert '1 / 3 colis' in page.locator('.order').first.inner_text()
    press('Tab')
    reload_game()
    evaluate('run(520)')
    assert evaluate('delivered===1 && outcomes.size===1')
    # Retrieve another load from a shelf and deliver at the displayed deadline.
    evaluate("""() => {
      const p=pallets[1],bay=bays[2]
      x=bay.x+.85;z=bay.z+2.3;heading=-Math.PI/2
      Object.assign(p,{x,z:bay.z+.3,a:0,bay,stored:true,tier:1})
      lift=fork.base=tiers[1]
      handle();run(75)
      keys.add('s');run(155);keys.clear();run(100)
      handle(-1);run(420)
      if(!p.stored || cargo!==p || lift!==clearance) throw Error('Retrait du stock manqué')
      advanceClock(180*minuteMs-shift.elapsed)
      ship(p,exits[0]);run(1600)
    }""")
    choose('orders-toggle')
    assert evaluate("outcomes.size===2 && !incidentsFor(1).length")
    assert '2 / 3 colis' in page.locator('.order').first.inner_text()
    assert 'Livré · 11:00' in page.locator('.order').first.inner_text()
    choose('leave-tablet')
    # A wrong dock remains physically accessible and never fills either order.
    evaluate('ship(pallets.find(p=>p.bill?.number===3),exits[1]);run(1600)')
    reload_game()
    press('Tab')
    assert evaluate("delivered===3 && incidentsFor(1).length===1")
    assert 'Mauvais quai E02' in page.locator('.order').first.inner_text()
    assert '2 / 3 colis' in page.locator('.order').first.inner_text()
    assert '0 / 3 colis' in page.locator('.order').last.inner_text()
    # Treat a line in Commandes and keep the original outcome and accounting.
    cash = evaluate('statement(1).cash')
    assert page.locator('#orders-alert').text_content() == '1'
    page.locator('#order-list [data-handle-incident="3"]').dispatch_event('click')
    assert page.locator('#incident-count').text_content() == ''
    assert page.locator('#orders-alert').text_content() == ''
    assert 'Traité' in page.locator('.order').first.inner_text()
    assert evaluate('statement(1).cash') == cash
    assert evaluate("outcomes.get(3).dock==='E02' && !instruction")
    choose('show-incidents')
    assert page.locator('.incident.handled').count() == 1
    assert 'Q003' in page.locator('#incident-list').inner_text()
    assert 'E02 au lieu de E01' in page.locator('#incident-list').inner_text()
    choose('close-tablet')
    print('Direct, retrait du stock, départ unique, heure limite et erreur de quai OK')

    evaluate("""() => {
      advanceClock(legacyPlan.times[1]-shift.elapsed);run(650)
      advanceClock(391*minuteMs-shift.elapsed)
      ship(pallets.find(p=>p.bill?.number===4),exits[1]);run(1600)
      const p=pallets.find(p=>p.bill?.number===5)
      x=p.x+2;z=p.z;heading=Math.PI
      handle();run(80);rupture(p);run(450)
    }""")
    reload_game()
    press('Tab')
    assert evaluate('outcomes.size===5 && incidentsFor(1).length===3')
    assert evaluate("""() => {
      const old=captureCareer()
      delete old.handledIncidents
      const available=validCareer(old)
      old.handledIncidents=[1]
      return available && !validCareer(old)
    }""")
    assert 'Livré en retard' in page.locator('.order').last.inner_text()
    assert 'Cassé' in page.locator('.order').last.inner_text()
    assert page.locator('#incident-count').text_content() == '2'
    press('Tab')
    evaluate('advanceClock(closing-shift.elapsed)')
    confirm_boss(page)
    # From the frozen end-of-day report, save an acknowledgement immediately.
    choose('review-day')
    choose('show-incidents')
    button = page.locator('#incident-list [data-handle-incident="4"]')
    button.focus()
    evaluate('renderOrders(true)')
    assert button.evaluate('el=>el===document.activeElement')
    press('Enter')
    assert page.locator('#incident-count').text_content() == '1'
    assert evaluate('front.hidden===false && shift.elapsed===closing && handledIncidents.has(4)')
    choose('leave-tablet')
    reload_game()
    assert evaluate('screenId==="complete" && handledIncidents.has(4)')
    choose('next-day')
    clock_in(page)
    reload_game()
    press('Tab')
    assert evaluate('orderDay===2 && receiptFor(7)===null')
    assert page.locator('#previous-day').is_disabled()
    choose('following-day')
    assert 'Prévision' in page.locator('#order-list').inner_text() and evaluate('orderDay===3')
    choose('previous-day')
    assert evaluate('orderDay===2 && !incidentsFor(2).length')
    choose('show-incidents')
    choose('previous-day')
    assert evaluate('orderDay===1')
    assert page.locator('.incident').count() == 3
    assert page.locator('.incident.handled').count() == 2
    assert page.locator('#incident-count').text_content() == '1'
    page.set_viewport_size({'width':320,'height':568})
    assert evaluate("document.querySelector('#order-content').scrollWidth<=document.querySelector('#order-content').clientWidth")
    page.locator('#incident-list [data-handle-incident="5"]').dispatch_event('click')
    assert page.locator('.incident.handled').count() == 3
    assert page.locator('#incident-count').text_content() == ''
    page.set_viewport_size({'width':1280,'height':800})
    press('ArrowRight')
    assert evaluate('orderDay===2 && !incidentsFor(2).length')
    press('Escape')
    # A previous save had no history of final outcomes. It must not be guessed.
    evaluate("""() => {
      const old=captureCareer()
      old.version=3
      delete old.outcomes
      delete old.legacyThrough
      delete old.shift.dailyOrdersFrom
      delete old.attendance
      delete old.shift.onDuty
      localStorage.setItem(saveKey,JSON.stringify(old))
    }""")
    page.reload()
    choose('continue')
    press('Tab')
    press('ArrowLeft')
    assert evaluate('legacyThrough===6 && !outcomes.size')
    assert evaluate("""orderDay===2 && orderLine(orderInfo(0),1).text==='Historique indisponible'""")
    assert 'Réception' in page.locator('.order').last.inner_text()
    press('Escape')
    press('Escape')
    choose('quit')
    choose('start')
    board_vehicle(page)
    press('Tab')
    assert evaluate('!tablet.open && ordersToggle.hidden && !outcomes.size')
    assert not errors, errors
    browser.close()
    print('Incidents traités depuis les lignes et le bilan, sauvegarde et journal historique OK')
