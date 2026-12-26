"""Parcours de campagne, quai E03, achat du dépôt et rappel des échéances."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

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
    page.goto(url)
    evaluate = page.evaluate

    def choose(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors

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
    assert page.locator('.delivery-row .warning').count() == 1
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
      writeCareer(old)
      showScreen('choices','continue')
    """)
    page.reload()
    choose('#continue')
    assert evaluate("""campaign.chapter===2 && exits.length===2 && legacyRowC &&
      bays.length===18 && north===-32 && exits[0].frame.z===north && !purchases.has('rackc')""")
    evaluate('fund(10500,450);openOrders()')
    choose('#show-contracts')
    for slot in range(5):
        choose(f'[data-contract="{slot}"][data-decision="sign"]')
    assert evaluate("""campaign.chapter===4 && exits.length===3 && reliefDock.portal.visible &&
      shift.campaignDockDay===3 && ordersOn(3).filter(o=>o.dock==='E03').map(o=>o.code).join()==='C5-3,C3-3'""")
    assert 'Quai E03' in page.locator('.contract').filter(has_text='Galerie Vermeil').inner_text()
    assert 'Quai E03' in page.locator('.contract').filter(has_text='Maison Aubépine').inner_text()
    choose('#show-campaign')
    assert page.locator('#campaign-tab [aria-current="step"]').inner_text().find('La croissance') >= 0
    evaluate('closeOrders();at(600)')
    choose('#next-day')

    assert evaluate('shift.day===3 && campaign.chapter===4 && exits.length===3')
    evaluate("""fund(10500,450);orderItems({VE:1});at(10);unload(5);at(255)
      const p=stockItems().find(p=>p.bill.dock==='E03')
      Object.assign(p,{x:reliefDock.x,z:reliefDock.z})
      if(!onExit(p,reliefDock)) throw Error('Zone E03 introuvable')
      startShipment(reliefDock,p)
      dispatch(4.5)
    """)
    assert evaluate("""reliefDock.load && reliefDock.area && reliefDock.belt.visible &&
      reliefDock.load.x>reliefDock.x && outcomes.size===2""")
    reload_career()
    assert evaluate('reliefDock.load && reliefDock.time===4.5 && reliefDock.belt.visible')
    evaluate('dispatch(9)')
    assert evaluate("outcomes.size===3 && [...outcomes.values()].at(-1).dock==='E03' && campaignMetrics().fragile===1")
    evaluate('fund(254000,500);at(600)')
    assert evaluate('campaign.chapter===5 && campaign.acquiredDay===0')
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
    before=evaluate('statement(shift.day).cash')
    choose('[data-acquire="review"]')
    choose('[data-acquire="confirm"]')
    assert page.locator('#career-ending').is_visible()
    assert evaluate('campaign.acquiredDay===3 && validCareer(captureCareer())')
    assert evaluate('statement(3).cash') == before-250000
    assert evaluate("statement(3).entries.filter(e=>e.label==='Rachat du dépôt').length") == 1
    page.reload()
    choose('#continue')
    assert evaluate("shift.day===3 && shift.elapsed===closing && campaign.acquiredDay===3")
    choose('#open-campaign')
    choose('#keep-driving')
    assert evaluate("shift.day===4 && front.hidden && exits.length===3 && campaign.acquiredDay===3")
    evaluate('at(600)')
    assert evaluate("!statement(4).entries.some(e=>e.label==='Loyer') && statement(4).net===-110")
    reload_career()
    assert evaluate('campaign.acquiredDay===3 && exits.length===3')
    choose('#complete [data-back]')
    before=evaluate('localStorage.getItem(saveKey)')
    choose('#start')
    assert page.locator('#delivery-hud').is_hidden()
    assert evaluate('exits.length===2 && localStorage.getItem(saveKey)') == before
    assert not errors, errors
    print('Campagne, progression, échéances, E03, rachat unique, loyers et reprises OK')
