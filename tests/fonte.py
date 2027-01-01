"""Carrière J5, option bloc de fonte après achat du diesel et reprise de partie."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,what)=>{if(!ok) throw Error(what+' J'+shift.day+' '+clockLabel(shift.elapsed))}
      window.nextDay=()=>document.querySelector('#next-day').click()
      window.work=()=>{
        const plan=supplyNeeds(dispatchList(shift.day))
        check(buySupplies(plan.rows.map(r=>r.missing)),'Achat')
        while(nextEvent()<closing) {
          advanceClock(nextEvent()-shift.elapsed)
          for(let i=0;i<24 && inlets.some(d=>d.load);i++) {
            unload(5)
            for(const [index,p] of stockItems().entries()) {
              const bay=bays[Math.floor(index/2)]
              Object.assign(p,{x:bay.x+(index%2 ? .85 : -.85),z:bay.z,tier:0,a:0})
              locateStock(p)
              check(p.sorted,'Rangement '+p.bill.ref)
            }
            replenish()
          }
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const d=exits.find(d=>d.id===p.bill.dock)
            Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
            startShipment(d,p)
            dispatch(12.4)
            check(p.shipped,'Départ')
          }
        }
        advanceClock(closing-shift.elapsed)
        check(!storageIssue && !stockItems().length && validCareer(captureCareer()),'Clôture '+storageIssue)
      }""")
    classic_calendar(p)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      launch(true)
      renderer.render=()=>{}
    }""")
    for day in range(1,5):
        ev('work(); nextDay()')
        clock_in(p)
    ev("""()=>{
      check(shift.day===5 && freight.available(5),'Offre J5')
      for(const id of ['gerbeur','base','retract']) check(yard.action(id,'buy').ok,'Achat '+id)
      const qty=products.map(item=>Number(item===freight.block))
      openOrders()
      check(!document.querySelector('[data-block]') && !freight.accept(5,true) &&
        !buySupplies(qty) && !shift.blocks,'Fonte interdite avant le D50')
      closeOrders()
      check(yard.action('diesel','buy').ok,'Achat D50, solde '+statement(5).cash)
      openOrders()
    }""")
    p.locator('[data-special="5"][data-block="1"]').dispatch_event('click')
    ev("""()=>{
      check(shift.blocks?.includes(5) && !freight.accept(5) && !handling.begin(5),'Choix exclusif')
      const orders=ordersOn(5).filter(o=>o.special),o=orders[0]
      check(orders.length===1 && o.sku==='BL' && o.mass===1850 && o.size===1 &&
        o.dock==='E02' && o.rate===580,'Commande de fonte')
      const i=products.indexOf(freight.block)
      check(supplyNeeds(dispatchList(5)).rows[i].missing===1,'Besoin en fonte')
      const cash=statement(5).cash
      check(buySupplies(products.map((_,n)=>Number(i===n))) && statement(5).cash===cash-180 &&
        !supplyNeeds(dispatchList(5)).rows[i].missing,'Achat de fonte')
      saveCareer()
      check(!storageIssue && validCareer(captureCareer()),'Sauvegarde')
    }""")
    p.reload()
    p.locator('#continue').dispatch_event('click')
    ev("""()=>{
      check(yard.owned('diesel') && ordersOn(5).some(o=>o.sku==='BL') &&
        !supplyNeeds(dispatchList(5)).rows[products.indexOf(freight.block)].missing,'Reprise')
      work()
      check(statement(5).entries.some(e=>e.label.includes(freight.block.client) &&
        e.amount===580),'Paiement de la fonderie')
    }""")
    assert not errors, errors
    print('J5 · D50, contrat de fonte, commande, achat, reprise, livraison et paiement OK')
    browser.close()
