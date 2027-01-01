"""Entrées indépendantes, demandes partielles, réserve multi-jours et inventaire."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      // Stress the ledger with the same volumes and product mix as the v8 calendar.
      window.seedLots=(skip=0)=>{
        const {owners}=stockPlan(shift.day-1)
        owners.slice(skip).forEach((product,i)=>shift.supply.lots.push({
          first:(shift.day-1)*owners.length+skip+i+1,product,qty:1,price:products[product].price,
          day:shift.day,elapsed:shift.elapsed
        }))
        schedules.delete(shift.supply)
      }
      window.buyFirst=(n=1)=>{
        openOrders();document.querySelector('#show-shop').click()
        quantities.slice(0,n).forEach(i=>i.value=1);renderBasket();checkout.click();closeOrders()
      }
      window.place=p=>{
        const used=stockItems().filter(q=>q.bay)
        const row='ABABAAB'[products.indexOf(productFor(p.bill))]
        const ordered=[...bays.filter(b=>b.id[0]===row),...bays.filter(b=>b.id[0]!==row)]
        for(const bay of ordered)
          for(const tier of [0,1,2]) for(const side of [-.85,.85]) {
            if(used.some(q=>q.bay===bay && q.tier===tier && q.x===bay.x+side)) continue
            Object.assign(p,{x:bay.x+side,z:bay.z,a:0,tier})
            locateStock(p)
            return
          }
        throw Error('Travée indisponible')
      }
      window.receiveUntil=minute=>{
        while(nextEvent()<=minute*minuteMs && nextEvent()<closing) {
          advanceClock(nextEvent()-shift.elapsed)
          do {
            unload(5)
            for(const p of stockItems()) if(!p.bay) place(p)
            replenish()
          } while(inlets.some(d=>d.load))
        }
        advanceClock(minute*minuteMs-shift.elapsed);update()
      }
      window.ship=p=>{
        const d=exits.find(d=>d.id===p.bill.dock) || exits[0]
        Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
        startShipment(d,p);dispatch(12.4);update()
      }
      window.finishShift=()=>{
        do {
          for(const p of stockItems()) if(p.bill.code) ship(p)
          if(nextEvent()===closing) break
          receiveUntil(nextEvent()/minuteMs)
        } while(true)
        advanceClock(closing-shift.elapsed)
      }""")
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors
        if button in ('begin','next-day'):
            clock_in(page)

    def resume():
        evaluate('saveCareer()')
        before = evaluate('captureCareer()')
        assert evaluate('validCareer(captureCareer())')
        page.reload()
        choose('continue')
        assert evaluate('captureCareer()') == before

    choose('career')
    choose('begin')
    evaluate('shift.freightDay=9;shift.operationsDay=9;shift.planning.from=9')  # Original eight-day legacy stock fixture.
    page.keyboard.press('Tab')
    assert page.locator('#calendar button').count()==2
    assert not page.locator('.forecast').count()
    assert page.locator('.flow-order').count()==5
    assert 'Q001' not in page.locator('#order-list').inner_text()
    for _ in range(4):
        page.keyboard.press('ArrowRight')
    assert evaluate('orderDay===2 && !assigned.size && !shift.elapsed && reservations.size===5')
    assert page.locator('.forecast').count()==6
    assert 'Affectation au pointage' in page.locator('#order-list').inner_text()
    choose('show-finance')
    assert evaluate('orderDay===1 && statement(1).cash===200')
    page.keyboard.press('Escape')
    evaluate('buyFirst(3);receiveUntil(9)')
    assert evaluate('!stockItems().length && !assigned.size')
    evaluate('receiveUntil(10)')
    assert evaluate("""stockItems().length===3 && assigned.size===3 && stockItems().every(p=>
      p.bill.received===1 && p.bill.dock && p.bill.code && p.bill.dueDay===1 && p.bill.due==='18:00')""")
    assert evaluate("""() => {
      const bad=captureCareer()
      bad.reservations[0][1]=[2]
      return !validCareer(bad)
    }""")
    assert evaluate("pallets[0].sorted && pallets[0].bill.code==='0041'")
    evaluate('buyFirst();receiveUntil(20)')
    assert evaluate("task.textContent.includes('Q001') && priorityKey(pallets[1].bill)===priorityKey(pallets[0].bill)")
    assert evaluate("!pallets[3].bill.code && !pallets[3].bill.dock && !assigned.has(4)")
    resume()
    page.keyboard.press('Tab')
    assert not errors and evaluate('tablet.open'), (errors, evaluate('[screenId,storageIssue,orderTab]'))
    assert page.locator('.flow-order').first.locator('.refs strong').inner_text()=='Q001'
    for panel in ['stock','orders']:
        choose('show-'+panel)
        for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            assert evaluate("""() => {
              const fits=el=>el.scrollWidth<=el.clientWidth+1
              return fits(tablet) && fits(document.querySelector('#order-content')) &&
                [...tablet.querySelectorAll('button,#order-content')].every(el=>{
                  const r=el.getBoundingClientRect()
                  return r.top>=0 && r.bottom<=innerHeight+1 && fits(el)
                })
            }"""), (panel,w,h)
        page.set_viewport_size({'width':1280,'height':720})
    choose('show-stock')
    assert page.locator('.stock-line').count()==4 and 'A01' in page.locator('#stock-list').inner_text()
    assert 'Réserve J2' in page.locator('#stock-list').inner_text()
    page.keyboard.press('Escape')
    # One departure, the rest of the physical stock and an open call cross midnight.
    evaluate("""() => {
      ship(pallets[1])
      seedLots(4)
      receiveUntil(599);advanceClock(minuteMs)
    }""")
    assert evaluate("""statement(1).cash===165-shift.supply.lots.reduce((s,l)=>s+l.price,0) && stockItems().length===15 &&
      !stockItems().find(p=>p.bill.number===8).bill.code && !document.querySelector('#report').textContent.includes('NaN')""")
    assert page.locator('#carry').inner_text()=='15'
    resume()
    choose('next-day')
    assert evaluate("""dispatchList(2).filter(o=>o.day===1 && o.dueDay===1 && isLate(o,2,0)).length===4 &&
      dispatchList(2).filter(o=>o.day===2 && !isLate(o,2,0)).length===6""")
    evaluate('seedLots();finishShift()')
    assert evaluate('stockItems().length===16 && outcomes.size===16 && reservations.size===11')
    for day in range(3,9):
        choose('next-day')
        evaluate('seedLots()')
        if day==4:
            evaluate('receiveUntil(35)')
            assert evaluate("""orderRefs(ordersOn(4)[0]).join(',')==='8,12,15' &&
              stockItems().filter(p=>p.bill.goods==='Textiles' && !p.bill.code).length===9""")
            resume()
        evaluate('finishShift()')
        assert evaluate("""stockItems().length===19 && outcomes.size===16*shift.day-19 &&
          assigned.size===outcomes.size && !shift.pending && !incidentsFor(shift.day).length &&
          [...reservations].every(([id,refs])=>refs.length===orderInfo(id).size) &&
          validCareer(captureCareer())"""), day
    print('Huit jours, prévisions, priorités, quantités partielles, stocks de J1 à J4 et reprise OK')
    # Buy only the daily shortages with the actual starting budget.
    evaluate('launch(true);shift.planning.from=7')  # Legacy checkout quantities through J6.
    for day,volume in enumerate([5,11,13,16,16,16],start=1):
        if day>1:
            choose('next-day')
        page.keyboard.press('Tab')
        choose('show-shop')
        evaluate("""productRows.forEach((row,i)=>{
          quantities[i].value=row.querySelector('.shortage').textContent
        });renderBasket()""")
        if day in (5,6):
            sku='EL' if day==5 else 'VE'
            assert evaluate(f"productFor(ordersOn(shift.day)[0]).sku==='{sku}'")
            assert page.locator('#qty-'+sku).locator('../..').inner_text().find('kg')>=0
        assert evaluate('basketTotals().count')==volume
        assert evaluate('!checkout.disabled')
        choose('buy-products')
        page.keyboard.press('Escape')
        evaluate('finishShift()')
        assert evaluate("""!stockItems().length && !shift.pending && !incidentsFor(shift.day).length &&
          [...reservations].every(([id,refs])=>refs.length===orderInfo(id).size) &&
          validCareer(captureCareer())"""), day
        if day==1:
            assert evaluate('statement(1).net===545 && statement(1).cash===745')
    assert evaluate('outcomes.size===77')
    print('Six jours de boutique et 77 expéditions, dont électroménager et verrerie, OK')
    # Surplus outside the two-day programme still incurs a fee if sent by mistake.
    evaluate("""launch(true);openOrders();document.getElementById('show-shop').click()
      document.getElementById('qty-TE').value=1;renderBasket();checkout.click();closeOrders()
      receiveUntil(10);ship(pallets[0])""")
    assert evaluate("""statement(1).cash===120 && !assigned.size && reservations.get(0).length===0 &&
      incidentText(outcomes.get(1)).includes('sans commande')""")
    evaluate('buyFirst();receiveUntil(20)')
    assert evaluate("assigned.get(2)===0 && !assigned.has(1) && !outcomes.get(2)")
    resume()
    # In a previous save, a single corner of Q001 touched the floor marking.
    # Q002 is staged across adjacent bays, with only one ID in the old save.
    evaluate("""() => {
      launch(true);buyFirst(3);receiveUntil(94)
      const [a,b]=pallets
      Object.assign(a,{z:a.bay.z+halfDepth+palletWidth*Math.SQRT1_2,a:Math.PI/4,bay:null,stored:false})
      Object.assign(b,{x:b.bay.x+spacing/2,z:b.bay.z,tier:1})
      saveCareer()
    }""")
    page.reload()
    choose('continue')
    assert evaluate("""pallets[0].bay===bays[0] && pallets[0].stored && bayLabel(pallets[1])==="B01 / B02" &&
      pallets[1].tier===1 && !pallets[1].loose && pallets[1].stored &&
      document.querySelector('output').textContent.includes('En stock 3')""")
    evaluate("""() => {
      const p=pallets[1]
      x=p.x;z=p.z+4.4;heading=-Math.PI/2
      // Only the inspection DOM is asserted. Skip the software GPU passes.
      renderer.render=()=>{}
      update();setInspection(true,p);draw()
    }""")
    assert page.locator('#location').inner_text()=='B01 / B02 · 1er étage'
    assert 'B01 / B02' in page.locator('#sort-hint').inner_text()
    page.keyboard.press('Tab')
    choose('show-stock')
    inventory = page.locator('#stock-list').inner_text()
    assert 'Stock · A01 · Sol' in inventory and 'Stock · B01 / B02 · 1er étage' in inventory, inventory
    page.keyboard.press('Escape')
    evaluate('advanceClock(146*minuteMs-shift.elapsed)')
    assert evaluate('pallets[0].sorted && pallets[1].bill.code && pallets[1].sorted')
    page.keyboard.press('Tab')
    choose('show-orders')
    assert 'B01 / B02' in page.locator('#order-list').inner_text()
    page.keyboard.press('Escape')
    resume()
    assert evaluate("bayLabel(pallets[1])==='B01 / B02' && stockCount()===3")
    print('Reclassement, égalité dans la fiche et la tablette, prime et reprise OK')
    # With both inlets blocked, only physically received units can be reserved.
    evaluate('launch(true);seedLots();advanceClock(closing)')
    assert evaluate('!assigned.size && shift.pending===14 && reservations.size===5')
    assert page.locator('#carry').inner_text()=='16'
    choose('next-day')
    evaluate('unload(5)')
    assert evaluate('assigned.size===2 && shift.pending===14')
    resume()
    # Take over a saved hourly shift and drain its queue on the original terms.
    evaluate('''() => {
      launch(true);shift.stockDay=2;reservations.clear();delete shift.dailyOrdersFrom
      advanceClock(hourlyPlan.times[2]);unload(5)
      const data=captureCareer()
      data.version=7
      delete data.reservations
      delete data.shift.stockDay
      localStorage.setItem(saveKey,JSON.stringify(data))
    }''')
    page.reload()
    choose('continue')
    assert evaluate('shift.stockDay===2 && shift.pending===1 && dayPlan(1)===hourlyPlan')
    evaluate('advanceClock(closing-shift.elapsed)')
    choose('next-day')
    evaluate('ship(pallets[0]);replenish();unload(5)')
    assert evaluate("""pallets[0].bill.ref==='Q003' && pallets[0].bill.day===1 &&
      pallets[0].bill.dock==='E02' && receiptFor(11)===null &&
      ordersOn(2)[0].code==='0046' && dispatchList(2).some(o=>o.code==='0042')""")
    resume()
    # The tablet stays live from a moving lift through the end of the day.
    evaluate('renderer.render=()=>{};launch(true);buyFirst();handle(0);advanceClock(10*minuteMs-50)')
    page.keyboard.press('Tab')
    choose('show-stock')
    evaluate('nextSave=last+20;frame(last+100)')
    assert evaluate("""tablet.open && !menu.open && tabletTime.textContent==='08:10' && lift>0 &&
      inlets.some(d=>d.moving) && JSON.parse(localStorage.getItem(saveKey)).shift.elapsed===shift.elapsed""")
    assert page.locator('.stock-line').count()==0
    evaluate('for(let i=0;i<370;i++) simulate(physicsStep);frame(last+100)')
    assert page.locator('.stock-line').count()==1
    assert evaluate("tablet.open && tabletTime.textContent==='08:10' && yard.current()==='elec' && lift===clearance")
    choose('show-orders')
    evaluate('advanceClock(95*minuteMs-shift.elapsed)')
    assert 'Q001' in page.locator('#order-list').inner_text()
    assert evaluate("tabletTime.textContent==='09:35' && orderTab==='orders'")
    page.set_viewport_size({'width':800,'height':450})
    page.keyboard.press('ArrowRight')
    page.keyboard.press('PageDown')
    scroll = evaluate("document.querySelector('#order-content').scrollTop")
    assert scroll>0
    evaluate('for(let step=0;step<6;step++) frame(last+200)')
    assert evaluate("tablet.open && orderDay===2 && tabletTime.textContent==='09:36'")
    assert evaluate("document.querySelector('#order-content').scrollTop")==scroll
    page.keyboard.press('ArrowLeft')
    evaluate('advanceClock(431*minuteMs-shift.elapsed)')
    assert 'Échéance dépassée' not in page.locator('#order-list').inner_text()
    assert evaluate("dispatchList(1).every(o=>!isLate(o,1,shift.elapsed))")
    assert evaluate("tablet.open && tabletTime.textContent==='15:11'")
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    evaluate('for(let step=0;step<6;step++) frame(last+200)')
    assert evaluate('menu.open && !tablet.open && shift.elapsed===431*minuteMs')
    page.keyboard.press('Escape')
    choose('orders-toggle')
    evaluate('advanceClock(closing-shift.elapsed)')
    assert evaluate("""!tablet.open && !menu.open && screenId==='complete' && !front.hidden &&
      shift.elapsed===closing && document.activeElement.id==='next-day'""")
    page.keyboard.press('Tab')
    evaluate('for(let step=0;step<6;step++) frame(last+200)')
    assert evaluate("tablet.open && orderTab==='finance' && tabletTime.textContent==='18:00' && shift.elapsed===closing")
    page.keyboard.press('Escape')
    choose('next-day')
    assert evaluate('front.hidden && shift.day===2 && !shift.elapsed && !tablet.open')
    print('Tablette en direct, déchargement, commandes, défilement, sauvegarde, pause et clôture OK')
    assert not errors, errors
    browser.close()
    print('Réserve expédiée par erreur, remplacement, file bloquée et huit formats de tablette OK')
