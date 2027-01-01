"""Contrats récurrents, équipements du dépôt, autonomie et cycle des imprévus."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.buyDailyShortage=()=>{
        openOrders()
        document.querySelector('#show-shop').click()
        productRows.forEach((row,i)=>quantities[i].value=row.querySelector('.shortage').textContent)
        renderBasket()
        if(checkout.disabled) throw Error('Budget insuffisant')
        checkout.click()
        closeOrders()
      }
      window.shipOrders=()=>{
        do {
          do {
            unload(5)
            for(const p of stockItems().filter(p=>p.bill.dock)) {
              const d=exits.find(d=>d.id===p.bill.dock)
              Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
              startShipment(d,p)
              dispatch(12.4)
            }
            replenish()
          } while(inlets.some(d=>d.load))
          if(nextEvent()===closing) break
          advanceClock(nextEvent()-shift.elapsed)
        } while(true)
        advanceClock(closing-shift.elapsed)
      }
      window.seedReceipt=()=>{
        shift.supply.lots.push({first:issuedCount(shift)+1,product:0,qty:1,
          price:products[0].price,day:shift.day,elapsed:shift.elapsed})
        schedules.delete(shift.supply)
      }
      window.closeShift=()=>advanceClock(closing-shift.elapsed)
      window.clockAt=minute=>advanceClock(minute*minuteMs-shift.elapsed)
    """)
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate

    def choose(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors
        if selector in ('#begin','#next-day'):
            clock_in(page)

    def resume():
        assert evaluate('validCareer(captureCareer())')
        evaluate('saveCareer()')
        before = evaluate('captureCareer()')
        page.reload()
        choose('#continue')
        after = evaluate('captureCareer()')
        differences = {k: (before[k], after[k]) for k in before if before[k] != after[k]}
        assert not differences, str(differences)[:2800]

    choose('#career')
    choose('#begin')
    evaluate('openOrders()')
    choose('#show-contracts')
    assert page.locator('[data-contract]').count() == 0
    assert 'Achetez les produits manquants' in page.locator('.contract-guide').inner_text()
    evaluate('closeOrders();buyDailyShortage();shipOrders()')
    choose('#next-day')

    evaluate('openOrders()')
    choose('#show-contracts')
    sillage = page.locator('.contract').filter(has_text='Relais Sillage')
    offer = sillage.inner_text().replace('\u202f',' ').replace('\xa0',' ')
    assert all(term in offer for term in ('2 palettes', 'Fournitures', 'Quai E01', '170 €', 'Jour 3', 'Dès le pointage'))
    assert '14:30' not in offer and '10:45' not in offer
    assert page.get_by_role('button', name='Ouvrir la boutique').is_visible()
    choose('[data-contract-shop]')
    assert page.locator('#supply').is_visible()
    choose('#show-contracts')
    choose('[data-contract="0"][data-decision="sign"]')
    choose('[data-contract="3"][data-decision="refuse"]')
    assert sillage.get_by_text('Signé', exact=True).is_visible()
    assert page.locator('#contracts').get_by_text('Nouvelle offre le jour 6.').is_visible()
    for w,h in [(1280,720),(640,360),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert evaluate("""() => [...document.querySelectorAll('#order-content,.contract')].every(el=>
          el.scrollWidth<=el.clientWidth+1)"""), (w,h)
    page.set_viewport_size({'width':1440,'height':900})
    choose('[data-contract-order="C1-3"]')
    assert page.locator('[data-contract-target][data-order-code="C1-3"]').is_visible()
    assert page.locator('#order-day').inner_text() == 'Jour 3'
    choose('#show-contracts')
    assert evaluate("""ordersOn(3).filter(o=>o.index<0).map(o=>o.code).join()==='C1-3' &&
      ordersOn(7).some(o=>o.code==='C1-7')""")
    evaluate('closeOrders()')
    resume()
    evaluate('buyDailyShortage();shipOrders()')
    choose('#next-day')
    assert evaluate("!shift.elapsed && reservations.has(ordersOn(3).find(o=>o.code==='C1-3').index)")
    evaluate('buyDailyShortage();clockAt(10);unload(5);openOrders()')
    choose('#show-contracts')
    assert '0 / 2 palettes livrées' in sillage.locator('.contract-mission').inner_text()
    choose('[data-contract-order="C1-3"]')
    assert page.locator('[data-contract-target][data-order-code="C1-3"]').is_visible()
    evaluate('closeOrders();shipOrders()')
    assert evaluate("""outcomes.size===31 && [...outcomes.keys()].filter(n=>orderFor(n)?.code==='C1-3').length===2 &&
      validCareer(captureCareer())""")
    print('Offres, report du refus, réservation, deux livraisons du contrat et sauvegarde OK')

    choose('#shop')
    choose('#buy-scanner')
    choose('#confirm-purchase')
    assert evaluate("purchases.has('scanner') && validCareer(captureCareer())")
    # Give the fixture enough funds for the real purchase and confirmation flow.
    evaluate("""window.realStatement=statement
      statement=day=>{ const account=realStatement(day);return {...account,cash:account.cash+10000} }
      showCatalog(true)""")
    assert page.locator('#buy-annex').count() == 0
    assert 'Après le rayonnage C' in page.locator('#catalog').inner_text()
    assert evaluate("""north===-20 && outside(rect(0,-25,0,.4,.4)) &&
      !world.bodies.includes(northConcrete) && !world.bodies.includes(annexConcrete)""")
    choose('#buy-rackc')
    choose('#confirm-purchase')
    assert evaluate("""bays.length===18 && north===-32 && warehouseSouth()===8 &&
      baseExits.every(d=>d.frame.z===north) && !outside(rect(0,-25,0,.4,.4)) &&
      world.bodies.includes(northConcrete) && !world.bodies.includes(annexConcrete) &&
      validCareer(captureCareer())""")
    choose('#buy-annex')
    choose('#confirm-purchase')
    choose('#buy-battery')
    choose('#confirm-purchase')
    evaluate('statement=realStatement')
    choose('#next-day')
    assert evaluate("""bays.length===24 && north===-44 && warehouseSouth()===8 && rows[3].z===-42.6 &&
      baseExits.every(d=>d.frame.z===north) && !outside(rect(0,-37,0,.4,.4)) &&
      !outside(rect(-4.8,16,0,.4,.4)) && world.bodies.includes(annexConcrete) &&
      purchases.has('rackc') && purchases.has('annex') && purchases.has('battery') && yard.current()==='elec' && batteryCapacity()===100""")
    evaluate("""seedReceipt();clockAt(10);unload(5)
      const p=stockItems()[0],bay=bays.at(-1)
      Object.assign(p,{x:bay.x,z:bay.z,a:0,tier:0})
      locateStock(p)
      shift.energy=42
    """)
    assert evaluate("stockItems()[0].bay?.id==='D06'")
    assert evaluate("""(()=>{
      const old=captureCareer()
      delete old.depotLayout
      const p=old.pallets.find(p=>p.bay==='D06')
      p.z=14
      old.x=7
      old.z=17
      // The old annex predates the reception hall. Put the pedestrian beside the truck.
      Object.assign(old.pedestrian,{x:5,z:17})
      const migrated=parseCareer(JSON.stringify(old))
      if(!migrated || migrated.z!==17-56.6 || migrated.pallets[p.id-1].z!==-42.6) return false
      const again=parseCareer(JSON.stringify(migrated))
      return again?.z===migrated.z && again.pallets[p.id-1].bay==='D06' &&
        migrated.pedestrian.z===migrated.z && again.pedestrian.z===migrated.z && again.pedestrian.x===5
    })()""")
    resume()
    assert evaluate("stockItems()[0].bay?.id==='D06' && shift.energy===42")
    evaluate('openOrders()')
    choose('#show-stock')
    page.locator('#stock-search').fill('d06')
    assert page.locator('.stock-total').inner_text().startswith('1 sur 1')
    page.locator('#stock-search').fill('d07')
    assert page.locator('.stock-total').inner_text().startswith('0 sur 1')
    evaluate('closeOrders()')
    assert evaluate("""() => {
      shift.energy=0;liftSpeed=0;fork.base=tiers[1];fork.carry=false
      const start=lift
      advanceLift(.2)
      if(lift!==start) return false
      x=chargeX;z=chargeZ;fork.base=0;fork.carry=false;lift=0;velocity=0;omega=0
      updateBattery(10,lift)
      if(shift.energy!==0) return false
      recharge.restore({state:'connected',guest:false,x,z,heading})
      updateBattery(10,lift)
      return shift.energy===34
    }""")
    print('Inventaire acheté, annexe et palette restaurées, recherche et recharge OK')

    # A separate career lets the clock run through every event without prior stock.
    # Keep the E25 for the raised-fork pump fault and the historical weekly event order.
    evaluate('launch(true);yard.restore();shift.planning.from=15')
    for day in range(1, 14):
        assert evaluate('shift.day') == day
        if day == 7:
            evaluate('openOrders()')
            assert page.locator('#operation-notice').get_by_text('Commande urgente', exact=True).count() == 1
            assert evaluate("reservations.has(ordersOn(7).find(o=>o.code==='U-7').index)")
            evaluate('closeOrders()')
            resume()
        elif day == 8:
            evaluate('clockAt(110);seedReceipt();clockAt(120);unload(5)')
            assert evaluate("""() => {
              const dock=exits[1],p=stockItems()[0]
              Object.assign(p,{x:dock.x,z:dock.z,destination:dock})
              dispatch(0)
              if(!dockWaiting(dock) || dock.load || dockWaiting(exits[0])) return false
              clockAt(190)
              return dock.load===p && !dockWaiting(dock)
            }""")
            evaluate('dispatch(12.4)')
        elif day == 9:
            evaluate('clockAt(500)')
            assert evaluate("""!ordersOn(9).some(o=>o.cancelled) &&
              !reservations.has(beforeDay(9).orders+dayPlan(9).orders.length-1)""")
            resume()
        elif day == 10:
            assert evaluate("""() => {
              const rise=()=>{
                lift=0;liftSpeed=0;fork.base=tiers[1];fork.carry=false
                for(let i=0;i<60;i++) advanceLift(1/60)
                return lift
              }
              clockAt(195)
              const reduced=rise()
              clockAt(255)
              const full=rise()
              fork.base=0;fork.carry=false;lift=0;liftSpeed=0
              return reduced>0 && reduced<full*.8
            }""")
        elif day == 11:
            assert evaluate("""() => {
              clockAt(270)
              x=chargeX;z=chargeZ;velocity=0;omega=0;fork.base=0;fork.carry=false;lift=0
              shift.energy=50
              recharge.restore({state:'connected',guest:false,x,z,heading})
              updateBattery(10,lift)
              if(shift.energy!==50 || !exits.every(dockWaiting)) return false
              clockAt(315)
              updateBattery(10,lift)
              return shift.energy===84 && !exits.some(dockWaiting)
            }""")
        elif day == 12:
            evaluate('seedReceipt();clockAt(10);unload(5)')
            assert evaluate('stockItems().some(p=>p.bill.number===shift.damagedReceipt && p.damage===.42)')
            resume()
        elif day == 13:
            evaluate('clockAt(65)')
            assert evaluate('dockWaiting(exits[0]) && !dockWaiting(exits[1])')
            evaluate('clockAt(125)')
            assert evaluate('!exits.some(dockWaiting)')
        evaluate('closeShift()')
        assert evaluate('validCareer(captureCareer())'), day
        if day >= 7:
            assert page.locator('#report .operations-note').count() == 1
        choose('#next-day')
    assert evaluate("shift.day===14 && operationsEvent(14).id==='urgent'")
    assert not errors, errors
    print('Sept imprévus, reprises, chronologie et bilan OK')
