"""Parcours de campagne, quai E03, achat du dépôt et rappel des échéances."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in, confirm_boss

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route(url+'**', lambda route: route.fulfill(path=root / (route.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.orderItems=(shopping)=>{
        openOrders()
        document.querySelector('#show-shop').click()
        for(const [sku,qty] of Object.entries(shopping))
          document.querySelector('#qty-'+sku).value=qty
        renderBasket()
        if(checkout.disabled) throw Error('Achat indisponible')
        checkout.click()
        closeOrders()
      }
      window.at=minute=>advanceClock(minute*minuteMs-shift.elapsed)
      window.deliver=p=>{
        const dock=exits.find(d=>d.id===p.bill.dock)
        Object.assign(p,{x:dock.x,z:dock.z,tier:0,bay:null})
        startShipment(dock,p)
        dispatch(12.4)
      }
      // Fast-forward the long earning phase while keeping the accounting
      // under test for daily expenses, actual deliveries and the rachat.
      let ledger,extra=0,rating=null
      window.fund=(cash,stars)=>{
        if(!ledger) {
          ledger=statement
          statement=day=>{
            const account=ledger(day)
            return {...account,cash:account.cash+extra,rating:rating ?? account.rating}
          }
        }
        extra=cash-ledger(shift.day).cash
        rating=stars
      }
    """)
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate

    def choose(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors
        if selector in ('#begin', '#next-day', '#keep-driving'):
            clock_in(page)

    def reload_career():
        assert evaluate('validCareer(captureCareer())')
        evaluate('saveCareer()')
        page.reload()
        choose('#continue')

    choose('#career')
    choose('#begin')
    assert evaluate('bays.length===12 && north===-20 && warehouseSouth()===8 && exits[0].frame.z===north')
    assert page.locator('.delivery-row').count() == 3
    assert evaluate("""Array.from(deliveryRows.children,el=>el.dataset.order).join()===
      ordersOn(1).sort((a,b)=>priorityKey(a)-priorityKey(b)).slice(0,3).map(o=>o.code).join()""")
    evaluate('wide=driverView;viewLabel()')
    page.keyboard.press('l')
    assert page.locator('#delivery-rows').is_hidden()
    reload_career()
    assert page.locator('#delivery-rows').is_hidden()
    page.keyboard.press('l')
    assert page.locator('#delivery-rows').is_visible()
    for width,height in [(320,568),(568,320),(1280,720)]:
        page.set_viewport_size({'width':width,'height':height})
        assert evaluate("""() => {
          const hud=deliveryHud.getBoundingClientRect(),view=viewport.getBoundingClientRect()
          return hud.width>0 && hud.left>=view.left && hud.right<=view.right && hud.bottom<=view.bottom
        }""")
    evaluate("wide=0;viewLabel();orderItems({FO:1,PA:1});at(10);unload(5);at(286)")
    assert page.locator('.delivery-row .warning').count() == 0  # Échéance à la clôture
    evaluate("markImpact(stockItems().find(p=>p.bill.goods==='Papeterie'),1)")
    evaluate("""for(const p of stockItems()) {
      const bay=bays[0]
      Object.assign(p,{x:bay.x,z:bay.z})
      locateStock(p)
      noteCleanStorage(p)
      noteCleanStorage(p)
      deliver(p)
    }""")
    assert evaluate('campaign.cleanStored.length===1 && outcomes.size===2')
    assert page.locator('.delivery-row .warning').count() == 0
    evaluate('at(600)')
    assert evaluate('campaign.chapter===2')
    confirm_boss(page)
    choose('#open-campaign')
    assert page.locator('#campaign-content [aria-current="step"]').inner_text().find('L’indépendance') >= 0
    assert page.locator('#campaign-content [data-unlocked="true"]').get_by_text('Premier salaire').count() == 1
    page.keyboard.press('Escape')
    choose('#next-day')

    # A previous v9 save can be opened and adopts completed early milestones.
    evaluate("""const old=captureCareer()
      old.version=9
      delete old.legacyRowC
      delete old.campaign
      old.pallets.forEach(p=>delete p.hit)
      localStorage.setItem(saveKey,JSON.stringify(old))
      showScreen('choices','continue')
    """)
    page.reload()
    choose('#continue')
    assert evaluate("""campaign.chapter===2 && exits.length===2 && legacyRowC &&
      bays.length===18 && north===-32 && exits[0].frame.z===north && !purchases.has('rackc')""")
    evaluate('fund(10500,450);openOrders()')
    choose('#show-contracts')
    for slot in [0,1,3]:
        choose(f'[data-contract="{slot}"][data-decision="sign"]')
    assert evaluate('campaign.chapter===3 && exits.length===2')
    evaluate('closeOrders();at(600)')
    choose('#next-day')
    evaluate('fund(10500,450);openOrders()')
    choose('#show-contracts')
    for slot in [2,4]:
        choose(f'[data-contract="{slot}"][data-decision="sign"]')
    assert evaluate('campaign.chapter===3 && exits.length===2')
    evaluate("""closeOrders();orderItems({EL:2});at(10);unload(5);at(205)
      for(const p of stockItems().filter(p=>p.bill.code==='C2-3')) deliver(p)
      openOrders()""")
    choose('#show-contracts')
    assert evaluate("""campaign.chapter===4 && exits.length===3 && reliefDock.portal.visible &&
      shift.campaignDockDay===4 && ordersOn(4).filter(o=>o.dock==='E03').map(o=>o.code).join()==='C3-4,C5-4'""")
    assert 'Quai E03' in page.locator('.contract').filter(has_text='Galerie Vermeil').inner_text()
    assert 'Quai E03' in page.locator('.contract').filter(has_text='Maison Aubépine').inner_text()
    assert 'Camion avec tapis' in page.locator('.contract').filter(has_text='Maison Aubépine').inner_text()
    choose('#show-campaign')
    assert 'La croissance' in page.locator('#campaign-tab [aria-current="step"]').inner_text()
    evaluate('closeOrders();at(600)')
    choose('#next-day')
    assert evaluate('shift.day===4 && campaign.chapter===4 && exits.length===3')
    evaluate("""fund(10500,450);orderItems({VE:1});at(10);unload(5);at(255)
      const p=stockItems().find(p=>p.bill.dock==='E03')
      Object.assign(p,{x:reliefDock.x,z:reliefDock.z})
      if(!onExit(p,reliefDock)) throw Error('Zone E03 introuvable')
      startShipment(reliefDock,p)
      dispatch(4.5)
    """)
    assert evaluate("""reliefDock.load && reliefDock.area && reliefDock.belt.visible &&
      reliefDock.load.x>reliefDock.x && outcomes.size===4""")
    reload_career()
    assert evaluate('reliefDock.load && reliefDock.time===4.5 && reliefDock.belt.visible')
    evaluate('dispatch(9)')
    assert evaluate("outcomes.size===5 && [...outcomes.values()].at(-1).dock==='E03' && campaignMetrics().fragile===1")
    evaluate('fund(55000,500);at(600)')
    assert evaluate('campaign.chapter===5 && campaign.acquiredDay===0')
    confirm_boss(page)
    choose('#shop')
    assert page.locator('#buy-annex').locator('..').inner_text().replace('\u202f',' ').find('2 200') >= 0
    choose('#buy-annex')
    choose('#confirm-purchase')
    assert evaluate("purchases.get('annex').price===2200 && validCareer(captureCareer())")
    page.keyboard.press('Escape')
    choose('#open-campaign')
    choose('[data-acquire="review"]')
    choose('[data-acquire="cancel"]')
    assert evaluate('!campaign.acquiredDay')
    opening=evaluate('statement(4).cash')
    choose('[data-acquire="deposit"]')
    choose('[data-acquire="confirm"]')
    assert evaluate('statement(4).cash') == opening-15000
    choose('#back-campaign')
    choose('#next-day')
    assert evaluate('currentExpenses(5)[0][1]===100 && payments().length===1')
    evaluate('fund(37000,500);at(600)')
    choose('#open-campaign')
    choose('[data-acquire="deposit"]')
    choose('[data-acquire="confirm"]')
    assert evaluate('payments().length===2 && purchaseBalance()===20000 && currentExpenses(6)[0][1]===50')
    before=evaluate('statement(shift.day).cash')
    choose('[data-acquire="review"]')
    choose('[data-acquire="confirm"]')
    assert page.locator('#career-ending').is_visible()
    assert evaluate('campaign.acquiredDay===5 && validCareer(captureCareer())')
    assert evaluate('statement(5).cash') == before-20000
    assert evaluate("statement(5).entries.filter(e=>e.label==='Rachat du dépôt').length") == 1
    page.reload()
    choose('#continue')
    assert evaluate("shift.day===5 && shift.elapsed===closing && campaign.acquiredDay===5")
    choose('#open-campaign')
    choose('#keep-driving')
    assert evaluate("shift.day===6 && front.hidden && exits.length===3 && campaign.acquiredDay===5")
    evaluate('at(600)')
    assert evaluate("!statement(6).entries.some(e=>e.label==='Loyer') && statement(6).net===-110")
    reload_career()
    assert evaluate('campaign.acquiredDay===5 && exits.length===3')
    choose('#complete [data-back]')
    before=evaluate('localStorage.getItem(saveKey)')
    choose('#start')
    assert page.locator('#delivery-hud').is_hidden()
    assert evaluate('exits.length===2 && localStorage.getItem(saveKey)') == before
    assert not errors, errors
    print('Campagne, progression, échéances, E03, rachat unique, loyers et reprises OK')
